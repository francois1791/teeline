// Des mouvements inventés, pour essayer l'app dans un simulateur, qui n'a pas de capteurs (variable ESSAI). Sert aussi à outils/essai.swift.
// Les tailles sont celles de la séance du 30 décembre. Ce sont des dessins de swing, pas de vrais swings : ils prouvent que la chaîne marche, pas que la règle est bonne.
import Foundation

enum Faux {
    typealias V = (Double, Double, Double)
    typealias Mesure = (t: Double, a: V, r: V, g: V)

    enum Geste { case swing(Double), gaucher(Double), marche, tour, ramasser, calme }

    /// Une suite de gestes à 100 mesures par seconde. « penche » : le téléphone n'est jamais droit dans une poche (degrés, autour de x puis de y).
    static func suite(_ gestes: [(Geste, Double)], penche: (Double, Double) = (12, 8), depuis: Double = 1000) -> [Mesure] {
        var m: [Mesure] = [], t = depuis, alea = SystemRandomNumberGenerator()
        let cx = cos(penche.0 * .pi / 180), sx = sin(penche.0 * .pi / 180), cy = cos(penche.1 * .pi / 180), sy = sin(penche.1 * .pi / 180)
        func tourne(_ v: V) -> V { let b: V = (v.0, cx * v.1 - sx * v.2, sx * v.1 + cx * v.2); return (cy * b.0 + sy * b.2, b.1, -sy * b.0 + cy * b.2) }
        func bosse(_ x: Double, _ centre: Double, _ large: Double) -> Double { exp(-pow((x - centre) / large, 2)) }
        for (geste, duree) in gestes {
            for i in 0..<Int(duree * 100) {
                let s = Double(i) / 100
                var haut = 0.0, couche = 0.0, secousse = 0.0        // °/s autour de la verticale (y du téléphone, tête en haut), autour de x ; g
                func swing(_ v: Double) {
                    haut = -v * 0.2 * bosse(s, 2.2, 0.35) + v * bosse(s, 3.05, 0.17) + v * 0.2 * bosse(s, 3.4, 0.2)
                    couche = v * 0.15 * bosse(s, 3.05, 0.2); secousse = 0.6 * bosse(s, 3.05, 0.12)
                }
                switch geste {
                case .swing(let v): swing(v)
                case .gaucher(let v): swing(v); haut = -haut
                case .marche: couche = 190 * sin(2 * .pi * 0.95 * s); haut = 45 * sin(2 * .pi * 0.95 * s + 1); secousse = 0.35 * abs(sin(2 * .pi * 1.9 * s)) + 0.1
                case .tour: haut = 170 * bosse(s, 2.5, 0.35)
                case .ramasser: couche = 140 * bosse(s, 1.2, 0.3) - 140 * bosse(s, 2.6, 0.3); haut = 25 * sin(3 * s)
                case .calme: break
                }
                func b(_ k: Double) -> Double { Double.random(in: -k...k, using: &alea) }
                let rad = Double.pi / 180
                m.append((t + b(0.004), tourne((b(0.01), secousse + b(0.01), b(0.01))), tourne((couche * rad + b(0.02), haut * rad + b(0.02), b(0.02))), tourne((0, -1, 0))))
                t += 0.01
            }
        }
        return m
    }

    /// Dans un simulateur : quatre swings, joués d'un coup.
    static func jouer(sur file: OperationQueue, vers: @escaping (Double, V, V, V) -> Void) {
        file.addOperation { for m in suite([(.marche, 6), (.calme, 3), (.swing(450), 8), (.swing(420), 8), (.tour, 5), (.swing(520), 8), (.swing(470), 8)]) { vers(m.t, m.a, m.r, m.g) } }
    }
}
