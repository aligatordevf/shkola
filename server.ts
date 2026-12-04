import express from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

interface NetSchoolSession {
  baseUrl: string;
  at: string;
  ver: string;
  cookieHeader: string;
  studentId: number;
  studentName: string;
  schoolName: string;
}

const sessions = new Map<string, NetSchoolSession>();

function normalizeBaseUrl(raw?: string): string {
  const url = (raw || 'https://sgo.cit73.ru').trim().replace(/\/+$/, '');
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Некорректный протокол адреса NetSchool');
  }
  return parsed.origin;
}

function mergeCookies(existing: string, setCookieHeaders: string[]): string {
  const jar = new Map<string, string>();
  if (existing) {
    for (const pair of existing.split(';')) {
      const idx = pair.indexOf('=');
      if (idx > 0) {
        jar.set(pair.slice(0, idx).trim(), pair.slice(idx + 1).trim());
      }
    }
  }
  for (const header of setCookieHeaders) {
    const firstPart = header.split(';')[0] ?? '';
    const idx = firstPart.indexOf('=');
    if (idx > 0) {
      jar.set(firstPart.slice(0, idx).trim(), firstPart.slice(idx + 1).trim());
    }
  }
  return Array.from(jar.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

async function nsFetch(
  url: string,
  options: RequestInit & { sessionState?: { cookieHeader: string; at?: string; ver?: string }; baseUrl: string }
) {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  headers.set('Referer', options.baseUrl + '/');
  if (options.sessionState?.cookieHeader) {
    headers.set('Cookie', options.sessionState.cookieHeader);
  }
  if (options.sessionState?.at) {
    headers.set('at', options.sessionState.at);
  }
  if (options.sessionState?.ver) {
    headers.set('ver', options.sessionState.ver);
  }

  const res = await fetch(url, { ...options, headers, redirect: 'follow' });
  const getSetCookie = (res.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
  const setCookies = typeof getSetCookie === 'function' ? getSetCookie.call(res.headers) : [];
  if (options.sessionState && setCookies.length > 0) {
    options.sessionState.cookieHeader = mergeCookies(options.sessionState.cookieHeader, setCookies);
  }
  return res;
}

function formatIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function getMondayAndSunday(anchorIso?: string): { weekStart: string; weekEnd: string } {
  const base = anchorIso ? new Date(anchorIso) : new Date();
  const day = base.getUTCDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(base);
  monday.setUTCDate(base.getUTCDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  return { weekStart: formatIsoDate(monday), weekEnd: formatIsoDate(sunday) };
}

function mapNetSchoolDiaryDays(diaryJson: any) {
  const rawDays = Array.isArray(diaryJson?.weekDays) ? diaryJson.weekDays : [];
  const todayIso = formatIsoDate(new Date());

  return rawDays.map((day: any) => {
    const isoDate = String(day.date || '').slice(0, 10);
    const parsed = new Date(`${isoDate}T12:00:00Z`);
    const weekdayName = Number.isNaN(parsed.getTime())
      ? isoDate
      : new Intl.DateTimeFormat('ru-RU', { weekday: 'long' })
          .format(parsed)
          .replace(/^./, (c) => c.toUpperCase());
    const shortDate = Number.isNaN(parsed.getTime())
      ? isoDate
      : new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(parsed);
    const fullLabel = Number.isNaN(parsed.getTime())
      ? isoDate
      : new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(parsed);

    const lessons = (Array.isArray(day.lessons) ? day.lessons : []).map((l: any) => ({
      id: Number(l.classmeetingId || l.number || Math.random() * 100000),
      number: Number(l.number || 1),
      startTime: String(l.startTime || '08:00').slice(0, 5),
      endTime: String(l.endTime || '08:40').slice(0, 5),
      subject: String(l.subjectName || 'Предмет'),
      teacher: String(l.teacherName || 'Учитель'),
      room: l.room ? String(l.room) : 'Кабинет не указан',
      assignments: (Array.isArray(l.assignments) ? l.assignments : []).map((a: any) => ({
        id: Number(a.id || Math.random() * 100000),
        type: a.typeId === 3 ? 'Домашнее задание' : 'Задание',
        title: String(a.assignmentName || ''),
        weight: Number(a.weight || 1),
        mark: typeof a.mark?.mark === 'number' ? a.mark.mark : undefined,
        dutyMark: Boolean(a.mark?.dutyMark),
        completed: false,
      })),
    }));

    const weekMarks: number[] = [];
    for (const l of lessons) {
      for (const a of l.assignments) {
        if (typeof a.mark === 'number') weekMarks.push(a.mark);
      }
    }

    const firstStart = lessons[0]?.startTime || '08:00';
    const lastEnd = lessons[lessons.length - 1]?.endTime || '14:00';

    return {
      isoDate,
      weekdayName,
      shortDate,
      fullLabel,
      isToday: isoDate === todayIso,
      lessonCount: lessons.length,
      timeSpan: `${firstStart} - ${lastEnd}`,
      lessons,
      weekMarks,
    };
  });
}

async function fetchFullBundle(session: NetSchoolSession, anchorDate?: string) {
  const { weekStart, weekEnd } = getMondayAndSunday(anchorDate);
  const state = { cookieHeader: session.cookieHeader, at: session.at, ver: session.ver };

  const diaryParams = new URLSearchParams({
    studentId: String(session.studentId),
    weekStart,
    weekEnd,
    withLaAssigns: 'true',
  });

  const [diaryRes, announcementsRes, totalRes] = await Promise.all([
    nsFetch(`${session.baseUrl}/webapi/student/diary?${diaryParams.toString()}`, {
      method: 'GET',
      baseUrl: session.baseUrl,
      sessionState: state,
    }),
    nsFetch(`${session.baseUrl}/webapi/announcements`, {
      method: 'GET',
      baseUrl: session.baseUrl,
      sessionState: state,
    }),
    nsFetch(`${session.baseUrl}/webapi/reports/studenttotal?studentId=${session.studentId}`, {
      method: 'GET',
      baseUrl: session.baseUrl,
      sessionState: state,
    }),
  ]);

  if (!diaryRes.ok) {
    throw new Error(`Ошибка загрузки дневника NetSchool (HTTP ${diaryRes.status})`);
  }

  const diaryJson = await diaryRes.json();
  const announcementsJson = announcementsRes.ok ? await announcementsRes.json() : [];
  const totalJson = totalRes.ok ? await totalRes.json() : null;

  const days = mapNetSchoolDiaryDays(diaryJson);
  const announcements = Array.isArray(announcementsJson)
    ? announcementsJson.slice(0, 10).map((item: any) => ({
        id: Number(item.id || Math.random() * 10000),
        title: String(item.name || 'Объявление'),
        body: String(item.description || '').replace(/<[^>]+>/g, ''),
        author: String(item.author?.fio || 'Администрация'),
        date: String(item.postDate || '').slice(0, 10),
      }))
    : [];

  return { days, announcements, totalReport: totalJson, weekStart, weekEnd };
}

async function createApp() {
  const app = express();
  app.use(express.json());

  app.get('/api/netschool/esia-url', async (req, res) => {
    const role = req.query.role === '2' ? '2' : '1';
    try {
      const baseUrl = normalizeBaseUrl(String(req.query.serverUrl || 'https://sgo.cit73.ru'));
      let version: string | undefined;
      let productName: string | undefined;

      const infoRes = await fetch(`${baseUrl}/webapi/logindata`, {
        headers: { Accept: 'application/json' },
      });
      if (infoRes.ok) {
        const info = (await infoRes.json()) as {
          productName?: string;
          version?: string;
        };
        version = info.version;
        productName = info.productName;
      }

      const esiaUrl = `${baseUrl}/webapi/sso/esia/login?esia_permissions=1&esia_role=${role}`;
      res.json({ esiaUrl, productName, version });
    } catch {
      res.json({
        esiaUrl: `https://sgo.cit73.ru/webapi/sso/esia/login?esia_permissions=1&esia_role=${role}`,
      });
    }
  });

  app.post('/api/netschool/session-token', async (req, res) => {
    try {
      const { serverUrl, atToken, cookieHeader } = req.body as {
        serverUrl?: string;
        atToken?: string;
        cookieHeader?: string;
      };
      if (!atToken && !cookieHeader) {
        res.status(400).json({ error: 'Передайте токен `at` или строку Cookie после входа через Госуслуги' });
        return;
      }

      const baseUrl = normalizeBaseUrl(serverUrl);
      const state = {
        cookieHeader: cookieHeader?.trim() || (atToken ? `at=${atToken.trim()}` : ''),
        at: atToken?.trim() || '',
        ver: '',
      };

      const contextRes = await nsFetch(`${baseUrl}/webapi/context`, {
        method: 'GET',
        baseUrl,
        sessionState: state,
      });
      const contextJson = contextRes.ok ? ((await contextRes.json()) as any) : {};
      if (!state.at && contextJson?.at) {
        state.at = contextJson.at;
      }

      const initRes = await nsFetch(`${baseUrl}/webapi/student/diary/init`, {
        method: 'GET',
        baseUrl,
        sessionState: state,
      });
      if (!initRes.ok) {
        throw new Error(`Сессия ЕСИА не подтверждена сервером ${baseUrl} (HTTP ${initRes.status})`);
      }
      const initJson = (await initRes.json()) as { currentStudentId: number; students?: { nickName?: string }[] };

      const sessionId = crypto.randomUUID();
      const session: NetSchoolSession = {
        baseUrl,
        at: state.at,
        ver: state.ver,
        cookieHeader: state.cookieHeader,
        studentId: initJson.currentStudentId,
        studentName: contextJson?.userName || initJson.students?.[0]?.nickName || 'Олег',
        schoolName: contextJson?.schoolName || 'Гимназия №79 · sgo.cit73.ru',
      };
      sessions.set(sessionId, session);

      const bundle = await fetchFullBundle(session);
      res.json({
        ok: true,
        sessionId,
        studentName: session.studentName,
        schoolName: session.schoolName,
        ...bundle,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Ошибка проверки сессии ЕСИА';
      res.status(401).json({ error: message });
    }
  });

  app.get('/api/netschool/diary', async (req, res) => {
    try {
      const sessionId = String(req.query.sessionId || '');
      const anchorDate = req.query.anchorDate ? String(req.query.anchorDate) : undefined;
      const session = sessions.get(sessionId);
      if (!session) {
        res.status(401).json({ error: 'Сессия не найдена или истекла' });
        return;
      }
      const bundle = await fetchFullBundle(session, anchorDate);
      res.json({ ok: true, ...bundle });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Ошибка загрузки дневника';
      res.status(500).json({ error: message });
    }
  });

  if (IS_PROD) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ШКО-ЛА server running on http://0.0.0.0:${PORT}`);
  });
}

createApp();
