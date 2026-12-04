import SwiftUI

/// Адаптивные модификаторы iOS 26 Liquid Glass с плавным откатом на iOS 18 UltraThinMaterial
struct LiquidGlassCardModifier: ViewModifier {
    var cornerRadius: CGFloat = 24
    var interactive: Bool = false

    func body(content: Content) -> some View {
        #if compiler(>=6.2)
        if #available(iOS 26.0, *) {
            content
                .glassEffect(
                    interactive ? .regular.interactive() : .regular,
                    in: .rect(cornerRadius: cornerRadius)
                )
        } else {
            legacyGlass(content: content)
        }
        #else
        legacyGlass(content: content)
        #endif
    }

    @ViewBuilder
    private func legacyGlass(content: Content) -> some View {
        content
            .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: cornerRadius, style: .continuous))
            .overlay {
                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                    .strokeBorder(
                        LinearGradient(
                            colors: [.white.opacity(0.65), .white.opacity(0.14)],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        ),
                        lineWidth: 0.75
                    )
            }
            .shadow(color: .black.opacity(0.08), radius: 16, x: 0, y: 8)
    }
}

struct LiquidGlassCapsuleModifier: ViewModifier {
    var tint: Color?

    func body(content: Content) -> some View {
        #if compiler(>=6.2)
        if #available(iOS 26.0, *) {
            if let tint {
                content.glassEffect(.regular.tint(tint).interactive(), in: .capsule)
            } else {
                content.glassEffect(.regular.interactive(), in: .capsule)
            }
        } else {
            legacyCapsule(content: content)
        }
        #else
        legacyCapsule(content: content)
        #endif
    }

    @ViewBuilder
    private func legacyCapsule(content: Content) -> some View {
        content
            .background(.thinMaterial, in: Capsule())
            .overlay {
                Capsule()
                    .strokeBorder(.white.opacity(0.45), lineWidth: 0.75)
            }
    }
}

extension View {
    func liquidGlassCard(cornerRadius: CGFloat = 24, interactive: Bool = false) -> some View {
        modifier(LiquidGlassCardModifier(cornerRadius: cornerRadius, interactive: interactive))
    }

    func liquidGlassCapsule(tint: Color? = nil) -> some View {
        modifier(LiquidGlassCapsuleModifier(tint: tint))
    }
}

/// Атмосферный фон, через который преломляется Liquid Glass
struct LiquidGlassBackdrop: View {
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        MeshGradient(
            width: 3,
            height: 3,
            points: [
                [0.0, 0.0], [0.5, 0.0], [1.0, 0.0],
                [0.0, 0.5], [0.55, 0.45], [1.0, 0.5],
                [0.0, 1.0], [0.5, 1.0], [1.0, 1.0]
            ],
            colors: colorScheme == .dark ? [
                Color(red: 0.04, green: 0.08, blue: 0.16),
                Color(red: 0.07, green: 0.14, blue: 0.25),
                Color(red: 0.05, green: 0.11, blue: 0.20),
                Color(red: 0.06, green: 0.16, blue: 0.28),
                Color(red: 0.10, green: 0.25, blue: 0.36),
                Color(red: 0.06, green: 0.15, blue: 0.24),
                Color(red: 0.03, green: 0.06, blue: 0.12),
                Color(red: 0.05, green: 0.10, blue: 0.19),
                Color(red: 0.04, green: 0.08, blue: 0.14)
            ] : [
                Color(red: 0.88, green: 0.94, blue: 0.99),
                Color(red: 0.94, green: 0.96, blue: 0.99),
                Color(red: 0.86, green: 0.92, blue: 0.98),
                Color(red: 0.91, green: 0.96, blue: 0.99),
                Color(red: 0.98, green: 0.95, blue: 0.91),
                Color(red: 0.87, green: 0.94, blue: 0.97),
                Color(red: 0.84, green: 0.90, blue: 0.96),
                Color(red: 0.92, green: 0.95, blue: 0.98),
                Color(red: 0.89, green: 0.93, blue: 0.97)
            ]
        )
        .ignoresSafeArea()
    }
}
