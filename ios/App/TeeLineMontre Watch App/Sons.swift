// Ce que l'Enregistreur garde du micro : le son autour de chaque choc net, et rien d'autre.
// Entre deux coups, le son s'efface tout seul au bout de 20 secondes : les conversations ne sont pas gardées.
// Rien de la montre n'est utilisé ici : le même fichier se rejoue sur un Mac ou sous Linux (TeeLineMontre-Reglages/essai).
import Foundation

/// Un moment à garder : le ou les chocs, et le son autour, en secondes, à l'horloge des capteurs.
struct Moment { var chocs: [Double], debut: Double, fin: Double }

/// Cherche les chocs nets dans l'accéléromètre : deux mesures qui se suivent (1,25 ms) et qui n'ont plus rien à voir.
/// Une balle, un tapis, des mains qui claquent. Un geste rapide, lui, monte en douceur.
/// Au repos, deux mesures qui se suivent diffèrent de 0,004 g (séance du 24 décembre) : un petit choc de putter se voit donc aussi.
final class ChocsNets {
    private(set) var seuil: Float = 1.5     // saut minimal, en g
    private(set) var fois: Float = 8        // et combien de fois plus que ce qui se passait juste avant
    private(set) var avant = 1.0            // secondes de son gardées avant le choc : la descente du club et l'air qu'il fend
    private(set) var apres = 0.6            // et après : la balle, le tapis, l'écho

    private let verrou = NSLock()
    private var derniere: Extraits.Accel?
    private var bruit: Float = 0.004

    enum Attente { case frappe, mains, doux }
    /// Une frappe fait sauter l'accéléromètre de 4 g et plus. Des mains qui claquent, de 0,9 à 2 g (essai du 25 décembre).
    /// Un geste doux, putt ou petite approche, trente fois moins qu'une frappe. Là, et pour les mains, moins de son autour : ils se suivent de plus près.
    func regler(_ quoi: Attente) {
        verrou.lock(); defer { verrou.unlock() }
        switch quoi {
        case .frappe: (seuil, fois, avant, apres) = (1.5, 8, 1.0, 0.6)
        case .mains: (seuil, fois, avant, apres) = (0.3, 12, 0.3, 0.4)
        case .doux: (seuil, fois, avant, apres) = (0.05, 12, 0.3, 0.4)
        }
    }

    /// Les moments à écouter dans ce lot.
    func chercher(_ lot: [Extraits.Accel]) -> [Moment] {
        verrou.lock(); defer { verrou.unlock() }
        var trouves: [Moment] = []
        for a in lot {
            defer { derniere = a }
            guard let p = derniere, a.t > p.t, a.t - p.t < 0.05 else { continue }
            let x = a.x - p.x, y = a.y - p.y, z = a.z - p.z
            let saut = (x * x + y * y + z * z).squareRoot()
            if saut >= seuil, saut >= fois * bruit { trouves.append(Moment(chocs: [a.t], debut: a.t - avant, fin: a.t + apres)) }
            bruit = max(0.002, bruit + (min(saut, 4 * bruit) - bruit) / 200)   // un quart de seconde de mémoire
        }
        return trouves
    }
}

/// Les 20 dernières secondes du micro, et les morceaux qu'on lui a demandé de garder.
final class Sons {
    struct Morceau {
        let debut: Double          // instant de la première valeur, en secondes, même horloge que les capteurs
        let cadence: Double        // valeurs par seconde
        let valeurs: [Int16]
        var chocs: [Double] = []   // les chocs que les capteurs ont vus dans un morceau gardé
        var fin: Double { debut + Double(valeurs.count) / cadence }
        var plusFort: Int { valeurs.reduce(0) { max($0, abs(Int($1))) } }

        /// Une seconde avant cet instant, 0,6 seconde après : ce qu'on réécoute d'un coup.
        func autour(_ t: Double) -> Morceau {
            let i = max(0, Int((t - 1 - debut) * cadence)), j = min(valeurs.count, Int((t + 0.6 - debut) * cadence))
            return i < j ? Morceau(debut: debut + Double(i) / cadence, cadence: cadence, valeurs: Array(valeurs[i..<j]), chocs: chocs) : self
        }

        /// Secondes entre un choc et son bruit (la valeur du milieu s'il y en a plusieurs) : presque rien quand le micro et les capteurs sont à la même heure.
        var ecart: Double? {
            let tous = chocs.compactMap(ecart).sorted()
            return tous.isEmpty ? nil : tous[tous.count / 2]
        }

        /// Le bruit est cherché à moins d'un quart de seconde du choc.
        private func ecart(de choc: Double) -> Double? {
            let milieu = Int((choc - debut) * cadence), quart = Int(cadence / 4), i = max(1, milieu - quart), j = min(valeurs.count, milieu + quart)
            guard j - i > 1000 else { return nil }
            let sauts = (i..<j).map { abs(Int(valeurs[$0]) - Int(valeurs[$0 - 1])) }, fort = sauts.max()!
            guard fort > 20 * (sauts.reduce(0, +) / sauts.count + 1) || fort > 10_000, let k = sauts.firstIndex(where: { $0 > fort / 3 }) else { return nil }
            return debut + Double(i + k) / cadence - choc
        }
    }

    static let memoire = 20.0      // secondes
    static let dureeMax = 10.0     // un morceau plus long est coupé là, et le suivant reprend au même endroit
    static let trou = 0.002        // en dessous, un écart d'horloge entre deux envois du micro n'est pas un trou

    private let verrou = NSLock()
    private var recents: [Morceau] = []
    private var voulus: [Moment] = []

    func remettreAZero() {
        verrou.lock(); defer { verrou.unlock() }
        recents = []; voulus = []
    }

    /// Ce que le micro vient de donner.
    func ajouter(_ m: Morceau) {
        guard m.cadence > 0, !m.valeurs.isEmpty else { return }
        verrou.lock(); defer { verrou.unlock() }
        recents.append(m)
        let limite = min(m.fin - Sons.memoire, voulus.first?.debut ?? .infinity)
        while let p = recents.first, p.fin < limite || p.fin < m.fin - 2 * Sons.memoire { recents.removeFirst() }
    }

    /// Demande de garder le son de ces moments. Deux moments qui se touchent n'en font qu'un.
    func garder(_ moments: [Moment]) {
        verrou.lock(); defer { verrou.unlock() }
        for m in moments {
            guard var d = voulus.last, m.debut <= d.fin else { voulus.append(m); continue }
            d.fin = max(d.fin, m.fin)
            if let c = m.chocs.first, c - (d.chocs.last ?? -.infinity) > 0.3 { d.chocs.append(c) }
            if d.fin - d.debut > Sons.dureeMax {
                let coupe = d.debut + Sons.dureeMax
                voulus[voulus.count - 1].fin = coupe
                voulus.append(Moment(chocs: m.chocs, debut: coupe, fin: d.fin))
            } else {
                voulus[voulus.count - 1] = d
            }
        }
    }

    /// Les morceaux complets. « maintenant » : l'instant des derniers capteurs. On attend une seconde de plus, le temps de savoir si un autre choc
    /// prolonge le morceau ; et si le micro ne le finit pas, il est rendu tel quel au bout de 4 secondes. « tout » : à l'arrêt, sans rien attendre.
    func sortir(maintenant: Double, tout: Bool = false) -> [Morceau] {
        verrou.lock(); defer { verrou.unlock() }
        var prets: [Morceau] = []
        while let v = voulus.first, tout || maintenant > v.fin + 4 || (maintenant > v.fin + 1 && (recents.last?.fin ?? 0) >= v.fin) {
            voulus.removeFirst()
            if var m = couper(v.debut, v.fin) { m.chocs = v.chocs; prets.append(m) }
        }
        return prets
    }

    /// Le son entre deux instants, sans rien garder dans un fichier. « complet » : le micro a fini de le donner.
    func entre(_ debut: Double, _ fin: Double) -> (son: Morceau?, complet: Bool) {
        verrou.lock(); defer { verrou.unlock() }
        return (couper(debut, fin), (recents.last?.fin ?? 0) >= fin)
    }

    private func couper(_ debut: Double, _ fin: Double) -> Morceau? {
        var depart = 0.0, cadence = 0.0, valeurs: [Int16] = []
        for m in recents where m.fin > debut && m.debut < fin {
            var i = max(0, Int(((debut - m.debut) * m.cadence).rounded(.up)))
            let j = min(m.valeurs.count, Int(((fin - m.debut) * m.cadence).rounded(.up)))
            guard i < j else { continue }
            if valeurs.isEmpty {
                depart = m.debut + Double(i) / m.cadence; cadence = m.cadence
            } else {
                guard m.cadence == cadence else { break }       // le micro a changé de réglage en route
                let ecart = m.debut + Double(i) / cadence - (depart + Double(valeurs.count) / cadence)
                if ecart > Sons.trou {                           // un silence à la place de ce qui manque : les instants restent justes
                    valeurs.append(contentsOf: [Int16](repeating: 0, count: Int((ecart * cadence).rounded())))
                } else if ecart < -Sons.trou {
                    i += Int((-ecart * cadence).rounded())
                    guard i < j else { continue }
                }
            }
            valeurs.append(contentsOf: m.valeurs[i..<j])
        }
        return valeurs.isEmpty ? nil : Morceau(debut: depart, cadence: cadence, valeurs: valeurs)
    }
}

/// sons.wav : tous les morceaux bout à bout (16 bits, une voie). Il s'écoute tel quel dans l'app Fichiers de l'iPhone.
/// journal.csv dit d'où vient chaque morceau : rang de sa première valeur dans le fichier, nombre de valeurs, instant.
final class FichierWav {
    private let fichier: FileHandle
    private(set) var nombre: Int            // valeurs déjà écrites
    static let entete = 44

    init?(_ url: URL, cadence: Int) {
        if !FileManager.default.fileExists(atPath: url.path) {
            guard FileManager.default.createFile(atPath: url.path, contents: FichierWav.tete(cadence: cadence, octets: 0)) else { return nil }
        }
        guard let f = try? FileHandle(forUpdating: url), let taille = try? f.seekToEnd() else { return nil }
        fichier = f
        nombre = max(0, Int(taille) - FichierWav.entete) / 2
    }

    private static func tete(cadence: Int, octets: Int) -> Data {
        func n32(_ v: Int) -> Data { withUnsafeBytes(of: UInt32(v).littleEndian) { Data($0) } }
        func n16(_ v: Int) -> Data { withUnsafeBytes(of: UInt16(v).littleEndian) { Data($0) } }
        var d = Data("RIFF".utf8); d += n32(36 + octets); d += Data("WAVEfmt ".utf8)
        d += n32(16); d += n16(1); d += n16(1); d += n32(cadence); d += n32(cadence * 2); d += n16(2); d += n16(16)
        d += Data("data".utf8); d += n32(octets)
        return d
    }

    /// Un morceau à jouer tout de suite, sans passer par un fichier. Le plus fort est monté au maximum : sinon, un clac doux ne s'entendrait pas.
    static func aJouer(_ m: Sons.Morceau) -> Data {
        let gain = 32_000 / Double(max(1, m.plusFort))
        let valeurs = m.valeurs.map { Int16(Double($0) * gain) }
        return tete(cadence: Int(m.cadence), octets: valeurs.count * 2) + valeurs.withUnsafeBytes { Data($0) }
    }

    /// Rend le rang de la première valeur ajoutée. Les deux tailles de l'en-tête sont remises à jour à chaque fois : le fichier est toujours lisible.
    func ajouter(_ valeurs: [Int16]) throws -> Int {
        let rang = nombre
        try fichier.seek(toOffset: UInt64(FichierWav.entete + rang * 2))
        try fichier.write(contentsOf: valeurs.withUnsafeBytes { Data($0) })
        nombre += valeurs.count
        for (place, taille) in [(4, 36 + nombre * 2), (40, nombre * 2)] {
            try fichier.seek(toOffset: UInt64(place))
            try fichier.write(contentsOf: withUnsafeBytes(of: UInt32(taille).littleEndian) { Data($0) })
        }
        return rang
    }

    func fermer() { try? fichier.close() }
}
