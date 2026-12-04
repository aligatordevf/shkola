import UIKit
import UserNotifications
import BackgroundTasks

final class AppDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
    ) -> Bool {
        let center = UNUserNotificationCenter.current()
        center.delegate = self
        registerNotificationCategories(center: center)
        registerBackgroundTasks()

        if UserDefaults.standard.bool(forKey: "netglass.push.registered") {
            application.registerForRemoteNotifications()
        }
        return true
    }

    func application(
        _ application: UIApplication,
        didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data
    ) {
        let tokenString = deviceToken.map { String(format: "%02.2hhx", $0) }.joined()
        Task { @MainActor in
            await PushNotificationManager.shared.didReceiveAPNsToken(tokenString)
        }
    }

    func application(
        _ application: UIApplication,
        didFailToRegisterForRemoteNotificationsWithError error: Error
    ) {
        Task { @MainActor in
            PushNotificationManager.shared.lastError = error.localizedDescription
        }
    }

    func application(
        _ application: UIApplication,
        didReceiveRemoteNotification userInfo: [AnyHashable: Any],
        fetchCompletionHandler completionHandler: @escaping (UIBackgroundFetchResult) -> Void
    ) {
        Task {
            let refreshed = await PushNotificationManager.shared.handleSilentRemotePush(userInfo: userInfo)
            completionHandler(refreshed ? .newData : .noData)
        }
    }

    nonisolated func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification
    ) async -> UNNotificationPresentationOptions {
        [.banner, .list, .sound, .badge]
    }

    nonisolated func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        didReceive response: UNNotificationResponse
    ) async {
        let userInfo = response.notification.request.content.userInfo
        let actionIdentifier = response.actionIdentifier
        await MainActor.run {
            PushNotificationManager.shared.handleNotificationAction(
                actionIdentifier: actionIdentifier,
                userInfo: userInfo
            )
        }
    }

    private func registerNotificationCategories(center: UNUserNotificationCenter) {
        let openAction = UNNotificationAction(
            identifier: "OPEN_DIARY_ITEM",
            title: "Открыть в дневнике",
            options: [.foreground]
        )
        let markDoneAction = UNNotificationAction(
            identifier: "MARK_HOMEWORK_DONE",
            title: "Выполнено",
            options: []
        )

        let gradeCategory = UNNotificationCategory(
            identifier: "NETSCHOOL_GRADE",
            actions: [openAction],
            intentIdentifiers: [],
            options: [.customDismissAction]
        )
        let homeworkCategory = UNNotificationCategory(
            identifier: "NETSCHOOL_HOMEWORK",
            actions: [markDoneAction, openAction],
            intentIdentifiers: [],
            options: [.customDismissAction]
        )
        let scheduleCategory = UNNotificationCategory(
            identifier: "NETSCHOOL_SCHEDULE",
            actions: [openAction],
            intentIdentifiers: []
        )

        center.setNotificationCategories([gradeCategory, homeworkCategory, scheduleCategory])
    }

    private func registerBackgroundTasks() {
        BGTaskScheduler.shared.register(
            forTaskWithIdentifier: "com.oevrik.school.app.diary.refresh",
            using: nil
        ) { task in
            guard let refreshTask = task as? BGAppRefreshTask else {
                task.setTaskCompleted(success: false)
                return
            }
            let syncTask = Task {
                let hasUpdates = await PushNotificationManager.shared.performBackgroundSync()
                refreshTask.setTaskCompleted(success: hasUpdates)
            }
            refreshTask.expirationHandler = {
                syncTask.cancel()
            }
        }
    }
}
