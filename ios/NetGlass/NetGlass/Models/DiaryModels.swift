import Foundation

// MARK: - Auth & ESIA (sgo.cit73.ru v5.59.1 — Ульяновская область)

enum NetSchoolEsiaRole: Int, CaseIterable, Identifiable, Sendable {
    case student = 1
    case parent = 2

    var id: Int { rawValue }

    var title: String {
        switch self {
        case .student: return "Ученик"
        case .parent: return "Родитель"
        }
    }
}

struct NetSchoolLoginData: Codable, Sendable {
    let productName: String?
    let version: String?
    let esiaLogin: Bool?
    let esiaLoginPage: String?
    let esiaButton: Bool?
    let cacheVer: String?
}

struct NetSchoolContextResponse: Codable, Sendable {
    let userId: Int?
    let userName: String?
    let schoolName: String?
    let at: String?
}

// MARK: - Diary, Assignments & Attachments

struct NetSchoolDiaryInit: Codable, Sendable {
    let students: [StudentEntry]
    let currentStudentId: Int
    let weekStart: String
    let yaClass: Bool?

    struct StudentEntry: Codable, Sendable, Identifiable {
        let studentId: Int
        let nickName: String
        var id: Int { studentId }
    }
}

struct NetSchoolDiaryResponse: Codable, Sendable {
    let weekDays: [DiaryDay]
    let termName: String?
}

struct DiaryDay: Codable, Sendable, Identifiable {
    let date: String
    let lessons: [DiaryLesson]
    var id: String { date }
}

struct DiaryLesson: Codable, Sendable, Identifiable {
    let classmeetingId: Int
    let day: String
    let number: Int
    let startTime: String
    let endTime: String
    let subjectName: String
    let room: String?
    let assignments: [DiaryAssignment]

    var id: Int { classmeetingId }
}

struct DiaryAssignment: Codable, Sendable, Identifiable {
    let id: Int
    let typeId: Int
    let assignmentName: String
    let weight: Int
    let dueDate: String
    let mark: DiaryMark?
    let attachments: [DiaryAttachment]?

    struct DiaryMark: Codable, Sendable {
        let mark: Int?
        let resultScore: Double?
        let dutyMark: Bool
    }
}

struct DiaryAssignmentDetail: Codable, Sendable, Identifiable {
    let id: Int
    let assignmentName: String
    let activityName: String?
    let problemName: String?
    let date: String
    let subjectGroup: SubjectGroup?
    let teachers: [TeacherInfo]?
    let attachments: [DiaryAttachment]?

    struct SubjectGroup: Codable, Sendable {
        let id: Int
        let name: String
    }

    struct TeacherInfo: Codable, Sendable {
        let id: Int
        let name: String
    }
}

struct DiaryAttachment: Codable, Sendable, Identifiable {
    let id: Int
    let name: String
    let originalFileName: String?
    let description: String?
}

struct OverdueAssignment: Codable, Sendable, Identifiable {
    let id: Int
    let typeId: Int
    let assignmentName: String
    let dueDate: String
    let subjectName: String?
}

// MARK: - Announcements, Totals & Persistence

struct NetSchoolAnnouncement: Codable, Sendable, Identifiable {
    let id: Int
    let name: String
    let description: String
    let postDate: String
    let author: AuthorInfo
    let attachments: [DiaryAttachment]?

    struct AuthorInfo: Codable, Sendable {
        let fio: String
    }
}

struct SubjectAverage: Identifiable, Sendable {
    let id = UUID()
    let subjectName: String
    let marks: [WeightedMark]

    var weightedAverage: Double {
        let totalWeight = marks.reduce(0) { $0 + $1.weight }
        guard totalWeight > 0 else { return 0 }
        let weightedSum = marks.reduce(0.0) { $0 + Double($1.value * $1.weight) }
        return weightedSum / Double(totalWeight)
    }

    struct WeightedMark: Identifiable, Sendable {
        let id = UUID()
        let value: Int
        let weight: Int
        let date: String
        let title: String
    }
}

struct StudentTotalReportResponse: Codable, Sendable {
    let terms: [TermEntry]?
    let subjects: [SubjectResult]?

    struct TermEntry: Codable, Sendable, Identifiable {
        let id: Int
        let name: String
    }

    struct SubjectResult: Codable, Sendable, Identifiable {
        let subjectId: Int
        let subjectName: String
        let averageMark: Double?
        let termMark: Int?
        var id: Int { subjectId }
    }
}

struct SavedCookieRecord: Codable, Sendable {
    let name: String
    let value: String
    let domain: String
    let path: String
}
