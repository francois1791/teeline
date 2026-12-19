// PROTOTYPE JETABLE (spike S1) — Tee Line sur Apple Watch.
// Cible Xcode : « App » seulement.
// Le « pont natif » : la web app l'appelle en JavaScript (window.Capacitor), lui démarre,
// met à jour et termine la Live Activity avec ActivityKit.
import ActivityKit
import Capacitor
import Foundation

@objc(TeeNatifPlugin)
public class TeeNatifPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "TeeNatifPlugin"
    public let jsName = "TeeNatif"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "liveMaj", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "liveFin", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "liveEtat", returnType: CAPPluginReturnPromise),
    ]

    /// Démarre la Live Activity de cette partie si elle n'existe pas, sinon la met à jour.
    /// Paramètres : partie, parcours, nbTrous, trou, par, coups, score, trousJoues.
    @objc func liveMaj(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else {
            call.resolve(["ok": false, "raison": "iOS 16.2 minimum"]); return
        }
        let id = call.getString("partie") ?? "sans-id"
        let etat = TeePartieAttributs.ContentState(
            trou: call.getInt("trou") ?? 1,
            par: call.getInt("par") ?? 4,
            coups: call.getInt("coups") ?? 0,
            score: call.getInt("score") ?? 0,
            trousJoues: call.getInt("trousJoues") ?? 0,
            fin: false)
        let attributs = TeePartieAttributs(
            partie: id,
            parcours: call.getString("parcours") ?? "Tee Line",
            nbTrous: call.getInt("nbTrous") ?? 18)

        Task { @MainActor in
            // une seule Live Activity Tee Line à la fois : on ferme celles d'une autre partie
            for a in Activity<TeePartieAttributs>.activities where a.attributes.partie != id {
                await a.end(nil, dismissalPolicy: .immediate)
            }
            let contenu = ActivityContent(state: etat, staleDate: nil)
            if let a = Activity<TeePartieAttributs>.activities.first(where: { $0.attributes.partie == id }) {
                await a.update(contenu)
                call.resolve(["ok": true, "action": "maj"])
                return
            }
            guard ActivityAuthorizationInfo().areActivitiesEnabled else {
                call.resolve(["ok": false, "raison": "Activités en direct coupées pour Tee Line dans les Réglages"]); return
            }
            do {
                _ = try Activity.request(attributes: attributs, content: contenu, pushType: nil)
                call.resolve(["ok": true, "action": "debut"])
            } catch {
                call.resolve(["ok": false, "raison": error.localizedDescription])
            }
        }
    }

    /// Termine la Live Activity (fin de partie ou partie effacée). Elle reste un moment sur l'écran verrouillé.
    @objc func liveFin(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else { call.resolve(["ok": false]); return }
        let immediat = call.getBool("immediat") ?? false
        Task { @MainActor in
            for a in Activity<TeePartieAttributs>.activities {
                var etatFinal = a.content.state
                etatFinal.fin = true
                if let s = call.getInt("score") { etatFinal.score = s }
                if let t = call.getInt("trousJoues") { etatFinal.trousJoues = t }
                await a.end(ActivityContent(state: etatFinal, staleDate: nil),
                            dismissalPolicy: immediat ? .immediate : .default)
            }
            call.resolve(["ok": true])
        }
    }

    /// Pour le compte rendu du spike : les Live Activities sont-elles permises, combien tournent.
    @objc func liveEtat(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else { call.resolve(["permis": false, "en_cours": 0]); return }
        call.resolve([
            "permis": ActivityAuthorizationInfo().areActivitiesEnabled,
            "en_cours": Activity<TeePartieAttributs>.activities.count,
        ])
    }
}
