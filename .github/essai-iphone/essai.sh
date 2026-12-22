#!/bin/bash
# Essai provisoire dans le simulateur de GitHub. Aucun secret, un joueur inventé.
set -u
ICI=$(cd "$(dirname "$0")" && pwd); APP=$1; ID=fr.fls.teeline; T=${RUNNER_TEMP:-/tmp}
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
xcrun simctl install "$D" "$APP"; F="$(xcrun simctl get_app_container "$D" $ID data)/Library/Application Support"; mkdir -p "$F"; python3 "$ICI/memoire.py" "$F/memoire.json"
xcrun simctl location "$D" set 43.49215,-1.5441
cd "$T/essai" && ESS(){ xcodebuild test-without-building -project Essai.xcodeproj -scheme Essai -destination "id=$D" -derivedDataPath "$T/ddui" -only-testing:"EssaiUI/EssaiUI/$1" 2>&1 | grep -E "^ESSAI|error:|Test Case|\*\* " | cut -c1-900; }
ESS test1Partie
echo "== ce que le téléphone a gardé"; find "$(xcrun simctl get_app_container "$D" $ID data)/Library" -name "*.sqlite3" -size +100k -exec ls -la {} \; | awk '{print $5, $NF}' | sed 's#/Users.*/Library/#…/#'
echo "127.0.0.1 teeline.eu" | sudo tee -a /etc/hosts >/dev/null; sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder; sleep 2; curl -sm 5 https://teeline.eu/sw.js -o /dev/null && echo "le site répond encore" || echo "le site ne répond plus"
ESS test2SansReseau
for f in /tmp/essai-photos/*.png; do n=$(basename "$f" .png); sips -Z 900 -s format jpeg -s formatOptions 60 "$f" --out "$T/$n.jpg" >/dev/null; echo "IMG $n $(base64 -i "$T/$n.jpg" | tr -d '\n' | wc -c)"; base64 -i "$T/$n.jpg" | tr -d '\n' | fold -w 4000 | sed "s/^/B64 $n /"; echo; done
