import XCTest

/// PROVISOIRE : un doigt de simulateur fait tourner la ligne des numéros du Repérage, hors partie puis en partie.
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
    func ouvrir() { app.launch(); sleep(14); dire("OUVERTE") }
    func photo(_ n: String) { try? XCUIScreen.main.screenshot().image.jpegData(compressionQuality: 0.5)!.write(to: URL(fileURLWithPath: "/tmp/roue-\(n).jpg")) }

    /// Le doigt se pose au milieu de la ligne des numéros (sur le numéro `n`, au centre) et la pousse : lentement, puis d'un coup sec, puis lentement dans l'autre sens.
    func roue(_ nom: String, _ n: Int) {
        let w = app.webViews.firstMatch
        let l = w.buttons.matching(NSPredicate(format: "label ==[c] %@", "Trou \(n)")).allElementsBoundByIndex.filter { $0.isHittable }
        guard let b = l.first else { dire("ROUE ABSENTE \(nom) ; on voit : \(w.buttons.allElementsBoundByIndex.filter { $0.isHittable }.map(\.label).prefix(20).joined(separator: " | "))"); return }
        let f = b.frame, o = app.coordinate(withNormalizedOffset: .zero), c = o.withOffset(CGVector(dx: f.midX, dy: f.midY))
        dire("ROUE \(nom) : numéro \(n) en \(Int(f.midX)),\(Int(f.midY)), \(l.count) bouton(s)")
        dire("TOUCHE roue lente \(nom)")
        c.press(forDuration: 0.05, thenDragTo: c.withOffset(CGVector(dx: -150, dy: 0)), withVelocity: XCUIGestureVelocity(rawValue: 140), thenHoldForDuration: 0.3); Thread.sleep(forTimeInterval: 3)
        dire("TOUCHE roue vive \(nom)")
        c.press(forDuration: 0.05, thenDragTo: c.withOffset(CGVector(dx: -110, dy: 0)), withVelocity: .fast, thenHoldForDuration: 0); Thread.sleep(forTimeInterval: 3.5)
        dire("TOUCHE roue retour \(nom)")
        c.press(forDuration: 0.05, thenDragTo: c.withOffset(CGVector(dx: 160, dy: 0)), withVelocity: XCUIGestureVelocity(rawValue: 180), thenHoldForDuration: 0.3); Thread.sleep(forTimeInterval: 3)
        dire("FIN roue \(nom)")
    }

    /// Le doigt glisse sur la carte, vers la gauche puis vers la droite : trou suivant, puis retour.
    func carte(_ nom: String) {
        let o = app.coordinate(withNormalizedOffset: .zero), a = o.withOffset(CGVector(dx: 310, dy: 330)), b = o.withOffset(CGVector(dx: 90, dy: 330))
        dire("ROUE carte \(nom)")
        dire("TOUCHE carte vers la gauche \(nom)")
        a.press(forDuration: 0.05, thenDragTo: b, withVelocity: .fast, thenHoldForDuration: 0); Thread.sleep(forTimeInterval: 3)
        dire("TOUCHE carte vers la droite \(nom)")
        b.press(forDuration: 0.05, thenDragTo: a, withVelocity: .fast, thenHoldForDuration: 0); Thread.sleep(forTimeInterval: 3)
        dire("FIN roue carte \(nom)")
    }

    func test5Roue() {
        ouvrir(); t("Parcours", 4); t("Le Phare", 20)
        dire("PHASE hors partie")
        t("Repérage", 8); t("Trou 4", 7); photo("hors-1"); roue("hors partie", 4); photo("hors-2"); carte("hors partie")
        t("Fermer", 5)
        dire("PHASE en partie")
        t("Départ", 7); photo("partie"); t("Menu de la partie", 1.6); t("Repérage", 8); t("Trou 4", 7); photo("jeu-1"); roue("en partie", 4); photo("jeu-2"); carte("en partie")
        Thread.sleep(forTimeInterval: 7)
    }
}
