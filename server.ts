import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import path from 'path';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import {
  buildGroupView,
  computeUserStats,
  db,
  hashPassword,
  StoredUser,
  toPublicProfile,
  verifyPassword,
} from './server/store.ts';
import {
  generateGrammarExamples,
  generateGrammarPractice,
  generateStoryForLevel,
  getFallbackGrammarPractice,
  lookupWordWithAI,
} from './server/geminiService.ts';
import { supabaseSync } from './server/supabaseStore.ts';
import { GRAMMAR_TOPICS } from './src/data/grammarCurriculum.ts';
import {
  CEFRLevel,
  GrammarExampleSentence,
  GrammarFocusType,
  GrammarPracticeSet,
  GroupLevelFocus,
  GroupMessage,
  isValidCEFRLevel,
  StudyGroup,
} from './src/types.ts';

const PORT = 3000;
const SESSION_COOKIE = 'lexiread_session';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface TokenPayload {
  userId: string;
  exp: number;
}

function createToken(userId: string): string {
  const payload: TokenPayload = {
    userId,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string | undefined): TokenPayload | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as TokenPayload;
    if (!parsed.userId || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      result[key] = val;
    }
  }
  return result;
}

function extractTokenFromReq(req: http.IncomingMessage): { token?: string; viaCookie: boolean } {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return { token: authHeader.slice(7).trim(), viaCookie: false };
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE]) {
    return { token: cookies[SESSION_COOKIE], viaCookie: true };
  }
  return { viaCookie: false };
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [`${SESSION_COOKIE}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

interface AuthedRequest extends Request {
  user?: StoredUser;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const { token, viaCookie } = extractTokenFromReq(req);
  if (viaCookie && req.method !== 'GET' && req.method !== 'HEAD') {
    const xRequested = req.headers['x-requested-with'];
    if (xRequested !== 'XMLHttpRequest') {
      res.status(403).json({ error: 'Güvenlik doğrulaması başarısız.' });
      return;
    }
  }
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Oturum açmanız gerekiyor.' });
    return;
  }
  const user = db.state.users[payload.userId];
  if (!user) {
    res.status(401).json({ error: 'Kullanıcı bulunamadı.' });
    return;
  }
  req.user = user;
  next();
}

function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const { token } = extractTokenFromReq(req);
  const payload = verifyToken(token);
  if (payload && db.state.users[payload.userId]) {
    req.user = db.state.users[payload.userId];
  }
  next();
}

// Per-user AI generation rate limiter (6 requests per 10 mins)
const aiRateWindowMs = 10 * 60 * 1000;
const aiRateLimitMap = new Map<string, number[]>();

function checkAiRateLimit(userKey: string): boolean {
  const now = Date.now();
  const timestamps = (aiRateLimitMap.get(userKey) || []).filter((t) => now - t < aiRateWindowMs);
  if (timestamps.length >= 10) {
    aiRateLimitMap.set(userKey, timestamps);
    return false;
  }
  timestamps.push(now);
  aiRateLimitMap.set(userKey, timestamps);
  return true;
}

const grammarExamplesCache = new Map<string, GrammarExampleSentence[]>();
const grammarPracticeCache = new Map<string, GrammarPracticeSet>();

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  // Active WS clients mapped to userId + subscribed groupIds
  interface WsClient {
    ws: WebSocket;
    userId: string;
    groupIds: Set<string>;
  }
  const wsClients = new Set<WsClient>();

  function broadcastToGroup(groupId: string, event: unknown): void {
    const payload = JSON.stringify(event);
    for (const client of wsClients) {
      if (client.ws.readyState === WebSocket.OPEN && client.groupIds.has(groupId)) {
        client.ws.send(payload);
      }
    }
  }

  server.on('upgrade', (request, socket, head) => {
    const reqUrl = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
    if (reqUrl.pathname !== '/ws') {
      // Allow Vite HMR or non-app upgrades to fall through if not /ws
      return;
    }

    const queryToken = reqUrl.searchParams.get('token') || undefined;
    const { token: headerOrCookieToken } = extractTokenFromReq(request);
    const payload = verifyToken(queryToken || headerOrCookieToken);
    if (!payload || !db.state.users[payload.userId]) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(request, socket, head, (ws) => {
      const user = db.state.users[payload.userId];
      const client: WsClient = {
        ws,
        userId: user.id,
        groupIds: new Set(user.joinedGroupIds),
      };
      wsClients.add(client);

      ws.on('message', (raw) => {
        try {
          const msg = JSON.parse(raw.toString()) as { type?: string; groupId?: string };
          if (msg.type === 'subscribe_group' && typeof msg.groupId === 'string') {
            const currentUser = db.state.users[client.userId];
            if (currentUser && currentUser.joinedGroupIds.includes(msg.groupId)) {
              client.groupIds.add(msg.groupId);
            }
          }
        } catch {
          // ignore malformed WS frames
        }
      });

      ws.on('close', () => {
        wsClients.delete(client);
      });
    });
  });

  await supabaseSync.init((event) => {
    if (event.type === 'chat:message' && event.message) {
      broadcastToGroup(event.groupId, {
        type: 'chat:message',
        groupId: event.groupId,
        message: event.message,
      });
    } else if (event.type === 'group:leaderboard_update' && event.group) {
      broadcastToGroup(event.groupId, {
        type: 'group:leaderboard_update',
        groupId: event.groupId,
        group: event.group,
      });
    }
  });

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      supabaseConfigured: supabaseSync.configured,
      supabaseSchemaReady: supabaseSync.schemaReady,
      storiesCount: db.state.stories.length,
    });
  });

  // Auth routes
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    const { username, password, displayName, level } = req.body || {};
    if (typeof username !== 'string' || !/^[a-zA-Z0-9_.-]{3,24}$/.test(username.trim())) {
      res.status(400).json({ error: 'Kullanıcı adı 3-24 karakter olmalı ve yalnızca harf, rakam veya _.- içermelidir.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6 || password.length > 100) {
      res.status(400).json({ error: 'Şifre en az 6 karakter olmalıdır.' });
      return;
    }

    const cleanUsername = username.trim();
    const lower = cleanUsername.toLowerCase();
    if (db.state.usernameIndex[lower]) {
      res.status(409).json({ error: 'Bu kullanıcı adı zaten alınmış.' });
      return;
    }

    const userId = `user-${crypto.randomBytes(6).toString('hex')}`;
    const { hash, salt } = hashPassword(password);
    const chosenLevel: CEFRLevel = isValidCEFRLevel(level) ? level : 'A1';
    const cleanDisplay =
      typeof displayName === 'string' && displayName.trim().length > 0
        ? displayName.trim().slice(0, 40)
        : cleanUsername;

    const newUser: StoredUser = {
      id: userId,
      username: cleanUsername,
      displayName: cleanDisplay,
      level: chosenLevel,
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

    const supaReg = await supabaseSync.registerUser(
      cleanUsername,
      password,
      cleanDisplay,
      chosenLevel,
      newUser
    );
    if (supaReg.conflict) {
      res.status(409).json({ error: 'Bu kullanıcı adı zaten alınmış.' });
      return;
    }

    const finalUser = supaReg.user;
    db.state.users[finalUser.id] = finalUser;
    db.state.usernameIndex[lower] = finalUser.id;
    const defaultGroup = db.state.groups['group-a1a2-club'];
    if (defaultGroup && !defaultGroup.memberIds.includes(finalUser.id)) {
      defaultGroup.memberIds.push(finalUser.id);
    }
    db.persist();

    const token = createToken(finalUser.id);
    setSessionCookie(req, res, token);
    res.status(201).json({ token, user: toPublicProfile(finalUser) });
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Kullanıcı adı ve şifre zorunludur.' });
      return;
    }
    const lower = username.trim().toLowerCase();
    const userId = db.state.usernameIndex[lower];
    let user = userId ? db.state.users[userId] : undefined;
    let authenticated = false;

    if (
      user &&
      user.passwordHash &&
      user.passwordSalt &&
      verifyPassword(password, user.passwordHash, user.passwordSalt)
    ) {
      authenticated = true;
    } else {
      const supaUser = await supabaseSync.verifyLogin(lower, password);
      if (supaUser) {
        user = supaUser;
        authenticated = true;
      }
    }

    if (!user || !authenticated) {
      res.status(401).json({ error: 'Kullanıcı adı veya şifre hatalı.' });
      return;
    }
    const token = createToken(user.id);
    setSessionCookie(req, res, token);
    res.json({ token, user: toPublicProfile(user) });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
    res.json({ user: toPublicProfile(req.user!) });
  });

  app.patch('/api/profile', requireAuth, async (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const { displayName, level } = req.body || {};
    if (typeof displayName === 'string' && displayName.trim().length > 0) {
      user.displayName = displayName.trim().slice(0, 40);
    }
    if (isValidCEFRLevel(level)) {
      user.level = level;
    }
    db.persist();
    await supabaseSync.syncUser(user);
    res.json({ user: toPublicProfile(user) });
  });

  // Stories
  app.get('/api/stories', (_req: Request, res: Response) => {
    const stories = [...db.state.stories].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    res.json({ stories });
  });

  app.post('/api/stories/generate', requireAuth, async (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const { level, topic, fresh } = req.body || {};
    const targetLevel: CEFRLevel = isValidCEFRLevel(level) ? level : 'A1';
    const cleanTopic = typeof topic === 'string' ? topic.trim().slice(0, 80) : 'Everyday life in London';

    // Smart caching: reuse recent cached AI story on the exact same topic+level unless fresh=true
    if (!fresh && cleanTopic.length > 0) {
      const cachedMatch = db.state.stories.find(
        (s) =>
          s.source === 'gemini' &&
          s.level === targetLevel &&
          s.title.toLowerCase().includes(cleanTopic.toLowerCase())
      );
      if (cachedMatch) {
        res.json({
          story: cachedMatch,
          usedFallback: false,
          fromCache: true,
          note: 'Aynı konuda önbellekte bulunan AI hikâye hızla yüklendi (kota tasarrufu).',
        });
        return;
      }
    }

    if (!checkAiRateLimit(user.id)) {
      const fallbackPool = db.state.stories.filter((s) => s.level === targetLevel);
      const chosen = fallbackPool[Math.floor(Math.random() * fallbackPool.length)] || db.state.stories[0];
      res.json({
        story: { ...chosen, source: 'cached' },
        usedFallback: true,
        note: 'Ücretsiz katman hız sınırını korumak için önbellekteki hikâye sunuldu. Birkaç dakika sonra yeniden AI hikâye üretebilirsiniz.',
      });
      return;
    }

    const { story, usedFallback, note } = await generateStoryForLevel(targetLevel, cleanTopic);
    if (!usedFallback) {
      db.state.stories.unshift(story);
      // Keep generated cache bounded (max 60 stories)
      if (db.state.stories.length > 60) {
        db.state.stories = db.state.stories.slice(0, 60);
      }
      db.persist();
      await supabaseSync.syncStory(story);
    }
    res.json({ story, usedFallback, note });
  });

  // Grammar Examples Generator (On-demand A1-C2 examples with caching & fallback)
  app.post('/api/grammar/examples', requireAuth, async (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const { topicId, focusType, contextPrompt, fresh } = req.body || {};
    const validTopic = GRAMMAR_TOPICS.find((t) => t.id === topicId);
    if (!validTopic) {
      res.status(400).json({ error: 'Geçerli bir gramer konusu seçin.' });
      return;
    }

    const allowedFocus: GrammarFocusType[] = ['mixed', 'positive', 'negative', 'question'];
    const validFocus: GrammarFocusType = allowedFocus.includes(focusType as GrammarFocusType)
      ? (focusType as GrammarFocusType)
      : 'mixed';
    const cleanPrompt =
      typeof contextPrompt === 'string' ? contextPrompt.trim().slice(0, 100) : 'Günlük hayat';
    const cacheKey = `${validTopic.id}::${validFocus}::${cleanPrompt.toLowerCase()}`;

    if (!fresh && grammarExamplesCache.has(cacheKey)) {
      res.json({
        examples: grammarExamplesCache.get(cacheKey),
        usedFallback: false,
        fromCache: true,
        note: 'Aynı konu için önbellekteki örnekler hızla getirildi.',
      });
      return;
    }

    if (!checkAiRateLimit(user.id)) {
      const fallback =
        validFocus === 'mixed'
          ? validTopic.defaultExamples
          : validTopic.defaultExamples.filter((ex) => ex.polarity === validFocus);
      res.json({
        examples: fallback.length > 0 ? fallback : validTopic.defaultExamples,
        usedFallback: true,
        note: 'Ücretsiz katman hız sınırı nedeniyle hazır konu örnekleri sunuldu.',
      });
      return;
    }

    const result = await generateGrammarExamples({
      topicId: validTopic.id,
      focusType: validFocus,
      contextPrompt: cleanPrompt,
    });

    if (!result.usedFallback) {
      grammarExamplesCache.set(cacheKey, result.examples);
      if (grammarExamplesCache.size > 120) {
        const firstKey = grammarExamplesCache.keys().next().value;
        if (firstKey) grammarExamplesCache.delete(firstKey);
      }
    }

    res.json(result);
  });

  // Grammar Practice Generator (Interactive fill-in-the-blank + Q&A panels)
  app.post('/api/grammar/practice', requireAuth, async (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const { topicId, contextPrompt, fresh } = req.body || {};
    const validTopic = GRAMMAR_TOPICS.find((t) => t.id === topicId);
    if (!validTopic) {
      res.status(400).json({ error: 'Geçerli bir gramer konusu seçin.' });
      return;
    }

    const cleanPrompt =
      typeof contextPrompt === 'string' ? contextPrompt.trim().slice(0, 100) : 'Günlük hayat';
    const cacheKey = `${validTopic.id}::${cleanPrompt.toLowerCase()}`;

    if (!fresh && grammarPracticeCache.has(cacheKey)) {
      const cached = grammarPracticeCache.get(cacheKey)!;
      res.json({
        ...cached,
        fromCache: true,
        note: 'Aynı konu için önbellekteki aktif etkinlik hızla getirildi.',
      });
      return;
    }

    if (!checkAiRateLimit(user.id)) {
      res.json(
        getFallbackGrammarPractice(
          validTopic.id,
          'Ücretsiz katman hız sınırı nedeniyle konuya özel hazır etkinlik seti sunuldu.'
        )
      );
      return;
    }

    const result = await generateGrammarPractice({
      topicId: validTopic.id,
      contextPrompt: cleanPrompt,
    });

    if (!result.usedFallback) {
      grammarPracticeCache.set(cacheKey, result);
      if (grammarPracticeCache.size > 120) {
        const firstKey = grammarPracticeCache.keys().next().value;
        if (firstKey) grammarPracticeCache.delete(firstKey);
      }
    }

    res.json(result);
  });

  // Word Lookup (Context-aware multi-meaning Turkish dictionary)
  app.post('/api/words/lookup', optionalAuth, async (req: AuthedRequest, res: Response) => {
    const { word, sentence, storyId, storyTitle, level } = req.body || {};
    if (typeof word !== 'string' || !word.trim()) {
      res.status(400).json({ error: 'Kelime belirtilmedi.' });
      return;
    }
    const cleanWord = word.replace(/[^a-zA-Z'-]/g, '').toLowerCase();
    if (!cleanWord) {
      res.status(400).json({ error: 'Geçerli bir İngilizce kelime seçin.' });
      return;
    }

    const cleanSentence = typeof sentence === 'string' ? sentence.trim().slice(0, 320) : '';
    const storyObj = typeof storyId === 'string' ? db.state.stories.find((s) => s.id === storyId) : undefined;
    const effectiveLevel: CEFRLevel = isValidCEFRLevel(level)
      ? level
      : isValidCEFRLevel(storyObj?.level)
        ? storyObj.level
        : 'A1';
    const effectiveTitle = typeof storyTitle === 'string' && storyTitle ? storyTitle : storyObj?.title || 'Okuma Parçası';

    let lookupResult = null;

    // 1. Check story's targetWords first
    if (storyObj) {
      const targetHit = storyObj.targetWords.find((tw) => tw.word.toLowerCase() === cleanWord);
      if (targetHit) {
        lookupResult = {
          word: targetHit.word,
          partOfSpeech: targetHit.partOfSpeech,
          phonetic: targetHit.phonetic,
          contextualTurkish: targetHit.contextualTurkish,
          storySentence: cleanSentence || targetHit.storySentence,
          otherMeanings: targetHit.otherMeanings,
          source: 'story' as const,
        };
      }
    }

    // 2. Check global wordCache
    const contextHash = crypto
      .createHash('sha1')
      .update(`${cleanWord}::${cleanSentence.toLowerCase()}`)
      .digest('hex')
      .slice(0, 10);
    const cacheKey = `${cleanWord}::${contextHash}`;

    if (!lookupResult && db.state.wordCache[cacheKey]) {
      lookupResult = { ...db.state.wordCache[cacheKey], source: 'cache' as const };
    }

    // 3. Call AI + fallback
    if (!lookupResult) {
      lookupResult = await lookupWordWithAI(cleanWord, cleanSentence, effectiveTitle, effectiveLevel);
      if (lookupResult.source === 'gemini') {
        db.state.wordCache[cacheKey] = lookupResult;
        db.persist();
        await supabaseSync.syncWordCache(cacheKey, cleanWord, lookupResult);
      }
    }

    // 4. Save to authenticated user's "İncelenen Kelimeler" list
    let updatedUser = null;
    if (req.user) {
      const existingIdx = req.user.studiedWords.findIndex(
        (sw) => sw.word.toLowerCase() === lookupResult.word.toLowerCase()
      );
      if (existingIdx >= 0) {
        const existing = req.user.studiedWords[existingIdx];
        existing.lookupCount += 1;
        existing.studiedAt = new Date().toISOString();
        existing.contextualTurkish = lookupResult.contextualTurkish;
        existing.otherMeanings = lookupResult.otherMeanings;
        // Move to top
        req.user.studiedWords.splice(existingIdx, 1);
        req.user.studiedWords.unshift(existing);
      } else {
        req.user.studiedWords.unshift({
          word: lookupResult.word,
          partOfSpeech: lookupResult.partOfSpeech,
          contextualTurkish: lookupResult.contextualTurkish,
          storyTitle: effectiveTitle,
          storyId: storyObj?.id || 'custom',
          otherMeanings: lookupResult.otherMeanings,
          studiedAt: new Date().toISOString(),
          lookupCount: 1,
        });
      }
      if (req.user.studiedWords.length > 200) {
        req.user.studiedWords = req.user.studiedWords.slice(0, 200);
      }
      db.persist();
      await supabaseSync.syncUser(req.user);
      updatedUser = toPublicProfile(req.user);
    }

    res.json({ lookup: lookupResult, user: updatedUser });
  });

  // Submit fill-in-the-blank + optional comprehension for 0-100 scoring
  app.post('/api/stories/:storyId/submit', requireAuth, async (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const { storyId } = req.params;
    const story = db.state.stories.find((s) => s.id === storyId);
    if (!story) {
      res.status(404).json({ error: 'Hikâye bulunamadı.' });
      return;
    }

    const { blankAnswers = {}, comprehensionAnswers = {} } = req.body || {};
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
    // Exact required formula: Math.round((correctCount / totalCount) * 100)
    const score = Math.round((correctBlanks / totalBlanks) * 100);

    const compResults = story.comprehension.map((cq) => {
      const userAnswer = typeof comprehensionAnswers[cq.id] === 'string' ? comprehensionAnswers[cq.id].trim() : '';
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

    const record = {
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

    // Update or add completion record (keep best/latest history cleanly)
    const prevIdx = user.completedStories.findIndex((c) => c.storyId === story.id);
    if (prevIdx >= 0) {
      user.completedStories[prevIdx] = record;
    } else {
      user.completedStories.unshift(record);
    }
    computeUserStats(user);
    db.persist();
    await supabaseSync.syncUser(user);

    // Notify joined groups in real time about leaderboard update
    for (const groupId of user.joinedGroupIds) {
      const grp = db.state.groups[groupId];
      if (grp) {
        broadcastToGroup(groupId, {
          type: 'group:leaderboard_update',
          groupId,
          group: buildGroupView(grp),
        });
      }
    }

    res.json({
      score,
      correctBlanks,
      totalBlanks,
      blankResults,
      compResults,
      comprehensionCorrect,
      comprehensionTotal: story.comprehension.length,
      user: toPublicProfile(user),
    });
  });

  // Groups & Real-time communication
  app.get('/api/groups', requireAuth, (req: AuthedRequest, res: Response) => {
    const groups = Object.values(db.state.groups)
      .map(buildGroupView)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ groups });
  });

  app.post('/api/groups', requireAuth, async (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const { name, description, levelFocus } = req.body || {};
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 50) {
      res.status(400).json({ error: 'Grup adı 2-50 karakter arasında olmalıdır.' });
      return;
    }

    const groupId = `group-${crypto.randomBytes(5).toString('hex')}`;
    const inviteCode = crypto.randomBytes(3).toString('hex').toUpperCase();
    const allowedGroupFocuses: GroupLevelFocus[] = [
      'A1',
      'A2',
      'B1',
      'B2',
      'C1',
      'C2',
      'A1-A2',
      'B1-B2',
      'C1-C2',
      'A1-C2',
    ];
    const validFocus: GroupLevelFocus = allowedGroupFocuses.includes(levelFocus as GroupLevelFocus)
      ? (levelFocus as GroupLevelFocus)
      : 'A1-C2';

    const newGroup: StudyGroup = {
      id: groupId,
      name: name.trim(),
      description:
        typeof description === 'string' && description.trim()
          ? description.trim().slice(0, 160)
          : 'İngilizce okuma ve kelime çalışma grubu.',
      inviteCode,
      levelFocus: validFocus,
      createdBy: user.id,
      memberIds: [user.id],
      createdAt: new Date().toISOString(),
    };

    db.state.groups[groupId] = newGroup;
    db.state.groupMessages[groupId] = [];
    if (!user.joinedGroupIds.includes(groupId)) {
      user.joinedGroupIds.push(groupId);
    }
    db.persist();
    await Promise.all([supabaseSync.syncGroup(newGroup), supabaseSync.syncUser(user)]);

    for (const client of wsClients) {
      if (client.userId === user.id) {
        client.groupIds.add(groupId);
      }
    }

    res.status(201).json({ group: buildGroupView(newGroup), user: toPublicProfile(user) });
  });

  app.post('/api/groups/join', requireAuth, async (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const { groupId, inviteCode } = req.body || {};

    let targetGroup: StudyGroup | undefined;
    if (typeof groupId === 'string' && db.state.groups[groupId]) {
      targetGroup = db.state.groups[groupId];
    } else if (typeof inviteCode === 'string' && inviteCode.trim()) {
      const upper = inviteCode.trim().toUpperCase();
      targetGroup = Object.values(db.state.groups).find((g) => g.inviteCode.toUpperCase() === upper);
    }

    if (!targetGroup) {
      res.status(404).json({ error: 'Grup veya davet kodu bulunamadı.' });
      return;
    }

    if (!targetGroup.memberIds.includes(user.id)) {
      targetGroup.memberIds.push(user.id);
    }
    if (!user.joinedGroupIds.includes(targetGroup.id)) {
      user.joinedGroupIds.push(targetGroup.id);
    }
    db.persist();
    await Promise.all([supabaseSync.syncGroup(targetGroup), supabaseSync.syncUser(user)]);

    for (const client of wsClients) {
      if (client.userId === user.id) {
        client.groupIds.add(targetGroup.id);
      }
    }

    const groupView = buildGroupView(targetGroup);
    broadcastToGroup(targetGroup.id, {
      type: 'group:leaderboard_update',
      groupId: targetGroup.id,
      group: groupView,
    });

    res.json({ group: groupView, user: toPublicProfile(user) });
  });

  app.get('/api/groups/:groupId/messages', requireAuth, async (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const groupId = String(req.params.groupId);
    const group = db.state.groups[groupId];
    if (!group) {
      res.status(404).json({ error: 'Grup bulunamadı.' });
      return;
    }
    if (!group.memberIds.includes(user.id)) {
      res.status(403).json({ error: 'Mesajları görmek için önce gruba katılmalısınız.' });
      return;
    }
    const remoteMessages = await supabaseSync.fetchLatestGroupMessages(groupId);
    const messages = (remoteMessages ?? db.state.groupMessages[groupId] ?? []).slice(-100);
    res.json({ messages });
  });

  app.post('/api/groups/:groupId/messages', requireAuth, async (req: AuthedRequest, res: Response) => {
    const user = req.user!;
    const groupId = String(req.params.groupId);
    const group = db.state.groups[groupId];
    if (!group) {
      res.status(404).json({ error: 'Grup bulunamadı.' });
      return;
    }
    if (!group.memberIds.includes(user.id)) {
      res.status(403).json({ error: 'Mesaj göndermek için önce gruba katılmalısınız.' });
      return;
    }

    const { text, type, sharedStory } = req.body || {};
    if (typeof text !== 'string' || text.trim().length === 0 || text.trim().length > 500) {
      res.status(400).json({ error: 'Mesaj 1-500 karakter arasında olmalıdır.' });
      return;
    }

    const message: GroupMessage = {
      id: `msg-${crypto.randomBytes(6).toString('hex')}`,
      groupId,
      senderId: user.id,
      senderUsername: user.username,
      senderDisplayName: user.displayName,
      type: type === 'story_share' && sharedStory ? 'story_share' : 'text',
      text: text.trim(),
      sharedStory:
        type === 'story_share' && sharedStory && typeof sharedStory.storyId === 'string'
          ? {
              storyId: sharedStory.storyId,
              storyTitle: String(sharedStory.storyTitle || '').slice(0, 80),
              level: isValidCEFRLevel(sharedStory.level) ? sharedStory.level : 'A1',
              score: typeof sharedStory.score === 'number' ? sharedStory.score : undefined,
            }
          : undefined,
      createdAt: new Date().toISOString(),
    };

    if (!db.state.groupMessages[groupId]) {
      db.state.groupMessages[groupId] = [];
    }
    db.state.groupMessages[groupId].push(message);
    if (db.state.groupMessages[groupId].length > 200) {
      db.state.groupMessages[groupId] = db.state.groupMessages[groupId].slice(-200);
    }
    db.persist();
    await supabaseSync.syncGroupMessage(message);

    broadcastToGroup(groupId, {
      type: 'chat:message',
      groupId,
      message,
    });

    res.status(201).json({ message });
  });

  // Vite dev middleware or production static serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`LexiRead server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
