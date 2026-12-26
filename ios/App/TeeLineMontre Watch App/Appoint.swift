// Ce que la montre sait d'autre pendant la séance : le cœur, la boussole, l'altitude, la marche. Une ligne dans le journal quand ça change.
// Rien de tout cela ne passe avant les capteurs rapides et le son : absent, refusé ou muet, le reste continue sans lui.
import CoreLocation
import CoreMotion
import Foundation
import HealthKit

final class Appoint: NSObject {
    /// Ce que l'écran montre, tout en bas : de quoi voir que chacun donne quelque chose.
    struct Etat { var coeur = 0, cap = -1.0, montee: Double?, pas = 0 }

    private let noter: (String, String) -> Void
    private let montrer: (Etat) -> Void
    private let altimetre = CMAltimeter(), activite = CMMotionActivityManager(), podometre = CMPedometer()
    private let file: OperationQueue = { let f = OperationQueue(); f.maxConcurrentOperationCount = 1; return f }()
    private var etat = Etat(), montreA = Date.distantPast
    private var dernierCap = Date.distantPast, derniereAltitude = (m: Double.infinity, quand: Date.distantPast), marche = ""

    init(noter: @escaping (String, String) -> Void, montrer: @escaping (Etat) -> Void) {
        self.noter = noter; self.montrer = montrer
    }

    func demarrer() {
        file.addOperation {
            self.derniereAltitude = (.infinity, .distantPast); self.marche = ""; self.montreA = .distantPast
            self.changer { $0 = Etat() }
        }
        if CMAltimeter.isRelativeAltitudeAvailable() {
            altimetre.startRelativeAltitudeUpdates(to: file) { [weak self] d, _ in
                guard let self, let d else { return }
                let m = d.relativeAltitude.doubleValue
                guard abs(m - self.derniereAltitude.m) >= 0.2 || Date().timeIntervalSince(self.derniereAltitude.quand) > 30 else { return }
                self.derniereAltitude = (m, Date())
                self.noter("alt", String(format: "%.2f,%.3f", m, d.pressure.doubleValue))
                self.changer { $0.montee = m }
            }
        }
        if CMMotionActivityManager.isActivityAvailable() {
            activite.startActivityUpdates(to: file) { [weak self] a in
                guard let self, let a else { return }
                let quoi = a.automotive ? "voiture" : a.cycling ? "velo" : a.running ? "course" : a.walking ? "marche" : a.stationary ? "arret" : "inconnu"
                guard quoi != self.marche else { return }
                self.marche = quoi
                self.noter("marche", "\(quoi),\(a.confidence.rawValue)")
            }
        }
        if CMPedometer.isStepCountingAvailable() {
            podometre.startUpdates(from: Date()) { [weak self] d, _ in
                guard let self, let d else { return }
                let pas = d.numberOfSteps.intValue
                self.noter("pas", "\(pas)," + String(format: "%.1f,%.2f", d.distance?.doubleValue ?? 0, d.currentCadence?.doubleValue ?? 0))
                self.file.addOperation { self.changer { $0.pas = pas } }
            }
        }
    }

    func arreter() {
        altimetre.stopRelativeAltitudeUpdates()
        activite.stopActivityUpdates()
        podometre.stopUpdates()
    }

    /// Quatre fois par seconde au plus : le bras qui balance la fait tourner sans arrêt.
    func recevoir(cap c: CLHeading) {
        guard Date().timeIntervalSince(dernierCap) >= 0.25 else { return }
        dernierCap = Date()
        noter("cap", String(format: "%.1f,%.1f,%.1f,%.1f,%.1f,%.1f", c.magneticHeading, c.trueHeading, c.headingAccuracy, c.x, c.y, c.z))
        file.addOperation { self.changer { $0.cap = c.magneticHeading } }
    }

    /// Toutes les deux secondes au plus : l'écran ne se redessine pas pour rien.
    private func changer(_ quoi: (inout Etat) -> Void) {
        quoi(&etat)
        guard Date().timeIntervalSince(montreA) >= 2 else { return }
        montreA = Date()
        let e = etat
        DispatchQueue.main.async { self.montrer(e) }
    }
}

extension Appoint: HKLiveWorkoutBuilderDelegate {
    func workoutBuilder(_ b: HKLiveWorkoutBuilder, didCollectDataOf types: Set<HKSampleType>) {
        let coeur = HKQuantityType(.heartRate)
        guard types.contains(coeur), let s = b.statistics(for: coeur), let q = s.mostRecentQuantity() else { return }
        let battements = Int(q.doubleValue(for: HKUnit.count().unitDivided(by: .minute())).rounded())
        noter("coeur", "\(battements)," + String(format: "%.1f", s.mostRecentQuantityDateInterval().map { Date().timeIntervalSince($0.end) } ?? 0))
        file.addOperation { self.changer { $0.coeur = battements } }
    }

    func workoutBuilderDidCollectEvent(_ b: HKLiveWorkoutBuilder) {}
}
