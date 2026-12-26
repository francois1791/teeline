// Le micro de la montre, pour entendre la frappe : la balle d'abord, ou le sol d'abord. Et son haut-parleur, pour réécouter le dernier coup.
// Il ne sert qu'aux capteurs : refusé, absent, coupé par un appel ou en panne, l'enregistrement des coups continue sans lui.
// watchOS ne laisse démarrer le micro que si l'app est à l'écran ; ensuite il continue, écran éteint (mode d'arrière-plan « audio », Info.plist).
import AVFoundation
import Foundation

final class Micro {
    enum Panne: LocalizedError {
        case absent
        var errorDescription: String? { "aucun micro" }
    }

    private let sons: Sons
    private let noter: (String) -> Void
    private let file = DispatchQueue(label: "fr.fls.teeline.s2.micro")
    private var moteur: AVAudioEngine?
    private var observateurs: [NSObjectProtocol] = []
    private var voulu = false

    // Lus et écrits sur le fil du micro et sur le fil principal.
    private let verrou = NSLock()
    private var recu = Date.distantPast, instant = 0.0

    init(sons: Sons, noter: @escaping (String) -> Void) {
        self.sons = sons; self.noter = noter
    }

    static func demander(_ suite: @escaping (Bool) -> Void) {
        AVAudioApplication.requestRecordPermission { suite($0) }
    }
    static var autorise: Bool { AVAudioApplication.shared.recordPermission == .granted }

    /// Depuis combien de secondes le micro n'a rien donné, et l'instant de sa dernière valeur.
    var silence: TimeInterval { verrou.lock(); defer { verrou.unlock() }; return Date().timeIntervalSince(recu) }
    var dernierInstant: Double { verrou.lock(); defer { verrou.unlock() }; return instant }

    // MARK: Un démarrage qui fait tomber l'app ne doit arriver qu'une fois

    private static let temoin = "micro-en-train-de-demarrer"
    /// Vrai si l'app s'est arrêtée net pendant le dernier démarrage du micro : on enregistre alors sans lui, sauf si francois le redemande.
    static var aFaitTomberLApp: Bool { UserDefaults.standard.bool(forKey: temoin) }
    static func oublierLaChute() { UserDefaults.standard.removeObject(forKey: temoin) }

    // MARK: Démarrer, arrêter

    func demarrer() {
        file.async { self.voulu = true; self.ouvrir() }
    }

    func arreter() {
        file.async {
            self.voulu = false
            self.fermer()
            self.observateurs.forEach { NotificationCenter.default.removeObserver($0) }
            self.observateurs = []
            try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        }
    }

    private func ouvrir() {
        fermer()
        UserDefaults.standard.set(true, forKey: Micro.temoin)
        UserDefaults.standard.synchronize()     // écrit tout de suite : si l'app tombe à la ligne suivante, on le saura
        defer { Micro.oublierLaChute() }
        do {
            let session = AVAudioSession.sharedInstance()
            // « measurement » : le son brut, sans ce que le système corrige d'habitude pour la voix.
            do { try session.setCategory(.playAndRecord, mode: .measurement, options: [.mixWithOthers]) }
            catch { try session.setCategory(.record, mode: .measurement) }
            try? session.setAllowHapticsAndSystemSoundsDuringRecording(true)
            try session.setActive(true)
            surveiller()

            let m = AVAudioEngine(), entree = m.inputNode, format = entree.outputFormat(forBus: 0)
            guard format.sampleRate > 0, format.channelCount > 0 else { throw Panne.absent }
            entree.installTap(onBus: 0, bufferSize: 4096, format: format) { [weak self] tampon, quand in self?.recevoir(tampon, quand) }
            m.prepare()
            try m.start()
            moteur = m
            verrou.lock(); recu = Date(); verrou.unlock()
            noter("son : ecoute ; \(Int(format.sampleRate)) valeurs par seconde ; \(format.channelCount) voie(s) ; \(session.currentRoute.inputs.first?.portType.rawValue ?? "?") ; retard annonce \(session.inputLatency) s")
        } catch {
            fermer()
            noter("son : \(error.localizedDescription) (\((error as NSError).code))")
        }
    }

    private func fermer() {
        guard let m = moteur else { return }
        m.inputNode.removeTap(onBus: 0)
        m.stop()
        moteur = nil
    }

    /// Un appel, Siri, des écouteurs : le système coupe le micro. On le rouvre dès que c'est permis.
    private func surveiller() {
        guard observateurs.isEmpty else { return }
        let centre = NotificationCenter.default
        observateurs.append(centre.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: nil) { [weak self] n in
            let brut = n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
            let fini = brut.flatMap(AVAudioSession.InterruptionType.init) == .ended
            self?.noter("son : coupure \(fini ? "finie" : "du systeme")")
            if fini { self?.rouvrir() }
        })
        for nom in [Notification.Name.AVAudioEngineConfigurationChange, AVAudioSession.mediaServicesWereResetNotification] {
            observateurs.append(centre.addObserver(forName: nom, object: nil, queue: nil) { [weak self] _ in
                self?.noter("son : reglage change")
                self?.rouvrir()
            })
        }
    }

    private func rouvrir() {
        // Un moteur qui tourne encore n'a pas besoin d'être rouvert : le rouvrir relancerait le même avertissement, sans fin.
        file.asyncAfter(deadline: .now() + 0.5) { if self.voulu, self.moteur?.isRunning != true { self.ouvrir() } }
    }

    // MARK: Réécouter

    private var lecteur: AVAudioPlayer?

    /// Joue un coup dans le haut-parleur de la montre. Le micro continue d'écouter : sa séance audio permet les deux.
    func rejouer(_ m: Sons.Morceau) {
        file.async {
            do {
                self.lecteur = try AVAudioPlayer(data: FichierWav.aJouer(m))
                guard self.lecteur?.play() == true else { return self.noter("son : reecoute refusee") }
            } catch { self.noter("son : reecoute impossible, \(error.localizedDescription)") }
        }
    }

    // MARK: Recevoir

    private func recevoir(_ tampon: AVAudioPCMBuffer, _ quand: AVAudioTime) {
        let n = Int(tampon.frameLength), pas = tampon.stride
        guard n > 0, quand.isHostTimeValid else { return }
        var valeurs = [Int16](repeating: 0, count: n), vivant = false   // que des zéros : le micro est ouvert, mais il ne donne rien
        if let voies = tampon.floatChannelData {
            for i in 0..<n {
                let v = voies[0][i * pas]
                if v != 0 { vivant = true }
                valeurs[i] = Int16(max(-1, min(1, v)) * 32_767)
            }
        } else if let voies = tampon.int16ChannelData {
            for i in 0..<n { valeurs[i] = voies[0][i * pas] }
            vivant = valeurs.contains { $0 != 0 }
        } else { return }
        // Même horloge que les capteurs de mouvement : les secondes depuis l'allumage de la montre.
        let m = Sons.Morceau(debut: AVAudioTime.seconds(forHostTime: quand.hostTime), cadence: tampon.format.sampleRate, valeurs: valeurs)
        sons.ajouter(m)
        verrou.lock(); if vivant { recu = Date() }; instant = m.fin; verrou.unlock()
    }
}
