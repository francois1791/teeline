// PROTOTYPE JETABLE (spikes S1 + S2) — Tee Line sur Apple Watch.
// Cible Xcode : « App » seulement.
// Remplace le contrôleur de Capacitor (dans Main.storyboard) pour :
//   1. enregistrer le plugin local TeeNatif ;
//   2. glisser dans la page un petit script « espion » qui regarde la partie en cours
//      (rangée par l'app dans localStorage, clé « golfPhare.partie.v1 », etc.)
//      et appelle TeeNatif à chaque changement.
// Ainsi, AUCUN fichier de la web app n'est modifié pour ce prototype.
import Capacitor
import UIKit
import WatchConnectivity
import WebKit

class MonControleur: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(TeeNatifPlugin())
        PontMontre.shared.demarrer(hote: self)   // S2 : reçoit les fichiers de la montre
        // capacitorDidLoad() passe avant le chargement de la page : le script sera présent dès l'ouverture.
        let script = WKUserScript(source: MonControleur.espion, injectionTime: .atDocumentStart, forMainFrameOnly: true)
        webView?.configuration.userContentController.addUserScript(script)
    }

    /// Script injecté. Il ne change rien au jeu : il lit seulement la partie quand l'app l'enregistre.
    static let espion = #"""
    (() => {
      // par de chaque trou : lu dans parcours.js de l'app (tous les parcours), avec 4 parcours en secours
      let C = {
        phare:       {nom: 'Le Phare',       par: [5,3,5,4,3,4,4,3,4,4,4,3,4,3,4,5,3,4]},
        ilbarritz:   {nom: 'Ilbarritz',      par: [4,4,3,3,3,3,4,5,3]},
        chiberta:    {nom: 'Chiberta',       par: [5,4,4,3,5,3,4,3,4,3,4,5,4,3,4,4,4,4]},
        imperatrice: {nom: "L'Impératrice",  par: [4,3,3,3,3,3,4,3,3]},
      };
      let charge = null;
      const charger = () => charge || (charge = import(new URL('parcours.js', location.href).href)
        .then(m => { if (m.PARCOURS) C = m.PARCOURS; log('parcours lus : ' + Object.keys(C).length); })
        .catch(e => log('parcours.js illisible : ' + e.message)));
      const journal = [];
      const log = (m) => { journal.push(new Date().toISOString().slice(11, 19) + ' ' + m); if (journal.length > 50) journal.shift(); console.log('[TeeNatif] ' + m); };
      window.teeNatifJournal = journal; // à lire dans la console de Safari (Développement › iPhone)

      // trois façons d'appeler le plugin, pour savoir laquelle marche sans build (question du spike)
      const appel = (methode, opts) => {
        const cap = window.Capacitor;
        if (!cap) { log('pas de window.Capacitor'); return Promise.resolve(null); }
        if (cap.Plugins && cap.Plugins.TeeNatif) return cap.Plugins.TeeNatif[methode](opts).then(r => (log('Plugins.' + methode + ' ' + JSON.stringify(r)), r));
        if (cap.registerPlugin) { const p = cap.registerPlugin('TeeNatif'); return p[methode](opts).then(r => (log('registerPlugin.' + methode + ' ' + JSON.stringify(r)), r)); }
        if (cap.nativePromise) return cap.nativePromise('TeeNatif', methode, opts).then(r => (log('nativePromise.' + methode + ' ' + JSON.stringify(r)), r));
        log('aucune voie pour appeler TeeNatif'); return Promise.resolve(null);
      };

      let dernier = '';
      const lire = (cle, valeur, encore) => {
        const m = /^golf([A-Za-z]+)\.partie\.v1$/.exec(cle); if (!m) return;
        const id = m[1].toLowerCase();
        if (!C[id]) { if (!encore) charger().then(() => lire(cle, valeur, true)); else log('parcours inconnu : ' + id); return; }
        const course = C[id], NH = course.par.length;
        let G = null; try { G = JSON.parse(valeur); } catch (e) {}
        if (!G) { dernier = ''; appel('liveFin', {immediat: true}); return; }
        if (G.mj) return; // partie à plusieurs : hors sujet
        const ordre = Array.from({length: G.nb || NH}, (_, i) => ((G.start || 1) - 1 + i) % NH + 1);
        const coupsDe = n => (G.shots && G.shots[n] || []).filter(e => (e[2] || '') !== 'd').length;
        let score = 0, trousJoues = 0;
        for (const n of ordre) if (G.done && G.done[n]) { trousJoues++; score += coupsDe(n) - course.par[n - 1]; }
        if (G.fin) {
          if (dernier !== 'fin:' + G.id) { dernier = 'fin:' + G.id; appel('liveFin', {score, trousJoues}); }
          return;
        }
        const trou = ordre[Math.min(G.i || 0, ordre.length - 1)];
        const etat = {partie: G.id || 'sans-id', parcours: course.nom, nbTrous: ordre.length,
                      trou, par: course.par[trou - 1], coups: coupsDe(trou), score, trousJoues};
        const cle2 = JSON.stringify(etat); if (cle2 === dernier) return; dernier = cle2;
        appel('liveMaj', etat);
      };

      const set = Storage.prototype.setItem, rem = Storage.prototype.removeItem;
      Storage.prototype.setItem = function (k, v) { set.call(this, k, v); try { if (this === window.localStorage) lire(k, v); } catch (e) { log('erreur ' + e.message); } };
      Storage.prototype.removeItem = function (k) { rem.call(this, k); try { if (this === window.localStorage) lire(k, null); } catch (e) { log('erreur ' + e.message); } };
      // Au retour dans l'app avec une partie déjà en cours : on relit ce qui est rangé.
      const relire = () => { try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/\.partie\.v1$/.test(k)) lire(k, localStorage.getItem(k)); } } catch (e) { log('erreur ' + e.message); } };
      charger().then(relire);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) { dernier = ''; relire(); } });
      log('espion prêt');
    })();
    """#
}

/// S2 : reçoit les fichiers envoyés par l'Enregistreur de la montre et les range dans
/// « Fichiers › Sur mon iPhone › Tee Line › Montre › seance-… ».
final class PontMontre: NSObject, WCSessionDelegate {
    static let shared = PontMontre()
    private weak var hote: UIViewController?

    func demarrer(hote: UIViewController) {
        self.hote = hote
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }

    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {}
    func sessionDidBecomeInactive(_ session: WCSession) {}
    func sessionDidDeactivate(_ session: WCSession) { session.activate() }

    func session(_ session: WCSession, didReceive file: WCSessionFile) {
        // Le fichier reçu est effacé dès la fin de cette fonction : on le déplace tout de suite.
        let seance = (file.metadata?["seance"] as? String) ?? "seance-inconnue"
        let nom = (file.metadata?["fichier"] as? String) ?? file.fileURL.lastPathComponent
        let fm = FileManager.default
        let dossier = fm.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Montre").appendingPathComponent(seance)
        try? fm.createDirectory(at: dossier, withIntermediateDirectories: true)
        let cible = dossier.appendingPathComponent(nom)
        try? fm.removeItem(at: cible)
        var texte: String
        do {
            try fm.moveItem(at: file.fileURL, to: cible)
            let taille = ((try? fm.attributesOfItem(atPath: cible.path))?[.size] as? Int) ?? 0
            texte = "\(seance)\n\(nom) · \(taille / 1024) Ko"
        } catch {
            texte = "Fichier reçu mais pas rangé : \(error.localizedDescription)"
        }
        DispatchQueue.main.async {
            guard let hote = self.hote, hote.presentedViewController == nil else { return }
            let a = UIAlertController(title: "Reçu de la montre", message: texte, preferredStyle: .alert)
            a.addAction(UIAlertAction(title: "OK", style: .default))
            hote.present(a, animated: true)
        }
    }
}
