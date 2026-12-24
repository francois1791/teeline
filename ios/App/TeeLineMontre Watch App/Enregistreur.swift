// PROTOTYPE JETABLE (spike S2) — l'Enregistreur.
// Ce qu'il fait pendant une séance :
//   1. ouvre une « séance d'entraînement » golf (HealthKit) : c'est ce qui garde l'appli vivante, écran éteint ;
//   2. écrit chaque position GPS dans journal.csv ;
//   3. écrit le niveau de batterie toutes les 5 minutes ;
//   4. écoute les capteurs rapides (accéléromètre 800 fois par seconde, mouvement 200 fois par seconde)
//      et ne garde dans capteurs.bin que des extraits : de 2,5 s avant le premier choc à 1,5 s après le dernier,
//      ou tout, sans attendre de choc, pour les gestes très doux (Extraits.swift, Fiche.swift) ;
//   5. à l'arrêt, envoie les deux fichiers à l'iPhone.
// Aucune donnée de santé n'est lue (ni cœur, ni calories).
import CoreLocation
import CoreMotion
import Foundation
import HealthKit
import WatchConnectivity
import WatchKit

final class Enregistreur: NSObject, ObservableObject {
    // Ce que l'écran affiche (toujours modifié sur le fil principal).
    @Published var enCours = false
    @Published var debut: Date?
    @Published var points = 0
    @Published var precision: Double = -1
    @Published var batterie = -1
    @Published var candidats = 0     // extraits gardés : le moindre choc en ouvre un
    @Published var swings = 0        // dedans, les gestes où le poignet tourne vite assez longtemps
    @Published var capteurs = "—"
    @Published var message = ""
    @Published var aEnvoyer = 0
    @Published var seance = Seance.libre
    @Published var bloc = 0          // numéro du bloc de la fiche en cours

    // Réglages du prototype.
    static let pasBatterie: TimeInterval = 300

    private let sante = HKHealthStore()
    private var entrainement: HKWorkoutSession?
    private var constructeur: HKLiveWorkoutBuilder?
    private let gps = CLLocationManager()
    private let rapides = CMBatchedSensorManager()
    private var taches: [Task<Void, Never>] = []

    // Fichiers. Tout passe par la file « ecriture » pour ne jamais écrire à deux en même temps.
    private let ecriture = DispatchQueue(label: "fr.fls.teeline.s2.ecriture")
    private var dossier: URL?
    private var journal: FileHandle?
    private var binaire: FileHandle?
    private var derniereBatterie = Date.distantPast

    // Capteurs.
    private let extraits = Extraits()
    private let verrou = NSLock()           // garde les trois compteurs du rythme
    private var nbA = 0, nbM = 0, debutMesure = Date()
    private var demarrage = false   // évite deux départs si le bouton est touché deux fois

    private static let iso: ISO8601DateFormatter = {
        let f = ISO8601DateFormatter(); f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]; return f
    }()

    override init() {
        super.init()
        gps.delegate = self
        if WCSession.isSupported() { WCSession.default.delegate = self; WCSession.default.activate() }
        WKInterfaceDevice.current().isBatteryMonitoringEnabled = true
        reprendreSiBesoin()
        compterAEnvoyer()
    }

    private var racine: URL { FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0] }
    private var marque: URL { racine.appendingPathComponent("en-cours.txt") }

    // MARK: Démarrer, arrêter, reprendre

    func demarrer(_ quoi: Seance) {
        guard !enCours, !demarrage else { return }
        demarrage = true
        seance = quoi
        dire("Autorisation…")
        gps.requestWhenInUseAuthorization()
        sante.requestAuthorization(toShare: [HKObjectType.workoutType()], read: nil) { [weak self] ok, err in
            guard let self else { return }
            guard ok else { self.demarrage = false; self.dire("Santé refusée : \(err?.localizedDescription ?? "?")"); return }
            let f = DateFormatter(); f.dateFormat = "yyyyMMdd-HHmmss"
            let nom = "seance-" + f.string(from: Date()) + "-" + quoi.rawValue
            self.ouvrirFichiers(nom: nom)
            self.lancerSeance(quoi, bloc: quoi.fiche.isEmpty ? 0 : 1, reprise: nil)
        }
    }

    private func lancerSeance(_ quoi: Seance, bloc numero: Int, reprise: HKWorkoutSession?) {
        do {
            let s: HKWorkoutSession
            if let reprise { s = reprise } else {
                let c = HKWorkoutConfiguration()
                c.activityType = .golf
                c.locationType = .outdoor   // au putt aussi : c'est le réglage dont on sait qu'il marche sur cette montre
                s = try HKWorkoutSession(healthStore: sante, configuration: c)
            }
            let b = s.associatedWorkoutBuilder()
            s.delegate = self
            entrainement = s; constructeur = b
            if reprise == nil {
                let d = Date()
                s.startActivity(with: d)
                b.beginCollection(withStart: d) { _, _ in }
                noter("info", "depart \(quoi.rawValue)")
            } else {
                noter("info", "reprise apres arret")
            }
            let d0 = reprise?.startDate ?? Date()
            if reprise == nil { extraits.remettreAZero() }
            extraits.toutGarder(quoi.toutGarder(numero))
            if reprise == nil, numero > 0 { noter("bloc", "\(numero)") }
            DispatchQueue.main.async {
                if reprise == nil { self.points = 0; self.candidats = 0; self.swings = 0 }
                self.seance = quoi; self.bloc = numero
                self.enCours = true; self.demarrage = false; self.debut = d0; self.message = ""
                if quoi != .putt {   // à la maison, la position ne sert à rien
                    self.gps.desiredAccuracy = kCLLocationAccuracyBest
                    self.gps.activityType = .fitness
                    self.gps.startUpdatingLocation()
                }
                if !self.surveille { self.surveille = true; self.surveiller() }
            }
            if s.state == .running { DispatchQueue.main.async { self.ecouterCapteurs() } }   // sinon : au passage à « active » (délégué de la séance)
            noterBatterie(force: true)
        } catch {
            demarrage = false
            dire("Séance impossible : \(error.localizedDescription)")
        }
    }

    /// Marque dans le journal le début d'un bloc de la fiche. « nombre » vaut -1 pour revenir en arrière après un appui en trop.
    func changerDeBloc(_ nombre: Int) {
        guard enCours, bloc + nombre >= 1, bloc + nombre <= seance.fiche.count + 1 else { return }
        bloc += nombre
        extraits.toutGarder(seance.toutGarder(bloc))
        noter("bloc", "\(bloc)")
        WKInterfaceDevice.current().play(.click)
    }

    /// Le dernier bloc écrit dans le journal d'une séance reprise.
    private func dernierBloc(_ nom: String) -> Int {
        let u = racine.appendingPathComponent(nom).appendingPathComponent("journal.csv")
        let lignes = ((try? String(contentsOf: u, encoding: .utf8)) ?? "").split(separator: "\n")
        return lignes.last(where: { $0.contains(",bloc,") }).flatMap { Int($0.split(separator: ",").last ?? "") } ?? 0
    }

    func arreter() {
        guard enCours else { return }
        noterBatterie(force: true)
        garderLesExtraits(tout: true)
        noter("info", "arret")
        taches.forEach { $0.cancel() }; taches = []; ecoute = false; essais = 0
        DispatchQueue.main.async { self.alerteCapteurs = false }
        gps.stopUpdatingLocation()
        let fin = Date()
        entrainement?.end()
        constructeur?.endCollection(withEnd: fin) { [weak self] _, _ in
            self?.constructeur?.finishWorkout { _, _ in }
        }
        entrainement = nil
        let d = dossier
        ecriture.async {
            try? self.journal?.close(); try? self.binaire?.close()
            self.journal = nil; self.binaire = nil
            try? FileManager.default.removeItem(at: self.marque)
            if let d { self.envoyer(dossier: d) }
        }
        dossier = nil
        DispatchQueue.main.async { self.enCours = false; self.message = "Envoi vers l'iPhone…" }
        DispatchQueue.main.asyncAfter(deadline: .now() + 30) {
            self.compterAEnvoyer()
            if !self.enCours, self.aEnvoyer > 0 { self.message = "Séance gardée sur la montre. L'envoi se fera plus tard." }
        }
    }

    /// Si l'appli a été fermée pendant une séance, on la retrouve et on continue dans les mêmes fichiers.
    private func reprendreSiBesoin() {
        guard let nom = try? String(contentsOf: marque, encoding: .utf8), !nom.isEmpty else { return }
        sante.recoverActiveWorkoutSession { [weak self] s, _ in
            guard let self else { return }
            guard let s, s.state == .running || s.state == .paused else {
                try? FileManager.default.removeItem(at: self.marque)   // la séance est morte : on garde les fichiers
                DispatchQueue.main.async { self.compterAEnvoyer() }
                return
            }
            let quoi = nom.split(separator: "-").last.flatMap { Seance(rawValue: String($0)) } ?? .libre
            let bloc = self.dernierBloc(nom)
            self.ouvrirFichiers(nom: nom)
            self.lancerSeance(quoi, bloc: bloc, reprise: s)
        }
    }

    // MARK: Fichiers

    private func ouvrirFichiers(nom: String) {
        let d = racine.appendingPathComponent(nom)
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        let j = d.appendingPathComponent("journal.csv"), b = d.appendingPathComponent("capteurs.bin")
        let nouveau = !FileManager.default.fileExists(atPath: j.path)
        if nouveau {
            let app = WKInterfaceDevice.current()
            let tete = "# Tee Line S2 ; \(app.model) ; \(app.systemName) \(app.systemVersion) ; seuil \(Extraits.seuilG) g ; capture 3 ; fiche 2\n"
                + "heure,genre,a,b,c,d,e,f\n"
            FileManager.default.createFile(atPath: j.path, contents: tete.data(using: .utf8))
            FileManager.default.createFile(atPath: b.path, contents: nil)
        }
        journal = try? FileHandle(forWritingTo: j); _ = try? journal?.seekToEnd()
        binaire = try? FileHandle(forWritingTo: b); _ = try? binaire?.seekToEnd()
        dossier = d
        try? nom.write(to: marque, atomically: true, encoding: .utf8)
    }

    /// Une ligne du journal : heure, genre (gps, bat, cand, info), puis jusqu'à 6 valeurs.
    private func noter(_ genre: String, _ valeurs: String) {
        let ligne = "\(Enregistreur.iso.string(from: Date())),\(genre),\(valeurs)\n"
        ecriture.async { if let d = ligne.data(using: .utf8) { try? self.journal?.write(contentsOf: d) } }
    }

    private func noterBatterie(force: Bool = false) {
        let m = Date()
        guard force || m.timeIntervalSince(derniereBatterie) >= Enregistreur.pasBatterie else { return }
        derniereBatterie = m
        let niveau = Int((WKInterfaceDevice.current().batteryLevel * 100).rounded())
        verrou.lock()
        let duree = max(1, m.timeIntervalSince(debutMesure))
        let hzA = Int(Double(nbA) / duree), hzM = Int(Double(nbM) / duree)
        nbA = 0; nbM = 0; debutMesure = m
        verrou.unlock()
        noter("bat", "\(niveau),\(hzA),\(hzM)")
        DispatchQueue.main.async {
            self.batterie = niveau
            if hzA > 0 || hzM > 0 { self.capteurs = "\(hzA) / \(hzM) Hz" }
        }
    }

    private func dire(_ t: String) { DispatchQueue.main.async { self.message = t } }

    // MARK: Capteurs rapides

    private var ecoute = false
    private var essais = 0
    @Published var alerteCapteurs = false

    /// Toujours appelée sur le fil principal.
    private func ecouterCapteurs() {
        guard CMBatchedSensorManager.isAccelerometerSupported, CMBatchedSensorManager.isDeviceMotionSupported else {
            noter("info", "capteurs rapides absents sur cette montre")
            DispatchQueue.main.async { self.capteurs = "absents" }
            return
        }
        guard !ecoute else { return }
        ecoute = true
        noter("info", "capteurs : ecoute (essai \(essais + 1)) ; economie d'energie \(ProcessInfo.processInfo.isLowPowerModeEnabled ? "OUI" : "non")")
        garderLesExtraits(tout: true)
        extraits.vider()
        verrou.lock(); nbA = 0; nbM = 0; debutMesure = Date(); verrou.unlock()
        taches.append(Task { [weak self] in
            guard let self else { return }
            do {
                for try await lot in self.rapides.accelerometerUpdates() { self.recevoir(accel: lot) }
                if !Task.isCancelled { self.noter("info", "accelerometre : fin du flux"); self.reessayer() }
            } catch {
                self.noter("info", "accelerometre : \(error.localizedDescription)")
                self.reessayer()
            }
        })
        taches.append(Task { [weak self] in
            guard let self else { return }
            do {
                for try await lot in self.rapides.deviceMotionUpdates() { self.recevoir(mouv: lot) }
                if !Task.isCancelled { self.noter("info", "mouvement : fin du flux"); self.reessayer() }
            } catch {
                self.noter("info", "mouvement : \(error.localizedDescription)")
                self.reessayer()
            }
        })
        debutEcoute = Date()
    }
    private var surveille = false
    private var debutEcoute = Date()

    /// Un flux a échoué : on coupe tout et on relance 3 secondes plus tard, tant que la séance tourne.
    private func reessayer() {
        DispatchQueue.main.async {
            guard self.ecoute else { return }
            self.ecoute = false
            self.taches.forEach { $0.cancel() }; self.taches = []
            self.essais += 1
            DispatchQueue.main.asyncAfter(deadline: .now() + 3) {
                guard self.enCours, self.entrainement?.state == .running else { return }
                self.ecouterCapteurs()
            }
        }
    }

    /// Toutes les 5 secondes : le rythme réel des capteurs à l'écran. S'ils ne donnent rien : alerte rouge, vibration (une fois par minute) et relance.
    private var derniereVibration = Date.distantPast
    private func surveiller() {
        DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in
            guard let self, self.enCours else { self?.surveille = false; return }
            let silence = Date().timeIntervalSince(self.dernierLot), muet = silence > 5
            self.verrou.lock()
            let duree = max(1, Date().timeIntervalSince(self.debutMesure))
            let hzA = Int(Double(self.nbA) / duree), hzM = Int(Double(self.nbM) / duree)
            self.verrou.unlock()
            self.alerteCapteurs = muet
            self.capteurs = muet ? "0 Hz" : "\(hzA) / \(hzM) Hz"
            if muet {
                if Date().timeIntervalSince(self.derniereVibration) > 60 {
                    self.derniereVibration = Date()
                    WKInterfaceDevice.current().play(.failure)
                    self.noter("info", "capteurs muets")
                }
                if !self.ecoute { self.ecouterCapteurs() }
                else if silence > 20, Date().timeIntervalSince(self.debutEcoute) > 20 { self.reessayer() }
            }
            self.surveiller()
        }
    }
    private var dernierLot = Date.distantPast

    private func recevoir(mouv lot: [CMDeviceMotion]) {
        extraits.ajouter(mouvement: lot.map { (m: CMDeviceMotion) -> Extraits.Mouv in
            let u = m.userAcceleration, r = m.rotationRate, g = m.gravity
            return (m.timestamp, [Float(u.x), Float(u.y), Float(u.z), Float(r.x), Float(r.y), Float(r.z), Float(g.x), Float(g.y), Float(g.z)])
        })
        verrou.lock(); nbM += lot.count; verrou.unlock()
        garderLesExtraits()
    }

    private func recevoir(accel lot: [CMAccelerometerData]) {
        extraits.ajouter(accelerometre: lot.map { (m: CMAccelerometerData) -> Extraits.Accel in
            let a = m.acceleration
            return (m.timestamp, Float(a.x), Float(a.y), Float(a.z))
        })
        verrou.lock(); nbA += lot.count; verrou.unlock()
        let maintenant = Date()
        DispatchQueue.main.async { self.dernierLot = maintenant }
        garderLesExtraits()
        noterBatterie()
    }

    /// Écrit dans capteurs.bin les extraits prêts, avec une ligne « cand » (un choc) ou « suite » (tout est gardé) dans journal.csv :
    /// numéro, force du plus grand choc (g), octets, secondes écoulées depuis ce choc, rotation la plus rapide (°/s), swings dedans.
    private func garderLesExtraits(tout: Bool = false) {
        for e in extraits.sortir(tout: tout) {
            ecriture.async { try? self.binaire?.write(contentsOf: e.donnees) }
            noter(e.continu ? "suite" : "cand", "\(e.numero),\(String(format: "%.1f", e.pic)),\(e.donnees.count),\(String(format: "%.1f", e.retard)),\(Int(e.rotation * 57.2958)),\(e.swings)")
            DispatchQueue.main.async { self.candidats += e.continu ? 0 : 1; self.swings += e.swings }
        }
    }

    // MARK: Envoi à l'iPhone

    // Les fichiers restent toujours sur la montre. Un fichier « .recu » posé à côté dit que l'iPhone l'a bien eu.
    private static let fichiers = ["journal.csv", "capteurs.bin"]

    private func envoyer(dossier d: URL, saufRecus: Bool = false) {
        guard WCSession.isSupported() else { return }
        let enRoute = Set(WCSession.default.outstandingFileTransfers.compactMap { t -> String? in
            guard let seance = t.file.metadata?["seance"] as? String, let nom = t.file.metadata?["fichier"] as? String else { return nil }
            return seance + "/" + nom
        })
        for nom in Enregistreur.fichiers where !enRoute.contains(d.lastPathComponent + "/" + nom) {
            let u = d.appendingPathComponent(nom)
            guard FileManager.default.fileExists(atPath: u.path) else { continue }
            if saufRecus, FileManager.default.fileExists(atPath: u.path + ".recu") { continue }
            WCSession.default.transferFile(u, metadata: ["seance": d.lastPathComponent, "fichier": nom])
            noterEnvoi("envoi \(d.lastPathComponent)/\(nom)")
        }
        DispatchQueue.main.async { self.compterAEnvoyer() }
    }

    /// Ce que l'iPhone n'a pas encore reçu repart tout seul, à l'ouverture de l'app ou quand l'iPhone redevient joignable.
    private func envoyerLeReste() {
        ecriture.async {
            guard WCSession.default.activationState == .activated else { return }
            let actuelle = try? String(contentsOf: self.marque, encoding: .utf8)   // la séance qui tourne n'est pas finie d'écrire
            let tous = (try? FileManager.default.contentsOfDirectory(at: self.racine, includingPropertiesForKeys: nil)) ?? []
            for d in tous where d.lastPathComponent.hasPrefix("seance-") && d.lastPathComponent != actuelle {
                self.envoyer(dossier: d, saufRecus: true)
            }
        }
    }

    /// Ce que la montre sait de l'iPhone, dans envoi.txt : de quoi comprendre un envoi qui n'arrive pas.
    private func noterEnvoi(_ quoi: String) {
        let s = WCSession.default
        let ligne = "\(Enregistreur.iso.string(from: Date())),\(quoi),active=\(s.activationState.rawValue),appIPhone=\(s.isCompanionAppInstalled),"
            + "joignable=\(s.isReachable),aDeverrouiller=\(s.iOSDeviceNeedsUnlockAfterRebootForReachability),enAttente=\(s.outstandingFileTransfers.count)\n"
        ecriture.async {
            let u = self.racine.appendingPathComponent("envoi.txt")
            if !FileManager.default.fileExists(atPath: u.path) { FileManager.default.createFile(atPath: u.path, contents: nil) }
            guard let f = try? FileHandle(forWritingTo: u) else { return }
            _ = try? f.seekToEnd()
            try? f.write(contentsOf: Data(ligne.utf8))
            try? f.close()
        }
    }

    func renvoyerTout() {
        let tous = (try? FileManager.default.contentsOfDirectory(at: racine, includingPropertiesForKeys: nil)) ?? []
        let seances = tous.filter { $0.lastPathComponent.hasPrefix("seance-") }
        ecriture.async {
            WCSession.default.outstandingFileTransfers.forEach { $0.cancel() }
            seances.forEach { self.envoyer(dossier: $0) }
        }
        dire(seances.isEmpty ? "Aucune séance gardée." : "\(seances.count) séance(s) renvoyée(s).")
    }

    private func compterAEnvoyer() {
        guard WCSession.isSupported() else { return }
        aEnvoyer = WCSession.default.outstandingFileTransfers.count
    }
}

extension Enregistreur: CLLocationManagerDelegate {
    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        for p in locations {
            if let d = debut, p.timestamp < d.addingTimeInterval(-2) { continue }   // vieille position gardée en mémoire
            let ligne = String(format: "%.7f,%.7f,%.1f,%.1f,%.2f,%.0f", p.coordinate.latitude, p.coordinate.longitude,
                               p.altitude, p.horizontalAccuracy, p.speed, p.course)
            let h = Enregistreur.iso.string(from: p.timestamp)
            ecriture.async {
                if let d = "\(h),gps,\(ligne)\n".data(using: .utf8) { try? self.journal?.write(contentsOf: d) }
            }
        }
        let n = locations.count, prec = locations.last?.horizontalAccuracy ?? -1
        DispatchQueue.main.async { self.points += n; self.precision = prec }
        noterBatterie()
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        noter("info", "gps : \(error.localizedDescription)")
    }
}

extension Enregistreur: HKWorkoutSessionDelegate {
    func workoutSession(_ workoutSession: HKWorkoutSession, didChangeTo toState: HKWorkoutSessionState,
                        from fromState: HKWorkoutSessionState, date: Date) {
        noter("info", "seance etat \(fromState.rawValue) vers \(toState.rawValue)")
        // Les capteurs rapides n'existent que pendant une séance active (sinon erreur 109, « non disponible »).
        if toState == .running { DispatchQueue.main.async { self.ecouterCapteurs() } }
    }

    func workoutSession(_ workoutSession: HKWorkoutSession, didFailWithError error: Error) {
        noter("info", "seance erreur : \(error.localizedDescription)")
        dire("Séance : \(error.localizedDescription)")
    }
}

extension Enregistreur: WCSessionDelegate {
    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        noterEnvoi("ouverture" + (error.map { " : \($0.localizedDescription)" } ?? ""))
        DispatchQueue.main.async { self.compterAEnvoyer(); self.envoyerLeReste() }
    }

    func sessionCompanionAppInstalledDidChange(_ session: WCSession) {
        noterEnvoi("app de l'iPhone")
        DispatchQueue.main.async { self.envoyerLeReste() }
    }

    func sessionReachabilityDidChange(_ session: WCSession) {
        noterEnvoi("iPhone joignable ou non")
        if session.isReachable { DispatchQueue.main.async { self.envoyerLeReste() } }
    }

    func session(_ session: WCSession, didFinish fileTransfer: WCSessionFileTransfer, error: Error?) {
        let seance = fileTransfer.file.metadata?["seance"] as? String ?? "?", nom = fileTransfer.file.metadata?["fichier"] as? String ?? "?"
        noterEnvoi("\(seance)/\(nom) " + (error.map { "erreur \(($0 as NSError).code) : \($0.localizedDescription)" } ?? "recu"))
        if error == nil {
            ecriture.async {
                let u = self.racine.appendingPathComponent(seance).appendingPathComponent(nom + ".recu")
                FileManager.default.createFile(atPath: u.path, contents: nil)
            }
        }
        DispatchQueue.main.async {
            self.compterAEnvoyer()
            if self.enCours { return }
            if error != nil { self.message = "Séance gardée sur la montre. L'envoi se fera plus tard." }
            else if self.aEnvoyer == 0 { self.message = "Fichiers reçus par l'iPhone." }
        }
    }
}
