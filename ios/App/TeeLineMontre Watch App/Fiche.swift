// Les séances préparées : la montre dit quoi faire à chaque bloc, et après chaque balle on lui dit en un toucher ce qui s'est passé.
// Le même texte, pour l'iPhone : fiche-practice-2.md (practice, putt) et fiche-tests-3.md (green, approches, contact, face).
// Changer l'un, c'est changer l'autre : l'analyse se sert du numéro du bloc et du rang de la réponse.
// « 30 balles » n'a pas de fiche : un club au choix, 30 balles, et le même retour après chacune.
import Foundation

struct Bloc {
    let club: String, quoi: String, combien: String   // avec des réponses à toucher, « quoi » tient en 45 lettres : deux lignes sur la petite montre
    var toutGarder = false            // gestes trop doux pour dépasser 3 g : on enregistre sans attendre un choc
    var question = ""                 // ce qu'on demande après chaque balle…
    var reponses: [String] = []       // …et les réponses, une par bouton : trois au plus sur une ligne, quatre dans « 30 balles »
    var but = 0                       // combien de réponses attendues : c'est le nombre de balles
    var essaiUneSurDeux = false       // une balle sur deux est jouée après un swing d'essai
    var calage = false                // des claquements de mains : la montre vérifie que le son et les capteurs sont à la même heure

    /// Ce qu'il faut faire pour la prochaine balle, quand ce n'est pas la même chose à chaque fois.
    func prochaine(_ faites: Int) -> String? {
        guard essaiUneSurDeux, faites < but else { return nil }
        return "Balle \(faites + 1) : \(faites % 2 == 0 ? "sans essai" : "un essai avant")"
    }

    /// « 30 balles » : les clubs proposés, et la série jouée avec l'un d'eux.
    static let clubs = ["Wedge", "Fer 9", "Fer 7", "Hybride", "Driver", "Autre"]
    static func compte(_ club: String) -> Bloc { Bloc(club: club, quoi: "", combien: "") }
    static func serie(_ club: String) -> Bloc {
        Bloc(club: club, quoi: "", combien: "30 balles", question: "Comment tu l'as touchée ?", reponses: ["Bonne", "Moyenne", "Grattée", "Topée"], but: 30)
    }
}

enum Seance: String, CaseIterable {
    case balles, test                         // compter les balles ; « test » garde aussi le son, pour vérifier après
    case serie                                // un seul club, une réponse par balle
    case green, approches, contact, face      // les tests au golf
    case practice, putt, libre                // les trois d'avant

    /// Le joueur choisit un club, puis en change quand il veut : une série par club.
    var auClub: Bool { self == .serie || compteur }
    /// On compte les balles, rien d'autre à l'écran.
    var compteur: Bool { self == .balles || self == .test }

    static let auGolf: [Seance] = [.balles, .test, .serie, .approches, .contact, .face, .green, .practice]

    var titre: String {
        switch self {
        case .balles: return "Mes balles"
        case .test: return "Mes balles, test"
        case .serie: return "30 balles"
        case .green: return "Putt au golf"
        case .approches: return "Approches"
        case .contact: return "Balle ou tapis"
        case .face: return "Centre de la face"
        case .practice: return "Practice complet"
        case .putt: return "Putt à la maison"
        case .libre: return "Sans fiche"
        }
    }

    /// À peu près, en minutes.
    var minutes: Int {
        switch self {
        case .green, .practice: return 35
        case .serie: return 30
        case .approches, .contact: return 20
        case .face: return 15
        case .putt: return 10
        case .libre, .balles, .test: return 0
        }
    }

    /// La position ne sert ni au putt ni sur un tapis.
    var gps: Bool { self == .practice || self == .libre }

    var fiche: [Bloc] {
        // Un claquement de mains fait un choc et un bruit au même instant. La consigne dit déjà combien : l'écran montre à la place si le son est calé.
        let mains = Bloc(club: "Tes mains", quoi: "Tape 3 fois dans tes mains, lentement", combien: "3 fois", calage: true)
        switch self {
        case .green:
            let direction = ("Elle passe où ?", ["Dedans", "Gauche", "Droite"])
            let longueur = ("Elle s'arrête où ?", ["Court", "Bon", "Long"])
            func putt(_ club: String, _ quoi: String, _ n: Int, _ q: (String, [String])) -> Bloc {
                Bloc(club: club, quoi: quoi, combien: "\(n) balles", toutGarder: true, question: q.0, reponses: q.1, but: n)
            }
            return [
                mains,
                Bloc(club: "Putter", quoi: "SANS balle, comme un putt de 2 m", combien: "5 fois", toutGarder: true),
                putt("Putt de 1 m", "À un grand pas du trou, sur du plat", 10, direction),
                putt("Putt de 2 m", "À 2 grands pas, sur du plat", 10, direction),
                putt("Putt de 4 m", "À 4 grands pas. Bon : à moins d'un putter", 10, longueur),
                putt("Putt de 8 m", "À 8 grands pas. Bon : à moins d'un putter", 10, longueur),
                putt("Putt de 4 m", "Un essai SANS balle, puis le putt", 5, longueur),
                Bloc(club: "9 trous", quoi: "De 3 à 10 m, finis le trou comme en partie", combien: "9 trous", toutGarder: true,
                     question: "Combien de putts ?", reponses: ["1", "2", "3+"], but: 9)
            ]
        case .approches:
            func cible(_ m: Int) -> Bloc {
                Bloc(club: "Wedge, \(m) m", quoi: "À \(m) grands pas. Bonne : à moins de 3 pas", combien: "8 balles", toutGarder: true,
                     question: "Elle s'arrête où ?", reponses: ["Courte", "Bonne", "Longue"], but: 8)
            }
            return [
                mains,
                Bloc(club: "Wedge", quoi: "SANS balle, brosse l'herbe", combien: "5 fois", toutGarder: true),
                cible(10), cible(20), cible(30),
                Bloc(club: "Wedge, 20 m", quoi: "Cette fois, seul le contact compte", combien: "10 balles", toutGarder: true,
                     question: "Le contact ?", reponses: ["Gratte", "Nette", "Top"], but: 10)
            ]
        case .contact: return [
            mains,
            Bloc(club: "Fer 7", quoi: "SANS balle, brosse le tapis sans forcer", combien: "6 fois"),
            Bloc(club: "Fer 7 sur tee", quoi: "Sans toucher le tapis", combien: "8 balles",
                 question: "Elle part où ?", reponses: ["Gauche", "Droit", "Droite"], but: 8),
            Bloc(club: "Fer 7", quoi: "Touche le tapis AVANT la balle, sans forcer", combien: "6 balles",
                 question: "Le tapis d'abord ?", reponses: ["Oui", "Non", "?"], but: 6),
            Bloc(club: "Fer 7", quoi: "Balle vers ton pied droit, touche-la d'abord", combien: "8 balles",
                 question: "Touché en premier ?", reponses: ["Balle", "Tapis", "?"], but: 8),
            Bloc(club: "Fer 7", quoi: "Swing normal", combien: "12 balles",
                 question: "Touché en premier ?", reponses: ["Balle", "Tapis", "?"], but: 12, essaiUneSurDeux: true),
            mains
        ]
        case .face: return [
            mains,
            Bloc(club: "Fer 7", quoi: "Colorie la face, tape, regarde la marque", combien: "15 balles",
                 question: "Où est la marque ?", reponses: ["Pointe", "Centre", "Talon"], but: 15),
            Bloc(club: "Driver", quoi: "Swing normal", combien: "10 balles",
                 question: "Elle part où ?", reponses: ["Gauche", "Droit", "Droite"], but: 10)
        ]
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
        case .putt:
            func maison(_ quoi: String) -> Bloc {
                Bloc(club: "Putter", quoi: quoi, combien: "10 balles", question: "Elle s'arrête où ?", reponses: ["Court", "Bon", "Long"], but: 10)
            }
            return [
                Bloc(club: "Putter", quoi: "SANS balle, putt de 2 m", combien: "10 fois"),
                maison("Putt de 1 m"), maison("Putt de 2 m"), maison("Le plus long possible chez toi"),
                Bloc(club: "Pas de putt", quoi: "Marche, ramasse les balles, tape 3 fois dans tes mains", combien: "1 minute")
            ]
        case .serie, .libre, .balles, .test: return []
        }
    }

    /// Le bloc en cours, ou rien : pas de fiche, ou fiche finie.
    func bloc(_ numero: Int) -> Bloc? { numero >= 1 && numero <= fiche.count ? fiche[numero - 1] : nil }

    /// Faut-il tout enregistrer, sans attendre un choc de plus de 3 g ?
    func toutGarder(_ numero: Int) -> Bool { self == .putt || bloc(numero)?.toutGarder == true }
}
