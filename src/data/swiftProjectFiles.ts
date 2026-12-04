import projectYml from '../../ios/NetGlass/project.yml?raw';
import readmeMd from '../../ios/NetGlass/README.md?raw';
import entitlements from '../../ios/NetGlass/NetGlass/App/NetGlass.entitlements?raw';
import netGlassApp from '../../ios/NetGlass/NetGlass/App/NetGlassApp.swift?raw';
import appDelegate from '../../ios/NetGlass/NetGlass/App/AppDelegate.swift?raw';
import diaryModels from '../../ios/NetGlass/NetGlass/Models/DiaryModels.swift?raw';
import netSchoolApi from '../../ios/NetGlass/NetGlass/Networking/NetSchoolAPI.swift?raw';
import gosuslugiAuthSheet from '../../ios/NetGlass/NetGlass/Networking/GosuslugiAuthSheet.swift?raw';
import keychainStore from '../../ios/NetGlass/NetGlass/Security/KeychainStore.swift?raw';
import pushManager from '../../ios/NetGlass/NetGlass/Push/PushNotificationManager.swift?raw';
import diaryStore from '../../ios/NetGlass/NetGlass/ViewModels/DiaryStore.swift?raw';
import liquidGlassModifiers from '../../ios/NetGlass/NetGlass/DesignSystem/LiquidGlassModifiers.swift?raw';
import rootTabView from '../../ios/NetGlass/NetGlass/Views/RootTabView.swift?raw';
import homeView from '../../ios/NetGlass/NetGlass/Views/HomeView.swift?raw';
import diaryView from '../../ios/NetGlass/NetGlass/Views/DiaryView.swift?raw';
import weekView from '../../ios/NetGlass/NetGlass/Views/WeekView.swift?raw';
import gradesView from '../../ios/NetGlass/NetGlass/Views/GradesView.swift?raw';
import pushSettingsView from '../../ios/NetGlass/NetGlass/Views/PushSettingsView.swift?raw';
import loginView from '../../ios/NetGlass/NetGlass/Views/LoginView.swift?raw';
import notificationService from '../../ios/NetGlass/NetGlassNotificationService/NotificationService.swift?raw';
import pushRelayServer from '../../ios/NetGlass/PushRelay/server.mjs?raw';

export interface SwiftProjectFile {
  path: string;
  name: string;
  category: 'Core & Auth' | 'Liquid Glass UI' | 'APNs Push' | 'Project Config';
  summary: string;
  content: string;
}

export const SWIFT_PROJECT_FILES: SwiftProjectFile[] = [
  {
    path: 'NetGlass/Networking/NetSchoolAPI.swift',
    name: 'NetSchoolAPI.swift',
    category: 'Core & Auth',
    summary: 'Асинхронный Swift actor для «Сетевого Города» Ульяновской области (sgo.cit73.ru v5.59.1): авторизация через ЕСИА (Госуслуги), дневник и вложения.',
    content: netSchoolApi,
  },
  {
    path: 'NetGlass/Networking/GosuslugiAuthSheet.swift',
    name: 'GosuslugiAuthSheet.swift',
    category: 'Core & Auth',
    summary: 'WKWebView-авторизация через ЕСИА (esia.cit73.ru -> esia.gosuslugi.ru) с перехватом cookies и токена `at` после возврата на sgo.cit73.ru.',
    content: gosuslugiAuthSheet,
  },
  {
    path: 'NetGlass/Models/DiaryModels.swift',
    name: 'DiaryModels.swift',
    category: 'Core & Auth',
    summary: 'Codable-модели NetSchool v5.59.1: NetSchoolEsiaRole (Ученик/Родитель), DiaryDay, DiaryLesson, StudentTotalReportResponse.',
    content: diaryModels,
  },
  {
    path: 'NetGlass/ViewModels/DiaryStore.swift',
    name: 'DiaryStore.swift',
    category: 'Core & Auth',
    summary: '@Observable хранилище состояния дневника, навигации по неделям, средневзвешенного балла и отметок выполнения.',
    content: diaryStore,
  },
  {
    path: 'NetGlass/Security/KeychainStore.swift',
    name: 'KeychainStore.swift',
    category: 'Core & Auth',
    summary: 'Безопасное хранение адреса сервера, учётных данных и APNs deviceToken в iOS Keychain.',
    content: keychainStore,
  },
  {
    path: 'NetGlass/DesignSystem/LiquidGlassModifiers.swift',
    name: 'LiquidGlassModifiers.swift',
    category: 'Liquid Glass UI',
    summary: 'iOS 26 .glassEffect(.regular.interactive(), in:) и MeshGradient с плавным откатом на .ultraThinMaterial.',
    content: liquidGlassModifiers,
  },
  {
    path: 'NetGlass/Views/RootTabView.swift',
    name: 'RootTabView.swift',
    category: 'Liquid Glass UI',
    summary: 'Плавающий TabView (Главная, День, Неделя, Итоги) с .tabBarMinimizeBehavior(.onScrollDown) по гайдлайнам Apple.',
    content: rootTabView,
  },
  {
    path: 'NetGlass/Views/HomeView.swift',
    name: 'HomeView.swift',
    category: 'Liquid Glass UI',
    summary: 'Экран «Главная»: приветствие, карточка текущего урока «Сейчас идет» и фильтруемая лента «Активность».',
    content: homeView,
  },
  {
    path: 'NetGlass/Views/DiaryView.swift',
    name: 'DiaryView.swift',
    category: 'Liquid Glass UI',
    summary: 'Экран «День»: навигатор по дням, карточки уроков с Д/З и временем/кабинетом, шторка подробностей.',
    content: diaryView,
  },
  {
    path: 'NetGlass/Views/WeekView.swift',
    name: 'WeekView.swift',
    category: 'Liquid Glass UI',
    summary: 'Экран «Неделя»: переключатель недель, сводка уроков по дням и цветовая сетка оценок.',
    content: weekView,
  },
  {
    path: 'NetGlass/Views/GradesView.swift',
    name: 'GradesView.swift',
    category: 'Liquid Glass UI',
    summary: 'Экран «Итоги»: переключение триместров (1–3 триместр) и список средних баллов по предметам.',
    content: gradesView,
  },
  {
    path: 'NetGlass/Views/LoginView.swift',
    name: 'LoginView.swift',
    category: 'Liquid Glass UI',
    summary: 'Экран входа ШКО-ЛА для гимназии №79 (sgo.cit73.ru) с выбором роли (Ученик/Родитель) и кнопкой «Войти через Госуслуги».',
    content: loginView,
  },
  {
    path: 'NetGlass/Views/PushSettingsView.swift',
    name: 'PushSettingsView.swift',
    category: 'APNs Push',
    summary: 'Управление разрешениями APNs, категориями уведомлений, URL ретранслятора и локальным тестом.',
    content: pushSettingsView,
  },
  {
    path: 'NetGlass/App/AppDelegate.swift',
    name: 'AppDelegate.swift',
    category: 'APNs Push',
    summary: 'Регистрация APNs deviceToken, обработка silent push (content-available) и BGTaskScheduler.',
    content: appDelegate,
  },
  {
    path: 'NetGlass/Push/PushNotificationManager.swift',
    name: 'PushNotificationManager.swift',
    category: 'APNs Push',
    summary: 'Синхронизация deviceToken с Push-сервером, категории действий и фоновое обновление дневника.',
    content: pushManager,
  },
  {
    path: 'NetGlassNotificationService/NotificationService.swift',
    name: 'NotificationService.swift',
    category: 'APNs Push',
    summary: 'UNNotificationServiceExtension для обогащения входящих APNs-уведомлений предметом и весом оценки.',
    content: notificationService,
  },
  {
    path: 'PushRelay/server.mjs',
    name: 'PushRelay/server.mjs',
    category: 'APNs Push',
    summary: 'Node.js HTTP/2 ретранслятор для отправки реальных APNs-уведомлений с .p8 ключом Apple.',
    content: pushRelayServer,
  },
  {
    path: 'NetGlass/App/NetGlassApp.swift',
    name: 'NetGlassApp.swift',
    category: 'Project Config',
    summary: 'Точка входа @main с планированием BGAppRefreshTask при переходе приложения в фон.',
    content: netGlassApp,
  },
  {
    path: 'project.yml',
    name: 'project.yml',
    category: 'Project Config',
    summary: 'Спецификация XcodeGen (Swift 6, таргет ШКО-ЛА с bundle ID com.oevrik.school.app + NotificationServiceExtension + entitlements).',
    content: projectYml,
  },
  {
    path: 'NetGlass/App/NetGlass.entitlements',
    name: 'NetGlass.entitlements',
    category: 'Project Config',
    summary: 'Права APNs (aps-environment) и фильтрация уведомлений.',
    content: entitlements,
  },
  {
    path: 'README.md',
    name: 'README.md',
    category: 'Project Config',
    summary: 'Инструкция по генерации Xcode-проекта и подключению APNs.',
    content: readmeMd,
  },
];
