#!/bin/bash
# Essai provisoire dans le simulateur de GitHub. Aucun secret, un joueur inventé.
set -u
ICI=$(cd "$(dirname "$0")" && pwd); APP=$1; QUOI=$2; ID=fr.fls.teeline; T=${RUNNER_TEMP:-/tmp}; mkdir -p "$T/ph"
D=$(xcrun simctl list devices available -j | python3 -c '
import json,sys,re
d=json.load(sys.stdin)["devices"]
l=[([int(n) for n in re.findall(r"\d+",r.split("iOS-")[1])],x["name"],x["udid"]) for r,v in d.items() if "iOS-" in r for x in v if re.fullmatch(r"iPhone \d+ Pro",x["name"])]
l.sort(); print(l[-1][2]); print(l[-1][:2],file=sys.stderr)')
xcrun simctl boot "$D"; xcrun simctl bootstatus "$D" -b | tail -1
xcrun simctl spawn "$D" defaults write -g AppleLanguages -array fr-FR; xcrun simctl spawn "$D" defaults write -g AppleLocale fr_FR
xcrun simctl shutdown "$D"; xcrun simctl boot "$D"; xcrun simctl bootstatus "$D" -b | tail -1
xcrun simctl status_bar "$D" override --time 9:41 --batteryState charged --batteryLevel 100
echo "127.0.0.1 pprrexxjizskuwvkaoar.supabase.co" | sudo tee -a /etc/hosts >/dev/null   # le vrai serveur n'est pas dérangé
xcrun simctl install "$D" "$APP"; xcrun simctl privacy "$D" grant location $ID; xcrun simctl location "$D" set 43.49215,-1.5441
xcrun simctl launch "$D" $ID >/dev/null; sleep 25; xcrun simctl terminate "$D" $ID; sleep 2
F="$(xcrun simctl get_app_container "$D" $ID data)/Library/Application Support/memoire.json"; python3 -c '
import json,sys
d=json.load(open(sys.argv[1]))
if sys.argv[2]=="test2Stats": d["v"]={k:v for k,v in d["v"].items() if not k.startswith(("sb-","tee.membre","tee.profil"))}  # sans compte : « Voir un exemple »
json.dump(d,open(sys.argv[3],"w"))' "$ICI/copie.json" "$QUOI" "$T/copie.json"; python3 "$ICI/memoire.py" "$F" "$T/copie.json"
xcrun simctl io "$D" recordVideo --codec=h264 --force "$T/film.mp4" > "$T/rec.txt" 2>&1 & R=$!
for i in $(seq 100); do grep -q "Recording started" "$T/rec.txt" && break; sleep .1; done; T0=$(python3 -c 'import time;print(int(time.time()*1000))')
cd "$T/essai" && xcodebuild test-without-building -project Essai.xcodeproj -scheme Essai -destination "id=$D" -derivedDataPath "$T/ddui" -only-testing:"EssaiUI/EssaiUI/$QUOI" 2>&1 | grep -E "^ESSAI|error:|Test Case|\*\* " | cut -c1-900 | tee "$T/journal.txt"
kill -INT $R; wait $R 2>/dev/null; sleep 1; xcrun simctl terminate "$D" $ID; sleep 2
echo "== ce que le guetteur a vu"; python3 - "$F" <<'P'
import json,sys
v=json.load(open(sys.argv[1]))['v']
for k in sorted(v):
    if k.startswith('tee.guet'):
        for s in json.loads(v[k]): print('GUET',s.get('g'),'après',s.get('apres'),'+%s ms'%s.get('ms'),s.get('nb',''),s.get('trou',''),' | '.join(s['mots']),'[',s.get('e'),']')
P
pip3 install -q --break-system-packages pillow imageio-ffmpeg 2>&1 | tail -1; python3 "$ICI/bandes.py" "$T/film.mp4" "$T/journal.txt" "$T0" "$T/ph/$QUOI"
for f in "$T"/ph/*.jpg; do n=$(basename "$f" .jpg); echo "IMG $n"; base64 -i "$f" | tr -d '\n' | fold -w 4000 | sed "s/^/B64 $n /"; echo; done
# relancé le 23/12 à 21 h 45
# relancé à 22 h 03
