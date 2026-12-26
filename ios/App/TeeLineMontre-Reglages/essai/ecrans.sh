#!/bin/bash
# Photographie les écrans de l'Enregistreur dans deux simulateurs de montre (41 et 45 mm), avec de faux capteurs et un faux micro
# (Faux.swift), puis y joue deux séances entières. Rien n'est posé sur une vraie montre. Sur un Mac avec Xcode, depuis la racine du dépôt :
#   ios/App/TeeLineMontre-Reglages/essai/ecrans.sh <dossier de sortie>
# Environ 10 minutes. En sortie : ph/ (petite-01…, grande-01…) et seances/ (journal.csv, capteurs.bin, sons.wav). Les deux simulateurs sont effacés à la fin.
set -o pipefail
S="${1:?dossier de sortie}"; mkdir -p "$S"; S="$(cd "$S" && pwd)"
D="ios/App/TeeLineMontre Watch App"; B=fr.fls.teeline.watchkitapp
rm -rf "$S/src" "$S/Enr.app" "$S/ph" "$S/seances"; mkdir -p "$S/src" "$S/Enr.app" "$S/ph" "$S/seances"
cp "$D"/*.swift "$S/src/"

# Dans cette copie seulement : des repères pour photographier aussi le bas des écrans (variable VERS), et un Info.plist complet.
python3 -I - "$S" <<'P' || exit 1
import plistlib, sys
S = sys.argv[1]
p = S + '/src/TeeLineMontreApp.swift'; s = open(p).read()
def apres(repere, ajout, avant=False):
    global s
    assert s.count(repere) == 1, 'repère introuvable : ' + repere
    s = s.replace(repere, ajout + repere if avant else repere + ajout)
apres('            .onChange(of: enr.bloc)', '''            .onAppear { if let v = ProcessInfo.processInfo.environment["VERS"], !v.isEmpty { DispatchQueue.main.asyncAfter(deadline: .now() + 4) { defile.scrollTo(v, anchor: v == "milieu" ? .top : .bottom) } } }
''', avant=True)
apres('ligne("À ENVOYER", "\\(enr.aEnvoyer)")', '.id("bas")')
apres('Button("Arrêter") { confirmer = true }.buttonStyle(Plein(fond: .stop))', '.id("bas")')
apres('        titre("SUR LE PARCOURS")', '.id("milieu")')
open(p, 'w').write(s)
i = plistlib.load(open('ios/App/TeeLineMontre-Reglages/Info.plist', 'rb'))
i.update(CFBundleIdentifier='fr.fls.teeline.watchkitapp', CFBundleExecutable='Enr', CFBundleName='Enregistreur', CFBundleDisplayName='Enregistreur',
         CFBundlePackageType='APPL', CFBundleShortVersionString='1.0', CFBundleVersion='1', CFBundleInfoDictionaryVersion='6.0', CFBundleDevelopmentRegion='fr',
         WKApplication=True, WKWatchOnly=True, MinimumOSVersion='11.0', UIDeviceFamily=[4], CFBundleSupportedPlatforms=['WatchSimulator'], DTPlatformName='watchsimulator')
plistlib.dump(i, open(S + '/Enr.app/Info.plist', 'wb'))
P
xcrun -sdk watchsimulator swiftc -O -parse-as-library -swift-version 5 -target arm64-apple-watchos11.0-simulator "$S/src/"*.swift -o "$S/Enr.app/Enr" 2>&1 | grep error | sort -u | head -40
[ -f "$S/Enr.app/Enr" ] || { echo "NE COMPILE PAS"; exit 1; }
codesign -s - "$S/Enr.app"

R=$(xcrun simctl list runtimes | grep watchOS | grep -oE 'com\.apple\S+' | tail -1); echo "$R"
modele() { xcrun simctl list devicetypes | grep "$1" | grep -oE 'com\.apple[^)]+' | head -1; }
P=$(xcrun simctl create enregistreur-petite "$(modele 'Series 9 (41mm)')" "$R"); G=$(xcrun simctl create enregistreur-grande "$(modele 'Series 9 (45mm)')" "$R")
trap 'xcrun simctl shutdown $P; xcrun simctl shutdown $G; xcrun simctl delete $P $G' EXIT
for m in $P $G; do (xcrun simctl boot $m; xcrun simctl bootstatus $m -b >/dev/null; xcrun simctl install $m "$S/Enr.app"; echo "prêt : $m") & done; wait

lancer() { # montre, ESSAI, VERS, ARRET
  xcrun simctl terminate $1 $B >/dev/null 2>&1
  rm -f "$(xcrun simctl get_app_container $1 $B data)/Documents/en-cours.txt"
  SIMCTL_CHILD_ESSAI="$2" SIMCTL_CHILD_VERS="$3" SIMCTL_CHILD_ARRET="$4" xcrun simctl launch $1 $B >/dev/null
}
photo() { [ -z "$SEULEMENT" ] || [[ " $SEULEMENT " == *" $(cut -d- -f2 <<<"$2") "* ]] || return 0; lancer $1 "$3" "$4"; sleep ${5:-8}; xcrun simctl io $1 screenshot --type=png "$S/ph/$2.png" >/dev/null 2>&1; }
tour() { # montre, prefixe
  photo $1 $2-01-accueil "" "" 10
  photo $1 $2-02-accueil-bas "" bas
  photo $1 $2-03-mains green:1
  photo $1 $2-04-sans-balle green:2
  photo $1 $2-05-putt-1m green:3:4
  photo $1 $2-06-putt-8m green:6:3
  photo $1 $2-07-putt-fini green:3:10 "" 15
  photo $1 $2-08-neuf-trous green:8:3
  photo $1 $2-09-approche approches:3:2
  photo $1 $2-10-contact-expres contact:4:1
  photo $1 $2-11-contact-essai contact:6:5 "" 11
  photo $1 $2-12-face face:2:3
  photo $1 $2-13-etat contact:6:5 bas 14
  photo $1 $2-14-libre libre
  photo $1 $2-15-libre-green libre:1:green
  photo $1 $2-16-fini contact:8
  photo $1 $2-17-practice practice:2
  photo $1 $2-18-serie-club serie:1
  photo $1 $2-19-serie serie:1:12 "" 14
  photo $1 $2-20-serie-bas serie:1:12 bas 14
  photo $1 $2-21-serie-finie serie:1:30 "" 36
  photo $1 $2-22-balles-club balles:1
  photo $1 $2-23-balles balles:1:1 "" 30
}
# SEULEMENT="18 19 20 21" : ces écrans-là, sur la petite montre, sans les deux séances (2 minutes).
if [ -n "$SEULEMENT" ]; then tour $P petite; exit; fi
tour $P petite; tour $G grande   # l'une après l'autre : ensemble, elles se ralentissent

echo "== deux séances entières, de faux coups"
lancer $P serie:1:8 "" 45 & lancer $G green:3:8 "" 45 & wait; sleep 62
for m in $P $G; do
  c="$(xcrun simctl get_app_container $m $B data)/Documents"; s=$(ls -d "$c"/seance-* | tail -1); cp -R "$s" "$S/seances/"
  ls -l "$s"; grep -vE ",(cand|suite)," "$s/journal.csv" | head -60
done
