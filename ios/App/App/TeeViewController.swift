import Capacitor
import UIKit
import WebKit

/// L'écran de l'app : la page de Tee Line, et ce que l'iPhone fait pour elle. L'autre bout du fil, dans la page, est telephone.js.
final class TeeViewController: CAPBridgeViewController {
    private lazy var memoire = Memoire()
    private let trou = VibrationDuTrou()
    private var lancement: UIViewController?

    // La page n'est pas encore demandée : ce script passera avant sa première ligne.
    override func capacitorDidLoad() {
        guard let page = webView?.configuration.userContentController,
              let url = Bundle.main.url(forResource: "telephone", withExtension: "js"),
              let js = try? String(contentsOf: url, encoding: .utf8),
              let copie = memoire.json else { return }
        page.add(Fil(self), name: "tee")
        page.addScriptMessageHandler(ConnexionApple(), contentWorld: .page, name: "teeApple")
        page.addScriptMessageHandler(Partage(), contentWorld: .page, name: "teePartage")
        page.addUserScript(WKUserScript(source: "{const COPIE=\(copie);\n\(js)}", injectionTime: .atDocumentStart, forMainFrameOnly: true))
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

    // Sur iPad, l'app est une fenêtre de la largeur d'un iPhone, et iOS pose ses ronds dedans : fermer, réduire, agrandir en haut à gauche,
    // plein écran et paysage en bas à droite. Ils recouvraient « Retour » et le bout des boutons du bas. Les marges grandissent d'autant :
    // la page les lit dans env(safe-area-inset-*), comme la place de l'heure sur un iPhone.
    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        degagerLesRonds()
    }

    override func viewSafeAreaInsetsDidChange() {
        super.viewSafeAreaInsetsDidChange()
        degagerLesRonds()
    }

    private func degagerLesRonds() {
        guard #available(iOS 26, *), UIDevice.current.model.hasPrefix("iPad"), let fenetre = view.window else { return }
        let marges = fenetre.safeAreaInsets // celles de la fenêtre : nos ajouts ne les changent pas
        let haut = fenetre.edgeInsets(for: .safeArea(cornerAdaptation: .vertical)).top
        let ajout = UIEdgeInsets(top: max(0, haut - marges.top), left: 0, bottom: max(0, 68 - marges.bottom), right: 0)
        if additionalSafeAreaInsets != ajout { additionalSafeAreaInsets = ajout }
    }

    private func lever() {
        lancement?.willMove(toParent: nil)
        lancement?.view.removeFromSuperview()
        lancement?.removeFromParent()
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
