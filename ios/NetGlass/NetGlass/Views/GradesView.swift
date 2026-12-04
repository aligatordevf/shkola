import SwiftUI

struct GradesView: View {
    @Environment(DiaryStore.self) private var store
    @State private var selectedTerm = 2
    @State private var showProfileSheet = false
    @State private var showNotificationsSheet = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    termSelector

                    VStack(spacing: 10) {
                        if let reportSubjects = store.termReport?.subjects, !reportSubjects.isEmpty {
                            ForEach(reportSubjects) { item in
                                let avg = item.averageMark ?? Double(item.termMark ?? 0)
                                HStack(spacing: 14) {
                                    Text(item.subjectName)
                                        .font(.headline)
                                        .foregroundStyle(.primary)
                                    Spacer()
                                    Text(String(format: "%.2f", avg))
                                        .font(.headline.weight(.bold).monospacedDigit())
                                        .foregroundStyle(averageColor(avg))
                                        .padding(.horizontal, 14)
                                        .padding(.vertical, 8)
                                        .background(
                                            averageColor(avg).opacity(0.18),
                                            in: RoundedRectangle(cornerRadius: 14, style: .continuous)
                                        )
                                }
                                .padding(16)
                                .liquidGlassCard(cornerRadius: 22)
                            }
                        } else {
                            ForEach(store.subjectAverages) { subject in
                                HStack(spacing: 14) {
                                    Text(subject.subjectName)
                                        .font(.headline)
                                        .foregroundStyle(.primary)
                                    Spacer()
                                    Text(String(format: "%.2f", subject.weightedAverage))
                                        .font(.headline.weight(.bold).monospacedDigit())
                                        .foregroundStyle(averageColor(subject.weightedAverage))
                                        .padding(.horizontal, 14)
                                        .padding(.vertical, 8)
                                        .background(
                                            averageColor(subject.weightedAverage).opacity(0.18),
                                            in: RoundedRectangle(cornerRadius: 14, style: .continuous)
                                        )
                                }
                                .padding(16)
                                .liquidGlassCard(cornerRadius: 22)
                            }
                        }
                    }
                    .padding(12)
                    .liquidGlassCard(cornerRadius: 28)
                }
                .padding(.horizontal, 16)
                .padding(.bottom, 32)
            }
            .navigationTitle("Итоги")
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
            .onChange(of: selectedTerm) { _, newTerm in
                Task {
                    await store.loadTermReport(termId: newTerm)
                }
            }
        }
    }

    private var termSelector: some View {
        HStack(spacing: 8) {
            ForEach([1, 2, 3], id: \.self) { term in
                let isSelected = selectedTerm == term
                Button {
                    withAnimation(.snappy(duration: 0.2)) {
                        selectedTerm = term
                    }
                } label: {
                    Text("\(term) триместр")
                        .font(.subheadline.weight(.medium))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 10)
                        .foregroundStyle(isSelected ? .white : .primary)
                        .background {
                            if isSelected {
                                Capsule().fill(Color.accentColor)
                            }
                        }
                        .liquidGlassCapsule()
                }
                .buttonStyle(.plain)
            }
        }
    }

    private func averageColor(_ value: Double) -> Color {
        if value >= 3.5 { return .green }
        if value >= 2.5 { return .orange }
        return .red
    }
}
