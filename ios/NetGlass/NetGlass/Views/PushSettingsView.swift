import SwiftUI

struct PushSettingsView: View {
    @Environment(DiaryStore.self) private var store
    @Environment(PushNotificationManager.self) private var pushManager
    @AppStorage("shkola.push.relayURL") private var relayURL = "http://localhost:8787"

    var body: some View {
        @Bindable var push = pushManager

        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    VStack(alignment: .leading, spacing: 10) {
                        Text(store.studentName)
                            .font(.title3.weight(.semibold))
                        Text(store.schoolName)
                            .font(.subheadline)
                            .foregroundStyle(.secondary)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(18)
                    .liquidGlassCard(cornerRadius: 24)

                    VStack(alignment: .leading, spacing: 14) {
                        HStack {
                            Label("Push-уведомления APNs", systemImage: "bell.badge.waveform.fill")
                                .font(.headline)
                            Spacer()
                            Text(statusTitle)
                                .font(.caption.weight(.medium))
                                .foregroundStyle(push.authorizationStatus == .authorized ? .green : .orange)
                        }

                        if push.authorizationStatus != .authorized {
                            Button("Разрешить Push-уведомления") {
                                Task {
                                    await push.requestAuthorizationAndRegister()
                                }
                            }
                            .buttonStyle(.borderedProminent)
                        }

                        Toggle("Новые оценки и вес", isOn: $push.notifyOnNewGrades)
                        Toggle("Домашние задания", isOn: $push.notifyOnHomework)
                        Toggle("Замены уроков и кабинетов", isOn: $push.notifyOnScheduleChanges)
                        Toggle("Школьные объявления", isOn: $push.notifyOnAnnouncements)

                        TextField("URL Push-ретранслятора", text: $relayURL)
                            .textFieldStyle(.roundedBorder)
                            .keyboardType(.URL)
                            .textInputAutocapitalization(.never)

                        if let token = push.apnsDeviceToken {
                            Text("APNs Token: \(token.prefix(18))...")
                                .font(.caption.monospaced())
                                .foregroundStyle(.secondary)
                        }

                        Button("Тестовый Push через 1.5 сек") {
                            Task {
                                await push.sendLocalPreviewNotification(
                                    title: "Алгебра: новая оценка 5",
                                    body: "Контрольная работа · Вес ×2",
                                    category: "NETSCHOOL_GRADE"
                                )
                            }
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 12)
                        .liquidGlassCapsule(tint: .blue.opacity(0.22))
                    }
                    .padding(18)
                    .liquidGlassCard(cornerRadius: 24)

                    Button("Выйти из ШКО-ЛА", role: .destructive) {
                        Task { await store.signOut() }
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 14)
                    .liquidGlassCard(cornerRadius: 20, interactive: true)
                }
                .padding(16)
            }
            .navigationTitle("Уведомления и профиль")
        }
    }

    private var statusTitle: String {
        switch pushManager.authorizationStatus {
        case .authorized: return "Активно"
        case .provisional: return "Тихий режим"
        case .denied: return "Отключено"
        default: return "Не настроено"
        }
    }
}
