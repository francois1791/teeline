import CoreHaptics
import UIKit

/// La balle tombe dans le trou : elle touche deux fois le bord, tombe, puis se cale au fond en trois petits coups de plus en plus rapprochés.
final class VibrationDuTrou {
    private var moteur: CHHapticEngine?

    func jouer() {
        guard CHHapticEngine.capabilitiesForHardware().supportsHaptics else { // iPhone 7 et plus anciens
            UINotificationFeedbackGenerator().notificationOccurred(.success)
            return
        }
        do {
            if moteur == nil {
                moteur = try CHHapticEngine()
                moteur?.playsHapticsOnly = true
                moteur?.isAutoShutdownEnabled = true // il s'éteint seul après usage
            }
            try moteur?.start()
            try moteur?.makePlayer(with: motif()).start(atTime: CHHapticTimeImmediate)
        } catch {
            moteur = nil // coupé par iOS (appel, app passée derrière) : le prochain trou en refait un
        }
    }

    private func motif() throws -> CHHapticPattern {
        func coup(_ t: TimeInterval, _ force: Float, _ sec: Float, duree: TimeInterval = 0) -> CHHapticEvent {
            CHHapticEvent(eventType: duree > 0 ? .hapticContinuous : .hapticTransient, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: force),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: sec),
            ], relativeTime: t, duration: duree)
        }
        return try CHHapticPattern(events: [
            coup(0, 0.8, 0.6), coup(0.08, 0.7, 0.65),               // le bord
            coup(0.18, 1, 0.3), coup(0.18, 1, 0.3, duree: 0.2),     // la chute : un grondement à pleine force
            coup(0.45, 1, 0.4), coup(0.45, 0.8, 0.3, duree: 0.06),  // le fond
            coup(0.56, 0.8, 0.45), coup(0.56, 0.6, 0.35, duree: 0.04), coup(0.64, 0.6, 0.5),
        ], parameters: [])
    }
}
