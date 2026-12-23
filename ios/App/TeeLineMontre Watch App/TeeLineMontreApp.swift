// PROTOTYPE JETABLE (spike S2) — Tee Line sur Apple Watch.
// Cible Xcode : l'appli montre « TeeLineMontre Watch App ».
// Ce n'est PAS l'appli finale : c'est un outil de mesure (« l'Enregistreur »).
import SwiftUI

@main
struct TeeLineMontreApp: App {
    @StateObject private var enr = Enregistreur()
    var body: some Scene {
        WindowGroup {
            EcranEnregistreur().environmentObject(enr)
        }
    }
}

/// Écran brut de l'outil de mesure. Aucun travail de design : les vrais écrans seront choisis sur planches.
struct EcranEnregistreur: View {
    @EnvironmentObject var enr: Enregistreur
    @State private var confirmer = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 5) {
                if enr.enCours { enMarche } else { accueil }
            }
        }
        .confirmationDialog("Arrêter l'enregistrement ?", isPresented: $confirmer) {
            Button("Arrêter et envoyer", role: .destructive) { enr.arreter() }
            Button("Continuer", role: .cancel) {}
        }
    }

    @ViewBuilder private var accueil: some View {
        Text("ENREGISTREUR").font(.system(size: 15, weight: .semibold, design: .monospaced))
        if !enr.message.isEmpty {
            Text(enr.message).font(.footnote).foregroundStyle(.secondary)
        }
        Button("Practice") { enr.demarrer(.practice) }.tint(.orange)
        Button("Putt à la maison") { enr.demarrer(.putt) }.tint(.orange)
        Button("Sans fiche") { enr.demarrer(.libre) }
        Button("Renvoyer les fichiers") { enr.renvoyerTout() }
        ligne("À ENVOYER", "\(enr.aEnvoyer)")
    }

    @ViewBuilder private var enMarche: some View {
        let nombre = enr.seance.fiche.count
        HStack {
            Text(nombre == 0 ? "EN MARCHE" : enr.bloc > nombre ? "FINI" : "BLOC \(enr.bloc)/\(nombre)")
            Spacer()
            if let d = enr.debut {
                Text(d, style: .timer).multilineTextAlignment(.trailing).frame(width: 78, alignment: .trailing)
            }
        }
        .font(.system(size: 13, weight: .medium, design: .monospaced)).foregroundStyle(.secondary)

        if enr.alerteCapteurs {
            Text("CAPTEURS ARRÊTÉS · LES SWINGS NE SONT PAS ENREGISTRÉS")
                .font(.system(size: 12, weight: .bold, design: .monospaced))
                .foregroundStyle(.white).padding(6).frame(maxWidth: .infinity).background(Color.red)
        }

        if let b = enr.seance.bloc(enr.bloc) {
            Text(b.club).font(.system(size: 25, weight: .semibold))
            Text(b.quoi).font(.system(size: 17)).fixedSize(horizontal: false, vertical: true)
            Text(b.combien).font(.system(size: 17, weight: .semibold)).foregroundStyle(.orange)
            Button("Bloc suivant") { enr.changerDeBloc(1) }.tint(.orange)
        } else if nombre > 0 {
            Text("Fiche finie, bravo").font(.system(size: 20, weight: .semibold))
        }

        if enr.seance.toutGarder(enr.bloc) {
            ligne("TOUT EST GARDÉ", "")
        } else {
            ligne("SWINGS", "\(enr.swings)")
            ligne("CHOCS", "\(enr.candidats)")
        }
        ligne("CAPTEURS", enr.capteurs)
        if enr.seance != .putt { ligne("GPS", enr.points == 0 ? "—" : "\(enr.points) pts · ±\(Int(enr.precision)) m") }
        ligne("BATTERIE", enr.batterie < 0 ? "—" : "\(enr.batterie) %")
        if !enr.message.isEmpty {
            Text(enr.message).font(.footnote).foregroundStyle(.secondary)
        }
        if enr.bloc > 1 {
            Button("Revenir au bloc \(enr.bloc - 1)") { enr.changerDeBloc(-1) }
        }
        Button("Arrêter") { confirmer = true }.tint(.red)
    }

    private func ligne(_ titre: String, _ valeur: String) -> some View {
        HStack {
            Text(titre).font(.system(size: 11, design: .monospaced)).foregroundStyle(.secondary)
            Spacer()
            Text(valeur).font(.system(size: 13, weight: .medium, design: .monospaced))
        }
    }
}
