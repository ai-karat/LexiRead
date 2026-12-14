import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  CEFRLevel,
  CompletedStoryRecord,
  GrammarExampleSentence,
  GrammarFocusType,
  GrammarPracticeSet,
  GroupLevelFocus,
  GroupMemberSummary,
  GroupMessage,
  isValidCEFRLevel,
  Story,
  StudiedWord,
  StudyGroup,
  UserProfile,
  WordLookupResult,
} from '../types.ts';
import { SEED_STORIES } from '../data/seedStories.ts';
import { FALLBACK_DICTIONARY } from '../data/fallbackDictionary.ts';
import { GRAMMAR_TOPICS } from '../data/grammarCurriculum.ts';
import { getFallbackGrammarPracticeSet } from '../data/grammarPracticeFallback.ts';

interface StaticStoredUser extends UserProfile {
  passwordHash: string;
  passwordSalt: string;
}

interface StaticDbState {
  users: Record<string, StaticStoredUser>;
  usernameIndex: Record<string, string>;
  stories: Story[];
  groups: Record<string, StudyGroup>;
  groupMessages: Record<string, GroupMessage[]>;
}

const STATIC_DB_KEY = 'lexiread_static_db_v1';

// In-memory active session user ID (never persisted in localStorage)
let activeStaticUserId: string | null = null;
let activeSupabaseUser: UserProfile | null = null;

function stripWrappingQuotes(raw?: string): string {
  if (!raw) return '';
  return raw.trim().replace(/^['"]+|['"]+$/g, '').trim();
}

function normalizeSupabaseUrl(raw?: string): string | null {
  let value = stripWrappingQuotes(raw);
  if (!value) return null;

  // Support bare Supabase project reference IDs (e.g. "duanrmycsqgsabxzczzk")
  if (/^[a-z0-9]{15,32}$/i.test(value)) {
    value = `https://${value}.supabase.co`;
  } else if (!/^https?:\/\//i.test(value) && /^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(value)) {
    value = `https://${value}`;
  }

  value = value.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');

  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

const clientSupabaseUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
const clientSupabaseAnonKey = stripWrappingQuotes(import.meta.env.VITE_SUPABASE_ANON_KEY);

function createSafeBrowserSupabase(): SupabaseClient | null {
  if (!clientSupabaseUrl || !clientSupabaseAnonKey) return null;
  try {
    return createClient(clientSupabaseUrl, clientSupabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  } catch {
    return null;
  }
}

const browserSupabase: SupabaseClient | null = createSafeBrowserSupabase();

export function isBrowserSupabaseConfigured(): boolean {
  return Boolean(browserSupabase);
}

function toAuthEmail(usernameLower: string): string {
  return `${usernameLower}@users.lexiread.app`;
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Minimal deterministic fallback for restricted non-secure contexts
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(16);
}

function randomHex(byteLen = 8): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(byteLen);
    crypto.getRandomValues(arr);
    return Array.from(arr)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return Math.random().toString(16).slice(2, 2 + byteLen * 2);
}

async function hashStaticPassword(password: string, salt?: string): Promise<{ hash: string; salt: string }> {
  const actualSalt = salt || randomHex(8);
  const hash = await sha256Hex(`${actualSalt}:${password}`);
  return { hash, salt: actualSalt };
}

function toPublicProfile(user: StaticStoredUser): UserProfile {
  const { passwordHash: _h, passwordSalt: _s, ...profile } = user;
  return profile;
}

function computeUserStats(user: UserProfile): void {
  user.completedStoriesCount = user.completedStories.length;
  if (user.completedStories.length === 0) {
    user.averageScore = 0;
    user.totalPoints = user.studiedWords.length * 5;
    return;
  }
  const sum = user.completedStories.reduce((acc, s) => acc + s.score, 0);
  user.averageScore = Math.round(sum / user.completedStories.length);
  const storyPoints = user.completedStories.reduce((acc, s) => acc + s.score, 0);
  const wordPoints = user.studiedWords.length * 5;
  user.totalPoints = storyPoints + wordPoints;
}

async function createSeedState(): Promise<StaticDbState> {
  const elifCreds = await hashStaticPassword('demo1234', 'seed-elif-salt');
  const canCreds = await hashStaticPassword('peer1234', 'seed-can-salt');

  const elifUser: StaticStoredUser = {
    id: 'user-demo-elif',
    username: 'elif_a2',
    displayName: 'Elif Yılmaz',
    level: 'A2',
    totalPoints: 180,
    completedStoriesCount: 2,
    averageScore: 90,
    joinedGroupIds: ['group-a1a2-club', 'group-daily-words'],
    studiedWords: [
      {
        word: 'antique',
        partOfSpeech: 'sıfat',
        contextualTurkish: 'antika, çok eski ve değerli',
        storyTitle: 'Longleat House',
        storyId: 'story-longleat-house',
        otherMeanings: [],
        studiedAt: '2026-12-06T10:15:00.000Z',
        lookupCount: 2,
      },
      {
        word: 'raise',
        partOfSpeech: 'fiil',
        contextualTurkish: 'yetiştirmek, tarımını yapmak',
        storyTitle: 'The Story of Oranges',
        storyId: 'story-oranges',
        otherMeanings: [],
        studiedAt: '2026-12-07T14:30:00.000Z',
        lookupCount: 1,
      },
    ],
    completedStories: [
      {
        storyId: 'story-longleat-house',
        storyTitle: 'Longleat House',
        level: 'A1',
        score: 100,
        correctBlanks: 5,
        totalBlanks: 5,
        comprehensionCorrect: 2,
        comprehensionTotal: 2,
        completedAt: '2026-12-06T10:25:00.000Z',
      },
      {
        storyId: 'story-oranges',
        storyTitle: 'The Story of Oranges',
        level: 'A2',
        score: 80,
        correctBlanks: 5,
        totalBlanks: 6,
        comprehensionCorrect: 2,
        comprehensionTotal: 2,
        completedAt: '2026-12-07T14:40:00.000Z',
      },
    ],
    createdAt: '2026-12-01T08:00:00.000Z',
    passwordHash: elifCreds.hash,
    passwordSalt: elifCreds.salt,
  };

  const canUser: StaticStoredUser = {
    id: 'user-peer-can',
    username: 'can_a1',
    displayName: 'Can Demir',
    level: 'A1',
    totalPoints: 80,
    completedStoriesCount: 1,
    averageScore: 80,
    joinedGroupIds: ['group-a1a2-club'],
    studiedWords: [],
    completedStories: [
      {
        storyId: 'story-amys-restaurant',
        storyTitle: "Amy's Restaurant",
        level: 'A1',
        score: 80,
        correctBlanks: 4,
        totalBlanks: 5,
        completedAt: '2026-12-07T09:10:00.000Z',
      },
    ],
    createdAt: '2026-12-02T08:00:00.000Z',
    passwordHash: canCreds.hash,
    passwordSalt: canCreds.salt,
  };

  return {
    users: {
      [elifUser.id]: elifUser,
      [canUser.id]: canUser,
    },
    usernameIndex: {
      elif_a2: elifUser.id,
      can_a1: canUser.id,
    },
    stories: [...SEED_STORIES],
    groups: {
      'group-a1a2-club': {
        id: 'group-a1a2-club',
        name: 'A1-A2 Okuma Kulübü',
        description: 'Her gün 1 kısa hikâye okuyup boşluk doldurma puanlarımızı paylaşıyoruz.',
        inviteCode: 'READ101',
        levelFocus: 'A1-A2',
        createdBy: 'user-demo-elif',
        memberIds: ['user-demo-elif', 'user-peer-can'],
        createdAt: '2026-12-01T08:30:00.000Z',
      },
      'group-daily-words': {
        id: 'group-daily-words',
        name: 'Günlük Kelime Avcıları',
        description: 'Çok anlamlı İngilizce kelimeleri bağlam içinde öğrenen çalışma grubu.',
        inviteCode: 'KELIME2',
        levelFocus: 'A2',
        createdBy: 'user-demo-elif',
        memberIds: ['user-demo-elif'],
        createdAt: '2026-12-03T12:00:00.000Z',
      },
    },
    groupMessages: {
      'group-a1a2-club': [
        {
          id: 'msg-seed-1',
          groupId: 'group-a1a2-club',
          senderId: 'user-peer-can',
          senderUsername: 'can_a1',
          senderDisplayName: 'Can Demir',
          type: 'story_share',
          text: "Amy's Restaurant hikâyesini bitirdim! 'reasonable' kelimesinin hem uygun fiyat hem mantıklı anlamı varmış.",
          sharedStory: {
            storyId: 'story-amys-restaurant',
            storyTitle: "Amy's Restaurant",
            level: 'A1',
            score: 80,
          },
          createdAt: '2026-12-07T09:15:00.000Z',
        },
        {
          id: 'msg-seed-2',
          groupId: 'group-a1a2-club',
          senderId: 'user-demo-elif',
          senderUsername: 'elif_a2',
          senderDisplayName: 'Elif Yılmaz',
          type: 'text',
          text: 'Harika skor Can! Longleat House metnindeki "antique" ve "through" kelimelerine mutlaka dokunup diğer anlamlarına da bak.',
          createdAt: '2026-12-07T10:05:00.000Z',
        },
      ],
      'group-daily-words': [
        {
          id: 'msg-seed-3',
          groupId: 'group-daily-words',
          senderId: 'user-demo-elif',
          senderUsername: 'elif_a2',
          senderDisplayName: 'Elif Yılmaz',
          type: 'story_share',
          text: 'The Story of Oranges metnini çözdüm, "raise" fiilinin yetiştirmek ve el kaldırmak anlamlarını kaydettim.',
          sharedStory: {
            storyId: 'story-oranges',
            storyTitle: 'The Story of Oranges',
            level: 'A2',
            score: 80,
          },
          createdAt: '2026-12-07T14:45:00.000Z',
        },
      ],
    },
  };
}

let cachedState: StaticDbState | null = null;

async function getStaticState(): Promise<StaticDbState> {
  if (cachedState) return cachedState;
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(STATIC_DB_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw) as StaticDbState;
      if (parsed && parsed.users && parsed.groups) {
        // Merge any newly shipped curated seed stories
        const existingIds = new Set((parsed.stories || []).map((s) => s.id));
        const mergedStories = [...(parsed.stories || [])];
        for (const seed of SEED_STORIES) {
          if (!existingIds.has(seed.id)) {
            mergedStories.push(seed);
          }
        }
        parsed.stories = mergedStories;
        cachedState = parsed;
        return cachedState;
      }
    }
  } catch {
    // ignore storage parse issues and create clean state
  }
  cachedState = await createSeedState();
  persistStaticState(cachedState);
  return cachedState;
}

function persistStaticState(state: StaticDbState): void {
  cachedState = state;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STATIC_DB_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore quota errors
  }
}

function buildStaticGroupView(group: StudyGroup, usersMap: Record<string, UserProfile>): StudyGroup {
  const members: GroupMemberSummary[] = group.memberIds
    .map((uid) => usersMap[uid])
    .filter(Boolean)
    .map((u) => ({
      userId: u.id,
      username: u.username,
      displayName: u.displayName,
      level: u.level,
      totalPoints: u.totalPoints,
      completedStoriesCount: u.completedStoriesCount,
      averageScore: u.averageScore,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints);

  return {
    ...group,
    members,
  };
}

interface DbUserRow {
  id: string;
  username: string;
  username_lower: string;
  display_name: string;
  level: string;
  total_points: number;
  completed_stories_count: number;
  average_score: number;
  joined_group_ids: string[];
  studied_words: StudiedWord[];
  completed_stories: CompletedStoryRecord[];
  created_at: string;
}

function rowToUserProfile(row: DbUserRow): UserProfile {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    level: isValidCEFRLevel(row.level) ? row.level : 'A1',
    totalPoints: Number(row.total_points) || 0,
    completedStoriesCount: Number(row.completed_stories_count) || 0,
    averageScore: Number(row.average_score) || 0,
    joinedGroupIds: Array.isArray(row.joined_group_ids) ? row.joined_group_ids : [],
    studiedWords: Array.isArray(row.studied_words) ? row.studied_words : [],
    completedStories: Array.isArray(row.completed_stories) ? row.completed_stories : [],
    createdAt: row.created_at || new Date().toISOString(),
  };
}

async function syncUserToBrowserSupabase(user: UserProfile): Promise<void> {
  if (!browserSupabase) return;
  try {
    await browserSupabase.from('lexi_users').upsert(
      {
        id: user.id,
        username: user.username,
        username_lower: user.username.trim().toLowerCase(),
        display_name: user.displayName,
        level: user.level,
        total_points: user.totalPoints,
        completed_stories_count: user.completedStoriesCount,
        average_score: user.averageScore,
        joined_group_ids: user.joinedGroupIds,
        studied_words: user.studiedWords,
        completed_stories: user.completedStories,
        created_at: user.createdAt,
      },
      { onConflict: 'id' }
    );
  } catch {
    // ignore remote sync failure in static mode
  }
}

export async function staticGetCurrentUser(): Promise<{ user: UserProfile } | null> {
  if (activeSupabaseUser) {
    return { user: activeSupabaseUser };
  }
  if (!activeStaticUserId) return null;
  const state = await getStaticState();
  const user = state.users[activeStaticUserId];
  return user ? { user: toPublicProfile(user) } : null;
}

export async function staticRegisterUser(payload: {
  username: string;
  password: string;
  displayName?: string;
  level: CEFRLevel;
}): Promise<{ token: string; user: UserProfile }> {
  const cleanUsername = (payload.username || '').trim();
  const cleanLower = cleanUsername.toLowerCase();
  if (!/^[a-zA-Z0-9_.-]{3,24}$/.test(cleanUsername)) {
    throw new Error('Kullanıcı adı 3-24 karakter olmalı ve yalnızca harf, rakam, _, ., - içermelidir.');
  }
  if (!payload.password || payload.password.length < 6) {
    throw new Error('Şifre en az 6 karakter olmalıdır.');
  }

  const level: CEFRLevel = isValidCEFRLevel(payload.level) ? payload.level : 'A1';
  const displayName = payload.displayName?.trim() ? payload.displayName.trim().slice(0, 40) : cleanUsername;

  if (browserSupabase) {
    let supabaseReachable = false;
    let authUserId = `user-${randomHex(6)}`;
    let authSucceeded = false;

    try {
      // Check existing profile in lexi_users first to avoid unnecessary auth rate-limit calls
      const { data: existingRows, error: lookupErr } = await browserSupabase
        .from('lexi_users')
        .select('id')
        .eq('username_lower', cleanLower)
        .limit(1);

      if (!lookupErr) {
        supabaseReachable = true;
        if (Array.isArray(existingRows) && existingRows.length > 0) {
          throw new Error('Bu kullanıcı adı zaten kayıtlı.');
        }
      }

      const { data: authData, error: authErr } = await browserSupabase.auth.signUp({
        email: toAuthEmail(cleanLower),
        password: payload.password,
        options: { data: { username: cleanUsername, display_name: displayName, level } },
      });

      if (authErr) {
        if (authErr.message.toLowerCase().includes('already')) {
          throw new Error('Bu kullanıcı adı zaten kayıtlı.');
        }
      } else if (authData?.user?.id) {
        supabaseReachable = true;
        authSucceeded = true;
        authUserId = authData.user.id;
      }

      const { data, error } = await browserSupabase.rpc('lexi_register_account', {
        p_user_id: authUserId,
        p_username: cleanUsername,
        p_username_lower: cleanLower,
        p_display_name: displayName,
        p_level: level,
        p_password: payload.password,
        p_default_group_id: 'group-a1a2-club',
      });

      if (error) {
        if (error.message.includes('USERNAME_EXISTS')) {
          throw new Error('Bu kullanıcı adı zaten kayıtlı.');
        }
      } else if (data && typeof data === 'object') {
        const profile = rowToUserProfile(data as DbUserRow);
        activeSupabaseUser = profile;
        return { token: `supabase-browser-${profile.id}`, user: profile };
      }

      // If schema.sql RPC is not ready yet, still keep Supabase Auth account active across browsers
      if (authSucceeded) {
        const authProfile: UserProfile = {
          id: authUserId,
          username: cleanUsername,
          displayName,
          level,
          totalPoints: 0,
          completedStoriesCount: 0,
          averageScore: 0,
          joinedGroupIds: ['group-a1a2-club'],
          studiedWords: [],
          completedStories: [],
          createdAt: new Date().toISOString(),
        };
        activeSupabaseUser = authProfile;
        await syncUserToBrowserSupabase(authProfile);
        return { token: `supabase-browser-${authProfile.id}`, user: authProfile };
      }

      if (supabaseReachable) {
        throw new Error('Supabase kayıt işlemi tamamlanamadı.');
      }
    } catch (err) {
      if (err instanceof Error && (err.message.includes('kayıtlı') || err.message.includes('Supabase'))) {
        throw err;
      }
    }
  }

  const state = await getStaticState();
  if (state.usernameIndex[cleanLower]) {
    throw new Error('Bu kullanıcı adı zaten kayıtlı.');
  }

  const { hash, salt } = await hashStaticPassword(payload.password);
  const newUser: StaticStoredUser = {
    id: `user-${randomHex(6)}`,
    username: cleanUsername,
    displayName,
    level,
    totalPoints: 0,
    completedStoriesCount: 0,
    averageScore: 0,
    joinedGroupIds: ['group-a1a2-club'],
    studiedWords: [],
    completedStories: [],
    createdAt: new Date().toISOString(),
    passwordHash: hash,
    passwordSalt: salt,
  };

  state.users[newUser.id] = newUser;
  state.usernameIndex[cleanLower] = newUser.id;
  const defaultGroup = state.groups['group-a1a2-club'];
  if (defaultGroup && !defaultGroup.memberIds.includes(newUser.id)) {
    defaultGroup.memberIds.push(newUser.id);
  }
  persistStaticState(state);
  activeStaticUserId = newUser.id;

  return { token: `static-${newUser.id}`, user: toPublicProfile(newUser) };
}

export async function staticLoginUser(payload: {
  username: string;
  password: string;
}): Promise<{ token: string; user: UserProfile }> {
  const cleanLower = (payload.username || '').trim().toLowerCase();
  if (!cleanLower || !payload.password) {
    throw new Error('Kullanıcı adı ve şifre gereklidir.');
  }

  if (browserSupabase) {
    let rpcOrAuthChecked = false;
    try {
      const { data, error } = await browserSupabase.rpc('lexi_verify_account', {
        p_username_lower: cleanLower,
        p_password: payload.password,
      });
      if (!error) {
        rpcOrAuthChecked = true;
      }
      if (!error && data) {
        const profile = rowToUserProfile(data as DbUserRow);
        activeSupabaseUser = profile;
        return { token: `supabase-browser-${profile.id}`, user: profile };
      }

      // Fallback to Supabase Auth email/password sign-in across browsers
      const { data: authData, error: authErr } = await browserSupabase.auth.signInWithPassword({
        email: toAuthEmail(cleanLower),
        password: payload.password,
      });
      if (!authErr && authData?.user) {
        const { data: userRows } = await browserSupabase
          .from('lexi_users')
          .select('*')
          .eq('username_lower', cleanLower)
          .limit(1);

        if (Array.isArray(userRows) && userRows.length > 0) {
          const profile = rowToUserProfile(userRows[0] as DbUserRow);
          activeSupabaseUser = profile;
          return { token: `supabase-browser-${profile.id}`, user: profile };
        }

        const meta = (authData.user.user_metadata || {}) as Record<string, unknown>;
        const profile: UserProfile = {
          id: authData.user.id,
          username: typeof meta.username === 'string' ? meta.username : cleanLower,
          displayName: typeof meta.display_name === 'string' ? meta.display_name : cleanLower,
          level: isValidCEFRLevel(meta.level) ? meta.level : 'A1',
          totalPoints: 0,
          completedStoriesCount: 0,
          averageScore: 0,
          joinedGroupIds: ['group-a1a2-club'],
          studiedWords: [],
          completedStories: [],
          createdAt: authData.user.created_at || new Date().toISOString(),
        };
        activeSupabaseUser = profile;
        await syncUserToBrowserSupabase(profile);
        return { token: `supabase-browser-${profile.id}`, user: profile };
      }
      if (authErr) {
        rpcOrAuthChecked = true;
      }
    } catch {
      // fall through to local static store on network failure
    }

    const isSeedDemo = cleanLower === 'elif_a2' || cleanLower === 'can_a1';
    if (rpcOrAuthChecked && !isSeedDemo) {
      throw new Error('Kullanıcı adı veya şifre hatalı.');
    }
  }

  const state = await getStaticState();
  const userId = state.usernameIndex[cleanLower];
  const user = userId ? state.users[userId] : undefined;
  if (!user) {
    throw new Error('Kullanıcı adı veya şifre hatalı.');
  }

  const check = await hashStaticPassword(payload.password, user.passwordSalt);
  if (check.hash !== user.passwordHash) {
    throw new Error('Kullanıcı adı veya şifre hatalı.');
  }

  activeStaticUserId = user.id;
  return { token: `static-${user.id}`, user: toPublicProfile(user) };
}

export async function staticLogoutUser(): Promise<void> {
  activeStaticUserId = null;
  activeSupabaseUser = null;
}

export async function staticUpdateProfile(payload: {
  displayName?: string;
  level?: CEFRLevel;
}): Promise<{ user: UserProfile }> {
  if (activeSupabaseUser) {
    const updated: UserProfile = {
      ...activeSupabaseUser,
      displayName: payload.displayName?.trim()
        ? payload.displayName.trim().slice(0, 40)
        : activeSupabaseUser.displayName,
      level: payload.level && isValidCEFRLevel(payload.level) ? payload.level : activeSupabaseUser.level,
    };
    activeSupabaseUser = updated;
    await syncUserToBrowserSupabase(updated);
    return { user: updated };
  }

  const state = await getStaticState();
  const user = activeStaticUserId ? state.users[activeStaticUserId] : undefined;
  if (!user) {
    throw new Error('Oturum açmanız gerekiyor.');
  }
  if (payload.displayName?.trim()) {
    user.displayName = payload.displayName.trim().slice(0, 40);
  }
  if (payload.level && isValidCEFRLevel(payload.level)) {
    user.level = payload.level;
  }
  persistStaticState(state);
  return { user: toPublicProfile(user) };
}

export async function staticFetchStories(): Promise<{ stories: Story[] }> {
  if (browserSupabase) {
    try {
      const { data, error } = await browserSupabase
        .from('lexi_stories')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && Array.isArray(data) && data.length > 0) {
        const merged = new Map<string, Story>();
        for (const seed of SEED_STORIES) {
          merged.set(seed.id, seed);
        }
        for (const row of data as Record<string, unknown>[]) {
          merged.set(String(row.id), {
            id: String(row.id),
            title: String(row.title),
            level: isValidCEFRLevel(row.level) ? row.level : 'A1',
            category: String(row.category || 'Okuma'),
            estimatedMinutes: Number(row.estimated_minutes) || 3,
            paragraphs: Array.isArray(row.paragraphs) ? (row.paragraphs as string[]) : [],
            targetWords: Array.isArray(row.target_words) ? (row.target_words as Story['targetWords']) : [],
            fillBlanks: Array.isArray(row.fill_blanks) ? (row.fill_blanks as Story['fillBlanks']) : [],
            comprehension: Array.isArray(row.comprehension)
              ? (row.comprehension as Story['comprehension'])
              : [],
            source: (row.source as Story['source']) || 'cached',
            createdAt: String(row.created_at || new Date().toISOString()),
          });
        }
        const stories = Array.from(merged.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        return { stories };
      }
    } catch {
      // fall through to seed stories
    }
  }

  const state = await getStaticState();
  return { stories: state.stories };
}

export async function staticGenerateStory(payload: {
  level: CEFRLevel;
  topic: string;
}): Promise<{ story: Story; usedFallback: boolean; fromCache?: boolean; note?: string }> {
  if (browserSupabase) {
    try {
      const { data, error } = await browserSupabase.functions.invoke('lexi-ai', {
        body: {
          action: 'generate_story',
          level: payload.level,
          topic: payload.topic,
        },
      });
      if (!error && data && typeof data === 'object' && (data as { story?: Story }).story) {
        const aiStory = (data as { story: Story }).story;
        // Persist generated story to Supabase lexi_stories & local state
        try {
          await browserSupabase.from('lexi_stories').upsert(
            {
              id: aiStory.id,
              title: aiStory.title,
              level: aiStory.level,
              category: aiStory.category,
              estimated_minutes: aiStory.estimatedMinutes,
              paragraphs: aiStory.paragraphs,
              target_words: aiStory.targetWords,
              fill_blanks: aiStory.fillBlanks,
              comprehension: aiStory.comprehension,
              source: aiStory.source,
              created_at: aiStory.createdAt,
            },
            { onConflict: 'id' }
          );
        } catch {
          // ignore if RLS prevents story insert
        }
        const state = await getStaticState();
        if (!state.stories.some((s) => s.id === aiStory.id)) {
          state.stories.unshift(aiStory);
          persistStaticState(state);
        }
        return { story: aiStory, usedFallback: false };
      }
    } catch {
      // fall through to curated fallback below
    }
  }

  const { stories } = await staticFetchStories();
  const levelMatches = stories.filter((s) => s.level === payload.level);
  const pool = levelMatches.length > 0 ? levelMatches : stories;
  const cleanTopic = (payload.topic || '').trim().toLowerCase();
  const topicMatch = cleanTopic
    ? pool.find(
        (s) =>
          s.title.toLowerCase().includes(cleanTopic) ||
          s.category.toLowerCase().includes(cleanTopic)
      )
    : undefined;
  const chosen = topicMatch || pool[Math.floor(Math.random() * pool.length)] || SEED_STORIES[0];

  const note = browserSupabase
    ? 'Özel konuyla sınırsız AI hikâye üretimi için Supabase Edge Function (lexi-ai) ve GEMINI_API_KEY sırrının Supabase üzerinde dağıtılmış olması gerekir; şimdilik seçili seviyedeki hazır hikâye sunuldu.'
    : 'Statik yayın modunda yapay zekâ sunucusu bağlı olmadığı için seçili seviyeye uygun hazır hikâye sunuldu.';

  return {
    story: chosen,
    usedFallback: true,
    fromCache: true,
    note,
  };
}

export async function staticGenerateGrammarExamples(payload: {
  topicId: string;
  focusType: GrammarFocusType;
  contextPrompt?: string;
}): Promise<{
  examples: GrammarExampleSentence[];
  usedFallback: boolean;
  fromCache?: boolean;
  note?: string;
}> {
  const topic = GRAMMAR_TOPICS.find((t) => t.id === payload.topicId) || GRAMMAR_TOPICS[0];

  if (browserSupabase) {
    try {
      const { data, error } = await browserSupabase.functions.invoke('lexi-ai', {
        body: {
          action: 'grammar_examples',
          topicId: topic.id,
          topicTitle: topic.title,
          turkishTitle: topic.turkishTitle,
          level: topic.level,
          formulaText: topic.formulaText,
          focusType: payload.focusType,
          contextPrompt: payload.contextPrompt || 'Günlük hayat',
        },
      });
      const parsed = data as { examples?: GrammarExampleSentence[] } | null;
      if (!error && parsed && Array.isArray(parsed.examples) && parsed.examples.length > 0) {
        return { examples: parsed.examples, usedFallback: false };
      }
    } catch {
      // fall through to curated examples
    }
  }

  const filtered =
    payload.focusType === 'mixed'
      ? topic.defaultExamples
      : topic.defaultExamples.filter((ex) => ex.polarity === payload.focusType);

  return {
    examples: filtered.length > 0 ? filtered : topic.defaultExamples,
    usedFallback: true,
    note: 'Konu için hazırlanmış örnek cümleler gösteriliyor.',
  };
}

export async function staticGenerateGrammarPractice(payload: {
  topicId: string;
  contextPrompt?: string;
}): Promise<GrammarPracticeSet & { fromCache?: boolean }> {
  const topic = GRAMMAR_TOPICS.find((t) => t.id === payload.topicId) || GRAMMAR_TOPICS[0];

  if (browserSupabase) {
    try {
      const { data, error } = await browserSupabase.functions.invoke('lexi-ai', {
        body: {
          action: 'grammar_practice',
          topicId: topic.id,
          topicTitle: topic.title,
          turkishTitle: topic.turkishTitle,
          level: topic.level,
          formulaText: topic.formulaText,
          contextPrompt: payload.contextPrompt || 'Günlük hayat',
        },
      });
      const parsed = data as GrammarPracticeSet | null;
      if (
        !error &&
        parsed &&
        Array.isArray(parsed.fillBlanks) &&
        parsed.fillBlanks.length > 0 &&
        Array.isArray(parsed.qaItems) &&
        parsed.qaItems.length > 0
      ) {
        return { ...parsed, usedFallback: false };
      }
    } catch {
      // fall through to curated practice set
    }
  }

  return getFallbackGrammarPracticeSet(
    payload.topicId,
    'Konuya özel aktif boşluk doldurma ve soru-cevap alıştırmaları hazırlandı.'
  );
}

export async function staticLookupWord(payload: {
  word: string;
  sentence: string;
  storyId?: string;
  storyTitle?: string;
  level?: CEFRLevel;
}): Promise<{ lookup: WordLookupResult; user: UserProfile | null }> {
  const cleanWord = (payload.word || '').replace(/[^a-zA-Z'-]/g, '').toLowerCase();
  if (!cleanWord) {
    throw new Error('Geçerli bir İngilizce kelime seçin.');
  }

  const { stories } = await staticFetchStories();
  const storyObj = payload.storyId ? stories.find((s) => s.id === payload.storyId) : undefined;
  const effectiveTitle = payload.storyTitle || storyObj?.title || 'Okuma Parçası';

  let lookupResult: WordLookupResult | null = null;

  if (storyObj) {
    const targetHit = storyObj.targetWords.find((tw) => tw.word.toLowerCase() === cleanWord);
    if (targetHit) {
      lookupResult = {
        word: targetHit.word,
        partOfSpeech: targetHit.partOfSpeech,
        phonetic: targetHit.phonetic,
        contextualTurkish: targetHit.contextualTurkish,
        storySentence: payload.sentence || targetHit.storySentence,
        otherMeanings: targetHit.otherMeanings,
        source: 'story',
      };
    }
  }

  if (!lookupResult && browserSupabase) {
    try {
      const { data, error } = await browserSupabase.functions.invoke('lexi-ai', {
        body: {
          action: 'lookup_word',
          word: cleanWord,
          sentence: payload.sentence,
          storyTitle: effectiveTitle,
          level: payload.level || storyObj?.level || 'A1',
        },
      });
      const parsed = data as { lookup?: WordLookupResult } | null;
      if (!error && parsed?.lookup?.contextualTurkish) {
        lookupResult = parsed.lookup;
      }
    } catch {
      // fall through to local fallback dictionary
    }
  }

  if (!lookupResult && FALLBACK_DICTIONARY[cleanWord]) {
    const entry = FALLBACK_DICTIONARY[cleanWord];
    lookupResult = {
      word: cleanWord,
      partOfSpeech: entry.partOfSpeech,
      phonetic: entry.phonetic,
      contextualTurkish: entry.contextualTurkish,
      storySentence: payload.sentence || '',
      otherMeanings: entry.otherMeanings,
      source: 'fallback',
    };
  }

  if (!lookupResult) {
    lookupResult = {
      word: cleanWord,
      partOfSpeech: 'sözcük',
      contextualTurkish: `"${cleanWord}" — cümle bağlamındaki kullanım`,
      storySentence: payload.sentence || '',
      otherMeanings: [
        {
          turkish: 'İncelenen hikâye kelimesi (çevrimdışı sözlük)',
          contextLabel: 'Okuma pratiği',
          englishExample: payload.sentence || `Look at the word "${cleanWord}" in context.`,
          turkishTranslation: 'Bu kelime çalışma listenize kaydedildi.',
        },
      ],
      source: 'fallback',
    };
  }

  const upsertStudiedWord = (studiedWords: StudiedWord[]): StudiedWord[] => {
    const list = [...studiedWords];
    const idx = list.findIndex((sw) => sw.word.toLowerCase() === lookupResult!.word.toLowerCase());
    if (idx >= 0) {
      const existing = {
        ...list[idx],
        lookupCount: list[idx].lookupCount + 1,
        studiedAt: new Date().toISOString(),
        contextualTurkish: lookupResult!.contextualTurkish,
        otherMeanings: lookupResult!.otherMeanings,
      };
      list.splice(idx, 1);
      list.unshift(existing);
    } else {
      list.unshift({
        word: lookupResult!.word,
        partOfSpeech: lookupResult!.partOfSpeech,
        contextualTurkish: lookupResult!.contextualTurkish,
        storyTitle: effectiveTitle,
        storyId: storyObj?.id || 'custom',
        otherMeanings: lookupResult!.otherMeanings,
        studiedAt: new Date().toISOString(),
        lookupCount: 1,
      });
    }
    return list.slice(0, 200);
  };

  if (activeSupabaseUser) {
    const updated: UserProfile = {
      ...activeSupabaseUser,
      studiedWords: upsertStudiedWord(activeSupabaseUser.studiedWords),
    };
    computeUserStats(updated);
    activeSupabaseUser = updated;
    await syncUserToBrowserSupabase(updated);
    return { lookup: lookupResult, user: updated };
  }

  const state = await getStaticState();
  const user = activeStaticUserId ? state.users[activeStaticUserId] : undefined;
  let updatedProfile: UserProfile | null = null;
  if (user) {
    user.studiedWords = upsertStudiedWord(user.studiedWords);
    computeUserStats(user);
    persistStaticState(state);
    updatedProfile = toPublicProfile(user);
  }

  return { lookup: lookupResult, user: updatedProfile };
}

export async function staticSubmitStoryAnswers(
  storyId: string,
  blankAnswers: Record<string, string>,
  comprehensionAnswers: Record<string, string>
) {
  const { stories } = await staticFetchStories();
  const story = stories.find((s) => s.id === storyId);
  if (!story) {
    throw new Error('Hikâye bulunamadı.');
  }

  const blankResults = story.fillBlanks.map((fb) => {
    const userAnswer = typeof blankAnswers[fb.id] === 'string' ? blankAnswers[fb.id].trim() : '';
    const isCorrect = userAnswer.toLowerCase() === fb.answer.trim().toLowerCase();
    return {
      id: fb.id,
      userAnswer,
      correctAnswer: fb.answer,
      isCorrect,
      explanationTr: fb.explanationTr,
      sentenceBefore: fb.sentenceBefore,
      sentenceAfter: fb.sentenceAfter,
    };
  });

  const correctBlanks = blankResults.filter((r) => r.isCorrect).length;
  const totalBlanks = story.fillBlanks.length || 1;
  const score = Math.round((correctBlanks / totalBlanks) * 100);

  const compResults = story.comprehension.map((cq) => {
    const userAnswer =
      typeof comprehensionAnswers[cq.id] === 'string' ? comprehensionAnswers[cq.id].trim() : '';
    const isCorrect = userAnswer === cq.correctAnswer;
    return {
      id: cq.id,
      question: cq.question,
      userAnswer,
      correctAnswer: cq.correctAnswer,
      isCorrect,
      explanationTr: cq.explanationTr,
    };
  });
  const comprehensionCorrect = compResults.filter((c) => c.isCorrect).length;

  const record: CompletedStoryRecord = {
    storyId: story.id,
    storyTitle: story.title,
    level: story.level,
    score,
    correctBlanks,
    totalBlanks,
    comprehensionCorrect,
    comprehensionTotal: story.comprehension.length,
    completedAt: new Date().toISOString(),
  };

  let updatedUser: UserProfile;
  if (activeSupabaseUser) {
    const prevIdx = activeSupabaseUser.completedStories.findIndex((c) => c.storyId === story.id);
    const nextCompleted = [...activeSupabaseUser.completedStories];
    if (prevIdx >= 0) nextCompleted[prevIdx] = record;
    else nextCompleted.unshift(record);
    updatedUser = { ...activeSupabaseUser, completedStories: nextCompleted };
    computeUserStats(updatedUser);
    activeSupabaseUser = updatedUser;
    await syncUserToBrowserSupabase(updatedUser);
  } else {
    const state = await getStaticState();
    const user = activeStaticUserId ? state.users[activeStaticUserId] : undefined;
    if (!user) throw new Error('Oturum açmanız gerekiyor.');
    const prevIdx = user.completedStories.findIndex((c) => c.storyId === story.id);
    if (prevIdx >= 0) user.completedStories[prevIdx] = record;
    else user.completedStories.unshift(record);
    computeUserStats(user);
    persistStaticState(state);
    updatedUser = toPublicProfile(user);
  }

  return {
    score,
    correctBlanks,
    totalBlanks,
    blankResults,
    compResults,
    comprehensionCorrect,
    comprehensionTotal: story.comprehension.length,
    user: updatedUser,
  };
}

export async function staticFetchGroups(): Promise<{ groups: StudyGroup[] }> {
  if (browserSupabase) {
    try {
      const [groupsRes, usersRes] = await Promise.all([
        browserSupabase.from('lexi_groups').select('*').order('created_at', { ascending: false }),
        browserSupabase.from('lexi_users').select('*'),
      ]);
      if (!groupsRes.error && Array.isArray(groupsRes.data)) {
        const usersMap: Record<string, UserProfile> = {};
        for (const row of (usersRes.data || []) as DbUserRow[]) {
          const p = rowToUserProfile(row);
          usersMap[p.id] = p;
        }
        const groups = groupsRes.data.map((g: Record<string, unknown>) =>
          buildStaticGroupView(
            {
              id: String(g.id),
              name: String(g.name),
              description: String(g.description || ''),
              inviteCode: String(g.invite_code),
              levelFocus: (g.level_focus || 'A1-C2') as GroupLevelFocus,
              createdBy: String(g.created_by),
              memberIds: Array.isArray(g.member_ids) ? (g.member_ids as string[]) : [],
              createdAt: String(g.created_at || new Date().toISOString()),
            },
            usersMap
          )
        );
        return { groups };
      }
    } catch {
      // fall through
    }
  }

  const state = await getStaticState();
  const usersMap: Record<string, UserProfile> = {};
  for (const u of Object.values(state.users)) {
    usersMap[u.id] = toPublicProfile(u);
  }
  const groups = Object.values(state.groups)
    .map((g) => buildStaticGroupView(g, usersMap))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return { groups };
}

export async function staticCreateGroup(payload: {
  name: string;
  description: string;
  levelFocus: GroupLevelFocus;
}): Promise<{ group: StudyGroup; user: UserProfile }> {
  const cleanName = (payload.name || '').trim();
  if (cleanName.length < 2 || cleanName.length > 50) {
    throw new Error('Grup adı 2-50 karakter arasında olmalıdır.');
  }

  const newGroup: StudyGroup = {
    id: `group-${randomHex(5)}`,
    name: cleanName,
    description: payload.description?.trim()
      ? payload.description.trim().slice(0, 160)
      : 'İngilizce okuma ve kelime çalışma grubu.',
    inviteCode: randomHex(3).toUpperCase(),
    levelFocus: payload.levelFocus || 'A1-C2',
    createdBy: activeSupabaseUser?.id || activeStaticUserId || 'anonymous',
    memberIds: [activeSupabaseUser?.id || activeStaticUserId || 'anonymous'],
    createdAt: new Date().toISOString(),
  };

  if (browserSupabase && activeSupabaseUser) {
    await browserSupabase.from('lexi_groups').upsert({
      id: newGroup.id,
      name: newGroup.name,
      description: newGroup.description,
      invite_code: newGroup.inviteCode,
      level_focus: newGroup.levelFocus,
      created_by: newGroup.createdBy,
      member_ids: newGroup.memberIds,
      created_at: newGroup.createdAt,
    });
    const updatedUser: UserProfile = {
      ...activeSupabaseUser,
      joinedGroupIds: Array.from(new Set([...activeSupabaseUser.joinedGroupIds, newGroup.id])),
    };
    activeSupabaseUser = updatedUser;
    await syncUserToBrowserSupabase(updatedUser);
    return {
      group: buildStaticGroupView(newGroup, { [updatedUser.id]: updatedUser }),
      user: updatedUser,
    };
  }

  const state = await getStaticState();
  const user = activeStaticUserId ? state.users[activeStaticUserId] : undefined;
  if (!user) throw new Error('Oturum açmanız gerekiyor.');
  newGroup.createdBy = user.id;
  newGroup.memberIds = [user.id];
  state.groups[newGroup.id] = newGroup;
  state.groupMessages[newGroup.id] = [];
  if (!user.joinedGroupIds.includes(newGroup.id)) {
    user.joinedGroupIds.push(newGroup.id);
  }
  persistStaticState(state);

  const usersMap: Record<string, UserProfile> = {};
  for (const u of Object.values(state.users)) usersMap[u.id] = toPublicProfile(u);
  return {
    group: buildStaticGroupView(newGroup, usersMap),
    user: toPublicProfile(user),
  };
}

export async function staticJoinGroup(payload: {
  groupId?: string;
  inviteCode?: string;
}): Promise<{ group: StudyGroup; user: UserProfile }> {
  const { groups } = await staticFetchGroups();
  const target = payload.groupId
    ? groups.find((g) => g.id === payload.groupId)
    : payload.inviteCode?.trim()
      ? groups.find((g) => g.inviteCode.toUpperCase() === payload.inviteCode!.trim().toUpperCase())
      : undefined;

  if (!target) {
    throw new Error('Grup veya davet kodu bulunamadı.');
  }

  if (browserSupabase && activeSupabaseUser) {
    const memberIds = Array.from(new Set([...target.memberIds, activeSupabaseUser.id]));
    await browserSupabase
      .from('lexi_groups')
      .update({ member_ids: memberIds })
      .eq('id', target.id);
    const updatedUser: UserProfile = {
      ...activeSupabaseUser,
      joinedGroupIds: Array.from(new Set([...activeSupabaseUser.joinedGroupIds, target.id])),
    };
    activeSupabaseUser = updatedUser;
    await syncUserToBrowserSupabase(updatedUser);
    return {
      group: { ...target, memberIds },
      user: updatedUser,
    };
  }

  const state = await getStaticState();
  const user = activeStaticUserId ? state.users[activeStaticUserId] : undefined;
  if (!user) throw new Error('Oturum açmanız gerekiyor.');
  const grp = state.groups[target.id];
  if (!grp) throw new Error('Grup bulunamadı.');
  if (!grp.memberIds.includes(user.id)) grp.memberIds.push(user.id);
  if (!user.joinedGroupIds.includes(grp.id)) user.joinedGroupIds.push(grp.id);
  persistStaticState(state);

  const usersMap: Record<string, UserProfile> = {};
  for (const u of Object.values(state.users)) usersMap[u.id] = toPublicProfile(u);
  return {
    group: buildStaticGroupView(grp, usersMap),
    user: toPublicProfile(user),
  };
}

export async function staticFetchGroupMessages(
  groupId: string
): Promise<{ messages: GroupMessage[] }> {
  if (browserSupabase) {
    try {
      const { data, error } = await browserSupabase
        .from('lexi_group_messages')
        .select('*')
        .eq('group_id', groupId)
        .order('created_at', { ascending: true })
        .limit(100);
      if (!error && Array.isArray(data)) {
        const messages: GroupMessage[] = data.map((row: Record<string, unknown>) => ({
          id: String(row.id),
          groupId: String(row.group_id),
          senderId: String(row.sender_id),
          senderUsername: String(row.sender_username),
          senderDisplayName: String(row.sender_display_name),
          type: row.type === 'story_share' ? 'story_share' : 'text',
          text: String(row.text),
          sharedStory: (row.shared_story as GroupMessage['sharedStory']) || undefined,
          createdAt: String(row.created_at || new Date().toISOString()),
        }));
        return { messages };
      }
    } catch {
      // fall through
    }
  }

  const state = await getStaticState();
  return { messages: (state.groupMessages[groupId] || []).slice(-100) };
}

export async function staticSendGroupMessage(
  groupId: string,
  payload: {
    text: string;
    type?: 'text' | 'story_share';
    sharedStory?: {
      storyId: string;
      storyTitle: string;
      level: CEFRLevel;
      score?: number;
    };
  }
): Promise<{ message: GroupMessage }> {
  const cleanText = (payload.text || '').trim();
  if (!cleanText || cleanText.length > 500) {
    throw new Error('Mesaj 1-500 karakter arasında olmalıdır.');
  }

  const staticUser = activeStaticUserId
    ? (await getStaticState()).users[activeStaticUserId]
    : undefined;
  const sender = activeSupabaseUser || (staticUser ? toPublicProfile(staticUser) : null);
  if (!sender) {
    throw new Error('Oturum açmanız gerekiyor.');
  }

  const message: GroupMessage = {
    id: `msg-${randomHex(6)}`,
    groupId,
    senderId: sender.id,
    senderUsername: sender.username,
    senderDisplayName: sender.displayName,
    type: payload.type === 'story_share' && payload.sharedStory ? 'story_share' : 'text',
    text: cleanText,
    sharedStory: payload.sharedStory,
    createdAt: new Date().toISOString(),
  };

  if (browserSupabase && activeSupabaseUser) {
    await browserSupabase.from('lexi_group_messages').upsert({
      id: message.id,
      group_id: message.groupId,
      sender_id: message.senderId,
      sender_username: message.senderUsername,
      sender_display_name: message.senderDisplayName,
      type: message.type,
      text: message.text,
      shared_story: message.sharedStory || null,
      created_at: message.createdAt,
    });
    return { message };
  }

  const state = await getStaticState();
  if (!state.groupMessages[groupId]) {
    state.groupMessages[groupId] = [];
  }
  state.groupMessages[groupId].push(message);
  if (state.groupMessages[groupId].length > 200) {
    state.groupMessages[groupId] = state.groupMessages[groupId].slice(-200);
  }
  persistStaticState(state);
  return { message };
}
