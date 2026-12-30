// Tenfold for iPad and iPhone: shows the pages in app/ full screen and keeps progress in a file on the device.
import UIKit
import WebKit

@main
class AppDelegate: UIResponder, UIApplicationDelegate {}

/// Reads and writes progress. The previous copy is kept in case the current one is ever damaged.
enum Store {
    static let folder: URL = {
        let u = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Tenfold")
        try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true)
        return u
    }()
    static let file = folder.appendingPathComponent("progress.json"), backup = folder.appendingPathComponent("progress.bak.json")

    static func load() -> String {
        for f in [file, backup] {
            if let d = try? Data(contentsOf: f), (try? JSONSerialization.jsonObject(with: d)) != nil, let s = String(data: d, encoding: .utf8) { return s }
        }
        return "null"
    }
    static func save(_ text: String) throws {
        let d = Data(text.utf8)
        _ = try JSONSerialization.jsonObject(with: d)
        if let old = try? Data(contentsOf: file) { try? old.write(to: backup, options: .atomic) }
        try d.write(to: file, options: .atomic)
    }
}

/// Hands the bundled pages to the web view at tenfold://app/
final class Pages: NSObject, WKURLSchemeHandler {
    let root = Bundle.main.resourceURL!.appendingPathComponent("app").standardizedFileURL
    let types = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8", "woff2": "font/woff2"]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let url = task.request.url!, name = url.path == "/" || url.path.isEmpty ? "index.html" : String(url.path.dropFirst())
        let file = root.appendingPathComponent(name).standardizedFileURL
        var data: Data?
        if name == "boot.js" {
            data = Data("window.appBoot=\(Store.load());".utf8)
        } else if file.path.hasPrefix(root.path + "/") {
            data = try? Data(contentsOf: file)
        }
        if name == "index.html", let d = data, var s = String(data: d, encoding: .utf8) {
            s = s.replacingOccurrences(of: "<meta charset=\"utf-8\">", with: "<meta charset=\"utf-8\"><script src=\"boot.js\"></script>")
            data = Data(s.utf8)
        }
        let type = types[(name as NSString).pathExtension] ?? "application/octet-stream"
        task.didReceive(HTTPURLResponse(url: url, statusCode: data == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": type, "Cache-Control": "no-store"])!)
        task.didReceive(data ?? Data())
        task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class Screen: UIViewController, WKScriptMessageHandlerWithReply, WKNavigationDelegate {
    var web: WKWebView!
    var dark = false
    override var preferredStatusBarStyle: UIStatusBarStyle { dark ? .lightContent : .darkContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "Launch")
        let c = WKWebViewConfiguration(), js = """
        window.appSave=s=>webkit.messageHandlers.app.postMessage({save:s});
        window.appCopy=s=>webkit.messageHandlers.app.postMessage({copy:s});
        window.appTheme=(c,d)=>webkit.messageHandlers.app.postMessage({color:c,dark:!!d});
        """
        c.setURLSchemeHandler(Pages(), forURLScheme: "tenfold")
        c.userContentController.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "app")
        web = WKWebView(frame: view.bounds, configuration: c)
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(web)
        let g = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: g.topAnchor), web.bottomAnchor.constraint(equalTo: g.bottomAnchor),
            web.leadingAnchor.constraint(equalTo: g.leadingAnchor), web.trailingAnchor.constraint(equalTo: g.trailingAnchor)
        ])
        open()
    }
    func open() { web.load(URLRequest(url: URL(string: "tenfold://app/")!)) }

    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        let b = m.body as? [String: Any] ?? [:]
        if let s = b["save"] as? String {
            do { try Store.save(s) } catch { return replyHandler(nil, error.localizedDescription) }
        } else if let s = b["copy"] as? String {
            UIPasteboard.general.string = s
        } else if let hex = b["color"] as? String, let v = Int(hex.dropFirst(), radix: 16), hex.count == 7 {
            view.backgroundColor = UIColor(red: CGFloat(v >> 16 & 255) / 255, green: CGFloat(v >> 8 & 255) / 255, blue: CGFloat(v & 255) / 255, alpha: 1)
            dark = b["dark"] as? Bool ?? false
            setNeedsStatusBarAppearanceUpdate()
        }
        replyHandler(true, nil)
    }
    // iPadOS can close the page to free memory while the app is in the background
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { open() }
    func webView(_ webView: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(a.request.url?.scheme == "tenfold" ? .allow : .cancel)
    }
}

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let s = scene as? UIWindowScene else { return }
        window = UIWindow(windowScene: s)
        window?.rootViewController = Screen()
        window?.makeKeyAndVisible()
    }
}
