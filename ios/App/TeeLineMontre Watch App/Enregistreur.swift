// PROTOTYPE JETABLE (spike S2) — l'Enregistreur.
// Ce qu'il fait pendant une séance :
//   1. ouvre une « séance d'entraînement » golf (HealthKit) : c'est ce qui garde l'appli vivante, écran éteint ;
//   2. écrit chaque position GPS dans journal.csv ;
//   3. écrit le niveau de batterie toutes les 5 minutes ;
//   4. écoute les capteurs rapides (accéléromètre 800 fois par seconde, mouvement 200 fois par seconde)
//      et ne garde dans capteurs.bin que des extraits : de 2,5 s avant le premier choc à 1,5 s après le dernier,
//      ou tout, sans attendre de choc, pour les gestes très doux (Extraits.swift, Fiche.swift) ;
//   5. écoute aussi le micro et ne garde dans sons.wav que le son autour de chaque choc (Micro.swift, Sons.swift) ;
//   6. note ce que francois répond après chaque balle, en un toucher ;
//   7. écrit aussi le cœur, la boussole, l'altitude et la marche (Appoint.swift) ;
//   8. à l'arrêt, envoie les fichiers à l'iPhone.
// Les capteurs passent avant tout : si le micro ou le cœur manque ou se coupe, le reste continue sans lui.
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
    @Published var debutBloc = Date()
    @Published var rangs: [Int: [Int]] = [:]  // les réponses données, par bloc : leur rang, à partir de 0
    @Published var clubs: [Int: String] = [:] // « 30 balles » : le club de chaque série
    @Published var vues: [Int: Int] = [:]     // frappes que la montre a reconnues, par bloc
    @Published var dernierChoix = -1          // le bouton qui vient d'être touché
    @Published var son = EtatDuSon.sans
    @Published var sonsGardes = 0
    @Published var dernierCoup: Sons.Morceau?  // à réécouter
    @Published var compte = Compte()          // le nombre de balles
    @Published var appoint = Appoint.Etat()
    @Published var calage = Calage.attend     // le son et les capteurs sont-ils à la même heure ? Trois claquements de mains le disent
    @Published var greenJusqua: Date?         // Sans fiche : on garde tout jusqu'à cette heure
    @Published var finies: [String: Date] = UserDefaults.standard.dictionary(forKey: "fiches-finies") as? [String: Date] ?? [:]

    /// Le bloc en cours : celui de la fiche, ou la série jouée avec le club choisi. Rien : pas de fiche, fiche finie, ou club pas encore choisi.
    var ici: Bloc? { seance.auClub ? clubs[bloc].map(seance.compteur ? Bloc.compte : Bloc.serie) : seance.bloc(bloc) }
    var reponses: Int { rangs.values.reduce(0) { $0 + $1.count } }

    /// La fiche a été finie il y a moins de 12 heures.
    func dejaFaite(_ s: Seance) -> Bool { finies[s.rawValue].map { Date().timeIntervalSince($0) < 43_200 } ?? false }

    enum EtatDuSon { case sans, refuse, ecoute, coupe }
    enum Calage { case attend, rien, ecart(Int) }   // l'écart, en millisecondes, entre un claquement et son bruit

    // Réglages du prototype.
    static let pasBatterie: TimeInterval = 300
    static let dureeGreen: TimeInterval = 240   // « Je putte » garde tout pendant 4 minutes, au cas où on oublierait de l'arrêter
    static let limiteDuSon = 80 * 1024 * 1024   // octets de son par séance ; deux heures de tests en font environ 30 millions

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
    private var wav: FichierWav?
    private var derniereBatterie = Date.distantPast

    // Capteurs.
    private let extraits = Extraits()
    private let verrou = NSLock()           // garde les trois compteurs du rythme
    private var nbA = 0, nbM = 0, debutMesure = Date()
    #if targetEnvironment(simulator)
    private let faux = Faux()
    #endif
    private var demarrage = false   // évite deux départs si le bouton est touché deux fois
    private var dernierInstant = 0.0    // celui de la dernière mesure reçue, à l'horloge des capteurs

    // Son.
    private let sons = Sons(), chocsNets = ChocsNets()
    private var micro: Micro!
    private var sonVoulu = false
    private var dernierEssaiDuSon = Date.distantPast
    private var derniersSons: [Sons.Morceau] = [], derniereFrappe = -Double.infinity, dernierToucher = -Double.infinity
    private var autres: Appoint!
    private var aJuger: [(extrait: Int, instant: Double, mouvement: [Extraits.Mouv])] = []   // frappes proposées, qui attendent leur son
    private let verrouJuger = NSLock()

    // Notes.
    private var changements: [(heure: Double, bloc: Int)] = []   // pour rendre une frappe au bloc où elle a eu lieu
    private var derniereReponse = Date.distantPast

    private static let iso: ISO8601DateFormatter = {
        let f = ISO8601DateFormatter(); f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]; return f
    }()

    override init() {
        super.init()
        micro = Micro(sons: sons) { [weak self] in self?.noter("info", $0) }
        autres = Appoint(noter: { [weak self] in self?.noter($0, $1) }, montrer: { [weak self] in self?.appoint = $0 })
        gps.delegate = self
        if WCSession.isSupported() { WCSession.default.delegate = self; WCSession.default.activate() }
        WKInterfaceDevice.current().isBatteryMonitoringEnabled = true
        reprendreSiBesoin()
        compterAEnvoyer()
        #if targetEnvironment(simulator)
        essayerToutSeul()
        #endif
    }

    #if targetEnvironment(simulator)
    func recevoirDuFauxMicro(_ m: Sons.Morceau) { if sonVoulu { sons.ajouter(m) } }

    /// ESSAI=fiche:bloc:réponses (Faux.swift), pour photographier un écran sans toucher la montre. « 30 balles » : au fer 7, dès qu'un nombre de réponses est donné.
    private func essayerToutSeul() {
        let mots = (ProcessInfo.processInfo.environment["ESSAI"] ?? "").split(separator: ":").map(String.init)
        guard let quoi = mots.first.flatMap(Seance.init) else { return }
        func suite() {
            guard enCours else { return DispatchQueue.main.asyncAfter(deadline: .now() + 0.2, execute: suite) }
            for _ in 1..<max(1, mots.count > 1 ? Int(mots[1]) ?? 1 : 1) { self.changerDeBloc(1) }
            if quoi.auClub, mots.count > 2 { self.choisir("Fer 7") }
            for i in 0..<(mots.count > 2 ? Int(mots[2]) ?? 0 : 0) {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.6 * Double(i)) { self.repondre(quoi == .serie ? [0, 0, 1, 0, 3, 2, 0][i % 7] : i % 3) }
            }
            if mots.last == "green" { self.putter() }
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { self.demarrer(quoi); suite() }
        if let s = ProcessInfo.processInfo.environment["ARRET"].flatMap(Double.init) { DispatchQueue.main.asyncAfter(deadline: .now() + s) { self.arreter() } }
    }
    #endif

    private var racine: URL { FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0] }
    private var marque: URL { racine.appendingPathComponent("en-cours.txt") }

    // MARK: Démarrer, arrêter, reprendre

    func demarrer(_ quoi: Seance) {
        guard !enCours, !demarrage else { return }
        demarrage = true
        seance = quoi
        dire("Autorisation…")
        #if targetEnvironment(simulator)
        commencer(quoi, son: .ecoute)   // pas de capteurs ni de séance dans un simulateur : Faux.swift les invente
        #else
        if quoi.gps { gps.requestWhenInUseAuthorization() }
        sante.requestAuthorization(toShare: [HKObjectType.workoutType()], read: [HKQuantityType(.heartRate)]) { [weak self] ok, err in
            guard let self else { return }
            guard ok else { self.demarrage = false; self.dire("Santé refusée : \(err?.localizedDescription ?? "?")"); return }
            Micro.demander { oui in self.commencer(quoi, son: oui ? .ecoute : .refuse) }
        }
        #endif
    }

    private func commencer(_ quoi: Seance, son etat: EtatDuSon) {
        let f = DateFormatter(); f.dateFormat = "yyyyMMdd-HHmmss"
        let nom = "seance-" + f.string(from: Date()) + "-" + quoi.rawValue
        ouvrirFichiers(nom: nom)
        guard lancerSeance(quoi, bloc: quoi == .libre ? 0 : 1, reprise: nil) else { return }
        if etat == .refuse { noter("info", "son : refuse") }
        lancerLeSon(etat)
    }

    /// Après la séance et les capteurs, jamais avant : le micro ne doit rien pouvoir empêcher.
    private func lancerLeSon(_ etat: EtatDuSon) {
        sonVoulu = etat == .ecoute
        let tombee = sonVoulu && Micro.aFaitTomberLApp
        if tombee { noter("info", "son : pas demarre, il a arrete l'app la derniere fois") }
        DispatchQueue.main.async { self.son = tombee ? .coupe : etat }
        dernierEssaiDuSon = tombee ? .distantFuture : Date()
        #if !targetEnvironment(simulator)
        if sonVoulu, !tombee { micro.demarrer() }
        #endif
    }

    /// Le bouton « Relancer le son ».
    func relancerLeSon() {
        guard enCours, sonVoulu else { return }
        Micro.oublierLaChute()
        dernierEssaiDuSon = Date()
        micro.demarrer()
    }

    @discardableResult
    private func lancerSeance(_ quoi: Seance, bloc numero: Int, reprise: HKWorkoutSession?) -> Bool {
        do {
            #if targetEnvironment(simulator)
            noter("info", "depart \(quoi.rawValue)")
            #else
            let s: HKWorkoutSession
            if let reprise { s = reprise } else {
                let c = HKWorkoutConfiguration()
                c.activityType = .golf
                c.locationType = .outdoor   // au putt aussi : c'est le réglage dont on sait qu'il marche sur cette montre
                s = try HKWorkoutSession(healthStore: sante, configuration: c)
            }
            let b = s.associatedWorkoutBuilder()
            b.dataSource = HKLiveWorkoutDataSource(healthStore: sante, workoutConfiguration: s.workoutConfiguration)   // sans lui, pas de cœur
            b.delegate = autres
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
            #endif
            let d0 = reprise?.startDate ?? Date()
            if reprise == nil { extraits.remettreAZero(); sons.remettreAZero(); changements = [] }
            verrouJuger.lock(); aJuger = []; verrouJuger.unlock()
            if quoi.compteur { noter("info", "compte des balles : regles \(Frappe.version)") }
            regler(quoi, numero)
            if reprise == nil, numero > 0 { noter("bloc", "\(numero)") }
            DispatchQueue.main.async {
                if reprise == nil { self.points = 0; self.candidats = 0; self.swings = 0; self.sonsGardes = 0; self.compte = Compte(); self.rangs = [:]; self.clubs = [:]; self.vues = [:] }
                self.dernierCoup = nil; self.derniersSons = []; self.derniereFrappe = -.infinity
                self.seance = quoi; self.bloc = numero; self.debutBloc = Date(); self.dernierChoix = -1; self.greenJusqua = nil; self.calage = .attend
                self.changements.append((Date().timeIntervalSince1970, numero))
                self.enCours = true; self.demarrage = false; self.debut = d0; self.message = ""
                if quoi.gps {
                    self.gps.desiredAccuracy = kCLLocationAccuracyBest
                    self.gps.activityType = .fitness
                    self.gps.startUpdatingLocation()
                }
                if !self.surveille { self.surveille = true; self.surveiller() }
            }
            #if targetEnvironment(simulator)
            DispatchQueue.main.async { self.faux.demarrer(self) }
            #else
            if quoi != .balles { autres.demarrer() }     // compter des balles n'a besoin ni de la boussole ni de la marche : autant de batterie gagnée
            if quoi != .balles, CLLocationManager.headingAvailable() { DispatchQueue.main.async { self.gps.startUpdatingHeading() } }
            if s.state == .running { DispatchQueue.main.async { self.ecouterCapteurs() } }   // sinon : au passage à « active » (délégué de la séance)
            #endif
            noterBatterie(force: true)
            return true
        } catch {
            demarrage = false
            dire("Séance impossible : \(error.localizedDescription)")
            return false
        }
    }

    /// Ce que demande un bloc : tout garder ou attendre un choc, et à partir de quel petit choc garder le son.
    private func regler(_ quoi: Seance, _ numero: Int) {
        extraits.toutGarder(quoi.toutGarder(numero))
        chocsNets.regler(quoi.bloc(numero)?.calage == true ? .mains : quoi.toutGarder(numero) ? .doux : .frappe)
    }

    /// Marque dans le journal le début d'un bloc de la fiche. « nombre » vaut -1 pour revenir en arrière après un appui en trop.
    func changerDeBloc(_ nombre: Int) {
        guard enCours, bloc + nombre >= 1, seance.auClub ? nombre < 0 || ici != nil : bloc + nombre <= seance.fiche.count + 1 else { return }
        bloc += nombre; debutBloc = Date(); dernierChoix = -1; calage = .attend; dernierCoup = nil
        regler(seance, bloc)
        noter("bloc", "\(bloc)")
        changements.append((Date().timeIntervalSince1970, bloc))
        if !seance.auClub, bloc > seance.fiche.count {
            finies[seance.rawValue] = Date()
            UserDefaults.standard.set(finies, forKey: "fiches-finies")
            noter("info", "fiche finie")
        }
        vibrer()
    }

    /// « 30 balles », « Mes balles » : le club de la série. Ligne « club » : numéro de la série, club.
    func choisir(_ club: String) {
        guard enCours, seance.auClub, ici == nil else { return }
        clubs[bloc] = club; debutBloc = Date()
        noter("club", "\(bloc),\(club)")
        vibrer()
    }

    // MARK: Compter les balles

    /// Juge les frappes dont le son est arrivé. Sans micro, on n'attend pas ; s'il se tait, au plus 4 secondes. « tout » : à l'arrêt, sans rien attendre.
    /// Ligne « compte » : numéro de l'extrait, instant, avis (balle, confirmer, essai, muet), force du bruit (dB), écart au seuil (dB), rotation (°/s).
    private func jugerLesFrappes(tout: Bool = false) {
        verrou.lock(); let maintenant = dernierInstant; verrou.unlock()
        verrouJuger.lock(); defer { verrouJuger.unlock() }
        aJuger.removeAll { p in
            let f = Frappe.fenetre(p.instant), (son, complet) = sons.entre(f.debut, f.fin)
            guard tout || complet || !sonVoulu || maintenant > f.fin + 4 else { return false }
            let r = Frappe(instant: p.instant, mouvement: p.mouvement, son: son)
            noter("compte", String(format: "%d,%.5f,%@,%@,%@,%.0f", p.extrait, p.instant, r.avis.rawValue,
                                   r.niveau.map { String(format: "%.1f", $0) } ?? "", r.marge.map { String(format: "%.1f", $0) } ?? "", r.rotation))
            DispatchQueue.main.async { self.compte.ajouter(p.instant, r.avis) }
            return true
        }
    }

    /// Le joueur corrige. Ligne « correction » : 1 ou -1, le nouveau compte, ce qui a changé (ajoutee, ou l'instant de la balle retirée).
    func corriger(_ de: Int) {
        guard enCours, seance.compteur else { return }
        var quoi = "ajoutee"
        if de > 0 { compte.plus() } else {
            switch compte.moins() {
            case .rien: return
            case .ajoutee: break
            case .balle(let t): quoi = String(format: "%.5f", t)
            }
        }
        noter("correction", "\(de),\(compte.total),\(quoi)")
        vibrer()
    }

    // MARK: Une réponse par balle

    /// Ligne « note » : bloc, numéro de la balle dans le bloc, rang de la réponse (à partir de 1), la réponse, et 1 si la fiche demandait un essai avant cette balle.
    func repondre(_ rang: Int) {
        let faites = rangs[bloc]?.count ?? 0
        guard enCours, let b = ici, b.reponses.indices.contains(rang), faites < b.but, Date().timeIntervalSince(derniereReponse) > 0.5 else { return }
        derniereReponse = Date()
        noter("note", "\(bloc),\(faites + 1),\(rang + 1),\(b.reponses[rang]),\(b.essaiUneSurDeux && faites % 2 == 1 ? 1 : 0)")
        rangs[bloc, default: []].append(rang)
        dernierChoix = rang
        vibrer(faites + 1 == b.but ? .success : .click)
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.9) { if Date().timeIntervalSince(self.derniereReponse) >= 0.9 { self.dernierChoix = -1 } }
    }

    /// Un mauvais bouton : la dernière réponse du bloc est retirée. Dans le journal, son rang vaut 0.
    func effacerLaReponse() {
        guard enCours, let faites = rangs[bloc]?.count, faites > 0 else { return }
        noter("note", "\(bloc),\(faites),0,effacee,0")
        rangs[bloc]?.removeLast(); dernierChoix = -1
        vibrer()
    }

    // MARK: Sans fiche, sur un green

    /// Les putts ne font pas de choc de plus de 3 g : sans ce bouton, « Sans fiche » ne les garde pas.
    func putter() {
        guard enCours, seance == .libre else { return }
        let fin = Date().addingTimeInterval(Enregistreur.dureeGreen)
        greenJusqua = fin
        extraits.toutGarder(true); chocsNets.regler(.doux)
        noter("info", "green : tout garder")
        vibrer()
        DispatchQueue.main.asyncAfter(deadline: .now() + Enregistreur.dureeGreen) { if self.greenJusqua == fin { self.finirDePutter() } }
    }

    func finirDePutter() {
        guard greenJusqua != nil else { return }
        greenJusqua = nil
        extraits.toutGarder(false); chocsNets.regler(.frappe)
        noter("info", "green : fini")
        vibrer()
    }

    // MARK: Réécouter

    func reecouter() {
        guard let m = dernierCoup else { return }
        noter("info", "reecoute")
        micro.rejouer(m)
        dernierToucher = ProcessInfo.processInfo.systemUptime
    }

    /// Une petite vibration sous le doigt. Elle secoue la montre comme un putt : le bruit gardé juste après n'est pas un coup.
    private func vibrer(_ genre: WKHapticType = .click) {
        WKInterfaceDevice.current().play(genre)
        dernierToucher = ProcessInfo.processInfo.systemUptime
    }

    /// Le dernier coup : le son où tombe la dernière frappe reconnue. La frappe et son bruit arrivent l'un après l'autre, dans un ordre ou dans l'autre.
    /// Un putt n'est pas reconnu comme une frappe : quand tout est gardé, c'est le dernier son, sauf juste après une frappe (le club qu'on repose) ou un toucher.
    private func rapprocher(son: Sons.Morceau? = nil, frappe: Double? = nil) {
        if let son { derniersSons = derniersSons.suffix(5) + [son] }
        if let frappe { derniereFrappe = max(derniereFrappe, frappe) }
        if son.map({ $0.debut < derniereFrappe + 15 }) ?? true, let m = derniersSons.last(where: { $0.debut <= derniereFrappe && derniereFrappe <= $0.fin }) {
            dernierCoup = m.autour(derniereFrappe)
        } else if let son, seance.toutGarder(bloc) || greenJusqua != nil, let choc = son.chocs.first, choc > derniereFrappe + 15, !(-0.1...2.5).contains(choc - dernierToucher) {
            dernierCoup = son
        }
    }

    /// Le dernier bloc écrit dans le journal d'une séance reprise, les réponses déjà données et les clubs déjà choisis.
    private func ouEnEtaitOn(_ nom: String) -> (bloc: Int, rangs: [Int: [Int]], clubs: [Int: String], compte: Compte) {
        let u = racine.appendingPathComponent(nom).appendingPathComponent("journal.csv")
        let lignes = ((try? String(contentsOf: u, encoding: .utf8)) ?? "").split(separator: "\n").map { $0.split(separator: ",", omittingEmptySubsequences: false) }
        var rangs: [Int: [Int]] = [:], clubs: [Int: String] = [:]
        for l in lignes where l.count > 3 {
            guard let b = Int(l[2]) else { continue }
            if l[1] == "club" { clubs[b] = String(l[3]) }
            guard l[1] == "note", l.count > 4, let rang = Int(l[4]) else { continue }
            if rang > 0 { rangs[b, default: []].append(rang - 1) } else { _ = rangs[b]?.popLast() }
        }
        return (lignes.last(where: { $0.count > 2 && $0[1] == "bloc" }).flatMap { Int($0[2]) } ?? 0, rangs, clubs, Compte(journal: lignes))
    }

    func arreter() {
        guard enCours else { return }
        noterBatterie(force: true)
        garderLesExtraits(tout: true)
        jugerLesFrappes(tout: true)
        garderLesSons(tout: true)
        noter("info", "arret")
        #if targetEnvironment(simulator)
        faux.arreter()
        #else
        if sonVoulu {
            micro.arreter()
            DispatchQueue.main.asyncAfter(deadline: .now() + 2) { if !self.enCours { self.sons.remettreAZero() } }   // il ne reste rien du son en mémoire
        }
        autres.arreter()
        gps.stopUpdatingHeading()
        #endif
        sonVoulu = false
        taches.forEach { $0.cancel() }; taches = []; ecoute = false; essais = 0
        DispatchQueue.main.async { self.alerteCapteurs = false; self.son = .sans; self.greenJusqua = nil }
        gps.stopUpdatingLocation()
        let fin = Date()
        entrainement?.end()
        constructeur?.endCollection(withEnd: fin) { [weak self] _, _ in
            self?.constructeur?.finishWorkout { _, _ in }
        }
        entrainement = nil
        let d = dossier
        ecriture.async {
            try? self.journal?.close(); try? self.binaire?.close(); self.wav?.fermer()
            self.journal = nil; self.binaire = nil; self.wav = nil
            try? FileManager.default.removeItem(at: self.marque)
            if let d { self.envoyer(dossier: d) }
        }
        dossier = nil
        let n = reponses
        DispatchQueue.main.async { self.enCours = false; self.message = (n > 0 ? "\(n) balles notées. " : self.seance.compteur ? "\(self.compte.total) balles. " : "") + "Envoi vers l'iPhone…" }
        DispatchQueue.main.asyncAfter(deadline: .now() + 30) {
            self.compterAEnvoyer()
            guard !self.enCours, self.aEnvoyer > 0 else { return }
            let enRoute = WCSession.default.outstandingFileTransfers.contains { $0.isTransferring }   // les longues séances mettent quelques minutes
            self.message = enRoute ? "L'envoi continue. Garde l'iPhone à côté." : "Séance gardée sur la montre. L'envoi se fera plus tard."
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
            let (bloc, rangs, clubs, compte) = self.ouEnEtaitOn(nom)
            self.ouvrirFichiers(nom: nom)
            DispatchQueue.main.async { self.rangs = rangs; self.clubs = clubs; self.compte = compte }
            self.lancerSeance(quoi, bloc: bloc, reprise: s)
            self.lancerLeSon(Micro.autorise ? .ecoute : .refuse)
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
            let tete = "# Tee Line S2 ; \(app.model) ; \(app.systemName) \(app.systemVersion) ; seuil \(Extraits.seuilG) g ; capture 4 ; fiche 4 ; poignet \(app.wristLocation == .left ? "gauche" : "droit") ; couronne \(app.crownOrientation == .left ? "gauche" : "droite")\n"
                + "heure,genre,a,b,c,d,e,f\n"
            FileManager.default.createFile(atPath: j.path, contents: tete.data(using: .utf8))
            FileManager.default.createFile(atPath: b.path, contents: nil)
        }
        journal = try? FileHandle(forWritingTo: j); _ = try? journal?.seekToEnd()
        binaire = try? FileHandle(forWritingTo: b); _ = try? binaire?.seekToEnd()
        dossier = d
        try? nom.write(to: marque, atomically: true, encoding: .utf8)
    }

    /// Une ligne du journal : heure, genre (gps, bat, horloge, bloc, club, cand, suite, frappe, son, note, coeur, cap, alt, marche, pas, compte, correction, info), puis jusqu'à 6 valeurs.
    private func noter(_ genre: String, _ valeurs: String) {
        let heure = Date()
        ecriture.async { self.ecrire(genre, valeurs, heure) }
    }

    /// Sur la file « ecriture » seulement.
    private func ecrire(_ genre: String, _ valeurs: String, _ heure: Date = Date()) {
        try? journal?.write(contentsOf: Data("\(Enregistreur.iso.string(from: heure)),\(genre),\(valeurs)\n".utf8))
    }

    private func noterBatterie(force: Bool = false) {
        let m = Date()
        guard force || m.timeIntervalSince(derniereBatterie) >= Enregistreur.pasBatterie else { return }
        derniereBatterie = m
        let niveau = Int((WKInterfaceDevice.current().batteryLevel * 100).rounded())
        verrou.lock()
        let duree = max(1, m.timeIntervalSince(debutMesure))
        let hzA = Int(Double(nbA) / duree), hzM = Int(Double(nbM) / duree), instant = dernierInstant
        nbA = 0; nbM = 0; debutMesure = m
        verrou.unlock()
        noter("bat", "\(niveau),\(hzA),\(hzM)")
        // Trois lectures de la même horloge : la montre, le dernier lot des capteurs, la dernière valeur du micro. Elles doivent se suivre à une seconde ou deux.
        noter("horloge", String(format: "%.3f,%.3f,%.3f", ProcessInfo.processInfo.systemUptime, instant, sonVoulu ? micro.dernierInstant : 0))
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
            self.surveillerLeSon()
            self.surveiller()
        }
    }
    private var dernierLot = Date.distantPast

    /// Le micro se tait : on le dit à l'écran, et on le relance quand l'app est devant (watchOS le refuse sinon).
    private func surveillerLeSon() {
        #if !targetEnvironment(simulator)
        guard sonVoulu else { return }
        let muet = micro.silence > 5
        if muet, son == .ecoute, Date().timeIntervalSince(dernierEssaiDuSon) > 5 { noter("info", "son : plus rien"); WKInterfaceDevice.current().play(.failure) }
        if !muet { son = .ecoute } else if Date().timeIntervalSince(dernierEssaiDuSon) > 5 { son = .coupe }
        if muet, WKApplication.shared().applicationState == .active, Date().timeIntervalSince(dernierEssaiDuSon) > 15 {
            dernierEssaiDuSon = Date()
            micro.demarrer()
        }
        #endif
    }

    private func recevoir(mouv lot: [CMDeviceMotion]) {
        recevoir(mouvement: lot.map { (m: CMDeviceMotion) -> Extraits.Mouv in
            let u = m.userAcceleration, r = m.rotationRate, g = m.gravity
            return (m.timestamp, [Float(u.x), Float(u.y), Float(u.z), Float(r.x), Float(r.y), Float(r.z), Float(g.x), Float(g.y), Float(g.z)])
        })
    }

    func recevoir(mouvement lot: [Extraits.Mouv]) {
        extraits.ajouter(mouvement: lot)
        verrou.lock(); nbM += lot.count; verrou.unlock()
        garderLesExtraits()
    }

    private func recevoir(accel lot: [CMAccelerometerData]) {
        recevoir(accelerometre: lot.map { (m: CMAccelerometerData) -> Extraits.Accel in
            let a = m.acceleration
            return (m.timestamp, Float(a.x), Float(a.y), Float(a.z))
        })
    }

    func recevoir(accelerometre lot: [Extraits.Accel]) {
        extraits.ajouter(accelerometre: lot)
        verrou.lock(); nbA += lot.count; dernierInstant = lot.last?.t ?? dernierInstant; verrou.unlock()
        let maintenant = Date()
        DispatchQueue.main.async { self.dernierLot = maintenant }
        garderLesExtraits()
        jugerLesFrappes()
        if seance != .balles { sons.garder(chocsNets.chercher(lot)) }   // « Mes balles » : le son est jugé, puis il s'efface tout seul. Rien n'est écrit
        garderLesSons()
        noterBatterie()
    }

    /// Écrit dans capteurs.bin les extraits prêts, avec une ligne « cand » (un choc) ou « suite » (tout est gardé) dans journal.csv :
    /// numéro, force du plus grand choc (g), octets, secondes écoulées depuis ce choc, rotation la plus rapide (°/s), swings dedans.
    private func garderLesExtraits(tout: Bool = false) {
        for e in extraits.sortir(tout: tout) {
            ecriture.async { try? self.binaire?.write(contentsOf: e.donnees) }
            noter(e.continu ? "suite" : "cand", "\(e.numero),\(String(format: "%.1f", e.pic)),\(e.donnees.count),\(String(format: "%.1f", e.retard)),\(Int(e.rotation * 57.2958)),\(e.swings)")
            // « frappe » : numéro de l'extrait, instant (horloge des capteurs), saut entre deux mesures (g). La montre a cru voir le club toucher quelque chose.
            for b in e.balles { noter("frappe", "\(e.numero),\(String(format: "%.5f", b.t)),\(String(format: "%.1f", b.saut))") }
            if seance.compteur, !e.balles.isEmpty {
                verrouJuger.lock(); aJuger += e.balles.map { (e.numero, $0.t, e.mouvement) }; verrouJuger.unlock()
            }
            let heures = e.balles.map { $0.t + e.decalage }, derniere = e.balles.last?.t
            DispatchQueue.main.async {
                if let derniere { self.rapprocher(frappe: derniere) }
                self.candidats += e.continu ? 0 : 1; self.swings += e.swings
                for h in heures { self.vues[self.changements.last { $0.heure <= h }?.bloc ?? self.bloc, default: 0] += 1 }
            }
        }
    }

    /// Écrit dans sons.wav les morceaux prêts, avec une ligne « son » : rang de la première valeur dans le fichier, nombre de valeurs,
    /// instant de la première (secondes, horloge des capteurs), valeurs par seconde, la plus forte (32 767 : le micro sature), instant du premier choc.
    private func garderLesSons(tout: Bool = false) {
        guard let d = dossier else { return }
        verrou.lock(); let maintenant = dernierInstant; verrou.unlock()
        for m in sons.sortir(maintenant: maintenant, tout: tout) {
            ecriture.async {
                if self.wav == nil { self.wav = FichierWav(d.appendingPathComponent("sons.wav"), cadence: Int(m.cadence)) }
                guard let w = self.wav, w.nombre * 2 < Enregistreur.limiteDuSon, let rang = try? w.ajouter(m.valeurs) else { return }
                self.ecrire("son", "\(rang),\(m.valeurs.count),\(String(format: "%.6f", m.debut)),\(Int(m.cadence)),\(m.plusFort),\(String(format: "%.5f", m.chocs.first ?? 0))")
                DispatchQueue.main.async { self.sonsGardes += 1; self.caler(m); self.rapprocher(son: m) }
            }
        }
    }

    /// Pendant les claquements de mains : le bruit et le choc tombent-ils ensemble ? On le sait sur place, avant la première balle.
    private func caler(_ m: Sons.Morceau) {
        guard seance.bloc(bloc)?.calage == true else { return }
        if let e = m.ecart {
            let ms = Int((e * 1000).rounded())
            calage = .ecart(ms)
            noter("info", "son : ecart \(ms) ms")
            WKInterfaceDevice.current().play(.success)
        } else {
            if case .attend = calage { calage = .rien }
            noter("info", "son : choc sans bruit")
        }
    }

    // MARK: Envoi à l'iPhone

    // Les fichiers restent toujours sur la montre. Un fichier « .recu » posé à côté dit que l'iPhone l'a bien eu.
    private static let fichiers = ["journal.csv", "capteurs.bin", "sons.wav"]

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

    func locationManager(_ manager: CLLocationManager, didUpdateHeading cap: CLHeading) { autres.recevoir(cap: cap) }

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
