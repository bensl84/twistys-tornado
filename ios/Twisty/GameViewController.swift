import UIKit
import WebKit
import CryptoKit

final class GameViewController: UIViewController, WKNavigationDelegate, WKScriptMessageHandler {
    private static let saveKeys = [
        "twisty-timer-v1", "twisty-best-v1", "twisty-loop-v1", "twisty-mute-v1",
        "twisty-book-v1", "twisty-skins-v1", "twisty-rush-v1", "twisty-shore-v1"
    ]
    private static let messageName = "twisty"
    private static let metricsMessage = "twistyMetrics"
    private static let metricsPreference = "twisty-metrics-preference-v1"
    private static let metricsQueue = "twisty-metrics-pending-v1"
    private static let noticeVersion = "yes:pilot-2"
    private static let metricsConfiguration = "twisty-metrics-configuration-v1"
    private var metricsTask: URLSessionDataTask?
    private lazy var metricsSession: URLSession = {
        let config = URLSessionConfiguration.ephemeral
        config.timeoutIntervalForRequest = 12
        config.timeoutIntervalForResource = 20
        config.httpShouldSetCookies = false
        config.urlCache = nil
        return URLSession(configuration: config, delegate: NoMetricsRedirects(), delegateQueue: nil)
    }()
    private var metricsPilotToken: String? {
        #if DEBUG
        guard let token = Bundle.main.object(forInfoDictionaryKey: "TwistyMetricsPilotToken") as? String,
              token.range(of: "^[A-Za-z0-9_-]{43,128}$", options: .regularExpression) != nil else { return nil }
        return token
        #else
        return nil
        #endif
    }
    private var metricsEndpoint: URL? {
        guard metricsPilotToken != nil,
              let raw = Bundle.main.object(forInfoDictionaryKey: "TwistyMetricsEndpoint") as? String,
              let parts = URLComponents(string: raw), parts.scheme == "https",
              parts.host != nil, parts.user == nil, parts.password == nil,
              parts.query == nil, parts.fragment == nil, parts.path == "/v1/events"
        else { return nil }
        return parts.url
    }
    private var metricsConfigurationID: String? {
        guard let endpoint = metricsEndpoint, let token = metricsPilotToken else { return nil }
        let digest = SHA256.hash(data: Data((endpoint.absoluteString + "\n" + token).utf8))
        return digest.map { String(format: "%02x", $0) }.joined()
    }
    private var metricsOptedIn: Bool {
        guard let identity = metricsConfigurationID else { return false }
        return defaults.string(forKey: Self.metricsConfiguration) == identity &&
            defaults.string(forKey: Self.metricsPreference) == Self.noticeVersion
    }
    private let gameURL = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Game")
    private let defaults = UserDefaults.standard
    private var webView: WKWebView!

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }

    override func loadView() {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .nonPersistent()
        configuration.allowsInlineMediaPlayback = true
        let controller = configuration.userContentController
        controller.add(WeakMessageHandler(target: self), name: Self.messageName)
        controller.addScriptMessageHandler(WeakMetricsHandler(target: self), contentWorld: .page, name: Self.metricsMessage)
        webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = self
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 0.37, green: 0.50, blue: 0.62, alpha: 1)
        webView.scrollView.isScrollEnabled = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        view = webView
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        if webView.url == nil && !webView.isLoading && presentedViewController == nil { loadGame() }
    }

    private func loadGame() {
        guard let gameURL else {
            showLoadError()
            return
        }
        metricsTask?.cancel()
        if !metricsOptedIn {
            defaults.removeObject(forKey: Self.metricsPreference)
            defaults.removeObject(forKey: Self.metricsQueue)
            defaults.removeObject(forKey: Self.metricsConfiguration)
        }
        let metricKeys = metricsOptedIn ? [Self.metricsPreference, Self.metricsQueue] : []
        let saved = Dictionary(uniqueKeysWithValues: (Self.saveKeys + metricKeys).compactMap { key in
            defaults.string(forKey: key).map { (key, $0) }
        })
        let data = try? JSONEncoder().encode(saved)
        let initialValues = data.flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        let source = """
        (() => {
          const saved = new Map(Object.entries(\(initialValues)));
          const send = (body) => window.webkit.messageHandlers.twisty.postMessage(body);
          let paused = false;
          window.twistyHost = {
            storage: {
              getItem: (key) => saved.get(key) ?? null,
              setItem: (key, value) => {
                saved.set(key, value);
                send({ action: 'save', key, value });
              },
              removeItem: (key) => {
                saved.delete(key);
                send({ action: 'save', key, value: '' });
              }
            },
            get metricsAvailable() { return \(metricsEndpoint != nil); },
            metricsSend: (payload, signal) => {
              const abort = () => send({action:'metricsCancel'});
              signal.addEventListener('abort', abort, {once:true});
              return window.webkit.messageHandlers.twistyMetrics.postMessage(payload)
                .finally(() => signal.removeEventListener('abort', abort));
            },
            get paused() { return paused; },
            setPaused: (value) => {
              paused = value;
              document.dispatchEvent(new Event('twisty-pause'));
            },
            open: (action) => send({ action })
          };
        })();
        """
        let controller = webView.configuration.userContentController
        controller.removeAllUserScripts()
        controller.addUserScript(WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        webView.loadFileURL(gameURL, allowingReadAccessTo: gameURL)
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard action.targetFrame?.isMainFrame == true,
              let gameURL, action.request.url?.standardizedFileURL == gameURL.standardizedFileURL
        else { return .cancel }
        return .allow
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        guard (error as NSError).code != NSURLErrorCancelled else { return }
        showLoadError()
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        guard (error as NSError).code != NSURLErrorCancelled else { return }
        showLoadError()
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        showLoadError()
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == Self.messageName, message.frameInfo.isMainFrame,
              let gameURL, message.frameInfo.request.url?.standardizedFileURL == gameURL.standardizedFileURL,
              let body = message.body as? [String: String]
        else { return }
        switch body["action"] {
        case "save":
            guard let key = body["key"], let value = body["value"] else { return }
            if key == Self.metricsQueue {
                if value.isEmpty { defaults.removeObject(forKey: key) }
                else if metricsOptedIn && value.utf8.count <= 131072 { defaults.set(value, forKey: key) }
            } else if Self.saveKeys.contains(key), value.utf8.count <= 4096 {
                defaults.set(value, forKey: key)
            }
        case "metricsCancel":
            metricsTask?.cancel()
        case "pause":
            showPauseMenu()
        case "restart":
            loadGame()
        case "privacy":
            showPrivacy()
        default:
            break
        }
    }

    private func setPaused(_ paused: Bool) {
        webView.evaluateJavaScript("window.twistyHost.setPaused(\(paused))")
    }

    private func showPauseMenu() {
        guard presentedViewController == nil else { return }
        setPaused(true)
        let menu = UIAlertController(title: "Game paused", message: nil, preferredStyle: .alert)
        menu.addAction(UIAlertAction(title: "Resume", style: .cancel) { [weak self] _ in
            self?.setPaused(false)
        })
        menu.addAction(UIAlertAction(title: "Start over", style: .default) { [weak self] _ in
            self?.webView.evaluateJavaScript("document.dispatchEvent(new Event('twisty-retry'))")
        })
        menu.addAction(UIAlertAction(title: "End this run", style: .destructive) { [weak self] _ in
            self?.loadGame()
        })
        present(menu, animated: true)
    }

    private func showPrivacy() {
        guard presentedViewController == nil else { return }
        let available = metricsEndpoint != nil
        let notice = UIAlertController(
            title: "Privacy",
            message: available
                ? "Private adult test build: optional play metrics share active playtime, reached levels, combo milestones, challenges, Rush rounds, replays, build version and temporary run IDs with Twisty’s developer. No name, account, advertising ID or location is requested. Raw events are removed after 14 days and aggregate counts after 90 days. Sharing is \(metricsOptedIn ? "on" : "off"). Participation is optional. You can stop sharing here at any time. The game works offline."
                : "Twisty’s Tornado works offline. Analytics sharing is unavailable in this build. Your saved settings and collection book stay on this device.",
            preferredStyle: .alert
        )
        if available {
            if metricsOptedIn {
                notice.addAction(UIAlertAction(title: "Stop sharing", style: .destructive) { [weak self] _ in
                    self?.setMetricsSharing(false)
                })
            } else {
                notice.addAction(UIAlertAction(title: "Adult tester: I agree to share", style: .default) { [weak self] _ in
                    self?.setMetricsSharing(true)
                })
            }
        }
        notice.addAction(UIAlertAction(title: "Done", style: .cancel))
        present(notice, animated: true)
    }

    private func setMetricsSharing(_ enabled: Bool) {
        guard let identity = metricsConfigurationID else { return }
        if enabled {
            defaults.set(identity, forKey: Self.metricsConfiguration)
            defaults.set(Self.noticeVersion, forKey: Self.metricsPreference)
        } else {
            defaults.removeObject(forKey: Self.metricsPreference)
            defaults.removeObject(forKey: Self.metricsQueue)
            defaults.removeObject(forKey: Self.metricsConfiguration)
            metricsTask?.cancel()
        }
        webView.evaluateJavaScript("window.TwistyMetrics.setPreference(\(enabled))")
    }

    fileprivate func sendMetrics(_ message: WKScriptMessage, reply: @escaping (Any?, String?) -> Void) {
        guard message.name == Self.metricsMessage, message.frameInfo.isMainFrame,
              let gameURL, message.frameInfo.request.url?.standardizedFileURL == gameURL.standardizedFileURL,
              metricsOptedIn, let endpoint = metricsEndpoint, let token = metricsPilotToken,
              let payload = message.body as? String, let data = payload.data(using: .utf8),
              data.count <= 32768
        else { reply(["status": 403], nil); return }
        var request = URLRequest(url: endpoint)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("ios", forHTTPHeaderField: "X-Twisty-Client")
        request.setValue(token, forHTTPHeaderField: "X-Twisty-Pilot")
        request.setValue("TwistyMetrics/1", forHTTPHeaderField: "User-Agent")
        request.httpBody = data
        metricsTask?.cancel()
        let task = metricsSession.dataTask(with: request) { responseData, response, error in
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            let json = responseData.flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [String: Any]
            let acked = json?["acked"] as? [String] ?? []
            DispatchQueue.main.async {
                reply(["status": error == nil ? status : 0, "acked": acked], nil)
            }
        }
        metricsTask = task
        task.resume()
    }

    private func showLoadError() {
        guard presentedViewController == nil else { return }
        let error = UIAlertController(
            title: "The game couldn’t load",
            message: "Try restarting the game. Your saved settings and best times will stay on this device.",
            preferredStyle: .alert
        )
        error.addAction(UIAlertAction(title: "Restart", style: .default) { [weak self] _ in
            self?.loadGame()
        })
        present(error, animated: true)
    }
}

// WebKit retains its message handler for as long as the view exists.
private final class WeakMessageHandler: NSObject, WKScriptMessageHandler {
    private weak var target: GameViewController?

    init(target: GameViewController) {
        self.target = target
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(controller, didReceive: message)
    }
}

// The bundled game can send only to its configured first-party endpoint. Redirects
// are refused so a collector cannot forward play data to a different host.
private final class NoMetricsRedirects: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest,
                    completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}

private final class WeakMetricsHandler: NSObject, WKScriptMessageHandlerWithReply {
    private weak var target: GameViewController?

    init(target: GameViewController) { self.target = target }

    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard let target else { replyHandler(["status": 503], nil); return }
        target.sendMetrics(message, reply: replyHandler)
    }
}
