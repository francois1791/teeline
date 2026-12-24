// Ce que l'Enregistreur garde du micro : le son autour de chaque choc net, et rien d'autre.
// Entre deux coups, le son s'efface tout seul au bout de 20 secondes : les conversations ne sont pas gardées.
// Rien de la montre n'est utilisé ici : le même fichier se rejoue sur un Mac ou sous Linux (TeeLineMontre-Reglages/essai).
import Foundation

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

    /// Gestes doux (putt, petites approches) : des chocs trente fois plus petits, et moins de son autour, car il y en a davantage.
    func regler(doux: Bool) {
        verrou.lock(); defer { verrou.unlock() }
        (seuil, fois, avant, apres) = doux ? (0.05, 12, 0.3, 0.4) : (1.5, 8, 1.0, 0.6)
    }

    /// Les instants à écouter dans ce lot, chacun avec le début et la fin du son à garder.
    func chercher(_ lot: [Extraits.Accel]) -> [(debut: Double, fin: Double)] {
        verrou.lock(); defer { verrou.unlock() }
        var trouves: [(debut: Double, fin: Double)] = []
        for a in lot {
            defer { derniere = a }
            guard let p = derniere, a.t > p.t, a.t - p.t < 0.05 else { continue }
            let x = a.x - p.x, y = a.y - p.y, z = a.z - p.z
            let saut = (x * x + y * y + z * z).squareRoot()
            if saut >= seuil, saut >= fois * bruit { trouves.append((a.t - avant, a.t + apres)) }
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
        var fin: Double { debut + Double(valeurs.count) / cadence }
        var plusFort: Int { valeurs.reduce(0) { max($0, abs(Int($1))) } }
    }

    static let memoire = 20.0      // secondes
    static let dureeMax = 10.0     // un morceau plus long est coupé là, et le suivant reprend au même endroit
    static let trou = 0.002        // en dessous, un écart d'horloge entre deux envois du micro n'est pas un trou

    private let verrou = NSLock()
    private var recents: [Morceau] = []
    private var voulus: [(debut: Double, fin: Double)] = []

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

    /// Demande de garder le son d'un moment à un autre. Deux moments qui se touchent n'en font qu'un.
    func garder(_ moments: [(debut: Double, fin: Double)]) {
        verrou.lock(); defer { verrou.unlock() }
        for m in moments {
            guard var d = voulus.last, m.debut <= d.fin else { voulus.append(m); continue }
            d.fin = max(d.fin, m.fin)
            if d.fin - d.debut > Sons.dureeMax {
                let coupe = d.debut + Sons.dureeMax
                voulus[voulus.count - 1] = (d.debut, coupe)
                voulus.append((coupe, d.fin))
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
            if let m = couper(v.debut, v.fin) { prets.append(m) }
        }
        return prets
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
            func n32(_ v: Int) -> Data { withUnsafeBytes(of: UInt32(v).littleEndian) { Data($0) } }
            func n16(_ v: Int) -> Data { withUnsafeBytes(of: UInt16(v).littleEndian) { Data($0) } }
            var d = Data("RIFF".utf8); d += n32(36); d += Data("WAVEfmt ".utf8)
            d += n32(16); d += n16(1); d += n16(1); d += n32(cadence); d += n32(cadence * 2); d += n16(2); d += n16(16)
            d += Data("data".utf8); d += n32(0)
            guard FileManager.default.createFile(atPath: url.path, contents: d) else { return nil }
        }
        guard let f = try? FileHandle(forUpdating: url), let taille = try? f.seekToEnd() else { return nil }
        fichier = f
        nombre = max(0, Int(taille) - FichierWav.entete) / 2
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
