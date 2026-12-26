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
        titre("AU GOLF")
        ForEach(Seance.auGolf, id: \.self) { depart($0) }
        titre("SUR LE PARCOURS")
        depart(.libre)
        titre("CHEZ TOI")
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
        let nombre = enr.seance.fiche.count, but = enr.ici?.but ?? 0, faites = enr.rangs[enr.bloc]?.count ?? 0
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text(enr.seance.auClub ? (enr.ici?.club ?? (enr.seance.compteur ? "" : "Série \(enr.bloc)")).uppercased() : nombre == 0 ? "EN MARCHE" : enr.bloc > nombre ? "FINI" : "BLOC \(enr.bloc)/\(nombre)")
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
            if case .coupe = enr.son { Button("Micro coupé, relance-le") { enr.relancerLeSon() }.buttonStyle(Plein(fond: .stop, hauteur: 32, taille: 13)) }

            if enr.seance.compteur {
                balles
            } else if enr.seance == .serie {
                serie
            } else if let b = enr.ici {
                consigne(b)
            } else if nombre > 0 {
                Text("Fiche finie, bravo").font(.system(size: 20, weight: .semibold))
                Text("\(compte(enr.reponses, "réponse")), \(compte(enr.sonsGardes, "son"))").font(.system(size: 14)).foregroundStyle(.secondary)
                Button("Arrêter et envoyer") { enr.arreter() }.buttonStyle(Plein(fond: .tee))
            } else {
                green
            }
        }

        if enr.seance.compteur ? enr.ici != nil : enr.seance == .serie && faites < but { Button("Changer de club") { enr.changerDeBloc(1) }.buttonStyle(Plein(fond: .discret, hauteur: 36, taille: 14)) }
        if !enr.seance.compteur { etat }
        if enr.bloc > 1, !enr.seance.compteur {
            Button(enr.seance == .serie ? "Revenir à la série \(enr.bloc - 1)" : "Revenir au bloc \(enr.bloc - 1)") { enr.changerDeBloc(-1) }
                .buttonStyle(Plein(fond: .discret, hauteur: 36, taille: 14))
        }
        Button("Arrêter") { confirmer = true }.buttonStyle(Plein(fond: .stop))
    }

    /// « Mes balles » : le nombre de balles, en grand, et de quoi le corriger.
    @ViewBuilder private var balles: some View {
        if enr.ici != nil {
            Text("\(enr.compte.total)").font(.system(size: 76, weight: .semibold)).monospacedDigit().lineLimit(1).minimumScaleFactor(0.6)
                .frame(maxWidth: .infinity).frame(height: 74).accessibilityLabel(compte(enr.compte.total, "balle"))
            Text(doute).font(.system(size: 13)).foregroundStyle(.secondary).lineLimit(1).minimumScaleFactor(0.7).frame(maxWidth: .infinity)
            HStack(spacing: 4) {
                Button("−1") { enr.corriger(-1) }.disabled(enr.compte.total == 0).opacity(enr.compte.total == 0 ? 0.4 : 1)
                Button("+1") { enr.corriger(1) }
            }
            .buttonStyle(Plein(fond: .gris, hauteur: 44, taille: 19))
        } else {
            Text("Quel club ?").font(.system(size: 18, weight: .semibold))
            grille(Bloc.clubs, hauteur: 38) { enr.choisir(Bloc.clubs[$0]) }
        }
    }

    /// Une seule ligne sous le nombre : le micro manque, ou des balles sont à confirmer. Rien quand tout est sûr.
    private var doute: String {
        if case .refuse = enr.son { return "Sans micro, compte moins sûr" }
        if case .coupe = enr.son { return "Compte moins sûr" }
        if enr.compte.aConfirmer > 0 { return "\(enr.compte.aConfirmer) à confirmer" }
        return enr.compte.sansSon > 0 ? "\(enr.compte.sansSon) sans le son, moins sûr" : " "
    }

    /// « 30 balles » : d'abord le club, puis un toucher par balle, et le compte à la fin. Tout tient sans faire défiler, avec de grands boutons.
    @ViewBuilder private var serie: some View {
        if let b = enr.ici {
            let rangs = enr.rangs[enr.bloc] ?? []
            if rangs.count < b.but {
                grille(b.reponses, hauteur: 48, choisi: enr.dernierChoix) { enr.repondre($0) }
                HStack(spacing: 4) {
                    Button("Réécouter") { enr.reecouter() }.buttonStyle(Plein(fond: .discret, hauteur: 34, taille: 14)).disabled(enr.dernierCoup == nil).opacity(enr.dernierCoup == nil ? 0.4 : 1)
                    Button("Effacer") { enr.effacerLaReponse() }.buttonStyle(Plein(fond: .discret, hauteur: 34, taille: 14)).disabled(rangs.isEmpty).opacity(rangs.isEmpty ? 0.4 : 1)
                }
            } else {
                ForEach(b.reponses.indices, id: \.self) { i in
                    HStack { Text(b.reponses[i]); Spacer(); Text("\(rangs.filter { $0 == i }.count)").monospacedDigit() }.font(.system(size: 15, weight: .medium))
                }
                Button("Autre série") { enr.changerDeBloc(1) }.buttonStyle(Plein(fond: .tee))
                Button("Arrêter et envoyer") { enr.arreter() }.buttonStyle(Plein(fond: .gris))
            }
        } else {
            Text("Quel club ?").font(.system(size: 18, weight: .semibold))
            grille(Bloc.clubs, hauteur: 38) { enr.choisir(Bloc.clubs[$0]) }
        }
    }

    /// Des boutons deux par deux, tous de la même taille.
    private func grille(_ mots: [String], hauteur: CGFloat, choisi: Int = -1, toucher: @escaping (Int) -> Void) -> some View {
        VStack(spacing: 4) {
            ForEach(Array(stride(from: 0, to: mots.count, by: 2)), id: \.self) { ligne in
                HStack(spacing: 4) {
                    ForEach(ligne..<min(ligne + 2, mots.count), id: \.self) { i in
                        Button(mots[i]) { toucher(i) }.buttonStyle(Plein(fond: choisi == i ? .tee : .gris, hauteur: hauteur, taille: 17))
                    }
                }
            }
        }
    }

    /// Ce qu'il faut faire, puis la question. Quand toutes les balles ont leur réponse, le bouton du bloc suivant prend la place des réponses.
    @ViewBuilder private func consigne(_ b: Bloc) -> some View {
        let faites = enr.rangs[enr.bloc]?.count ?? 0, fini = b.but > 0 && faites >= b.but
        HStack(spacing: 4) {
            Text(b.club).font(.system(size: 21, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.7)
            Spacer(minLength: 0)
            if enr.dernierCoup != nil { reecouter }
        }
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

    /// Le dernier coup, dans le haut-parleur de la montre.
    private var reecouter: some View {
        Button { enr.reecouter() } label: { Image(systemName: "play.fill") }
            .buttonStyle(Plein(fond: .discret, hauteur: 28, taille: 12)).frame(width: 34).accessibilityLabel("Réécouter le dernier coup")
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
            case .coupe: Text("Micro coupé : relance-le en haut")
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
            if enr.dernierCoup != nil { Button("Réécouter") { enr.reecouter() }.buttonStyle(Plein(fond: .gris)) }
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
        case .coupe: ligne("SON", "coupé")
        }
        ligne("CAPTEURS", enr.capteurs)
        ligne("CŒUR", enr.appoint.coeur == 0 ? "—" : "\(enr.appoint.coeur)")
        ligne("BOUSSOLE", enr.appoint.cap < 0 ? "—" : "\(Int(enr.appoint.cap))°")
        ligne("DÉNIVELÉ", enr.appoint.montee.map { String(format: "%+.1f m", locale: Locale(identifier: "fr_FR"), $0) } ?? "—")
        ligne("PAS", "\(enr.appoint.pas)")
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

/// Un point par balle, sur un trait : combien sont faites, combien il en reste. Au-delà de quinze, un simple trait qui se remplit.
struct Avancee: View {
    let faites: Int, but: Int
    @ViewBuilder var body: some View {
        if but > 15 {
            GeometryReader { g in
                ZStack(alignment: .leading) {
                    Capsule().fill(Color(white: 0.3))
                    Capsule().fill(Color.tee).frame(width: g.size.width * CGFloat(faites) / CGFloat(but))
                }
            }
            .frame(height: 4).padding(.vertical, 2)
            .accessibilityLabel("\(faites) sur \(but)")
        } else { points }
    }

    private var points: some View {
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
