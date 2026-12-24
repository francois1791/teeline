// Rejoue des mesures dans Extraits.swift, sur un Mac, sans la montre :
//   swiftc -O -swift-version 5 "ios/App/TeeLineMontre Watch App/Extraits.swift" "ios/App/TeeLineMontre Watch App/Fiche.swift" ios/App/TeeLineMontre-Reglages/essai/main.swift -o /tmp/essai-extraits
//   /tmp/essai-extraits [capteurs.bin …]
// 1. Séances inventées : chaque choc doit se retrouver entier (2,5 s avant, 1,5 s après, sans trou) dans un extrait, quoi qu'il se passe autour,
//    et quand tout est gardé, aucune mesure ne doit manquer.
// 2. Fichiers donnés : chaque extrait enregistré par la montre doit ressortir, avec le compte des swings.
import Foundation

struct Lu { let numero: Int, heure: Double, picT: Double, picG: Float, accel: [Extraits.Accel], mouv: [Extraits.Mouv] }

func lire(_ d: Data) -> [Lu] {
    d.withUnsafeBytes { (brut: UnsafeRawBufferPointer) -> [Lu] in
        var o = 0, tous: [Lu] = []
        func v<T: BitwiseCopyable>(_ type: T.Type) -> T {
            let x = brut.loadUnaligned(fromByteOffset: o, as: type)
            o += MemoryLayout<T>.size
            return x
        }
        while o < brut.count {
            precondition(Array(brut[o..<o + 4]) == Array("TLW1".utf8), "pas un extrait à l'octet \(o)")
            o += 4
            let n = Int(v(UInt32.self)), h = v(Double.self), t = v(Double.self), g = v(Float.self)
            let nA = Int(v(UInt32.self)), nM = Int(v(UInt32.self))
            var a: [Extraits.Accel] = [], m: [Extraits.Mouv] = []
            for _ in 0..<nA { a.append((v(Double.self), v(Float.self), v(Float.self), v(Float.self))) }
            for _ in 0..<nM {
                let tm = v(Double.self)
                var f: [Float] = []
                for _ in 0..<9 { f.append(v(Float.self)) }
                m.append((tm, f))
            }
            tous.append(Lu(numero: n, heure: h, picT: t, picG: g, accel: a, mouv: m))
        }
        return tous
    }
}

struct Alea: RandomNumberGenerator {
    var x: UInt64
    mutating func next() -> UInt64 { x ^= x << 13; x ^= x >> 7; x ^= x << 17; return x }
}

/// Une séance inventée. « tout » : les secondes où l'on garde tout. « chocs » : instant, force. « rotations » : début, durée, vitesse (rad/s). Le mouvement arrive avec « retard » seconde(s).
func jouer(duree: Int, chocs: [(t: Double, g: Float)], rotations: [(t: Double, d: Double, w: Float)] = [], tout: (Int) -> Bool = { _ in false }, retard: Double) -> (gardes: [Extraits.Garde], accel: [Double], mouv: [Double], chocs: [Double]) {
    let x = Extraits(), t0 = 5000.0
    var gardes: [Extraits.Garde] = [], tA: [Double] = [], tM: [Double] = [], vus: [Double] = [], nM = 0
    for s in 0..<duree {
        x.toutGarder(tout(s))
        var lot: [Extraits.Accel] = []
        for i in 0..<800 {
            let u = Double(s) + Double(i) / 800, t = t0 + u
            var g: Float = 1
            for c in chocs where u >= c.t && u < c.t + 0.004 { g = max(g, c.g) }
            if g >= Extraits.seuilG { vus.append(t) }
            lot.append((t, 0, 0, g)); tA.append(t)
        }
        x.ajouter(accelerometre: lot, heure: 1_000_000 + Double(s + 1))
        gardes += x.sortir()
        var mv: [Extraits.Mouv] = []
        while Double(nM) / 200 < Double(s + 1) - retard {
            let u = Double(nM) / 200
            var w: Float = 0.5
            for r in rotations where u >= r.t && u < r.t + r.d { w = r.w }
            mv.append((t0 + u, [0, 0, 0, w, 0, 0, 0, 0, 1])); tM.append(t0 + u); nM += 1
        }
        x.ajouter(mouvement: mv)
        gardes += x.sortir()
    }
    gardes += x.sortir(tout: true)
    return (gardes, tA, tM, vus)
}

/// Les chocs qui ne sont entiers dans aucun extrait.
func perdus(_ j: (gardes: [Extraits.Garde], accel: [Double], mouv: [Double], chocs: [Double])) -> [Double] {
    let lus = j.gardes.map { lire($0.donnees)[0] }
    return j.chocs.filter { c in
        func dans(_ t: Double) -> Bool { t >= c - Extraits.avant && t <= c + Extraits.apres }
        let nA = j.accel.lazy.filter(dans).count, nM = j.mouv.lazy.filter(dans).count
        return !lus.contains { l in l.accel.lazy.filter { dans($0.t) }.count == nA && l.mouv.lazy.filter { dans($0.t) }.count == nM }
    }
}

/// Les mesures (accélération et mouvement) qui ne sont dans aucun extrait, parmi celles qu'il fallait garder : autour des chocs, et pendant « tout ».
func manquantes(_ j: (gardes: [Extraits.Garde], accel: [Double], mouv: [Double], chocs: [Double]), tout: (Int) -> Bool) -> Int {
    let lus = j.gardes.map { lire($0.donnees)[0] }
    let a = Set(lus.flatMap { $0.accel.map { $0.t } }), m = Set(lus.flatMap { $0.mouv.map { $0.t } })
    func voulue(_ t: Double) -> Bool { tout(Int((t - 5000).rounded(.down))) || j.chocs.contains { t >= $0 - Extraits.avant && t <= $0 + Extraits.apres } }
    return j.accel.filter { !a.contains($0) && voulue($0) }.count + j.mouv.filter { !m.contains($0) && voulue($0) }.count
}

var rates = 0
func verifier(_ nom: String, _ bon: Bool, _ detail: String = "") {
    print(bon ? "ok   " : "RATÉ ", nom, detail)
    if !bon { rates += 1 }
}

// 1. Séances inventées
var agitation: [(t: Double, g: Float)] = []
for i in 0..<20 { agitation.append((3 + Double(i) * 0.7, 5)) }
agitation.append((16.9, 40))
let faux: [(String, Int, [(t: Double, g: Float)], Double)] = [
    ("vrai coup 0,4 s après un faux départ", 20, [(5, 3.5), (5.4, 40)], 0),
    ("vrai coup 1,4 s après un faux départ", 20, [(5, 3.5), (6.4, 40)], 0),
    ("vrai coup 2,2 s après un faux départ", 20, [(5, 3.5), (7.2, 40)], 0),
    ("vrai coup 2,9 s après un faux départ", 20, [(5, 3.5), (7.9, 40)], 0.6),
    ("14 s d'agitation, puis le coup", 30, agitation, 0.3),
    ("coup juste avant la coupure des 10 s", 30, [(3, 4), (4, 4), (5, 4), (6, 4), (7, 4), (8, 4), (9, 4), (10, 4), (11, 4), (11.45, 40)], 0),
    ("coup juste avant l'arrêt", 10, [(9.3, 40)], 0.2),
    ("coup dès le départ", 10, [(0.2, 40)], 0),
    ("mouvement absent", 20, [(5, 40)], 99)
]
for (nom, d, c, r) in faux {
    let j = jouer(duree: d, chocs: c, retard: r), p = perdus(j)
    verifier(nom, p.isEmpty && !j.gardes.isEmpty, "· \(j.gardes.count) extrait(s), plus grand choc \(j.gardes.map(\.pic).max() ?? 0) g")
}
var hasard = Alea(x: 20261224), mauvais = 0, total = 0
let debutHasard = Date()
for _ in 0..<150 {
    let d = Int.random(in: 8...45, using: &hasard), n = Int.random(in: 0...40, using: &hasard)
    let c = (0..<n).map { _ in (t: Double.random(in: 0..<Double(d), using: &hasard), g: Float.random(in: 2...45, using: &hasard)) }
    let j = jouer(duree: d, chocs: c, retard: Double.random(in: 0...2, using: &hasard)), p = perdus(j)
    total += j.chocs.count; mauvais += p.count
}
verifier("150 séances au hasard", mauvais == 0 && total > 1000, "· \(total) mesures au-dessus de 3 g, \(mauvais) perdue(s), \(String(format: "%.1f", Date().timeIntervalSince(debutHasard))) s")

// Tout garder : le putt, et les petites approches au milieu d'une fiche
let putt = jouer(duree: 95, chocs: [], tout: { _ in true }, retard: 0.7)
verifier("putt : 95 s sans aucun choc", manquantes(putt, tout: { _ in true }) == 0 && putt.gardes.count == 10, "· \(putt.gardes.count) morceaux, \(putt.gardes.reduce(0) { $0 + $1.donnees.count } / 1024) Ko")
mauvais = 0; total = 0
for _ in 0..<60 {
    let d = Int.random(in: 20...60, using: &hasard), n = Int.random(in: 0...25, using: &hasard)
    let c = (0..<n).map { _ in (t: Double.random(in: 0..<Double(d), using: &hasard), g: Float.random(in: 2...45, using: &hasard)) }
    let bords = [Int.random(in: 0..<d, using: &hasard), Int.random(in: 0..<d, using: &hasard), Int.random(in: 0..<d, using: &hasard)].sorted()
    let tout: (Int) -> Bool = { $0 < bords[0] || ($0 >= bords[1] && $0 < bords[2]) }
    let j = jouer(duree: d, chocs: c, tout: tout, retard: Double.random(in: 0...2, using: &hasard))
    total += j.accel.count + j.mouv.count; mauvais += manquantes(j, tout: tout)
}
verifier("60 séances qui changent de réglage en route", mauvais == 0, "· \(total) mesures, \(mauvais) manquante(s)")
let blocsDoux = (0...17).filter { Seance.practice.toutGarder($0) }
let fiches = [Seance.practice.fiche.count, Seance.putt.fiche.count, Seance.libre.fiche.count]
verifier("fiches", blocsDoux == [2, 3] && fiches == [16, 5, 0] && Seance.putt.toutGarder(1) && !Seance.libre.toutGarder(0))

func swings(_ chocs: [(t: Double, g: Float)], _ rotations: [(t: Double, d: Double, w: Float)]) -> Int {
    jouer(duree: 30, chocs: chocs, rotations: rotations, retard: 0.2).gardes.reduce(0) { $0 + $1.swings }
}
verifier("un swing", swings([(6, 8)], [(5.8, 0.37, 30)]) == 1)
verifier("prendre la montre", swings([(6, 8)], [(5.9, 0.14, 32)]) == 0)
verifier("swing d'essai puis la balle", swings([(6, 8), (10, 30)], [(5.8, 0.37, 30), (9.8, 0.37, 30)]) == 2)
let h = lire(jouer(duree: 20, chocs: [(7.25, 40)], retard: 0).gardes[0].donnees)[0]
verifier("heure du choc", abs(h.heure - (1_000_000 + 7.25)) < 0.01, "· \(h.heure)")

// 2. Vrais fichiers
for chemin in CommandLine.arguments.dropFirst() {
    let lus = lire(try! Data(contentsOf: URL(fileURLWithPath: chemin)))
    print("\n\(chemin) : \(lus.count) extrait(s) de la montre")
    let x = Extraits()
    var gardes: [Extraits.Garde] = [], finA = 0.0, finM = 0.0
    for l in lus {
        let a = l.accel.filter { $0.t > finA }, m = l.mouv.filter { $0.t > finM }
        finA = a.last?.t ?? finA; finM = m.last?.t ?? finM
        x.ajouter(accelerometre: a, heure: l.heure + finA - l.picT)
        x.ajouter(mouvement: m)
        gardes += x.sortir()
    }
    gardes += x.sortir(tout: true)
    for g in gardes {
        let l = lire(g.donnees)[0]
        print(String(format: "  extrait %d : %.1f g, %.0f °/s, %.1f s, swing(s) %d", g.numero, g.pic, g.rotation * 57.2958, (l.accel.last?.t ?? 0) - (l.accel.first?.t ?? 0), g.swings))
    }
    let sortis = gardes.map { lire($0.donnees)[0] }
    verifier("tous les chocs de la montre ressortent", lus.allSatisfy { l in sortis.contains { s in s.accel.contains { $0.t == l.picT } } })
}
print(rates == 0 ? "\nTOUT EST BON" : "\n\(rates) ESSAI(S) RATÉ(S)")
exit(rates == 0 ? 0 : 1)
