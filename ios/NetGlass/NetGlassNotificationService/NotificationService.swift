import UserNotifications
import Foundation

final class NotificationService: UNNotificationServiceExtension {
    var contentHandler: ((UNNotificationContent) -> Void)?
    var bestAttemptContent: UNMutableNotificationContent?

    override func didReceive(
        _ request: UNNotificationRequest,
        withContentHandler contentHandler: @escaping (UNNotificationContent) -> Void
    ) {
        self.contentHandler = contentHandler
        bestAttemptContent = (request.content.mutableCopy() as? UNMutableNotificationContent)

        guard let bestAttemptContent else {
            contentHandler(request.content)
            return
        }

        // Обогащаем входящее APNs-уведомление от NetSchool деталями предмета и веса оценки
        let userInfo = request.content.userInfo
        if let subject = userInfo["subject"] as? String,
           let mark = userInfo["mark"] as? Int {
            let weight = (userInfo["weight"] as? Int) ?? 1
            bestAttemptContent.title = "\(subject): новая оценка \(mark)"
            bestAttemptContent.subtitle = weight > 1 ? "Вес оценки: ×\(weight)" : "Обычный вес"
            bestAttemptContent.categoryIdentifier = "NETSCHOOL_GRADE"
        } else if let subject = userInfo["subject"] as? String,
                  let homework = userInfo["homework"] as? String {
            bestAttemptContent.title = "Домашнее задание · \(subject)"
            bestAttemptContent.body = homework
            bestAttemptContent.categoryIdentifier = "NETSCHOOL_HOMEWORK"
        }

        contentHandler(bestAttemptContent)
    }

    override func serviceExtensionTimeWillExpire() {
        if let contentHandler, let bestAttemptContent {
            contentHandler(bestAttemptContent)
        }
    }
}
