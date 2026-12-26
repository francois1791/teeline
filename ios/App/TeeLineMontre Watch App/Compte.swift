// Le nombre de balles d'une séance.
// La montre propose une frappe (Extraits.swift, règle inchangée), le son décide : balle, ou swing d'essai.
// Rien de la montre n'est utilisé ici : le même fichier se rejoue sur un Mac ou sous Linux, avec de vraies séances (TeeLineMontre-Reglages/essai).
// RÈGLES FIGÉES le 26 décembre 2026. Tout changement est une nouvelle version : l'écrire dans « version », qui part dans le journal.
import Foundation

struct Frappe {
    enum Avis: String { case balle, confirmer, essai, muet }   // muet : pas de son, la règle du poignet compte seule

    let instant: Double          // horloge des capteurs
    let rotation: Double         // la plus rapide des 0,4 s d'avant (°/s)
    let niveau: Double?          // force du bruit (dB, par rapport à un pas du convertisseur) ; rien : pas de son
    let avis: Avis

    var compte: Bool { avis != .essai }
    var marge: Double? { niveau.map { $0 - Frappe.seuil(rotation) } }

    static let version = 1
    static let autour = 0.05                 // secondes de son écoutées avant et après le choc
    // Le doute. Réglé sur 67 balles et 9 essais du 26 décembre : la balle la plus sourde est à +1,7 dB du seuil, l'essai le plus bruyant à −1,7.
    // Plus bas que −1,5, des essais connus seraient comptés ; jusqu'à +3, les deux balles les plus sourdes demandent confirmation.
    static let douteDessous = 1.5, douteDessus = 3.0

    static func seuil(_ rotation: Double) -> Double { 63 + 10 * log10(max(rotation, 1) / 1000) }

    static func avis(niveau: Double?, rotation: Double) -> Avis {
        guard let niveau else { return .muet }
        let m = niveau - seuil(rotation)
        return m < -douteDessous ? .essai : m < douteDessus ? .confirmer : .balle
    }

    /// Le son qu'il faut pour juger une frappe : un peu plus que ce qu'on mesure, le temps que les filtres s'installent.
    static func fenetre(_ t: Double) -> (debut: Double, fin: Double) { (t - 0.3, t + 0.06) }

    init(instant t: Double, mouvement m: [Extraits.Mouv], son: Sons.Morceau?) {
        instant = t
        var plus = 0.0
        for s in m where s.t >= t - 0.4 && s.t < t { plus = max(plus, Frappe.vitesse(s)) }
        rotation = plus
        let ecoute = son.flatMap { Ecoute($0, choc: t) }
        niveau = ecoute?.niveau
        avis = Frappe.avis(niveau: niveau, rotation: plus)
    }

    private static func vitesse(_ s: Extraits.Mouv) -> Double {
        Double((s.v[3] * s.v[3] + s.v[4] * s.v[4] + s.v[5] * s.v[5]).squareRoot()) * 57.2958
    }
}

/// Ce qu'on entend autour d'un choc.
struct Ecoute {
    let niveau: Double

    /// Rien si le son manque, même en partie : un trou du micro, ou un micro ouvert qui ne donne que des zéros.
    init?(_ s: Sons.Morceau, choc t: Double) {
        let hz = s.cadence, c = Int((t - s.debut) * hz), d = Int(Frappe.autour * hz)
        guard hz >= 16_000, c - d >= Int(0.02 * hz), c + d <= s.valeurs.count else { return nil }
        var zeros = 0, pire = 0
        for v in s.valeurs[(c - d)..<(c + d)] { zeros = v == 0 ? zeros + 1 : 0; pire = max(pire, zeros) }
        guard Double(pire) < Sons.trou * hz else { return nil }

        // La force : entre 300 et 4 000 Hz.
        var bas = Filtre(passeHaut: 300, hz), haut = Filtre(passeBas: 4000, hz), fort = 0.0
        for (i, v) in s.valeurs.enumerated() {
            let y = haut.passer(bas.passer(Double(v)))
            if i >= c - d, i < c + d { fort = max(fort, abs(y)) }
        }
        niveau = 20 * log10(fort + 1)
    }
}

/// Un filtre de Butterworth d'ordre 2.
struct Filtre {
    private let b0: Double, b1: Double, b2: Double, a1: Double, a2: Double
    private var z1 = 0.0, z2 = 0.0

    init(passeHaut f: Double, _ hz: Double) { self.init(f, hz, haut: true) }
    init(passeBas f: Double, _ hz: Double) { self.init(f, hz, haut: false) }

    private init(_ f: Double, _ hz: Double, haut: Bool) {
        let q = 0.5.squareRoot(), k = tan(.pi * f / hz), n = 1 / (1 + k / q + k * k)
        b0 = haut ? n : k * k * n; b1 = haut ? -2 * n : 2 * b0; b2 = b0
        a1 = 2 * (k * k - 1) * n; a2 = (1 - k / q + k * k) * n
    }

    mutating func passer(_ x: Double) -> Double {
        let y = b0 * x + z1
        z1 = b1 * x - a1 * y + z2; z2 = b2 * x - a2 * y
        return y
    }
}

/// Le nombre de balles d'une séance, avec les corrections du joueur.
struct Compte {
    private(set) var balles: [(instant: Double, avis: Frappe.Avis)] = []
    private(set) var ajoutees = 0
    var total: Int { balles.count + ajoutees }
    var aConfirmer: Int { balles.filter { $0.avis == .confirmer }.count }
    var sansSon: Int { balles.filter { $0.avis == .muet }.count }

    mutating func ajouter(_ instant: Double, _ avis: Frappe.Avis) {
        if avis != .essai { balles.append((instant, avis)) }
    }

    /// +1 : une balle que la montre n'a pas vue.
    mutating func plus() { ajoutees += 1 }

    /// −1 : une balle en trop. Un +1 est d'abord repris ; sinon c'est la dernière « à confirmer », sinon la dernière comptée. Rend son instant.
    enum Retrait { case rien, ajoutee, balle(Double) }
    mutating func moins() -> Retrait {
        if ajoutees > 0 { ajoutees -= 1; return .ajoutee }
        guard let i = balles.lastIndex(where: { $0.avis == .confirmer }) ?? balles.indices.last else { return .rien }
        return .balle(balles.remove(at: i).instant)
    }

    /// Le compte d'une séance reprise, d'après son journal (heure, genre, valeurs).
    init(journal: [[Substring]] = []) {
        for l in journal where l.count > 4 {
            if l[1] == "compte", let t = Double(l[3]), let avis = Frappe.Avis(rawValue: String(l[4])) { ajouter(t, avis) }
            if l[1] == "correction" { if l[2] == "1" { plus() } else { _ = moins() } }
        }
    }
}
