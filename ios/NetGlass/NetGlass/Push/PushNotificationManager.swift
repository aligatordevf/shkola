import Foundation
import UIKit
import UserNotifications

@MainActor
@Observable
final class PushNotificationManager {
    static let shared = PushNotificationManager()

    var authorizationStatus: UNAuthorizationStatus = .notDetermined
    var apnsDeviceToken: String? = KeychainStore.load(forKey: "apns_device_token")
    var lastError: String?
    var deepLinkedLessonId: Int?

    var notifyOnNewGrades = true
    var notifyOnHomework = true
    var notifyOnScheduleChanges = true
    var notifyOnAnnouncements = true

    private var relayEndpointURL: URL? {
        guard let raw = UserDefaults.standard.string(forKey: "netglass.push.relayURL"),
              let url = URL(string: raw) else { return nil }
        return url
    }

    private init() {}

    func requestAuthorizationAndRegister() async {
        let center = UNUserNotificationCenter.current()
        do {
            let granted = try await center.requestAuthorization(options: [.alert, .badge, .sound, .provisional])
            await checkAuthorizationStatus()
            if granted {
                UserDefaults.standard.set(true, forKey: "netglass.push.registered")
                UIApplication.shared.registerForRemoteNotifications()
            }
        } catch {
            lastError = error.localizedDescription
        }
    }

    func checkAuthorizationStatus() async {
        let settings = await UNUserNotificationCenter.current().notificationSettings()
        authorizationStatus = settings.authorizationStatus
    }

    func didReceiveAPNsToken(_ token: String) async {
        self.apnsDeviceToken = token
        try? KeychainStore.save(token, forKey: "apns_device_token")
        await syncDeviceTokenWithRelay(token)
    }

    func syncDeviceTokenWithRelay(_ token: String) async {
        guard let endpoint = relayEndpointURL?.appendingPathComponent("/api/devices/register") else {
            return
        }
        var request = URLRequest(url: endpoint)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")

        let payload: [String: Any] = [
            "deviceToken": token,
            "bundleId": Bundle.main.bundleIdentifier ?? "com.oevrik.school.app",
            "preferences": [
                "grades": notifyOnNewGrades,
                "homework": notifyOnHomework,
                "schedule": notifyOnScheduleChanges,
                "announcements": notifyOnAnnouncements
            ]
        ]
        request.httpBody = try? JSONSerialization.data(withJSONObject: payload)
        _ = try? await URLSession.shared.data(for: request)
    }

    func sendLocalPreviewNotification(title: String, body: String, category: String) async {
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.sound = .default
        content.categoryIdentifier = category
        content.interruptionLevel = .timeSensitive

        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 1.5, repeats: false)
        let request = UNNotificationRequest(
            identifier: UUID().uuidString,
            content: content,
            trigger: trigger
        )
        try? await UNUserNotificationCenter.current().add(request)
    }

    func handleSilentRemotePush(userInfo: [AnyHashable: Any]) async -> Bool {
        // Триггерит обновление дневника в фоне по content-available: 1
        return await performBackgroundSync()
    }

    func performBackgroundSync() async -> Bool {
        guard let server = KeychainStore.load(forKey: "netschool_server"),
              let username = KeychainStore.load(forKey: "netschool_user"),
              let password = KeychainStore.load(forKey: "netschool_pass") else {
            return false
        }
        let api = NetSchoolAPI()
        do {
            _ = try await api.login(serverURLString: server, username: username, password: password)
            let now = Date()
            let weekEnd = Calendar.current.date(byAdding: .day, value: 6, to: now) ?? now
            _ = try await api.diary(start: now, end: weekEnd)
            return true
        } catch {
            return false
        }
    }

    func handleNotificationAction(actionIdentifier: String, userInfo: [AnyHashable: Any]) {
        if let lessonId = userInfo["lessonId"] as? Int {
            deepLinkedLessonId = lessonId
        }
    }
}
