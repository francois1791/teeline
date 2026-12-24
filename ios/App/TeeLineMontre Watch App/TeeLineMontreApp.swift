// PROTOTYPE JETABLE (spike S2) — Tee Line sur Apple Watch.
// Cible Xcode : l'appli montre « TeeLineMontre Watch App ».
// Ce n'est PAS l'appli finale : c'est un outil de mesure (« l'Enregistreur »).
import SwiftUI
import WatchKit

@main
struct TeeLineMontreApp: App {
    @StateObject private var enr = Enregistreur()
    var body: some Scene {
        WindowGroup {
            EcranEnregistreur().environmentObject(enr)
        }
    }
}

extension Color {
    static let tee = Color(red: 0.886, green: 0.314, blue: 0.165)
    static let gris = Color(white: 0.2), discret = Color(white: 0.13), stop = Color(red: 0.42, green: 0.08, blue: 0.08)
}

/// Écran de l'outil de mesure. Ce ne sont pas les écrans de l'app : ceux-là seront choisis sur planches.
/// Une seule règle : ce qu'il faut faire et les boutons de réponse tiennent sans faire défiler. Le reste (capteurs, batterie) est plus bas.
struct EcranEnregistreur: View {
    @EnvironmentObject var enr: Enregistreur
    @State private var confirmer = false
    private let marge: CGFloat = 4      // l'écran est arrondi : rien ne touche le bord

    var body: some View {
        ScrollViewReader { defile in
            ScrollView {
                VStack(alignment: .leading, spacing: 5) {
                    if enr.enCours { enMarche.id("haut") } else { accueil }
                }
                .padding(.horizontal, marge)
            }
            .onChange(of: enr.bloc) { withAnimation { defile.scrollTo("haut", anchor: .top) } }
        }
        .confirmationDialog("Arrêter l'enregistrement ?", isPresented: $confirmer) {
            Button("Arrêter et envoyer", role: .destructive) { enr.arreter() }
            Button("Continuer", role: .cancel) {}
        }
    }

    // MARK: Avant de commencer

    @ViewBuilder private var accueil: some View {
        Text("ENREGISTREUR").font(.system(size: 15, weight: .semibold, design: .monospaced))
        if !enr.message.isEmpty {
            Text(enr.message).font(.footnote).foregroundStyle(.secondary)
        }
        titre("AU GOLF, AVEC LE SON")
        ForEach(Seance.auGolf, id: \.self) { depart($0) }
        titre("AU GOLF, SANS LE SON")
        depart(.practice)
        depart(.libre)
        titre("CHEZ TOI, AVEC LE SON")
        depart(.putt)
        Button("Renvoyer les fichiers") { enr.renvoyerTout() }.buttonStyle(Plein(fond: .discret, hauteur: 36, taille: 14)).padding(.top, 8)
        ligne("À ENVOYER", "\(enr.aEnvoyer)")
    }

    private func depart(_ s: Seance) -> some View {
        Button { enr.demarrer(s) } label: {
            HStack(spacing: 2) {      // tous les titres à la même taille : « Centre de la face » tient juste sur la petite montre
                Text(s.titre).font(.system(size: 15, weight: .medium)).lineLimit(1).minimumScaleFactor(0.8)
                Spacer(minLength: 2)
                if enr.dejaFaite(s) { Image(systemName: "checkmark").font(.system(size: 13, weight: .bold)).foregroundStyle(Color.tee) }
                else if s.minutes > 0 { Text("\(s.minutes) min").font(.system(size: 10, design: .monospaced)).foregroundStyle(.secondary) }
            }
            .padding(.horizontal, 6)
        }
        .buttonStyle(Plein(fond: .gris))
    }

    private func titre(_ t: String) -> some View {
        Text(t).font(.system(size: 11, design: .monospaced)).foregroundStyle(.secondary).padding(.top, 6)
    }

    // MARK: Pendant la séance

    @ViewBuilder private var enMarche: some View {
        let nombre = enr.seance.fiche.count, but = enr.seance.bloc(enr.bloc)?.but ?? 0, faites = enr.notes[enr.bloc, default: 0]
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text(nombre == 0 ? "EN MARCHE" : enr.bloc > nombre ? "FINI" : "BLOC \(enr.bloc)/\(nombre)")
                Spacer()
                if but > 0 { Text("\(faites)/\(but)").foregroundStyle(.primary) }
                else if let d = enr.debut { Text(d, style: .timer).multilineTextAlignment(.trailing).frame(width: 78, alignment: .trailing) }
            }
            .font(.system(size: 12, weight: .medium, design: .monospaced)).foregroundStyle(.secondary)
            if but > 0 { Avancee(faites: faites, but: but) }

            if enr.alerteCapteurs {
                Text("CAPTEURS ARRÊTÉS · LES SWINGS NE SONT PAS ENREGISTRÉS")
                    .font(.system(size: 12, weight: .bold, design: .monospaced))
                    .foregroundStyle(.white).padding(6).frame(maxWidth: .infinity).background(Color.red)
            }

            if let b = enr.seance.bloc(enr.bloc) {
                consigne(b)
            } else if nombre > 0 {
                Text("Fiche finie, bravo").font(.system(size: 20, weight: .semibold))
                Text("\(compte(enr.notes.values.reduce(0, +), "réponse")), \(compte(enr.sonsGardes, "son"))").font(.system(size: 14)).foregroundStyle(.secondary)
                Button("Arrêter et envoyer") { enr.arreter() }.buttonStyle(Plein(fond: .tee))
            } else {
                green
            }
        }

        etat
        if enr.bloc > 1 { Button("Revenir au bloc \(enr.bloc - 1)") { enr.changerDeBloc(-1) }.buttonStyle(Plein(fond: .discret, hauteur: 36, taille: 14)) }
        Button("Arrêter") { confirmer = true }.buttonStyle(Plein(fond: .stop))
    }

    /// Ce qu'il faut faire, puis la question. Quand toutes les balles ont leur réponse, le bouton du bloc suivant prend la place des réponses.
    @ViewBuilder private func consigne(_ b: Bloc) -> some View {
        let faites = enr.notes[enr.bloc, default: 0], fini = b.but > 0 && faites >= b.but
        Text(b.club).font(.system(size: 21, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.7)
        if !fini {
            Text(b.quoi).font(.system(size: 15)).lineLimit(b.but > 0 ? 2 : 4).minimumScaleFactor(0.8)
            if let p = b.prochaine(faites) { Text(p).font(.system(size: 15, weight: .semibold)).foregroundStyle(Color.tee).lineLimit(1).minimumScaleFactor(0.8) }
        }
        if b.reponses.isEmpty {
            if b.calage { calage } else { Text(b.combien).font(.system(size: 16, weight: .semibold)).foregroundStyle(Color.tee) }
            Button("Bloc suivant") { enr.changerDeBloc(1) }.buttonStyle(Plein(fond: .tee))
        } else {
            Text(fini ? "C'est tout pour ce bloc" : b.question).font(.system(size: 13)).foregroundStyle(.secondary)
            if fini {
                Button("Bloc suivant") { enr.changerDeBloc(1) }.buttonStyle(Plein(fond: .tee))
            } else {
                HStack(spacing: 4) {
                    ForEach(b.reponses.indices, id: \.self) { i in
                        Button(b.reponses[i]) { enr.repondre(i) }
                            .buttonStyle(Plein(fond: enr.dernierChoix == i ? .tee : .gris, taille: taille(b.reponses)))
                    }
                }
            }
            HStack(spacing: 4) {
                if faites > 0 { Button("Effacer") { enr.effacerLaReponse() }.buttonStyle(Plein(fond: .discret, hauteur: 32, taille: 13)) }
                if !fini { Button("Bloc suivant") { enr.changerDeBloc(1) }.buttonStyle(Plein(fond: .discret, hauteur: 32, taille: 13)) }
            }
        }
    }

    /// La même taille pour toutes les réponses d'une ligne : celle que permet la plus longue.
    private func taille(_ reponses: [String]) -> CGFloat {
        let n = CGFloat(reponses.count), place = (WKInterfaceDevice.current().screenBounds.width - 2 * marge - 4 * (n - 1)) / n - 8
        return min(17, place / (0.6 * CGFloat(max(2, reponses.map(\.count).max() ?? 2))))
    }

    private func compte(_ n: Int, _ mot: String) -> String { "\(n) \(mot)\(n > 1 ? "s" : "")" }

    /// Après les claquements de mains : le son et les capteurs sont-ils à la même heure ?
    @ViewBuilder private var calage: some View {
        Group {
            switch enr.son {
            case .ecoute:
                switch enr.calage {
                case .attend: Text("J'écoute…")
                case .rien: Text("Je n'ai rien entendu, recommence")
                case .ecart(let ms): Text(abs(ms) < 50 ? "Son bien calé, continue" : "Son décalé de \(ms) ms, continue quand même")
                }
            case .refuse: Text("Micro refusé : la suite marche sans le son")
            case .coupe: Text("Micro coupé : relance-le plus bas")
            case .sans: EmptyView()
            }
        }
        .font(.system(size: 14)).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
    }

    /// Sans fiche : sur le parcours, un bouton pour garder aussi les putts.
    @ViewBuilder private var green: some View {
        if let fin = enr.greenJusqua {
            Text("Je garde tes putts").font(.system(size: 20, weight: .semibold))
            HStack { Text("Encore"); Text(fin, style: .timer) }.font(.system(size: 14)).foregroundStyle(.secondary)
            Button("Fini de putter") { enr.finirDePutter() }.buttonStyle(Plein(fond: .tee))
        } else {
            Button("Je putte") { enr.putter() }.buttonStyle(Plein(fond: .tee))
            Text("Touche-le en arrivant sur le green : les putts sont trop doux pour être gardés sans ça.")
                .font(.system(size: 12)).foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
        }
    }

    /// L'état de la mesure : à lire si on doute, jamais nécessaire pour jouer.
    @ViewBuilder private var etat: some View {
        let toutGarder = enr.seance.toutGarder(enr.bloc) || enr.greenJusqua != nil
        if toutGarder {
            HStack {
                Text("ENREGISTRE").foregroundStyle(.secondary)
                Spacer()
                Text(enr.debutBloc, style: .timer).multilineTextAlignment(.trailing).frame(width: 60, alignment: .trailing)
            }
            .font(.system(size: 11, design: .monospaced)).padding(.top, 4)
        }
        if enr.seance == .libre { ligne("SWINGS", "\(enr.swings)") }
        if enr.seance != .green && enr.seance != .putt { ligne("FRAPPES VUES", "\(enr.vues[enr.bloc, default: 0])") }
        switch enr.son {
        case .sans: EmptyView()
        case .ecoute: ligne("SONS GARDÉS", "\(enr.sonsGardes)")
        case .refuse: ligne("SON", "refusé")
        case .coupe:
            ligne("SON", "coupé")
            Button("Relancer le son") { enr.relancerLeSon() }.buttonStyle(Plein(fond: .gris, hauteur: 36, taille: 14))
        }
        ligne("CAPTEURS", enr.capteurs)
        if enr.seance.gps { ligne("GPS", enr.points == 0 ? "—" : "\(enr.points) pts · ±\(Int(enr.precision)) m") }
        ligne("BATTERIE", enr.batterie < 0 ? "—" : "\(enr.batterie) %")
        if !enr.message.isEmpty {
            Text(enr.message).font(.footnote).foregroundStyle(.secondary)
        }
    }

    private func ligne(_ titre: String, _ valeur: String) -> some View {
        HStack {
            Text(titre).font(.system(size: 11, design: .monospaced)).foregroundStyle(.secondary)
            Spacer()
            Text(valeur).font(.system(size: 13, weight: .medium, design: .monospaced))
        }
    }
}

/// Un point par balle, sur un trait : combien sont faites, combien il en reste.
struct Avancee: View {
    let faites: Int, but: Int
    var body: some View {
        ZStack {
            Rectangle().fill(Color(white: 0.3)).frame(height: 1)
            HStack(spacing: 0) {
                ForEach(0..<max(but, faites), id: \.self) { i in
                    Circle().fill(i < faites ? Color.tee : .black)
                        .overlay(Circle().stroke(i < faites ? Color.tee : Color(white: 0.45), lineWidth: 1))
                        .frame(width: 7, height: 7).frame(maxWidth: .infinity)
                }
            }
        }
        .frame(height: 9)
        .accessibilityLabel("\(faites) sur \(but)")
    }
}

/// Un bouton plein, plus bas que ceux de watchOS, pour que trois réponses tiennent sur une ligne.
struct Plein: ButtonStyle {
    let fond: Color
    var hauteur: CGFloat = 42, taille: CGFloat = 16
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(size: taille, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.6)
            .padding(.horizontal, 2)
            .frame(maxWidth: .infinity, minHeight: hauteur)
            .background(fond, in: RoundedRectangle(cornerRadius: 11))
            .foregroundStyle(.white)
            .opacity(configuration.isPressed ? 0.6 : 1)
    }
}
