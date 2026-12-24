#!/bin/bash
# PROVISOIRE : l'Enregistreur dans deux simulateurs de montre, avec de faux capteurs et un faux micro (Faux.swift). Photos et fichiers sortent dans le journal, en base 64.
set -o pipefail
T="$RUNNER_TEMP"; D="ios/App/TeeLineMontre Watch App"; B=fr.fls.teeline.watchkitapp
echo "== le code de la vraie montre"
xcrun -sdk watchos swiftc -typecheck -parse-as-library -swift-version 5 -target arm64_32-apple-watchos11.0 "$D"/*.swift 2>&1 | grep -E "error|warning" | sort -u | head -40
xcrun -sdk watchos swiftc -typecheck -parse-as-library -swift-version 5 -target arm64_32-apple-watchos11.0 "$D"/*.swift >/dev/null 2>&1 && echo "MONTRE : compile" || echo "MONTRE : NE COMPILE PAS"

echo "== le simulateur"
mkdir -p "$T/src" "$T/Enr.app" "$T/ph"; cp "$D"/*.swift "$T/src/"
python3 -I - "$T" <<'P'
import plistlib,sys
T=sys.argv[1]
p=T+'/src/TeeLineMontreApp.swift'; s=open(p).read()
a='            .onChange(of: enr.bloc)'
assert s.count(a)==1
s=s.replace(a,'''            .onAppear { if let v = ProcessInfo.processInfo.environment["VERS"], !v.isEmpty { DispatchQueue.main.asyncAfter(deadline: .now() + 4) { defile.scrollTo(v, anchor: v == "milieu" ? .top : .bottom) } } }
'''+a)
a='ligne("À ENVOYER", "\\(enr.aEnvoyer)")'; assert s.count(a)==1; s=s.replace(a,a+'.id("bas")')
a='        titre("AU GOLF, SANS LE SON")'; assert s.count(a)==1; s=s.replace(a,a+'.id("milieu")')
a='Button("Arrêter") { confirmer = true }.tint(.red)'; assert s.count(a)==1; s=s.replace(a,a+'.id("bas")')
a='ligne("CAPTEURS", enr.capteurs)'; assert s.count(a)==1; s=s.replace(a,a+'.id("etat")')
open(p,'w').write(s)
i=plistlib.load(open('ios/App/TeeLineMontre-Reglages/Info.plist','rb'))
i.update(CFBundleIdentifier='fr.fls.teeline.watchkitapp',CFBundleExecutable='Enr',CFBundleName='Enregistreur',CFBundleDisplayName='Enregistreur',CFBundlePackageType='APPL',
 CFBundleShortVersionString='1.0',CFBundleVersion='1',CFBundleInfoDictionaryVersion='6.0',CFBundleDevelopmentRegion='fr',WKApplication=True,WKWatchOnly=True,MinimumOSVersion='11.0',UIDeviceFamily=[4],
 CFBundleSupportedPlatforms=['WatchSimulator'],DTPlatformName='watchsimulator')
plistlib.dump(i,open(T+'/Enr.app/Info.plist','wb'))
P
xcrun -sdk watchsimulator swiftc -O -parse-as-library -swift-version 5 -target arm64-apple-watchos11.0-simulator "$T/src/"*.swift -o "$T/Enr.app/Enr" 2>&1 | grep -E "error" | sort -u | head -40
[ -f "$T/Enr.app/Enr" ] || { echo "SIMULATEUR : NE COMPILE PAS"; exit 1; }
codesign -s - "$T/Enr.app"

R=$(xcrun simctl list runtimes | grep watchOS | grep -oE 'com\.apple\S+' | tail -1); echo "$R"
type() { xcrun simctl list devicetypes | grep "$1" | grep -oE 'com\.apple[^)]+' | head -1; }
P=$(xcrun simctl create petite "$(type 'Series 9 (41mm)')" "$R"); G=$(xcrun simctl create grande "$(type 'Series 9 (45mm)')" "$R"); echo "$P $G"
for m in $P $G; do (xcrun simctl boot $m; xcrun simctl bootstatus $m -b >/dev/null; xcrun simctl install $m "$T/Enr.app"; echo "pret $m") & done; wait

lancer() { # montre, ESSAI, VERS, ARRET
  xcrun simctl terminate $1 $B >/dev/null 2>&1
  rm -f "$(xcrun simctl get_app_container $1 $B data)/Documents/en-cours.txt"
  SIMCTL_CHILD_ESSAI="$2" SIMCTL_CHILD_VERS="$3" SIMCTL_CHILD_ARRET="$4" xcrun simctl launch $1 $B >/dev/null
}
photo() { lancer $1 "$3" "$4"; sleep ${5:-8}; xcrun simctl io $1 screenshot --type=png "$T/ph/$2.png" >/dev/null 2>&1; }
tour() { # montre, prefixe
  photo $1 $2-01-accueil "" "" 10
  photo $1 $2-02-accueil-bas "" bas
  photo $1 $2-03-mains green:1
  photo $1 $2-04-sans-balle green:2
  photo $1 $2-05-putt-1m green:3:4
  photo $1 $2-06-putt-8m green:6:3
  photo $1 $2-07-putt-fini green:3:10 "" 13
  photo $1 $2-08-neuf-trous green:8:3
  photo $1 $2-09-approche approches:3:2
  photo $1 $2-10-contact-expres contact:4:1
  photo $1 $2-11-contact-essai contact:6:5 "" 10
  photo $1 $2-12-face face:2:3
  photo $1 $2-13-etat contact:6:5 bas 14
  photo $1 $2-14-libre libre
  photo $1 $2-15-libre-green libre:1:green
  photo $1 $2-16-fini contact:8
  photo $1 $2-17-practice practice:2
}
tour $P petite & tour $G grande & wait
for f in "$T/ph/"*.png; do n=$(basename $f .png); base64 -i $f | tr -d '\n' | fold -w 4000 | sed "s/^/B64 $n.png /"; echo; done

echo "== une seance entiere, de faux coups"
lancer $P contact:6:5 "" 45 & lancer $G green:3:8 "" 45 & wait; sleep 62
for m in $P $G; do
  c="$(xcrun simctl get_app_container $m $B data)/Documents"; s=$(ls -d "$c"/seance-* | tail -1); ls -l "$s"; grep -vE ",(cand|suite)," "$s/journal.csv" | head -60
  tar czf "$T/s.tgz" -C "$c" "$(basename "$s")"; base64 -i "$T/s.tgz" | tr -d '\n' | fold -w 4000 | sed "s/^/B64 $(basename "$s").tgz /"; echo
done
