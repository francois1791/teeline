// Une séance au practice, téléphone verrouillé dans la poche. La règle n'est réglée que pour la poche avant.
// iOS n'offre pas de « garder les capteurs » : ils ne donnent des mesures que si l'app reste éveillée. C'est la localisation en arrière-plan
// qui la tient éveillée ici, au réglage le plus grossier. La position n'est JAMAIS écrite. App d'essai seulement : pour l'App Store,
// une app de practice devrait plutôt ouvrir une vraie séance de sport (HKWorkoutSession, iPhone depuis iOS 26).
//
// Dans Fichiers › Sur mon iPhone › Practice › poche-AAAAMMJJ-HHMMSS :
//   mouvement.bin  toutes les mesures, 100 par seconde, petit-boutiste : « TLP1 », puis [t Float64, 9 Float32 : accélération propre xyz (g),
//                  rotation xyz (rad/s), gravité xyz (g)]. Les mêmes colonnes que la montre. 16 Mo par heure.
//   journal.csv    heure (UTC), genre, valeurs :
//     info    ce qui se passe (depart, regle 0, arret, erreurs)
//     poche   gauche ou droite, puis avant ou arriere (rien : avant)
//     swing   instant, °/s, degrés de descente, degrés de montée, agitation (g)
//     horloge heure Unix, instant de la dernière mesure : pour mettre la montre et le téléphone à la même heure
//     trou    instant, secondes sans mesure
//     batterie  pour cent
//     balles  le nombre que francois donne à la fin, 1 s'il y a touché, le nombre compté par le téléphone
import CoreLocation
import CoreMotion
import Foundation
import UIKit

final class Enregistrement: NSObject, ObservableObject, CLLocationManagerDelegate {
    enum Etape { case repos, enCours, fin }
    struct Seance: Identifiable { let id: String, date: Date, dossier: URL }

    @Published var etape = Etape.repos
    @Published var swings = 0
    @Published var balles = 0
    @Published var debut = Date()
    @Published var coupure = 0.0          // secondes perdues en tout
    @Published var probleme: String?
    @Published var seances: [Seance] = []
    @Published var poche = UserDefaults.standard.string(forKey: "poche") ?? "gauche" { didSet { UserDefaults.standard.set(poche, forKey: "poche") } }

    @Published var cote = UserDefaults.standard.string(forKey: "cote") ?? "avant" { didSet { UserDefaults.standard.set(cote, forKey: "cote") } }

    private let capteurs = CMMotionManager(), gps = CLLocationManager()
    private var activite: CLBackgroundActivitySession?
    private let file = OperationQueue()       // les mesures arrivent ici, une par une : tout ce qui suit n'est touché que d'ici pendant une séance
    private var regle = Regle(), tampon = Data(), mouvement: FileHandle?, journal: FileHandle?
    private var dernierT = 0.0, dernierVidage = 0.0, derniereHorloge = 0.0, touche = false, attendGPS = false
    private var minuterie: Timer?

    private static let iso: ISO8601DateFormatter = { let f = ISO8601DateFormatter(); f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]; return f }()
    private var racine: URL { FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0] }
    static var faux: Bool { ProcessInfo.processInfo.environment["ESSAI"] != nil }

    override init() {
        super.init()
        file.maxConcurrentOperationCount = 1; file.qualityOfService = .userInitiated
        gps.delegate = self
        gps.desiredAccuracy = kCLLocationAccuracyThreeKilometers
        gps.pausesLocationUpdatesAutomatically = false
        gps.activityType = .other
        UIDevice.current.isBatteryMonitoringEnabled = true
        lister()
    }

    // MARK: Départ

    func commencer() {
        probleme = nil
        if Enregistrement.faux { return lancer() }
        guard capteurs.isDeviceMotionAvailable else { probleme = "Pas de capteurs de mouvement ici."; return }
        switch gps.authorizationStatus {
        case .notDetermined: attendGPS = true; gps.requestWhenInUseAuthorization()
        case .authorizedWhenInUse, .authorizedAlways: lancer()
        default: refuse()
        }
    }

    private func refuse() { probleme = "Autorise la position dans Réglages › Practice. Sans elle, l'iPhone arrête les capteurs une fois verrouillé." }

    func locationManagerDidChangeAuthorization(_ m: CLLocationManager) {
        guard attendGPS, m.authorizationStatus != .notDetermined else { return }
        attendGPS = false
        [.authorizedWhenInUse, .authorizedAlways].contains(m.authorizationStatus) ? lancer() : refuse()
    }
    func locationManager(_ m: CLLocationManager, didUpdateLocations l: [CLLocation]) {}      // rien n'est gardé
    func locationManager(_ m: CLLocationManager, didFailWithError e: Error) { file.addOperation { self.noter("info", "position : \((e as NSError).code)") } }

    private func lancer() {
        guard etape == .repos else { return }
        let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyyMMdd-HHmmss"
        let dossier = racine.appendingPathComponent("poche-" + f.string(from: Date()))
        do {
            try FileManager.default.createDirectory(at: dossier, withIntermediateDirectories: true)
            let m = dossier.appendingPathComponent("mouvement.bin"), j = dossier.appendingPathComponent("journal.csv")
            try Data("TLP1".utf8).write(to: m); try Data("heure,genre,valeurs\n".utf8).write(to: j)
            mouvement = try FileHandle(forWritingTo: m); journal = try FileHandle(forWritingTo: j)
            try mouvement?.seekToEnd(); try journal?.seekToEnd()
        } catch { probleme = "Impossible d'écrire : \(error.localizedDescription)"; return }
        regle = Regle(); tampon = Data(); dernierT = 0; dernierVidage = 0; derniereHorloge = 0; touche = false
        swings = 0; balles = 0; coupure = 0; debut = Date(); etape = .enCours
        let p = "\(poche),\(cote)", b = pourCent, s = UIDevice.current.systemVersion
        file.addOperation { self.noter("info", "depart, iOS \(s), regle \(Regle.version)"); self.noter("poche", p); self.noter("batterie", "\(b)") }

        if Enregistrement.faux { Faux.jouer(sur: file) { [weak self] in self?.recevoir($0, $1, $2, $3) }; return }
        activite = CLBackgroundActivitySession()      // les deux avant que l'écran se verrouille : iOS l'exige
        gps.allowsBackgroundLocationUpdates = true
        gps.startUpdatingLocation()
        capteurs.deviceMotionUpdateInterval = 0.01
        capteurs.startDeviceMotionUpdates(using: .xArbitraryZVertical, to: file) { [weak self] m, e in
            guard let self else { return }
            guard let m else { if let e { self.noter("info", "capteurs : \((e as NSError).code)") }; return }
            let a = m.userAcceleration, r = m.rotationRate, g = m.gravity
            self.recevoir(m.timestamp, (a.x, a.y, a.z), (r.x, r.y, r.z), (g.x, g.y, g.z))
        }
        minuterie = Timer.scheduledTimer(withTimeInterval: 300, repeats: true) { [weak self] _ in
            guard let self else { return }
            let b = self.pourCent; self.file.addOperation { self.noter("batterie", "\(b)") }
        }
    }

    // MARK: Les mesures (sur « file »)

    private func recevoir(_ t: Double, _ a: (Double, Double, Double), _ r: (Double, Double, Double), _ g: (Double, Double, Double)) {
        guard t > dernierT else { return }
        if dernierT > 0, t - dernierT > 0.25 {
            let trou = t - dernierT
            noter("trou", String(format: "%.3f,%.3f", dernierT, trou))
            DispatchQueue.main.async { self.coupure += trou }
        }
        dernierT = t
        withUnsafeBytes(of: t) { tampon.append(contentsOf: $0) }
        for v in [a.0, a.1, a.2, r.0, r.1, r.2, g.0, g.1, g.2] { withUnsafeBytes(of: Float(v)) { tampon.append(contentsOf: $0) } }
        if let s = regle.ajouter(t: t, acc: a, rot: r, grav: g) {
            noter("swing", String(format: "%.3f,%.0f,%.0f,%.0f,%.3f", s.t, s.vitesse, s.descente, s.montee, s.agitation))
            DispatchQueue.main.async { self.swings += 1 }
        }
        if t - derniereHorloge >= 30 {
            // l'âge de la mesure compte : elle peut avoir attendu dans la file
            let age = Enregistrement.faux ? 0 : ProcessInfo.processInfo.systemUptime - t
            derniereHorloge = t; noter("horloge", String(format: "%.4f,%.4f", Date().timeIntervalSince1970 - age, t))
        }
        if t - dernierVidage >= 2 { dernierVidage = t; vider() }     // au pire, une app tuée perd deux secondes
    }

    private func vider() {
        do { try mouvement?.write(contentsOf: tampon); tampon.removeAll(keepingCapacity: true) }
        catch { let m = error.localizedDescription; DispatchQueue.main.async { self.probleme = "Impossible d'écrire : \(m)" } }
    }

    private func noter(_ genre: String, _ valeurs: String) {
        try? journal?.write(contentsOf: Data("\(Enregistrement.iso.string(from: Date())),\(genre),\(valeurs)\n".utf8))
    }

    // MARK: Fin

    func terminer() {
        guard etape == .enCours else { return }
        capteurs.stopDeviceMotionUpdates()
        gps.stopUpdatingLocation(); gps.allowsBackgroundLocationUpdates = false
        activite?.invalidate(); activite = nil
        minuterie?.invalidate(); minuterie = nil
        let b = pourCent
        file.addOperation {
            self.vider(); self.noter("batterie", "\(b)"); self.noter("info", "arret")
            DispatchQueue.main.async { self.balles = self.swings; self.etape = .fin }
        }
    }

    func corriger(_ de: Int) { balles = max(0, balles + de); touche = true }

    func valider() {
        let n = balles, t = touche, s = swings
        file.addOperation {
            self.noter("balles", "\(n),\(t ? 1 : 0),\(s)")
            try? self.mouvement?.close(); try? self.journal?.close(); self.mouvement = nil; self.journal = nil
            DispatchQueue.main.async { self.etape = .repos; self.lister() }
        }
    }

    private var pourCent: Int { let n = UIDevice.current.batteryLevel; return n < 0 ? -1 : Int((n * 100).rounded()) }

    private func lister() {
        let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyyMMdd-HHmmss"
        let d = (try? FileManager.default.contentsOfDirectory(at: racine, includingPropertiesForKeys: nil)) ?? []
        seances = d.compactMap { u in
            let n = u.lastPathComponent
            guard n.hasPrefix("poche-"), let date = f.date(from: String(n.dropFirst(6))) else { return nil }
            return Seance(id: n, date: date, dossier: u)
        }.sorted { $0.date > $1.date }
    }
}
