import XCTest

/// Un doigt sur l'iPhone du simulateur : il touche les boutons de Tee Line l'un après l'autre. L'écran est filmé pendant ce temps.
final class EssaiUI: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "fr.fls.teeline")
    override func setUp() { continueAfterFailure = true }
    func dire(_ m: String) { print("ESSAI \(Int(Date().timeIntervalSince1970 * 1000)) \(m)") }
    /// Touche le premier bouton visible dont le nom commence par `mot`.
    func t(_ mot: String, _ s: Double = 1.8, _ rang: Int = 0) {
        let w = app.webViews.firstMatch, p = NSPredicate(format: "label BEGINSWITH[c] %@", mot)
        for q in [w.buttons, w.links, w.switches, w.staticTexts, w.descendants(matching: .any)] {
            let l = q.matching(p).allElementsBoundByIndex.filter { $0.isHittable && $0.frame.height > 4 }
            if l.count > rang { dire("TOUCHE \(mot)"); l[rang].coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap(); Thread.sleep(forTimeInterval: s); return }
        }
        dire("ABSENT \(mot) ; on voit : \(w.buttons.allElementsBoundByIndex.filter { $0.isHittable }.map(\.label).prefix(14).joined(separator: " | "))")
    }
    func point(_ x: Double, _ y: Double, _ nom: String, _ s: Double = 1.2) { dire("TOUCHE \(nom)"); app.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y)).tap(); Thread.sleep(forTimeInterval: s) }
    func ouvrir() { app.launch(); sleep(14); dire("OUVERTE") }

    func test1Menus() {
        ouvrir()
        t("Réglages"); t("Affichage"); t("Langue", 1.2); point(0.2, 0.8, "à côté du menu"); t("Page Découvrir", 1); t("Page Découvrir", 1); t("Retour · "); t("Profil"); t("Mon sac"); t("Retour · "); t("Retour · ")
        t("Signaler un problème"); t("Signaler un bug"); t("Retour · "); t("Signaler un problème"); t("Fermer", 2.2)
        t("Découvrir", 2.6); t("Jouer"); t("Préparer", 2.2); t("Préparer"); t("Jouer"); t("Compte"); t("Retour · Accueil", 2.2)
        t("Les parcours", 2.8); t("France"); t("France"); t("Retour · Accueil", 2.2)
    }
    func test2Stats() {
        ouvrir(); t("Statistiques", 14)
        t("Voir un exemple", 2.5); t("Parties"); t("Parties"); t("Jeu"); t("Fairways"); t("Fairways"); t("Jeu"); t("Départs"); t("Départs"); t("Approches"); t("Approches"); t("Clubs"); t("Driver"); t("Clubs"); t("Trous"); t("Tous les trous"); t("Trous")
        t("Tous les parcours", 1.2); point(0.5, 0.9, "à côté du menu"); t("Retour · Accueil", 2.2)
    }
    func test3Golf() {
        ouvrir(); t("Les parcours", 2.8); t("Le Phare", 14)
        t("Style de la carte"); t("Fermer"); t("Sources de la carte"); point(0.5, 0.08, "à côté de la feuille"); t("Repérage", 3); t("Trou 4", 3); t("Tout le parcours", 2.5); t("Trou 4", 3); t("Mesure", 2); t("Fermer", 2); t("Fermer", 3)
        t("9 trous", 1); t("18 trous", 1); t("Départ", 5)
        for (m, f) in [("Pénalité", "Fermer"), ("Carte de score", "Fermer"), ("Mesurer", "Fermer"), ("Repérage", "Fermer"), ("Style de la carte", "Fermer")] { t("Menu de la partie", 1.4); t(m, 2.4); t(f, 2.4) }
        t("Menu de la partie", 1.4); t("Quitter la partie"); t("Abandonner", 2.6); t("Menu principal", 5); t("Reprendre", 8)
        t("Menu de la partie", 1.4); t("Quitter la partie"); t("Menu principal", 5); t("Abandonner", 2); t("Abandonner", 3)
    }
    /// Le bout d'étiquette « Par 4 » qui restait au retour sur tout le parcours : une photo à chaque pas.
    func test4Etiquette() {
        ouvrir(); t("Les parcours", 4); t("Le Phare", 20); t("Repérage", 8); photo("a"); t("Trou 4", 10); photo("b"); t("Tout le parcours", 10); photo("c")
    }
    func photo(_ n: String) { try? XCUIScreen.main.screenshot().image.jpegData(compressionQuality: 0.5)!.write(to: URL(fileURLWithPath: "/tmp/etiquette-\(n).jpg")) }
}
