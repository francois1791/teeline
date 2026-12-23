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
            VStack(alignment: .leading, spacing: 6) {
                if enr.enCours, let d = enr.debut {
                    Text(d, style: .timer).font(.system(size: 34, weight: .semibold, design: .monospaced))
                } else {
                    Text("ENREGISTREUR").font(.system(size: 15, weight: .semibold, design: .monospaced))
                }
                ligne("GPS", enr.points == 0 ? "—" : "\(enr.points) pts · ±\(Int(enr.precision)) m")
                ligne("BATTERIE", enr.batterie < 0 ? "—" : "\(enr.batterie) %")
                if enr.alerteCapteurs {
                    Text("CAPTEURS ARRÊTÉS · LES SWINGS NE SONT PAS ENREGISTRÉS")
                        .font(.system(size: 12, weight: .bold, design: .monospaced))
                        .foregroundStyle(.white).padding(6).frame(maxWidth: .infinity).background(Color.red)
                }
                ligne("CAPTEURS", enr.capteurs)
                ligne("SWINGS", "\(enr.swings)")
                ligne("CHOCS", "\(enr.candidats)")
                ligne("À ENVOYER", "\(enr.aEnvoyer)")
                if !enr.message.isEmpty {
                    Text(enr.message).font(.footnote).foregroundStyle(.secondary)
                }
                if enr.enCours {
                    Button(enr.bloc == 0 ? "Bloc 1" : "Bloc \(enr.bloc) › suivant") { enr.blocSuivant() }.tint(.orange)
                    Button("Arrêter") { confirmer = true }.tint(.red)
                } else {
                    Button("Démarrer") { enr.demarrer() }.tint(.orange)
                    Button("Renvoyer les fichiers") { enr.renvoyerTout() }
                }
            }
        }
        .confirmationDialog("Arrêter l'enregistrement ?", isPresented: $confirmer) {
            Button("Arrêter et envoyer", role: .destructive) { enr.arreter() }
            Button("Continuer", role: .cancel) {}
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
