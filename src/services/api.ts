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

// Keep auth token strictly in memory (never in localStorage)
let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (inMemoryToken) {
    headers['Authorization'] = `Bearer ${inMemoryToken}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `İstek başarısız (${res.status})`);
  }
  return data as T;
}

export async function registerUser(payload: {
  username: string;
  password: string;
  displayName?: string;
  level: CEFRLevel;
}): Promise<{ token: string; user: UserProfile }> {
  const data = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAuthToken(data.token);
  return data;
}

export async function loginUser(payload: {
  username: string;
  password: string;
}): Promise<{ token: string; user: UserProfile }> {
  const data = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAuthToken(data.token);
  return data;
}

export async function logoutUser(): Promise<void> {
  await apiFetch('/api/auth/logout', { method: 'POST' });
  setAuthToken(null);
}

export async function getCurrentUser(): Promise<{ user: UserProfile } | null> {
  try {
    return await apiFetch<{ user: UserProfile }>('/api/auth/me');
  } catch {
    return null;
  }
}

export async function updateProfile(payload: {
  displayName?: string;
  level?: CEFRLevel;
}): Promise<{ user: UserProfile }> {
  return apiFetch<{ user: UserProfile }>('/api/profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function fetchStories(): Promise<{ stories: Story[] }> {
  return apiFetch<{ stories: Story[] }>('/api/stories');
}

export async function generateStory(payload: {
  level: CEFRLevel;
  topic: string;
  fresh?: boolean;
}): Promise<{ story: Story; usedFallback: boolean; fromCache?: boolean; note?: string }> {
  return apiFetch('/api/stories/generate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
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
  return apiFetch('/api/grammar/examples', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function generateGrammarPractice(payload: {
  topicId: string;
  contextPrompt: string;
  fresh?: boolean;
}): Promise<GrammarPracticeSet & { fromCache?: boolean }> {
  return apiFetch('/api/grammar/practice', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function lookupWord(payload: {
  word: string;
  sentence: string;
  storyId?: string;
  storyTitle?: string;
  level?: CEFRLevel;
}): Promise<{ lookup: WordLookupResult; user: UserProfile | null }> {
  return apiFetch('/api/words/lookup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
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
  return apiFetch<SubmitStoryResponse>(`/api/stories/${encodeURIComponent(storyId)}/submit`, {
    method: 'POST',
    body: JSON.stringify({ blankAnswers, comprehensionAnswers }),
  });
}

export async function fetchGroups(): Promise<{ groups: StudyGroup[] }> {
  return apiFetch<{ groups: StudyGroup[] }>('/api/groups');
}

export async function createGroup(payload: {
  name: string;
  description: string;
  levelFocus: GroupLevelFocus;
}): Promise<{ group: StudyGroup; user: UserProfile }> {
  return apiFetch('/api/groups', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function joinGroup(payload: {
  groupId?: string;
  inviteCode?: string;
}): Promise<{ group: StudyGroup; user: UserProfile }> {
  return apiFetch('/api/groups/join', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchGroupMessages(groupId: string): Promise<{ messages: GroupMessage[] }> {
  return apiFetch(`/api/groups/${encodeURIComponent(groupId)}/messages`);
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
  return apiFetch(`/api/groups/${encodeURIComponent(groupId)}/messages`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export type WsEvent =
  | { type: 'chat:message'; groupId: string; message: GroupMessage }
  | { type: 'group:leaderboard_update'; groupId: string; group: StudyGroup };

export function createGroupWebSocket(onEvent: (event: WsEvent) => void): {
  subscribeGroup: (groupId: string) => void;
  close: () => void;
} {
  let ws: WebSocket | null = null;
  let closedByClient = false;
  let reconnectTimer: number | null = null;

  const connect = () => {
    if (closedByClient) return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const tokenParam = inMemoryToken ? `?token=${encodeURIComponent(inMemoryToken)}` : '';
    ws = new WebSocket(`${protocol}//${window.location.host}/ws${tokenParam}`);

    ws.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(ev.data) as WsEvent;
        onEvent(parsed);
      } catch {
        // ignore invalid frames
      }
    };

    ws.onclose = () => {
      if (!closedByClient) {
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
