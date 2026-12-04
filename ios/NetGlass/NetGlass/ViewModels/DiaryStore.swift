import Foundation
import SwiftUI

@MainActor
@Observable
final class DiaryStore {
    private let api = NetSchoolAPI()

    var isAuthenticated = false
    var isLoading = false
    var errorMessage: String?

    var selectedRole: NetSchoolEsiaRole = .student
    var studentName = ""
    var schoolName = ""
    var weekDays: [DiaryDay] = []
    var announcements: [NetSchoolAnnouncement] = []
    var overdueAssignments: [OverdueAssignment] = []
    var termReport: StudentTotalReportResponse?
    var completedAssignmentIDs: Set<Int> = []

    var selectedDate: String = ""
    var weekAnchorDate: Date = .now

    var weekRangeTitle: String {
        let calendar = Calendar(identifier: .iso8601)
        let start = calendar.dateInterval(of: .weekOfYear, for: weekAnchorDate)?.start ?? weekAnchorDate
        let end = calendar.date(byAdding: .day, value: 6, to: start) ?? weekAnchorDate
        let df = DateFormatter()
        df.locale = Locale(identifier: "ru_RU")
        df.dateFormat = "d MMMM"
        return "\(df.string(from: start)) - \(df.string(from: end))"
    }

    func shiftWeek(byDays delta: Int) async {
        weekAnchorDate = Calendar.current.date(byAdding: .day, value: delta, to: weekAnchorDate) ?? weekAnchorDate
        await refreshWeekDiary(for: weekAnchorDate)
    }

    func restoreSessionIfAvailable() async {
        let server = KeychainStore.load(forKey: "netschool_server") ?? "https://sgo.cit73.ru"

        guard let cookieJson = KeychainStore.load(forKey: "netschool_esia_cookies"),
              let data = cookieJson.data(using: .utf8),
              let savedCookies = try? JSONDecoder().decode([SavedCookieRecord].self, from: data) else {
            return
        }

        let atToken = KeychainStore.load(forKey: "netschool_esia_at")
        do {
            let context = try await api.restoreEsiaSession(
                serverURLString: server,
                atToken: atToken,
                savedCookies: savedCookies
            )
            studentName = context.userName ?? "Ученик"
            schoolName = context.schoolName ?? "Гимназия №79 · sgo.cit73.ru"
            isAuthenticated = true
            await refreshWeekDiary()
        } catch {
            // Сессия Госуслуг истекла — пользователь войдёт повторно через ЕСИА
        }
    }

    func prepareGosuslugiURL(serverURL: String = "https://sgo.cit73.ru") async -> URL {
        isLoading = true
        errorMessage = nil
        defer { isLoading = false }
        if let url = try? await api.resolveEsiaStartURL(
            serverURLString: serverURL,
            role: selectedRole
        ) {
            return url
        }
        return URL(string: "https://sgo.cit73.ru/webapi/sso/esia/login?esia_permissions=1&esia_role=\(selectedRole.rawValue)")!
    }

    func signInWithGosuslugi(
        serverURL: String = "https://sgo.cit73.ru",
        cookies: [HTTPCookie],
        accessToken: String?
    ) async {
        isLoading = true
        errorMessage = nil
        defer { isLoading = false }

        do {
            let context = try await api.completeEsiaLogin(
                serverURLString: serverURL,
                cookies: cookies,
                extractedAtToken: accessToken
            )
            try KeychainStore.save(serverURL, forKey: "netschool_server")
            if let resolvedAt = await api.currentAccessToken() ?? accessToken {
                try KeychainStore.save(resolvedAt, forKey: "netschool_esia_at")
            }
            let exported = await api.exportCookies()
            if let encoded = try? JSONEncoder().encode(exported),
               let jsonString = String(data: encoded, encoding: .utf8) {
                try KeychainStore.save(jsonString, forKey: "netschool_esia_cookies")
            }

            studentName = context.userName ?? "Ученик"
            schoolName = context.schoolName ?? "Гимназия №79 · sgo.cit73.ru"
            isAuthenticated = true
            await refreshWeekDiary()
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func refreshWeekDiary(for anchorDate: Date = .now) async {
        weekAnchorDate = anchorDate
        isLoading = true
        defer { isLoading = false }

        let calendar = Calendar(identifier: .iso8601)
        let start = calendar.dateInterval(of: .weekOfYear, for: anchorDate)?.start ?? anchorDate
        let end = calendar.date(byAdding: .day, value: 6, to: start) ?? anchorDate

        do {
            async let diaryTask = api.diary(start: start, end: end)
            async let announcementsTask = api.announcements()
            async let overdueTask = api.overdue()
            async let totalTask = api.studentTotal()

            let (diary, news, overdue) = try await (diaryTask, announcementsTask, overdueTask)
            self.weekDays = diary.weekDays
            self.announcements = news
            self.overdueAssignments = overdue
            self.termReport = try? await totalTask

            if selectedDate.isEmpty, let first = diary.weekDays.first {
                selectedDate = first.date
            }
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func loadTermReport(termId: Int) async {
        termReport = try? await api.studentTotal(termId: termId)
    }

    func toggleCompleted(assignmentID: Int) {
        if completedAssignmentIDs.contains(assignmentID) {
            completedAssignmentIDs.remove(assignmentID)
        } else {
            completedAssignmentIDs.insert(assignmentID)
        }
    }

    var currentLesson: DiaryLesson? {
        let df = ISO8601DateFormatter()
        df.formatOptions = [.withFullDate]
        let todayPrefix = df.string(from: .now)
        let todayLessons = weekDays.first(where: { $0.date.hasPrefix(todayPrefix) })?.lessons ?? weekDays.first?.lessons ?? []

        let timeFmt = DateFormatter()
        timeFmt.dateFormat = "HH:mm"
        let nowHHmm = timeFmt.string(from: .now)

        return todayLessons.first(where: { $0.startTime <= nowHHmm && nowHHmm <= $0.endTime }) ?? todayLessons.last
    }

    var subjectAverages: [SubjectAverage] {
        var grouped: [String: [SubjectAverage.WeightedMark]] = [:]
        for day in weekDays {
            for lesson in day.lessons {
                for assignment in lesson.assignments {
                    if let markValue = assignment.mark?.mark {
                        let entry = SubjectAverage.WeightedMark(
                            value: markValue,
                            weight: max(1, assignment.weight),
                            date: day.date,
                            title: assignment.assignmentName
                        )
                        grouped[lesson.subjectName, default: []].append(entry)
                    }
                }
            }
        }
        return grouped
            .map { SubjectAverage(subjectName: $0.key, marks: $0.value) }
            .sorted { $0.subjectName < $1.subjectName }
    }

    func signOut() async {
        await api.logout()
        KeychainStore.delete(forKey: "netschool_server")
        KeychainStore.delete(forKey: "netschool_esia_at")
        KeychainStore.delete(forKey: "netschool_esia_cookies")
        isAuthenticated = false
        weekDays = []
        termReport = nil
    }
}
