// PROTOTYPE (étape É1) — Tee Line. Cible Xcode : « TeeLineWidgetsExtension » seulement.
// Le bloc de l'écran verrouillé : il informe seulement (distance au drapeau, coups, vent).
// Aucun bouton : le toucher ouvre Tee Line. Mêmes couleurs que l'app (encre, papier).
import ActivityKit
import SwiftUI
import WidgetKit

private extension Color {
    static let papier = Color(red: 0xEC / 255, green: 0xE4 / 255, blue: 0xD2 / 255)
    static let encre = Color(red: 0x2B / 255, green: 0x2A / 255, blue: 0x26 / 255)
    static let gris = Color(red: 0xC9 / 255, green: 0xC1 / 255, blue: 0xAF / 255)
    static let vert = Color(red: 0x3F / 255, green: 0x6B / 255, blue: 0x3A / 255)
    static let vermillon = Color(red: 0xE4 / 255, green: 0x57 / 255, blue: 0x2E / 255)
}

private func texteScore(_ s: Int) -> String { s == 0 ? "PAR" : (s > 0 ? "+\(s)" : "\(s)") }
private func mono(_ taille: CGFloat, _ poids: Font.Weight = .medium) -> Font { .system(size: taille, weight: poids, design: .monospaced) }

/// Ce que le bloc doit dire, selon le moment.
private struct Lecture {
    let titre: String
    let grand: String
    let unite: String
    let coups: String
    let vent: String

    init(_ ctx: ActivityViewContext<TeePartieAttributs>) {
        let e = ctx.state
        vent = (e.vent ?? "").uppercased()
        if e.fin {
            titre = "PARTIE FINIE · \(e.trousJoues) TROUS"; grand = texteScore(e.score); unite = ""; coups = ""
        } else if e.phase == "trou" {
            titre = "TROU \(e.trou) FINI · PAR \(e.par)"; grand = "\(e.coups)"; unite = e.coups > 1 ? "coups" : "coup"
            coups = texteScore(e.score)
        } else {
            titre = "TROU \(e.trou) · PAR \(e.par)"
            // au-delà de 999 m, on n'est pas sur le trou : pas de distance
            let d = e.distance.flatMap { $0 <= 999 ? $0 : nil }
            grand = d.map { "\($0)" } ?? "—"; unite = d == nil ? "" : "m"
            coups = e.coups == 0 ? "DÉPART" : (e.coups == 1 ? "1 COUP" : "\(e.coups) COUPS")
        }
    }
}

struct TeePartieLive: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: TeePartieAttributs.self) { ctx in
            Bloc(ctx: ctx)
                .activityBackgroundTint(Color.encre)
                .activitySystemActionForegroundColor(Color.papier)
        } dynamicIsland: { ctx in
            let l = Lecture(ctx)
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text(l.titre).font(mono(11)).foregroundStyle(Color.gris).lineLimit(1).minimumScaleFactor(0.6)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(l.coups).font(mono(11)).foregroundStyle(Color.gris)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    HStack(alignment: .firstTextBaseline, spacing: 5) {
                        Text(l.grand).font(.system(size: 34, weight: .medium)).foregroundStyle(Color.papier)
                        Text(l.unite).font(.system(size: 15, weight: .light)).foregroundStyle(Color.gris)
                        Spacer()
                        Text(l.vent).font(mono(11)).foregroundStyle(Color.gris)
                    }
                }
            } compactLeading: {
                Text("\(ctx.state.trou)").font(mono(14)).foregroundStyle(Color.gris)
            } compactTrailing: {
                Text(l.grand).font(mono(14)).foregroundStyle(Color.papier)
            } minimal: {
                Text(l.grand).font(mono(12))
            }
        }
        .supplementalActivityFamilies([.small])
    }
}

/// Écran verrouillé de l'iPhone, et (famille .small) pile de widgets de la montre.
struct Bloc: View {
    let ctx: ActivityViewContext<TeePartieAttributs>
    @Environment(\.activityFamily) private var famille

    var body: some View {
        let l = Lecture(ctx)
        switch famille {
        case .small: montre(l)
        default: iphone(l)
        }
    }

    private func iphone(_ l: Lecture) -> some View {
        HStack(alignment: .center, spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                Text(l.titre).font(mono(11)).tracking(1.2).foregroundStyle(Color.gris).lineLimit(1).minimumScaleFactor(0.6)
                HStack(alignment: .firstTextBaseline, spacing: 5) {
                    Text(l.grand).font(.system(size: 46, weight: .medium)).foregroundStyle(Color.papier)
                        .lineLimit(1).minimumScaleFactor(0.5)
                    Text(l.unite).font(.system(size: 18, weight: .light)).foregroundStyle(Color.gris)
                }
            }
            Spacer(minLength: 8)
            VStack(alignment: .trailing, spacing: 8) {
                Text(l.coups).font(mono(13, .semibold)).tracking(1.2).foregroundStyle(Color.papier)
                if !l.vent.isEmpty {
                    Text(l.vent).font(mono(11)).tracking(0.8).foregroundStyle(Color.gris).lineLimit(1).minimumScaleFactor(0.6)
                }
            }
        }
        .padding(.horizontal, 16).padding(.vertical, 12)
        .frame(maxWidth: .infinity, minHeight: 92, alignment: .leading)
    }

    private func montre(_ l: Lecture) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(l.titre + (l.coups.isEmpty ? "" : " · " + l.coups)).font(mono(10)).foregroundStyle(.secondary)
                .lineLimit(1).minimumScaleFactor(0.5)
            HStack(alignment: .firstTextBaseline, spacing: 4) {
                Text(l.grand).font(.system(size: 30, weight: .medium)).foregroundStyle(.primary)
                Text(l.unite).font(.system(size: 13)).foregroundStyle(.secondary)
                Spacer()
                Text(l.vent).font(mono(9)).foregroundStyle(.secondary).lineLimit(1).minimumScaleFactor(0.5)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}
