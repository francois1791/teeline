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
            coup(0, 0.5, 0.7), coup(0.07, 0.35, 0.8),               // le bord
            coup(0.16, 1, 0.2), coup(0.16, 0.45, 0.1, duree: 0.08), // la chute
            coup(0.27, 0.55, 0.4), coup(0.345, 0.35, 0.45), coup(0.395, 0.2, 0.5),
        ], parameters: [])
    }
}
