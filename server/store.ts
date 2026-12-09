import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  CEFRLevel,
  GroupMessage,
  Story,
  StudyGroup,
  UserProfile,
  WordLookupResult,
} from '../src/types.ts';
import { SEED_STORIES } from '../src/data/seedStories.ts';

export interface StoredUser extends UserProfile {
  passwordHash: string;
  passwordSalt: string;
}

export interface DatabaseSchema {
  users: Record<string, StoredUser>;
  usernameIndex: Record<string, string>; // lowercase username -> userId
  stories: Story[];
  wordCache: Record<string, WordLookupResult>; // key: `${word.toLowerCase()}::${contextHash}`
  groups: Record<string, StudyGroup>;
  groupMessages: Record<string, GroupMessage[]>; // groupId -> messages
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

export function verifyPassword(password: string, storedHash: string, storedSalt: string): boolean {
  const derived = crypto.scryptSync(password, storedSalt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function createInitialDatabase(): DatabaseSchema {
  const demoId = 'user-demo-elif';
  const peerId = 'user-peer-can';
  const demoCreds = hashPassword('demo1234');
  const peerCreds = hashPassword('peer1234');

  const demoUser: StoredUser = {
    id: demoId,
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
        otherMeanings: SEED_STORIES[0].targetWords[3].otherMeanings,
        studiedAt: '2026-12-06T10:15:00.000Z',
        lookupCount: 2,
      },
      {
        word: 'raise',
        partOfSpeech: 'fiil',
        contextualTurkish: 'yetiştirmek, tarımını yapmak',
        storyTitle: 'The Story of Oranges',
        storyId: 'story-oranges',
        otherMeanings: SEED_STORIES[1].targetWords[6].otherMeanings,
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
    passwordHash: demoCreds.hash,
    passwordSalt: demoCreds.salt,
  };

  const peerUser: StoredUser = {
    id: peerId,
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
    passwordHash: peerCreds.hash,
    passwordSalt: peerCreds.salt,
  };

  const groups: Record<string, StudyGroup> = {
    'group-a1a2-club': {
      id: 'group-a1a2-club',
      name: 'A1-A2 Okuma Kulübü',
      description: 'Her gün 1 kısa hikâye okuyup boşluk doldurma puanlarımızı paylaşıyoruz.',
      inviteCode: 'READ101',
      levelFocus: 'A1-A2',
      createdBy: demoId,
      memberIds: [demoId, peerId],
      createdAt: '2026-12-01T08:30:00.000Z',
    },
    'group-daily-words': {
      id: 'group-daily-words',
      name: 'Günlük Kelime Avcıları',
      description: 'Çok anlamlı İngilizce kelimeleri bağlam içinde öğrenen çalışma grubu.',
      inviteCode: 'KELIME2',
      levelFocus: 'A2',
      createdBy: demoId,
      memberIds: [demoId],
      createdAt: '2026-12-03T12:00:00.000Z',
    },
  };

  const groupMessages: Record<string, GroupMessage[]> = {
    'group-a1a2-club': [
      {
        id: 'msg-seed-1',
        groupId: 'group-a1a2-club',
        senderId: peerId,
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
        senderId: demoId,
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
        senderId: demoId,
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
  };

  return {
    users: {
      [demoId]: demoUser,
      [peerId]: peerUser,
    },
    usernameIndex: {
      [demoUser.username.toLowerCase()]: demoId,
      [peerUser.username.toLowerCase()]: peerId,
    },
    stories: [...SEED_STORIES],
    wordCache: {},
    groups,
    groupMessages,
  };
}

class JsonStore {
  private data: DatabaseSchema;
  private writePending = false;
  private writing = false;

  constructor() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_PATH)) {
      try {
        const raw = fs.readFileSync(DB_PATH, 'utf-8');
        const parsed = JSON.parse(raw) as DatabaseSchema;
        this.data = parsed;
        // Ensure seed stories exist if missing
        const existingIds = new Set(this.data.stories.map((s) => s.id));
        for (const seed of SEED_STORIES) {
          if (!existingIds.has(seed.id)) {
            this.data.stories.push(seed);
          }
        }
      } catch {
        this.data = createInitialDatabase();
        this.persistSync();
      }
    } else {
      this.data = createInitialDatabase();
      this.persistSync();
    }
  }

  get state(): DatabaseSchema {
    return this.data;
  }

  persist(): void {
    this.writePending = true;
    if (!this.writing) {
      this.flush();
    }
  }

  private flush(): void {
    if (!this.writePending) {
      this.writing = false;
      return;
    }
    this.writing = true;
    this.writePending = false;
    try {
      this.persistSync();
    } finally {
      if (this.writePending) {
        setImmediate(() => this.flush());
      } else {
        this.writing = false;
      }
    }
  }

  private persistSync(): void {
    const tmpPath = `${DB_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf-8');
    fs.renameSync(tmpPath, DB_PATH);
  }
}

export const db = new JsonStore();

export function toPublicProfile(user: StoredUser): UserProfile {
  const { passwordHash: _h, passwordSalt: _s, ...publicProfile } = user;
  return publicProfile;
}

export function computeUserStats(user: StoredUser): void {
  const count = user.completedStories.length;
  user.completedStoriesCount = count;
  if (count === 0) {
    user.totalPoints = 0;
    user.averageScore = 0;
    return;
  }
  const sum = user.completedStories.reduce((acc, item) => acc + item.score, 0);
  user.totalPoints = sum;
  user.averageScore = Math.round(sum / count);
}

export function buildGroupView(group: StudyGroup): StudyGroup {
  const members = group.memberIds
    .map((id) => db.state.users[id])
    .filter((u): u is StoredUser => Boolean(u))
    .map((u) => ({
      userId: u.id,
      username: u.username,
      displayName: u.displayName,
      level: u.level as CEFRLevel,
      totalPoints: u.totalPoints,
      completedStoriesCount: u.completedStoriesCount,
      averageScore: u.averageScore,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || b.averageScore - a.averageScore);

  return {
    ...group,
    members,
  };
}
