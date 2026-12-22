import CoreHaptics
import Foundation
do {
    let p = try VibrationDuTrou().motif()
    let d = try p.exportDictionary()
    print("motif accepté : \(p.duration) s, \(d.count) clés")
} catch {
    print("motif refusé : \(error)")
    exit(1)
}
