# La mémoire d'un joueur inventé : partie au Phare, trou 7, deux favoris que l'app n'emporte pas
import json,sys,time
t=int(time.time()*1000)
g={'start':1,'i':6,'strokes':{str(n):4 for n in range(1,7)},'shots':{},'done':{str(n):True for n in range(1,7)},'tee':'yellow','id':'essai','t0':t-36*10**5,'vu':t,'owner':None,'fin':None}
json.dump({'n':50,'v':{'tee.bienvenue':'2','tee.favoris':'["nantes","pau"]','golf.parcours':'phare','golfPhare.partie.v1':json.dumps(g)}},open(sys.argv[1],'w'))
