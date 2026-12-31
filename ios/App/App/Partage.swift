import UIKit
import WebKit

/// La carte de partie (cartepartie.js) : la page envoie son image, un PNG en base64, et l'iPhone ouvre sa feuille de partage.
/// « Enregistrer l'image » demande l'accès aux photos, en ajout seulement : sa phrase est NSPhotoLibraryAddUsageDescription, dans Info.plist.
final class Partage: NSObject, WKScriptMessageHandlerWithReply {
    @MainActor
    func userContentController(_ page: WKUserContentController, didReceive message: WKScriptMessage) async -> (Any?, String?) {
        guard message.frameInfo.isMainFrame, let vue = message.webView, let racine = vue.window?.rootViewController, racine.presentedViewController == nil,
              let texte = message.body as? String, let image = Data(base64Encoded: texte) else { return (nil, "partage") }
        let fichier = FileManager.default.temporaryDirectory.appendingPathComponent("Tee Line.png")
        do { try image.write(to: fichier) } catch { return (nil, "partage : \(error.localizedDescription)") }
        let feuille = UIActivityViewController(activityItems: [fichier], applicationActivities: nil)
        feuille.popoverPresentationController?.sourceView = vue // sur iPad, la feuille part du bas de l'écran
        feuille.popoverPresentationController?.sourceRect = CGRect(x: vue.bounds.midX, y: vue.bounds.maxY - 60, width: 1, height: 1)
        racine.present(feuille, animated: true)
        return (true, nil)
    }
}
