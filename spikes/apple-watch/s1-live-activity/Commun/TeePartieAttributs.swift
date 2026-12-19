// PROTOTYPE JETABLE (spike S1) — Tee Line sur Apple Watch.
// Ce fichier appartient à DEUX cibles Xcode : « App » et « TeeLineWidgetsExtension ».
// Il décrit ce que la Live Activity affiche : les données fixes (le parcours) et celles qui changent (le trou, les coups…).
import ActivityKit
import Foundation

@available(iOS 16.2, *)
struct TeePartieAttributs: ActivityAttributes {
    /// Ce qui change pendant la partie (≈ 60 octets ; Apple limite le tout à 4 Ko).
    struct ContentState: Codable, Hashable {
        var trou: Int        // numéro du trou joué
        var par: Int         // par de ce trou
        var coups: Int       // coups joués sur ce trou (pénalités comprises, drops non)
        var score: Int       // total des trous finis par rapport au par (−2, 0, +5…)
        var trousJoues: Int  // nombre de trous finis
        var fin: Bool        // partie terminée
    }

    /// Ce qui ne change pas pendant la partie.
    var partie: String     // identifiant de la partie (G.id dans l'app)
    var parcours: String   // « Le Phare »
    var nbTrous: Int       // 9 ou 18
}
