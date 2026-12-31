#!/bin/bash
# essai.sh <modèle> <nom court> <essai>… : un doigt touche l'app dans un simulateur de GitHub ; photos et résultats sortent dans le journal. Aucun secret, aucun compte.
set -u; ICI=$(cd "$(dirname "$0")" && pwd); M=$1; NOM=$2; shift 2; ID=fr.fls.teeline; T=$RUNNER_TEMP
APP="$T/dd/Build/Products/Debug-iphonesimulator/App.app"; S="$T/sorties/$NOM"; mkdir -p "$S"
D=$(xcrun simctl list devices available -j | M="$M" python3 -c '
import json,sys,re,os
d=json.load(sys.stdin)["devices"]
l=[([int(n) for n in re.findall(r"\d+",r.split("iOS-")[1])],x["udid"]) for r,v in d.items() if "iOS-" in r for x in v if x["name"]==os.environ["M"]]
l.sort(); print(l[-1][1]); print(os.environ["M"],l[-1][0],file=sys.stderr)')
xcrun simctl boot "$D"; xcrun simctl bootstatus "$D" -b | tail -1
xcrun simctl status_bar "$D" override --time 9:41 --batteryState charged --batteryLevel 100
for q in "$@"; do
  echo "=== $NOM · $q · $(date +%H:%M:%S)"
  xcrun simctl terminate "$D" $ID 2>/dev/null; xcrun simctl uninstall "$D" $ID 2>/dev/null; xcrun simctl privacy "$D" reset all $ID 2>/dev/null
  xcrun simctl install "$D" "$APP" || { echo "INSTALLATION IMPOSSIBLE"; continue; }
  ( cd "$ICI" && TEST_RUNNER_SORTIE="$S" xcodebuild test-without-building -project Essai.xcodeproj -scheme Essai -destination "id=$D" -derivedDataPath "$T/doigt" -only-testing:"EssaiUI/EssaiUI/$q" 2>&1 | grep -E "^ESSAI|error:|Test Case|\*\* " | cut -c1-1500 )
  C=$(xcrun simctl get_app_container "$D" $ID data); ls -la "$C/tmp"; [ -f "$C/tmp/Tee Line.png" ] && sips -s format jpeg "$C/tmp/Tee Line.png" --out "$S/image-partagee.jpg" >/dev/null && sips -g pixelWidth -g pixelHeight "$C/tmp/Tee Line.png"
  echo "== NATIF · $q"; xcrun simctl spawn "$D" log show --last 20m --predicate 'eventMessage CONTAINS "NATIF"' --style compact 2>/dev/null | grep -o 'NATIF .*' | sort | uniq -c
done
echo "=== photos"
for f in "$S"/*.jpg; do n=$(basename "$f" .jpg); sips -Z 1100 -s formatOptions 55 "$f" >/dev/null 2>&1; base64 -i "$f" | tr -d '\n' | fold -w 4000 | sed "s/^/B64 $NOM-$n /"; echo; done
