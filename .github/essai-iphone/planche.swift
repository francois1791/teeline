// Provisoire : une planche des images d'un film du simulateur, à partir du moment où l'app apparaît. swiftc planche.swift -o planche ; ./planche film.mp4 planche.jpg [pas] [nombre] [colonnes]
import AppKit
import AVFoundation

let a = CommandLine.arguments, pas = a.count > 3 ? Double(a[3])! : 0.1, n = a.count > 4 ? Int(a[4])! : 24, col = a.count > 5 ? Int(a[5])! : 12
let film = AVURLAsset(url: URL(fileURLWithPath: a[1])), g = AVAssetImageGenerator(asset: film)
g.requestedTimeToleranceBefore = .zero
g.requestedTimeToleranceAfter = .zero
let duree = CMTimeGetSeconds(film.duration)
func image(_ t: Double) -> CGImage? { try? g.copyCGImage(at: CMTime(seconds: t, preferredTimescale: 600), actualTime: nil) }
func papier(_ i: CGImage) -> Bool {
    guard let c = NSBitmapImageRep(cgImage: i).colorAt(x: i.width * 7 / 10, y: i.height * 9 / 10)?.usingColorSpace(.sRGB) else { return false }
    return abs(c.redComponent - 0.925) < 0.03 && abs(c.greenComponent - 0.894) < 0.03 && abs(c.blueComponent - 0.824) < 0.04
}
var t0 = 0.0
while t0 < duree, !(image(t0).map(papier) ?? false) { t0 += 0.05 }
print("\(a[1]) : \(String(format: "%.2f", duree)) s, l'app apparaît à \(String(format: "%.2f", t0)) s")
guard let un = image(min(t0, duree - 0.05)) else { exit(1) }
let L = 150, H = L * un.height / un.width, lignes = (n + col - 1) / col
let ctx = CGContext(data: nil, width: col * (L + 6), height: lignes * (H + 22), bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
ctx.setFillColor(.white)
ctx.fill(CGRect(x: 0, y: 0, width: ctx.width, height: ctx.height))
ctx.interpolationQuality = .high
NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: false)
for k in 0..<n {
    let t = t0 + Double(k) * pas
    guard t < duree, let i = image(t) else { break }
    let x = (k % col) * (L + 6), y = ctx.height - (k / col + 1) * (H + 22)
    ctx.draw(i, in: CGRect(x: x, y: y, width: L, height: H))
    ("+" + String(format: "%.2f", t - t0) as NSString).draw(at: NSPoint(x: x + 4, y: y + H + 4), withAttributes: [.font: NSFont.systemFont(ofSize: 12), .foregroundColor: NSColor.black])
}
let rep = NSBitmapImageRep(cgImage: ctx.makeImage()!)
try! rep.representation(using: .jpeg, properties: [.compressionFactor: 0.6])!.write(to: URL(fileURLWithPath: a[2]))
