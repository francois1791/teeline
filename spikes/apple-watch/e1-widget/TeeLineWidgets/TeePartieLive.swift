// PROTOTYPE (étape É1) — Tee Line. Cible Xcode : « TeeLineWidgetsExtension » seulement.
// Le bloc de l'écran verrouillé, d'après la planche « WIDGET-choix » du canvas (bloc 3, vent en mots, île C).
// Il informe seulement : distance au drapeau, coups, vent. Aucun bouton : le toucher ouvre Tee Line.
import ActivityKit
import CoreText
import SwiftUI
import UIKit
import WidgetKit

private extension Color {
    static let fond = Color(red: 0x2B / 255, green: 0x2A / 255, blue: 0x26 / 255)
    static let texte = Color(red: 0xF3 / 255, green: 0xEF / 255, blue: 0xE4 / 255)
    static let second = Color(red: 0xB9 / 255, green: 0xB2 / 255, blue: 0xA2 / 255)
}

/// IBM Plex Mono Medium, livrée avec l'extension (licence SIL OFL). Si elle manque, la police à chasse fixe du système.
private enum Plex {
    static let nom = "IBMPlexMono-Medm"
    static let prete: Bool = {
        if let u = Bundle.main.url(forResource: "IBMPlexMono-Medium", withExtension: "ttf") {
            CTFontManagerRegisterFontsForURL(u as CFURL, .process, nil)
        }
        return UIFont(name: nom, size: 12) != nil
    }()
}

private func plex(_ taille: CGFloat) -> Font {
    Plex.prete ? .custom(Plex.nom, fixedSize: taille) : .system(size: taille, weight: .medium, design: .monospaced)
}

/// Ce que le bloc doit dire.
private struct Lecture {
    let distance: String    // « 237 » ou « — »
    let unite: String       // « m » ou rien
    let coups: String
    let vent: String        // « 12 » ou « — »
    let ventUnite: String   // « KM/H » ou rien
    let ventNom: String     // « VENT DE FACE », … ou « VENT »

    init(_ ctx: ActivityViewContext<TeePartieAttributs>) {
        let e = ctx.state
        // au-delà de 999 m, on n'est pas sur le trou : un tiret, jamais un chiffre faux
        let d = e.distance.flatMap { $0 <= 999 ? $0 : nil }
        distance = d.map { "\($0)" } ?? "—"
        unite = d == nil ? "" : "m"
        coups = "\(e.coups)"
        if let v = e.ventVitesse, let s = e.ventSens {
            vent = "\(v)"; ventUnite = "KM/H"
            ventNom = "VENT DE " + (s == "DROITE" || s == "GAUCHE" || s == "DOS" || s == "FACE" ? s : "FACE")
        } else {
            vent = "—"; ventUnite = ""; ventNom = "VENT"
        }
    }
}

private struct Libelle: View {
    let t: String
    var body: some View {
        Text(t).font(plex(9)).tracking(9 * 0.18).foregroundStyle(Color.second).lineLimit(1).minimumScaleFactor(0.7)
    }
}

/// Le bloc : la distance à gauche, un filet, les coups et le vent à droite.
private struct Contenu: View {
    let l: Lecture

    var body: some View {
        GeometryReader { g in
            HStack(alignment: .center, spacing: 0) {
                VStack(alignment: .leading, spacing: 6) {
                    HStack(alignment: .firstTextBaseline, spacing: 5) {
                        Text(l.distance).font(plex(52)).tracking(-52 * 0.03).foregroundStyle(Color.texte)
                            .lineLimit(1).minimumScaleFactor(0.6)
                        Text(l.unite).font(plex(17)).foregroundStyle(Color.second)
                    }
                    Libelle(t: "AU DRAPEAU")
                }
                .frame(width: max(0, g.size.width * 0.61 - 20), alignment: .leading)
                .padding(.leading, 20)

                Rectangle().fill(Color.texte.opacity(0.28)).frame(width: 1)

                VStack(alignment: .leading, spacing: 3) {
                    Text(l.coups).font(plex(22)).foregroundStyle(Color.texte)
                    Libelle(t: "COUPS")
                    Spacer(minLength: 4)
                    HStack(alignment: .firstTextBaseline, spacing: 4) {
                        Text(l.vent).font(plex(22)).foregroundStyle(Color.texte)
                        Text(l.ventUnite).font(plex(9)).tracking(9 * 0.1).foregroundStyle(Color.second)
                    }
                    Libelle(t: l.ventNom)
                }
                .padding(.leading, 16).padding(.trailing, 8)
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .padding(.vertical, 16)
        }
        .frame(height: 112)
    }
}

struct TeePartieLive: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: TeePartieAttributs.self) { ctx in
            Contenu(l: Lecture(ctx))
                .activityBackgroundTint(Color.fond)
                .activitySystemActionForegroundColor(Color.texte)
        } dynamicIsland: { ctx in
            let l = Lecture(ctx)
            return DynamicIsland {
                // dépliée : le même bloc, sur le noir de l'île
                DynamicIslandExpandedRegion(.bottom) {
                    Contenu(l: l)
                }
            } compactLeading: {
                // le nombre de coups dans un petit rond au trait fin
                Text(l.coups).font(plex(11)).foregroundStyle(Color.texte)
                    .frame(width: 18, height: 18)
                    .overlay(Circle().stroke(Color.texte, lineWidth: 1))
            } compactTrailing: {
                HStack(alignment: .firstTextBaseline, spacing: 3) {
                    Text(l.distance).font(plex(14)).foregroundStyle(Color.texte)
                    Text(l.unite).font(plex(9)).foregroundStyle(Color.second)
                }
            } minimal: {
                Text(l.distance).font(plex(12)).foregroundStyle(Color.texte).minimumScaleFactor(0.6)
            }
        }
    }
}
