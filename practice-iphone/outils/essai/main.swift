// Essaie la règle sur des mouvements inventés, sans iPhone :
//   swiftc -O Practice/Regle.swift Practice/Faux.swift outils/essai/main.swift -o /tmp/essai && /tmp/essai <dossier où écrire une fausse séance>
// Cela prouve que le calcul fait ce qui est écrit. Pas que de vrais swings, dans une vraie poche, sont reconnus.
import Foundation

var rate = 0
func compter(_ g: [(Faux.Geste, Double)], _ penche: (Double, Double)) -> [Regle.Swing] {
    var r = Regle(); return Faux.suite(g, penche: penche).compactMap { r.ajouter(t: $0.t, acc: $0.a, rot: $0.r, grav: $0.g) }
}
func verifier(_ nom: String, _ gestes: [(Faux.Geste, Double)], _ attendu: Int) {
    for penche in [(0.0, 0.0), (12, 8), (180, 0), (25, -70), (-40, 160)] {      // tête en haut, tête en bas, de travers, écran dedans ou dehors
        let n = compter(gestes, penche).count
        if n != attendu { rate += 1; print("RATÉ  \(nom), penché \(penche) : \(n) au lieu de \(attendu)") }
    }
    print("vu    \(nom) : \(attendu)")
}
verifier("droitier, trois forces", [(.calme, 4), (.swing(400), 8), (.swing(250), 8), (.swing(160), 8)], 3)
verifier("gaucher", [(.calme, 4), (.gaucher(300), 8), (.gaucher(300), 8)], 2)
verifier("marcher une minute", [(.calme, 2), (.marche, 60), (.calme, 3)], 0)
verifier("se retourner", [(.calme, 3), (.tour, 5), (.tour, 5)], 0)
verifier("ramasser une balle", [(.calme, 3), (.ramasser, 5), (.ramasser, 5)], 0)
verifier("marcher, s'arrêter, taper", [(.marche, 10), (.calme, 2), (.swing(300), 8), (.marche, 5)], 1)
let sens = compter([(.calme, 3), (.swing(300), 8), (.gaucher(300), 8)], (12, 8)).map { $0.vitesse > 0 }
if sens != [true, false] { rate += 1; print("RATÉ  le sens du swing : \(sens)") }

// une fausse séance, écrite comme l'app, pour essayer comparer.py : il doit retrouver exactement les mêmes swings
if CommandLine.arguments.count > 1 {
    let d = URL(fileURLWithPath: CommandLine.arguments[1]); try FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
    let f = ISO8601DateFormatter(); f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    var b = Data("TLP1".utf8), j = "heure,genre,valeurs\n", r = Regle(), h = -100.0
    let gestes: [(Faux.Geste, Double)] = [(.marche, 8), (.calme, 3)] + (0..<12).flatMap { [(Faux.Geste.swing(180 + Double($0) * 20), 8.0), (.ramasser, 4)] as [(Faux.Geste, Double)] } + [(.marche, 6)]
    for m in Faux.suite(gestes) {
        let u = 1_800_000_000 + m.t
        func noter(_ s: String) { j += "\(f.string(from: Date(timeIntervalSince1970: u))),\(s)\n" }
        withUnsafeBytes(of: m.t) { b.append(contentsOf: $0) }
        for v in [m.a.0, m.a.1, m.a.2, m.r.0, m.r.1, m.r.2, m.g.0, m.g.1, m.g.2] { withUnsafeBytes(of: Float(v)) { b.append(contentsOf: $0) } }
        if m.t - h >= 30 { h = m.t; noter(String(format: "horloge,%.4f,%.4f", u, m.t)) }
        if let s = r.ajouter(t: m.t, acc: m.a, rot: m.r, grav: m.g) { noter(String(format: "swing,%.3f,%.0f,%.0f,%.0f,%.3f", s.t, s.vitesse, s.descente, s.montee, s.agitation)) }
    }
    try b.write(to: d.appendingPathComponent("mouvement.bin")); try Data(j.utf8).write(to: d.appendingPathComponent("journal.csv"))
}
print(rate == 0 ? "TOUT BON" : "\(rate) ratés"); exit(rate == 0 ? 0 : 1)
