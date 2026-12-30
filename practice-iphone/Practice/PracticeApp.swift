import SwiftUI

@main
struct PracticeApp: App {
    @StateObject private var e = Enregistrement()
    var body: some Scene { WindowGroup { Ecran(e: e).preferredColorScheme(.light).task { await essayer() } } }

    /// Dans un simulateur : ESSAI = l'écran à photographier (repos, enCours, fin, liste).
    @MainActor private func essayer() async {
        guard let ou = ProcessInfo.processInfo.environment["ESSAI"], ou != "repos" else { return }
        e.commencer(); try? await Task.sleep(for: .seconds(2)); if ou == "enCours" { return }
        e.terminer(); try? await Task.sleep(for: .seconds(1)); if ou == "fin" { return }
        e.corriger(1); e.valider()
    }
}

private extension Color {
    static let papier = Color(red: 0.925, green: 0.894, blue: 0.824), encre = Color(red: 0.12, green: 0.14, blue: 0.13)
}

struct Ecran: View {
    @ObservedObject var e: Enregistrement
    @State private var pret = false     // « Terminer » est à la place de « Commencer » : un double appui a arrêté une séance au bout d'une seconde, le 30 décembre

    var body: some View {
        VStack(spacing: 0) {
            switch e.etape {
            case .repos: repos
            case .enCours: enCours
            case .fin: fin
            }
        }
        .padding(.horizontal, 24).padding(.bottom, 16)
        .frame(maxWidth: 480, maxHeight: .infinity).frame(maxWidth: .infinity)
        .foregroundStyle(Color.encre).tint(.encre).background(Color.papier.ignoresSafeArea())
    }

    // MARK: Avant

    private var repos: some View {
        VStack(alignment: .leading, spacing: 28) {
            Text("Practice").font(.largeTitle.weight(.semibold)).padding(.top, 24)
            VStack(alignment: .leading, spacing: 12) {
                Text("Poche").font(.headline)
                Picker("Avant ou arrière", selection: $e.cote) { Text("Avant").tag("avant"); Text("Arrière").tag("arriere") }.pickerStyle(.segmented)
                Picker("Gauche ou droite", selection: $e.poche) { Text("Gauche").tag("gauche"); Text("Droite").tag("droite") }.pickerStyle(.segmented)
            }
            if let p = e.probleme { Text(p).font(.callout).foregroundStyle(.red) }
            if e.seances.isEmpty { Spacer() } else {
                ScrollView {
                    VStack(spacing: 0) {
                        ForEach(e.seances) { s in
                            ShareLink(items: ["journal.csv", "mouvement.bin"].map { s.dossier.appendingPathComponent($0) }) {
                                HStack {
                                    Text(s.date.formatted(.dateTime.locale(Locale(identifier: "fr_FR")).weekday(.wide).day().month(.wide).hour().minute()))
                                    Spacer(); Image(systemName: "square.and.arrow.up")
                                }.frame(minHeight: 48).contentShape(Rectangle())
                            }
                            Divider()
                        }
                    }
                }
            }
            bouton("Commencer") { e.commencer() }
        }
    }

    // MARK: Pendant

    private var enCours: some View {
        VStack(spacing: 8) {
            Spacer()
            nombre(e.swings)
            Text(e.swings > 1 ? "swings" : "swing").font(.title3)
            Text(e.debut, style: .timer).font(.body.monospacedDigit()).opacity(0.6).padding(.top, 12)
            Spacer()
            if let p = e.probleme { Text(p).font(.callout).foregroundStyle(.red) }
            Text("Verrouille l'iPhone et mets-le dans ta poche \(e.cote == "avant" ? "avant" : "arrière") \(e.poche).").font(.callout).multilineTextAlignment(.center).padding(.bottom, 20)
            bouton("Terminer") { e.terminer() }.disabled(!pret).opacity(pret ? 1 : 0.3)
        }
        .task(id: e.debut) { pret = false; try? await Task.sleep(for: .seconds(4)); pret = true }
    }

    // MARK: Après

    private var fin: some View {
        VStack(spacing: 8) {
            Spacer()
            Text("Combien de balles as-tu tapées ?").font(.title3.weight(.semibold)).multilineTextAlignment(.center)
            HStack(spacing: 24) {
                rond("minus", "Une de moins") { e.corriger(-1) }
                nombre(e.balles).frame(minWidth: 150)
                rond("plus", "Une de plus") { e.corriger(1) }
            }
            Text("L'iPhone a compté \(e.swings) \(e.swings > 1 ? "swings" : "swing").").font(.callout).opacity(0.6)
            if e.coupure >= 1 { Text("Capteurs coupés pendant \(Int(e.coupure)) s.").font(.callout).foregroundStyle(.red) }
            Spacer()
            bouton("Enregistrer") { e.valider() }
        }
    }

    // MARK: Pièces

    private func nombre(_ n: Int) -> some View {
        Text("\(n)").font(.system(size: 96, weight: .semibold)).monospacedDigit().lineLimit(1).minimumScaleFactor(0.5).contentTransition(.numericText())
    }
    private func bouton(_ titre: String, _ action: @escaping () -> Void) -> some View {
        Button(action: action) { Text(titre).font(.headline).foregroundStyle(Color.papier).frame(maxWidth: .infinity, minHeight: 54).background(Color.encre, in: Capsule()) }
    }
    private func rond(_ image: String, _ nom: String, _ action: @escaping () -> Void) -> some View {
        Button(action: action) { Image(systemName: image).font(.title2.weight(.semibold)).frame(width: 56, height: 56).overlay(Circle().stroke(Color.encre, lineWidth: 1.5)) }
            .buttonRepeatBehavior(.enabled).accessibilityLabel(nom)
    }
}
