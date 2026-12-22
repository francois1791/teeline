import CoreHaptics
import Foundation
do { let p = try VibrationDuTrou().motif(); print("motif : \(p.duration) s, \(try p.exportDictionary().count) clés") } catch { print("motif refusé : \(error)"); exit(1) }
