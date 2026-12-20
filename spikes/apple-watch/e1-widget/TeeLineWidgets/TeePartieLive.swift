// PROTOTYPE (étape É1) — Tee Line. Cible Xcode : « TeeLineWidgetsExtension » seulement.
// Le bloc de l'écran verrouillé, d'après la planche « COUP-5-sans-app » du canvas :
//   · grande partie sombre : la distance au drapeau ; un toucher marque la balle, elle se remplit 5 secondes,
//     un second toucher pendant ce temps annule ;
//   · partie verte avec le drapeau : la balle est dans le trou.
import ActivityKit
import AppIntents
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
private func rang(_ n: Int) -> String { n == 1 ? "1er" : "\(n)e" }
private func mono(_ taille: CGFloat, _ poids: Font.Weight = .medium) -> Font { .system(size: taille, weight: poids, design: .monospaced) }

/// Le drapeau de l'app : un mât et un fanion, au trait.
private struct Drapeau: Shape {
    func path(in r: CGRect) -> Path {
        let u = min(r.width, r.height) / 40
        let ox = r.midX - 20 * u, oy = r.midY - 20 * u
        var p = Path()
        p.move(to: CGPoint(x: ox + 14 * u, y: oy + 35 * u))
        p.addLine(to: CGPoint(x: ox + 14 * u, y: oy + 5 * u))
        p.addLine(to: CGPoint(x: ox + 29 * u, y: oy + 11 * u))
        p.addLine(to: CGPoint(x: ox + 14 * u, y: oy + 17 * u))
        return p
    }
}

/// Ce que le bloc doit dire, selon le moment.
private struct Lecture {
    let titre: String
    let grand: String
    let unite: String
    let note: Bool
    let debut: Date
    let fin: Date

    init(_ ctx: ActivityViewContext<TeePartieAttributs>) {
        let e = ctx.state
        let enNote = e.phase == "note" && !ctx.isStale && (e.noteFin ?? .distantPast) > Date()
        note = enNote
        debut = e.noteDebut ?? Date()
        fin = e.noteFin ?? Date()
        if e.fin {
            titre = "PARTIE FINIE · \(e.trousJoues) TROUS"; grand = texteScore(e.score); unite = ""
        } else if e.phase == "trou" {
            titre = "TROU \(e.trou) · \(e.coups) COUPS · \(texteScore(e.score))"
            grand = e.trousJoues >= ctx.attributes.nbTrous ? "FIN" : "SUIVANT"; unite = "›"
        } else {
            titre = enNote ? "\(rang(e.coups)) COUP NOTÉ · TOUCHER : ANNULER"
                           : (e.coups == 0 ? "TROU \(e.trou) · MARQUER LA BALLE" : "TROU \(e.trou) · \(e.coups) · MARQUER LA BALLE")
            grand = e.distance.map { "\($0)" } ?? "—"; unite = e.distance == nil ? "" : "m"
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
                    Text("TROU \(ctx.state.trou)").font(mono(13)).foregroundStyle(Color.gris)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(texteScore(ctx.state.score)).font(mono(13)).foregroundStyle(Color.gris)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    HStack(spacing: 8) {
                        Button(intent: MarquerBalleIntent()) {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(l.titre).font(mono(10)).foregroundStyle(Color.gris).lineLimit(1).minimumScaleFactor(0.7)
                                Text(l.grand + (l.unite.isEmpty ? "" : " " + l.unite))
                                    .font(.system(size: 30, weight: .medium)).foregroundStyle(Color.papier)
                            }
                            .frame(maxWidth: .infinity, alignment: .leading)
                        }
                        .buttonStyle(.plain)
                        Button(intent: FinirTrouIntent()) {
                            Drapeau().stroke(Color.papier, style: StrokeStyle(lineWidth: 1.6, lineCap: .round, lineJoin: .round))
                                .frame(width: 30, height: 30).padding(10).background(Color.vert)
                        }
                        .buttonStyle(.plain)
                    }
                }
            } compactLeading: {
                Text("\(ctx.state.trou)").font(mono(14)).foregroundStyle(Color.gris)
            } compactTrailing: {
                Text(ctx.state.distance.map { "\($0)" } ?? "—").font(mono(14)).foregroundStyle(Color.papier)
            } minimal: {
                Text(ctx.state.distance.map { "\($0)" } ?? "\(ctx.state.trou)").font(mono(12))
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

    private func sombre(_ l: Lecture, grand: CGFloat) -> some View {
        ZStack(alignment: .leading) {
            if l.note {
                // la partie sombre se remplit pendant les 5 secondes où l'on peut annuler
                ProgressView(timerInterval: min(l.debut, l.fin)...l.fin, countsDown: false, label: { EmptyView() }, currentValueLabel: { EmptyView() })
                    .progressViewStyle(.linear)
                    .tint(Color.papier.opacity(0.22))
                    .scaleEffect(x: 1, y: 60, anchor: .center)
            }
            VStack(alignment: .leading, spacing: 2) {
                Text(l.titre).font(mono(11)).tracking(1.2).foregroundStyle(Color.gris).lineLimit(1).minimumScaleFactor(0.6)
                HStack(alignment: .firstTextBaseline, spacing: 5) {
                    Text(l.grand).font(.system(size: grand, weight: .medium)).foregroundStyle(Color.papier)
                        .lineLimit(1).minimumScaleFactor(0.5)
                    Text(l.unite).font(.system(size: grand * 0.4, weight: .light)).foregroundStyle(Color.gris)
                }
            }
            .padding(.horizontal, 16).padding(.vertical, 12)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .background(Color.encre)
        .clipped()
    }

    private func iphone(_ l: Lecture) -> some View {
        HStack(spacing: 0) {
            Button(intent: MarquerBalleIntent()) { sombre(l, grand: 46) }
                .buttonStyle(.plain)
            Button(intent: FinirTrouIntent()) {
                ZStack {
                    Color.vert.opacity(ctx.state.phase == "trou" || ctx.state.fin ? 0.35 : 1)
                    Drapeau().stroke(Color.papier, style: StrokeStyle(lineWidth: 1.6, lineCap: .round, lineJoin: .round))
                        .frame(width: 34, height: 34)
                }
                .frame(width: 78)
                .frame(maxHeight: .infinity)
            }
            .buttonStyle(.plain)
        }
        .frame(height: 92)
    }

    private func montre(_ l: Lecture) -> some View {
        Button(intent: MarquerBalleIntent()) {
            VStack(alignment: .leading, spacing: 1) {
                Text(l.titre).font(mono(10)).foregroundStyle(.secondary).lineLimit(1).minimumScaleFactor(0.5)
                HStack(alignment: .firstTextBaseline, spacing: 4) {
                    Text(l.grand).font(.system(size: 30, weight: .medium)).foregroundStyle(.primary)
                    Text(l.unite).font(.system(size: 13)).foregroundStyle(.secondary)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .buttonStyle(.plain)
    }
}
