// Reconnaître un swing avec le téléphone dans la poche avant. RÈGLE 0 : écrite d'après des études du bassin, jamais réglée sur de vrais swings.
// Tout est enregistré en continu à côté (Enregistrement.swift) : la règle se rejoue et se corrige après coup, avec outils/comparer.py, qui en a la copie.
// Rien de l'iPhone n'est utilisé ici : le même fichier s'essaie sur n'importe quel ordinateur (outils/essai.swift).
//
// L'idée : le bassin tourne autour de la verticale, d'abord dans un sens (montée), puis d'un coup dans l'autre (descente).
// Marcher balance la jambe d'avant en arrière, donc autour d'un axe couché. Se retourner fait tourner dans un seul sens.
import Foundation

struct Regle {
    static let version = 0
    static let vitesse = 110.0       // °/s autour de la verticale, à dépasser dans la descente (bassin des pros : environ 415 au plus vite)
    static let descente = 35.0       // degrés tournés pendant les 0,7 s qui entourent le plus vite
    static let montee = 12.0         // degrés tournés dans l'autre sens, dans les 1,6 s d'avant
    static let calme = 0.22          // g : agitation permise juste avant la montée (en marchant, la poche dépasse)
    static let repos = 3.0           // secondes entre deux swings

    struct Swing { let t: Double, vitesse: Double, descente: Double, montee: Double, agitation: Double }

    private struct Point { let t: Double, w: Double, a2: Double }
    private var points: [Point] = []
    private var lisse = 0.0, dernierT = 0.0, dernier = -Double.infinity

    /// Une mesure : instant (s), accélération propre (g), rotation (rad/s), gravité (g). Rend un swing environ 0,5 s après sa vitesse la plus haute.
    mutating func ajouter(t: Double, acc: (Double, Double, Double), rot: (Double, Double, Double), grav: (Double, Double, Double)) -> Swing? {
        let n = (grav.0 * grav.0 + grav.1 * grav.1 + grav.2 * grav.2).squareRoot()
        guard n > 0.5 else { return nil }
        if t - dernierT > 0.5 || t < dernierT { points = []; lisse = 0 }   // un trou dans les mesures : on repart de zéro
        dernierT = t
        // autour de la verticale, vers le haut : positif = sens inverse des aiguilles d'une montre, vu de dessus (la descente d'un droitier)
        let w = -(rot.0 * grav.0 + rot.1 * grav.1 + rot.2 * grav.2) / n * 180 / .pi
        lisse += 0.3 * (w - lisse)
        points.append(Point(t: t, w: lisse, a2: acc.0 * acc.0 + acc.1 * acc.1 + acc.2 * acc.2))
        if points.count > 800, let i = points.firstIndex(where: { $0.t >= t - 5 }), i > 200 { points.removeFirst(i) }

        // le candidat est la mesure d'il y a 0,5 s, si c'est la plus rapide à une demi-seconde près
        guard let k = points.lastIndex(where: { $0.t <= t - 0.5 }) else { return nil }
        let p = points[k], v = abs(p.w)
        guard v >= Regle.vitesse, p.t - dernier >= Regle.repos else { return nil }
        let debut = p.t - 0.5
        for q in points[k...] where abs(q.w) > v { return nil }
        for q in points[..<k].reversed() { if q.t < debut { break }; if abs(q.w) >= v { return nil } }

        let sens = p.w > 0 ? 1.0 : -1.0
        var tourne = 0.0, arme = 0.0, somme = 0.0, nb = 0.0
        for i in 1..<points.count {
            let q = points[i], dt = min(q.t - points[i - 1].t, 0.05), d = q.t - p.t
            if d >= -0.35, d <= 0.35, q.w * sens > 0 { tourne += q.w * sens * dt }
            if d >= -1.6, d < 0, q.w * sens < 0 { arme -= q.w * sens * dt }
            if d >= -2.8, d < -1.4 { somme += q.a2; nb += 1 }
        }
        let agitation = nb > 0 ? (somme / nb).squareRoot() : 0
        guard tourne >= Regle.descente, arme >= Regle.montee, agitation <= Regle.calme else { return nil }
        dernier = p.t
        return Swing(t: p.t, vitesse: v * sens, descente: tourne, montee: arme, agitation: agitation)
    }
}
