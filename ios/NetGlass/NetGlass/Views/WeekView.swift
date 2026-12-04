import SwiftUI

struct WeekView: View {
    @Environment(DiaryStore.self) private var store
    let onSelectDay: (String) -> Void

    @State private var expandedDayIDs: Set<String> = []
    @State private var showProfileSheet = false
    @State private var showNotificationsSheet = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 14) {
                    weekSwitcherCapsule

                    ForEach(store.weekDays) { day in
                        daySummaryCard(day)
                    }
                }
                .padding(.horizontal, 16)
                .padding(.bottom, 32)
            }
            .navigationTitle("Неделя")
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
            .sheet(isPresented: $showProfileSheet) {
                NavigationStack { PushSettingsView() }
            }
            .sheet(isPresented: $showNotificationsSheet) {
                NotificationsInboxSheet()
            }
        }
    }

    private var weekSwitcherCapsule: some View {
        HStack {
            Button {
                Task { await store.shiftWeek(byDays: -7) }
            } label: {
                Image(systemName: "chevron.left")
                    .frame(width: 44, height: 44)
            }
            Spacer()
            VStack(spacing: 2) {
                Text("Текущая")
                    .font(.headline)
                Text(store.weekRangeTitle)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
            }
            Spacer()
            Button {
                Task { await store.shiftWeek(byDays: 7) }
            } label: {
                Image(systemName: "chevron.right")
                    .frame(width: 44, height: 44)
            }
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 6)
        .liquidGlassCard(cornerRadius: 24)
    }

    private func daySummaryCard(_ day: DiaryDay) -> some View {
        let marks = day.lessons.flatMap { $0.assignments.compactMap(\.mark?.mark) }
        let isExpanded = expandedDayIDs.contains(day.date)

        return VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(weekdayName(day.date))
                    .font(.title3.weight(.semibold))
                Spacer()
                Text(shortDayMonth(day.date))
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
            }

            HStack {
                Button {
                    withAnimation(.snappy(duration: 0.2)) {
                        if isExpanded {
                            expandedDayIDs.remove(day.date)
                        } else {
                            expandedDayIDs.insert(day.date)
                        }
                    }
                } label: {
                    HStack(spacing: 6) {
                        Text("\(day.lessons.count) уроков")
                        Image(systemName: isExpanded ? "chevron.up" : "chevron.down")
                            .font(.caption)
                    }
                    .font(.subheadline.weight(.medium))
                    .foregroundStyle(.primary)
                }
                .buttonStyle(.plain)

                Spacer()

                if let first = day.lessons.first, let last = day.lessons.last {
                    Text("\(first.startTime) - \(last.endTime)")
                        .font(.subheadline.monospacedDigit())
                        .foregroundStyle(.secondary)
                }
            }

            if !marks.isEmpty {
                HStack(spacing: 8) {
                    ForEach(Array(marks.enumerated()), id: \.offset) { _, mark in
                        Text("\(mark)")
                            .font(.headline.weight(.bold).monospacedDigit())
                            .foregroundStyle(mark >= 4 ? .green : .orange)
                            .frame(width: 42, height: 42)
                            .background((mark >= 4 ? Color.green : Color.orange).opacity(0.18), in: RoundedRectangle(cornerRadius: 12, style: .continuous))
                    }
                }
            }

            if isExpanded {
                Divider().opacity(0.4)
                VStack(alignment: .leading, spacing: 6) {
                    ForEach(day.lessons) { lesson in
                        Button {
                            onSelectDay(day.date)
                        } label: {
                            HStack {
                                Text("\(lesson.number). \(lesson.subjectName)")
                                    .font(.subheadline)
                                    .foregroundStyle(.primary)
                                Spacer()
                                Text(lesson.startTime)
                                    .font(.caption.monospacedDigit())
                                    .foregroundStyle(.secondary)
                            }
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
        }
        .padding(16)
        .liquidGlassCard(cornerRadius: 24)
    }

    private func weekdayName(_ isoDate: String) -> String {
        let parser = ISO8601DateFormatter()
        parser.formatOptions = [.withFullDate]
        guard let date = parser.date(from: String(isoDate.prefix(10))) else { return isoDate }
        let df = DateFormatter()
        df.locale = Locale(identifier: "ru_RU")
        df.dateFormat = "EEEE"
        return df.string(from: date).capitalized
    }

    private func shortDayMonth(_ isoDate: String) -> String {
        let parser = ISO8601DateFormatter()
        parser.formatOptions = [.withFullDate]
        guard let date = parser.date(from: String(isoDate.prefix(10))) else { return isoDate }
        let df = DateFormatter()
        df.locale = Locale(identifier: "ru_RU")
        df.dateFormat = "d MMM"
        return df.string(from: date)
    }
}
