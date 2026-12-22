#!/bin/bash
# Essai provisoire de l'app iPhone dans le simulateur de GitHub : ouverture, mémoire, vibration. Aucun secret, un compte inventé.
set -u
ICI=$(cd "$(dirname "$0")" && pwd); S=$1; APP=$2; ID=fr.fls.teeline; mkdir -p "$S"
D=$(xcrun simctl list devices available -j | python3 -c '
import json,sys,re
d=json.load(sys.stdin)["devices"]
l=[([int(n) for n in re.findall(r"\d+",r.split("iOS-")[1])],x["name"],x["udid"]) for r,v in d.items() if "iOS-" in r for x in v if re.fullmatch(r"iPhone \d+ Pro",x["name"])]
l.sort(); print(l[-1][2]); print(l[-1][:2],file=sys.stderr)')
xcrun simctl boot "$D"; xcrun simctl bootstatus "$D" -b | tail -1
xcrun simctl status_bar "$D" override --time 9:41 --batteryState charged --batteryLevel 100
# le vrai serveur n'est pas dérangé par l'essai
echo "127.0.0.1 pprrexxjizskuwvkaoar.supabase.co" | sudo tee -a /etc/hosts >/dev/null

lire(){ python3 - "$1" <<'P'
import json,sys,os
f=sys.argv[1]
if not os.path.exists(f): print('   fichier : absent'); sys.exit()
c=json.load(open(f)); v=c['v']; g=json.loads(v.get('golfPhare.partie.v1','{}'))
print('   fichier : n',c['n'],'·',len(v),'valeurs · favoris',v.get('tee.favoris'),'· coups',len(g.get('shots',{}).get('1',[])),'· connexion dans le fichier :',any(k.startswith('sb-') for k in v),'· profil :','tee.profil' in v)
P
}
dossier(){ xcrun simctl get_app_container "$D" $ID data; }
fichier(){ echo "$(dossier)/Library/Application Support/memoire.json"; }
film(){ echo "== $1 : $2"
  xcrun simctl io "$D" recordVideo --codec=h264 --force "$S/$1.mp4" >/dev/null 2>&1 & F=$!; sleep 2
  xcrun simctl launch "$D" $ID -AppleLanguages "(fr)" -AppleLocale fr_FR >/dev/null; sleep "${3:-7}"
  xcrun simctl io "$D" screenshot "$S/$1.png" >/dev/null 2>&1; kill -INT $F; wait $F 2>/dev/null; lire "$(fichier)"; }
couper(){ xcrun simctl terminate "$D" $ID; sleep 1; }

xcrun simctl install "$D" "$APP"
xcrun simctl launch "$D" $ID >/dev/null; sleep 12; couper            # un premier tour à blanc : la compilation des pages ne compte pas dans les films
xcrun simctl uninstall "$D" $ID; xcrun simctl install "$D" "$APP"
film 1-bienvenue "premier lancement" 8; couper
F=$(fichier); cp "$ICI/copie.json" "$F"
film 2-copie "la copie en sait plus que la page : elle prend sa place (partie, favori, compte inventé)"; couper
W="$(dossier)/Library/WebKit"; echo "   mémoire de la page : $(find "$W" -name '*ocalstorage*' -o -name '*LocalStorage*' | wc -l) fichiers, $(du -sh "$W" | cut -f1)"; rm -rf "$W"
film 3-effacee "iOS a effacé la mémoire de la page : tout revient, la connexion par le trousseau"; couper
film 4-normal "lancement ordinaire"; couper
xcrun simctl uninstall "$D" $ID; xcrun simctl install "$D" "$APP"
film 5-reinstallee "supprimée puis réinstallée" 8; couper
echo '{"n":1000,"v":{"tee.bienvenue":"2","tee.membre":"1","tee.profil":"{\"id\":\"00000000-0000-4000-8000-000000000001\",\"type\":\"gratuit\",\"pseudo\":\"Essai\",\"vip\":false,\"anon\":false}"}}' > "$(fichier)"
film 6-trousseau "le trousseau a été vidé à la réinstallation : le profil sans connexion disparaît"; couper
xcrun simctl spawn "$D" log show --last 8m --style compact --predicate 'process == "App"' 2>/dev/null | grep -iE "fault|crash|teeRendre|mémoire" | head -20
ls -la "$S"
