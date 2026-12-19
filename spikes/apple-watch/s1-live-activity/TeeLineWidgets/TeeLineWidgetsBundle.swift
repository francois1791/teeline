// PROTOTYPE JETABLE (spike S1) — Tee Line sur Apple Watch.
// Cible Xcode : « TeeLineWidgetsExtension » seulement.
// Point d'entrée de l'extension : pour l'instant, seulement la Live Activity de la partie.
import SwiftUI
import WidgetKit

@main
struct TeeLineWidgetsBundle: WidgetBundle {
    var body: some Widget {
        TeePartieLive()
    }
}
