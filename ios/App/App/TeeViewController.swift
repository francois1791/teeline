import Capacitor
import UIKit
import WebKit

/// L'écran de l'app : la page de Tee Line, et ce que l'iPhone fait pour elle. L'autre bout du fil, dans la page, est telephone.js.
final class TeeViewController: CAPBridgeViewController {
    private lazy var memoire = Memoire()
    private let trou = VibrationDuTrou()
    private var lancement: UIView?

    // La page n'est pas encore demandée : ce script passera avant sa première ligne.
    override func capacitorDidLoad() {
        guard let page = webView?.configuration.userContentController,
              let url = Bundle.main.url(forResource: "telephone", withExtension: "js"),
              let js = try? String(contentsOf: url, encoding: .utf8),
              let copie = memoire.json else { return }
        page.add(Fil(self), name: "tee")
        page.addUserScript(WKUserScript(source: "{const COPIE=\(copie);\n\(js)}", injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }

    // L'écran de lancement (le papier et le trait) reste posé sur la page jusqu'à ce qu'elle ait dessiné les siens, au même endroit.
    override func viewDidLoad() {
        super.viewDidLoad()
        // iOS 26 et plus floute ce qui passe sous l'heure : le trait y passe, il doit rester net
        if #available(iOS 26, *) { webView?.scrollView.topEdgeEffect.isHidden = true }
        guard let v = UIStoryboard(name: "LaunchScreen", bundle: nil).instantiateInitialViewController()?.view else { return }
        v.frame = view.bounds
        v.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        v.isUserInteractionEnabled = false
        view.addSubview(v)
        lancement = v
        // page trop longue à venir : on lève l'écran, celui de chargement est dessous
        DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in self?.lever() }
    }

    private func lever() {
        lancement?.removeFromSuperview()
        lancement = nil
    }

    fileprivate func recevoir(_ m: [String: Any]) {
        if m["pret"] != nil {
            lever()
        } else if m["trou"] != nil {
            trou.jouer()
        } else if !memoire.recevoir(m), m["tout"] != nil, let copie = memoire.json {
            webView?.evaluateJavaScript("teeRendre(\(copie))")
        }
    }
}

/// Les messages de telephone.js. WebKit garde pour toujours celui qui l'écoute : ce relais, plutôt que l'écran entier.
private final class Fil: NSObject, WKScriptMessageHandler {
    private weak var ecran: TeeViewController?

    init(_ ecran: TeeViewController) {
        self.ecran = ecran
    }

    func userContentController(_ page: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let m = message.body as? [String: Any] else { return }
        ecran?.recevoir(m)
    }
}
