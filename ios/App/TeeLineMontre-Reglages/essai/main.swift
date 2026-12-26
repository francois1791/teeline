// Rejoue des mesures dans Extraits.swift, sur un Mac, sans la montre :
//   D="ios/App/TeeLineMontre Watch App"
//   swiftc -O -swift-version 5 "$D/Extraits.swift" "$D/Fiche.swift" "$D/Sons.swift" "$D/Compte.swift" ios/App/TeeLineMontre-Reglages/essai/main.swift -o /tmp/essai-extraits
//   /tmp/essai-extraits [capteurs.bin …]
// 1. Séances inventées : chaque choc doit se retrouver entier (2,5 s avant, 1,5 s après, sans trou) dans un extrait, quoi qu'il se passe autour,
//    et quand tout est gardé, aucune mesure ne doit manquer. Un son inventé, dont chaque valeur dit son instant, doit ressortir à la bonne place.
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
            mv.append((t0 + u, [0, 0, 0, w, 0, 0, 1, 0, 0])); tM.append(t0 + u); nM += 1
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

// Les fiches. Les numéros des blocs ne doivent pas bouger : l'analyse s'en sert.
func doux(_ s: Seance) -> [Int] { (0...17).filter { s.toutGarder($0) && s.bloc($0) != nil } }
verifier("fiches", [Seance.green, .approches, .contact, .face, .practice, .putt, .libre, .serie].map(\.fiche.count) == [8, 6, 7, 3, 16, 5, 0, 0]
    && doux(.practice) == [2, 3] && doux(.green) == Array(2...8) && doux(.approches) == Array(2...6) && doux(.contact).isEmpty && doux(.face).isEmpty
    && Seance.putt.toutGarder(1) && !Seance.libre.toutGarder(0))
let questions = Seance.allCases.flatMap(\.fiche).filter { !$0.reponses.isEmpty || !$0.question.isEmpty || $0.but > 0 }
verifier("questions", questions.allSatisfy { (2...3).contains($0.reponses.count) && !$0.question.isEmpty && $0.but > 0 && !$0.reponses.joined().contains(",") }
    && questions.allSatisfy { $0.quoi.count <= 45 && $0.reponses.allSatisfy { $0.count <= 6 } }   // sinon les boutons sortent de l'écran de la petite montre
    && Seance.practice.fiche.allSatisfy { $0.reponses.isEmpty }, "· \(questions.count) blocs, \(questions.reduce(0) { $0 + $1.but }) réponses en tout")
let trente = Bloc.serie("Fer 7")
verifier("30 balles", trente.but == 30 && trente.club == "Fer 7" && trente.reponses == ["Bonne", "Moyenne", "Grattée", "Topée"] && !trente.toutGarder && !Seance.serie.toutGarder(1)
    && (Bloc.clubs + trente.reponses).allSatisfy { $0.count <= 7 && !$0.contains(",") })
let essais = Seance.contact.fiche[5]
verifier("une balle sur deux après un essai", essais.prochaine(0) == "Balle 1 : sans essai" && essais.prochaine(11) == "Balle 12 : un essai avant" && essais.prochaine(12) == nil)

func swings(_ chocs: [(t: Double, g: Float)], _ rotations: [(t: Double, d: Double, w: Float)]) -> Int {
    jouer(duree: 30, chocs: chocs, rotations: rotations, retard: 0.2).gardes.reduce(0) { $0 + $1.swings }
}
verifier("un swing", swings([(6, 8)], [(5.8, 0.37, 30)]) == 1)
verifier("prendre la montre", swings([(6, 8)], [(5.9, 0.14, 32)]) == 0)
verifier("swing d'essai puis la balle", swings([(6, 8), (10, 30)], [(5.8, 0.37, 30), (9.8, 0.37, 30)]) == 2)
let h = lire(jouer(duree: 20, chocs: [(7.25, 40)], retard: 0).gardes[0].donnees)[0]
verifier("heure du choc", abs(h.heure - (1_000_000 + 7.25)) < 0.01, "· \(h.heure)")


// Les frappes : un choc net, le bras en bas, juste après un geste rapide
func balles(_ chocs: [(t: Double, g: Float)], _ rotations: [(t: Double, d: Double, w: Float)]) -> [Double] {
    jouer(duree: 30, chocs: chocs, rotations: rotations, retard: 0.2).gardes.flatMap { $0.balles.map { $0.t - 5000 } }
}
verifier("une balle", balles([(6, 30)], [(5.8, 0.37, 30)]).map { ($0 * 100).rounded() / 100 } == [6])
verifier("un essai sans balle, puis la balle", balles([(6, 3.5), (9, 30)], [(5.8, 0.37, 30), (8.8, 0.37, 30)]).map { ($0 * 100).rounded() / 100 } == [9])
verifier("un choc sans geste rapide", balles([(6, 30)], []).isEmpty)
verifier("une balle à cheval sur deux extraits compte une fois",
         balles([(3, 4), (4, 4), (5, 4), (6, 4), (7, 4), (8, 4), (9, 4), (10, 4), (11, 4), (11.45, 40)], [(11.3, 0.37, 30)]).count == 1)

// Le son : chaque valeur vaut son rang (modulo 30 000), on sait donc à quel instant elle a été prise
let cadence = 48_000.0
func inventer(duree: Double, depart: Double, trous: [(t: Double, d: Double)] = [], gigue: Double = 0) -> [Sons.Morceau] {
    var rang = 0, tous: [Sons.Morceau] = []
    while Double(rang) / cadence < duree {
        let n = Int.random(in: 900...4800, using: &hasard), t = Double(rang) / cadence
        if !trous.contains(where: { t >= $0.t && t < $0.t + $0.d }) {
            tous.append(.init(debut: depart + t + Double.random(in: -gigue...gigue, using: &hasard), cadence: cadence, valeurs: (rang..<rang + n).map { Int16($0 % 30_000) }))
        }
        rang += n
    }
    return tous
}
/// L'écart le plus grand, en valeurs, entre ce que dit l'instant d'une valeur et son rang. Les silences qui remplacent un trou ne comptent pas.
func decalageMax(_ m: Sons.Morceau, depart: Double) -> Int {
    let premier = Int(((m.debut - depart) * cadence).rounded())
    return m.valeurs.enumerated().reduce(0) { pire, v in
        if v.element == 0 { return pire }
        let e = abs(Int(v.element) - (premier + v.offset) % 30_000)
        return max(pire, min(e, 30_000 - e))
    }
}
/// Rejoue micro et capteurs ensemble, seconde par seconde.
func ecouter(_ son: [Sons.Morceau], chocs: [Double], duree: Int, depart: Double, doux: Bool = false) -> [Sons.Morceau] {
    let sons = Sons(), nets = ChocsNets()
    nets.regler(doux ? .doux : .frappe)
    var gardes: [Sons.Morceau] = [], i = 0
    for s in 0..<duree {
        while i < son.count, son[i].fin <= depart + Double(s + 1) { sons.ajouter(son[i]); i += 1 }
        let lot: [Extraits.Accel] = (0..<800).map { k in
            let t = Double(s) + Double(k) / 800
            return (depart + t, 0, 0, chocs.contains { t >= $0 && t < $0 + 0.002 } ? (doux ? 1.1 : 9) : 1 + Float.random(in: -0.002...0.002, using: &hasard))
        }
        sons.garder(nets.chercher(lot))
        gardes += sons.sortir(maintenant: lot.last!.t)
    }
    return gardes + sons.sortir(maintenant: depart + Double(duree), tout: true)
}
let sec = 8000.0
var ecoutes = ecouter(inventer(duree: 40, depart: sec, gigue: 0.0004), chocs: [5.2, 12.95, 21.0, 21.9, 39.8], duree: 40, depart: sec)
verifier("son : un morceau par coup, au bon instant", ecoutes.count == 4 && ecoutes.allSatisfy { decalageMax($0, depart: sec) < 45 }
    && zip(ecoutes, [4.2, 11.95, 20.0, 38.8]).allSatisfy { abs($0.debut - sec - $1) < 0.001 } && abs(ecoutes[2].fin - sec - 22.5) < 0.005,
    "· écart maximal \(ecoutes.map { decalageMax($0, depart: sec) }.max() ?? -1) valeurs sur 48 000 par seconde")
ecoutes = ecouter(inventer(duree: 20, depart: sec, trous: [(9.7, 0.2)]), chocs: [10], duree: 20, depart: sec)
verifier("son : un trou du micro ne décale pas la suite", ecoutes.count == 1 && decalageMax(ecoutes[0], depart: sec) < 5)
ecoutes = ecouter(inventer(duree: 9, depart: sec), chocs: [5, 15], duree: 20, depart: sec)
verifier("son : micro coupé en route", ecoutes.count == 1 && abs(ecoutes[0].debut - sec - 4) < 0.001)
ecoutes = ecouter(inventer(duree: 60, depart: sec), chocs: stride(from: 5, to: 50, by: 0.5).map { $0 }, duree: 60, depart: sec)
verifier("son : 45 s d'agitation, coupées en morceaux de 10 s", ecoutes.count == 5 && ecoutes.allSatisfy { $0.fin - $0.debut < 10.01 }, "· \(ecoutes.map { (($0.fin - $0.debut) * 10).rounded() / 10 })")
ecoutes = ecouter(inventer(duree: 30, depart: sec), chocs: [6, 14], duree: 30, depart: sec, doux: true)
verifier("son : petits chocs du putter", ecoutes.count == 2 && zip(ecoutes, [5.7, 13.7]).allSatisfy { abs($0.debut - sec - $1) < 0.002 })

// Trois claquements de mains, forts ou mous : le bruit arrive 4 ms après le choc
func claquer(retard: Double, force: Float = 8) -> [Double] {
    let valeurs = (0..<480_000).map { i -> Int16 in
        let t = Double(i) / cadence, d = [5.0, 6, 7.1].map { t - ($0 + retard) }.filter { $0 >= 0 }.min() ?? -1
        return Int16.random(in: -30...30, using: &hasard) + (d >= 0 && d < 0.02 ? Int16(9000 * exp(-d * 300) * sin(d * 2 * .pi * 2000)) : 0)
    }
    let sons = Sons(), nets = ChocsNets()
    nets.regler(.mains)
    sons.ajouter(.init(debut: sec, cadence: cadence, valeurs: valeurs))
    let bouge = Set([3280, 4000, 4800, 5680])                       // le premier choc, à 4,1 s, ne fait pas de bruit
    sons.garder(nets.chercher((0..<8000).map { (sec + Double($0) / 800, 0, 0, (bouge.contains($0) ? 1 + force : 1) + Float.random(in: -0.01...0.01, using: &hasard)) }))
    return sons.sortir(maintenant: sec + 10, tout: true).compactMap(\.ecart)
}
func trois(_ e: [Double], _ attendu: Double) -> Bool { e.count == 3 && e.allSatisfy { abs($0 - attendu) < 0.0005 } }
verifier("son : l'écart de trois claquements de mains", trois(claquer(retard: 0.004), 0.004) && trois(claquer(retard: -0.02), -0.02) && claquer(retard: 0.5).isEmpty)
verifier("son : trois claquements mous (0,9 g, comme le 25 décembre)", trois(claquer(retard: 0.004, force: 0.88), 0.004))

// Réécouter : une seconde avant la frappe, 0,6 après, montée au maximum
let coup = Sons.Morceau(debut: sec, cadence: cadence, valeurs: (0..<144_000).map { Int16($0 == 72_000 ? 8000 : $0 % 7) }), extrait = coup.autour(sec + 1.5)
verifier("son : réécouter un coup", abs(extrait.debut - sec - 0.5) < 1e-6 && extrait.valeurs.count == 76_800 && extrait.valeurs[48_000] == 8000
    && coup.autour(sec + 0.2).valeurs.count == 38_400 && coup.autour(sec + 99).valeurs.count == 144_000)
let joue = FichierWav.aJouer(extrait)
func j32(_ o: Int) -> UInt32 { joue.withUnsafeBytes { $0.loadUnaligned(fromByteOffset: o, as: UInt32.self) } }
verifier("son : à jouer sans fichier", joue.count == 44 + 153_600 && j32(4) == 36 + 153_600 && j32(40) == 153_600
    && joue.withUnsafeBytes { $0.loadUnaligned(fromByteOffset: 44 + 96_000, as: Int16.self) } == 32_000)

let wav = FileManager.default.temporaryDirectory.appendingPathComponent("essai-sons.wav")
try? FileManager.default.removeItem(at: wav)
var fichierWav = FichierWav(wav, cadence: 48_000)
let premierRang = try fichierWav?.ajouter([1, 2, 3])
fichierWav?.fermer()
fichierWav = FichierWav(wav, cadence: 48_000)          // la montre a redémarré : on continue le même fichier
let deuxiemeRang = try fichierWav?.ajouter([4, 5])
fichierWav?.fermer()
let ecrit = try Data(contentsOf: wav)
func n32(_ o: Int) -> UInt32 { ecrit.withUnsafeBytes { $0.loadUnaligned(fromByteOffset: o, as: UInt32.self) } }
verifier("sons.wav", premierRang == 0 && deuxiemeRang == 3 && ecrit.count == 54 && n32(4) == 46 && n32(24) == 48_000 && n32(40) == 10
    && Array(ecrit[44...]) == [1, 0, 2, 0, 3, 0, 4, 0, 5, 0])

// Compter les balles : le même geste, avec le bruit d'une balle, un bruit qui fait hésiter, celui d'un essai, ou sans micro
func juger(_ force: Double?, trou: Bool = false) -> Frappe {
    let t = 100.0, mv: [Extraits.Mouv] = (0..<200).map { (t - 0.8 + Double($0) / 200, [0, 0, 0, 1000 / 57.2958, 0, 0, 1, 0, 0]) }
    let son = force.map { f in
        Sons.Morceau(debut: t - 0.3, cadence: cadence, valeurs: (0..<17_280).map { i in
            let d = Double(i) / cadence - 0.3
            return trou && d > -0.02 && d < -0.01 ? 0 : Int16((d >= -0.2 ? f * sin(d * 2 * .pi * 1100) : 0) + (i % 2 == 0 ? 3 : -3))
        })
    }
    return Frappe(instant: t, mouvement: mv, son: son)
}
func amplitude(_ dB: Double) -> Double { pow(10, (63 + dB) / 20) }
verifier("compte : le son décide", [10, 1, -1, -5].map { juger(amplitude($0)).avis } == [.balle, .confirmer, .confirmer, .essai]
    && abs(juger(amplitude(10)).marge! - 10) < 0.3, "· marge \(juger(amplitude(10)).marge!)")
verifier("compte : la marge figée", Frappe.version == 1 && [-1.51, -1.49, 2.99, 3.01].map { Frappe.avis(niveau: 63 + $0, rotation: 1000) } == [.essai, .confirmer, .confirmer, .balle])
verifier("compte : sans micro, ou micro troué", juger(nil).avis == .muet && juger(amplitude(10), trou: true).avis == .muet)
var c = Compte()
for (t, a) in [(1.0, Frappe.Avis.balle), (2, .essai), (3, .confirmer), (4, .muet)] { c.ajouter(t, a) }
let avant = (c.total, c.aConfirmer, c.sansSon)
if case .balle(let t) = c.moins() { verifier("compte : -1 retire celle à confirmer", t == 3 && c.total == 2 && avant == (3, 1, 1)) } else { verifier("compte : -1", false) }
c.plus(); _ = c.moins(); _ = c.moins(); _ = c.moins(); _ = c.moins()
verifier("compte : jamais sous zéro", c.total == 0)
let lignes = ["h,compte,4,1.0,balle,80.1,17.1,1000", "h,compte,5,2.0,essai,50.0,-13.0,1000", "h,compte,6,3.0,confirmer,64.0,1.0,1000", "h,compte,7,4.0,muet,,,1000", "h,correction,1,4,ajoutee", "h,correction,-1,3,ajoutee", "h,correction,-1,2,3.00000"]
let relu = Compte(journal: lignes.map { $0.split(separator: ",", omittingEmptySubsequences: false) })
verifier("compte : repris d'après le journal", relu.total == 2 && relu.aConfirmer == 0 && relu.sansSon == 1)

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
        print(String(format: "  extrait %d : %.1f g, %.0f °/s, %.1f s, swing(s) %d, frappe(s) ", g.numero, g.pic, g.rotation * 57.2958, (l.accel.last?.t ?? 0) - (l.accel.first?.t ?? 0), g.swings)
            + g.balles.map { String(format: "%.1f", $0.saut) }.joined(separator: " "))
    }
    print("  \(gardes.reduce(0) { $0 + $1.swings }) swings, \(gardes.reduce(0) { $0 + $1.balles.count }) frappes")
    let sortis = gardes.map { lire($0.donnees)[0] }
    verifier("tous les chocs de la montre ressortent", lus.allSatisfy { l in l.picG < Extraits.seuilG || sortis.contains { s in s.accel.contains { $0.t == l.picT } } })
}
print(rates == 0 ? "\nTOUT EST BON" : "\n\(rates) ESSAI(S) RATÉ(S)")
exit(rates == 0 ? 0 : 1)
