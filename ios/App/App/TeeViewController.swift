import Capacitor
import UIKit
import WebKit

/// L'écran de l'app : la page de Tee Line, et ce que l'iPhone fait pour elle. L'autre bout du fil, dans la page, est telephone.js.
final class TeeViewController: CAPBridgeViewController {
    private lazy var memoire = Memoire()
    private let trou = VibrationDuTrou()
    private var lancement: UIViewController?
    var choix: UIApplicationShortcutItem? // l'app s'ouvre par un appui long sur son icône (SceneDelegate)

    // La page n'est pas encore demandée : ce script passera avant sa première ligne.
    override func capacitorDidLoad() {
        guard let page = webView?.configuration.userContentController,
              let url = Bundle.main.url(forResource: "telephone", withExtension: "js"),
              let js = try? String(contentsOf: url, encoding: .utf8),
              let copie = memoire.json else { return }
        page.add(Fil(self), name: "tee")
        page.addScriptMessageHandler(ConnexionApple(), contentWorld: .page, name: "teeApple")
        page.addScriptMessageHandler(Reseau(), contentWorld: .page, name: "teeReseau")
        page.addScriptMessageHandler(PositionExacte(), contentWorld: .page, name: "teeExacte")
        page.addUserScript(WKUserScript(source: "{const COPIE=\(copie),CHOIX=\(choix?.type ?? "null");\n\(js)}", injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }

    // L'écran de lancement (le papier et le trait) reste posé sur la page jusqu'à ce qu'elle ait dessiné les siens, au même endroit.
    override func viewDidLoad() {
        super.viewDidLoad()
        // iOS 26 et plus floute ce qui passe sous l'heure : le trait y passe, il doit rester net
        if #available(iOS 26, *) { webView?.scrollView.topEdgeEffect.isHidden = true }
        guard let e = UIStoryboard(name: "LaunchScreen", bundle: nil).instantiateInitialViewController() else { return }
        addChild(e) // enfant de cet écran, il en connaît la barre d'état : sans cela, le trait commencerait plus haut que celui de la page
        e.view.frame = view.bounds
        e.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        e.view.isUserInteractionEnabled = false
        view.addSubview(e.view)
        e.didMove(toParent: self)
        lancement = e
        // page trop longue à venir : on lève l'écran, celui de chargement est dessous
        DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in self?.lever() }
    }

    private func lever() {
        lancement?.willMove(toParent: nil)
        lancement?.view.removeFromSuperview()
        lancement?.removeFromParent()
        lancement = nil
    }

    /// L'appui long sur l'icône, app déjà ouverte. `type` est l'écran, écrit par la page (telephone.js) : il lui revient tel quel.
    func aller(_ choix: UIApplicationShortcutItem) {
        webView?.evaluateJavaScript("teeChoix(\(choix.type))")
    }

    fileprivate func recevoir(_ m: [String: Any]) {
        if m["pret"] != nil {
            lever()
        } else if m["trou"] != nil {
            trou.jouer()
        } else if let liste = m["raccourcis"] as? [[String: String]] {
            UIApplication.shared.shortcutItems = liste.map {
                UIApplicationShortcutItem(type: $0["ecran"] ?? "null", localizedTitle: $0["titre"] ?? "", localizedSubtitle: $0["sous"],
                                          icon: $0["image"].map(UIApplicationShortcutIcon.init(systemImageName:)))
            }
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
