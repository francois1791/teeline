import CoreLocation
import WebKit

/// « Position exacte » coupée dans les réglages : iOS propose de la rendre jusqu'à ce qu'on quitte l'app, avec notre phrase
/// (Info.plist et InfoPlist.strings, « Distances »). Rien si elle est déjà permise. Accordée, le suivi en cours devient précis de lui-même.
final class PositionExacte: NSObject, WKScriptMessageHandlerWithReply {
    private let gps = CLLocationManager()

    func userContentController(_ page: WKUserContentController, didReceive message: WKScriptMessage) async -> (Any?, String?) {
        if gps.accuracyAuthorization == .reducedAccuracy {
            try? await gps.requestTemporaryFullAccuracyAuthorization(withPurposeKey: "Distances")
        }
        return (gps.accuracyAuthorization == .fullAccuracy, nil)
    }
}
