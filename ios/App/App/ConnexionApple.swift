import AuthenticationServices
import CryptoKit
import WebKit

/// « Continuer avec Apple » : la feuille d'Apple passe par-dessus la page et reconnaît le joueur (Face ID).
/// La page reçoit le jeton signé par Apple, que le serveur vérifie, et le grain, un nombre tiré au hasard : un jeton volé ne peut pas resservir.
/// Rien si le joueur referme la feuille ; une erreur « apple 1000 » si Apple ne répond pas (le numéro est celui d'ASAuthorizationError).
final class ConnexionApple: NSObject, WKScriptMessageHandlerWithReply, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    private var suite: CheckedContinuation<(Any?, String?), Never>?
    private var grain = ""
    private weak var fenetre: UIWindow!

    func userContentController(_ page: WKUserContentController, didReceive message: WKScriptMessage) async -> (Any?, String?) {
        guard message.frameInfo.isMainFrame, suite == nil, let f = message.webView?.window else { return (nil, nil) } // ou la feuille est déjà ouverte
        fenetre = f
        return await withCheckedContinuation {
            suite = $0
            demander()
        }
    }

    private func demander() {
        grain = (0..<32).map { _ in String(format: "%02x", UInt8.random(in: .min ... .max)) }.joined()
        let demande = ASAuthorizationAppleIDProvider().createRequest()
        demande.requestedScopes = [.email] // ni le nom, ni rien d'autre
        demande.nonce = SHA256.hash(data: Data(grain.utf8)).map { String(format: "%02x", $0) }.joined()
        let feuille = ASAuthorizationController(authorizationRequests: [demande])
        feuille.delegate = self
        feuille.presentationContextProvider = self
        feuille.performRequests()
    }

    private func finir(_ reponse: Any?, _ erreur: String? = nil) {
        suite?.resume(returning: (reponse, erreur))
        suite = nil
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        fenetre
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization autorisation: ASAuthorization) {
        guard let jeton = (autorisation.credential as? ASAuthorizationAppleIDCredential)?.identityToken else { return finir(nil, "apple sans jeton") }
        finir(["jeton": String(decoding: jeton, as: UTF8.self), "grain": grain])
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError erreur: Error) {
        finir(nil, (erreur as? ASAuthorizationError)?.code == .canceled ? nil : "apple \((erreur as NSError).code)")
    }
}
