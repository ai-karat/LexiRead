import { createClient, RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import {
  CEFRLevel,
  CompletedStoryRecord,
  ComprehensionQuestion,
  FillBlankItem,
  GroupLevelFocus,
  GroupMessage,
  isValidCEFRLevel,
  Story,
  StudiedWord,
  StudyGroup,
  TargetWord,
  WordLookupResult,
} from '../src/types.ts';
import { SEED_STORIES } from '../src/data/seedStories.ts';
import { buildGroupView, db, hashPassword, StoredUser } from './store.ts';

function stripWrappingQuotes(raw?: string): string {
  if (!raw) return '';
  return raw.trim().replace(/^['"]+|['"]+$/g, '').trim();
}

function normalizeSupabaseUrl(raw?: string): string | null {
  let value = stripWrappingQuotes(raw);
  if (!value) return null;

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

const supabaseUrl = normalizeSupabaseUrl(process.env.SUPABASE_URL);
const serviceRoleKey = stripWrappingQuotes(process.env.SUPABASE_SERVICE_ROLE_KEY);
const anonKey = stripWrappingQuotes(process.env.SUPABASE_ANON_KEY);
const supabaseKey = serviceRoleKey || anonKey;
const usingServiceRole = Boolean(serviceRoleKey);

function toAuthEmail(usernameLower: string): string {
  return `${usernameLower}@users.lexiread.app`;
}

function createSafeServerSupabase(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseKey) return null;
  try {
    return createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  } catch {
    return null;
  }
}

export const supabaseClient: SupabaseClient | null = createSafeServerSupabase();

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

interface DbStoryRow {
  id: string;
  title: string;
  level: string;
  category: string;
  estimated_minutes: number;
  paragraphs: string[];
  target_words: TargetWord[];
  fill_blanks: FillBlankItem[];
  comprehension: ComprehensionQuestion[];
  source: 'curated' | 'gemini' | 'cached';
  created_at: string;
}

interface DbGroupRow {
  id: string;
  name: string;
  description: string;
  invite_code: string;
  level_focus: string;
  created_by: string;
  member_ids: string[];
  created_at: string;
}

interface DbMessageRow {
  id: string;
  group_id: string;
  sender_id: string;
  sender_username: string;
  sender_display_name: string;
  type: 'text' | 'story_share';
  text: string;
  shared_story?: GroupMessage['sharedStory'] | null;
  created_at: string;
}

export type SupabaseRealtimeBridge = (event: {
  type: 'chat:message' | 'group:leaderboard_update';
  groupId: string;
  message?: GroupMessage;
  group?: StudyGroup;
}) => void;

class SupabaseSyncManager {
  public configured = Boolean(supabaseClient);
  public schemaReady = false;
  private lastProbeAt = 0;
  private realtimeChannel: RealtimeChannel | null = null;
  private realtimeBridge: SupabaseRealtimeBridge | null = null;

  private rowToStoredUser(row: DbUserRow, existing?: StoredUser): StoredUser {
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
      passwordHash: existing?.passwordHash || '',
      passwordSalt: existing?.passwordSalt || '',
    };
  }

  private storedUserToRow(user: StoredUser): DbUserRow {
    return {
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
    };
  }

  private rowToStory(row: DbStoryRow): Story {
    return {
      id: row.id,
      title: row.title,
      level: isValidCEFRLevel(row.level) ? row.level : 'A1',
      category: row.category,
      estimatedMinutes: Number(row.estimated_minutes) || 3,
      paragraphs: Array.isArray(row.paragraphs) ? row.paragraphs : [],
      targetWords: Array.isArray(row.target_words) ? row.target_words : [],
      fillBlanks: Array.isArray(row.fill_blanks) ? row.fill_blanks : [],
      comprehension: Array.isArray(row.comprehension) ? row.comprehension : [],
      source: row.source || 'cached',
      createdAt: row.created_at || new Date().toISOString(),
    };
  }

  private storyToRow(story: Story): DbStoryRow {
    return {
      id: story.id,
      title: story.title,
      level: story.level,
      category: story.category,
      estimated_minutes: story.estimatedMinutes,
      paragraphs: story.paragraphs,
      target_words: story.targetWords,
      fill_blanks: story.fillBlanks,
      comprehension: story.comprehension,
      source: story.source,
      created_at: story.createdAt,
    };
  }

  private rowToGroup(row: DbGroupRow): StudyGroup {
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      inviteCode: row.invite_code,
      levelFocus: (row.level_focus || 'A1-C2') as GroupLevelFocus,
      createdBy: row.created_by,
      memberIds: Array.isArray(row.member_ids) ? row.member_ids : [],
      createdAt: row.created_at || new Date().toISOString(),
    };
  }

  private groupToRow(group: StudyGroup): DbGroupRow {
    return {
      id: group.id,
      name: group.name,
      description: group.description,
      invite_code: group.inviteCode,
      level_focus: group.levelFocus,
      created_by: group.createdBy,
      member_ids: group.memberIds,
      created_at: group.createdAt,
    };
  }

  private rowToMessage(row: DbMessageRow): GroupMessage {
    return {
      id: row.id,
      groupId: row.group_id,
      senderId: row.sender_id,
      senderUsername: row.sender_username,
      senderDisplayName: row.sender_display_name,
      type: row.type === 'story_share' ? 'story_share' : 'text',
      text: row.text,
      sharedStory: row.shared_story || undefined,
      createdAt: row.created_at || new Date().toISOString(),
    };
  }

  private messageToRow(msg: GroupMessage): DbMessageRow {
    return {
      id: msg.id,
      group_id: msg.groupId,
      sender_id: msg.senderId,
      sender_username: msg.senderUsername,
      sender_display_name: msg.senderDisplayName,
      type: msg.type,
      text: msg.text,
      shared_story: msg.sharedStory || null,
      created_at: msg.createdAt,
    };
  }

  async init(bridge?: SupabaseRealtimeBridge): Promise<boolean> {
    if (bridge) {
      this.realtimeBridge = bridge;
    }
    if (!supabaseClient) return false;
    this.lastProbeAt = Date.now();

    try {
      const { error: probeError } = await supabaseClient
        .from('lexi_stories')
        .select('id')
        .limit(1);

      if (probeError) {
        if (probeError.code === 'PGRST205') {
          console.info(
            'Supabase project connected; run supabase/schema.sql in SQL Editor to activate cloud persistence.'
          );
        } else {
          console.warn('Supabase probe warning:', probeError.message);
        }
        this.schemaReady = false;
        return false;
      }

      this.schemaReady = true;
      await this.hydrateAllFromSupabase();
      this.subscribeRealtime();
      return true;
    } catch (err) {
      console.warn('Supabase init fallback:', err instanceof Error ? err.message : err);
      this.schemaReady = false;
      return false;
    }
  }

  async ensureConnected(): Promise<boolean> {
    if (!supabaseClient) return false;
    if (this.schemaReady) return true;
    if (Date.now() - this.lastProbeAt < 5_000) return false;
    return this.init();
  }

  private async hydrateAllFromSupabase(): Promise<void> {
    if (!supabaseClient || !this.schemaReady) return;

    const [usersRes, storiesRes, cacheRes, groupsRes, msgsRes] = await Promise.all([
      supabaseClient.from('lexi_users').select('*'),
      supabaseClient.from('lexi_stories').select('*').order('created_at', { ascending: false }),
      supabaseClient.from('lexi_word_cache').select('cache_key, payload').limit(400),
      supabaseClient.from('lexi_groups').select('*').order('created_at', { ascending: false }),
      supabaseClient.from('lexi_group_messages').select('*').order('created_at', { ascending: true }).limit(500),
    ]);

    const remoteUserIds = new Set<string>();
    if (usersRes.data && Array.isArray(usersRes.data)) {
      for (const row of usersRes.data as DbUserRow[]) {
        remoteUserIds.add(row.id);
        const existing = db.state.users[row.id];
        db.state.users[row.id] = this.rowToStoredUser(row, existing);
        db.state.usernameIndex[row.username_lower] = row.id;
      }
    }

    // Backfill any local-only users created before schema.sql was executed
    const localOnlyUsers = Object.values(db.state.users).filter((u) => !remoteUserIds.has(u.id));
    if (localOnlyUsers.length > 0) {
      await supabaseClient
        .from('lexi_users')
        .upsert(localOnlyUsers.map((u) => this.storedUserToRow(u)), { onConflict: 'id' });
    }

    // Ensure curated seed stories exist in Supabase
    const remoteStories = (storiesRes.data || []) as DbStoryRow[];
    const remoteStoryIds = new Set(remoteStories.map((s) => s.id));
    const missingSeeds = SEED_STORIES.filter((s) => !remoteStoryIds.has(s.id));
    if (missingSeeds.length > 0) {
      await supabaseClient
        .from('lexi_stories')
        .upsert(missingSeeds.map((s) => this.storyToRow(s)), { onConflict: 'id' });
    }

    const mergedStoriesMap = new Map<string, Story>();
    for (const s of SEED_STORIES) {
      mergedStoriesMap.set(s.id, s);
    }
    for (const row of remoteStories) {
      mergedStoriesMap.set(row.id, this.rowToStory(row));
    }
    db.state.stories = Array.from(mergedStoriesMap.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    if (cacheRes.data && Array.isArray(cacheRes.data)) {
      for (const item of cacheRes.data as { cache_key: string; payload: WordLookupResult }[]) {
        if (item.cache_key && item.payload) {
          db.state.wordCache[item.cache_key] = item.payload;
        }
      }
    }

    if (groupsRes.data && Array.isArray(groupsRes.data) && groupsRes.data.length > 0) {
      for (const row of groupsRes.data as DbGroupRow[]) {
        const g = this.rowToGroup(row);
        db.state.groups[g.id] = g;
        if (!db.state.groupMessages[g.id]) {
          db.state.groupMessages[g.id] = [];
        }
      }
    }

    if (msgsRes.data && Array.isArray(msgsRes.data)) {
      const grouped: Record<string, GroupMessage[]> = {};
      for (const row of msgsRes.data as DbMessageRow[]) {
        const msg = this.rowToMessage(row);
        if (!grouped[msg.groupId]) grouped[msg.groupId] = [];
        grouped[msg.groupId].push(msg);
      }
      for (const [gid, list] of Object.entries(grouped)) {
        db.state.groupMessages[gid] = list;
      }
    }

    db.persist();
    console.info(`Supabase connected: synced ${db.state.stories.length} stories and ${Object.keys(db.state.users).length} profiles.`);
  }

  private subscribeRealtime(): void {
    if (!supabaseClient || this.realtimeChannel) return;

    this.realtimeChannel = supabaseClient
      .channel('lexiread-postgres-sync')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'lexi_group_messages' },
        (payload) => {
          const row = payload.new as DbMessageRow | undefined;
          if (!row?.id || !row?.group_id) return;
          const msg = this.rowToMessage(row);
          if (!db.state.groupMessages[msg.groupId]) {
            db.state.groupMessages[msg.groupId] = [];
          }
          if (!db.state.groupMessages[msg.groupId].some((m) => m.id === msg.id)) {
            db.state.groupMessages[msg.groupId].push(msg);
            db.persist();
          }
          this.realtimeBridge?.({
            type: 'chat:message',
            groupId: msg.groupId,
            message: msg,
          });
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'lexi_groups' },
        (payload) => {
          const row = payload.new as DbGroupRow | undefined;
          if (!row?.id) return;
          const grp = this.rowToGroup(row);
          db.state.groups[grp.id] = grp;
          db.persist();
          this.realtimeBridge?.({
            type: 'group:leaderboard_update',
            groupId: grp.id,
            group: buildGroupView(grp),
          });
        }
      )
      .subscribe();
  }

  async registerUser(
    username: string,
    password: string,
    displayName: string,
    level: CEFRLevel,
    fallbackUser: StoredUser
  ): Promise<{ user: StoredUser; conflict?: boolean }> {
    let effectiveUser = fallbackUser;
    const usernameLower = username.toLowerCase();
    const authEmail = toAuthEmail(usernameLower);

    // 1. Register in Supabase Auth (auth.users) so users appear in Authentication -> Users
    if (supabaseClient) {
      try {
        if (usingServiceRole) {
          const { data: authData, error: authErr } = await supabaseClient.auth.admin.createUser({
            email: authEmail,
            password,
            email_confirm: true,
            user_metadata: { username, display_name: displayName, level },
          });
          if (authErr && authErr.message.toLowerCase().includes('already')) {
            return { user: fallbackUser, conflict: true };
          }
          if (authData?.user?.id) {
            effectiveUser = { ...fallbackUser, id: authData.user.id };
          }
        } else {
          const { data: authData, error: authErr } = await supabaseClient.auth.signUp({
            email: authEmail,
            password,
            options: {
              data: { username, display_name: displayName, level },
            },
          });
          if (authErr) {
            const msg = authErr.message.toLowerCase();
            if (msg.includes('already registered') || msg.includes('already exists')) {
              return { user: fallbackUser, conflict: true };
            }
            console.warn('Supabase auth.signUp note:', authErr.message);
          } else if (authData?.user?.id) {
            effectiveUser = { ...fallbackUser, id: authData.user.id };
          }
        }
      } catch (err) {
        console.warn('Supabase auth registration fallback:', err instanceof Error ? err.message : err);
      }
    }

    // 2. Persist profile + credentials into Postgres tables when schema.sql is applied
    const ready = await this.ensureConnected();
    if (!ready || !supabaseClient) {
      return { user: effectiveUser };
    }

    const { data, error } = await supabaseClient.rpc('lexi_register_account', {
      p_user_id: effectiveUser.id,
      p_username: username,
      p_username_lower: usernameLower,
      p_display_name: displayName,
      p_level: level,
      p_password: password,
      p_default_group_id: 'group-a1a2-club',
    });

    if (error) {
      if (error.message.includes('USERNAME_EXISTS')) {
        return { user: effectiveUser, conflict: true };
      }
      console.warn('Supabase register RPC fallback:', error.message);
      return { user: effectiveUser };
    }

    if (data && typeof data === 'object') {
      const synced = this.rowToStoredUser(data as DbUserRow, effectiveUser);
      db.state.users[synced.id] = synced;
      db.state.usernameIndex[usernameLower] = synced.id;
      const defaultGroup = db.state.groups['group-a1a2-club'];
      if (defaultGroup && !defaultGroup.memberIds.includes(synced.id)) {
        defaultGroup.memberIds.push(synced.id);
      }
      db.persist();
      return { user: synced };
    }
    return { user: effectiveUser };
  }

  async verifyLogin(usernameLower: string, password: string): Promise<StoredUser | null> {
    if (supabaseClient) {
      // Check Supabase Postgres RPC when schema is ready
      const ready = await this.ensureConnected();
      if (ready) {
        const { data, error } = await supabaseClient.rpc('lexi_verify_account', {
          p_username_lower: usernameLower,
          p_password: password,
        });

        if (!error && data) {
          const row = data as DbUserRow;
          const creds = hashPassword(password);
          const hydrated = this.rowToStoredUser(row, {
            ...(db.state.users[row.id] || {}),
            id: row.id,
            username: row.username,
            displayName: row.display_name,
            level: isValidCEFRLevel(row.level) ? row.level : 'A1',
            totalPoints: row.total_points,
            completedStoriesCount: row.completed_stories_count,
            averageScore: row.average_score,
            joinedGroupIds: row.joined_group_ids,
            studiedWords: row.studied_words,
            completedStories: row.completed_stories,
            createdAt: row.created_at,
            passwordHash: creds.hash,
            passwordSalt: creds.salt,
          });
          db.state.users[hydrated.id] = hydrated;
          db.state.usernameIndex[usernameLower] = hydrated.id;
          db.persist();
          return hydrated;
        }
      }

      // Fallback check against Supabase Auth when email confirmation is disabled
      try {
        const { data: authData, error: authErr } = await supabaseClient.auth.signInWithPassword({
          email: toAuthEmail(usernameLower),
          password,
        });
        if (!authErr && authData?.user) {
          const meta = (authData.user.user_metadata || {}) as Record<string, unknown>;
          const existing = db.state.users[authData.user.id];
          const creds = hashPassword(password);
          const profile: StoredUser = existing || {
            id: authData.user.id,
            username: typeof meta.username === 'string' ? meta.username : usernameLower,
            displayName: typeof meta.display_name === 'string' ? meta.display_name : usernameLower,
            level: isValidCEFRLevel(meta.level) ? meta.level : 'A1',
            totalPoints: 0,
            completedStoriesCount: 0,
            averageScore: 0,
            joinedGroupIds: ['group-a1a2-club'],
            studiedWords: [],
            completedStories: [],
            createdAt: authData.user.created_at || new Date().toISOString(),
            passwordHash: creds.hash,
            passwordSalt: creds.salt,
          };
          db.state.users[profile.id] = profile;
          db.state.usernameIndex[usernameLower] = profile.id;
          db.persist();
          return profile;
        }
      } catch {
        // ignore and let caller return 401
      }
    }

    return null;
  }

  async syncUser(user: StoredUser): Promise<void> {
    if (!(await this.ensureConnected()) || !supabaseClient) return;
    const { error } = await supabaseClient
      .from('lexi_users')
      .upsert(this.storedUserToRow(user), { onConflict: 'id' });
    if (error) {
      console.warn('Supabase syncUser warning:', error.message);
    }
  }

  async syncStory(story: Story): Promise<void> {
    if (!(await this.ensureConnected()) || !supabaseClient) return;
    const { error } = await supabaseClient
      .from('lexi_stories')
      .upsert(this.storyToRow(story), { onConflict: 'id' });
    if (error) {
      console.warn('Supabase syncStory warning:', error.message);
    }
  }

  async syncWordCache(cacheKey: string, word: string, payload: WordLookupResult): Promise<void> {
    if (!(await this.ensureConnected()) || !supabaseClient) return;
    const { error } = await supabaseClient.from('lexi_word_cache').upsert(
      {
        cache_key: cacheKey,
        word,
        payload,
      },
      { onConflict: 'cache_key' }
    );
    if (error) {
      console.warn('Supabase syncWordCache warning:', error.message);
    }
  }

  async syncGroup(group: StudyGroup): Promise<void> {
    if (!(await this.ensureConnected()) || !supabaseClient) return;
    const { error } = await supabaseClient
      .from('lexi_groups')
      .upsert(this.groupToRow(group), { onConflict: 'id' });
    if (error) {
      console.warn('Supabase syncGroup warning:', error.message);
    }
  }

  async syncGroupMessage(message: GroupMessage): Promise<void> {
    if (!(await this.ensureConnected()) || !supabaseClient) return;
    const { error } = await supabaseClient
      .from('lexi_group_messages')
      .upsert(this.messageToRow(message), { onConflict: 'id' });
    if (error) {
      console.warn('Supabase syncGroupMessage warning:', error.message);
    }
  }

  async fetchLatestGroupMessages(groupId: string): Promise<GroupMessage[] | null> {
    if (!(await this.ensureConnected()) || !supabaseClient) return null;
    const { data, error } = await supabaseClient
      .from('lexi_group_messages')
      .select('*')
      .eq('group_id', groupId)
      .order('created_at', { ascending: true })
      .limit(100);
    if (error || !data) return null;
    const messages = (data as DbMessageRow[]).map((r) => this.rowToMessage(r));
    db.state.groupMessages[groupId] = messages;
    db.persist();
    return messages;
  }
}

export const supabaseSync = new SupabaseSyncManager();
