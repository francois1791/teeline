// PROTOTYPE JETABLE (spike S2) — l'Enregistreur.
// Ce qu'il fait pendant une séance :
//   1. ouvre une « séance d'entraînement » golf (HealthKit) : c'est ce qui garde l'appli vivante, écran éteint ;
//   2. écrit chaque position GPS dans journal.csv ;
//   3. écrit le niveau de batterie toutes les 5 minutes ;
//   4. écoute les capteurs rapides (accéléromètre 800 fois par seconde, mouvement 200 fois par seconde)
//      et ne garde que 2 secondes autour de chaque grand choc (un « swing possible ») dans capteurs.bin ;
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
    @Published var candidats = 0
    @Published var capteurs = "—"
    @Published var message = ""
    @Published var aEnvoyer = 0
    @Published var bloc = 0          // practice : numéro du bloc de la fiche en cours

    // Réglages du prototype.
    static let seuilG: Double = 3.0          // practice : on garde tout choc de plus de 3 g (les petites approches sont douces)
    static let avant: TimeInterval = 1.5     // secondes gardées avant le choc
    static let apres: TimeInterval = 1.5     // secondes gardées après le choc (la fin du geste comprise)
    static let repos: TimeInterval = 3.0     // pas deux candidats en moins de 3 secondes
    static let pasBatterie: TimeInterval = 300

    private let sante = HKHealthStore()
    private var seance: HKWorkoutSession?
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

    // Capteurs (touchés seulement sous « verrou »).
    private let verrou = NSLock()
    private var accel: [(t: Double, x: Float, y: Float, z: Float)] = []
    private var mouv: [(t: Double, v: [Float])] = []
    private var picT: Double = 0, picG: Double = 0, finFenetre: Double = 0, dernierCandidat: Double = -100
    private var nbA = 0, nbM = 0, debutMesure = Date()
    private var nbCandidats = 0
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

    func demarrer() {
        guard !enCours, !demarrage else { return }
        demarrage = true
        dire("Autorisation…")
        gps.requestWhenInUseAuthorization()
        sante.requestAuthorization(toShare: [HKObjectType.workoutType()], read: nil) { [weak self] ok, err in
            guard let self else { return }
            guard ok else { self.demarrage = false; self.dire("Santé refusée : \(err?.localizedDescription ?? "?")"); return }
            let f = DateFormatter(); f.dateFormat = "yyyyMMdd-HHmmss"
            let nom = "seance-" + f.string(from: Date())
            self.ouvrirFichiers(nom: nom)
            self.lancerSeance(reprise: nil)
        }
    }

    private func lancerSeance(reprise: HKWorkoutSession?) {
        do {
            let s: HKWorkoutSession
            if let reprise { s = reprise } else {
                let c = HKWorkoutConfiguration()
                c.activityType = .golf
                c.locationType = .outdoor
                s = try HKWorkoutSession(healthStore: sante, configuration: c)
            }
            let b = s.associatedWorkoutBuilder()
            s.delegate = self
            seance = s; constructeur = b
            if reprise == nil {
                let d = Date()
                s.startActivity(with: d)
                b.beginCollection(withStart: d) { _, _ in }
                noter("info", "depart")
            } else {
                noter("info", "reprise apres arret")
            }
            let d0 = reprise?.startDate ?? Date()
            DispatchQueue.main.async {
                self.enCours = true; self.bloc = 0; self.demarrage = false; self.debut = d0; self.message = ""
                self.gps.desiredAccuracy = kCLLocationAccuracyBest
                self.gps.activityType = .fitness
                self.gps.startUpdatingLocation()
                if !self.surveille { self.surveille = true; self.surveiller() }
            }
            if s.state == .running { DispatchQueue.main.async { self.ecouterCapteurs() } }   // sinon : au passage à « active » (délégué de la séance)
            noterBatterie(force: true)
        } catch {
            demarrage = false
            dire("Séance impossible : \(error.localizedDescription)")
        }
    }

    /// Practice : marque dans le journal le début du bloc suivant de la fiche.
    func blocSuivant() {
        guard enCours else { return }
        bloc += 1
        noter("bloc", "\(bloc)")
        WKInterfaceDevice.current().play(.click)
    }

    func arreter() {
        guard enCours else { return }
        noterBatterie(force: true)
        noter("info", "arret")
        taches.forEach { $0.cancel() }; taches = []; ecoute = false; essais = 0
        DispatchQueue.main.async { self.alerteCapteurs = false }
        gps.stopUpdatingLocation()
        let fin = Date()
        seance?.end()
        constructeur?.endCollection(withEnd: fin) { [weak self] _, _ in
            self?.constructeur?.finishWorkout { _, _ in }
        }
        seance = nil
        let d = dossier
        ecriture.async {
            try? self.journal?.close(); try? self.binaire?.close()
            self.journal = nil; self.binaire = nil
            try? FileManager.default.removeItem(at: self.marque)
            if let d { self.envoyer(dossier: d) }
        }
        dossier = nil
        DispatchQueue.main.async { self.enCours = false; self.message = "Envoi vers l'iPhone…" }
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
            self.ouvrirFichiers(nom: nom)
            self.lancerSeance(reprise: s)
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
            let tete = "# Tee Line S2 ; \(app.model) ; \(app.systemName) \(app.systemVersion) ; seuil \(Enregistreur.seuilG) g\n"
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
        verrou.lock(); accel = []; mouv = []; nbA = 0; nbM = 0; debutMesure = Date(); finFenetre = 0; verrou.unlock()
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
                guard self.enCours, self.seance?.state == .running else { return }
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
        verrou.lock()
        for m in lot {
            let u = m.userAcceleration, r = m.rotationRate, g = m.gravity
            mouv.append((m.timestamp, [Float(u.x), Float(u.y), Float(u.z), Float(r.x), Float(r.y), Float(r.z),
                                       Float(g.x), Float(g.y), Float(g.z)]))
        }
        nbM += lot.count
        if mouv.count > 1600 { mouv.removeFirst(mouv.count - 800) }     // on garde environ 4 secondes
        verrou.unlock()
    }

    private func recevoir(accel lot: [CMAccelerometerData]) {
        var fenetre: Data?
        var pic = 0.0, numero = 0
        verrou.lock()
        for a in lot {
            let v = a.acceleration, t = a.timestamp
            accel.append((t, Float(v.x), Float(v.y), Float(v.z)))
            let g = (v.x * v.x + v.y * v.y + v.z * v.z).squareRoot()
            if finFenetre == 0 {
                if g >= Enregistreur.seuilG, t - dernierCandidat >= Enregistreur.repos {
                    picT = t; picG = g; finFenetre = t + Enregistreur.apres
                }
            } else {
                if g > picG { picG = g }
                if t >= finFenetre {
                    nbCandidats += 1; numero = nbCandidats; pic = picG
                    fenetre = paquet(numero: numero)
                    dernierCandidat = picT; finFenetre = 0
                }
            }
        }
        nbA += lot.count
        let maintenant = Date()
        DispatchQueue.main.async { self.dernierLot = maintenant }
        if accel.count > 6400 { accel.removeFirst(accel.count - 3200) }  // on garde environ 4 secondes
        verrou.unlock()

        if let fenetre {
            ecriture.async { try? self.binaire?.write(contentsOf: fenetre) }
            noter("cand", "\(numero),\(String(format: "%.1f", pic)),\(fenetre.count)")
            DispatchQueue.main.async { self.candidats = numero }
        }
        noterBatterie()
    }

    /// Un candidat dans capteurs.bin (petit-boutiste) :
    /// « TLW1 », numéro (UInt32), heure Unix (Float64), instant du choc (Float64, horloge des capteurs), pic en g (Float32),
    /// nA (UInt32), nM (UInt32), puis nA × [t Float64, x y z Float32] et nM × [t Float64, 9 Float32 :
    /// accélération propre xyz, vitesse de rotation xyz, gravité xyz].
    private func paquet(numero: Int) -> Data {
        let t0 = picT - Enregistreur.avant, t1 = picT + Enregistreur.apres
        let a = accel.filter { $0.t >= t0 && $0.t <= t1 }
        let m = mouv.filter { $0.t >= t0 && $0.t <= t1 }
        var d = Data("TLW1".utf8)
        func ajouter<T>(_ v: T) { var x = v; withUnsafeBytes(of: &x) { d.append(contentsOf: $0) } }
        ajouter(UInt32(numero)); ajouter(Date().timeIntervalSince1970); ajouter(picT); ajouter(Float(picG))
        ajouter(UInt32(a.count)); ajouter(UInt32(m.count))
        for s in a { ajouter(s.t); ajouter(s.x); ajouter(s.y); ajouter(s.z) }
        for s in m { ajouter(s.t); for f in s.v { ajouter(f) } }
        return d
    }

    // MARK: Envoi à l'iPhone

    private func envoyer(dossier d: URL) {
        guard WCSession.isSupported() else { return }
        for nom in ["journal.csv", "capteurs.bin"] {
            let u = d.appendingPathComponent(nom)
            guard FileManager.default.fileExists(atPath: u.path) else { continue }
            WCSession.default.transferFile(u, metadata: ["seance": d.lastPathComponent, "fichier": nom])
        }
        DispatchQueue.main.async { self.compterAEnvoyer() }
    }

    func renvoyerTout() {
        let tous = (try? FileManager.default.contentsOfDirectory(at: racine, includingPropertiesForKeys: nil)) ?? []
        let seances = tous.filter { $0.lastPathComponent.hasPrefix("seance-") }
        ecriture.async { seances.forEach { self.envoyer(dossier: $0) } }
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
        DispatchQueue.main.async { self.compterAEnvoyer() }
    }

    func session(_ session: WCSession, didFinish fileTransfer: WCSessionFileTransfer, error: Error?) {
        DispatchQueue.main.async {
            self.compterAEnvoyer()
            if let error { self.message = "Envoi : \(error.localizedDescription)" }
            else if self.aEnvoyer == 0 { self.message = "Fichiers reçus par l'iPhone." }
        }
    }
}
