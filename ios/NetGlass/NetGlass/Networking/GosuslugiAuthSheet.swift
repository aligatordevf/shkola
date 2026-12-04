import SwiftUI
import WebKit

/// Экран авторизации через ЕСИА (Госуслуги) для «Сетевого Города» Ульяновск (sgo.cit73.ru)
struct GosuslugiAuthSheet: View {
    let serverURLString: String
    let startURL: URL
    let onComplete: (_ cookies: [HTTPCookie], _ accessToken: String?) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var isLoading = true
    @State private var currentHost = "sgo.cit73.ru"
    @State private var loadError: String?
    @State private var reloadTrigger = UUID()

    var body: some View {
        NavigationStack {
            ZStack {
                GosuslugiWebView(
                    serverURLString: serverURLString,
                    startURL: startURL,
                    reloadTrigger: reloadTrigger,
                    onHostChange: { host in
                        currentHost = host
                    },
                    onLoadingChange: { loading in
                        isLoading = loading
                    },
                    onError: { message in
                        loadError = message
                        isLoading = false
                    },
                    onSessionCaptured: { cookies, token in
                        onComplete(cookies, token)
                        dismiss()
                    }
                )
                .ignoresSafeArea(edges: .bottom)

                if let loadError {
                    VStack(spacing: 14) {
                        Image(systemName: "wifi.exclamationmark")
                            .font(.largeTitle)
                            .foregroundStyle(.orange)
                        Text("Не удалось загрузить страницу Госуслуг")
                            .font(.headline)
                        Text(loadError)
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                            .multilineTextAlignment(.center)
                        Button("Повторить") {
                            self.loadError = nil
                            self.isLoading = true
                            self.reloadTrigger = UUID()
                        }
                        .buttonStyle(.borderedProminent)
                    }
                    .padding(24)
                    .liquidGlassCard(cornerRadius: 24)
                    .padding(24)
                } else if isLoading {
                    VStack(spacing: 10) {
                        ProgressView()
                        Text("Переход на Госуслуги...")
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                    }
                    .padding(18)
                    .liquidGlassCard(cornerRadius: 20)
                }
            }
            .navigationTitle("Вход через Госуслуги")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Отмена") {
                        dismiss()
                    }
                }
                ToolbarItem(placement: .principal) {
                    VStack(spacing: 1) {
                        Text("Госуслуги (ЕСИА)")
                            .font(.subheadline.weight(.semibold))
                        Text(currentHost)
                            .font(.caption2)
                            .foregroundStyle(.secondary)
                    }
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        loadError = nil
                        reloadTrigger = UUID()
                    } label: {
                        Image(systemName: "arrow.clockwise")
                    }
                }
            }
        }
    }
}

private struct GosuslugiWebView: UIViewRepresentable {
    let serverURLString: String
    let startURL: URL
    let reloadTrigger: UUID
    let onHostChange: (String) -> Void
    let onLoadingChange: (Bool) -> Void
    let onError: (String) -> Void
    let onSessionCaptured: ([HTTPCookie], String?) -> Void

    func makeCoordinator() -> Coordinator {
        Coordinator(
            serverHost: URL(string: serverURLString)?.host ?? "sgo.cit73.ru",
            onHostChange: onHostChange,
            onLoadingChange: onLoadingChange,
            onError: onError,
            onSessionCaptured: onSessionCaptured
        )
    }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        // Используем default dataStore: .nonPersistent() в iOS Simulator вызывает ошибку WebContent "Couldn't open <private>"
        config.websiteDataStore = .default()
        config.defaultWebpagePreferences.allowsContentJavaScript = true
        config.preferences.javaScriptCanOpenWindowsAutomatically = true

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = context.coordinator
        webView.uiDelegate = context.coordinator
        webView.isOpaque = false
        webView.backgroundColor = .systemBackground
        webView.allowsBackForwardNavigationGestures = true
        webView.customUserAgent =
            "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"

        context.coordinator.lastTrigger = reloadTrigger
        webView.load(URLRequest(url: startURL))
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {
        if context.coordinator.lastTrigger != reloadTrigger {
            context.coordinator.lastTrigger = reloadTrigger
            uiView.load(URLRequest(url: startURL))
        }
    }

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate {
        private let serverHost: String
        private let onHostChange: (String) -> Void
        private let onLoadingChange: (Bool) -> Void
        private let onError: (String) -> Void
        private let onSessionCaptured: ([HTTPCookie], String?) -> Void
        private var didCaptureSession = false
        var lastTrigger = UUID()

        init(
            serverHost: String,
            onHostChange: @escaping (String) -> Void,
            onLoadingChange: @escaping (Bool) -> Void,
            onError: @escaping (String) -> Void,
            onSessionCaptured: @escaping ([HTTPCookie], String?) -> Void
        ) {
            self.serverHost = serverHost
            self.onHostChange = onHostChange
            self.onLoadingChange = onLoadingChange
            self.onError = onError
            self.onSessionCaptured = onSessionCaptured
        }

        func webView(
            _ webView: WKWebView,
            createWebViewWith configuration: WKWebViewConfiguration,
            for navigationAction: WKNavigationAction,
            windowFeatures: WKWindowFeatures
        ) -> WKWebView? {
            if navigationAction.targetFrame == nil {
                webView.load(navigationAction.request)
            }
            return nil
        }

        func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
            onLoadingChange(true)
            if let host = webView.url?.host {
                onHostChange(host)
            }
        }

        func webView(
            _ webView: WKWebView,
            didFailProvisionalNavigation navigation: WKNavigation!,
            withError error: Error
        ) {
            let nsError = error as NSError
            if nsError.code == NSURLErrorCancelled { return }
            onError(error.localizedDescription)
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            let nsError = error as NSError
            if nsError.code == NSURLErrorCancelled { return }
            onError(error.localizedDescription)
        }

        func webView(
            _ webView: WKWebView,
            didReceive challenge: URLAuthenticationChallenge,
            completionHandler: @escaping (URLSession.AuthChallengeDisposition, URLCredential?) -> Void
        ) {
            // Доверяем сертификатам Минцифры РФ для *.gosuslugi.ru и *.cit73.ru в iOS Simulator
            let host = challenge.protectionSpace.host
            if challenge.protectionSpace.authenticationMethod == NSURLAuthenticationMethodServerTrust,
               let trust = challenge.protectionSpace.serverTrust,
               (host.hasSuffix("gosuslugi.ru") || host.hasSuffix("cit73.ru")) {
                completionHandler(.useCredential, URLCredential(trust: trust))
                return
            }
            completionHandler(.performDefaultHandling, nil)
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            onLoadingChange(false)
            guard let url = webView.url else { return }
            onHostChange(url.host ?? "")

            // После возврата из esia.gosuslugi.ru / esia.cit73.ru на домен sgo.cit73.ru (не callback и не esia/login)
            let path = url.path.lowercased()
            let isBackOnNetSchool = (url.host == serverHost)
                && !path.contains("/webapi/sso/esia")
                && !path.contains("/callback")
            guard isBackOnNetSchool, !didCaptureSession else { return }

            let cookieStore = webView.configuration.websiteDataStore.httpCookieStore
            cookieStore.getAllCookies { [weak self] cookies in
                guard let self else { return }
                let schoolCookies = cookies.filter { $0.domain.contains("cit73.ru") }
                let hasAuthCookie = schoolCookies.contains { cookie in
                    let name = cookie.name.lowercased()
                    return name == "at" || name.contains("auth") || name.contains("session") || name.contains("asp")
                }

                webView.evaluateJavaScript(
                    "window.sessionStorage.getItem('at') || window.localStorage.getItem('at') || ''"
                ) { result, _ in
                    let token = result as? String
                    if hasAuthCookie || (token?.isEmpty == false) {
                        self.didCaptureSession = true
                        DispatchQueue.main.async {
                            self.onSessionCaptured(
                                schoolCookies.isEmpty ? cookies : schoolCookies,
                                token?.isEmpty == true ? nil : token
                            )
                        }
                    }
                }
            }
        }
    }
}
