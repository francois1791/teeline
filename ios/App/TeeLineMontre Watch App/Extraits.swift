// Ce que l'Enregistreur garde des capteurs rapides : un extrait autour de chaque choc.
// Règle : aucun choc ne peut en cacher un autre. Prendre la montre, lever le club ou taper le sol ouvre un extrait,
// et le vrai coup qui suit le prolonge ou en ouvre un autre, toujours avec 2,5 s avant et 1,5 s après.
// Pour les gestes trop doux (petite approche, putt), « toutGarder » enregistre sans attendre de choc, par morceaux de 10 s bout à bout.
// Rien de la montre n'est utilisé ici : le même fichier se rejoue sur un Mac avec de vraies mesures (TeeLineMontre-Reglages/essai).
import Foundation

final class Extraits {
    typealias Accel = (t: Double, x: Float, y: Float, z: Float)   // g
    typealias Mouv = (t: Double, v: [Float])                      // accélération propre xyz (g), rotation xyz (rad/s), gravité xyz (g)

    static let seuilG: Float = 3             // on garde tout choc de plus de 3 g (les petites approches sont douces)
    static let avant = 2.5                   // secondes gardées avant le premier choc : la montée entière, même lente
    static let apres = 1.5                   // secondes gardées après le dernier choc (la fin du geste comprise)
    static let dureeMax = 10.0               // un extrait plus long est coupé là
    static let rotationSwing: Float = 10.5   // rad/s (600 °/s). Un swing y reste plus de 0,35 s, prendre la montre ou secouer la main moins de 0,15 s
    static let dureeSwing = 40               // mesures de mouvement au-dessus, à 200 par seconde : 0,2 s

    static let sautBalle: Float = 2.9        // g entre deux mesures qui se suivent : au-dessus, bras en bas et poignet encore rapide, le club a touché quelque chose

    struct Garde {
        let numero: Int, pic: Float, retard: Double, rotation: Float, swings: Int, continu: Bool, donnees: Data
        let balles: [(t: Double, saut: Float)]   // les frappes dedans (un tapis bien touché compte aussi)
        let decalage: Double                     // heure Unix = instant de la mesure + decalage
        let mouvement: [Mouv]                    // pour juger ces frappes (Compte.swift)
    }
    private struct Ouvert { var debut: Double, fin: Double, picT: Double, picG: Float, dernierT: Double, dernierG: Float, continu = false }

    private let verrou = NSLock()            // les deux flux arrivent chacun sur leur fil
    private var accel: [Accel] = []
    private var mouv: [Mouv] = []
    private var ouvert: Ouvert?              // un choc vient d'arriver : l'extrait est en cours
    private var finis: [Ouvert] = []         // extraits fermés, qui attendent la fin des mesures de mouvement
    private var continu = false
    private var numero = 0
    private var decalage = 0.0               // heure Unix = instant de la mesure + decalage
    private var derniereBalle = -Double.infinity   // une frappe peut être dans deux extraits qui se chevauchent : elle compte une fois

    /// Séance neuve.
    func remettreAZero() {
        verrou.lock(); defer { verrou.unlock() }
        accel = []; mouv = []; ouvert = nil; finis = []; numero = 0; continu = false; derniereBalle = -.infinity
    }

    /// Enregistrer sans attendre un choc, ou revenir aux extraits autour des chocs.
    func toutGarder(_ oui: Bool) {
        verrou.lock(); defer { verrou.unlock() }
        continu = oui
    }

    /// Les capteurs repartent de zéro : les mesures d'avant ne se mélangent pas aux nouvelles. Appeler « sortir(tout: true) » avant.
    func vider() {
        verrou.lock(); defer { verrou.unlock() }
        accel = []; mouv = []; ouvert = nil; finis = []
    }

    func ajouter(mouvement lot: [Mouv]) {
        verrou.lock(); defer { verrou.unlock() }
        mouv.append(contentsOf: lot)
    }

    func ajouter(accelerometre lot: [Accel], heure: Double = Date().timeIntervalSince1970) {
        verrou.lock(); defer { verrou.unlock() }
        for a in lot {
            accel.append(a)
            let g = (a.x * a.x + a.y * a.y + a.z * a.z).squareRoot()
            if continu {
                var e = ouvert ?? Extraits.morceau(depuis: a.t - Extraits.avant, a.t, g)
                e.fin = .infinity; e.continu = true
                if g > e.picG { e.picT = a.t; e.picG = g }
                ouvert = e
                if a.t - e.debut >= Extraits.dureeMax {   // le morceau suivant reprend sur la même mesure : aucun trou
                    e.fin = a.t; finis.append(e)
                    ouvert = Extraits.morceau(depuis: a.t, a.t, g)
                }
                continue
            }
            if var e = ouvert, e.fin == .infinity {       // on ne garde plus tout : le morceau en cours finit 1,5 s plus tard
                e.fin = a.t + Extraits.apres; ouvert = e
            }
            if g >= Extraits.seuilG {
                var e = ouvert ?? Ouvert(debut: a.t - Extraits.avant, fin: 0, picT: a.t, picG: g, dernierT: a.t, dernierG: g)
                e.fin = a.t + Extraits.apres; e.dernierT = a.t; e.dernierG = g
                if g > e.picG { e.picT = a.t; e.picG = g }
                ouvert = e
            }
            guard var e = ouvert else { continue }
            if a.t >= e.fin {
                finis.append(e); ouvert = nil
            } else if a.t - e.debut >= Extraits.dureeMax {
                if e.continu {
                    ouvert = Extraits.morceau(depuis: a.t, a.t, g, jusqua: e.fin)
                } else {
                    // coupé en pleine agitation : le suivant reprend 4 secondes plus tôt, pour qu'un coup tombé juste avant la coupure y soit entier
                    ouvert = Ouvert(debut: a.t - Extraits.avant - Extraits.apres, fin: e.fin,
                                    picT: e.dernierT, picG: e.dernierG, dernierT: e.dernierT, dernierG: e.dernierG)
                }
                e.fin = a.t
                finis.append(e)
            }
        }
        if let t = lot.last?.t { decalage = heure - t }
    }

    private static func morceau(depuis debut: Double, _ t: Double, _ g: Float, jusqua fin: Double = .infinity) -> Ouvert {
        Ouvert(debut: debut, fin: fin, picT: t, picG: g, dernierT: t, dernierG: g, continu: true)
    }

    /// Les extraits fermés dont le mouvement est arrivé jusqu'au bout (au plus 3 secondes d'attente). Le reste est oublié.
    /// « tout » : à l'arrêt ou avant une relance des capteurs, sans rien attendre, extrait en cours compris.
    func sortir(tout: Bool = false) -> [Garde] {
        verrou.lock(); defer { verrou.unlock() }
        if tout, let e = ouvert { finis.append(e); ouvert = nil }
        let tA = accel.last?.t ?? 0, tM = mouv.last?.t ?? 0
        var gardes: [Garde] = []
        while let e = finis.first, tout || tM >= e.fin || tA >= e.fin + 3 {
            finis.removeFirst()
            numero += 1
            gardes.append(emballer(e))
        }
        // on garde 5 secondes, et tout ce que demande un extrait pas encore sorti
        let garde = min(tA - 5, ouvert?.debut ?? .infinity, finis.first?.debut ?? .infinity)
        if let i = accel.firstIndex(where: { $0.t >= garde }), i > 1600 { accel.removeFirst(i) }
        if let i = mouv.firstIndex(where: { $0.t >= garde }), i > 400 { mouv.removeFirst(i) }
        return gardes
    }

    /// Un extrait dans capteurs.bin (petit-boutiste) :
    /// « TLW1 », numéro (UInt32), heure Unix du plus grand choc (Float64), son instant (Float64, horloge des capteurs), sa force en g (Float32),
    /// nA (UInt32), nM (UInt32), puis nA × [t Float64, x y z Float32] et nM × [t Float64, 9 Float32 :
    /// accélération propre xyz, vitesse de rotation xyz, gravité xyz].
    private func emballer(_ e: Ouvert) -> Garde {
        let a = accel.filter { $0.t >= e.debut && $0.t <= e.fin }
        let m = mouv.filter { $0.t >= e.debut && $0.t <= e.fin }
        let heure = e.picT + decalage
        var d = Data("TLW1".utf8)
        func ecrire<T>(_ v: T) { withUnsafeBytes(of: v) { d.append(contentsOf: $0) } }
        ecrire(UInt32(numero)); ecrire(heure); ecrire(e.picT); ecrire(e.picG)
        ecrire(UInt32(a.count)); ecrire(UInt32(m.count))
        for s in a { ecrire(s.t); ecrire(s.x); ecrire(s.y); ecrire(s.z) }
        for s in m { ecrire(s.t); for f in s.v { ecrire(f) } }

        // deux swings séparés par plus de 1,5 s de calme comptent pour deux
        var rotation: Float = 0, swings = 0, vite = 0, dernier = -Double.infinity
        for s in m {
            let r = (s.v[3] * s.v[3] + s.v[4] * s.v[4] + s.v[5] * s.v[5]).squareRoot()
            rotation = max(rotation, r)
            guard r >= Extraits.rotationSwing else { continue }
            if s.t - dernier > 1.5 { vite = 0 }
            vite += 1; dernier = s.t
            if vite == Extraits.dureeSwing { swings += 1 }
        }
        return Garde(numero: numero, pic: e.picG, retard: Date().timeIntervalSince1970 - heure, rotation: rotation, swings: swings, continu: e.continu,
                     donnees: d, balles: frappes(a, m), decalage: decalage, mouvement: m)
    }

    /// Les frappes d'un extrait. Règle trouvée sur la séance du 24 décembre : 124 balles sur 125, et 2 swings à vide sur 16 (le tapis, sans doute).
    /// Deux mesures qui se suivent s'écartent de plus de 2,9 g, le bras pend (gravité x > 0,7) et le poignet a dépassé 250 °/s depuis moins de 0,4 s.
    private func frappes(_ a: [Accel], _ m: [Mouv]) -> [(t: Double, saut: Float)] {
        guard a.count > 1, !m.isEmpty else { return [] }
        var trouvees: [(t: Double, saut: Float)] = [], k = 0, rapide = -Double.infinity
        for (p, s) in zip(a, a.dropFirst()) {
            while k < m.count, m[k].t <= s.t {
                let v = m[k].v
                if (v[3] * v[3] + v[4] * v[4] + v[5] * v[5]).squareRoot() > 4.363 { rapide = m[k].t }
                k += 1
            }
            let x = s.x - p.x, y = s.y - p.y, z = s.z - p.z, saut = (x * x + y * y + z * z).squareRoot()
            guard saut >= Extraits.sautBalle, s.t - p.t < 0.05, s.t - rapide < 0.4, m[max(0, k - 1)].v[6] > 0.7 else { continue }
            if let d = trouvees.last, s.t - d.t < 1.5 {
                if saut > d.saut { trouvees[trouvees.count - 1] = (d.t, saut) }   // même frappe : l'instant du premier contact, la force du plus grand saut
            } else {
                trouvees.append((s.t, saut))
            }
        }
        trouvees.removeAll { $0.t - derniereBalle < 1.5 }
        derniereBalle = trouvees.last?.t ?? derniereBalle
        return trouvees
    }
}
