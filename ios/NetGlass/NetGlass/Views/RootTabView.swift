import SwiftUI

struct RootTabView: View {
    @Environment(DiaryStore.self) private var store
    @Environment(PushNotificationManager.self) private var pushManager
    @State private var selectedTab: AppTab = .home

    enum AppTab: Hashable {
        case home, day, week, results
    }

    var body: some View {
        ZStack {
            LiquidGlassBackdrop()

            TabView(selection: $selectedTab) {
                Tab("Главная", systemImage: "square.grid.2x2.fill", value: .home) {
                    HomeView(onOpenDay: { date in
                        store.selectedDate = date
                        selectedTab = .day
                    })
                }
                Tab("День", systemImage: "clock.fill", value: .day) {
                    DiaryView()
                }
                Tab("Неделя", systemImage: "calendar", value: .week) {
                    WeekView(onSelectDay: { date in
                        store.selectedDate = date
                        selectedTab = .day
                    })
                }
                Tab("Итоги", systemImage: "trophy.fill", value: .results) {
                    GradesView()
                }
            }
            #if compiler(>=6.2)
            .modifier(MinimizeTabBarOnScroll())
            #endif
        }
        .onChange(of: pushManager.deepLinkedLessonId) { _, newValue in
            if newValue != nil {
                selectedTab = .day
            }
        }
    }
}

#if compiler(>=6.2)
private struct MinimizeTabBarOnScroll: ViewModifier {
    func body(content: Content) -> some View {
        if #available(iOS 26.0, *) {
            content.tabBarMinimizeBehavior(.onScrollDown)
        } else {
            content
        }
    }
}
#endif
