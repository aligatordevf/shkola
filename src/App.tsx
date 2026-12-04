import { useEffect, useState } from 'react';
import { Bell, Download, Layers, Moon, Server, Sun } from 'lucide-react';
import {
  INITIAL_ANNOUNCEMENTS,
  INITIAL_WEEK_DAYS,
  NetSchoolAnnouncementItem,
  NetSchoolDay,
  PushPreset,
  TermSubjectGrade,
} from './data/mockNetSchoolData';
import { SWIFT_PROJECT_FILES } from './data/swiftProjectFiles';
import { buildZipBlob } from './utils/zipBuilder';
import {
  ActivePushBanner,
  IPhoneSimulator,
  LiveSessionPayload,
  SimulatorTab,
} from './components/IPhoneSimulator';
import { PushComposerPanel } from './components/PushComposerPanel';
import { SwiftExplorerSection } from './components/SwiftExplorerSection';

export default function App() {
  const [siteDark, setSiteDark] = useState(false);
  const [iphoneDark, setIphoneDark] = useState(true);
  const [glassOpacity, setGlassOpacity] = useState(68);

  const [days, setDays] = useState<NetSchoolDay[]>(INITIAL_WEEK_DAYS);
  const [announcements, setAnnouncements] = useState<NetSchoolAnnouncementItem[]>(
    INITIAL_ANNOUNCEMENTS
  );
  const [activeDayIso, setActiveDayIso] = useState(INITIAL_WEEK_DAYS[0].isoDate);
  const [activeTab, setActiveTab] = useState<SimulatorTab>('home');
  const [selectedLessonId, setSelectedLessonId] = useState<number | null>(null);

  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const [studentName, setStudentName] = useState('Олег');
  const [schoolName, setSchoolName] = useState('Гимназия №79');
  const [liveTermSubjects, setLiveTermSubjects] = useState<TermSubjectGrade[] | null>(null);

  const [apnsEnabled, setApnsEnabled] = useState(true);
  const [pushToggles, setPushToggles] = useState({
    grades: true,
    homework: true,
    schedule: true,
    announcements: true,
  });

  const [activePush, setActivePush] = useState<ActivePushBanner | null>(null);
  const [pushHistory, setPushHistory] = useState<{ id: string; title: string; time: string }[]>([]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', siteDark);
  }, [siteDark]);

  const handleApplyLiveSession = (payload: LiveSessionPayload) => {
    setIsLiveConnected(true);
    setStudentName(payload.studentName || 'Олег');
    setSchoolName(payload.schoolName || 'Гимназия №79');
    if (payload.days && payload.days.length > 0) {
      setDays(payload.days);
      const today = payload.days.find((d) => d.isToday) ?? payload.days[0];
      setActiveDayIso(today.isoDate);
    }
    if (payload.announcements && payload.announcements.length > 0) {
      setAnnouncements(payload.announcements);
    }
    if (payload.totalReport?.subjects && payload.totalReport.subjects.length > 0) {
      setLiveTermSubjects(
        payload.totalReport.subjects.map((s) => ({
          subject: s.subjectName,
          marks: typeof s.termMark === 'number' ? [{ value: s.termMark, weight: 1 }] : [],
          average: s.averageMark ?? s.termMark ?? 0,
        }))
      );
    }
  };

  const handleResetDemoData = () => {
    setIsLiveConnected(false);
    setStudentName('Олег');
    setSchoolName('Гимназия №79');
    setDays(INITIAL_WEEK_DAYS);
    setAnnouncements(INITIAL_ANNOUNCEMENTS);
    setLiveTermSubjects(null);
    setActiveDayIso(INITIAL_WEEK_DAYS[0].isoDate);
  };

  const handleDownloadSwiftProject = () => {
    const entries = SWIFT_PROJECT_FILES.map((file) => ({
      path: `SHKO-LA/${file.path}`,
      content: file.content,
    }));
    const blob = buildZipBlob(entries);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'SHKO-LA-iOS-Swift.zip';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleToggleAssignment = (assignmentId: number) => {
    setDays((prev) =>
      prev.map((day) => ({
        ...day,
        lessons: day.lessons.map((lesson) => ({
          ...lesson,
          assignments: lesson.assignments.map((a) =>
            a.id === assignmentId ? { ...a, completed: !a.completed } : a
          ),
        })),
      }))
    );
  };

  const handleTriggerPush = (preset: PushPreset) => {
    const now = new Date();
    const timeLabel = now.toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
    });

    setApnsEnabled(true);
    setActivePush({
      id: `${preset.id}-${Date.now()}`,
      preset,
      timestamp: 'сейчас',
    });
    setPushHistory((prev) => [
      { id: `${Date.now()}`, title: preset.title, time: timeLabel },
      ...prev,
    ]);

    if (preset.category === 'NETSCHOOL_SCHEDULE' && preset.room && preset.lessonId) {
      setDays((prev) =>
        prev.map((day) => ({
          ...day,
          lessons: day.lessons.map((lesson) =>
            lesson.id === preset.lessonId
              ? { ...lesson, room: preset.room ?? lesson.room, roomChanged: true }
              : lesson
          ),
        }))
      );
    } else if (preset.category === 'NETSCHOOL_GRADE' && typeof preset.mark === 'number') {
      setDays((prev) =>
        prev.map((day, dIdx) =>
          dIdx === 0
            ? {
                ...day,
                lessons: day.lessons.map((lesson) =>
                  lesson.subject === preset.subject
                    ? {
                        ...lesson,
                        assignments: [
                          ...lesson.assignments,
                          {
                            id: Date.now(),
                            type: 'APNs обновление',
                            title: preset.body,
                            weight: preset.weight ?? 1,
                            mark: preset.mark,
                            completed: true,
                          },
                        ],
                      }
                    : lesson
                ),
              }
            : day
        )
      );
    }
  };

  const handleOpenPushLesson = (lessonId?: number) => {
    setActivePush(null);
    setActiveTab('day');
    setActiveDayIso(days[0]?.isoDate ?? INITIAL_WEEK_DAYS[0].isoDate);
    if (lessonId) {
      setSelectedLessonId(lessonId);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Bar: Strict 3-Zone Contract */}
      <header className="sticky top-0 z-40 bg-slate-50/85 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#simulator"
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            ШКО-ЛА
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#simulator"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Симулятор
            </a>
            <a
              href="#push-studio"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Push-уведомления
            </a>
            <a
              href="#swift-code"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Код Swift
            </a>
            <a
              href="#architecture"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Архитектура
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleDownloadSwiftProject}
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              Скачать Swift-проект
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Hero & Workspace Toolbar */}
        <section id="simulator" className="pt-10 pb-14">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200 dark:border-slate-800">
            <div className="max-w-3xl">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                com.oevrik.school.app · Swift 6 · sgo.cit73.ru v5.59.1 (ЕСИА)
              </p>
              <h1
                className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 dark:text-white mt-2"
                style={{ textWrap: 'balance' }}
              >
                ШКО-ЛА — электронный дневник для iOS с Liquid Glass и входом через Госуслуги
              </h1>
              <p className="text-base text-slate-600 dark:text-slate-400 mt-3 max-w-2xl leading-relaxed">
                Полный Xcode-проект для гимназии №79 (<code className="font-mono text-xs bg-slate-200/70 dark:bg-slate-800 px-1.5 py-0.5 rounded">sgo.cit73.ru</code>) с авторизацией через Госуслуги (ЕСИА) для ученика и родителя, оптическим стеклом{' '}
                <code className="font-mono text-xs bg-slate-200/70 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                  .glassEffect()
                </code>{' '}
                и живым прокси-сервером для загрузки настоящего расписания и оценок.
              </p>
            </div>

            {/* Workspace Theme Switch */}
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-lg self-start shrink-0">
              <button
                type="button"
                onClick={() => setSiteDark(false)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  !siteDark
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Светлая тема
              </button>
              <button
                type="button"
                onClick={() => setSiteDark(true)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  siteDark
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Тёмная тема
              </button>
            </div>
          </div>

          {/* Main 2-Column Studio: Interactive iPhone + Push/Glass Workbench */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start pt-10">
            <div className="lg:col-span-5 flex justify-center">
              <IPhoneSimulator
                days={days}
                announcements={announcements}
                activeDayIso={activeDayIso}
                onSelectDay={setActiveDayIso}
                activeTab={activeTab}
                onSelectTab={setActiveTab}
                iphoneDark={iphoneDark}
                glassOpacity={glassOpacity}
                activePush={activePush}
                onDismissPush={() => setActivePush(null)}
                onOpenPushLesson={handleOpenPushLesson}
                onToggleAssignment={handleToggleAssignment}
                pushToggles={pushToggles}
                onTogglePushSetting={(key) =>
                  setPushToggles((prev) => ({ ...prev, [key]: !prev[key] }))
                }
                apnsEnabled={apnsEnabled}
                onEnableApns={() => setApnsEnabled(true)}
                selectedLessonId={selectedLessonId}
                onSelectLessonId={setSelectedLessonId}
                onApplyLiveSession={handleApplyLiveSession}
                onResetDemoData={handleResetDemoData}
                isLiveConnected={isLiveConnected}
                studentName={studentName}
                schoolName={schoolName}
                liveTermSubjects={liveTermSubjects}
              />
            </div>

            <div className="lg:col-span-7">
              <PushComposerPanel
                iphoneDark={iphoneDark}
                onToggleIphoneDark={() => {
                  setIphoneDark((v) => !v);
                }}
                glassOpacity={glassOpacity}
                onChangeGlassOpacity={setGlassOpacity}
                onTriggerPush={handleTriggerPush}
                pushHistory={pushHistory}
              />
            </div>
          </div>
        </section>

        {/* Swift Code Explorer & ZIP Export */}
        <SwiftExplorerSection onDownloadZip={handleDownloadSwiftProject} />

        {/* Architecture Breakdown */}
        <section id="architecture" className="py-16 border-t border-slate-200 dark:border-slate-800">
          <div className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Архитектура приложения ШКО-ЛА
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-2 max-w-2xl">
              Пакет <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">com.oevrik.school.app</code> готов к генерации Xcode-проекта командой{' '}
              <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                xcodegen generate
              </code>
              .
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <Server className="w-5 h-5 text-sky-600 dark:text-sky-400" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-white mt-4">
                01. Реальный API sgo.cit73.ru v5.59.1
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                <code className="font-mono text-xs">NetSchoolAPI.swift</code> и <code className="font-mono text-xs">GosuslugiAuthSheet.swift</code> подключаются через <code className="font-mono text-xs">/webapi/logindata</code> и <code className="font-mono text-xs">/webapi/sso/esia/login</code>, сохраняют cookies в <code className="font-mono text-xs">KeychainStore</code> и загружают дневник, итоги триместров и объявления.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <Layers className="w-5 h-5 text-sky-600 dark:text-sky-400" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-white mt-4">
                02. Apple HIG + Liquid Glass
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                Экран входа для гимназии №79, 4 вкладки в плавающем <code className="font-mono text-xs">TabView</code>, <code className="font-mono text-xs">.glassEffect(.regular.interactive())</code> и <code className="font-mono text-xs">.tabBarMinimizeBehavior(.onScrollDown)</code>.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <Bell className="w-5 h-5 text-sky-600 dark:text-sky-400" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-white mt-4">
                03. APNs Push и фон
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                <code className="font-mono text-xs">AppDelegate</code> регистрирует токен APNs, <code className="font-mono text-xs">NotificationService</code> подставляет предмет и вес оценки, а <code className="font-mono text-xs">BGTaskScheduler</code> обновляет дневник в фоне.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-8 mt-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>ШКО-ЛА · com.oevrik.school.app · Swift 6 для sgo.cit73.ru</span>
          <button
            type="button"
            onClick={handleDownloadSwiftProject}
            className="text-sky-600 dark:text-sky-400 hover:underline font-medium"
          >
            Скачать архив исходников ({SWIFT_PROJECT_FILES.length} файл)
          </button>
        </div>
      </footer>
    </div>
  );
}
