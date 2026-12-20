// PROTOTYPE (étape É1) — Tee Line.
// Cible Xcode : « App » seulement.
// Le « pont natif » : la page web l'appelle (window.Capacitor) pour tenir le bloc de l'écran verrouillé à jour,
// et pour récupérer les coups marqués hors de l'app.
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
        CAPPluginMethod(name: "prendre", returnType: CAPPluginReturnPromise),
    ]

    /// Les appels passent l'un après l'autre : deux appels en même temps créaient deux blocs.
    private var file: Task<Void, Never>?
    private func aLaSuite(_ travail: @escaping @MainActor () async -> Void) {
        DispatchQueue.main.async {
            let avant = self.file
            self.file = Task { @MainActor in
                await avant?.value
                await travail()
            }
        }
    }

    /// Démarre le bloc de cette partie s'il n'existe pas, sinon le met à jour.
    /// Paramètres : partie, parcours, nbTrous, trou, par, coups, score, trousJoues, fini (trou fini), ventVitesse (km/h), ventDirection (d'où il vient, degrés), cap (du trou, degrés),
    /// trous = [{n, par, lat, lon}] dans l'ordre de jeu.
    @objc func liveMaj(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *) else {
            call.resolve(["ok": false, "raison": "iOS 17 minimum"]); return
        }
        let id = call.getString("partie") ?? "sans-id"
        let trou = call.getInt("trou") ?? 1
        let liste: [TeeTrou] = (call.getArray("trous") ?? []).compactMap { v in
            guard let o = v as? [String: Any], let n = (o["n"] as? NSNumber)?.intValue,
                  let par = (o["par"] as? NSNumber)?.intValue,
                  let lat = (o["lat"] as? NSNumber)?.doubleValue, let lon = (o["lon"] as? NSNumber)?.doubleValue
            else { return nil }
            return TeeTrou(n: n, par: par, lat: lat, lon: lon)
        }
        let attributs = TeePartieAttributs(
            partie: id,
            parcours: call.getString("parcours") ?? "Tee Line",
            nbTrous: call.getInt("nbTrous") ?? 18)
        let par = call.getInt("par") ?? 4, coups = call.getInt("coups") ?? 0, score = call.getInt("score") ?? 0
        let joues = call.getInt("trousJoues") ?? 0, fini = call.getBool("fini") ?? false
        let ventVitesse = call.getInt("ventVitesse"), ventDirection = call.getDouble("ventDirection"), cap = call.getDouble("cap")

        aLaSuite {
            let jeu = TeeJeu.shared
            // Des gestes faits hors de l'app attendent encore : le bloc a raison, on ne l'écrase pas.
            if !jeu.attente.isEmpty, Activity<TeePartieAttributs>.activities.contains(where: { $0.attributes.partie == id }) {
                call.resolve(["ok": false, "raison": "gestes en attente"]); return
            }
            if !liste.isEmpty { jeu.trous = liste }
            jeu.ventVitesse = ventVitesse; jeu.ventDirection = ventDirection; jeu.capTrou = cap
            jeu.suivre()
            let etat = TeePartieAttributs.ContentState(
                trou: trou, par: par, coups: coups, score: score, trousJoues: joues, fin: false,
                distance: jeu.distance(trou), phase: fini ? "trou" : "jeu", ventVitesse: ventVitesse, ventSens: jeu.ventSens(trou))
            // une seule partie affichée à la fois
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

    /// Termine le bloc (fin de partie ou partie effacée).
    @objc func liveFin(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *) else { call.resolve(["ok": false]); return }
        let immediat = call.getBool("immediat") ?? false
        let score = call.getInt("score"), joues = call.getInt("trousJoues")
        aLaSuite {
            TeeJeu.shared.arreter()
            TeeJeu.shared.attente = []
            for a in Activity<TeePartieAttributs>.activities {
                var etatFinal = a.content.state
                etatFinal.fin = true; etatFinal.phase = "trou"
                if let score { etatFinal.score = score }
                if let joues { etatFinal.trousJoues = joues }
                await a.end(ActivityContent(state: etatFinal, staleDate: nil),
                            dismissalPolicy: immediat ? .immediate : .default)
            }
            call.resolve(["ok": true])
        }
    }

    /// Rend à la page les gestes faits hors de l'app (bloc, bouton Action), puis les oublie.
    @objc func prendre(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *) else { call.resolve(["actions": []]); return }
        Task { @MainActor in
            let q = TeeJeu.shared.attente
            TeeJeu.shared.attente = []
            let liste: [[String: Any]] = q.map { a in
                var o: [String: Any] = ["genre": a.genre, "trou": a.trou, "t": a.t]
                if let lat = a.lat, let lon = a.lon { o["lat"] = lat; o["lon"] = lon }
                if let p = a.prec { o["prec"] = p }
                return o
            }
            call.resolve(["actions": liste])
        }
    }

    @objc func liveEtat(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *) else { call.resolve(["permis": false, "en_cours": 0]); return }
        Task { @MainActor in
            call.resolve([
                "permis": ActivityAuthorizationInfo().areActivitiesEnabled,
                "en_cours": Activity<TeePartieAttributs>.activities.count,
                "attente": TeeJeu.shared.attente.count,
            ])
        }
    }
}
