// Les séances préparées : la montre dit quoi faire à chaque bloc.
// Le même texte, pour l'iPhone : fiche-practice-2.md. Changer l'un, c'est changer l'autre : l'analyse se sert du numéro du bloc.
import Foundation

struct Bloc {
    let club: String, quoi: String, combien: String
    var toutGarder = false    // gestes trop doux pour dépasser 3 g : on enregistre sans attendre un choc
}

enum Seance: String {
    case practice, putt, libre

    var fiche: [Bloc] {
        switch self {
        case .practice: return [
            Bloc(club: "Fer 7", quoi: "SANS balle, swing normal", combien: "5 fois"),
            Bloc(club: "Wedge", quoi: "Petite approche, 10 m", combien: "5 balles", toutGarder: true),
            Bloc(club: "Wedge", quoi: "Approche, 30 m", combien: "5 balles", toutGarder: true),
            Bloc(club: "Wedge", quoi: "Swing normal", combien: "5 balles"),
            Bloc(club: "Fer 9", quoi: "Swing normal", combien: "5 balles"),
            Bloc(club: "Fer 7", quoi: "À moitié de ta force", combien: "5 balles"),
            Bloc(club: "Fer 7", quoi: "Swing normal", combien: "5 balles"),
            Bloc(club: "Fer 7", quoi: "À fond", combien: "5 balles"),
            Bloc(club: "Fer 7", quoi: "Un essai SANS balle, puis la balle", combien: "5 fois"),
            Bloc(club: "Pas de swing", quoi: "Marche, ramasse, bois, tape 3 fois dans tes mains", combien: "1 minute"),
            Bloc(club: "Hybride", quoi: "À moitié de ta force", combien: "5 balles"),
            Bloc(club: "Hybride", quoi: "Swing normal", combien: "5 balles"),
            Bloc(club: "Driver", quoi: "À moitié de ta force", combien: "5 balles"),
            Bloc(club: "Driver", quoi: "Swing normal", combien: "5 balles"),
            Bloc(club: "Driver", quoi: "À fond", combien: "5 balles"),
            Bloc(club: "Driver", quoi: "SANS balle, swing normal", combien: "5 fois")
        ]
        case .putt: return [
            Bloc(club: "Putter", quoi: "SANS balle, putt de 2 m", combien: "10 fois"),
            Bloc(club: "Putter", quoi: "Putt de 1 m", combien: "10 balles"),
            Bloc(club: "Putter", quoi: "Putt de 2 m", combien: "10 balles"),
            Bloc(club: "Putter", quoi: "Le plus long possible chez toi", combien: "10 balles"),
            Bloc(club: "Pas de putt", quoi: "Marche, ramasse les balles", combien: "1 minute")
        ]
        case .libre: return []
        }
    }

    /// Le bloc en cours, ou rien : pas de fiche, ou fiche finie.
    func bloc(_ numero: Int) -> Bloc? { numero >= 1 && numero <= fiche.count ? fiche[numero - 1] : nil }

    /// Faut-il tout enregistrer, sans attendre un choc de plus de 3 g ?
    func toutGarder(_ numero: Int) -> Bool { self == .putt || bloc(numero)?.toutGarder == true }
}
