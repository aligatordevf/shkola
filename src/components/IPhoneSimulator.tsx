import React, { useState } from 'react';
import {
  ArrowRight,
  Bell,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  ExternalLink,
  GraduationCap,
  LayoutGrid,
  Loader2,
  LogOut,
  Paperclip,
  Plus,
  Server,
  ShieldCheck,
  Trophy,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  NetSchoolAnnouncementItem,
  NetSchoolDay,
  NetSchoolLesson,
  PushPreset,
  TERM_RESULTS,
  TermSubjectGrade,
} from '../data/mockNetSchoolData';

export type SimulatorTab = 'home' | 'day' | 'week' | 'results';

export interface ActivePushBanner {
  id: string;
  preset: PushPreset;
  timestamp: string;
}

export interface LiveSessionPayload {
  sessionId: string;
  studentName: string;
  schoolName: string;
  days: NetSchoolDay[];
  announcements: NetSchoolAnnouncementItem[];
  totalReport?: {
    subjects?: {
      subjectName: string;
      averageMark?: number;
      termMark?: number;
    }[];
  } | null;
}

interface IPhoneSimulatorProps {
  days: NetSchoolDay[];
  announcements: NetSchoolAnnouncementItem[];
  activeDayIso: string;
  onSelectDay: (iso: string) => void;
  activeTab: SimulatorTab;
  onSelectTab: (tab: SimulatorTab) => void;
  iphoneDark: boolean;
  glassOpacity: number;
  activePush: ActivePushBanner | null;
  onDismissPush: () => void;
  onOpenPushLesson: (lessonId?: number) => void;
  onToggleAssignment: (assignmentId: number) => void;
  pushToggles: {
    grades: boolean;
    homework: boolean;
    schedule: boolean;
    announcements: boolean;
  };
  onTogglePushSetting: (key: 'grades' | 'homework' | 'schedule' | 'announcements') => void;
  apnsEnabled: boolean;
  onEnableApns: () => void;
  selectedLessonId: number | null;
  onSelectLessonId: (id: number | null) => void;
  onApplyLiveSession: (payload: LiveSessionPayload) => void;
  onResetDemoData: () => void;
  isLiveConnected: boolean;
  studentName: string;
  schoolName: string;
  liveTermSubjects: TermSubjectGrade[] | null;
}

const DAYLIGHT_WALLPAPER = '/src/assets/images/ios_wallpaper_daylight_1796374350358.jpg';
const TWILIGHT_WALLPAPER = '/src/assets/images/ios_wallpaper_twilight_1796374350264.jpg';

const Gymnasium79Badge: React.FC = () => (
  <svg
    viewBox="0 0 96 86"
    className="w-[82px] h-[74px]"
    aria-label="Эмблема Гимназии № 79 г. Ульяновск"
  >
    <polygon points="8,8 88,8 48,80" fill="#fde047" stroke="#eab308" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M22 18 L48 26 L48 48 L22 40 Z" fill="#dc2626" />
    <path d="M74 18 L48 26 L48 48 L74 40 Z" fill="#ef4444" />
    <circle cx="48" cy="48" r="11" fill="#0284c7" stroke="#facc15" strokeWidth="1.5" />
    <path d="M40 48 Q48 42 56 48 Q48 54 40 48 Z" fill="#22c55e" />
    <path d="M10 56 Q48 48 86 56 L82 69 Q48 61 14 69 Z" fill="#2563eb" />
    <text x="48" y="57" textAnchor="middle" fill="#ffffff" fontSize="6.3" fontWeight="600">
      г. Ульяновск
    </text>
    <text x="48" y="66" textAnchor="middle" fill="#ffffff" fontSize="7.4" fontWeight="700">
      Гимназия № 79
    </text>
  </svg>
);

export const IPhoneSimulator: React.FC<IPhoneSimulatorProps> = ({
  days,
  announcements,
  activeDayIso,
  onSelectDay,
  activeTab,
  onSelectTab,
  iphoneDark,
  glassOpacity,
  activePush,
  onDismissPush,
  onOpenPushLesson,
  onToggleAssignment,
  pushToggles,
  onTogglePushSetting,
  apnsEnabled,
  onEnableApns,
  selectedLessonId,
  onSelectLessonId,
  onApplyLiveSession,
  onResetDemoData,
  isLiveConnected,
  studentName,
  schoolName,
  liveTermSubjects,
}) => {
  const [wallpaperFailed, setWallpaperFailed] = useState(false);
  const [activityFilter, setActivityFilter] = useState<'all' | 'marks' | 'homework' | 'overdue'>('all');
  const [selectedTerm, setSelectedTerm] = useState<1 | 2 | 3>(2);
  const [expandedWeekDays, setExpandedWeekDays] = useState<Record<string, boolean>>({});
  const [simulatedMarks, setSimulatedMarks] = useState<Record<string, number[]>>({});
  const [selectedTermSubject, setSelectedTermSubject] = useState<string | null>(null);

  const [showProfileSheet, setShowProfileSheet] = useState(false);
  const [showNotificationsSheet, setShowNotificationsSheet] = useState(false);

  // Start on the Registration/Login Screen matching the user's screenshot
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [authMethod, setAuthMethod] = useState<'gosuslugi' | 'demo'>('gosuslugi');
  const [showEsiaSheet, setShowEsiaSheet] = useState(false);
  const [esiaRole, setEsiaRole] = useState<1 | 2>(1);

  const [serverInput] = useState('https://sgo.cit73.ru');
  const [atTokenInput, setAtTokenInput] = useState('');
  const [cookieInput, setCookieInput] = useState('');
  const [esiaExternalUrl, setEsiaExternalUrl] = useState(
    'https://sgo.cit73.ru/webapi/sso/esia/login?esia_permissions=1&esia_role=1'
  );

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const activeDayIndex = Math.max(
    0,
    days.findIndex((d) => d.isoDate === activeDayIso)
  );
  const activeDay = days[activeDayIndex] ?? days[0];

  const allLessons = days.flatMap((d) => d.lessons);
  const selectedLesson: NetSchoolLesson | null =
    selectedLessonId !== null ? allLessons.find((l) => l.id === selectedLessonId) ?? null : null;

  const currentHeroLesson = days[0]?.lessons.find((l) => l.number === 8) ?? days[0]?.lessons[0];

  const firstName = React.useMemo(() => {
    const clean = studentName.trim();
    if (!clean) return 'Олег';
    const parts = clean.split(/\s+/);
    return parts.length > 1 ? parts[1] : parts[0];
  }, [studentName]);

  const handleOpenEsiaFlow = async () => {
    setAuthError(null);
    const fallbackUrl = `${serverInput}/webapi/sso/esia/login?esia_permissions=1&esia_role=${esiaRole}`;
    setEsiaExternalUrl(fallbackUrl);
    setShowEsiaSheet(true);
    try {
      const res = await fetch(
        `/api/netschool/esia-url?serverUrl=${encodeURIComponent(serverInput)}&role=${esiaRole}`
      );
      if (res.ok) {
        const data = (await res.json()) as { esiaUrl?: string };
        if (data.esiaUrl) setEsiaExternalUrl(data.esiaUrl);
      }
    } catch {
      // Keep fallback sgo.cit73.ru/webapi/sso/esia/login URL
    }
  };

  const handleRealEsiaTokenConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/netschool/session-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serverUrl: serverInput,
          atToken: atTokenInput,
          cookieHeader: cookieInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Не удалось подтвердить сессию ЕСИА');
      }
      onApplyLiveSession(data as LiveSessionPayload);
      setAuthMethod('gosuslugi');
      setShowEsiaSheet(false);
      setIsSignedIn(true);
      onSelectTab('home');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Ошибка проверки сессии ЕСИА');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDemoLogin = () => {
    onResetDemoData();
    setAuthError(null);
    setAuthMethod('demo');
    setShowEsiaSheet(false);
    setIsSignedIn(true);
    onSelectTab('home');
  };

  const activityItems = React.useMemo(() => {
    const rows: {
      id: number;
      dayIso: string;
      dateLabel: string;
      subject: string;
      subtitle: string;
      mark?: number;
      dutyMark?: boolean;
      lessonId: number;
    }[] = [];

    for (const day of days) {
      for (const lesson of day.lessons) {
        for (const a of lesson.assignments) {
          rows.push({
            id: a.id,
            dayIso: day.isoDate,
            dateLabel: day.isToday ? 'На Сегодня, 04.12.26' : `${day.weekdayName}, ${day.shortDate}`,
            subject: lesson.subject,
            subtitle: a.title,
            mark: a.mark,
            dutyMark: a.dutyMark,
            lessonId: lesson.id,
          });
        }
      }
    }

    if (activityFilter === 'marks') return rows.filter((r) => typeof r.mark === 'number');
    if (activityFilter === 'homework') return rows.filter((r) => typeof r.mark !== 'number');
    if (activityFilter === 'overdue') return rows.filter((r) => r.dutyMark);
    return rows.slice(0, 6);
  }, [days, activityFilter]);

  const termSubjects = React.useMemo(() => {
    const base: TermSubjectGrade[] =
      isLiveConnected && liveTermSubjects && liveTermSubjects.length > 0
        ? liveTermSubjects
        : TERM_RESULTS[selectedTerm];

    return base.map((item) => {
      const extra = simulatedMarks[item.subject] ?? [];
      if (extra.length === 0) return item;
      const combined = [...item.marks, ...extra.map((v) => ({ value: v, weight: 1 }))];
      const totalWeight = combined.reduce((sum, m) => sum + m.weight, 0);
      const weightedSum = combined.reduce((sum, m) => sum + m.value * m.weight, 0);
      return {
        ...item,
        marks: combined,
        average: totalWeight > 0 ? weightedSum / totalWeight : item.average,
      };
    });
  }, [selectedTerm, simulatedMarks, isLiveConnected, liveTermSubjects]);

  const activeTermSubject =
    selectedTermSubject !== null
      ? termSubjects.find((s) => s.subject === selectedTermSubject) ?? null
      : null;

  const glassStyle: React.CSSProperties = {
    backgroundColor: iphoneDark
      ? `rgba(22, 24, 30, ${Math.min(0.86, Math.max(0.38, glassOpacity / 100))})`
      : `rgba(255, 255, 255, ${Math.min(0.88, Math.max(0.4, glassOpacity / 100))})`,
  };

  const squareMarkClass = (mark: number) => {
    if (mark >= 4) {
      return iphoneDark
        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/25'
        : 'bg-emerald-600/15 text-emerald-700 border border-emerald-600/25';
    }
    return iphoneDark
      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/25'
      : 'bg-amber-500/15 text-amber-700 border border-amber-500/25';
  };

  const gpaBadgeClass = (avg: number) => {
    if (avg >= 3.5) {
      return iphoneDark
        ? 'bg-emerald-500/20 text-emerald-400'
        : 'bg-emerald-600/15 text-emerald-700';
    }
    return iphoneDark ? 'bg-amber-500/20 text-amber-400' : 'bg-amber-500/15 text-amber-700';
  };

  const weekOrderDays = days.length > 1 ? days.slice(1).concat([days[0]]) : days;

  return (
    <div className="flex flex-col items-center">
      {/* iPhone Hardware Frame */}
      <div
        className={`relative w-[372px] sm:w-[390px] h-[796px] rounded-[54px] p-[11px] shadow-[0_32px_70px_-20px_rgba(15,23,42,0.5)] transition-colors duration-200 ${
          iphoneDark
            ? 'bg-gradient-to-b from-slate-800 via-slate-900 to-slate-800 ring-1 ring-white/20'
            : 'bg-gradient-to-b from-slate-300 via-slate-200 to-slate-300 ring-1 ring-slate-900/15'
        }`}
      >
        {/* Inner Screen */}
        <div
          className={`relative w-full h-full rounded-[44px] overflow-hidden flex flex-col ${
            iphoneDark || !isSignedIn ? 'iphone-dark text-white bg-black' : 'text-slate-900 bg-sky-50'
          }`}
        >
          {/* Wallpaper Layer (only when signed in, pure OLED black on login screen matching screenshot) */}
          {isSignedIn &&
            (!wallpaperFailed ? (
              <img
                src={iphoneDark ? TWILIGHT_WALLPAPER : DAYLIGHT_WALLPAPER}
                alt="Обои Liquid Glass для iOS"
                referrerPolicy="no-referrer"
                onError={() => setWallpaperFailed(true)}
                className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none transition-opacity duration-300"
              />
            ) : (
              <div
                className={`absolute inset-0 ${
                  iphoneDark
                    ? 'bg-gradient-to-br from-black via-slate-950 to-slate-900'
                    : 'bg-gradient-to-br from-sky-100 via-slate-50 to-indigo-100'
                }`}
              />
            ))}

          {isSignedIn && (
            <div
              className={`absolute inset-0 pointer-events-none ${
                iphoneDark ? 'bg-black/72' : 'bg-white/20'
              }`}
            />
          )}

          {/* iOS Status Bar + Dynamic Island */}
          <div className="relative z-30 flex items-center justify-between px-7 pt-3.5 pb-2 text-[12px] font-semibold tabular-nums select-none text-white mix-blend-normal">
            <span className={!isSignedIn || iphoneDark ? 'text-white' : 'text-slate-900'}>13:15</span>
            <div className="w-[116px] h-[31px] bg-black rounded-full flex items-center justify-between px-3 shadow-inner ring-1 ring-white/10">
              <span className="w-2 h-2 rounded-full bg-slate-800" />
              <span className="w-3 h-3 rounded-full bg-slate-900 ring-1 ring-slate-800" />
            </div>
            <div className={`flex items-center gap-1.5 text-[11px] ${!isSignedIn || iphoneDark ? 'text-white' : 'text-slate-900'}`}>
              <span>4G</span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-[5px] bg-rose-500/25 text-rose-400 text-[10px] leading-none">
                13
              </span>
            </div>
          </div>

          {/* Live APNs Liquid Glass Push Notification Overlay */}
          <AnimatePresence>
            {activePush && (
              <motion.div
                key={activePush.id}
                initial={{ opacity: 0, y: -36, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -24, scale: 0.96 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="absolute top-12 left-3 right-3 z-50 rounded-[26px] p-3.5 liquid-glass"
                style={glassStyle}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold opacity-70 truncate">
                        ШКО-ЛА · sgo.cit73.ru · {activePush.timestamp}
                      </span>
                      <button
                        type="button"
                        onClick={onDismissPush}
                        aria-label="Скрыть уведомление"
                        className="w-6 h-6 rounded-full flex items-center justify-center opacity-60 hover:opacity-100"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[13px] font-semibold leading-snug mt-0.5">
                      {activePush.preset.title}
                    </p>
                    <p className="text-[11.5px] opacity-75 leading-snug mt-0.5">
                      {activePush.preset.subtitle}
                    </p>
                    <p className="text-[12px] opacity-90 leading-snug mt-1">
                      {activePush.preset.body}
                    </p>
                    <div className="flex items-center gap-2 mt-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenPushLesson(activePush.preset.lessonId)}
                        className="px-3 py-1.5 rounded-full text-[11.5px] font-medium bg-sky-600 text-white hover:bg-sky-500 transition-colors"
                      >
                        Открыть в дневнике
                      </button>
                      <button
                        type="button"
                        onClick={onDismissPush}
                        className="px-3 py-1.5 rounded-full text-[11.5px] font-medium bg-black/10 dark:bg-white/10 hover:bg-white/20 transition-colors"
                      >
                        Скрыть
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* SCREEN 0: EXACT ШКО-ЛА LOGIN SCREEN (from screenshot) */}
          {!isSignedIn ? (
            <div className="relative z-10 flex-1 bg-black text-white px-6 pt-3 pb-8 flex flex-col justify-between">
              <div className="flex justify-end">
                <span className="text-[14px] text-white/55">sgo.cit73.ru</span>
              </div>

              <div className="space-y-6">
                <Gymnasium79Badge />

                <div className="space-y-1">
                  <p className="text-[22px] font-normal text-white/95 leading-snug">
                    Электронный дневник
                  </p>
                  <h2 className="text-[22px] font-semibold text-white leading-snug">
                    ШКО-ЛА для гимназии №79
                  </h2>
                </div>

                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-[14px] bg-white/10">
                    {(
                      [
                        [1, 'Ученик'],
                        [2, 'Родитель'],
                      ] as const
                    ).map(([roleValue, label]) => (
                      <button
                        key={roleValue}
                        type="button"
                        onClick={() => {
                          setEsiaRole(roleValue);
                          setEsiaExternalUrl(
                            `${serverInput}/webapi/sso/esia/login?esia_permissions=1&esia_role=${roleValue}`
                          );
                        }}
                        className={`py-2 rounded-[10px] text-[13px] font-medium transition-colors ${
                          esiaRole === roleValue
                            ? 'bg-white/20 text-white'
                            : 'text-white/55 hover:text-white/85'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenEsiaFlow}
                    className="w-full h-[58px] rounded-[18px] bg-white hover:bg-slate-100 text-black text-[17px] font-medium inline-flex items-center justify-center gap-2.5 transition-colors active:scale-[0.99]"
                  >
                    <span>Войти через Госуслуги</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="flex items-center justify-center pt-1 text-[12.5px] text-white/55">
                    <button
                      type="button"
                      onClick={handleDemoLogin}
                      className="hover:text-white transition-colors"
                    >
                      Демо-просмотр без входа
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="relative z-10 flex-1 overflow-y-auto no-scrollbar px-4 pt-2 pb-24">
              {/* Apple HIG Top Navigation Header with Circular Liquid Glass Buttons */}
              <div className="flex items-start justify-between gap-3 mb-4 px-0.5">
                <div className="min-w-0">
                  <h2 className="text-[28px] font-bold tracking-tight leading-tight truncate">
                    {activeTab === 'home' && `Привет, ${firstName}!`}
                    {activeTab === 'day' && 'День'}
                    {activeTab === 'week' && 'Неделя'}
                    {activeTab === 'results' && 'Итоги'}
                  </h2>
                  {activeTab === 'home' && (
                    <p className="text-[14px] opacity-60 mt-0.5">
                      {isLiveConnected ? `${schoolName} · данные sgo.cit73.ru` : 'пятница, 4 декабря'}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setShowProfileSheet(true)}
                    aria-label="Профиль и настройки"
                    className="w-11 h-11 rounded-full liquid-glass flex items-center justify-center text-[15px] font-semibold hover:brightness-110 transition-all"
                    style={glassStyle}
                  >
                    {firstName.slice(0, 1).toUpperCase()}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNotificationsSheet(true)}
                    aria-label="Уведомления и APNs"
                    className="relative w-11 h-11 rounded-full liquid-glass flex items-center justify-center hover:brightness-110 transition-all"
                    style={glassStyle}
                  >
                    <Bell className="w-[18px] h-[18px]" />
                  </button>
                </div>
              </div>

              {/* TAB 1: ГЛАВНАЯ */}
              {activeTab === 'home' && (
                <div className="space-y-4">
                  {/* Live Current Lesson Gradient Hero Card */}
                  <button
                    type="button"
                    onClick={() => currentHeroLesson && onSelectLessonId(currentHeroLesson.id)}
                    className="w-full text-left rounded-[24px] p-4 bg-gradient-to-br from-[#16296b] via-[#0c567b] to-[#087e8b] text-white border border-white/20 shadow-lg transition-transform active:scale-[0.99]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] text-white/80">Сейчас идет:</span>
                      <span className="px-3 py-1 rounded-full bg-white/15 text-[12px] font-semibold tabular-nums backdrop-blur-xs">
                        {currentHeroLesson?.number ?? 8} урок
                      </span>
                    </div>
                    <div className="text-[22px] font-bold tracking-tight mt-2 leading-snug">
                      {currentHeroLesson?.subject ?? 'Труд (технология)'}
                    </div>
                    <div className="text-[13.5px] text-white/85 tabular-nums mt-1.5">
                      {currentHeroLesson?.startTime ?? '12:45'}-{currentHeroLesson?.endTime ?? '13:25'} ·{' '}
                      {currentHeroLesson?.room === 'Кабинет не указан'
                        ? 'Кабинет не указан'
                        : `Каб. ${currentHeroLesson?.room}`}
                    </div>
                  </button>

                  {/* Активность Container */}
                  <div className="rounded-[26px] p-4 liquid-glass space-y-3.5" style={glassStyle}>
                    <h3 className="text-[20px] font-semibold tracking-tight">Активность</h3>

                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                      {(
                        [
                          ['all', 'Все'],
                          ['marks', 'Оценки'],
                          ['homework', 'Домашняя работа'],
                          ['overdue', 'Долги'],
                        ] as const
                      ).map(([key, label]) => {
                        const active = activityFilter === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setActivityFilter(key)}
                            className={`min-h-[38px] px-4 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                              active
                                ? 'bg-blue-600 text-white'
                                : 'bg-black/5 dark:bg-white/10 opacity-85 hover:opacity-100'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-3">
                      {activityItems.length === 0 ? (
                        <p className="text-[13px] opacity-65 py-4 text-center">
                          Нет записей в этом разделе
                        </p>
                      ) : (
                        activityItems.map((item) => (
                          <div key={item.id} className="space-y-1.5">
                            <p className="text-[12px] opacity-60 px-0.5">{item.dateLabel}</p>
                            <button
                              type="button"
                              onClick={() => onSelectLessonId(item.lessonId)}
                              className="w-full text-left rounded-[18px] p-3.5 bg-black/5 dark:bg-white/[0.06] border border-white/10 flex items-center justify-between gap-3 hover:brightness-110 transition-all"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="text-[15.5px] font-semibold truncate">
                                  {item.subject}
                                </div>
                                <div className="text-[13px] opacity-65 line-clamp-2 mt-0.5 leading-snug">
                                  {item.subtitle}
                                </div>
                              </div>

                              {typeof item.mark === 'number' ? (
                                <span
                                  className={`w-10 h-10 rounded-xl flex items-center justify-center text-[15px] font-bold tabular-nums shrink-0 ${squareMarkClass(
                                    item.mark
                                  )}`}
                                >
                                  {item.mark}
                                </span>
                              ) : (
                                <span className="px-4 py-2 rounded-full bg-blue-600 text-white text-[12px] font-bold shrink-0">
                                  Д/З
                                </span>
                              )}
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: ДЕНЬ */}
              {activeTab === 'day' && (
                <div className="space-y-3">
                  <div
                    className="rounded-[24px] px-2 py-1.5 liquid-glass flex items-center justify-between"
                    style={glassStyle}
                  >
                    <button
                      type="button"
                      disabled={activeDayIndex <= 0}
                      onClick={() =>
                        activeDayIndex > 0 && onSelectDay(days[activeDayIndex - 1].isoDate)
                      }
                      aria-label="Предыдущий день"
                      className="w-11 h-11 rounded-full flex items-center justify-center disabled:opacity-30 hover:bg-white/10 transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>

                    <div className="text-center">
                      <div className="text-[15px] font-semibold">
                        {activeDay?.isToday ? 'Сегодня' : activeDay?.weekdayName}
                      </div>
                      <div className="text-[12.5px] opacity-60">{activeDay?.fullLabel}</div>
                    </div>

                    <button
                      type="button"
                      disabled={activeDayIndex + 1 >= days.length}
                      onClick={() =>
                        activeDayIndex + 1 < days.length &&
                        onSelectDay(days[activeDayIndex + 1].isoDate)
                      }
                      aria-label="Следующий день"
                      className="w-11 h-11 rounded-full flex items-center justify-center disabled:opacity-30 hover:bg-white/10 transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {activeDay?.lessons.map((lesson) => {
                      const primary = lesson.assignments[0];
                      const mark = lesson.assignments.find((a) => typeof a.mark === 'number')?.mark;
                      const isDone =
                        lesson.assignments.length > 0 &&
                        lesson.assignments.every((a) => a.completed);

                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => onSelectLessonId(lesson.id)}
                          className="w-full text-left rounded-[22px] p-4 liquid-glass transition-transform active:scale-[0.99] space-y-2.5"
                          style={glassStyle}
                        >
                          <div>
                            <h3 className="text-[17px] font-semibold leading-snug truncate">
                              {lesson.subject}
                            </h3>
                            <p
                              className={`text-[13px] mt-1 truncate ${
                                isDone ? 'line-through opacity-45' : 'opacity-65'
                              }`}
                            >
                              {primary ? primary.title : 'Домашнее задание не задано'}
                            </p>
                          </div>

                          <div className="h-px bg-current/10" />

                          <div className="flex items-center justify-between gap-2">
                            {typeof mark === 'number' ? (
                              <span
                                className={`px-3.5 py-1 rounded-full text-[12px] font-bold tabular-nums ${squareMarkClass(
                                  mark
                                )}`}
                              >
                                Оценка {mark}
                              </span>
                            ) : (
                              <span className="px-4 py-1.5 rounded-full bg-blue-600 text-white text-[12px] font-bold">
                                Д/З
                              </span>
                            )}

                            <span
                              className={`text-[13px] tabular-nums ${
                                lesson.roomChanged
                                  ? 'text-amber-400 font-semibold'
                                  : 'opacity-65'
                              }`}
                            >
                              {lesson.startTime}–{lesson.endTime} · {lesson.room}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: НЕДЕЛЯ */}
              {activeTab === 'week' && (
                <div className="space-y-3">
                  <div
                    className="rounded-[24px] px-2 py-1.5 liquid-glass flex items-center justify-between"
                    style={glassStyle}
                  >
                    <button
                      type="button"
                      aria-label="Предыдущая неделя"
                      onClick={() => onSelectDay(days[1]?.isoDate ?? days[0].isoDate)}
                      className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>

                    <div className="text-center">
                      <div className="text-[15px] font-semibold">Текущая</div>
                      <div className="text-[12.5px] opacity-60">
                        {days[0]?.shortDate} – {days[days.length - 1]?.shortDate}
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-label="Следующая неделя"
                      onClick={() => onSelectDay(days[0].isoDate)}
                      className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {weekOrderDays.map((day) => {
                      const isExpanded = !!expandedWeekDays[day.isoDate];
                      return (
                        <div
                          key={day.isoDate}
                          className="rounded-[24px] p-4 liquid-glass space-y-3"
                          style={glassStyle}
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="text-[18px] font-semibold">{day.weekdayName}</h3>
                            <span className="text-[13px] opacity-60 tabular-nums">
                              {day.shortDate}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedWeekDays((prev) => ({
                                  ...prev,
                                  [day.isoDate]: !prev[day.isoDate],
                                }))
                              }
                              className="inline-flex items-center gap-1.5 text-[14px] font-medium hover:opacity-80"
                            >
                              <span className="tabular-nums">{day.lessonCount} уроков</span>
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4 opacity-70" />
                              ) : (
                                <ChevronDown className="w-4 h-4 opacity-70" />
                              )}
                            </button>

                            <span className="text-[13.5px] tabular-nums opacity-75">
                              {day.timeSpan}
                            </span>
                          </div>

                          {day.weekMarks.length > 0 && (
                            <div className="flex items-center gap-2 flex-wrap">
                              {day.weekMarks.map((mark, idx) => (
                                <span
                                  key={`${day.isoDate}-${idx}`}
                                  className={`w-10 h-10 rounded-xl flex items-center justify-center text-[16px] font-bold tabular-nums ${squareMarkClass(
                                    mark
                                  )}`}
                                >
                                  {mark}
                                </span>
                              ))}
                            </div>
                          )}

                          {isExpanded && (
                            <div className="pt-2 border-t border-current/10 space-y-1.5">
                              {day.lessons.map((lesson) => (
                                <button
                                  key={lesson.id}
                                  type="button"
                                  onClick={() => {
                                    onSelectDay(day.isoDate);
                                    onSelectTab('day');
                                  }}
                                  className="w-full flex items-center justify-between py-1.5 text-[13px] hover:text-sky-400 transition-colors"
                                >
                                  <span className="truncate">
                                    {lesson.number}. {lesson.subject}
                                  </span>
                                  <span className="tabular-nums opacity-60 shrink-0">
                                    {lesson.startTime}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 4: ИТОГИ */}
              {activeTab === 'results' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-2">
                    {([1, 2, 3] as const).map((term) => {
                      const active = selectedTerm === term;
                      return (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setSelectedTerm(term)}
                          className={`min-h-[42px] rounded-full text-[13px] font-medium transition-colors ${
                            active
                              ? 'bg-blue-600 text-white'
                              : 'liquid-glass opacity-80 hover:opacity-100'
                          }`}
                          style={active ? undefined : glassStyle}
                        >
                          {term} триместр
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-[26px] p-3 liquid-glass space-y-2.5" style={glassStyle}>
                    {termSubjects.map((item) => (
                      <button
                        key={item.subject}
                        type="button"
                        onClick={() => setSelectedTermSubject(item.subject)}
                        className="w-full text-left rounded-[18px] p-3.5 bg-black/5 dark:bg-white/[0.06] border border-white/10 flex items-center justify-between gap-3 hover:brightness-110 transition-all"
                      >
                        <span className="text-[15.5px] font-medium leading-snug">
                          {item.subject}
                        </span>
                        <span
                          className={`px-3.5 py-2 rounded-xl text-[15px] font-bold tabular-nums shrink-0 ${gpaBadgeClass(
                            item.average
                          )}`}
                        >
                          {item.average.toFixed(2)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Floating Liquid Glass Bottom Tab Bar */}
          {isSignedIn && (
            <div className="absolute bottom-3.5 left-3.5 right-3.5 z-30">
              <nav
                aria-label="Навигация приложения ШКО-ЛА"
                className="grid grid-cols-4 gap-1 p-1.5 rounded-full liquid-glass-pill"
              >
                {(
                  [
                    ['home', 'Главная', LayoutGrid],
                    ['day', 'День', Clock],
                    ['week', 'Неделя', Calendar],
                    ['results', 'Итоги', Trophy],
                  ] as const
                ).map(([tabKey, label, Icon]) => {
                  const active = activeTab === tabKey;
                  return (
                    <button
                      key={tabKey}
                      type="button"
                      onClick={() => onSelectTab(tabKey)}
                      className={`min-h-[44px] rounded-full flex flex-col items-center justify-center gap-0.5 transition-all ${
                        active
                          ? 'bg-sky-500/15 text-sky-500 dark:text-sky-400 font-semibold'
                          : 'opacity-65 hover:opacity-100'
                      }`}
                    >
                      <Icon className="w-[18px] h-[18px]" />
                      <span className="text-[10px] leading-none">{label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          )}

          {/* Profile & APNs Sheet */}
          <AnimatePresence>
            {showProfileSheet && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-40 bg-black/45 backdrop-blur-xs flex items-end"
                onClick={() => setShowProfileSheet(false)}
              >
                <motion.div
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full rounded-t-[32px] p-5 pb-8 liquid-glass max-h-[82%] overflow-y-auto space-y-4"
                  style={glassStyle}
                >
                  <div className="w-10 h-1 rounded-full bg-current/25 mx-auto" />
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-[19px] font-bold">{studentName || 'Олег'}</h3>
                      <p className="text-[12px] opacity-65">
                        {serverInput.replace(/^https?:\/\//, '')} ·{' '}
                        {isLiveConnected
                          ? 'Живые данные NetSchool'
                          : authMethod === 'gosuslugi'
                          ? 'ЕСИА'
                          : 'Демо-данные Гимназии №79'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowProfileSheet(false)}
                      className="w-9 h-9 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="rounded-2xl p-3.5 bg-black/5 dark:bg-white/10 space-y-2.5">
                    <div className="flex items-center justify-between text-[13px] font-semibold">
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-sky-400" />
                        APNs Push (`com.oevrik.school.app`)
                      </span>
                      <span className={apnsEnabled ? 'text-emerald-400' : 'text-amber-400'}>
                        {apnsEnabled ? 'Активен' : 'Выкл'}
                      </span>
                    </div>

                    {!apnsEnabled && (
                      <button
                        type="button"
                        onClick={onEnableApns}
                        className="w-full py-2 rounded-full bg-sky-600 text-white text-[12.5px] font-semibold"
                      >
                        Разрешить Push-уведомления
                      </button>
                    )}

                    <div className="divide-y divide-current/10">
                      {(
                        [
                          ['grades', 'Новые оценки и вес'],
                          ['homework', 'Домашние задания'],
                          ['schedule', 'Замены уроков и кабинетов'],
                          ['announcements', 'Школьные объявления'],
                        ] as const
                      ).map(([key, label]) => (
                        <div
                          key={key}
                          className="flex items-center justify-between py-2 min-h-[40px]"
                        >
                          <span className="text-[12.5px]">{label}</span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={pushToggles[key]}
                            onClick={() => onTogglePushSetting(key)}
                            className={`w-10 h-5 rounded-full p-0.5 transition-colors ${
                              pushToggles[key] ? 'bg-sky-600' : 'bg-slate-500/40'
                            }`}
                          >
                            <span
                              className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                                pushToggles[key] ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[11.5px] opacity-70 px-1">
                    <Server className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>BGAppRefreshTask проверяет sgo.cit73.ru каждые 15 мин</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileSheet(false);
                      setIsSignedIn(false);
                    }}
                    className="w-full py-3 rounded-2xl bg-rose-500/15 text-rose-400 text-[13px] font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    Выйти на экран входа
                  </button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Notifications Sheet */}
          <AnimatePresence>
            {showNotificationsSheet && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-40 bg-black/45 backdrop-blur-xs flex items-end"
                onClick={() => setShowNotificationsSheet(false)}
              >
                <motion.div
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full rounded-t-[32px] p-5 pb-8 liquid-glass max-h-[75%] overflow-y-auto space-y-3"
                  style={glassStyle}
                >
                  <div className="w-10 h-1 rounded-full bg-current/25 mx-auto" />
                  <div className="flex items-center justify-between">
                    <h3 className="text-[19px] font-bold">Уведомления и новости</h3>
                    <button
                      type="button"
                      onClick={() => setShowNotificationsSheet(false)}
                      className="w-9 h-9 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {announcements.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-2xl p-3.5 bg-black/5 dark:bg-white/10 space-y-1.5"
                      >
                        <div className="text-[14px] font-semibold leading-snug">{item.title}</div>
                        <p className="text-[12.5px] opacity-75 leading-relaxed">{item.body}</p>
                        <div className="text-[11px] opacity-55">
                          {item.author} · {item.date}
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Subject Term Detail & GPA Simulator Sheet */}
          <AnimatePresence>
            {activeTermSubject && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-40 bg-black/45 backdrop-blur-xs flex items-end"
                onClick={() => setSelectedTermSubject(null)}
              >
                <motion.div
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full rounded-t-[32px] p-5 pb-8 liquid-glass space-y-4"
                  style={glassStyle}
                >
                  <div className="w-10 h-1 rounded-full bg-current/25 mx-auto" />
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[12px] opacity-60">{selectedTerm} триместр · sgo.cit73.ru</p>
                      <h3 className="text-[19px] font-bold mt-0.5">{activeTermSubject.subject}</h3>
                    </div>
                    <span
                      className={`px-3.5 py-1.5 rounded-xl text-[17px] font-bold tabular-nums ${gpaBadgeClass(
                        activeTermSubject.average
                      )}`}
                    >
                      {activeTermSubject.average.toFixed(2)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {activeTermSubject.marks.map((m, idx) => (
                      <div
                        key={idx}
                        className={`px-3 py-1.5 rounded-xl text-[14px] font-bold tabular-nums flex items-baseline gap-1 ${squareMarkClass(
                          m.value
                        )}`}
                      >
                        <span>{m.value}</span>
                        {m.weight > 1 && <span className="text-[10px] opacity-75">×{m.weight}</span>}
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setSimulatedMarks((prev) => ({
                          ...prev,
                          [activeTermSubject.subject]: [
                            ...(prev[activeTermSubject.subject] ?? []),
                            5,
                          ],
                        }))
                      }
                      className="px-3.5 py-2 rounded-full bg-emerald-600/20 text-emerald-400 text-[12.5px] font-semibold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Добавить 5
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSimulatedMarks((prev) => ({
                          ...prev,
                          [activeTermSubject.subject]: [
                            ...(prev[activeTermSubject.subject] ?? []),
                            4,
                          ],
                        }))
                      }
                      className="px-3.5 py-2 rounded-full bg-sky-600/20 text-sky-400 text-[12.5px] font-semibold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Добавить 4
                    </button>
                    {(simulatedMarks[activeTermSubject.subject]?.length ?? 0) > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setSimulatedMarks((prev) => {
                            const next = { ...prev };
                            delete next[activeTermSubject.subject];
                            return next;
                          })
                        }
                        className="px-3 py-2 rounded-full text-[12px] opacity-70 hover:opacity-100"
                      >
                        Сброс
                      </button>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Real Gosuslugi ESIA Sheet (with live sgo.cit73.ru session token bridge + instant Swift preview) */}
          <AnimatePresence>
            {showEsiaSheet && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end"
              >
                <motion.div
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full h-[88%] rounded-t-[32px] bg-slate-900 text-white flex flex-col overflow-hidden border-t border-white/15"
                >
                  <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setShowEsiaSheet(false)}
                      className="text-[13px] text-sky-400 font-medium"
                    >
                      Отмена
                    </button>
                    <div className="text-center">
                      <div className="text-[13px] font-semibold">
                        Госуслуги ({esiaRole === 1 ? 'Ученик' : 'Родитель'})
                      </div>
                      <div className="text-[10px] text-white/50 font-mono">sgo.cit73.ru</div>
                    </div>
                    <div className="w-12" />
                  </div>

                  <form onSubmit={handleRealEsiaTokenConnect} className="p-5 flex-1 overflow-y-auto space-y-4">
                    <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 space-y-2.5 text-[12px]">
                      <p className="font-semibold text-[13px]">Подключение реального дневника через ЕСИА</p>
                      <p className="text-white/70 leading-relaxed">
                        В iOS-приложении <code className="font-mono text-sky-300">GosuslugiAuthSheet.swift</code> открывает проверенный маршрут <code className="font-mono text-sky-300">/webapi/sso/esia/login?esia_role={esiaRole}</code> во встроенном <code className="font-mono text-sky-300">WKWebView</code> и считывает сессию. В браузере откройте Госуслуги и вставьте токен <code className="font-mono text-sky-300">at</code> или Cookie:
                      </p>
                      <a
                        href={esiaExternalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <span>Открыть Госуслуги для sgo.cit73.ru</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    <div className="space-y-2.5">
                      <input
                        type="text"
                        value={atTokenInput}
                        onChange={(e) => setAtTokenInput(e.target.value)}
                        placeholder="Токен сессии `at` (из DevTools / sessionStorage)"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 text-[12.5px] font-mono outline-none"
                      />
                      <input
                        type="text"
                        value={cookieInput}
                        onChange={(e) => setCookieInput(e.target.value)}
                        placeholder="или строка Cookie (необязательно)"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 text-[12.5px] font-mono outline-none"
                      />
                    </div>

                    {authError && <p className="text-[12px] text-rose-400">{authError}</p>}

                    <div className="space-y-2 pt-1">
                      <button
                        type="submit"
                        disabled={authLoading || (!atTokenInput.trim() && !cookieInput.trim())}
                        className="w-full py-3 rounded-xl bg-white text-black text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-45"
                      >
                        {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                        Загрузить данные из sgo.cit73.ru
                      </button>

                      <button
                        type="button"
                        onClick={handleDemoLogin}
                        className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white/85 text-[12.5px] font-medium transition-colors"
                      >
                        Продолжить в демо-режиме (Гимназия №79)
                      </button>
                    </div>
                  </form>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Lesson Detail Liquid Glass Sheet */}
          <AnimatePresence>
            {selectedLesson && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-40 bg-black/45 backdrop-blur-xs flex items-end"
                onClick={() => onSelectLessonId(null)}
              >
                <motion.div
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full rounded-t-[32px] p-5 pb-8 liquid-glass max-h-[75%] overflow-y-auto"
                  style={glassStyle}
                >
                  <div className="w-10 h-1 rounded-full bg-current/25 mx-auto mb-4" />
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <p className="text-[12px] opacity-65 tabular-nums">
                        Урок №{selectedLesson.number} · {selectedLesson.startTime}–{selectedLesson.endTime} · {selectedLesson.room}
                      </p>
                      <h3 className="text-[20px] font-bold mt-0.5">{selectedLesson.subject}</h3>
                      <p className="text-[12.5px] opacity-70">{selectedLesson.teacher}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectLessonId(null)}
                      aria-label="Закрыть детали урока"
                      className="w-9 h-9 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-2.5 mt-4">
                    {selectedLesson.assignments.map((assignment) => (
                      <div
                        key={assignment.id}
                        className="rounded-2xl p-3.5 bg-black/5 dark:bg-white/10 flex items-start gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => onToggleAssignment(assignment.id)}
                          aria-label="Отметить выполненным"
                          className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                            assignment.completed
                              ? 'bg-sky-600 border-sky-600 text-white'
                              : 'border-current/35'
                          }`}
                        >
                          {assignment.completed && <Check className="w-3.5 h-3.5" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="text-[11px] opacity-65">
                            {assignment.type} · Вес ×{assignment.weight}
                          </div>
                          <p
                            className={`text-[13.5px] mt-0.5 leading-snug ${
                              assignment.completed ? 'line-through opacity-55' : ''
                            }`}
                          >
                            {assignment.title}
                          </p>
                          {assignment.attachments?.map((att) => (
                            <div
                              key={att.id}
                              className="inline-flex items-center gap-1.5 mt-2 text-[12px] text-sky-400 font-medium"
                            >
                              <Paperclip className="w-3.5 h-3.5" />
                              <span>
                                {att.name} ({att.sizeLabel})
                              </span>
                            </div>
                          ))}
                        </div>
                        {typeof assignment.mark === 'number' && (
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center text-[16px] font-bold tabular-nums ${squareMarkClass(
                              assignment.mark
                            )}`}
                          >
                            {assignment.mark}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Home Indicator */}
          <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-28 h-1 rounded-full bg-white/30 z-30 pointer-events-none" />
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
        <Calendar className="w-3.5 h-3.5" />
        <span>ШКО-ЛА · com.oevrik.school.app · sgo.cit73.ru</span>
      </p>
    </div>
  );
};
