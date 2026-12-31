import XCTest
import CoreLocation

/// Audit App Store : un doigt touche Tee Line dans le simulateur, photographie chaque étape et lance le contrôle d'accessibilité d'Apple.
/// Chaque essai part d'une app fraîchement installée (voir essai.sh). Rien n'est envoyé au vrai serveur des comptes.
final class EssaiUI: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "fr.fls.teeline")
    let ressort = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    var n = 0
    var court = ""
    override func setUp() {
        continueAfterFailure = true
        court = name.components(separatedBy: "_").last?.replacingOccurrences(of: "]", with: "") ?? "essai"
    }
    func dire(_ m: String) { print("ESSAI \(m)") }

    /// Une photo de l'écran, rangée dans le dossier SORTIE.
    func photo(_ nom: String) {
        n += 1
        let d = ProcessInfo.processInfo.environment["SORTIE"] ?? "/tmp/tee-audit"
        try? FileManager.default.createDirectory(atPath: d, withIntermediateDirectories: true)
        let f = "\(d)/\(court)-\(String(format: "%02d", n))-\(nom).jpg"
        do { try XCUIScreen.main.screenshot().image.jpegData(compressionQuality: 0.6)?.write(to: URL(fileURLWithPath: f)); dire("PHOTO \(court)-\(n)-\(nom)") } catch { dire("PHOTO ratée \(nom) \(error)") }
    }
    /// Ce que VoiceOver trouverait à l'écran : la sorte, le nom et la taille de chaque élément touchable.
    func liste(_ ecran: String) {
        let w = app.webViews.firstMatch
        for (sorte, q) in [("bouton", w.buttons), ("lien", w.links), ("interrupteur", w.switches), ("champ", w.textFields), ("titre", w.otherElements.matching(NSPredicate(format: "label != ''")))] {
            let l = q.allElementsBoundByIndex.prefix(40).filter { $0.isHittable }
            if !l.isEmpty { dire("VU \(ecran) · \(sorte) · " + l.prefix(26).map { "« \($0.label.prefix(50)) » \(Int($0.frame.width))x\(Int($0.frame.height))" }.joined(separator: " ; ")) }
        }
    }
    /// Le contrôle automatique d'Apple (contraste, taille des cibles, texte coupé, nom manquant…).
    func controle(_ ecran: String) {
        var total = 0
        do {
            try app.performAccessibilityAudit { p in
                total += 1
                let e = p.element
                self.dire("A11Y \(ecran) · \(p.auditType.rawValue) · \(p.compactDescription) · « \(e?.label.prefix(60) ?? "?") » \(e.map { "\(Int($0.frame.width))x\(Int($0.frame.height)) à \(Int($0.frame.minX)),\(Int($0.frame.minY))" } ?? "")")
                return true
            }
        } catch { dire("A11Y \(ecran) erreur \(error)") }
        dire("A11Y \(ecran) total \(total)")
    }
    /// Touche le premier élément visible dont le nom commence par `mot`.
    @discardableResult func t(_ mot: String, _ s: Double = 1.8, _ rang: Int = 0) -> Bool {
        let w = app.webViews.firstMatch, p = NSPredicate(format: "label BEGINSWITH[c] %@", mot)
        for q in [w.buttons, w.links, w.switches, w.staticTexts, w.descendants(matching: .any)] {
            let l = q.matching(p).allElementsBoundByIndex.filter { $0.isHittable && $0.frame.height > 4 }
            if l.count > rang { dire("TOUCHE \(mot)"); l[rang].coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap(); Thread.sleep(forTimeInterval: s); return true }
        }
        dire("ABSENT \(mot) ; on voit : \(w.buttons.allElementsBoundByIndex.filter { $0.isHittable }.map(\.label).prefix(16).joined(separator: " | "))")
        return false
    }
    func attendre(_ mot: String, _ s: Double = 25) -> Double {
        let d = Date(), e = app.webViews.firstMatch.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH[c] %@", mot)).firstMatch
        return e.waitForExistence(timeout: s) ? Date().timeIntervalSince(d) : -1
    }
    /// Glisse le rond noir d'un bout à l'autre du bouton de jeu : à droite = un coup, à gauche (près du drapeau) = la balle est dans le trou.
    func glisser(_ versLaDroite: Bool = true, _ s: Double = 2.2) {
        let b = app.webViews.firstMatch.buttons.matching(NSPredicate(format: "label BEGINSWITH[c] %@", "Marquer la balle")).firstMatch
        guard b.exists, b.frame.width > 80 else { dire("GLISSER : bouton introuvable"); return }
        let f = b.frame, o = app.coordinate(withNormalizedOffset: .zero), milieu = !versLaDroite
        let a = o.withOffset(CGVector(dx: milieu ? f.midX : f.minX + f.height / 2, dy: f.midY)), z = o.withOffset(CGVector(dx: versLaDroite ? f.maxX - 12 : f.minX + 12, dy: f.midY))
        dire("GLISSE \(versLaDroite ? "à droite" : "à gauche") sur \(Int(f.width))x\(Int(f.height))"); a.press(forDuration: 0.12, thenDragTo: z); Thread.sleep(forTimeInterval: s)
    }
    func gps(_ lat: Double, _ lon: Double, _ s: Double = 3) {
        XCUIDevice.shared.location = XCUILocation(location: CLLocation(coordinate: .init(latitude: lat, longitude: lon), altitude: 30, horizontalAccuracy: 4, verticalAccuracy: 5, timestamp: Date())); Thread.sleep(forTimeInterval: s)
    }
    /// La demande de position d'iOS : on lit ses mots, on la photographie, on répond.
    func permission(_ oui: Bool) {
        let a = ressort.alerts.firstMatch
        guard a.waitForExistence(timeout: 14) else { dire("PERMISSION absente"); photo("sans-demande"); return }
        dire("PERMISSION " + a.staticTexts.allElementsBoundByIndex.map(\.label).joined(separator: " / ") + " · boutons : " + a.buttons.allElementsBoundByIndex.map(\.label).joined(separator: " / "))
        photo("demande-position")
        for m in oui ? ["Autoriser lorsque", "Allow While", "Allow while"] : ["Ne pas autoriser", "Don’t Allow", "Don't Allow"] {
            let b = a.buttons.matching(NSPredicate(format: "label BEGINSWITH[c] %@", m)).firstMatch
            if b.exists { b.tap(); Thread.sleep(forTimeInterval: 3); return }
        }
        dire("PERMISSION : bouton introuvable")
    }
    func ouvrir(_ langue: String = "fr", _ region: String = "fr_FR") {
        app.launchArguments = ["-AppleLanguages", "(\(langue))", "-AppleLocale", region]
        let d = Date(); app.launch(); _ = app.webViews.firstMatch.waitForExistence(timeout: 20)
        let m = langue == "fr" ? "Jouer sans compte" : "Play without an account"
        let s = attendre(m); dire("OUVERTE en \(String(format: "%.1f", Date().timeIntervalSince(d))) s (mot « \(m) » : \(s < 0 ? "absent" : "vu"))"); Thread.sleep(forTimeInterval: 1.5)
    }
    func jusquAuPhare() {
        versLePhare(); if !t("Golf du Phare", 1) { t("Le Phare", 1) }
    }
    let depart = (43.491637, -1.543246), milieu = (43.492372, -1.540781), approche = (43.492855, -1.539581), green = (43.493415, -1.538426), trou = (43.493451, -1.538355)

    // 1. Première ouverture : la bienvenue, les textes légaux, l'e-mail, l'accueil
    func test1_Bienvenue() {
        ouvrir(); photo("bienvenue"); liste("bienvenue"); controle("bienvenue")
        t("Conditions", 3); photo("conditions"); liste("conditions"); controle("conditions"); t("Retour", 3); photo("retour-des-conditions")
        t("Confidentialité", 3); photo("confidentialite"); t("Retour", 3)
        t("Continuer avec un e-mail", 2.5); photo("e-mail"); controle("e-mail"); t("Retour", 2.5)
        t("Jouer sans compte", 2.5); photo("accueil"); liste("accueil"); controle("accueil")
        t("Les parcours", 2.8); photo("liste"); controle("liste"); t("France", 1.6); t("Nouvelle-Aquitaine", 2); photo("liste-ouverte"); liste("liste ouverte"); controle("liste ouverte")
    }
    // 2. Un trou joué au golf, position acceptée
    func test2_Jouer() {
        gps(depart.0, depart.1, 1); ouvrir(); jusquAuPhare(); permission(true); _ = attendre("Départ", 30); Thread.sleep(forTimeInterval: 3); photo("ecran-de-depart"); liste("départ"); controle("départ")
        t("Départ", 7); photo("trou-1"); liste("trou 1"); controle("trou 1")
        gps(milieu.0, milieu.1, 4); photo("au-milieu"); glisser(); photo("coup-1"); Thread.sleep(forTimeInterval: 7)
        gps(approche.0, approche.1, 4); glisser(); photo("coup-2"); Thread.sleep(forTimeInterval: 7)
        gps(green.0, green.1, 5); photo("pres-du-drapeau"); liste("près du drapeau"); controle("près du drapeau"); glisser(false, 3); photo("trou-fini"); Thread.sleep(forTimeInterval: 2)
        t("Menu de la partie", 1.5); photo("menu"); controle("menu"); t("Carte de score", 2.6); photo("carte-de-score"); controle("carte de score"); t("Fermer", 2)
        t("Trou 2", 5); photo("trou-2"); XCUIDevice.shared.press(.home); Thread.sleep(forTimeInterval: 4); app.activate(); Thread.sleep(forTimeInterval: 4); photo("revenue-apres-l-accueil")
        app.terminate(); app.launch(); Thread.sleep(forTimeInterval: 9); photo("rouverte"); liste("rouverte"); t("Reprendre", 9); photo("reprise")
    }
    // 3. Position refusée, loin du golf : l'app reste-t-elle utilisable ?
    func test3_Refus() {
        gps(48.8566, 2.3522, 1); ouvrir(); jusquAuPhare(); permission(false); _ = attendre("Départ", 30); Thread.sleep(forTimeInterval: 3); photo("depart-refus")
        t("Départ", 7); photo("trou-refus"); dire("GPS : " + vus().map(\.label).filter { $0.contains("GPS") || $0.contains("réglages") }.joined(separator: " | ")); liste("trou, position refusée")
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.38)).tap(); Thread.sleep(forTimeInterval: 2); photo("touche-la-carte"); glisser(); photo("coup-sans-gps")
    }
    // 4. Réglages, signaler un problème sans compte, Découvrir
    func test4_Reglages() {
        ouvrir(); t("Jouer sans compte", 2.5); t("Réglages", 2.2); photo("reglages"); liste("réglages"); controle("réglages")
        t("Affichage", 2); photo("affichage"); controle("affichage"); t("Retour", 2)
        t("Signaler un problème", 2.5); photo("signaler"); liste("signaler"); if t("Signaler un bug", 4) { photo("signaler-un-bug"); dire("APP devant : \(app.state.rawValue) (4 = toujours Tee Line)"); app.activate(); Thread.sleep(forTimeInterval: 2); photo("signaler-apres") }
        t("Fermer", 2.4); t("Découvrir", 3); photo("decouvrir"); liste("découvrir"); controle("découvrir"); t("Fast play", 2.5); photo("fast-play"); t("L’écran verrouillé", 3.5); photo("ecran-verrouille")
    }
    // 5. Un golf qui n'est pas dans l'app : téléchargé sur teeline.eu
    func test5_Telecharger() {
        ouvrir(); t("Jouer sans compte", 2.5); t("Les parcours", 2.8); t("France", 1.6); t("Nouvelle-Aquitaine", 1.8); t("Golf de Seignosse", 1); permission(true)
        let s = attendre("Départ", 60); dire("TÉLÉCHARGÉ en \(String(format: "%.1f", s)) s"); Thread.sleep(forTimeInterval: 3); photo("seignosse"); t("Départ", 8); photo("seignosse-trou-1")
    }
    // 6. En anglais : ce que verra l'examinateur
    func test6_Anglais() {
        gps(37.3349, -122.0090, 1); ouvrir("en", "en_US"); photo("welcome"); t("Play without an account", 2.5); photo("home"); t("Courses", 2.8); photo("courses"); t("France", 1.6); t("Nouvelle-Aquitaine", 1.8); t("Golf du Phare", 1); permission(true)
        _ = attendre("Tee off", 30); Thread.sleep(forTimeInterval: 3); photo("start"); t("Tee off", 7); photo("hole-1-far-from-the-course")
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.38)).tap(); Thread.sleep(forTimeInterval: 2); photo("tap-on-the-map")
    }

    // 7. (ajouté pendant l'audit) iPhone Duo : plier et déplier en pleine partie
    func cadre(_ quand: String) {
        let e = XCUIScreen.main.screenshot().image.size, f = app.windows.firstMatch.frame, w = app.webViews.firstMatch.frame
        dire("CADRE \(quand) · écran \(Int(e.width))x\(Int(e.height)) · fenêtre \(Int(f.minX)),\(Int(f.minY)) \(Int(f.width))x\(Int(f.height)) · page \(Int(w.minX)),\(Int(w.minY)) \(Int(w.width))x\(Int(w.height)) · état \(app.state.rawValue) · charnière \(XCUIDevice.shared.hinge.map { "\(Int($0.angle))" } ?? "aucune")")
    }
    func test7_Plier() {
        gps(depart.0, depart.1, 1); ouvrir(); cadre("bienvenue"); photo("bienvenue")
        jusquAuPhare(); permission(true); _ = attendre("Départ", 30); Thread.sleep(forTimeInterval: 3); t("Départ", 7)
        gps(milieu.0, milieu.1, 4); glisser(); Thread.sleep(forTimeInterval: 7); cadre("en partie, au départ"); photo("partie-avant"); liste("partie avant")
        guard let c = XCUIDevice.shared.hinge else { dire("CHARNIÈRE absente sur cet appareil"); return }
        for a in [180, 90, 0, 130, 180, 0] {
            c.angle = CGFloat(a); Thread.sleep(forTimeInterval: 6); cadre("angle demandé \(a)"); photo("angle-\(a)"); liste("angle \(a)")
        }
        c.angle = 180; Thread.sleep(forTimeInterval: 5); gps(approche.0, approche.1, 4); glisser(); cadre("coup joué déplié"); photo("coup-deplie")
        t("Menu de la partie", 1.5); photo("menu-deplie"); t("Carte de score", 2.6); photo("carte-de-score-depliee"); controle("carte de score dépliée")
    }
    // 8. (ajouté pendant l'audit) iPad : la fenêtre, la rotation, le changement de taille
    func test8_Fenetre() {
        ouvrir(); cadre("portrait"); photo("portrait")
        XCUIDevice.shared.orientation = .landscapeLeft; Thread.sleep(forTimeInterval: 4); cadre("paysage"); photo("paysage"); marges("paysage-marges"); systeme("paysage")
        bouton("paysage-conditions", "Conditions", s: 3.5) { !self.visible("Jouer sans compte") }; marges("paysage-conditions-page")
        bouton("paysage-conditions-retour", "Retour", s: 3.5) { self.app.state == .runningForeground && self.visible("Jouer sans compte") }
        let f = app.windows.firstMatch.frame, o = ressort.coordinate(withNormalizedOffset: .zero)
        o.withOffset(CGVector(dx: f.maxX - 3, dy: f.maxY - 3)).press(forDuration: 0.6, thenDragTo: o.withOffset(CGVector(dx: f.maxX - 200, dy: f.maxY - 200))); Thread.sleep(forTimeInterval: 3); cadre("après avoir tiré le coin"); photo("coin-tire")
        XCUIDevice.shared.orientation = .portrait; Thread.sleep(forTimeInterval: 4); cadre("retour portrait"); photo("retour-portrait")
        t("Jouer sans compte", 2.5); photo("accueil"); liste("accueil ipad")
    }

    // 9. (ajouté) la fin de l'essai 2, sans le contrôle d'accessibilité sur la carte de score qui a fait tomber l'essai sur l'iPhone
    func test9_Suite() {
        gps(depart.0, depart.1, 1); ouvrir(); jusquAuPhare(); permission(true); _ = attendre("Départ", 30); Thread.sleep(forTimeInterval: 3); t("Départ", 7)
        gps(milieu.0, milieu.1, 4); glisser(); Thread.sleep(forTimeInterval: 7); gps(green.0, green.1, 5); glisser(false, 3)
        t("Menu de la partie", 1.5); photo("menu"); liste("menu"); t("Carte de score", 2.6); photo("carte-de-score"); t("Fermer", 2)
        t("Trou 2", 5); photo("trou-2"); XCUIDevice.shared.press(.home); Thread.sleep(forTimeInterval: 4); app.activate(); Thread.sleep(forTimeInterval: 4); photo("revenue-apres-l-accueil"); liste("revenue")
        app.terminate(); app.launch(); Thread.sleep(forTimeInterval: 9); photo("rouverte"); liste("rouverte"); t("Reprendre", 9); photo("reprise"); liste("reprise")
    }
    // 10. (ajouté) Devenir membre et la demande d'ajout de parcours
    func test10_Membre() {
        ouvrir(); t("Jouer sans compte", 2.5); t("Réglages", 2.2); t("Devenir membre", 3); photo("devenir-membre"); liste("devenir membre"); controle("devenir membre")
        app.swipeUp(); Thread.sleep(forTimeInterval: 1.5); photo("devenir-membre-bas"); liste("devenir membre, bas")
    }
    // 11. (ajouté) iPhone Duo à demi ouvert : l'angle se donne en radians
    func test11_DemiPli() {
        gps(depart.0, depart.1, 1); ouvrir(); jusquAuPhare(); permission(true); _ = attendre("Départ", 30); Thread.sleep(forTimeInterval: 3); t("Départ", 7)
        guard let c = XCUIDevice.shared.hinge else { dire("CHARNIÈRE absente"); return }
        for (nom, a) in [("ferme", 0.0), ("demi-90", Double.pi / 2), ("demi-130", 2.27), ("ouvert", Double.pi), ("ferme-2", 0.0)] {
            c.angle = CGFloat(a); Thread.sleep(forTimeInterval: 9); cadre(nom); Thread.sleep(forTimeInterval: 2); photo(nom); liste(nom)
        }
    }

    // ===== Deuxième partie de l'audit (prochaine version) : marges lues dans la page, chaque bouton touché en son centre =====
    struct El { let type: XCUIElement.ElementType; let label: String; let f: CGRect }
    var dMenu = CGVector.zero
    func r(_ f: CGRect) -> String { "\(Int(f.minX)),\(Int(f.minY)) \(Int(f.width))x\(Int(f.height))" }
    func vus() -> [El] {
        var l: [El] = []
        guard let s = try? app.webViews.firstMatch.snapshot() else { return l }
        func va(_ e: XCUIElementSnapshot) { if !e.label.isEmpty && e.frame.width > 1 { l.append(El(type: e.elementType, label: e.label, f: e.frame)) }; e.children.forEach(va) }
        va(s); return l
    }
    func noms(_ v: [El]) -> Set<String> { Set(v.filter { !$0.label.hasPrefix("MARGES") }.map { String($0.label.prefix(45)) }) }
    func marges(_ ecran: String) {
        let m = vus().first { $0.label.hasPrefix("MARGES") }?.label ?? "MARGES illisibles"
        dire("ÉCRAN \(ecran) · \(m) · fenêtre \(r(app.windows.firstMatch.frame)) · page \(r(app.webViews.firstMatch.frame)) · app état \(app.state.rawValue)")
        photo(ecran)
    }
    func trouver(_ mot: String) -> XCUIElement? {
        let w = app.webViews.firstMatch, p = NSPredicate(format: "label BEGINSWITH[c] %@", mot)
        var secours: XCUIElement?
        for q in [w.buttons, w.links, w.staticTexts, w.descendants(matching: .any)] {
            let l = q.matching(p).allElementsBoundByIndex.filter { $0.frame.height > 4 }
            if let h = l.first(where: { $0.isHittable }) { return h }
            if secours == nil { secours = l.first }
        }
        return secours
    }
    func visible(_ mot: String) -> Bool { trouver(mot)?.isHittable ?? false }
    /// Touche le centre du bouton, puis dit OUI ou NON : la preuve donnée, sinon « l'écran a changé ».
    @discardableResult func bouton(_ nom: String, _ mot: String, s: Double = 2.5, preuve: (() -> Bool)? = nil) -> Bool {
        let avant = noms(vus())
        guard let e = trouver(mot) else { dire("BOUTON \(nom) · ABSENT (« \(mot) » introuvable)"); photo(nom + "-absent"); return false }
        let f = e.frame, h = e.isHittable
        e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap(); Thread.sleep(forTimeInterval: s)
        let apres = noms(vus()), venus = apres.subtracting(avant), partis = avant.subtracting(apres)
        let ok = preuve?() ?? (!venus.isEmpty || !partis.isEmpty)
        dire("BOUTON \(nom) · cadre \(r(f)) · touché à \(Int(f.midX)),\(Int(f.midY)) · touchable \(h) · \(ok ? "OUI" : "NON") · app état \(app.state.rawValue) · apparus : \(venus.sorted().prefix(10).joined(separator: " | ")) · disparus : \(partis.sorted().prefix(8).joined(separator: " | "))")
        photo(nom); return ok
    }
    func fermer(_ nom: String) {
        for m in ["Fermer", "Retour à la partie", "Retour", "Parcours · Retour"] where visible(m) { bouton(nom + " (« \(m) »)", m); return }
        dire("BOUTON \(nom) · ABSENT : ni Fermer ni Retour touchable ; on voit : \(app.webViews.firstMatch.buttons.allElementsBoundByIndex.filter { $0.isHittable }.map(\.label).prefix(14).joined(separator: " | "))"); photo(nom + "-absent")
    }
    /// Ce que le système pose dans la fenêtre de l'app, hors de la page.
    func systeme(_ quand: String) {
        var l: [String] = []
        func va(_ e: XCUIElementSnapshot, _ web: Bool) {
            if web && e.elementType == .webView { return }
            if (e.elementType == .button || !e.label.isEmpty || !e.identifier.isEmpty) && e.frame.width > 1 { l.append("type \(e.elementType.rawValue) « \(e.label.prefix(40)) » [\(e.identifier.prefix(40))] \(r(e.frame))") }
            e.children.forEach { va($0, web) }
        }
        if let s = try? app.snapshot() { va(s, true) }
        dire("SYSTÈME dans l'app, \(quand) · fenêtre \(r(app.windows.firstMatch.frame)) · " + l.prefix(40).joined(separator: " ; "))
        l = []
        if let s = try? ressort.snapshot() { va(s, false) }
        dire("SYSTÈME autour, \(quand) · " + l.filter { !$0.contains("type 9 ") || true }.prefix(60).joined(separator: " ; "))
    }
    /// Comme `bouton`, et s'il ne répond pas : plus bas et plus à gauche, de 10 points en 10 points, puis plus bas seul, puis plus à gauche seul.
    @discardableResult func sonde(_ nom: String, _ mot: String, s: Double = 2.5, preuve: @escaping () -> Bool) -> Bool {
        guard let e = trouver(mot) else { dire("BOUTON \(nom) · ABSENT (« \(mot) » introuvable)"); photo(nom + "-absent"); return false }
        let f = e.frame, c = e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
        var essais = [CGVector.zero]
        for k in 1...7 { essais.append(CGVector(dx: -10 * Double(k), dy: 10 * Double(k))) }
        for k in 1...5 { essais.append(CGVector(dx: 0, dy: 10 * Double(k))) }
        for k in 1...2 { essais.append(CGVector(dx: -10 * Double(k), dy: 0)) }
        for d in essais {
            c.withOffset(d).tap(); Thread.sleep(forTimeInterval: d == .zero ? s : 1.8)
            let ok = preuve()
            dire("BOUTON \(nom) · cadre \(r(f)) · touché à \(Int(f.midX + d.dx)),\(Int(f.midY + d.dy)) (décalage \(Int(d.dx)),\(Int(d.dy)); \(abs(d.dx) <= f.width / 2 && abs(d.dy) <= f.height / 2 ? "dans" : "hors du") cadre) · \(ok ? "OUI" : "NON") · app état \(app.state.rawValue)")
            if ok { photo(nom + (d == .zero ? "" : "-decale")); return true }
            if d == .zero { photo(nom + "-rate") }
        }
        return false
    }
    func plier(_ angle: Double) {
        guard let c = XCUIDevice.shared.hinge else { return }
        c.angle = CGFloat(angle); Thread.sleep(forTimeInterval: 7); dire("CHARNIÈRE demandée \(angle) rad, lue \(c.angle)")
    }
    func ouvrirMenu(_ nom: String) -> Bool {
        if visible("Carte de score") { dire("BOUTON \(nom) · menu déjà ouvert"); return true }
        guard let e = trouver("Menu de la partie") else { dire("BOUTON \(nom) · ABSENT"); photo(nom + "-absent"); return false }
        let f = e.frame, c = e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
        var essais = [dMenu]
        if dMenu == .zero {
            for k in 1...8 { essais.append(CGVector(dx: -10 * Double(k), dy: 10 * Double(k))) }
            for k in 1...5 { essais.append(CGVector(dx: 0, dy: 10 * Double(k))) }
            for k in 1...5 { essais.append(CGVector(dx: -10 * Double(k), dy: 0)) }
        }
        for d in essais {
            c.withOffset(d).tap(); Thread.sleep(forTimeInterval: 1.6)
            let ok = visible("Carte de score")
            dire("BOUTON \(nom) · cadre \(r(f)) · touché à \(Int(f.midX + d.dx)),\(Int(f.midY + d.dy)) (décalage \(Int(d.dx)),\(Int(d.dy))) · touchable \(e.isHittable) · \(ok ? "OUI" : "NON")")
            if ok { dMenu = d; photo(nom); return true }
            if d == essais[0] { photo(nom + "-rate") }
        }
        return false
    }
    func coup(_ nom: String) {
        let avant = noms(vus())
        guard let b = trouver("Marquer la balle"), b.frame.width > 80 else { dire("COUP \(nom) · bouton « Marquer la balle » introuvable"); photo(nom + "-absent"); return }
        let f = b.frame
        b.coordinate(withNormalizedOffset: CGVector(dx: (f.height / 2) / f.width, dy: 0.5)).press(forDuration: 0.15, thenDragTo: b.coordinate(withNormalizedOffset: CGVector(dx: 1 - 12 / f.width, dy: 0.5)))
        Thread.sleep(forTimeInterval: 3)
        let apres = noms(vus())
        dire("COUP \(nom) · glissé sur \(r(f)) · apparus : \(apres.subtracting(avant).sorted().prefix(12).joined(separator: " | ")) · disparus : \(avant.subtracting(apres).sorted().prefix(8).joined(separator: " | "))"); photo(nom)
    }
    func versLePhare() {
        if visible("Jouer sans compte") { t("Jouer sans compte", 2.5) }
        if !t("Parcours", 2.8) { t("Les parcours", 2.8) }
        if !visible("Golf du Phare") { if !visible("Nouvelle-Aquitaine") { t("France", 1.6) }; t("Nouvelle-Aquitaine", 1.8) }
    }
    // 20. Point 1 : la bienvenue et les deux pages légales
    func test20_Legal() {
        plier(0); ouvrir(); cadre("bienvenue"); marges("bienvenue"); systeme("bienvenue"); liste("bienvenue")
        bouton("conditions", "Conditions", s: 3.5) { !self.visible("Jouer sans compte") }; marges("conditions-page"); systeme("conditions"); liste("conditions")
        bouton("conditions-retour", "Retour", s: 3.5) { self.app.state == .runningForeground && self.visible("Jouer sans compte") }
        dire("APP après Retour des Conditions : état \(app.state.rawValue) (4 = devant)")
        app.terminate(); ouvrir()
        bouton("confidentialite", "Confidentialité", s: 3.5) { !self.visible("Jouer sans compte") }; marges("confidentialite-page"); liste("confidentialité")
        bouton("confidentialite-retour", "Retour", s: 3.5) { self.app.state == .runningForeground && self.visible("Jouer sans compte") }
        dire("APP après Retour de la Confidentialité : état \(app.state.rawValue)"); marges("bienvenue-apres")
    }
    // 21 et 22. Points 2 à 5 : accueil, réglages, écran de départ, partie
    func tour(_ pose: String) {
        gps(depart.0, depart.1, 1); ouvrir(); cadre("bienvenue " + pose); marges("bienvenue")
        bouton("jouer-sans-compte", "Jouer sans compte") { self.visible("Réglages") }
        marges("accueil"); liste("accueil " + pose)
        if sonde("reglages", "Réglages", preuve: { self.visible("Affichage") }) {
            marges("reglages-ouverts"); liste("réglages " + pose)
            if !sonde("reglages-fermer", "Fermer", preuve: { !self.visible("Affichage") }) { dire("RÉGLAGES : impossibles à fermer par « Fermer », on essaie « Retour · Accueil »"); bouton("reglages-retour-accueil", "Retour · Accueil") { !self.visible("Affichage") } }
        }
        if !t("Parcours", 2.8) { t("Les parcours", 2.8) }
        marges("liste"); t("France", 1.6); t("Nouvelle-Aquitaine", 1.8); if !t("Golf du Phare", 1) { t("Le Phare", 1) }
        permission(true); let s = attendre("Départ", 30); dire("PHARE \(s < 0 ? "pas d'écran de départ en 30 s" : "écran de départ vu")"); Thread.sleep(forTimeInterval: 3)
        marges("depart"); liste("départ " + pose); systeme("départ " + pose)
        if sonde("style-de-la-carte", "Style de la carte", preuve: { self.visible("Sauge complet") }) { marges("style-ouvert"); liste("style " + pose); sonde("style-croix", "Fermer", preuve: { !self.visible("Sauge complet") }) }
        if sonde("reperage", "Repérage", s: 4, preuve: { self.visible("Mesurer une distance") }) { marges("reperage-ouvert"); liste("repérage " + pose); sonde("reperage-croix", "Fermer", preuve: { !self.visible("Mesurer une distance") }) }
        marges("depart-apres")
        bouton("depart", "Départ", s: 7) { self.trouver("Menu de la partie") != nil }
        marges("partie"); liste("partie " + pose)
        if ouvrirMenu("menu") {
            marges("menu-ouvert"); liste("menu " + pose)
            if bouton("carte-de-score", "Carte de score", s: 3, preuve: { self.visible("Fermer") }) { marges("carte-de-score-ouverte"); liste("carte de score " + pose); sonde("carte-de-score-croix", "Fermer", preuve: { !self.visible("Fermer") && self.trouver("Menu de la partie") != nil }) }
        } else { dire("MENU : ne s'ouvre nulle part parmi les points essayés") }
        if ouvrirMenu("menu-2") { if bouton("mesurer", "Mesurer", s: 3, preuve: { self.visible("Moi") }) { marges("mesurer-ouvert"); liste("mesurer " + pose); sonde("mesurer-croix", "Fermer", preuve: { !self.visible("Moi") }) } }
        gps(milieu.0, milieu.1, 4); marges("avant-le-coup"); liste("avant le coup " + pose); coup("coup-1")
        Thread.sleep(forTimeInterval: 6); marges("apres-le-coup"); liste("après le coup " + pose)
        if ouvrirMenu("menu-3") { bouton("quitter-la-partie", "Quitter la partie", s: 3) { self.visible("Abandonner la partie") }; marges("quitter-ouvert"); liste("quitter " + pose) }
    }
    func test21_Tour() { plier(0); tour("fermé") }
    func test22_TourOuvert() { plier(Double.pi); tour("ouvert") }
    // 24. Le Phare huit fois de suite, app relancée à chaque fois
    func test24_Phare() {
        gps(depart.0, depart.1, 1); app.launchArguments = ["-AppleLanguages", "(fr)", "-AppleLocale", "fr_FR"]
        for i in 1...8 {
            app.terminate(); Thread.sleep(forTimeInterval: 1); app.launch(); _ = app.webViews.firstMatch.waitForExistence(timeout: 20)
            var n = 0; while n < 40 && !visible("Jouer sans compte") && !visible("Parcours") && !visible("Les parcours") { Thread.sleep(forTimeInterval: 0.5); n += 1 }
            Thread.sleep(forTimeInterval: 1); versLePhare()
            guard let e = trouver("Golf du Phare") else { dire("PHARE \(i)/8 · « Golf du Phare » introuvable"); photo("phare-\(i)-introuvable"); continue }
            e.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap(); let d = Date(); var res = "RIEN en 45 s"
            while Date().timeIntervalSince(d) < 45 {
                let a = ressort.alerts.firstMatch
                if a.exists { let b = a.buttons.matching(NSPredicate(format: "label BEGINSWITH[c] %@", "Autoriser lorsque")).firstMatch; if b.exists { b.tap(); dire("PHARE \(i)/8 · demande de position acceptée à \(String(format: "%.1f", Date().timeIntervalSince(d))) s") }; continue }
                let w = app.webViews.firstMatch
                if w.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH[c] %@", "Pas de réseau")).firstMatch.exists { res = "PAS DE RÉSEAU"; break }
                if w.buttons.matching(NSPredicate(format: "label BEGINSWITH[c] %@", "Départ")).firstMatch.exists { res = "OUVERT"; break }
                Thread.sleep(forTimeInterval: 0.2)
            }
            dire("PHARE \(i)/8 · \(res) · \(String(format: "%.1f", Date().timeIntervalSince(d))) s après le toucher"); Thread.sleep(forTimeInterval: 1.5); photo("phare-\(i)")
        }
    }
    // 25. Sans réseau : le Phare s'ouvre-t-il et se joue-t-il ?
    func test25_SansReseau() {
        gps(depart.0, depart.1, 1); ouvrir(); versLePhare(); if !t("Golf du Phare", 1) { t("Le Phare", 1) }
        permission(true); let s = attendre("Départ", 30); dire("SANS RÉSEAU · Phare : \(s < 0 ? "pas d'écran de départ en 30 s" : "écran de départ vu")"); Thread.sleep(forTimeInterval: 3); marges("phare-depart"); liste("phare départ")
        bouton("depart", "Départ", s: 7) { self.trouver("Menu de la partie") != nil }; marges("phare-partie"); liste("phare partie")
        gps(milieu.0, milieu.1, 4); coup("coup-1"); Thread.sleep(forTimeInterval: 6); gps(approche.0, approche.1, 4); coup("coup-2"); Thread.sleep(forTimeInterval: 4); marges("phare-deux-coups"); liste("phare deux coups")
    }
    // 26. Sans réseau : un golf à télécharger
    func test26_Seignosse() {
        ouvrir(); versLePhare()
        var k = 0; while k < 10 && !visible("Golf de Seignosse") { app.webViews.firstMatch.swipeUp(velocity: .slow); Thread.sleep(forTimeInterval: 1); k += 1 }
        dire("SEIGNOSSE · trouvé après \(k) glissement(s) : \(visible("Golf de Seignosse"))"); photo("liste-seignosse"); t("Golf de Seignosse", 1); permission(true)
        let d = Date(); var vu = false
        while Date().timeIntervalSince(d) < 60 && !vu { vu = visible("Réessayer"); if !vu { Thread.sleep(forTimeInterval: 0.5) } }
        dire("SEIGNOSSE · « Réessayer » \(vu ? "vu après \(Int(Date().timeIntervalSince(d))) s" : "pas vu en 60 s") · « Accueil » \(visible("Accueil") ? "vu" : "pas vu")"); marges("seignosse"); liste("seignosse")
        dire("SEIGNOSSE textes · " + noms(vus()).sorted().prefix(20).joined(separator: " | "))
        bouton("seignosse-reessayer", "Réessayer", s: 8) { self.visible("Réessayer") }; marges("seignosse-apres-reessayer")
        bouton("seignosse-accueil", "Accueil", s: 3) { self.visible("Parcours") || self.visible("Les parcours") }; marges("seignosse-apres-accueil")
    }

    /// La carte de partie : l'ouvrir, la partager par la vraie feuille d'iOS, l'enregistrer dans les photos.
    func test30_Carte() {
        app.launchArguments = ["-AppleLanguages", "(fr)", "-AppleLocale", "fr_FR"]
        app.launch(); dire("carte après \(attendre("Partager", 60)) s"); Thread.sleep(forTimeInterval: 4); photo("carte"); liste("carte")
        let w = app.webViews.firstMatch
        func tire(_ y: CGFloat) { w.coordinate(withNormalizedOffset: CGVector(dx: 0.8, dy: y)).press(forDuration: 0.05, thenDragTo: w.coordinate(withNormalizedOffset: CGVector(dx: 0.2, dy: y))); Thread.sleep(forTimeInterval: 2) }
        tire(0.42); photo("style-suivant"); tire(0.77); photo("fonds-glisses"); t("Vu du ciel", 1.5); t("Océan", 1.5); photo("fond-et-couleur")
        t("Partager", 5); photo("feuille")
        dire("FEUILLE " + app.descendants(matching: .any).matching(NSPredicate(format: "label != ''")).allElementsBoundByIndex.prefix(60).map(\.label).joined(separator: " | "))
        let e = app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH[c] 'Enregistrer l' OR label BEGINSWITH[c] 'Save Image'")).firstMatch
        if !e.exists { app.swipeUp(); Thread.sleep(forTimeInterval: 1.5); photo("feuille-haut") }
        if e.exists { e.tap(); Thread.sleep(forTimeInterval: 3); photo("enregistrer") } else { dire("ENREGISTRER absent") }
        let a = ressort.alerts.firstMatch
        if a.waitForExistence(timeout: 5) { dire("PHOTOS " + a.staticTexts.allElementsBoundByIndex.map(\.label).joined(separator: " / ")); a.buttons.element(boundBy: a.buttons.count - 1).tap(); Thread.sleep(forTimeInterval: 3) }
        photo("apres"); t("Retour", 2); photo("fermee"); dire("ETAT \(app.state.rawValue)")
    }
}
