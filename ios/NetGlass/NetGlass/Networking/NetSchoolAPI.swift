import Foundation

enum NetSchoolAPIError: LocalizedError {
    case invalidURL
    case sessionExpired
    case serverError(Int)
    case decodingFailed(Error)

    var errorDescription: String? {
        switch self {
        case .invalidURL:
            return "Некорректный адрес сервера Сетевой Город (sgo.cit73.ru)."
        case .sessionExpired:
            return "Сессия Госуслуг истекла. Войдите через ЕСИА повторно."
        case .serverError(let code):
            return "Сервер sgo.cit73.ru вернул ошибку HTTP \(code)."
        case .decodingFailed:
            return "Не удалось разобрать ответ от API NetSchool."
        }
    }
}

/// Асинхронный Swift-клиент для «Сетевого Города» Ульяновской области (sgo.cit73.ru v5.59.1) через ЕСИА (Госуслуги)
actor NetSchoolAPI {
    private let session: URLSession
    private var baseURL: URL?
    private var accessToken: String?
    private var cacheVer: String?
    private var currentStudentId: Int?

    init() {
        let config = URLSessionConfiguration.default
        config.httpCookieAcceptPolicy = .always
        config.httpShouldSetCookies = true
        config.timeoutIntervalForRequest = 20
        self.session = URLSession(configuration: config)
    }

    // MARK: - Gosuslugi (ЕСИА) Authentication (sgo.cit73.ru v5.59.1)

    func resolveEsiaStartURL(
        serverURLString: String = "https://sgo.cit73.ru",
        role: NetSchoolEsiaRole = .student
    ) async throws -> URL {
        let normalized = serverURLString
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        guard let url = URL(string: normalized) else {
            throw NetSchoolAPIError.invalidURL
        }
        self.baseURL = url

        // Проверяем /webapi/logindata (реальный эндпоинт sgo.cit73.ru v5.59.1)
        if let loginData: NetSchoolLoginData = try? await get(path: "/webapi/logindata") {
            self.cacheVer = loginData.cacheVer
        }

        // Официальные роуты входа ЕСИА на sgo.cit73.ru:
        // Ученик: /webapi/sso/esia/login?esia_permissions=1&esia_role=1
        // Родитель: /webapi/sso/esia/login?esia_permissions=1&esia_role=2
        var components = URLComponents(
            url: url.appendingPathComponent("/webapi/sso/esia/login"),
            resolvingAgainstBaseURL: false
        )
        components?.queryItems = [
            URLQueryItem(name: "esia_permissions", value: "1"),
            URLQueryItem(name: "esia_role", value: String(role.rawValue))
        ]
        guard let finalURL = components?.url else {
            throw NetSchoolAPIError.invalidURL
        }
        return finalURL
    }

    func completeEsiaLogin(
        serverURLString: String = "https://sgo.cit73.ru",
        cookies: [HTTPCookie],
        extractedAtToken: String?
    ) async throws -> NetSchoolContextResponse {
        let normalized = serverURLString
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        guard let url = URL(string: normalized) else {
            throw NetSchoolAPIError.invalidURL
        }
        self.baseURL = url

        if let storage = session.configuration.httpCookieStorage {
            for cookie in cookies {
                storage.setCookie(cookie)
            }
        }

        if let extractedAtToken, !extractedAtToken.isEmpty {
            self.accessToken = extractedAtToken
        } else if let cookieAt = cookies.first(where: { $0.name.lowercased() == "at" })?.value {
            self.accessToken = cookieAt
        }

        let context: NetSchoolContextResponse = try await get(path: "/webapi/context")
        if let contextAt = context.at, !contextAt.isEmpty {
            self.accessToken = contextAt
        }

        let diaryInit: NetSchoolDiaryInit = try await get(path: "/webapi/student/diary/init")
        self.currentStudentId = diaryInit.currentStudentId

        return context
    }

    func restoreEsiaSession(
        serverURLString: String = "https://sgo.cit73.ru",
        atToken: String?,
        savedCookies: [SavedCookieRecord]
    ) async throws -> NetSchoolContextResponse {
        let httpCookies = savedCookies.compactMap { record -> HTTPCookie? in
            HTTPCookie(properties: [
                .name: record.name,
                .value: record.value,
                .domain: record.domain,
                .path: record.path
            ])
        }
        return try await completeEsiaLogin(
            serverURLString: serverURLString,
            cookies: httpCookies,
            extractedAtToken: atToken
        )
    }

    func exportCookies() -> [SavedCookieRecord] {
        guard let baseURL,
              let cookies = session.configuration.httpCookieStorage?.cookies(for: baseURL) else {
            return []
        }
        return cookies.map {
            SavedCookieRecord(name: $0.name, value: $0.value, domain: $0.domain, path: $0.path)
        }
    }

    func currentAccessToken() -> String? {
        accessToken
    }

    // MARK: - Diary, Totals & Assignments

    func diary(start: Date, end: Date) async throws -> NetSchoolDiaryResponse {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withFullDate]

        let studentId = try await resolveStudentId()
        let query = [
            URLQueryItem(name: "studentId", value: String(studentId)),
            URLQueryItem(name: "weekStart", value: formatter.string(from: start)),
            URLQueryItem(name: "weekEnd", value: formatter.string(from: end)),
            URLQueryItem(name: "withLaAssigns", value: "true")
        ]
        return try await get(path: "/webapi/student/diary", queryItems: query)
    }

    func studentTotal(termId: Int? = nil) async throws -> StudentTotalReportResponse {
        let studentId = try await resolveStudentId()
        var query = [URLQueryItem(name: "studentId", value: String(studentId))]
        if let termId {
            query.append(URLQueryItem(name: "termId", value: String(termId)))
        }
        return try await get(path: "/webapi/reports/studenttotal", queryItems: query)
    }

    func overdue() async throws -> [OverdueAssignment] {
        let studentId = try await resolveStudentId()
        let query = [URLQueryItem(name: "studentId", value: String(studentId))]
        return try await get(path: "/webapi/student/diary/pastMandatory", queryItems: query)
    }

    func assignmentDetail(id: Int) async throws -> DiaryAssignmentDetail {
        let studentId = try await resolveStudentId()
        let query = [URLQueryItem(name: "studentId", value: String(studentId))]
        return try await get(path: "/webapi/student/diary/assigns/\(id)", queryItems: query)
    }

    func announcements() async throws -> [NetSchoolAnnouncement] {
        try await get(path: "/webapi/announcements")
    }

    func downloadAttachment(id: Int) async throws -> Data {
        guard let baseURL else { throw NetSchoolAPIError.invalidURL }
        let url = baseURL.appendingPathComponent("/webapi/attachments/\(id)")
        var request = URLRequest(url: url)
        attachHeaders(to: &request)
        let (data, response) = try await session.data(for: request)
        guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode) else {
            throw NetSchoolAPIError.serverError((response as? HTTPURLResponse)?.statusCode ?? -1)
        }
        return data
    }

    func logout() async {
        guard let baseURL else { return }
        var request = URLRequest(url: baseURL.appendingPathComponent("/webapi/logout"))
        request.httpMethod = "POST"
        attachHeaders(to: &request)
        _ = try? await session.data(for: request)
        accessToken = nil
        currentStudentId = nil
    }

    // MARK: - Helpers

    private func resolveStudentId() async throws -> Int {
        if let currentStudentId { return currentStudentId }
        let diaryInit: NetSchoolDiaryInit = try await get(path: "/webapi/student/diary/init")
        self.currentStudentId = diaryInit.currentStudentId
        return diaryInit.currentStudentId
    }

    private func get<T: Decodable>(
        path: String,
        queryItems: [URLQueryItem] = []
    ) async throws -> T {
        guard let baseURL else { throw NetSchoolAPIError.invalidURL }
        var components = URLComponents(
            url: baseURL.appendingPathComponent(path),
            resolvingAgainstBaseURL: false
        )
        if !queryItems.isEmpty {
            components?.queryItems = queryItems
        }
        guard let url = components?.url else { throw NetSchoolAPIError.invalidURL }

        var request = URLRequest(url: url)
        request.httpMethod = "GET"
        attachHeaders(to: &request)
        return try await execute(request)
    }

    private func attachHeaders(to request: inout URLRequest) {
        if let accessToken {
            request.setValue(accessToken, forHTTPHeaderField: "at")
        }
        if let cacheVer {
            request.setValue(cacheVer, forHTTPHeaderField: "ver")
        }
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        request.setValue(baseURL?.absoluteString ?? "https://sgo.cit73.ru", forHTTPHeaderField: "Referer")
    }

    private func execute<T: Decodable>(_ request: URLRequest) async throws -> T {
        let (data, response) = try await session.data(for: request)
        guard let http = response as? HTTPURLResponse else {
            throw NetSchoolAPIError.serverError(-1)
        }
        if http.statusCode == 401 {
            throw NetSchoolAPIError.sessionExpired
        }
        guard (200...299).contains(http.statusCode) else {
            throw NetSchoolAPIError.serverError(http.statusCode)
        }
        do {
            return try JSONDecoder().decode(T.self, from: data)
        } catch {
            throw NetSchoolAPIError.decodingFailed(error)
        }
    }
}
