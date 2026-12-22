import XCTest

/// Un doigt sur l'iPhone du simulateur : appui long sur l'icône de Tee Line, position approximative, golf sans réseau.
final class EssaiUI: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "fr.fls.teeline")
    let ecran = XCUIApplication(bundleIdentifier: "com.apple.springboard")

    override func setUp() { continueAfterFailure = true }

    func dire(_ m: String) { print("ESSAI \(m)") }
    func photo(_ nom: String) {
        let d = "/tmp/essai-photos"
        try? FileManager.default.createDirectory(atPath: d, withIntermediateDirectories: true)
        do { try XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: "\(d)/\(nom).png")) } catch { dire("photo \(nom) : \(error)") }
    }
    func mots(_ e: XCUIElement) -> String { e.buttons.allElementsBoundByIndex.map(\.label).filter { !$0.isEmpty }.joined(separator: " | ") }

    /// Appui long sur l'icône, puis le raccourci qui commence par `mot`.
    func icone(_ mot: String, _ nom: String) {
        XCUIDevice.shared.press(.home); sleep(2)
        let i = ecran.icons["Tee Line"]
        for _ in 0..<4 where !(i.exists && i.isHittable) { ecran.swipeLeft(); sleep(1) }
        dire("icône vue : \(i.exists) \(i.isHittable)")
        i.press(forDuration: 1.4); sleep(2); photo(nom); dire("menu de l'icône : \(mots(ecran))")
        let b = ecran.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", mot)).firstMatch
        dire("« \(mot) » : \(b.exists)"); if b.exists { b.tap() }
    }

    func test1Partie() {
        app.launch(); sleep(25); photo("1-accueil")
        icone("Reprendre", "2-appui-long"); sleep(3)
        let q = ecran.alerts.firstMatch
        dire("question 1 : \(q.waitForExistence(timeout: 20)) \(q.label) : \(mots(q))"); photo("3-question")
        let precis = q.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] 'récis' OR label CONTAINS[c] 'exact'")).allElementsBoundByIndex
        dire("précis : \(precis.map { "\($0.elementType.rawValue) \($0.label)" })")
        if let p = precis.first(where: { $0.elementType == .button || $0.elementType == .switch }) ?? precis.last { p.tap(); sleep(1); photo("3-question-vague") }
        let oui = q.buttons.matching(NSPredicate(format: "label CONTAINS[c] 'active'")).firstMatch
        dire("autoriser : \(oui.exists) \(oui.exists ? oui.label : "")"); if oui.exists { oui.tap() }
        sleep(2)
        let r = ecran.alerts.firstMatch
        dire("question 2 : \(r.waitForExistence(timeout: 25)) \(r.exists ? r.label : "") : \(r.exists ? mots(r) : "") : \(r.exists ? r.staticTexts.allElementsBoundByIndex.map(\.label).joined(separator: " | ") : "")"); photo("4-exacte")
        if r.exists { r.buttons.firstMatch.tap() }
        sleep(12); photo("5-partie"); dire("page : \(app.webViews.staticTexts.allElementsBoundByIndex.map(\.label).prefix(20).joined(separator: " | "))")
        icone("Nantes", "5-menu-favori"); sleep(12); photo("5-favori")
    }

    /// Le site ne répond plus et l'app est fermée : un favori jamais ouvert s'ouvre depuis l'icône.
    func test2SansReseau() {
        app.terminate(); sleep(1)
        icone("Pau", "6-menu"); sleep(14); photo("6-sans-reseau"); dire("page : \(app.webViews.buttons.allElementsBoundByIndex.map(\.label).prefix(12).joined(separator: " | "))")
    }
}
