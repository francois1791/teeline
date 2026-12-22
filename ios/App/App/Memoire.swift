import Foundation
import Security

/// La copie, dans le téléphone, de la mémoire de la page : partie en cours, favoris, sac, réglages, connexion.
/// iOS peut effacer la mémoire d'une page web quand la place manque ; telephone.js remet alors celle-ci à sa place, à l'ouverture.
/// Les valeurs vont dans un fichier de l'app. La connexion, elle, va dans le trousseau d'iOS.
final class Memoire {
    private struct Copie: Codable {
        var n = 0
        var v: [String: String] = [:]
    }

    private var copie = Copie()
    private let fichier: URL
    private let ecriture = DispatchQueue(label: "fr.fls.teeline.memoire")

    init() {
        let dossier = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        fichier = dossier.appendingPathComponent("memoire.json")
        guard FileManager.default.fileExists(atPath: fichier.path) else {
            // Premier lancement. Le trousseau survit à la suppression de l'app : réinstallée, elle ne doit pas s'ouvrir sur l'ancien compte.
            try? FileManager.default.createDirectory(at: dossier, withIntermediateDirectories: true)
            Trousseau.garder([:])
            return
        }
        guard let d = try? Data(contentsOf: fichier), let c = try? JSONDecoder().decode(Copie.self, from: d) else { return }
        copie = c
        copie.v.merge(Trousseau.lire()) { $1 }
    }

    /// La copie, à écrire telle quelle dans un script.
    var json: String? {
        (try? JSONEncoder().encode(copie)).map { String(decoding: $0, as: UTF8.self) }
    }

    /// Reçoit la mémoire entière (`tout`) ou un seul changement (`k`, et `v` sauf si la valeur est effacée).
    /// Faux si la copie en sait plus que la page : c'est à elle de rendre ce qu'elle a.
    func recevoir(_ m: [String: Any]) -> Bool {
        guard let n = m["n"] as? Int, n > copie.n else { return false }
        let avant = connexion
        copie.n = n
        if let tout = m["tout"] as? [String: String] {
            copie.v = tout
        } else if let k = m["k"] as? String {
            copie.v[k] = m["v"] as? String
        }
        let apres = connexion
        let reste = Copie(n: n, v: copie.v.filter { apres[$0.key] == nil })
        ecriture.async { [fichier] in
            if apres != avant { Trousseau.garder(apres) }
            try? JSONEncoder().encode(reste).write(to: fichier, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
        }
        return true
    }

    private var connexion: [String: String] { copie.v.filter { $0.key.hasPrefix("sb-") } }
}

/// La connexion de Supabase dans le trousseau : chiffrée, lisible après le premier déverrouillage, jamais copiée sur un autre appareil.
private enum Trousseau {
    private static let fiche: [CFString: Any] = [
        kSecClass: kSecClassGenericPassword,
        kSecAttrService: "fr.fls.teeline.connexion",
        kSecAttrAccount: "supabase",
    ]

    static func lire() -> [String: String] {
        var r: CFTypeRef?
        guard SecItemCopyMatching(fiche.merging([kSecReturnData: true]) { $1 } as CFDictionary, &r) == errSecSuccess, let d = r as? Data else { return [:] }
        return (try? JSONDecoder().decode([String: String].self, from: d)) ?? [:]
    }

    static func garder(_ v: [String: String]) {
        guard !v.isEmpty, let d = try? JSONEncoder().encode(v) else {
            SecItemDelete(fiche as CFDictionary)
            return
        }
        let valeur: [CFString: Any] = [kSecValueData: d, kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly]
        if SecItemUpdate(fiche as CFDictionary, valeur as CFDictionary) == errSecItemNotFound {
            SecItemAdd(fiche.merging(valeur) { $1 } as CFDictionary, nil)
        }
    }
}
