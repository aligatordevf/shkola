import SwiftUI

struct LoginView: View {
    @Environment(DiaryStore.self) private var store
    private let serverURL = "https://sgo.cit73.ru"
    @State private var showEsiaSheet = false
    @State private var resolvedStartURL = URL(string: "https://sgo.cit73.ru/webapi/sso/esia/login?esia_permissions=1&esia_role=1")!

    var body: some View {
        @Bindable var bindableStore = store

        ZStack {
            Color.black.ignoresSafeArea()

            VStack(alignment: .leading, spacing: 0) {
                HStack {
                    Spacer()
                    Text("sgo.cit73.ru")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }
                .padding(.top, 8)

                Spacer()

                Gymnasium79Emblem()
                    .frame(width: 84, height: 84)
                    .padding(.bottom, 20)

                VStack(alignment: .leading, spacing: 4) {
                    Text("Электронный дневник")
                        .font(.title2.weight(.regular))
                        .foregroundStyle(.white.opacity(0.92))
                    Text("ШКО-ЛА для гимназии №79")
                        .font(.title2.weight(.semibold))
                        .foregroundStyle(.white)
                }
                .padding(.bottom, 20)

                Picker("Роль входа", selection: $bindableStore.selectedRole) {
                    ForEach(NetSchoolEsiaRole.allCases) { role in
                        Text(role.title).tag(role)
                    }
                }
                .pickerStyle(.segmented)
                .padding(.bottom, 16)

                if let error = store.errorMessage {
                    Text(error)
                        .font(.footnote)
                        .foregroundStyle(.red)
                        .padding(.bottom, 12)
                }

                Button {
                    Task {
                        resolvedStartURL = await store.prepareGosuslugiURL(serverURL: serverURL)
                        showEsiaSheet = true
                    }
                } label: {
                    HStack(spacing: 10) {
                        if store.isLoading {
                            ProgressView()
                                .tint(.black)
                        } else {
                            Text("Войти через Госуслуги")
                                .font(.headline.weight(.medium))
                            Image(systemName: "arrow.right")
                                .font(.subheadline.weight(.semibold))
                        }
                    }
                    .foregroundStyle(.black)
                    .frame(maxWidth: .infinity)
                    .frame(height: 58)
                    .background(.white, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
                }
                .disabled(store.isLoading)
            }
            .padding(.horizontal, 24)
            .padding(.bottom, 32)
        }
        .sheet(isPresented: $showEsiaSheet) {
            GosuslugiAuthSheet(serverURLString: serverURL, startURL: resolvedStartURL) { cookies, token in
                Task {
                    await store.signInWithGosuslugi(
                        serverURL: serverURL,
                        cookies: cookies,
                        accessToken: token
                    )
                }
            }
        }
    }
}

private struct Gymnasium79Emblem: View {
    var body: some View {
        ZStack {
            Triangle()
                .fill(Color.yellow)
                .rotationEffect(.degrees(180))
                .frame(width: 72, height: 64)
            Image(systemName: "book.closed.fill")
                .font(.system(size: 28))
                .foregroundStyle(.red)
                .offset(y: -8)
            Image(systemName: "globe.europe.africa.fill")
                .font(.system(size: 18))
                .foregroundStyle(.blue)
                .offset(y: 8)
            Text("Гимназия № 79")
                .font(.system(size: 8.5, weight: .bold))
                .foregroundStyle(.white)
                .padding(.horizontal, 6)
                .padding(.vertical, 2)
                .background(Color.blue, in: Capsule())
                .offset(y: 26)
        }
    }
}

private struct Triangle: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        path.move(to: CGPoint(x: rect.midX, y: rect.minY))
        path.addLine(to: CGPoint(x: rect.maxX, y: rect.maxY))
        path.addLine(to: CGPoint(x: rect.minX, y: rect.maxY))
        path.closeSubpath()
        return path
    }
}
