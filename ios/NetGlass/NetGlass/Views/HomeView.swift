import SwiftUI

struct HomeView: View {
    @Environment(DiaryStore.self) private var store
    @Environment(PushNotificationManager.self) private var pushManager
    let onOpenDay: (String) -> Void

    @State private var filter: ActivityFilter = .all
    @State private var showProfileSheet = false
    @State private var showNotificationsSheet = false

    enum ActivityFilter: String, CaseIterable, Identifiable {
        case all = "Все"
        case marks = "Оценки"
        case homework = "Домашняя работа"
        case overdue = "Долги"
        var id: String { rawValue }
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    // Заголовок дня под крупным заголовком Apple HIG
                    Text(formattedTodaySubtitle)
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .padding(.top, -8)

                    // Карточка «Сейчас идет»
                    currentLessonCard

                    // Блок «Активность»
                    VStack(alignment: .leading, spacing: 14) {
                        Text("Активность")
                            .font(.title3.weight(.semibold))

                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 8) {
                                ForEach(ActivityFilter.allCases) { item in
                                    let active = filter == item
                                    Button {
                                        withAnimation(.snappy(duration: 0.2)) {
                                            filter = item
                                        }
                                    } label: {
                                        Text(item.rawValue)
                                            .font(.subheadline.weight(.medium))
                                            .padding(.horizontal, 16)
                                            .padding(.vertical, 9)
                                            .foregroundStyle(active ? .white : .primary)
                                            .background {
                                                if active {
                                                    Capsule().fill(Color.accentColor)
                                                }
                                            }
                                            .liquidGlassCapsule()
                                    }
                                    .buttonStyle(.plain)
                                }
                            }
                        }

                        activityFeedList
                    }
                    .padding(16)
                    .liquidGlassCard(cornerRadius: 26)
                }
                .padding(.horizontal, 16)
                .padding(.bottom, 32)
            }
            .navigationTitle("Привет, \(firstName)!")
            .toolbar {
                ToolbarItemGroup(placement: .topBarTrailing) {
                    Button {
                        showProfileSheet = true
                    } label: {
                        Text(String(firstName.prefix(1)).uppercased())
                            .font(.subheadline.weight(.semibold))
                            .frame(width: 34, height: 34)
                    }
                    .liquidGlassCapsule()

                    Button {
                        showNotificationsSheet = true
                    } label: {
                        Image(systemName: "bell.fill")
                            .font(.subheadline)
                            .frame(width: 34, height: 34)
                    }
                    .liquidGlassCapsule()
                }
            }
            .refreshable {
                await store.refreshWeekDiary()
            }
            .sheet(isPresented: $showProfileSheet) {
                NavigationStack {
                    PushSettingsView()
                }
                .presentationDetents([.large])
            }
            .sheet(isPresented: $showNotificationsSheet) {
                NotificationsInboxSheet()
                    .presentationDetents([.medium, .large])
            }
        }
    }

    private var firstName: String {
        let raw = store.studentName.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !raw.isEmpty else { return "Олег" }
        let parts = raw.split(separator: " ")
        return parts.count > 1 ? String(parts[1]) : String(parts[0])
    }

    private var formattedTodaySubtitle: String {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "ru_RU")
        formatter.dateFormat = "EEEE, d MMMM"
        return formatter.string(from: .now).lowercased()
    }

    private var currentLessonCard: some View {
        let activeLesson = store.currentLesson
        return VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("Сейчас идет:")
                    .font(.subheadline)
                    .foregroundStyle(.white.opacity(0.85))
                Spacer()
                Text("\(activeLesson?.number ?? 8) урок")
                    .font(.caption.weight(.semibold).monospacedDigit())
                    .foregroundStyle(.white)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 5)
                    .background(.white.opacity(0.18), in: Capsule())
            }

            Text(activeLesson?.subjectName ?? "Труд (технология)")
                .font(.title2.weight(.bold))
                .foregroundStyle(.white)

            Text(
                "\(activeLesson?.startTime ?? "12:45")-\(activeLesson?.endTime ?? "13:25") · " +
                ((activeLesson?.room?.isEmpty == false) ? "Каб. \(activeLesson?.room ?? "")" : "Кабинет не указан")
            )
            .font(.subheadline.monospacedDigit())
            .foregroundStyle(.white.opacity(0.85))
        }
        .padding(18)
        .background(
            LinearGradient(
                colors: [
                    Color(red: 0.08, green: 0.16, blue: 0.42),
                    Color(red: 0.04, green: 0.42, blue: 0.56)
                ],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            ),
            in: RoundedRectangle(cornerRadius: 24, style: .continuous)
        )
        .overlay {
            RoundedRectangle(cornerRadius: 24, style: .continuous)
                .strokeBorder(.white.opacity(0.22), lineWidth: 0.75)
        }
    }

    @ViewBuilder
    private var activityFeedList: some View {
        let items = filteredActivityItems
        if items.isEmpty {
            Text("Нет новых записей по выбранному фильтру")
                .font(.subheadline)
                .foregroundStyle(.secondary)
                .padding(.vertical, 12)
        } else {
            VStack(spacing: 10) {
                ForEach(items) { item in
                    Button {
                        onOpenDay(item.dayDate)
                    } label: {
                        VStack(alignment: .leading, spacing: 6) {
                            Text("На \(item.shortDateLabel)")
                                .font(.caption)
                                .foregroundStyle(.secondary)

                            HStack(spacing: 12) {
                                VStack(alignment: .leading, spacing: 4) {
                                    Text(item.subject)
                                        .font(.headline)
                                        .foregroundStyle(.primary)
                                        .lineLimit(1)
                                    Text(item.subtitle)
                                        .font(.subheadline)
                                        .foregroundStyle(.secondary)
                                        .lineLimit(2)
                                }
                                Spacer()
                                if let mark = item.mark {
                                    Text("\(mark)")
                                        .font(.headline.weight(.bold).monospacedDigit())
                                        .foregroundStyle(.white)
                                        .frame(width: 42, height: 34)
                                        .background(mark >= 4 ? Color.green : Color.orange, in: RoundedRectangle(cornerRadius: 12))
                                } else {
                                    Text("Д/З")
                                        .font(.caption.weight(.bold))
                                        .foregroundStyle(.white)
                                        .padding(.horizontal, 14)
                                        .padding(.vertical, 8)
                                        .background(Color.accentColor, in: Capsule())
                                }
                            }
                            .padding(14)
                            .liquidGlassCard(cornerRadius: 18, interactive: true)
                        }
                    }
                    .buttonStyle(.plain)
                }
            }
        }
    }

    private struct ActivityRow: Identifiable {
        let id: Int
        let dayDate: String
        let shortDateLabel: String
        let subject: String
        let subtitle: String
        let mark: Int?
        let isOverdue: Bool
    }

    private var filteredActivityItems: [ActivityRow] {
        var rows: [ActivityRow] = []
        for day in store.weekDays {
            for lesson in day.lessons {
                for assignment in lesson.assignments {
                    rows.append(
                        ActivityRow(
                            id: assignment.id,
                            dayDate: day.date,
                            shortDateLabel: String(day.date.prefix(10)),
                            subject: lesson.subjectName,
                            subtitle: assignment.assignmentName,
                            mark: assignment.mark?.mark,
                            isOverdue: assignment.mark?.dutyMark ?? false
                        )
                    )
                }
            }
        }
        switch filter {
        case .all: return Array(rows.prefix(8))
        case .marks: return rows.filter { $0.mark != nil }
        case .homework: return rows.filter { $0.mark == nil }
        case .overdue: return rows.filter { $0.isOverdue }
        }
    }
}

struct NotificationsInboxSheet: View {
    @Environment(DiaryStore.self) private var store
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            List {
                if store.announcements.isEmpty {
                    ContentUnavailableView("Уведомлений пока нет", systemImage: "bell.slash")
                } else {
                    ForEach(store.announcements) { item in
                        VStack(alignment: .leading, spacing: 6) {
                            Text(item.name)
                                .font(.headline)
                            Text(item.description)
                                .font(.subheadline)
                                .foregroundStyle(.secondary)
                            Text("\(item.author.fio) · \(String(item.postDate.prefix(10)))")
                                .font(.caption)
                                .foregroundStyle(.tertiary)
                        }
                        .padding(.vertical, 4)
                    }
                }
            }
            .navigationTitle("Уведомления")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Готово") { dismiss() }
                }
            }
        }
    }
}
