import SwiftUI

struct DiaryView: View {
    @Environment(DiaryStore.self) private var store
    @State private var selectedLesson: DiaryLesson?
    @State private var showProfileSheet = false
    @State private var showNotificationsSheet = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 14) {
                    daySwitcherCapsule

                    if let day = activeDay {
                        ForEach(day.lessons) { lesson in
                            LessonGlassCard(
                                lesson: lesson,
                                isCompleted: isLessonCompleted(lesson),
                                onTap: { selectedLesson = lesson }
                            )
                        }
                    } else if store.isLoading {
                        ProgressView("Загрузка дневника sgo.cit73.ru...")
                            .padding(.top, 48)
                    } else {
                        ContentUnavailableView(
                            "Нет уроков на выбранный день",
                            systemImage: "calendar.badge.clock"
                        )
                    }
                }
                .padding(.horizontal, 16)
                .padding(.bottom, 32)
            }
            .navigationTitle("День")
            .toolbar {
                ToolbarItemGroup(placement: .topBarTrailing) {
                    Button {
                        showProfileSheet = true
                    } label: {
                        Text(String(store.studentName.prefix(1).isEmpty ? "О" : store.studentName.prefix(1)).uppercased())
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
            .sheet(item: $selectedLesson) { lesson in
                LessonDetailSheet(lesson: lesson)
                    .presentationDetents([.medium, .large])
                    .presentationBackground(.ultraThinMaterial)
            }
            .sheet(isPresented: $showProfileSheet) {
                NavigationStack { PushSettingsView() }
            }
            .sheet(isPresented: $showNotificationsSheet) {
                NotificationsInboxSheet()
            }
        }
    }

    private var activeDayIndex: Int {
        store.weekDays.firstIndex { $0.date == store.selectedDate } ?? 0
    }

    private var activeDay: DiaryDay? {
        guard !store.weekDays.isEmpty else { return nil }
        return store.weekDays[activeDayIndex]
    }

    private var daySwitcherCapsule: some View {
        HStack {
            Button {
                if activeDayIndex > 0 {
                    store.selectedDate = store.weekDays[activeDayIndex - 1].date
                }
            } label: {
                Image(systemName: "chevron.left")
                    .frame(width: 44, height: 44)
            }
            .disabled(activeDayIndex <= 0)

            Spacer()

            VStack(spacing: 2) {
                Text(activeDayIndex == 0 ? "Сегодня" : dayWeekdayTitle(activeDay?.date ?? ""))
                    .font(.headline)
                Text(formattedDayMonth(activeDay?.date ?? ""))
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
            }

            Spacer()

            Button {
                if activeDayIndex + 1 < store.weekDays.count {
                    store.selectedDate = store.weekDays[activeDayIndex + 1].date
                }
            } label: {
                Image(systemName: "chevron.right")
                    .frame(width: 44, height: 44)
            }
            .disabled(activeDayIndex + 1 >= store.weekDays.count)
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 6)
        .liquidGlassCard(cornerRadius: 24)
    }

    private func isLessonCompleted(_ lesson: DiaryLesson) -> Bool {
        let ids = lesson.assignments.map(\.id)
        return !ids.isEmpty && ids.allSatisfy { store.completedAssignmentIDs.contains($0) }
    }

    private func dayWeekdayTitle(_ isoDate: String) -> String {
        let parser = ISO8601DateFormatter()
        parser.formatOptions = [.withFullDate]
        guard let date = parser.date(from: String(isoDate.prefix(10))) else { return isoDate }
        let df = DateFormatter()
        df.locale = Locale(identifier: "ru_RU")
        df.dateFormat = "EEEE"
        return df.string(from: date).capitalized
    }

    private func formattedDayMonth(_ isoDate: String) -> String {
        let parser = ISO8601DateFormatter()
        parser.formatOptions = [.withFullDate]
        guard let date = parser.date(from: String(isoDate.prefix(10))) else { return isoDate }
        let df = DateFormatter()
        df.locale = Locale(identifier: "ru_RU")
        df.dateFormat = "d MMMM"
        return df.string(from: date)
    }
}

struct LessonGlassCard: View {
    let lesson: DiaryLesson
    let isCompleted: Bool
    let onTap: () -> Void

    var body: some View {
        Button(action: onTap) {
            VStack(alignment: .leading, spacing: 10) {
                Text(lesson.subjectName)
                    .font(.title3.weight(.semibold))
                    .foregroundStyle(.primary)
                    .lineLimit(1)

                if let firstAssignment = lesson.assignments.first {
                    Text(firstAssignment.assignmentName)
                        .font(.subheadline)
                        .foregroundStyle(isCompleted ? .tertiary : .secondary)
                        .strikethrough(isCompleted)
                        .lineLimit(1)
                } else {
                    Text("Домашнее задание не задано")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }

                Divider()
                    .opacity(0.45)

                HStack {
                    if let mark = lesson.assignments.compactMap(\.mark?.mark).first {
                        Text("\(mark)")
                            .font(.subheadline.weight(.bold).monospacedDigit())
                            .foregroundStyle(.white)
                            .padding(.horizontal, 14)
                            .padding(.vertical, 6)
                            .background(markColor(mark), in: Capsule())
                    } else {
                        Text("Д/З")
                            .font(.caption.weight(.bold))
                            .foregroundStyle(.white)
                            .padding(.horizontal, 14)
                            .padding(.vertical, 6)
                            .background(Color.accentColor, in: Capsule())
                    }

                    Spacer()

                    Text("\(lesson.startTime)–\(lesson.endTime) · \(lesson.room ?? "—")")
                        .font(.subheadline.monospacedDigit())
                        .foregroundStyle(.secondary)
                }
            }
            .padding(16)
            .liquidGlassCard(cornerRadius: 24, interactive: true)
        }
        .buttonStyle(.plain)
    }

    private func markColor(_ mark: Int) -> Color {
        switch mark {
        case 5: return .green
        case 4: return .blue
        case 3: return .orange
        default: return .red
        }
    }
}

struct LessonDetailSheet: View {
    @Environment(DiaryStore.self) private var store
    let lesson: DiaryLesson

    var body: some View {
        NavigationStack {
            List {
                Section("Урок №\(lesson.number) · \(lesson.startTime)–\(lesson.endTime)") {
                    if let room = lesson.room {
                        LabeledContent("Кабинет", value: room)
                    }
                }

                Section("Задания и оценки") {
                    ForEach(lesson.assignments) { assignment in
                        HStack {
                            Button {
                                store.toggleCompleted(assignmentID: assignment.id)
                            } label: {
                                Image(systemName: store.completedAssignmentIDs.contains(assignment.id)
                                      ? "checkmark.circle.fill"
                                      : "circle")
                                    .foregroundStyle(Color.accentColor)
                            }
                            .buttonStyle(.plain)

                            VStack(alignment: .leading, spacing: 4) {
                                Text(assignment.assignmentName)
                                Text("Вес: ×\(assignment.weight)")
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                            }

                            Spacer()

                            if let mark = assignment.mark?.mark {
                                Text("\(mark)")
                                    .font(.title3.weight(.bold).monospacedDigit())
                            }
                        }
                    }
                }
            }
            .navigationTitle(lesson.subjectName)
            .navigationBarTitleDisplayMode(.inline)
        }
    }
}
