import SwiftUI
import BackgroundTasks

@main
struct NetGlassApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) private var appDelegate
    @State private var diaryStore = DiaryStore()
    @State private var pushManager = PushNotificationManager.shared
    @Environment(\.scenePhase) private var scenePhase

    var body: some Scene {
        WindowGroup {
            Group {
                if diaryStore.isAuthenticated {
                    RootTabView()
                        .environment(diaryStore)
                        .environment(pushManager)
                } else {
                    LoginView()
                        .environment(diaryStore)
                        .environment(pushManager)
                }
            }
            .task {
                await diaryStore.restoreSessionIfAvailable()
                await pushManager.checkAuthorizationStatus()
            }
            .onChange(of: scenePhase) { _, newPhase in
                if newPhase == .background {
                    scheduleDiaryBackgroundRefresh()
                }
            }
        }
    }

    private func scheduleDiaryBackgroundRefresh() {
        let request = BGAppRefreshTaskRequest(identifier: "com.oevrik.school.app.diary.refresh")
        request.earliestBeginDate = Date(timeIntervalSinceNow: 15 * 60)
        try? BGTaskScheduler.shared.submit(request)
    }
}
