// PROTOTYPE JETABLE (spike S1) — Tee Line sur Apple Watch.
// Cible Xcode : « TeeLineWidgetsExtension » seulement.
// Dessin de la Live Activity : écran verrouillé, île dynamique, et petite vue pour la Smart Stack de la montre.
// Style provisoire (le vrai sera choisi parmi les pistes α, β, γ du plan) : papier, encre, vermillon, chiffres à chasse fixe.
import ActivityKit
import SwiftUI
import WidgetKit

private extension Color {
    static let papier = Color(red: 0xEC / 255, green: 0xE4 / 255, blue: 0xD2 / 255)
    static let encre = Color(red: 0x2B / 255, green: 0x2A / 255, blue: 0x26 / 255)
    static let vermillon = Color(red: 0xE4 / 255, green: 0x57 / 255, blue: 0x2E / 255)
}

private func texteScore(_ s: Int) -> String { s == 0 ? "PAR" : (s > 0 ? "+\(s)" : "\(s)") }

struct TeePartieLive: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: TeePartieAttributs.self) { ctx in
            VueVerrouillee(ctx: ctx)
                .activityBackgroundTint(Color.papier)
                .activitySystemActionForegroundColor(Color.encre)
        } dynamicIsland: { ctx in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text("TROU \(ctx.state.trou)").font(.system(.headline, design: .monospaced))
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(texteScore(ctx.state.score)).font(.system(.headline, design: .monospaced))
                        .foregroundStyle(Color.vermillon)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Text("PAR \(ctx.state.par) · \(ctx.state.coups) COUPS · \(ctx.attributes.parcours.uppercased())")
                        .font(.system(.caption, design: .monospaced))
                }
            } compactLeading: {
                Text("\(ctx.state.trou)").font(.system(.body, design: .monospaced))
            } compactTrailing: {
                Text(texteScore(ctx.state.score)).font(.system(.body, design: .monospaced))
                    .foregroundStyle(Color.vermillon)
            } minimal: {
                Text("\(ctx.state.trou)").font(.system(.body, design: .monospaced))
            }
        }
        // vue dédiée à la Smart Stack de l'Apple Watch (iOS 18 / watchOS 11)
        .supplementalActivityFamilies([.small])
    }
}

/// Écran verrouillé de l'iPhone, et (famille .small) Smart Stack de la montre.
struct VueVerrouillee: View {
    let ctx: ActivityViewContext<TeePartieAttributs>
    @Environment(\.activityFamily) private var famille
    @Environment(\.isLuminanceReduced) private var lumiereReduite

    var body: some View {
        switch famille {
        case .small: montre
        default: iphone
        }
    }

    // Une ligne de tableau à filets : TROU │ PAR │ COUPS │ SCORE
    private var iphone: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(ctx.state.fin ? "\(ctx.attributes.parcours.uppercased()) · FIN" : ctx.attributes.parcours.uppercased())
                .font(.system(.caption2, design: .monospaced)).foregroundStyle(Color.encre.opacity(0.6))
            Rectangle().fill(Color.encre).frame(height: 1)
            HStack(spacing: 0) {
                case_("TROU", "\(ctx.state.trou)")
                filet
                case_("PAR", "\(ctx.state.par)")
                filet
                case_("COUPS", "\(ctx.state.coups)")
                filet
                case_("SCORE", texteScore(ctx.state.score), accent: true)
            }
            Rectangle().fill(Color.encre).frame(height: 1)
        }
        .padding(14)
        .foregroundStyle(Color.encre)
    }

    // Montre : deux lignes, un seul accent vermillon (éteint quand l'écran est en veille)
    private var montre: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text("TROU \(ctx.state.trou) · PAR \(ctx.state.par)")
                .font(.system(.headline, design: .monospaced))
            HStack {
                Text("\(ctx.state.coups) COUPS").font(.system(.caption, design: .monospaced))
                Spacer()
                Text(texteScore(ctx.state.score)).font(.system(.title3, design: .monospaced))
                    .foregroundStyle(lumiereReduite ? Color.primary.opacity(0.7) : Color.vermillon)
            }
        }
        // couleurs du système : lisibles quel que soit le fond choisi par la montre (À VÉRIFIER pendant le spike)
        .foregroundStyle(Color.primary)
    }

    private var filet: some View { Rectangle().fill(Color.encre).frame(width: 1, height: 34) }

    private func case_(_ titre: String, _ valeur: String, accent: Bool = false) -> some View {
        VStack(spacing: 2) {
            Text(titre).font(.system(.caption2, design: .monospaced)).foregroundStyle(Color.encre.opacity(0.6))
            Text(valeur).font(.system(.title2, design: .monospaced))
                .foregroundStyle(accent ? Color.vermillon : Color.encre)
        }
        .frame(maxWidth: .infinity)
    }
}
