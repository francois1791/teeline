// PROTOTYPE (étape É1) — Tee Line : le bloc de l'écran verrouillé (distance au drapeau, coups, vent).
// Le bloc ne fait qu'informer : le toucher ouvre l'app. Seul le bouton Action peut marquer la balle hors de l'app.
// Cibles Xcode : « App » ET « TeeLineWidgetsExtension » (le même fichier, copié dans les deux).
// Contient : ce que le bloc affiche (TeePartieAttributs), le suivi de la partie hors de l'app (TeeJeu),
// et le geste du bouton Action (MarquerBalleIntent).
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
        var phase: String       // "jeu" ou "trou" (trou fini)
        var vent: String?       // par exemple « 12 km/h · de face » ; vide si le vent n'est pas connu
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
    var genre: String       // "coup"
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

    /// Met la distance à jour dans le bloc, au plus toutes les 4 secondes.
    private func rafraichir() async {
        guard let a = activite else { return }
        var e = a.content.state
        guard e.phase != "trou", !e.fin else { return }
        let d = distance(e.trou)
        if let d, let avant = e.distance, abs(d - avant) < 2 { return }
        if d == e.distance { return }
        let m = Date()
        guard m.timeIntervalSince(derniereMaj) >= 4 else { return }
        derniereMaj = m
        e.distance = d
        await a.update(ActivityContent(state: e, staleDate: nil))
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

    // MARK: Le bouton Action

    /// Marque la balle ici (un coup de plus), sans ouvrir l'app. L'app rangera le coup à son retour à l'écran.
    func marquer() async {
        guard let a = activite else { return }
        var e = a.content.state
        guard !e.fin, e.phase != "trou" else { return }
        let p = await positionFraiche()
        attente.append(TeeAction(genre: "coup", trou: e.trou, t: Date().timeIntervalSince1970 * 1000,
                                 lat: p?.coordinate.latitude, lon: p?.coordinate.longitude, prec: p?.horizontalAccuracy))
        e.coups += 1
        e.distance = distance(e.trou) ?? e.distance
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
