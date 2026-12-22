import Network
import WebKit

/// Le réseau du moment, que la page ne sait pas lire. Elle télécharge des golfs d'avance (fichiers.js), sans vider le forfait du joueur.
/// Rend « libre » (Wi-Fi), « compte » (forfait mobile, partage de connexion), « economie » (mode données réduites), ou « » sans réseau.
final class Reseau: NSObject, WKScriptMessageHandlerWithReply {
    func userContentController(_ page: WKUserContentController, didReceive message: WKScriptMessage) async -> (Any?, String?) {
        let guet = NWPathMonitor()
        let chemin = await withCheckedContinuation { suite in
            guet.pathUpdateHandler = {
                guet.pathUpdateHandler = nil // la première réponse suffit
                suite.resume(returning: $0)
            }
            guet.start(queue: .main)
        }
        guet.cancel()
        guard chemin.status == .satisfied else { return ("", nil) }
        return (chemin.isConstrained ? "economie" : chemin.isExpensive ? "compte" : "libre", nil)
    }
}
