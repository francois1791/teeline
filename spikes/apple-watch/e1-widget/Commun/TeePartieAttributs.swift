// PROTOTYPE (étape É1) — Tee Line : le bloc de l'écran verrouillé qui marque la balle sans ouvrir l'app.
// Cibles Xcode : « App » ET « TeeLineWidgetsExtension » (le même fichier, copié dans les deux).
// Contient : ce que le bloc affiche (TeePartieAttributs), le suivi de la partie hors de l'app (TeeJeu),
// et les deux gestes du bloc (MarquerBalleIntent, FinirTrouIntent).
import ActivityKit
import AppIntents
import CoreLocation
import Foundation

@available(iOS 16.2, *)
struct TeePartieAttributs: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var trou: Int
        var par: Int
        var coups: Int
        var score: Int          // par rapport au par, sur les trous finis
        var trousJoues: Int
        var fin: Bool           // partie finie
        var distance: Int?      // mètres jusqu'au drapeau ; vide si la position n'est pas connue
        var phase: String       // "jeu" ; "note" = coup noté, annulable jusqu'à noteFin ; "trou" = trou fini
        var noteDebut: Date?
        var noteFin: Date?
    }
    var partie: String
    var parcours: String
    var nbTrous: Int
}

/// Un trou de la partie, dans l'ordre de jeu, avec la position de son drapeau.
struct TeeTrou: Codable {
    var n: Int
    var par: Int
    var lat: Double
    var lon: Double
}

/// Un geste fait hors de l'app (bloc ou bouton Action), gardé jusqu'à ce que l'app le range dans la partie.
struct TeeAction: Codable {
    var genre: String       // "coup", "fin" (balle dans le trou), "suivant" (trou suivant)
    var trou: Int
    var t: Double           // heure, en millisecondes
    var lat: Double?
    var lon: Double?
    var prec: Double?       // précision de la position, en mètres
}

@available(iOS 17.0, *)
@MainActor
final class TeeJeu: NSObject, CLLocationManagerDelegate {
    static let shared = TeeJeu()
    static let delaiAnnuler: TimeInterval = 5

    private let gps = CLLocationManager()
    private var enFond: CLBackgroundActivitySession?
    private var suivi = false
    private(set) var position: CLLocation?
    private var derniereMaj = Date.distantPast
    private let reglages = UserDefaults.standard

    // MARK: Ce que l'app web nous a donné

    var trous: [TeeTrou] {
        get { lire("tee.natif.trous") ?? [] }
        set { ecrire("tee.natif.trous", newValue) }
    }

    var attente: [TeeAction] {
        get { lire("tee.natif.attente") ?? [] }
        set { ecrire("tee.natif.attente", newValue) }
    }

    private func lire<T: Decodable>(_ cle: String) -> T? {
        guard let d = reglages.data(forKey: cle) else { return nil }
        return try? JSONDecoder().decode(T.self, from: d)
    }

    private func ecrire<T: Encodable>(_ cle: String, _ v: T) {
        reglages.set(try? JSONEncoder().encode(v), forKey: cle)
    }

    private var activite: Activity<TeePartieAttributs>? { Activity<TeePartieAttributs>.activities.first }

    private func drapeau(_ trou: Int) -> CLLocation? {
        guard let t = trous.first(where: { $0.n == trou }) else { return nil }
        return CLLocation(latitude: t.lat, longitude: t.lon)
    }

    func distance(_ trou: Int) -> Int? {
        guard let p = position, p.horizontalAccuracy >= 0, Date().timeIntervalSince(p.timestamp) < 60,
              let d = drapeau(trou) else { return nil }
        return Int(p.distance(from: d).rounded())
    }

    // MARK: Position, y compris téléphone verrouillé dans le sac

    func suivre() {
        guard !suivi else { return }
        suivi = true
        gps.delegate = self
        gps.desiredAccuracy = kCLLocationAccuracyBest
        gps.distanceFilter = 2
        gps.activityType = .fitness
        gps.pausesLocationUpdatesAutomatically = false
        gps.requestWhenInUseAuthorization()
        let modes = Bundle.main.object(forInfoDictionaryKey: "UIBackgroundModes") as? [String] ?? []
        if modes.contains("location") {
            gps.allowsBackgroundLocationUpdates = true
            gps.showsBackgroundLocationIndicator = true
        }
        if enFond == nil { enFond = CLBackgroundActivitySession() }
        gps.startUpdatingLocation()
    }

    func arreter() {
        suivi = false
        gps.stopUpdatingLocation()
        enFond?.invalidate()
        enFond = nil
    }

    nonisolated func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let p = locations.last else { return }
        Task { @MainActor in
            self.position = p
            await self.rafraichir()
        }
    }

    nonisolated func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {}

    /// Met la distance à jour dans le bloc, au plus toutes les 4 secondes, et referme un « coup noté » dépassé.
    private func rafraichir() async {
        guard let a = activite else { return }
        var e = a.content.state
        let m = Date()
        var change = false
        if e.phase == "note", let f = e.noteFin, m >= f { e.phase = "jeu"; e.noteDebut = nil; e.noteFin = nil; change = true }
        if e.phase != "trou", !e.fin {
            let d = distance(e.trou)
            if let d, let avant = e.distance { if abs(d - avant) >= 2 { e.distance = d; change = true } }
            else if d != e.distance { e.distance = d; change = true }
        }
        guard change, m.timeIntervalSince(derniereMaj) >= 4 || e.phase != a.content.state.phase else { return }
        derniereMaj = m
        await a.update(ActivityContent(state: e, staleDate: e.phase == "note" ? e.noteFin : nil))
    }

    /// Attend au plus 3 secondes une position récente (cas du bouton Action, app fermée).
    private func positionFraiche() async -> CLLocation? {
        suivre()
        for _ in 0..<15 {
            if let p = position, Date().timeIntervalSince(p.timestamp) < 15 { return p }
            try? await Task.sleep(nanoseconds: 200_000_000)
        }
        return position
    }

    // MARK: Les gestes

    /// Partie sombre du bloc, ou bouton Action : marque la balle ici. Un second toucher dans les 5 secondes annule.
    /// Quand le trou est fini, le même toucher passe au trou suivant.
    func marquer() async {
        guard let a = activite else { return }
        var e = a.content.state
        guard !e.fin else { return }
        let m = Date()

        if e.phase == "note", let f = e.noteFin, m < f {
            var q = attente
            if let i = q.lastIndex(where: { $0.genre == "coup" }) { q.remove(at: i) }
            attente = q
            e.coups = max(0, e.coups - 1); e.phase = "jeu"; e.noteDebut = nil; e.noteFin = nil
            await a.update(ActivityContent(state: e, staleDate: nil))
            return
        }

        if e.phase == "trou" {
            let liste = trous
            guard let i = liste.firstIndex(where: { $0.n == e.trou }), i + 1 < liste.count else { return }
            attente.append(TeeAction(genre: "suivant", trou: e.trou, t: m.timeIntervalSince1970 * 1000))
            let s = liste[i + 1]
            e.trou = s.n; e.par = s.par; e.coups = 0; e.phase = "jeu"; e.distance = distance(s.n)
            await a.update(ActivityContent(state: e, staleDate: nil))
            return
        }

        let p = await positionFraiche()
        attente.append(TeeAction(genre: "coup", trou: e.trou, t: m.timeIntervalSince1970 * 1000,
                                 lat: p?.coordinate.latitude, lon: p?.coordinate.longitude, prec: p?.horizontalAccuracy))
        let fin = Date().addingTimeInterval(TeeJeu.delaiAnnuler)
        e.coups += 1; e.phase = "note"; e.noteDebut = Date(); e.noteFin = fin
        e.distance = distance(e.trou) ?? e.distance
        await a.update(ActivityContent(state: e, staleDate: fin))
    }

    /// Partie verte du bloc : la balle est dans le trou.
    func finir() async {
        guard let a = activite else { return }
        var e = a.content.state
        guard !e.fin, e.phase != "trou" else { return }
        attente.append(TeeAction(genre: "fin", trou: e.trou, t: Date().timeIntervalSince1970 * 1000))
        e.coups += 1                       // le coup qui rentre, comme dans l'app
        e.score += e.coups - e.par
        e.trousJoues += 1
        e.phase = "trou"; e.noteDebut = nil; e.noteFin = nil
        await a.update(ActivityContent(state: e, staleDate: nil))
    }
}

@available(iOS 17.0, *)
struct MarquerBalleIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "Marquer la balle"
    static var description = IntentDescription("Note un coup à l'endroit où vous êtes, sans ouvrir Tee Line.")

    func perform() async throws -> some IntentResult {
        await TeeJeu.shared.marquer()
        return .result()
    }
}

@available(iOS 17.0, *)
struct FinirTrouIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "Balle dans le trou"
    static var description = IntentDescription("Finit le trou en cours.")

    func perform() async throws -> some IntentResult {
        await TeeJeu.shared.finir()
        return .result()
    }
}
