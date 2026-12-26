// Dans un simulateur seulement : de faux capteurs et un faux micro, pour voir vivre l'Enregistreur sans montre.
// Rien de tout cela n'existe dans l'app posée sur une vraie montre.
// Au lancement, la variable ESSAI dit quoi faire tout seul : « ESSAI=contact:3:5 » ouvre la fiche « contact », au bloc 3, avec 5 réponses déjà données.
#if targetEnvironment(simulator)
import Foundation

final class Faux {
    private weak var enr: Enregistreur?
    private var minuterie: Timer?
    private var t = 0.0, prochain = 3.0

    /// Un geste toutes les 6 secondes : le poignet tourne vite, puis un choc, et le bruit de la balle suivi, 15 ms après, de celui du tapis.
    func demarrer(_ e: Enregistreur) {
        guard minuterie == nil else { return }
        enr = e
        e.appoint = .init(coeur: 96, cap: 214, montee: 3.2, pas: 1840)
        t = ProcessInfo.processInfo.systemUptime
        prochain = t + 3
        minuterie = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in self?.uneSeconde() }
    }

    func arreter() { minuterie?.invalidate(); minuterie = nil }

    private func uneSeconde() {
        guard let enr else { return }
        let choc = prochain < t + 1 ? prochain : nil
        enr.recevoirDuFauxMicro(.init(debut: t, cadence: 48_000, valeurs: (0..<48_000).map { i in
            let u = t + Double(i) / 48_000
            var v = Double.random(in: -60...60)
            if let c = choc, u >= c { v += 20_000 * exp(-(u - c) * 900) * sin((u - c) * 2 * .pi * 3_000) }
            if let c = choc, u >= c + 0.015 { v += 12_000 * exp(-(u - c - 0.015) * 120) * sin((u - c - 0.015) * 2 * .pi * 180) }
            return Int16(max(-32_000, min(32_000, v)))
        }))
        enr.recevoir(mouvement: (0..<200).map { i in
            let u = t + Double(i) / 200, vite = choc.map { u > $0 - 0.3 && u < $0 + 0.15 } ?? false
            return (u, [0, 0, 0, vite ? 25 : 0.2, 0, 0, 1, 0, 0])
        })
        enr.recevoir(accelerometre: (0..<800).map { i in
            let u = t + Double(i) / 800, d = choc.map { u - $0 } ?? -1
            return (u, 1, 0, d >= 0 && d < 0.02 ? 18 * Float(exp(-d * 200)) : 0)
        })
        t += 1
        if choc != nil { prochain += 6 }
    }
}
#endif
