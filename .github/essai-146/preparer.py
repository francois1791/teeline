# Dans la copie de la machine d'essai seulement : couper les serveurs, afficher les marges de l'écran, écrire celles que l'app iPhone ajoute.
import re
P = 'ios/App/App/public/'
s = open(P + 'config.js').read(); n = s.count('https://pprrexxjizskuwvkaoar.supabase.co'); assert n
open(P + 'config.js', 'w').write(s.replace('https://pprrexxjizskuwvkaoar.supabase.co', 'https://hors-service.invalid'))
LIRE = ('<div id="marges" role="img" style="position:fixed;left:40%;top:45%;width:20px;height:20px;pointer-events:none;z-index:2147483647"></div>'
        '<div id="margesM" style="position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)"></div>'
        "<script>setInterval(()=>{const c=getComputedStyle(document.getElementById('margesM'));document.getElementById('marges').setAttribute('aria-label','MARGES haut '+c.paddingTop+' droite '+c.paddingRight+' bas '+c.paddingBottom+' gauche '+c.paddingLeft+' page '+innerWidth+'x'+innerHeight)},400)</script>")
for f in ('index.html', 'conditions.html', 'confidentialite.html'):
    s = open(P + f, encoding='utf-8').read(); i = s.rindex('</body>'); open(P + f, 'w', encoding='utf-8').write(s[:i] + LIRE + s[i:])
V = 'ios/App/App/TeeViewController.swift'
s = open(V, encoding='utf-8').read()
a = 'private func degagerLesRonds() {\n'; assert s.count(a) == 1
s = s.replace(a, a + '        NSLog("NATIF modele %@ idiome %ld", UIDevice.current.model, UIDevice.current.userInterfaceIdiom.rawValue)\n')
a = 'if additionalSafeAreaInsets != ajout { additionalSafeAreaInsets = ajout }\n'; assert s.count(a) == 1
s = s.replace(a, a + '        NSLog("NATIF fenetre %@ coins %.1f ajout %@ vue %@", NSCoder.string(for: marges), haut, NSCoder.string(for: ajout), NSCoder.string(for: view.safeAreaInsets))\n')
open(V, 'w', encoding='utf-8').write(s)
print('serveurs coupés, marges affichées, journal posé')
