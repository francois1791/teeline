# La mémoire d'un membre inventé : bienvenue passée, un favori, aucune partie
import json,sys
c=json.load(open(sys.argv[2])); v=c['v']; v.pop('golfPhare.partie.v1',None); json.dump(c,open(sys.argv[1],'w'))
