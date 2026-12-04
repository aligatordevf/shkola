# ШКО-ЛА (`com.oevrik.school.app`) — iOS-клиент NetSchool на Swift

Нативное приложение для iOS для электронного дневника **`https://sgo.cit73.ru`** (Гимназия №79, Сетевой Город. Образование, протокол `github.com/nm17/netschoolapi`), написанное на **Swift 6** и **SwiftUI** с дизайном **iOS 26 Liquid Glass** и поддержкой **APNs Push-уведомлений**.

## Возможности
- **Реальный вход и загрузка данных `sgo.cit73.ru` (версия `5.59.1`)**:
  - Авторизация **только через Госуслуги (ЕСИА)** для роли **Ученик** (`esia_role=1`) или **Родитель** (`esia_role=2`) через `/webapi/logindata` и `/webapi/sso/esia/login?esia_permissions=1&esia_role=<1|2>`.
  - `GosuslugiAuthSheet` (`WKWebView` с `WKWebsiteDataStore.default()` и поддержкой сертификатов `*.gosuslugi.ru` / `*.cit73.ru`) автоматически перехватывает cookie/токен `at` и сохраняет сессию в `KeychainStore`.
  - Реальная загрузка дневника (`/webapi/student/diary`), триместровых итогов (`/webapi/reports/studenttotal`), долгов (`/webapi/student/diary/pastMandatory`), объявлений и вложений.
- **Дизайн Apple HIG + Liquid Glass**: 4 вкладки (**Главная**, **День**, **Неделя**, **Итоги**), `.glassEffect()`, `.tabBarMinimizeBehavior(.onScrollDown)` с откатом на `.ultraThinMaterial` для iOS 18.
- **Push-уведомления (APNs)**: `AppDelegate`, `NetGlassNotificationService`, `BGTaskScheduler` (`com.oevrik.school.app.diary.refresh`) и `PushRelay/server.mjs`.

## Быстрый старт в Xcode
1. Установите XcodeGen: `brew install xcodegen`
2. В папке проекта выполните:
   ```bash
   xcodegen generate
   open ШКО-ЛА.xcodeproj
   ```
3. В **Signing & Capabilities** таргета `ШКО-ЛА` (`com.oevrik.school.app`) выберите свой Apple Developer Team и включите **Push Notifications** и **Background Modes**.
