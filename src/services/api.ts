import {
  CEFRLevel,
  GrammarExampleSentence,
  GrammarFocusType,
  GrammarPracticeSet,
  GroupLevelFocus,
  GroupMessage,
  Story,
  StudyGroup,
  UserProfile,
  WordLookupResult,
} from '../types.ts';
import {
  isBrowserSupabaseConfigured,
  staticCreateGroup,
  staticFetchGroupMessages,
  staticFetchGroups,
  staticFetchStories,
  staticGenerateGrammarExamples,
  staticGenerateGrammarPractice,
  staticGenerateStory,
  staticGetCurrentUser,
  staticJoinGroup,
  staticLoginUser,
  staticLogoutUser,
  staticLookupWord,
  staticRegisterUser,
  staticSendGroupMessage,
  staticSubmitStoryAnswers,
  staticUpdateProfile,
} from './staticFallback.ts';

// Keep auth token strictly in memory (never in localStorage)
let inMemoryToken: string | null = null;

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

function detectStaticOnlyHost(): boolean {
  if (API_BASE_URL) return false;
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host.endsWith('.github.io') ||
    host.endsWith('.pages.dev') ||
    host.endsWith('.netlify.app') ||
    window.location.protocol === 'file:'
  );
}

let backendUnavailable = detectStaticOnlyHost();

class BackendUnavailableError extends Error {
  constructor() {
    super('Backend API unavailable on static host');
    this.name = 'BackendUnavailableError';
  }
}

export function isStaticFallbackActive(): boolean {
  return backendUnavailable;
}

export function isCloudSyncEnabled(): boolean {
  return !backendUnavailable || isBrowserSupabaseConfigured();
}

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  if (backendUnavailable) {
    throw new BackendUnavailableError();
  }

  const targetUrl = API_BASE_URL ? `${API_BASE_URL}${url}` : url;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (inMemoryToken) {
    headers['Authorization'] = `Bearer ${inMemoryToken}`;
  }

  let res: Response;
  try {
    res = await fetch(targetUrl, {
      ...options,
      headers,
      credentials: API_BASE_URL ? 'omit' : 'include',
    });
  } catch {
    backendUnavailable = true;
    throw new BackendUnavailableError();
  }

  // GitHub Pages / static hosts return 404, 405, or HTML instead of JSON for /api/*
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (
    res.status === 405 ||
    (res.status === 404 && !contentType.includes('application/json')) ||
    (res.ok && contentType.includes('text/html'))
  ) {
    backendUnavailable = true;
    throw new BackendUnavailableError();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 404 && !data?.error) {
      backendUnavailable = true;
      throw new BackendUnavailableError();
    }
    throw new Error(data.error || `İstek başarısız (${res.status})`);
  }
  return data as T;
}

async function withStaticFallback<T>(
  remoteFn: () => Promise<T>,
  fallbackFn: () => Promise<T>
): Promise<T> {
  if (backendUnavailable) {
    return fallbackFn();
  }
  try {
    return await remoteFn();
  } catch (err) {
    if (err instanceof BackendUnavailableError) {
      return fallbackFn();
    }
    throw err;
  }
}

export async function registerUser(payload: {
  username: string;
  password: string;
  displayName?: string;
  level: CEFRLevel;
}): Promise<{ token: string; user: UserProfile }> {
  const data = await withStaticFallback(
    () =>
      apiFetch<{ token: string; user: UserProfile }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    () => staticRegisterUser(payload)
  );
  setAuthToken(data.token);
  return data;
}

export async function loginUser(payload: {
  username: string;
  password: string;
}): Promise<{ token: string; user: UserProfile }> {
  const data = await withStaticFallback(
    () =>
      apiFetch<{ token: string; user: UserProfile }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    () => staticLoginUser(payload)
  );
  setAuthToken(data.token);
  return data;
}

export async function logoutUser(): Promise<void> {
  await withStaticFallback(
    () => apiFetch('/api/auth/logout', { method: 'POST' }),
    () => staticLogoutUser()
  );
  setAuthToken(null);
}

export async function getCurrentUser(): Promise<{ user: UserProfile } | null> {
  if (backendUnavailable) {
    return staticGetCurrentUser();
  }
  try {
    return await apiFetch<{ user: UserProfile }>('/api/auth/me');
  } catch (err) {
    if (err instanceof BackendUnavailableError) {
      return staticGetCurrentUser();
    }
    return null;
  }
}

export async function updateProfile(payload: {
  displayName?: string;
  level?: CEFRLevel;
}): Promise<{ user: UserProfile }> {
  return withStaticFallback(
    () =>
      apiFetch<{ user: UserProfile }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    () => staticUpdateProfile(payload)
  );
}

export async function fetchStories(): Promise<{ stories: Story[] }> {
  return withStaticFallback(
    () => apiFetch<{ stories: Story[] }>('/api/stories'),
    () => staticFetchStories()
  );
}

export async function generateStory(payload: {
  level: CEFRLevel;
  topic: string;
  fresh?: boolean;
}): Promise<{ story: Story; usedFallback: boolean; fromCache?: boolean; note?: string }> {
  return withStaticFallback(
    () =>
      apiFetch('/api/stories/generate', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    () => staticGenerateStory(payload)
  );
}

export async function generateGrammarExamples(payload: {
  topicId: string;
  focusType: GrammarFocusType;
  contextPrompt: string;
  fresh?: boolean;
}): Promise<{
  examples: GrammarExampleSentence[];
  usedFallback: boolean;
  fromCache?: boolean;
  note?: string;
}> {
  return withStaticFallback(
    () =>
      apiFetch('/api/grammar/examples', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    () => staticGenerateGrammarExamples(payload)
  );
}

export async function generateGrammarPractice(payload: {
  topicId: string;
  contextPrompt: string;
  fresh?: boolean;
}): Promise<GrammarPracticeSet & { fromCache?: boolean }> {
  return withStaticFallback(
    () =>
      apiFetch('/api/grammar/practice', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    () => staticGenerateGrammarPractice(payload)
  );
}

export async function lookupWord(payload: {
  word: string;
  sentence: string;
  storyId?: string;
  storyTitle?: string;
  level?: CEFRLevel;
}): Promise<{ lookup: WordLookupResult; user: UserProfile | null }> {
  return withStaticFallback(
    () =>
      apiFetch('/api/words/lookup', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    () => staticLookupWord(payload)
  );
}

export interface SubmitStoryResponse {
  score: number;
  correctBlanks: number;
  totalBlanks: number;
  blankResults: {
    id: string;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    explanationTr: string;
    sentenceBefore: string;
    sentenceAfter: string;
  }[];
  compResults: {
    id: string;
    question: string;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    explanationTr: string;
  }[];
  comprehensionCorrect: number;
  comprehensionTotal: number;
  user: UserProfile;
}

export async function submitStoryAnswers(
  storyId: string,
  blankAnswers: Record<string, string>,
  comprehensionAnswers: Record<string, string>
): Promise<SubmitStoryResponse> {
  return withStaticFallback(
    () =>
      apiFetch<SubmitStoryResponse>(`/api/stories/${encodeURIComponent(storyId)}/submit`, {
        method: 'POST',
        body: JSON.stringify({ blankAnswers, comprehensionAnswers }),
      }),
    () => staticSubmitStoryAnswers(storyId, blankAnswers, comprehensionAnswers)
  );
}

export async function fetchGroups(): Promise<{ groups: StudyGroup[] }> {
  return withStaticFallback(
    () => apiFetch<{ groups: StudyGroup[] }>('/api/groups'),
    () => staticFetchGroups()
  );
}

export async function createGroup(payload: {
  name: string;
  description: string;
  levelFocus: GroupLevelFocus;
}): Promise<{ group: StudyGroup; user: UserProfile }> {
  return withStaticFallback(
    () =>
      apiFetch('/api/groups', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    () => staticCreateGroup(payload)
  );
}

export async function joinGroup(payload: {
  groupId?: string;
  inviteCode?: string;
}): Promise<{ group: StudyGroup; user: UserProfile }> {
  return withStaticFallback(
    () =>
      apiFetch('/api/groups/join', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    () => staticJoinGroup(payload)
  );
}

export async function fetchGroupMessages(groupId: string): Promise<{ messages: GroupMessage[] }> {
  return withStaticFallback(
    () => apiFetch(`/api/groups/${encodeURIComponent(groupId)}/messages`),
    () => staticFetchGroupMessages(groupId)
  );
}

export async function sendGroupMessage(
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
  return withStaticFallback(
    () =>
      apiFetch(`/api/groups/${encodeURIComponent(groupId)}/messages`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    () => staticSendGroupMessage(groupId, payload)
  );
}

export type WsEvent =
  | { type: 'chat:message'; groupId: string; message: GroupMessage }
  | { type: 'group:leaderboard_update'; groupId: string; group: StudyGroup };

export function createGroupWebSocket(onEvent: (event: WsEvent) => void): {
  subscribeGroup: (groupId: string) => void;
  close: () => void;
} {
  if (backendUnavailable || typeof window === 'undefined') {
    return {
      subscribeGroup: () => {},
      close: () => {},
    };
  }

  let ws: WebSocket | null = null;
  let closedByClient = false;
  let reconnectTimer: number | null = null;

  const connect = () => {
    if (closedByClient || backendUnavailable) return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const tokenParam = inMemoryToken ? `?token=${encodeURIComponent(inMemoryToken)}` : '';
    const wsBase = API_BASE_URL
      ? API_BASE_URL.replace(/^http/, 'ws')
      : `${protocol}//${window.location.host}`;
    ws = new WebSocket(`${wsBase}/ws${tokenParam}`);

    ws.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(ev.data) as WsEvent;
        onEvent(parsed);
      } catch {
        // ignore invalid frames
      }
    };

    ws.onclose = () => {
      if (!closedByClient && !backendUnavailable) {
        reconnectTimer = window.setTimeout(connect, 2500);
      }
    };
  };

  connect();

  return {
    subscribeGroup: (groupId: string) => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'subscribe_group', groupId }));
      }
    },
    close: () => {
      closedByClient = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      ws?.close();
    },
  };
}
