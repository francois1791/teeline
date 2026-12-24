import UIKit
import WatchConnectivity

/// Reçoit les fichiers de l'Enregistreur (la montre) et les range dans Fichiers › Sur mon iPhone › Tee Line › Montre › seance-…
/// Démarré avec l'app, et non avec son écran : iOS peut réveiller l'app sans l'ouvrir pour lui donner un fichier.
final class PontMontre: NSObject, WCSessionDelegate {
    static let shared = PontMontre()

    func demarrer() {
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }

    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        noter("ouverture" + (error.map { " : \($0.localizedDescription)" } ?? ""))
    }
    func sessionWatchStateDidChange(_ session: WCSession) { noter("app de la montre") }
    func sessionReachabilityDidChange(_ session: WCSession) { noter("montre joignable ou non") }
    func sessionDidBecomeInactive(_ session: WCSession) {}
    func sessionDidDeactivate(_ session: WCSession) { session.activate() }

    func session(_ session: WCSession, didReceive file: WCSessionFile) {
        // Le fichier reçu est effacé dès la fin de cette fonction : on le déplace tout de suite.
        let seance = (file.metadata?["seance"] as? String) ?? "seance-inconnue"
        let nom = (file.metadata?["fichier"] as? String) ?? file.fileURL.lastPathComponent
        let fm = FileManager.default
        let dossier = fm.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Montre").appendingPathComponent(seance)
        try? fm.createDirectory(at: dossier, withIntermediateDirectories: true)
        let cible = dossier.appendingPathComponent(nom)
        try? fm.removeItem(at: cible)
        var texte: String
        do {
            try fm.moveItem(at: file.fileURL, to: cible)
            let taille = ((try? fm.attributesOfItem(atPath: cible.path))?[.size] as? Int) ?? 0
            texte = "\(seance)\n\(nom) · \(taille / 1024) Ko"
        } catch {
            texte = "Fichier reçu mais pas rangé : \(error.localizedDescription)"
        }
        noter(texte.replacingOccurrences(of: "\n", with: " "))
        DispatchQueue.main.async { self.dire(texte) }
    }

    /// Ce que l'iPhone sait de la montre, dans Montre/pont.txt : de quoi comprendre un envoi qui n'arrive pas.
    private func noter(_ quoi: String) {
        let s = WCSession.default, fm = FileManager.default
        let ligne = "\(ISO8601DateFormatter().string(from: Date())),\(quoi),active=\(s.activationState.rawValue),jumelee=\(s.isPaired),appMontre=\(s.isWatchAppInstalled),joignable=\(s.isReachable)\n"
        let dossier = fm.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("Montre")
        try? fm.createDirectory(at: dossier, withIntermediateDirectories: true)
        let u = dossier.appendingPathComponent("pont.txt")
        if !fm.fileExists(atPath: u.path) { fm.createFile(atPath: u.path, contents: nil) }
        guard let f = try? FileHandle(forWritingTo: u) else { return }
        _ = try? f.seekToEnd()
        try? f.write(contentsOf: Data(ligne.utf8))
        try? f.close()
    }

    /// Une fenêtre, si l'app est à l'écran. Sinon le fichier est rangé quand même, sans rien dire.
    private func dire(_ texte: String) {
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        guard let ecran = scenes.first(where: { $0.activationState == .foregroundActive })?.windows.first?.rootViewController,
              ecran.presentedViewController == nil else { return }
        let a = UIAlertController(title: "Reçu de la montre", message: texte, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "OK", style: .default))
        ecran.present(a, animated: true)
    }
}
