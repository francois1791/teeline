// Version beta : les données restent à la racine du site. À retirer à la bascule.
const RACINE='../';
// Tee Line : le contributeur (chantier 6 ; « VIP » dans le code et sur le serveur, jamais à l'écran : on y lisait un avantage payant).
// Un contributeur (nommé par le master) mesure au GPS le drapeau du jour ou un départ et envoie un
// « relevé ». Le master valide ou refuse avec un mot ; ses propres relevés s'appliquent tout de suite.
// Les relevés validés deviennent des « surcharges » lues par l'app par-dessus les fichiers data*.json,
// pour tous les joueurs, même sans compte. Un drapeau validé reste en place jusqu'au prochain relevé.
import {ON,client} from './compte.js';
import {profilLocal} from './clubs.js';
import {SUPABASE_URL,SUPABASE_KEY} from './config.js';
import {nomParcours} from './parcours.js';
import {lire} from './fichiers.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TEEC={white:'#ffffff',yellow:'#ffd43b',blue:'#2f7df0',red:'#ef3e32',orange:'#ff8c1a',black:'#2b2a26'};
const TEEN={white:tt('blanc'),yellow:tt('jaune'),blue:tt('bleu'),red:tt('rouge'),orange:tt('orange'),black:tt('noir')};
const FICHIER={phare:'data.json',ilbarritz:'data-ilbarritz.json',chiberta:'data-chiberta.json',imperatrice:'data-imperatrice.json',arcangues:'data-arcangues.json',hossegor:'data-hossegor.json',seignosse:'data-seignosse.json',moliets:'data-moliets.json',airial:'data-airial.json',chantaco:'data-chantaco.json',anahita:'data-anahita.json',montchoisy:'data-montchoisy.json',heritage:'data-heritage.json',ileauxcerfs:'data-ileauxcerfs.json',pinsolle:'data-pinsolle.json',souraide:'data-souraide.json',makila:'data-makila.json',vieilletoulouse:'data-vieilletoulouse.json',medocchateaux:'data-medocchateaux.json',medocvignes:'data-medocvignes.json',pau:'data-pau.json',artiguelouve:'data-artiguelouve.json',lourdes:'data-lourdes.json',planchetorte:'data-planchetorte.json',arcachon:'data-arcachon.json',saintes:'data-saintes.json',ariege:'data-ariege.json',montauban:'data-montauban.json',albi:'data-albi.json',touquetmer:'data-touquetmer.json',touquetforet:'data-touquetforet.json',albatros:'data-albatros.json',bordeauxjalle:'data-bordeauxjalle.json',bordeauxetangs:'data-bordeauxetangs.json',saintcloudvert:'data-saintcloudvert.json',saintcloudjaune:'data-saintcloudjaune.json',hardelotpins:'data-hardelotpins.json',hardelotdunes:'data-hardelotdunes.json',bonduestj:'data-bonduestj.json',bondueshawtree:'data-bondueshawtree.json',fontainebleau:'data-fontainebleau.json',nantes:'data-nantes.json',aixmarseille:'data-aixmarseille.json',terreblanchechateau:'data-terreblanchechateau.json',terreblancheriou:'data-terreblancheriou.json',aigle:'data-aigle.json',boulievallee:'data-boulievallee.json',bouliefore:'data-bouliefore.json',saintgermain:'data-saintgermain.json',touquetmanoir:'data-touquetmanoir.json',coursonlilas:'data-coursonlilas.json',coursonorange:'data-coursonorange.json',coursonvert:'data-coursonvert.json',coursonnoir:'data-coursonnoir.json',chantilly:'data-chantilly.json',saintnomrouge:'data-saintnomrouge.json',saintnombleu:'data-saintnombleu.json',joyenvalretz:'data-joyenvalretz.json',joyenvalmarly:'data-joyenvalmarly.json',saintquentinrouge:'data-saintquentinrouge.json',saintquentinbleu:'data-saintquentinbleu.json',cannesoldcourse:'data-cannesoldcourse.json',saintgermaingenets:'data-saintgermaingenets.json',gutlarchenhof:'data-gutlarchenhof.json',koln:'data-koln.json',badmunstereifel:'data-badmunstereifel.json',beuerberg:'data-beuerberg.json',wurzburg:'data-wurzburg.json',klingenburg:'data-klingenburg.json',wilkendorf:'data-wilkendorf.json',badsaarowfaldo:'data-badsaarowfaldo.json',badsaarowpalmer:'data-badsaarowpalmer.json',seddinersud:'data-seddinersud.json',motzenersee:'data-motzenersee.json',stleonrot:'data-stleonrot.json',winstonlinks:'data-winstonlinks.json',winstonopen:'data-winstonopen.json',budersand:'data-budersand.json',altenhof:'data-altenhof.json',stdionys:'data-stdionys.json',greeneaglenord:'data-greeneaglenord.json',hardenbergniedersachsen:'data-hardenbergniedersachsen.json',elbflorenz:'data-elbflorenz.json',jakobsberg:'data-jakobsberg.json',rheinwied:'data-rheinwied.json',badneuenahr:'data-badneuenahr.json',timmendorfnord:'data-timmendorfnord.json',travemundebc:'data-travemundebc.json',fohr:'data-fohr.json',rohrenfeld:'data-rohrenfeld.json',sainteurach:'data-sainteurach.json',wittenbeck:'data-wittenbeck.json',semlin:'data-semlin.json',hubbelrathost:'data-hubbelrathost.json',hittfeld:'data-hittfeld.json',langenstein:'data-langenstein.json',camiralstadium:'data-camiralstadium.json',lascolinas:'data-lascolinas.json',songual:'data-songual.json',losnaranjos:'data-losnaranjos.json',fincacortesin:'data-fincacortesin.json',lacalaasia:'data-lacalaasia.json',lacalaamerica:'data-lacalaamerica.json',lacalaeuropa:'data-lacalaeuropa.json',elsaler:'data-elsaler.json',golfdelsur:'data-golfdelsur.json',valderrama:'data-valderrama.json',lareservasotogrande:'data-lareservasotogrande.json',oldcoursevilamoura:'data-oldcoursevilamoura.json',quintadolagosouth:'data-quintadolagosouth.json',comportadunas:'data-comportadunas.json',westcliffs:'data-westcliffs.json',monterei:'data-monterei.json',oitavosdunes:'data-oitavosdunes.json',valedoloboocean:'data-valedoloboocean.json',valedoloboroyal:'data-valedoloboroyal.json',praiadelrey:'data-praiadelrey.json',sunningdaleold:'data-sunningdaleold.json',sunningdalenew:'data-sunningdalenew.json',wentworthwest:'data-wentworthwest.json',westerham:'data-westerham.json',chelsfieldlakes:'data-chelsfieldlakes.json',cobtree:'data-cobtree.json',royalstgeorges:'data-royalstgeorges.json',royalcinqueports:'data-royalcinqueports.json',silvermere:'data-silvermere.json',pyrfordlakes:'data-pyrfordlakes.json',waltonheathold:'data-waltonheathold.json',abbeyhill:'data-abbeyhill.json',richingspark:'data-richingspark.json',hamptoncourt:'data-hamptoncourt.json',shirelondon:'data-shirelondon.json',thegrove:'data-thegrove.json',heron:'data-heron.json',manorhouse:'data-manorhouse.json',stenodoc:'data-stenodoc.json',sauntoneast:'data-sauntoneast.json',belfrybrabazon:'data-belfrybrabazon.json',formby:'data-formby.json',ganton:'data-ganton.json',woodhallspa:'data-woodhallspa.json',barsebackocean:'data-barsebackocean.json',barsebackpine:'data-barsebackpine.json',bastadgamla:'data-bastadgamla.json',brohofstadium:'data-brohofstadium.json',falsterbo:'data-falsterbo.json',halmstadnorra:'data-halmstadnorra.json',haverdal:'data-haverdal.json',hills:'data-hills.json',hookspark:'data-hookspark.json',kristianstadostra:'data-kristianstadostra.json',linkoping:'data-linkoping.json',ljunghusen:'data-ljunghusen.json',nationallakes:'data-nationallakes.json',osterakeroster:'data-osterakeroster.json',sollentuna:'data-sollentuna.json',torekov:'data-torekov.json',ullna:'data-ullna.json',vallda:'data-vallda.json',vasatorpclassic:'data-vasatorpclassic.json',vasatorptournament:'data-vasatorptournament.json',depan:'data-depan.json',haagsche:'data-haagsche.json',kennemer:'data-kennemer.json',noordwijkse:'data-noordwijkse.json',bernardus:'data-bernardus.json',thedutch:'data-thedutch.json',hilversumsche:'data-hilversumsche.json',rosendaelsche:'data-rosendaelsche.json',nationalbrussels:'data-nationalbrussels.json',cleydael:'data-cleydael.json',damme:'data-damme.json',anderlecht:'data-anderlecht.json',tournetteamericain:'data-tournetteamericain.json',naxhelet:'data-naxhelet.json',cabotcliffs:'data-cabotcliffs.json',cabotlinks:'data-cabotlinks.json',highlandslinks:'data-highlandslinks.json',stgeorges:'data-stgeorges.json',jasper:'data-jasper.json',banffsprings:'data-banffsprings.json',capilano:'data-capilano.json',greywolf:'data-greywolf.json',royalcountydown:'data-royalcountydown.json',ballybunionold:'data-ballybunionold.json',lahinchold:'data-lahinchold.json',waterville:'data-waterville.json',tralee:'data-tralee.json',oldhead:'data-oldhead.json',portmarnock:'data-portmarnock.json',europeanclub:'data-europeanclub.json',marcosimone:'data-marcosimone.json',yaslinks:'data-yaslinks.json',majlis:'data-majlis.json',jumeirahearth:'data-jumeirahearth.json',dubaicreek:'data-dubaicreek.json',lykialinks:'data-lykialinks.json',gloriaold:'data-gloriaold.json',durban:'data-durban.json',abudhabi:'data-abudhabi.json',rinkvennorth:'data-rinkvennorth.json',rinkvensouth:'data-rinkvensouth.json',tournetteanglais:'data-tournetteanglais.json',standrewsold:'data-standrewsold.json',kingsbarns:'data-kingsbarns.json',carnoustie:'data-carnoustie.json',gleneaglesking:'data-gleneaglesking.json',muirfield:'data-muirfield.json',northberwick:'data-northberwick.json',gullane:'data-gullane.json',turnberryailsa:'data-turnberryailsa.json',royaltroon:'data-royaltroon.json',prestwick:'data-prestwick.json',westerngailes:'data-westerngailes.json',royaldornoch:'data-royaldornoch.json',castlestuart:'data-castlestuart.json',nairn:'data-nairn.json',crudenbay:'data-crudenbay.json',royalaberdeen:'data-royalaberdeen.json',royalporthcawl:'data-royalporthcawl.json',pennard:'data-pennard.json',royalstdavids:'data-royalstdavids.json',aberdovey:'data-aberdovey.json',llavaneras:'data-llavaneras.json',realsevilla:'data-realsevilla.json',morfontaine:'data-morfontaine.json',ozoir:'data-ozoir.json',bethemont:'data-bethemont.json',gouverneurbreuil:'data-gouverneurbreuil.json',gouverneurmontaplan:'data-gouverneurmontaplan.json',fregate:'data-fregate.json',wantzenau:'data-wantzenau.json',royalwimbledon:'data-royalwimbledon.json',midsurreytaylor:'data-midsurreytaylor.json',midsurreybarton:'data-midsurreybarton.json',coombehill:'data-coombehill.json',berlinwannsee:'data-berlinwannsee.json',stolperheidewest:'data-stolperheidewest.json',stolperheideost:'data-stolperheideost.json',hanau:'data-hanau.json',hofhausen:'data-hofhausen.json',falkenstein:'data-falkenstein.json',nippenburg:'data-nippenburg.json',royaldublin:'data-royaldublin.json',portmarnocklinks:'data-portmarnocklinks.json',theisland:'data-theisland.json',baltray:'data-baltray.json',druidsglen:'data-druidsglen.json',tolcinasco:'data-tolcinasco.json',lerobinie:'data-lerobinie.json',bogognobonora:'data-bogognobonora.json',parcomedici:'data-parcomedici.json',castelgandolfo:'data-castelgandolfo.json',golfvenezia:'data-golfvenezia.json',kobenhavn:'data-kobenhavn.json',rungsted:'data-rungsted.json',scandinavianold:'data-scandinavianold.json',scandinaviannew:'data-scandinaviannew.json',greatnorthern:'data-greatnorthern.json',himmerland:'data-himmerland.json',lubker:'data-lubker.json',geneve:'data-geneve.json',domaineimperial:'data-domaineimperial.json',lausanne:'data-lausanne.json',zurichzumikon:'data-zurichzumikon.json',cransballesteros:'data-cransballesteros.json',andermatt:'data-andermatt.json',luzern:'data-luzern.json',sempachwoodside:'data-sempachwoodside.json',sempachlakeside:'data-sempachlakeside.json',badragaz:'data-badragaz.json',wienfreudenau:'data-wienfreudenau.json',fontana:'data-fontana.json',diamondatzenbrugg:'data-diamondatzenbrugg.json',gutenhofwest:'data-gutenhofwest.json',gutenhofost:'data-gutenhofost.json',eugendorf:'data-eugendorf.json',schmittenhohe:'data-schmittenhohe.json',innsbruckrinn:'data-innsbruckrinn.json',schwarzsee:'data-schwarzsee.json',oslo:'data-oslo.json',losby:'data-losby.json',miklagard:'data-miklagard.json',byneset:'data-byneset.json',baerum:'data-baerum.json',linna:'data-linna.json',vuosaari:'data-vuosaari.json',tapiola:'data-tapiola.json',espoo:'data-espoo.json',kytajase:'data-kytajase.json',hirsala:'data-hirsala.json',albatross:'data-albatross.json',karlovyvary:'data-karlovyvary.json',celadnaold:'data-celadnaold.json',celadnanew:'data-celadnanew.json',firstwarsaw:'data-firstwarsaw.json',modrylas:'data-modrylas.json',krakowvalley:'data-krakowvalley.json',tokary:'data-tokary.json',penatilegend:'data-penatilegend.json',penatiheritage:'data-penatiheritage.json',hrubaborsa:'data-hrubaborsa.json',royalbled:'data-royalbled.json',grandducal:'data-grandducal.json',egccsea:'data-egccsea.json',parnubay:'data-parnubay.json',niitvalja:'data-niitvalja.json',aphrodite:'data-aphrodite.json',eleafaldo:'data-eleafaldo.json',seilhjaune:'data-seilhjaune.json',seilhrouge:'data-seilhrouge.json',donnery:'data-donnery.json',barbaroux:'data-barbaroux.json',saintemaxime:'data-saintemaxime.json',sperone:'data-sperone.json',bentham:'data-bentham.json',alwoodley:'data-alwoodley.json',stgeorgeshill:'data-stgeorgeshill.json',wallasey:'data-wallasey.json',dunstanburgh:'data-dunstanburgh.json',closehousecolt:'data-closehousecolt.json',broomemanor:'data-broomemanor.json',richmondprinces:'data-richmondprinces.json',richmonddukes:'data-richmonddukes.json',braidhills:'data-braidhills.json',landerydclassic:'data-landerydclassic.json',thraciancliffs:'data-thraciancliffs.json',koelnerchampionship:'data-koelnerchampionship.json',valcros:'data-valcros.json',bordesold:'data-bordesold.json',bordesnew:'data-bordesnew.json',evian:'data-evian.json',gapbayard:'data-gapbayard.json',aisses:'data-aisses.json',correncon:'data-correncon.json',phierroarriba:'data-phierroarriba.json',phierroabajo:'data-phierroabajo.json',zagaletanew:'data-zagaletanew.json',zagaletaold:'data-zagaletaold.json',pedrena:'data-pedrena.json',alcanada:'data-alcanada.json',sotogrande:'data-sotogrande.json',lasbrisas:'data-lasbrisas.json',sanroqueold:'data-sanroqueold.json',royalobidos:'data-royalobidos.json',quintadaria:'data-quintadaria.json',quintadecima:'data-quintadecima.json',pontedelima:'data-pontedelima.json',gelpenberg:'data-gelpenberg.json',lauswolt:'data-lauswolt.json',lochemse:'data-lochemse.json',palingbeek:'data-palingbeek.json',lobenfeld:'data-lobenfeld.json',badenbaden:'data-badenbaden.json',weissensberg:'data-weissensberg.json',mieming:'data-mieming.json',seltenheim:'data-seltenheim.json',westendorf:'data-westendorf.json',mondsee:'data-mondsee.json',millstatt:'data-millstatt.json',dellach:'data-dellach.json',hankley:'data-hankley.json',royallytham:'data-royallytham.json',westhill:'data-westhill.json',westsussex:'data-westsussex.json',silloth:'data-silloth.json',burnhamberrow:'data-burnhamberrow.json',hillside:'data-hillside.json',mullion:'data-mullion.json',burhill:'data-burhill.json',hollinwell:'data-hollinwell.json',lochlomond:'data-lochlomond.json',dumbarnie:'data-dumbarnie.json',renaissance:'data-renaissance.json',machrie:'data-machrie.json',elie:'data-elie.json',nefyn:'data-nefyn.json',machynys:'data-machynys.json',langlandbay:'data-langlandbay.json',tenby:'data-tenby.json',aberystwyth:'data-aberystwyth.json',lenzerheide:'data-lenzerheide.json',interlaken:'data-interlaken.json',losone:'data-losone.json',nuolen:'data-nuolen.json',vuissens:'data-vuissens.json',clervaux:'data-clervaux.json',royalliverpool:'data-royalliverpool.json',dundonaldlinks:'data-dundonaldlinks.json',panmure:'data-panmure.json',celtictwentyten:'data-celtictwentyten.json',celticromanroad:'data-celticromanroad.json',celticmontgomerie:'data-celticmontgomerie.json',ardglass:'data-ardglass.json',portstewart:'data-portstewart.json',malone:'data-malone.json',galgorm:'data-galgorm.json',castlerock:'data-castlerock.json',sand:'data-sand.json',herrljunga:'data-herrljunga.json',romeleasen:'data-romeleasen.json',skogaby:'data-skogaby.json',mariagerfjord:'data-mariagerfjord.json',trehoje:'data-trehoje.json',ledreborg:'data-ledreborg.json',lemvig:'data-lemvig.json',mariboso:'data-mariboso.json',esery:'data-esery.json',pontroyal:'data-pontroyal.json',royaloak:'data-royaloak.json',langeso:'data-langeso.json',struer:'data-struer.json',vestfyns:'data-vestfyns.json',hersonissos:'data-hersonissos.json',arboretum:'data-arboretum.json',secretvalley:'data-secretvalley.json',bossey:'data-bossey.json',taulane:'data-taulane.json',falgos:'data-falgos.json',cannesmougins:'data-cannesmougins.json',laherreria:'data-laherreria.json',desertsprings:'data-desertsprings.json',estela:'data-estela.json',quintadoperu:'data-quintadoperu.json',palmaresalvor:'data-palmaresalvor.json',palmareslagos:'data-palmareslagos.json',palmarespraia:'data-palmarespraia.json',castelfalfi:'data-castelfalfi.json',piccioloetna:'data-piccioloetna.json',lagevuursche:'data-lagevuursche.json',theinternational:'data-theinternational.json',thedukeclub:'data-thedukeclub.json',texelse:'data-texelse.json',hogekleij:'data-hogekleij.json',boisarlon:'data-boisarlon.json',limburg:'data-limburg.json',regensburg:'data-regensburg.json',wissmannshof:'data-wissmannshof.json',niederreutin:'data-niederreutin.json',ottobeuren:'data-ottobeuren.json',enzesfeld:'data-enzesfeld.json',haugschlag:'data-haugschlag.json',waldviertel:'data-waldviertel.json',osttirol:'data-osttirol.json',belas:'data-belas.json',penhalonga:'data-penhalonga.json',espiche:'data-espiche.json',gambito:'data-gambito.json',murhof:'data-murhof.json',uderns:'data-uderns.json',adamstal:'data-adamstal.json',schonborn:'data-schonborn.json',eindhovensche:'data-eindhovensche.json',stippelberg:'data-stippelberg.json',hetwoold:'data-hetwoold.json',toxandria:'data-toxandria.json',silkeborg:'data-silkeborg.json',hjarbaek:'data-hjarbaek.json',nordvestjysk:'data-nordvestjysk.json',calvia:'data-calvia.json',ombria:'data-ombria.json',royalzoute:'data-royalzoute.json',royalostend:'data-royalostend.json',koksijde:'data-koksijde.json',luftenberg:'data-luftenberg.json',achensee:'data-achensee.json',sterngartl:'data-sterngartl.json',schladming:'data-schladming.json',wilderkaiser:'data-wilderkaiser.json',seafordhead:'data-seafordhead.json',valelake:'data-valelake.json',amendoeira:'data-amendoeira.json',oudenaarde:'data-oudenaarde.json',worthsee:'data-worthsee.json',westpfalz:'data-westpfalz.json',connemara:'data-connemara.json',rosapennasandy:'data-rosapennasandy.json',rosapennatom:'data-rosapennatom.json',killeencastle:'data-killeencastle.json',mountjuliet:'data-mountjuliet.json',bunclody:'data-bunclody.json',headfortnew:'data-headfortnew.json',rosslare:'data-rosslare.json',kclubnorth:'data-kclubnorth.json',carnehackett:'data-carnehackett.json',bonmont:'data-bonmont.json',cullinanaspendos:'data-cullinanaspendos.json',cullinanolympos:'data-cullinanolympos.json',bercuit:'data-bercuit.json',waterloomarache:'data-waterloomarache.json',ravenstein:'data-ravenstein.json',sarttilman:'data-sarttilman.json',empereur:'data-empereur.json',sjobo:'data-sjobo.json',isabergostra:'data-isabergostra.json',otocec:'data-otocec.json',navarinodunes:'data-navarinodunes.json',navarinohills:'data-navarinohills.json',weiherhof:'data-weiherhof.json',dunluce:'data-dunluce.json',portrushvalley:'data-portrushvalley.json',kikuoka:'data-kikuoka.json',belenhaff:'data-belenhaff.json',cubo:'data-cubo.json',garlenda:'data-garlenda.json',carimate:'data-carimate.json',albenza:'data-albenza.json',antognolla:'data-antognolla.json',hulencourt:'data-hulencourt.json',pavoniere:'data-pavoniere.json',puntaala:'data-puntaala.json',castelconturbia:'data-castelconturbia.json',petersberg:'data-petersberg.json',menaggio:'data-menaggio.json',roveritj:'data-roveritj.json',penaza:'data-penaza.json',ternesse:'data-ternesse.json'};
const DUREE=window.__teeVipDuree||20000, MAXP=8, ALERTE=5, LOIN=300; // LOIN : au-delà de 300 m du repère à poser, on n'est pas sur le trou
const fr=(v,d=1)=>TeeL.dec(Number(v).toFixed(d));
const quoi=r=>r.genre==='drapeau'?tt('Drapeau du jour'):tt('Départ {0}',TEEN[r.couleur]||r.couleur);
const quand=d=>{const t=new Date(d),m=(Date.now()-t)/60000;if(m<1)return tt("à l'instant");if(m<60)return tt('il y a {0} min',Math.round(m));if(m<1440&&new Date().getDate()===t.getDate())return tt('il y a {0} h',Math.round(m/60));if(m<2880)return tt('hier');return t.toLocaleDateString(TeeL.loc,{day:'numeric',month:'short'});};
export const estVip=p=>!!p&&(!!p.vip||p.type==='master');
const estMaster=p=>!!p&&p.type==='master';

/* ---------- surcharges : emplacements validés, lus par tout le monde ---------- */
const SK=g=>'tee.surch.'+g;
const lireCache=g=>{try{const r=JSON.parse(localStorage.getItem(SK(g)));return Array.isArray(r)?r:[];}catch(e){return [];}}; // une copie abîmée ne doit pas empêcher le golf de s'ouvrir
async function lireServeur(g){
  if(window.__teeMock){const r=await window.__teeMock.from('surcharges').select('*').eq('parcours',g);if(r.error)throw r.error;return r.data||[];}
  if(!SUPABASE_URL||!SUPABASE_KEY)return null;
  const r=await fetch(`${SUPABASE_URL}/rest/v1/surcharges?parcours=eq.${encodeURIComponent(g)}&select=trou,genre,couleur,lat,lon,maj`,{headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY}});
  if(!r.ok)throw new Error('surcharges '+r.status);return r.json();}
/* ---------- vent : prévisions heure par heure gardées dans la base (source MET Norway), lues par tout le monde ---------- */
// rend [[heure en secondes Unix, km/h, direction d'où vient le vent en degrés], …] ou null
export async function vent(g,signal){
  let rows;
  if(window.__teeMock){const r=await window.__teeMock.from('vent').select('previsions').eq('parcours',g);if(r.error)throw r.error;rows=r.data||[];}
  else{if(!SUPABASE_URL||!SUPABASE_KEY)return null;
    const r=await fetch(`${SUPABASE_URL}/rest/v1/vent?parcours=eq.${encodeURIComponent(g)}&select=previsions`,{headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY},signal});
    if(!r.ok)throw new Error('vent '+r.status);rows=await r.json();}
  const p=rows[0]&&rows[0].previsions;return Array.isArray(p)?p:null;}
const loc=(D,lon,lat)=>[(lon-D.proj.lon0)*D.proj.mx,-(lat-D.proj.lat0)*D.proj.my];
const ll=(D,x,z)=>[+(D.proj.lon0+x/D.proj.mx).toFixed(7),+(D.proj.lat0-z/D.proj.my).toFixed(7)];
// chaque départ est rattaché au trou le plus proche (même règle que la carte)
function rattacher(D){for(const t of D.tees){if(t.h)continue;let b=null,bd=60;for(const h of D.holes){const d=Math.hypot(h.p[0][0]-t.p[0],h.p[0][1]-t.p[1]);if(d<bd){bd=d;b=h.n;}}t.h=b;}}
function appliquer(D,rows){rattacher(D);
  for(const s of rows){const h=D.holes.find(h=>h.n===s.trou);if(!h)continue;const p=loc(D,s.lon,s.lat);
    if(s.genre==='drapeau')h.p[h.p.length-1]=p;
    else{const t=D.tees.find(t=>t.h===s.trou&&t.c===s.couleur);if(t)t.p=p;else D.tees.push({c:s.couleur,p,h:s.trou});}}}
export function pointActuel(D,n,genre,c){const h=D.holes.find(h=>h.n===n);if(!h)return null;
  if(genre==='drapeau')return h.p[h.p.length-1];rattacher(D);const t=D.tees.find(t=>t.h===n&&t.c===c);return t?t.p:h.p[0];}
// au chargement : ce qu'on sait déjà (hors ligne compris), avant de construire la carte
export function surcharger(D,g){appliquer(D,lireCache(g));}
// puis le serveur, sans bloquer : si quelque chose a changé, la carte se met à jour
export async function rafraichirSurcharges(D,g,quandChange){
  try{const rows=await lireServeur(g);if(!rows)return;const k=r=>`${r.trou}|${r.genre}|${r.couleur}|${r.lat}|${r.lon}`;
    const old=lireCache(g).map(k).sort().join(),neu=rows.map(k).sort().join();
    try{localStorage.setItem(SK(g),JSON.stringify(rows));}catch(e){}
    if(old!==neu){appliquer(D,rows);quandChange&&quandChange();}}catch(e){console.warn(e);}}
function cacheUn(g,r){const rows=lireCache(g).filter(s=>!(s.trou===r.trou&&s.genre===r.genre&&s.couleur===r.couleur));rows.push({trou:r.trou,genre:r.genre,couleur:r.couleur,lat:r.lat,lon:r.lon,maj:new Date().toISOString()});try{localStorage.setItem(SK(g),JSON.stringify(rows));}catch(e){}}

// où en est un relevé : un point et un mot
const etat=r=>`<span class="vEt ${r.statut==='valide'?'ok':r.statut==='refuse'?'no':''}">${r.statut==='valide'?tt('Validé'):r.statut==='refuse'?tt('Refusé'):tt('En attente')}</span>`;

/* ---------- petits dessins ---------- */
export const geo=(s=22,c='currentColor',w=2)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" style="flex:none"><path d="M12 2.5 22 20.5H2z" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/><circle cx="12" cy="14.2" r="2.6" fill="${c}"/></svg>`;
const IC={x:'<path d="M18 6 6 18M6 6l12 12"/>',ok:'<path d="M20 6 9 17l-5-5"/>',chev:'<path d="m9 6 6 6-6 6"/>',back:'<path d="m15 6-6 6 6 6"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',inbox:'<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z"/>'};
const ic=(n,s=18,w=2.4)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
const DRP='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 20.5V4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M8 4h9v6.5H8z" fill="#e4572e" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/></svg>';
const PALC={course:'#e4dac2',fairway:'#ddd1b2',green:'#d4c6a3',tee:'#d4c6a3',bunker:'#f1eadb',water:'#c8d2cf',grove:'#dacfb5',wood:'#dacfb5',scrub:'#ded3ba'};
const ORDRE=['course','grove','wood','scrub','fairway','water','tee','green','bunker'];
const datas={};
export async function donnees(g){if(datas[g])return datas[g];const r=await lire(RACINE+FICHIER[g]);return datas[g]=await r.json();}
export function memoriser(g,D){datas[g]=D;}
// carte 2D d'un petit coin du parcours : le trou pointe vers le haut ; marqueurs en coordonnées locales
function carte(cv,D,n,pts,{marge=26,min=50}={}){
  const W=cv.clientWidth||cv.width,Hh=cv.clientHeight||cv.height,dpr=Math.min(devicePixelRatio||1,3);cv.width=W*dpr;cv.height=Hh*dpr;
  const q=cv.getContext('2d');q.setTransform(dpr,0,0,dpr,0,0);q.fillStyle='#ece4d2';q.fillRect(0,0,W,Hh);if(!D)return;
  const h=D.holes.find(h=>h.n===n);const a=h.p[0],b=h.p[h.p.length-1],ang=Math.atan2(b[0]-a[0],-(b[1]-a[1])),c=Math.cos(-ang),s=Math.sin(-ang);
  const ps=pts.filter(p=>p&&p.p);const cx=ps.reduce((t,p)=>t+p.p[0],0)/ps.length,cz=ps.reduce((t,p)=>t+p.p[1],0)/ps.length;
  const R=([x,z])=>[(x-cx)*c-(z-cz)*s,(x-cx)*s+(z-cz)*c];
  let ext=min/2;for(const p of ps){const [u,v]=R(p.p);ext=Math.max(ext,Math.abs(u)*Hh/W,Math.abs(v));}
  const k=(Hh/2-marge)/ext,S=([x,z])=>{const [u,v]=R([x,z]);return [W/2+u*k,Hh/2+v*k];};
  const lim=ext*Math.max(W/Hh,1)*1.6+40;
  for(const kk of ORDRE)for(const ar of D.areas){if(ar.k!==kk)continue;const p0=ar.p;
    if(!p0.some(([x,z])=>Math.abs(x-cx)<lim*2&&Math.abs(z-cz)<lim*2))continue;
    q.beginPath();p0.forEach((p,i)=>{const [X,Y]=S(p);i?q.lineTo(X,Y):q.moveTo(X,Y);});q.closePath();q.fillStyle=PALC[kk]||'#d3dcae';q.fill();
    if(kk!=='course'&&kk!=='scrub'&&kk!=='grove'&&kk!=='wood'){q.strokeStyle='rgba(43,42,38,.75)';q.lineWidth=1;q.stroke();}}
  q.setLineDash([3,4]);q.strokeStyle='rgba(43,42,38,.5)';q.lineWidth=1.2;q.beginPath();h.p.forEach((p,i)=>{const [X,Y]=S(p);i?q.lineTo(X,Y):q.moveTo(X,Y);});q.stroke();q.setLineDash([]);
  const fleche=(A,B)=>{const [x1,y1]=S(A),[x2,y2]=S(B),L=Math.hypot(x2-x1,y2-y1);if(L<14)return;const ux=(x2-x1)/L,uy=(y2-y1)/L;
    q.strokeStyle='#e4572e';q.lineWidth=2.4;q.setLineDash([5,4]);q.beginPath();q.moveTo(x1+ux*6,y1+uy*6);q.lineTo(x2-ux*9,y2-uy*9);q.stroke();q.setLineDash([]);
    q.fillStyle='#e4572e';q.beginPath();q.moveTo(x2-ux*4,y2-uy*4);q.lineTo(x2-ux*13-uy*5,y2-uy*13+ux*5);q.lineTo(x2-ux*13+uy*5,y2-uy*13-ux*5);q.fill();};
  const anc=pts.find(p=>p.t==='ancien'),neu=pts.find(p=>p.t==='nouveau');if(anc&&neu)fleche(anc.p,neu.p);
  for(const p of pts){if(!p||!p.p)continue;const [X,Y]=S(p.p);
    if(p.t==='fix'){q.fillStyle='rgba(61,127,196,.5)';q.beginPath();q.arc(X,Y,2.6,0,7);q.fill();continue;}
    if(p.t==='moi'){if(p.acc){q.fillStyle='rgba(80,150,200,.15)';q.strokeStyle='rgba(60,120,170,.55)';q.lineWidth=1.2;q.beginPath();q.arc(X,Y,Math.max(8,p.acc*k),0,7);q.fill();q.stroke();}
      q.fillStyle='#3d7fc4';q.strokeStyle='#fff';q.lineWidth=3;q.beginPath();q.arc(X,Y,7,0,7);q.fill();q.stroke();q.strokeStyle='#2b2a26';q.lineWidth=1.2;q.beginPath();q.arc(X,Y,8.6,0,7);q.stroke();continue;}
    const old=p.t==='ancien';q.globalAlpha=old?.8:1;
    if(p.genre==='drapeau'){q.strokeStyle='#2b2a26';q.lineWidth=2.2;if(old)q.setLineDash([3,3]);q.beginPath();q.moveTo(X,Y);q.lineTo(X,Y-30);q.stroke();q.setLineDash([]);
      q.fillStyle=old?'#ece4d2':'#e4572e';q.beginPath();q.moveTo(X+1,Y-30);q.lineTo(X+15,Y-24.5);q.lineTo(X+1,Y-19);q.closePath();q.fill();if(old){q.lineWidth=1;q.setLineDash([2,2]);q.stroke();q.setLineDash([]);}
      q.fillStyle='#2b2a26';q.beginPath();q.arc(X,Y,2.2,0,7);q.fill();}
    else{q.fillStyle=TEEC[p.c]||'#fff';q.strokeStyle='#2b2a26';q.lineWidth=2;if(old)q.setLineDash([3,2.5]);q.beginPath();q.arc(X,Y,old?8:9.5,0,7);q.fill();q.stroke();q.setLineDash([]);}
    q.globalAlpha=1;
    if(p.lab){const L=p.lab.toUpperCase();q.font='500 11px '+TEE_SF;q.letterSpacing='1.2px';const w=q.measureText(L).width+16;const lx=Math.min(Math.max(X-w/2,4),W-w-4),ly=Y+(p.genre==='drapeau'&&!old?-58:old?12:-40);
      q.fillStyle='#ece4d2';q.fillRect(lx,ly,w,22);q.strokeStyle=old?'#6b665a':'#2b2a26';q.lineWidth=1;if(old)q.setLineDash([3,2]);q.strokeRect(lx+.5,ly+.5,w-1,21);q.setLineDash([]);
      q.fillStyle=old?'#6b665a':'#2b2a26';q.textBaseline='middle';q.fillText(L,lx+8,ly+11.5);q.letterSpacing='0px';}}}

/* ---------- styles (tout le module) ---------- */
const css=`
#vipToast{position:fixed;left:12px;right:70px;top:calc(110px + env(safe-area-inset-top));z-index:9;background:var(--ik);color:var(--pp);padding:12px 14px;display:flex;gap:12px;align-items:center;border:0;text-align:left;font:15px/1.3 var(--sf);box-shadow:0 6px 20px rgba(0,0,0,.25)}
#vipToast[hidden],#vipMsg[hidden]{display:none}#vipMsg{position:fixed;top:calc(var(--tS) + 56px);z-index:31}#vipToast small{display:block;opacity:.7;font-size:12px}
#vipSh,.vSheet{position:fixed;left:0;right:0;bottom:0;z-index:30;background:var(--pp);color:var(--ik);border-top:1px solid var(--ik);box-shadow:0 -8px 30px rgba(43,42,38,.22);padding:8px 16px calc(16px + env(safe-area-inset-bottom));max-height:92vh;overflow-y:auto;font-family:var(--sf)}
#vipSh[hidden],#vipM[hidden],#vipA[hidden]{display:none}
.vGrab{width:40px;height:4px;border-radius:2px;background:var(--mu);opacity:.5;margin:0 auto 8px}
.vHd{display:flex;align-items:center;gap:8px;margin-bottom:10px}.vHd b{font:600 20px var(--sf);flex:1}
.vHd button,.vX{min-width:44px;min-height:44px;border:0;background:none;color:var(--ik);display:grid;place-items:center;padding:0}
.vRow.vDone{opacity:.55}
.vSeg{display:flex;border:1px solid var(--ik)}.vSeg button{flex:1;min-height:42px;border:0;background:none;color:var(--ik);font:600 12.5px var(--sf);letter-spacing:.06em;text-transform:uppercase;padding:0 4px}
.vSeg button.on{background:var(--ik);color:var(--pp)}.vSeg button i{display:inline-block;width:11px;height:11px;border:1.2px solid #2b2a26;margin-right:5px;vertical-align:-1px}
.vMap{display:block;width:100%;height:170px;border:1px solid var(--ik);margin-top:12px;background:#ece4d2}
.vMes{display:flex;gap:16px;align-items:center;margin-top:12px}
.vLab{font:600 10.5px var(--sf);letter-spacing:.12em;text-transform:uppercase;color:var(--mu)}
.vBig{font:600 26px var(--sf)}.vBars{display:flex;gap:3px;margin-top:4px;align-items:center}.vBars span{width:20px;height:6px;background:rgba(43,42,38,.15)}.vBars span.on{background:#3f7d3a}.vBars span.bad{background:var(--ac)}
.vNote{font-size:13px;color:var(--mu);line-height:1.35}
.vNums{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin-top:12px;border-top:1px solid var(--ik);border-bottom:1px solid var(--ik)}
.vNums div{padding:9px 0 9px 10px;border-left:1px solid rgba(43,42,38,.2)}.vNums div:first-child{padding-left:0;border-left:0}.vNums b{font:600 21px var(--sf);display:block;white-space:nowrap}.vNums b.a{color:var(--ac)}
.vIn{width:100%;border:1px solid var(--ik);background:transparent;color:var(--ik);min-height:46px;padding:10px 12px;font:16px var(--sf);margin-top:12px;border-radius:0}
textarea.vIn{min-height:84px}
.vBtns{display:flex;gap:10px;margin-top:12px}.vBtns button{min-height:52px}
.vB{display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;background:var(--ik);color:var(--pp);border:1px solid var(--ik);font:600 14px var(--sf);letter-spacing:.1em;text-transform:uppercase;padding:0 14px;flex:1;white-space:nowrap}
.vB.o{background:transparent;color:var(--ik);flex:none}.vB{border-radius:0!important}.vB:hover{background:var(--ik)}.vB.o:hover{background:transparent}.vB.a:hover{background:var(--ac)}.vB.ok:hover{background:#3f7d3a}.vRow:hover,.vHd button:hover,.vTop button:hover,.vTabs button:hover,.vSeg button:not(.on):hover,.vChips button:not(.on):hover{background:none}.vSw:hover{background:#c9c1ae}.vSw.on:hover{background:var(--ac)}.vB.a{background:var(--ac);border-color:var(--ac);color:#fff}.vB.ok{background:#3f7d3a;border-color:#3f7d3a;color:#fff}.vB:disabled{opacity:.4}
.vMsg{margin-top:10px;font-size:14px;color:var(--ik)}.vMsg.ok{color:#3f7d3a}
#vipM,#vipA{position:fixed;inset:0;z-index:46;background:var(--pp);color:var(--ik);overflow-y:auto;-webkit-overflow-scrolling:touch;font-family:var(--sf);padding-bottom:calc(30px + env(safe-area-inset-bottom))}
.vTop{min-height:52px;padding-top:env(safe-area-inset-top);display:flex;align-items:center;gap:8px;padding-right:12px;background:var(--ik);color:var(--pp);position:sticky;top:0;z-index:3}
.vTop button{min-width:44px;min-height:44px;border:0;background:none;color:inherit;display:grid;place-items:center}.vTop b{font:600 21px var(--sf);flex:1}
.vTop.p{background:var(--pp);color:var(--ik);border-bottom:1px solid var(--ik)}
.vTagM{font:600 11px var(--sf);letter-spacing:.1em;background:#ffc83d;color:#2b2a26;padding:3px 7px}
.vTabs{display:flex;border-bottom:1px solid var(--ik);position:sticky;top:calc(52px + env(safe-area-inset-top));background:var(--pp);z-index:2}
.vTabs button{flex:1;min-height:46px;border:0;background:none;color:var(--mu);font:600 12.5px var(--sf);letter-spacing:.06em;text-transform:uppercase}
.vTabs button.on{color:var(--ik);box-shadow:inset 0 -4px 0 var(--ac)}.vTabs em{font-style:normal;background:var(--ac);color:#fff;padding:1px 5px;margin-left:4px;font-size:11px}
.vPad{padding:12px 16px}
.vRow{display:flex;gap:12px;padding:12px 0;border-bottom:1px solid rgba(43,42,38,.2);align-items:center;width:100%;background:none;border-left:0;border-right:0;border-top:0;color:var(--ik);text-align:left;font:inherit}
.vRet{align-items:flex-start}.vRet p{margin:6px 0 0;font:16px/1.4 var(--sf);white-space:pre-wrap;overflow-wrap:anywhere}.vNew{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--ac);vertical-align:2px;margin-left:4px}
.vRow canvas{flex:none;width:112px;height:84px;border:1.2px solid var(--ik)}
.vRow b{font:600 16px var(--sf);display:block}.vRow small{font-size:12.5px;color:var(--mu);display:block}
.vSq{display:inline-block;width:11px;height:11px;border:1.2px solid #2b2a26;margin-right:5px;vertical-align:-1px}
.vTag{font:600 10.5px var(--sf);letter-spacing:.06em;text-transform:uppercase;border:1.2px solid var(--ik);padding:2px 6px;white-space:nowrap;display:inline-block}
.vTag.m{border-color:var(--mu);color:var(--mu)}.vTag.a{background:var(--ac);border-color:var(--ac);color:#fff}.vTag.ok{background:#3f7d3a;border-color:#3f7d3a;color:#fff}
.vTags{display:flex;gap:6px;margin-top:6px;align-items:center;flex-wrap:wrap}
.vAv{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;color:#fff;font:600 15px var(--sf);border:2px solid var(--pp);box-shadow:0 0 0 1.2px var(--ik)}
.vSw{flex:none;width:50px;height:30px;border-radius:15px;background:#c9c1ae;position:relative;border:0;padding:0}.vSw::after{content:"";position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.3);transition:left .2s}
.vSw.on{background:var(--ac)}.vSw.on::after{left:23px}
.vCard{border:1px solid var(--ik);padding:12px;margin-bottom:10px}.vStats{display:flex;gap:16px;margin-top:10px;align-items:flex-end}.vStats b{font:600 20px var(--sf);display:block}
.vChips{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.vChips button{border:1px solid var(--ik);background:none;color:var(--ik);min-height:38px;padding:0 10px;font:600 14px var(--sf)}.vChips button.on{background:var(--ik);color:var(--pp)}
.vDet{position:relative}.vDet canvas{display:block;width:100%;height:min(46vh,380px);border-bottom:1px solid var(--ik)}
.vCdB{display:flex;gap:6px;flex:none}.vCdB .vB{min-height:40px;padding:0 10px;font-size:11.5px;letter-spacing:.08em;flex:none}
.vEmpty{padding:30px 10px;text-align:center;color:var(--mu)}
.vBand{display:flex;gap:12px;align-items:center;border:2px solid var(--ac);background:rgba(228,87,46,.07);padding:12px 14px;margin:0 0 12px;width:100%;color:var(--ik);text-align:left;font:inherit}
.vBand b{font:600 16px var(--sf);display:block}.vBand small{font-size:13px;color:var(--mu)}.vBand em{font:600 12px var(--sf);font-style:normal;letter-spacing:.1em;background:var(--ac);color:#fff;padding:9px 12px;margin-left:auto}
.vBand.d{border-color:var(--ik);background:var(--ik);color:var(--pp)}.vBand.d small{color:#d8d0bd}
#vipA{background:#2b2a26;color:#ece4d2;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:30px}
#vipA h2{font:600 34px/1.15 var(--sf);margin:8px 0 0}#vipA p{font-size:16px;line-height:1.45;color:#d8d0bd;max-width:320px;margin:18px auto 0}
#vipA .vB{max-width:340px;width:100%;margin-top:34px;flex:none}#vipA .vLater{background:none;border:0;color:#b3ab98;font:600 13px var(--sf);letter-spacing:.1em;min-height:44px;margin-top:8px}
#vipA svg.bg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
/* ===== Lot 5 · Sur la carte (B1 à B3) et Espace master (B4, B5), aux couleurs des planches ===== */
#vipSh{left:0!important;right:0!important;bottom:0!important;z-index:30;max-height:none!important;overflow:visible!important;box-shadow:none!important;border-top:1px solid var(--ik)!important;background:rgba(236,228,210,.996)!important;padding:24px 24px var(--bS)!important;font:500 14px var(--sf)!important;color:var(--mu)!important}
#vipSh .vLab{display:block;font:500 11px var(--sf);letter-spacing:.16em;text-transform:uppercase;color:var(--mu)}
#vipSh .vSegM,#vipSh .vSeg2{display:flex;height:36px;box-sizing:border-box;border:1px solid var(--ik);background:var(--pp)}
#vipSh .vSeg2{height:32px;margin-bottom:18px}
#vipSh .vSegM button,#vipSh .vSeg2 button{flex:1 1 0;display:grid!important;place-items:center;height:auto!important;min-height:0!important;padding:0!important;margin:0!important;border:0!important;border-left:1px solid var(--ln)!important;border-radius:0!important;background:none!important;color:var(--mu)!important;font:500 13px var(--sf)!important;letter-spacing:.08em;box-shadow:none}
#vipSh .vSeg2 button{font-size:11px!important;letter-spacing:.14em;text-transform:uppercase}
#vipSh .vSegM button:first-child,#vipSh .vSeg2 button:first-child{border-left:0!important}
#vipSh .vSegM button.on,#vipSh .vSeg2 button.on{color:var(--ik)!important;box-shadow:inset 0 0 0 2px var(--ik)!important}
#vipSh .vSegM i{display:block;width:12px;height:12px;box-sizing:border-box;border:1px solid var(--ik)}
#vipSh .vLn{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-top:18px;font:500 11px var(--sf);letter-spacing:.16em;text-transform:uppercase}
#vipSh .vLn span:first-child{color:var(--ik)}
#vipSh .vB{width:100%;height:48px;min-height:0!important;margin:18px 0 0;padding:0 12px;box-sizing:border-box;border:1px solid var(--ik)!important;background:var(--ik)!important;color:var(--pp)!important;font:500 12px var(--sf)!important;letter-spacing:.16em;text-transform:uppercase}
#vipSh .vB.o{background:transparent!important;color:var(--ik)!important}
#vipSh .vB:disabled{opacity:.35}
#vipSh .vBtns{display:flex;gap:12px;margin-top:18px}#vipSh .vBtns .vB{flex:1 1 0;margin:0}
#vipSh .vProg{position:absolute;left:0;right:0;top:-1px;height:2px;background:var(--ac);transform-origin:0 50%;transform:scaleX(0);transition:transform .5s linear}
#vipSh .vProg[hidden]{display:none}
#vipSh .vPr{display:flex;justify-content:space-between;align-items:flex-end}
/* la précision en grand, comme la distance en partie */
#vipSh .vPr b{display:block;font:600 52px/.9 var(--sf);letter-spacing:-.03em;color:var(--ik)}
#vipSh .vPr b small{margin-left:7px;font:500 19px var(--sf);letter-spacing:0;color:var(--mu)}
#vipSh .vTm{text-align:right}#vipSh .vTm b{font:500 14px var(--sf);letter-spacing:0;color:var(--mu)}
#vipSh .vBars{display:flex;gap:4px;justify-content:flex-end;margin-top:10px}
#vipSh .vBars i{display:block;width:8px;height:8px;border-radius:50%;background:var(--gr)}#vipSh .vBars i.on{background:var(--ok)}
#vipSh #vNoteIn{display:block;width:100%;height:50px;box-sizing:border-box;padding:0 18px;border:0;border-radius:18px;background:var(--cl);color:var(--ik);font:400 17px var(--sf);outline:none}
#vipSh #vNoteIn::placeholder{color:var(--mu);opacity:.6}
#vipSh .vOk{margin:0;font:600 22px/1.2 var(--sf);color:var(--ik)}#vipSh .vOk::before{content:"";display:inline-block;width:10px;height:10px;margin:0 9px 2px 0;border-radius:50%;background:var(--ok)}
#vipSh .vNote{margin:12px 0 0;font:400 14px/1.4 var(--sf);color:var(--mu)}
#vipSh .vMsg{margin:14px 0 0;font:400 14px/1.4 var(--sf);color:var(--ik)}
#vipOv{position:fixed;inset:0;z-index:3;pointer-events:none}
body:not(.vipEd) #vipOv{display:none}
#vipOv svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
#vipOv .vT{position:absolute;transform:translateY(-50%);height:26px;box-sizing:border-box;border-radius:13px;background:var(--cl);color:var(--ik);padding:0 11px;box-shadow:var(--om);display:flex;align-items:center;font:600 13px var(--sf);white-space:nowrap}
#vipOv .vT.l{transform:translate(-100%,-50%)}
#vipOv .vT.a{background:var(--ac);color:#fff}
#gMenu .vipB{position:relative}
#gMenu .vipB[data-n]:not([data-n=""])::after{content:attr(data-n);position:absolute;right:3px;top:3px;font:500 9px/1 var(--sf);color:var(--ac)}
#vipToast{top:calc(var(--tS) + 56px)!important}
#vipToast svg{display:none}#vipToast small{margin-top:2px;font-size:13px;color:var(--mu);opacity:1}
/* Espace master, Mes relevés */
#vipM{padding:0 var(--md) calc(36px + env(safe-area-inset-bottom)) var(--mg)!important;color:var(--mu)!important;font:500 14px var(--sf)!important}
#vipM .vTop{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:14px;min-height:0;padding:var(--tS) 24px 0;background:var(--pp);color:var(--mu);border:0!important}
#vipM .vTop button{width:44px;height:44px;min-width:0;min-height:0!important;flex:none;box-sizing:border-box;border:1px solid var(--ik)!important;background:var(--pp)!important;color:var(--mu)!important;display:grid;place-items:center;padding:0}
#vipM .vTop button svg{width:16px;height:16px;stroke-width:1.4}
#vipM .vTop b{flex:1;min-width:0;font:500 13px/1 var(--sf);letter-spacing:.22em;text-transform:uppercase;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#vipM .vTop small{flex:none;font:500 11px var(--sf);letter-spacing:.16em;text-transform:uppercase;color:var(--mu)}
#vipM .vTabs{position:static;display:flex;height:36px;box-sizing:border-box;border:1px solid var(--ik)!important;margin:24px 24px 0;background:var(--pp)}
#vipM .vTabs button{flex:1 1 0;min-height:0!important;height:auto;padding:0!important;border:0!important;border-left:1px solid var(--ln)!important;background:none!important;color:var(--mu)!important;font:500 11px var(--sf)!important;letter-spacing:.08em;text-transform:uppercase;box-shadow:none}
#vipM .vTabs button:first-child{border-left:0!important}
#vipM .vTabs button.on{color:var(--ik)!important;box-shadow:inset 0 0 0 2px var(--ik)!important}
#vipM .vTabs em{font-style:normal;color:var(--ac);background:none;padding:0;margin-left:6px;font-size:11px}
#vipM .vPad{padding:12px 24px 0}
#vipM .vLab{display:block;font:500 11px var(--sf);letter-spacing:.16em;text-transform:uppercase;color:var(--mu);margin-top:22px!important;padding-bottom:10px;border-bottom:1px solid var(--ik)}
#vipM .vRow{gap:14px;padding:14px 0;border:0!important;border-bottom:1px solid rgba(43,42,38,.3)!important;background:none!important;min-height:0}
#vipM .vRow b{font:500 14px var(--sf)!important;color:var(--ik)}
#vipM .vRow small{margin-top:4px;font:500 11px var(--sf);letter-spacing:.06em;color:var(--mu)}
#vipM .vRow>svg:last-child{flex:none;width:14px;height:14px;stroke-width:1.4;color:var(--mu)}
#vipM .vRow canvas{width:96px;height:72px;border:1px solid var(--ik)}
#vipM .vRow.vDone{opacity:.6}
#vipM .vSq{width:10px;height:10px;border-width:1px;vertical-align:0}
#vipM .vTag{font:500 10px var(--sf);letter-spacing:.1em;border:1px solid var(--ik);color:var(--ik);padding:2px 6px}
#vipM .vTag.m{border-color:var(--ln);color:var(--mu)}#vipM .vTag.a{background:none;border-color:var(--ac);color:var(--ac)}#vipM .vTag.ok{background:var(--ik);border-color:var(--ik);color:var(--pp)}
#vipM .vAv{width:30px!important;height:30px!important;font:500 13px var(--sf)!important;border:0;box-shadow:none}
#vipM .vSw{width:46px;height:26px;border-radius:0;background:transparent!important;border:1px solid var(--ik)!important;min-height:0!important}
#vipM .vSw::after{left:3px;top:3px;width:18px;height:18px;border-radius:0;background:var(--ln);box-shadow:none}
#vipM .vSw.on{background:var(--ik)!important}#vipM .vSw.on::after{left:23px;background:var(--pp)}
#vipM .vB,.vSheet .vB{min-height:44px!important;height:44px;font:500 12px var(--sf)!important;letter-spacing:.16em;padding:0 12px;border:1px solid var(--ik)!important;background:var(--ik)!important;color:var(--pp)!important}
#vipM .vB.o,.vSheet .vB.o{background:transparent!important;color:var(--ik)!important;flex:1}
#vipM .vB.ok{background:var(--ik)!important}
#vipM .vB.a,.vSheet .vB.a{background:var(--ac)!important;border-color:var(--ac)!important;color:var(--pp)!important}
#vipM .vB svg{display:none}
#vipM .vBtns,.vSheet .vBtns{gap:12px;margin-top:18px}
#vipM .vNums{margin-top:18px;border-top:1px solid var(--ik);border-bottom:1px solid var(--ik)}
#vipM .vNums div{border-left:1px solid var(--ln)}#vipM .vNums b{font:500 20px var(--sf);color:var(--ik);margin-top:4px}#vipM .vNums b.a{color:var(--ac)}
#vipM .vNums .vLab{margin-top:0!important;padding:0;border:0}
#vipM .vNote{font:400 14px/1.4 var(--sf);color:var(--mu)}
#vipM .vMsg{font:400 14px/1.4 var(--sf);color:var(--ik)}
#vipM .vEmpty{padding:30px 0;text-align:left;font:500 11px var(--sf);letter-spacing:.16em;text-transform:uppercase;color:var(--mu)}
#vipM .vDet canvas{height:min(44vh,360px);border-top:1px solid var(--ik);border-bottom:1px solid var(--ik);margin-top:18px}
#vipM input[type=search],#vipM label{border-radius:0}
#vipM .vCdB .vB{height:36px;min-height:0!important;font-size:11px!important;letter-spacing:.12em}
#vipM .vBand{border:1px solid var(--ik)!important;background:none!important;color:var(--ik)!important;padding:12px 14px!important}
#vipM .vBand svg{display:none}#vipM .vBand b{font:500 13px var(--sf)!important}#vipM .vBand small{color:var(--mu)!important;font:400 14px/1.4 var(--sf)!important}
.vSheet{box-shadow:none!important;border-top:1px solid var(--ik)!important;padding:24px 24px var(--bS)!important;font:500 14px var(--sf)}
.vSheet .vGrab{display:none}
.vSheet .vChips button{min-height:32px!important;height:32px;padding:0 10px;border:1px solid var(--ik)!important;background:none!important;color:var(--mu)!important;font:500 11px var(--sf)!important;letter-spacing:.08em;text-transform:uppercase}
.vSheet .vChips button.on{color:var(--ik)!important;box-shadow:inset 0 0 0 2px var(--ik)}
.vSheet .vIn{font:500 16px var(--sf);border-radius:0}
#vipA{background:var(--pp)!important;color:var(--mu)!important;display:flex!important;align-items:stretch!important;text-align:left!important;padding:var(--tS) var(--dS) var(--bS) var(--gS)!important}#vipA[hidden]{display:none!important}
#vipA svg.bg{position:static;flex:1 1 0;min-height:0;height:0;margin:0 0 24px}#vipA .vAIn{flex:none} /* les courbes gardent leur place au-dessus des mots */
#vipA .vLab{display:block;font:500 11px var(--sf);letter-spacing:.16em;text-transform:uppercase;color:var(--mu)}
#vipA h2{margin:12px 0 18px!important;font:500 28px/1.1 var(--sf)!important;color:var(--ik)!important;text-transform:none}
#vipA .vDbl{height:5px;box-sizing:border-box;border-top:1px solid var(--ik);border-bottom:1px solid var(--ik)}
#vipA p{margin:18px 0 0!important;max-width:none!important;font:400 15px/1.45 var(--sf)!important;color:var(--mu)!important}
#vipA .vB{display:flex;width:100%;max-width:none!important;height:48px;min-height:0!important;margin-top:24px!important;border:1px solid var(--ik)!important;background:var(--ik)!important;color:var(--pp)!important;font:500 12px var(--sf)!important;letter-spacing:.16em}
#vipA .vLater{display:block;width:100%;height:44px;min-height:0!important;margin-top:6px!important;border:0!important;background:none!important;color:var(--mu)!important;font:500 11px var(--sf)!important;letter-spacing:.16em;text-transform:uppercase}
#vipM .vRow small{letter-spacing:.02em;line-height:1.45}#vipM .vRow canvas+span b{letter-spacing:-.035em}#vipM .vRow b u{text-decoration:none;white-space:nowrap}
@media(max-width:350px){#vipM .vCand{flex-wrap:wrap}#vipM .vCand .vCdB{flex:1 0 100%;padding-left:44px;box-sizing:border-box}#vipM .vNums .vLab{letter-spacing:.02em}}

#vipM .vTop .vLab{border:0;padding:0;margin:0!important}
#vipM .vRow>svg:first-child{display:none}
.vSheet .vShT{display:block;font:500 13px/1 var(--sf);letter-spacing:.22em;text-transform:uppercase;color:var(--mu)}
.vSheet .vLab{display:block;font:500 11px var(--sf);letter-spacing:.16em;text-transform:uppercase;color:var(--mu)}
/* accueil : la ligne « relevés à valider » */
.hVip .vBand{display:flex;align-items:center;gap:12px;height:44px;box-sizing:border-box;margin:0;padding:0 14px!important;border:1px solid var(--ik)!important;background:var(--pp)!important;color:var(--ik)!important}
.hVip .vBand svg,.hVip .vBand small{display:none!important}
.hVip .vBand b{font:500 11px var(--sf)!important;letter-spacing:.16em;text-transform:uppercase}
.hVip .vBand em{background:none!important;color:var(--ac)!important;padding:0!important;font:500 11px var(--sf)!important;letter-spacing:.16em;text-transform:uppercase;margin-left:auto;flex:none}
/* 24 déc. · ces pages prennent le style du reste de l'app : blocs arrondis, un point et un mot pour l'état, initiales sur papier */
html:root body .hVip .vBand{width:auto;height:44px;padding:0 14px 0 18px!important;border:0!important;border-radius:22px!important;background:var(--bt)!important;box-shadow:var(--ob)!important;-webkit-tap-highlight-color:transparent}
html:root body .hVip .vBand b{font:500 15px var(--sf)!important;letter-spacing:0;text-transform:none}html:root body .hVip .vBand svg{display:block!important;color:var(--mu)}
#vipA h2{margin:10px 0 0!important;font:600 clamp(34px,10vw,40px)/1.05 var(--sf)!important}#vipA p{margin:14px 0 0!important;font:400 16px/1.45 var(--sf)!important}
#vipA .vLater{font:500 17px var(--sf)!important;letter-spacing:0;text-transform:none;color:var(--ik)!important}
#vipM .vTop.det b{font:600 17px/1.2 var(--sf);letter-spacing:0;text-transform:none;color:var(--ik)}#vipM .vTop.det small{font:500 13px var(--sf);letter-spacing:0;text-transform:none}
.vRep{margin:0 0 10px;padding:14px 18px;border-radius:22px;background:var(--cl);color:var(--ik)}.vRep b{display:block;font:600 16px/1.3 var(--sf)}.vRep small{display:block;margin-top:4px;font:400 15px/1.4 var(--sf);color:var(--mu)}
.vRep b::before,.vEt::before{content:"";display:inline-block;flex:none;width:8px;height:8px;box-sizing:border-box;margin-right:8px;border-radius:50%;background:var(--ac)}.vRep.ok b::before,.vEt.ok::before{background:var(--ok)}
.vEt{display:inline-flex;align-items:center;flex:none;font:500 14px var(--sf);color:var(--ik)}.vEt::before{background:none;border:1px solid var(--mu)}.vEt.ok::before,.vEt.no::before{border:0}.vEt.no::before{background:var(--ac)}
#vipM .vTags{gap:12px;font:500 13px var(--sf);color:var(--mu)}#vipM .vTags .a{color:var(--ac)}#vipM .vTags .vEt{font-size:13px}
#vipM .vRow canvas{border:0;border-radius:14px}#vipM .vDet{margin:18px 24px 6px}#vipM .vDet canvas{margin:0;border:0;border-radius:24px}
#vipM .vAv{background:var(--cl);color:var(--ik);font:600 14px var(--sf)!important}#vipM .vNm{font:600 17px var(--sf);color:var(--ik)}
#vipM .vNums div:first-child{padding-left:0;border-left:0}#vipM .vSq{border-radius:50%}
.vQ{margin:0;font:600 20px/1.3 var(--sf);color:var(--ik)}#vipM .vSheet .vNote{font:400 15px/1.4 var(--sf)}.vSheet .vShT{font:600 20px/1.3 var(--sf);letter-spacing:0;text-transform:none;color:var(--ik)}
#vipM .vSheet .vLab{margin-top:18px!important;padding:0;border:0}html:root body #vipM .vSheet .vB.a{background:var(--rg)!important;border-color:var(--rg)!important}
#vipM .vEmpty{font:400 15px var(--sf);letter-spacing:0;text-transform:none}
html:root body #vipSh .vSegM button{display:grid!important;color:var(--ik)!important}
@media (prefers-reduced-motion:reduce){#vipSh .vProg{transition:none}}
`;
let stylee=false;function style(){if(stylee)return;stylee=true;const s=document.createElement('style');s.textContent=css;document.head.appendChild(s);}
function el(id,tag='div',parent=document.body){let e=$(id);if(!e){e=document.createElement(tag);e.id=id;parent.appendChild(e);}return e;}
const errFr=e=>{const m=((e&&(e.code||''))+' '+(e&&e.message||'')).toLowerCase();
  if(/réservé aux vip|42501/.test(m))return tt("Ton compte n'est pas (ou plus) contributeur.");
  if(/précision/.test(m))return tt('Précision trop faible : refais la mesure à découvert.');
  if(/trop de relevés|53400/.test(m))return tt('Tu as déjà 30 relevés en attente de réponse.');
  if(/déjà traité|p0002/.test(m))return tt('Cette demande a déjà été traitée.');
  if(/réservé au master/.test(m))return tt('Réservé au master.');
  return tt("Ça n'a pas marché. Vérifie la connexion internet et réessaie.");};

/* ---------- B · Sur la carte (lot 5) : 1 l'édition, 2 la mire (GPS ou à la main), 3 le résultat ---------- */
/* H, réglé par la carte : golf, D, tees, curHole(), pos(), applique(), ouvrir(), fermer(), vue(q,m), proj(q), sol(X,Y), centre() */
let H=null,vRaf=0,tagAvant='';
export function brancher(h){H=h;style();memoriser(h.golf,h.D);
  const maj=()=>{document.body.classList.toggle('vipr',ON&&estVip(profilLocal()));badge();};
  addEventListener('tee:compte',maj);addEventListener('tee:mode',e=>{if(M&&e.detail!=='game')fermerSh();maj();});maj();
  setInterval(surveiller,window.__teeVipPoll||60000);surveiller();}
export function ouvrirReleve(){if(!H||!ON||!estVip(profilLocal()))return;mesure('drapeau');}
export function fermer(){fermerSh();}

// mesure GPS moyennée
let M=null;
function mesure(genre,c){const n=H.curHole();M={genre,c:c||H.tees[0],n,fixes:[],etat:'pret',t0:0,res:null,msg:'',ok:false,mode:'gps'};
  const tp=$('gTagP');if(tp&&!document.body.classList.contains('vipEd'))tagAvant=tp.textContent;H.ouvrir&&H.ouvrir();document.body.classList.add('vipEd');nomCroix(tt('Fermer'));dessin();cadrer();boucle();}
/* la caméra : le repère choisi (B1), la mesure (B2), l'ancien et le nouvel emplacement (B3) */
const repere=()=>pointActuel(H.D,M.n,M.genre,M.genre==='drapeau'?'':M.c);
function cadrer(){if(!M||!H.vue)return;if(M.etat==='fin'&&M.res){const a=repere(),b=M.res.p,d=Math.hypot(b[0]-a[0],b[1]-a[1]);H.vue([(a[0]+b[0])/2,(a[1]+b[1])/2],Math.max(60,d*2.6));}
  else if(M.etat==='mesure'||M.etat==='main')H.vue(M.fixes.length>=2&&M.mode==='gps'?moyenne(M.fixes).p:repere(),M.mode==='main'?50:70);
  else if(M.etat==='pret')H.vue(repere(),M.genre==='drapeau'?90:110);}
function moyenne(fx){let sw=0,x=0,z=0;for(const f of fx){const w=1/Math.max(f.acc,1)**2;sw+=w;x+=f.p[0]*w;z+=f.p[1]*w;}x/=sw;z/=sw;
  const rms=Math.sqrt(fx.reduce((t,f)=>t+(f.p[0]-x)**2+(f.p[1]-z)**2,0)/fx.length);const acc=[...fx.map(f=>f.acc)].sort((a,b)=>a-b),med=acc[acc.length>>1];
  return {p:[x,z],prec:Math.round(Math.max(rms,med/2,0.5)*10)/10,nb:fx.length};}
let watch=null,tick=null;
function stopGps(){if(watch!=null){window.TeeGeo&&window.TeeGeo.arreter(watch);watch=null;}clearInterval(tick);tick=null;}
// positions simulées : navigateur de test seulement. L'app iPhone est servie depuis « localhost » elle aussi : jamais de simulation dedans.
const natif=()=>!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
const demoOk=()=>!natif()&&(!!window.__teeMock||/^(localhost|127\.|$)/.test(location.hostname)||location.protocol==='file:');
// B2 : la caméra descend sur le repère ; GPS : la mire suit la position moyenne pendant 20 s
function lancer(){M.fixes=[];M.etat='mesure';M.t0=Date.now();M.msg='';M.res=null;M.demo=false;M.mode='gps';M.gpsKo=M.refus=false;
  const D=H.D;M.vu=false;
  const ajout=(lon,lat,acc)=>{M.gpsKo=false;M.fixes.push({p:loc(D,lon,lat),acc:acc||10});};
  // GPS d'iOS dans l'app iPhone, du navigateur ailleurs (window.TeeGeo, défini dans index.html)
  if(window.TeeGeo)watch=window.TeeGeo.suivre(p=>{if(p.coords.accuracy<=30)ajout(p.coords.longitude,p.coords.latitude,p.coords.accuracy);},e=>{if(!M)return;M.gpsKo=true;M.refus=!!e&&e.code===1;},{enableHighAccuracy:true,maximumAge:0,timeout:30000});
  else M.gpsKo=true;
  tick=setInterval(()=>{const t=Date.now()-M.t0;
    // GPS refusé (navigateur de test seulement) : positions simulées près du repère
    if((M.gpsKo||(t>4000&&!M.fixes.length))&&demoOk()){M.demo=true;const a0=pointActuel(D,M.n,M.genre,M.c);const base=M.demoBase||(M.demoBase=[a0[0]+5,a0[1]-4]);const g=()=>(Math.random()-.5)*5;M.fixes.push({p:[base[0]+g(),base[1]+g()],acc:4+Math.random()*2});}
    if(t>=DUREE||(M.refus&&!M.demo))finir();else majMesure();},500); // position refusée : on le dit tout de suite, sans attendre les 20 s
  dessin();cadrer();}
// À la main (master) : la mire reste au centre, la carte glisse dessous
function main(msg=''){stopGps();M.mode='main';M.etat='main';M.msg=msg;dessin();cadrer();}
// loin du golf, la mesure n'a pas de sens (la fiche annonçait « 9752913 m ») : on le dit ; le master, lui, peut poser le repère à la main
const troploin=p=>{const a=repere();return Math.hypot(p[0]-a[0],p[1]-a[1])>LOIN;};
function dehors(){stopGps();M.fixes=[];M.res=null;if(estMaster(profilLocal())){main(tt('Tu es trop loin du trou : pose le repère à la main.'));return;}
  M.etat='pret';M.msg=tt('Tu es trop loin du trou. Va sur place, puis réessaie.');dessin();cadrer();}
function poserIci(){if(M.mode==='main'){const c=H.centre(),p=H.sol(c[0],c[1]);if(!p)return;M.res={p,prec:0.5,nb:0,main:true};M.etat='fin';M.msg='';M.t0=M.t0||Date.now();dessin();cadrer();return;}finir();}
function finir(){stopGps();if(M.fixes.length<3){M.etat='pret';M.msg=M.gpsKo?tt('GPS indisponible : autorise la localisation pour Tee Line, puis réessaie.'):tt('Pas assez de positions GPS. Mets-toi à découvert et réessaie.');dessin();cadrer();return;}
  M.res=moyenne(M.fixes);if(troploin(M.res.p)){dehors();return;}M.etat='fin';if(M.res.prec>MAXP)M.msg=tt('Précision trop faible (±{0} m) : il faut ±{1} m au plus. Refais la mesure à découvert, téléphone immobile.',fr(M.res.prec),MAXP);dessin();cadrer();}
const barres=p=>{const n=p==null?0:p<=2?4:p<=3.5?3:p<=5?2:p<=8?1:0;return [1,2,3,4].map(i=>`<i class="${i<=n?'on':''}"></i>`).join('');};
function majMesure(){const t=Math.min(1,(Date.now()-M.t0)/DUREE),pr=$('vProg');if(pr)pr.style.transform=`scaleX(${t.toFixed(3)})`;
  const s=$('vSec');if(s)s.textContent=Math.max(0,Math.ceil((DUREE-(Date.now()-M.t0))/1000))+' s';
  const st=$('vPose');if(st)st.disabled=Date.now()-M.t0<10000||M.fixes.length<3;
  if(M.fixes.length>=2){const m=moyenne(M.fixes);if(troploin(m.p)){dehors();return;}if(!M.vu){M.vu=true;H.vue&&H.vue(m.p,70);}const p=$('vPrec');if(p)p.innerHTML=`±${fr(m.prec)}<small>m</small>`;const b=$('vBars');if(b)b.innerHTML=barres(m.prec);}}
const nomCroix=s=>$('bOpt')?.setAttribute('aria-label',s); // pendant l'Édition, « ··· » est une croix : VoiceOver lit « Fermer »
const posé=()=>{const r=lireCache(H.golf).find(s=>s.trou===M.n&&s.genre===M.genre&&(M.genre==='drapeau'||s.couleur===M.c));return r&&r.maj?tt('Posé {0}',quand(r.maj)):'';};
function dessin(){style();const sh=el('vipSh');sh.hidden=false;const p=profilLocal(),master=estMaster(p);
  const tp=$('gTagP');if(tp)tp.textContent=M.etat==='pret'?tt('Édition'):M.genre==='drapeau'?tt('Drapeau'):tt('Départ');
  // le message se lit en haut, comme tous ceux de la partie ; le panneau ne garde que les boutons
  const ms=el('vipMsg');if(!ms.dataset.r){ms.dataset.r=1;ms.setAttribute('role','status');}if(M.msg){ms.textContent=M.msg.replace(/(\d) m\b/g,'$1\u00a0m');ms.classList.remove('out');ms.hidden=false;}else if(!ms.textContent)ms.hidden=true;else teeEfface(ms);let h='';
  if(M.etat==='envoye'){
    h=`<p class="vOk">${master?tt('Appliqué'):tt('Envoyé')}</p>${master?'':`<p class="vNote">${tt('Réponse dans Mes relevés.')}</p>`}
      <button class="vB" id="vFin" type="button">${tt('Retour à la partie')}</button>`;
  }else if(M.etat==='fin'&&M.res){const bad=M.res.prec>MAXP;
    h=`${bad?'':`<input id="vNoteIn" maxlength="200" placeholder="${tt('Une note, si tu veux')}" aria-label="${tt('Note')}" value="${esc(M.note||'')}">`}
      <div class="vBtns"><button class="vB o" id="vRe" type="button">${tt('Refaire')}</button>${bad?'':`<button class="vB" id="vSend" type="button">${master?tt('Appliquer'):tt('Envoyer')}</button>`}</div>`;
  }else if(M.etat==='mesure'||M.etat==='main'){const gps=M.mode==='gps';
    h=`<i class="vProg" id="vProg"${gps?'':' hidden'}></i>
      ${master?`<div class="vSeg2" role="group" aria-label="${tt('Mesure')}">${[['gps','GPS'],['main',tt('À la main')]].map(([k,l])=>`<button type="button" data-m="${k}" class="${M.mode===k?'on':''}" aria-pressed="${M.mode===k}">${l}</button>`).join('')}</div>`:''}
      ${gps?`<div class="vPr"><div><b id="vPrec" aria-label="${tt('Précision')}">–</b></div><div class="vTm"><b id="vSec">${Math.max(0,Math.ceil((DUREE-(Date.now()-M.t0))/1000))} s</b><span class="vBars" id="vBars">${barres(M.fixes.length>=2?moyenne(M.fixes).prec:null)}</span></div></div>`:''}
      <button class="vB${gps?' o':''}" id="vPose" type="button"${gps?' disabled':''}>${tt('Poser ici')}</button>
      ${M.demo&&gps?`<p class="vNote">${tt('Démo : positions simulées.')}</p>`:''}`;
  }else{
    h=`<div class="vSegM" role="group" aria-label="${tt('Repère')}">${[['drapeau','']].concat(H.tees.map(c=>['depart',c])).map(([g,c])=>`<button type="button" data-g="${g}" data-c="${c}" class="${M.genre===g&&(g==='drapeau'||M.c===c)?'on':''}" aria-label="${g==='drapeau'?tt('Drapeau'):tt('Départ {0}',TEEN[c])}">${g==='drapeau'?DRP:`<i style="background:${TEEC[c]}"></i>`}</button>`).join('')}</div>
      <div class="vLn"><span>${M.genre==='drapeau'?tt('Drapeau'):tt('Départ {0}',TEEN[M.c])}</span><span>${posé()}</span></div>
      <button class="vB vGo" id="vGo" type="button">${M.genre==='drapeau'?tt('Placer le drapeau'):tt('Placer le départ')}</button>`;}
  sh.innerHTML=h;
  const on=(id,f)=>{const e=$(id);if(e)e.onclick=f;};
  sh.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{M.genre=b.dataset.g;if(b.dataset.c)M.c=b.dataset.c;M.msg='';dessin();cadrer();});
  sh.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{if(b.dataset.m===M.mode)return;if(b.dataset.m==='main')main();else lancer();});
  on('vFin',fermerSh);on('vGo',lancer);on('vPose',poserIci);on('vRe',()=>{M.etat='pret';M.res=null;M.msg='';dessin();cadrer();});
  on('vSend',envoyer);}
function fermerSh(){stopGps();cancelAnimationFrame(vRaf);const sh=$('vipSh');if(sh)sh.hidden=true;const ms=$('vipMsg');if(ms)teeEfface(ms);const ov=$('vipOv');if(ov)ov.innerHTML='';
  const ouv=!!M;M=null;document.body.classList.remove('vipEd');if(ouv){nomCroix(tt('Menu de la partie'));if(H.fermer)H.fermer();}const tp=$('gTagP');if(tp&&tagAvant)tp.textContent=tagAvant;}
// par-dessus la carte : les repères du trou (B1), la mire et sa précision (B2), l'ancien et le nouvel emplacement (B3)
function boucle(){cancelAnimationFrame(vRaf);const go=()=>{if(!M)return;vOv();vRaf=requestAnimationFrame(go);};go();}
function vOv(){const ov=el('vipOv');if(!M||!H.proj){ov.innerHTML='';return;}
  const D=H.D,n=M.n,P=q=>H.proj(q),f=v=>v.toFixed(1);let s='',t='';
  const ppm=(()=>{const a=pointActuel(D,n,M.genre,M.c),b=[a[0]+10,a[1]];const A=P(a),B=P(b);return Math.hypot(B[0]-A[0],B[1]-A[1])/10;})();
  const tag=(x,y,txt,cls)=>`<div class="vT ${cls||''}" style="left:${f(x)}px;top:${f(y)}px">${txt}</div>`;
  const mire=(x,y,r)=>`<circle cx="${f(x)}" cy="${f(y)}" r="${Math.max(10,r)}" fill="rgba(236,228,210,.35)" stroke="#2b2a26" stroke-width="1.2"${r>10?' stroke-dasharray="3 3"':''}/>`+
    `<path d="M${f(x-22)} ${f(y)}H${f(x-6)}M${f(x+6)} ${f(y)}H${f(x+22)}M${f(x)} ${f(y-22)}V${f(y-6)}M${f(x)} ${f(y+6)}V${f(y+22)}" stroke="#2b2a26" stroke-width="1.5"/><circle cx="${f(x)}" cy="${f(y)}" r="2.2" fill="#2b2a26"/>`;
  if(M.etat==='pret'){
    for(const c of H.tees){const q=pointActuel(D,n,'depart',c);if(!q)continue;const [x,y]=P(q);s+=`<circle cx="${f(x)}" cy="${f(y)}" r="6" fill="${TEEC[c]}" stroke="#2b2a26" stroke-width="1.4"/>`;
      if(M.genre==='depart'&&M.c===c)s+=`<rect x="${f(x-14)}" y="${f(y-14)}" width="28" height="28" fill="none" stroke="#2b2a26" stroke-width="1.5"/>`;}
    const [fx,fy]=P(pointActuel(D,n,'drapeau')),k=innerHeight/852; // le drapeau de la carte grandit avec la hauteur de l'écran, son cadre aussi
    if(M.genre==='drapeau')s+=`<rect x="${f(fx-16*k)}" y="${f(fy-58*k)}" width="${f(50*k)}" height="${f(72*k)}" fill="none" stroke="#2b2a26" stroke-width="1.5"/>`;}
  else if(M.etat==='mesure'||M.etat==='main'){
    if(M.mode==='main'){const c=H.centre();s+=mire(c[0],c[1],0);}
    else if(M.fixes.length>=2){const m=moyenne(M.fixes),[x,y]=P(m.p);s+=mire(x,y,m.prec*ppm);}}
  else if(M.etat==='fin'&&M.res){const a=pointActuel(D,n,M.genre,M.c),A=P(a),B=P(M.res.p),d=Math.hypot(M.res.p[0]-a[0],M.res.p[1]-a[1]);
    s+=`<circle cx="${f(A[0])}" cy="${f(A[1])}" r="7" fill="none" stroke="#6b665a" stroke-width="1.2" stroke-dasharray="2 3"/>`;
    if(d>=1)s+=`<line x1="${f(A[0])}" y1="${f(A[1])}" x2="${f(B[0])}" y2="${f(B[1])}" stroke="#e4572e" stroke-width="1.4" stroke-dasharray="3 3"/>`;
    if(!M.res.main)s+=`<circle cx="${f(B[0])}" cy="${f(B[1])}" r="${f(Math.max(8,M.res.prec*ppm))}" fill="none" stroke="#2b2a26" stroke-width="1" stroke-dasharray="2 3"/>`;
    s+=M.genre==='drapeau'?`<path d="M${f(B[0])} ${f(B[1])}V${f(B[1]-26)}" stroke="#2b2a26" stroke-width="1.4"/><rect x="${f(B[0])}" y="${f(B[1]-26)}" width="16" height="11" fill="#e4572e" stroke="#2b2a26" stroke-width=".9"/><circle cx="${f(B[0])}" cy="${f(B[1])}" r="3" fill="#2b2a26"/>`
      :`<circle cx="${f(B[0])}" cy="${f(B[1])}" r="7" fill="${TEEC[M.c]}" stroke="#2b2a26" stroke-width="1.6"/>`;
    const dr=B[0]>=A[0];t+=tag(dr?A[0]-16:A[0]+16,A[1],`${Math.round(d)} m`,'a'+(dr?' l':''));if(!M.res.main)t+=tag(dr?B[0]+16:B[0]-16,B[1]+12,`±${fr(M.res.prec)} m`,dr?'':'l');}
  ov.innerHTML=`<svg aria-hidden="true">${s}</svg>${t}`;}

async function envoyer(){const b=$('vSend');if(!b||!M.res)return;b.disabled=true;M.note=($('vNoteIn')?.value||'').trim();
  const D=H.D,anc=pointActuel(D,M.n,M.genre,M.c),[lon,lat]=ll(D,...M.res.p),[alon,alat]=ll(D,...anc);
  try{const c=await client();const {data,error}=await c.rpc('proposer_releve',{p_parcours:H.golf,p_trou:M.n,p_genre:M.genre,p_couleur:M.genre==='drapeau'?'':M.c,p_lat:lat,p_lon:lon,p_ancien_lat:alat,p_ancien_lon:alon,p_precision:M.res.prec,p_duree:Math.round((Date.now()-M.t0)/1000),p_nb:M.res.nb,p_note:M.note});
    if(error)throw error;
    if(data&&data.statut==='valide'){const r={trou:M.n,genre:M.genre,couleur:M.genre==='drapeau'?'':M.c,lat,lon};cacheUn(H.golf,r);appliquer(D,[r]);H.applique();}
    M.etat='envoye';M.msg='';dessin();}
  catch(e){M.msg=errFr(e);M.ok=false;dessin();}}

/* ---------- prévenu : pastille, bandeau en partie (master) ---------- */
let nbAtt=0,vuMax=0;
async function compterAttente(){if(!ON||!estMaster(profilLocal()))return null;try{const c=await client();const {data}=await c.from('releves').select('id,trou,genre,couleur,precision_m,cree_le,profils(pseudo)').eq('statut','attente').order('cree_le',{ascending:false}).limit(100);return data||[];}catch(e){return null;}}
async function surveiller(){const l=await compterAttente();if(!l)return;nbAtt=l.length;badge();
  const top=l[0];const id=top?+top.id:0;
  if(top&&vuMax&&id>vuMax&&document.body.classList.contains('game')){const t=el('vipToast','button');t.hidden=false;
    t.innerHTML=`${geo(22,'var(--ac)')}<span><b>${esc(top.profils?.pseudo||tt('Un contributeur'))}</b> ${top.genre==='drapeau'?tt('propose le drapeau du trou {0}',top.trou):tt('propose le départ {0} du trou {1}',TEEN[top.couleur],top.trou)}<small>${tt('±{0} m · touche pour valider',fr(top.precision_m))}</small></span>`;
    t.classList.remove('out');t.onclick=()=>{teeEfface(t);ouvrirMaster();};setTimeout(()=>teeEfface(t),9000);}
  vuMax=Math.max(vuMax,id)||-1;}
function badge(){const b=document.querySelector('#gMenu .vipB');if(b)b.dataset.n=nbAtt&&estMaster(profilLocal())?nbAtt:'';}

/* ---------- accueil : bandeau master (à valider) ou contributeur (réponses) ---------- */
export async function bandeau(box){if(!box)return;style();const p=profilLocal();box.innerHTML='';if(!ON||!p)return;
  try{if(estMaster(p)){const l=await compterAttente();if(!l||!l.length)return;
      box.innerHTML=`<button class="vBand"><span><b>${ttn(l.length,'{n} relevé à valider','{n} relevés à valider')}</b></span>${ic('chev',16,2)}</button>`;
      box.firstChild.onclick=()=>ouvrirMaster();}
    else if(p.vip){const c=await client();const {data}=await c.from('releves').select('id,trou,genre,couleur,statut,vu_le').eq('auteur',p.id).order('cree_le',{ascending:false}).limit(50);
      const n=(data||[]).filter(r=>r.statut!=='attente'&&!r.vu_le);if(!n.length)return;const v=n.filter(r=>r.statut==='valide').length,rf=n.length-v;
      box.innerHTML=`<button class="vBand"><span><b>${[v?ttn(v,'{n} relevé validé','{n} relevés validés'):'',rf?ttn(rf,'{n} refusé','{n} refusés'):''].filter(Boolean).join(', ')}</b></span>${ic('chev',16,2)}</button>`;
      box.firstChild.onclick=()=>ouvrirMesReleves();}}catch(e){}}

/* ---------- annonce au joueur nommé VIP (une seule fois) ---------- */
export function annonce(){const p=profilLocal();if(!p||!p.vip||document.body.classList.contains('game'))return;
  let vu=null;try{vu=localStorage.getItem('tee.vip.annonce');}catch(e){}if(vu===p.id)return;style();
  const a=el('vipA');a.hidden=false;
  a.innerHTML=`<svg class="bg" viewBox="0 130 393 340" aria-hidden="true">${[30,70,115,150].map(r=>`<ellipse cx="196" cy="300" rx="${r*1.2}" ry="${r*.85}" transform="rotate(-14 196 300)" fill="none" stroke="rgba(43,42,38,.14)" stroke-width="1"/>`).join('')}<path d="M196 276 214 308H178z" fill="none" stroke="#e4572e" stroke-width="1.4" stroke-linejoin="round"/><circle cx="196" cy="298" r="3.4" fill="#e4572e"/></svg>
   <div class="vAIn"><span class="vLab">${tt('Nouveau statut')}</span><h2>${tt('Contributeur')}</h2>
   <p>${tt('Drapeaux et départs du jour : menu « ··· », Édition.')}</p>
   <button class="vB" id="vACarte" type="button">${tt('Profil')}</button><button class="vLater" id="vALater" type="button">${tt('Plus tard')}</button></div>`;
  const fin=()=>{try{localStorage.setItem('tee.vip.annonce',p.id);}catch(e){}a.hidden=true;};
  $('vALater').onclick=fin;$('vACarte').onclick=()=>{fin();document.querySelector('.profB')?.click();};}
addEventListener('tee:compte',()=>setTimeout(annonce,300));
for(const ev of ['tee:compte','tee:vip'])addEventListener(ev,()=>{const b=$('pickVip'),pk=$('pick');if(b&&pk&&!pk.hidden)bandeau(b);});
addEventListener('tee:mode',e=>{if(e.detail!=='game')setTimeout(annonce,300);});

/* ---------- espace master : demandes, contributeurs, comptes ---------- */
let MS={tab:'dem',vue:'att',list:[],det:null,ref:null,comptes:[],retours:[],nbRet:0,cand:[],nbCand:0,q:'',msg:'',busy:false,conf:null};
const av=(nom,s=36)=>`<span class="vAv" style="width:${s}px;height:${s}px;font-size:${Math.round(s*.42)}px;">${esc((nom||'?')[0].toUpperCase())}</span>`;
// d'où l'on vient : ouvertes depuis le Profil, ces deux pages y ramènent ; depuis l'accueil ou une partie, elles rendent l'écran de dessous
let dela=null;
function quitter(m){const f=dela;dela=null;if(f)f();m.hidden=true;dispatchEvent(new CustomEvent('tee:vip'));}
export async function ouvrirMaster(o={}){dela=o.retour||null;style();const m=el('vipM');m.hidden=false;if(o.retours)MS.tab='ret';if(o.joueurs){MS.tab='cpt';MS.q='';}if(o.nbRet!=null)MS.nbRet=o.nbRet;if(o.nbCand!=null)MS.nbCand=o.nbCand;MS.det=null;MS.ref=null;MS.msg='';MS.conf=null;await charger();}
async function charger(){MS.busy=true;dm();const c=await client();
  try{if(MS.tab==='dem'){const {data,error}=await c.from('releves').select('*,profils(pseudo)').order('cree_le',{ascending:false}).limit(200);if(error)throw error;MS.list=data||[];nbAtt=MS.list.filter(r=>r.statut==='attente').length;badge();}
    else if(MS.tab==='ret'){const {data,error}=await c.from('retours').select('id,texte,contexte,cree_le,lu_le,profils(pseudo)').order('cree_le',{ascending:false}).limit(200);if(error)throw error;MS.retours=data||[];
      const nl=MS.retours.filter(r=>!r.lu_le);MS.nbRet=0;if(nl.length){await c.from('retours').update({lu_le:new Date().toISOString()}).in('id',nl.map(r=>r.id));nl.forEach(r=>r.neuf=true);}}
    else{const {data,error}=await c.rpc('comptes_master',{p_q:MS.tab==='cpt'?MS.q:''});if(error)throw error;MS.comptes=data||[];
      try{const r=await c.from('candidatures').select('auteur,cree_le,profils(pseudo,cree_le)').eq('statut','attente').order('cree_le',{ascending:false}).limit(50);if(!r.error){MS.cand=r.data||[];MS.nbCand=MS.cand.length;}}catch(e){}}}
  catch(e){MS.msg=errFr(e);}MS.busy=false;dm();}
function dm(){const m=$('vipM');if(!m||m.hidden)return;const att=MS.list.filter(r=>r.statut==='attente');
  if(MS.det){return detail();}
  let h=`<div class="vTop"><button id="vMX" aria-label="${tt('Retour')}">${ic('back',22)}</button><b>${tt('Espace master')}</b></div>
  <div class="vTabs">${[['dem',tt('Demandes'),att.length],['ret',tt('Retours'),MS.nbRet],['cpt',tt('Joueurs'),MS.nbCand]].map(([k,l,n])=>`<button data-t="${k}" class="${MS.tab===k?'on':''}">${l}${n?`<em>${n}</em>`:''}</button>`).join('')}</div><div class="vPad">`;
  if(MS.msg)h+=`<p class="vMsg">${esc(MS.msg)}</p>`;
  if(MS.tab==='dem'){const tr=MS.list.filter(r=>r.statut!=='attente');
    const rowR=r=>    `<button class="vRow${r.statut!=='attente'?' vDone':''}" data-r="${r.id}"><canvas data-c="${r.id}"></canvas><span style="flex:1;min-width:0"><b>${r.genre==='depart'?`<i class="vSq" style="background:${TEEC[r.couleur]}"></i>`:''}${esc(quoi(r))} · <u>${tt('Trou')} ${r.trou}</u></b>
      <small>${esc(r.profils?.pseudo||'?')} · ${esc(nomParcours(r.parcours))} · ${quand(r.cree_le)}</small>
      <span class="vTags"><span>${r.ancien_lat!=null?Math.round(dist(r))+' m':tt('nouveau')}</span><span class="${r.precision_m>ALERTE?'a':''}">±${fr(r.precision_m)} m</span>${r.statut==='attente'?'':etat(r)}</span></span>${ic('chev',18)}</button>`;
    h+=att.length?att.map(rowR).join(''):`<p class="vEmpty">${MS.busy?tt('Chargement…'):tt('Aucune demande en attente.')}</p>`;
    if(tr.length)h+=`<p class="vLab" style="margin-top:18px">${tt('Traitées')}</p>${tr.map(rowR).join('')}`;
}
  else if(MS.tab==='ret'){h+=MS.retours.map(r=>`<div class="vRow vRet"><span style="flex:1;min-width:0"><b>${esc(r.profils?.pseudo||tt('Un joueur'))}${r.neuf?' <i class="vNew"></i>':''}</b><small>${quand(r.cree_le)}${r.contexte?' · '+esc(r.contexte):''}</small><p>${esc(r.texte)}</p></span></div>`).join('')||`<p class="vEmpty">${MS.busy?tt('Chargement…'):tt('Aucun retour pour l’instant.')}</p>`;}
  else{h+=`<label style="display:flex;align-items:center;gap:10px;border:1px solid var(--ik);padding:0 12px;min-height:46px">${ic('search',18,2.2)}<input id="vQ" type="search" placeholder="${tt('Rechercher un pseudo')}" value="${esc(MS.q)}" style="flex:1;border:0;background:none;color:var(--ik);font:16px var(--sf);min-height:44px;outline:none"></label>`;
    // candidatures « Devenir contributeur » : en tête (et pas répétées plus bas), accepter = statut VIP
    const cd=MS.q?[]:MS.cand,enC=new Set(cd.map(x=>x.auteur));
    const vip=MS.comptes.filter(x=>x.contributeur),aut=MS.comptes.filter(x=>!x.contributeur&&!enC.has(x.id));
    if(cd.length)h+=`<p class="vLab" style="margin-top:14px">${tt('Candidatures')}</p>${cd.map(x=>{const k=MS.comptes.find(y=>y.id===x.auteur);
      return `<div class="vRow vCand">${av(x.profils?.pseudo)}<span style="flex:1;min-width:0"><b>${esc(x.profils?.pseudo||tt('Sans pseudo'))}</b><small>${[k?ttn(k.parties,'{n} partie','{n} parties'):'',quand(x.cree_le)].filter(Boolean).join(' · ')}</small></span>
      <span class="vCdB"><button class="vB o" data-cno="${esc(x.auteur)}">${tt('Refuser')}</button><button class="vB" data-cok="${esc(x.auteur)}">${tt('Accepter')}</button></span></div>`;}).join('')}`;
    const row=x=>`<div class="vRow">${av(x.pseudo)}<span style="flex:1;min-width:0"><b>${esc(x.pseudo||tt('Sans pseudo'))}</b><small>${x.contributeur?ttn(x.valides,'{n} validé','{n} validés')+(x.refuses?' · '+ttn(x.refuses,'{n} refusé','{n} refusés'):'')+(x.prec_moy!=null?' · ±'+fr(x.prec_moy)+'\u00a0m':''):(x.type_compte==='master'?'Master':tt('Membre'))+' · '+ttn(x.parties,'{n} partie','{n} parties')}</small></span>
      ${x.type_compte==='master'?'':`<button class="vSw${x.contributeur?' on':''}" data-sw="${x.id}" role="switch" aria-checked="${x.contributeur}" aria-label="${tt('Contributeur :')} ${esc(x.pseudo||'')}"></button>`}</div>`;
    h+=(vip.length?`<p class="vLab" style="margin-top:14px">${tt('Contributeurs')}</p>${vip.map(row).join('')}`:'')+`<p class="vLab" style="margin-top:14px">${MS.q?tt('Résultats'):tt('Tous les comptes')}</p>`+(aut.map(row).join('')||`<p class="vEmpty">${MS.busy?tt('Chargement…'):tt('Aucun compte trouvé.')}</p>`);}
  h+='</div>';
  if(MS.conf){const x=MS.comptes.find(y=>y.id===MS.conf.id);const on=MS.conf.on;
    h+=`<div style="position:fixed;inset:0;background:rgba(43,42,38,.35);z-index:4" id="vCfV"></div><div class="vSheet" style="z-index:5"><div class="vGrab"></div>
      <div><p class="vQ">${on?tt('Nommer contributeur'):tt('Retirer le statut de contributeur')}</p>
      <p class="vNote" style="margin-top:6px">${on?`<b>${esc(x?.pseudo||'')}</b> ${tt('pourra proposer des départs et des drapeaux du jour. Rien ne change sur la carte tant que tu n’as pas validé.')}`:`<b>${esc(x?.pseudo||'')}</b> ${tt('ne pourra plus proposer de relevés. Ses relevés déjà validés restent sur la carte.')}`}</p></div>
      <div class="vBtns"><button class="vB o" id="vCfNo">${tt('Annuler')}</button><button class="vB${on?'':' a'}" id="vCfOk">${on?tt('Délivrer le statut'):tt('Retirer le statut')}</button></div></div>`;}
  m.innerHTML=h;m.scrollTop=MS.keep||0;MS.keep=0;
  const on=(id,f)=>{const e=$(id);if(e)e.onclick=f;};
  on('vMX',()=>quitter(m));
  m.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{MS.tab=b.dataset.t;MS.msg='';charger();});
  m.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{MS.vue=b.dataset.v;dm();});
  m.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{MS.det=MS.list.find(r=>String(r.id)===b.dataset.r);MS.msg='';MS.keep=0;detail();});
  m.querySelectorAll('[data-off]').forEach(b=>b.onclick=()=>{MS.conf={id:b.dataset.off,on:false};dm();});
  m.querySelectorAll('[data-sw]').forEach(b=>b.onclick=()=>{MS.conf={id:b.dataset.sw,on:!b.classList.contains('on')};MS.keep=m.scrollTop;dm();});
  m.querySelectorAll('[data-cok],[data-cno]').forEach(b=>b.onclick=async()=>{const ok=!!b.dataset.cok,id=b.dataset.cok||b.dataset.cno;
    b.parentElement.querySelectorAll('button').forEach(x=>x.disabled=true);MS.keep=m.scrollTop;
    try{const c=await client();const {error}=await c.rpc('decider_candidature',{p_joueur:id,p_ok:ok});if(error)throw error;await charger();}catch(e){MS.msg=errFr(e);dm();}});
  on('vToCpt',()=>{MS.tab='cpt';charger();});on('vCfV',()=>{MS.conf=null;dm();});on('vCfNo',()=>{MS.conf=null;dm();});
  on('vCfOk',async()=>{const {id,on:v}=MS.conf;$('vCfOk').disabled=true;try{const c=await client();const {error}=await c.rpc('donner_statut',{p_joueur:id,p_vip:v});if(error)throw error;MS.conf=null;await charger();}catch(e){MS.conf=null;MS.msg=errFr(e);dm();}});
  const q=$('vQ');if(q){let t;q.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{MS.q=q.value.trim();charger().then(()=>{const n=$('vQ');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length);}});},350);};}
  // vignettes : la carte du parcours est chargée à la demande
  m.querySelectorAll('canvas[data-c]').forEach(cv=>{const r=MS.list.find(x=>String(x.id)===cv.dataset.c);vignette(cv,r,{min:34,marge:10});});}
const dist=r=>{const D=datas[r.parcours]||{proj:{mx:80759,my:110574}};return Math.hypot((r.lon-r.ancien_lon)*D.proj.mx,(r.lat-r.ancien_lat)*D.proj.my);};
async function vignette(cv,r,o){if(!r)return;let D=null;try{D=await donnees(r.parcours);}catch(e){}if(!D)return carte(cv,null);
  const neu=loc(D,r.lon,r.lat),anc=r.ancien_lat!=null?loc(D,r.ancien_lon,r.ancien_lat):null;
  carte(cv,D,r.trou,[anc&&{t:'ancien',p:anc,genre:r.genre,c:r.couleur,lab:o.lab?tt('actuel'):''},{t:'nouveau',p:neu,genre:r.genre,c:r.couleur,lab:o.lab?(r.statut==='attente'?tt('proposé'):tt('relevé')):''}].filter(Boolean),o);}
function detail(){const m=$('vipM'),r=MS.det,att=MS.list.filter(x=>x.statut==='attente'),i=att.indexOf(r);
  const st=MS.list.filter(x=>x.auteur===r.auteur),v=st.filter(x=>x.statut==='valide').length,rf=st.filter(x=>x.statut==='refuse').length;
  let h=`<div class="vTop p det"><button id="vDB" aria-label="${tt('Retour')}">${ic('back',22)}</button><b>${esc(r.genre==='drapeau'?tt('Drapeau'):tt('Départ {0}',TEEN[r.couleur]))} · ${tt('Trou')} ${r.trou}</b><small class="vLab">${r.statut==='attente'?tt('{0} sur {1}',i+1,att.length):esc(nomParcours(r.parcours))}</small></div>
  <div class="vDet"><canvas id="vDC"></canvas></div><div class="vPad">
  <div style="display:flex;gap:10px;align-items:center">${av(r.profils?.pseudo)}<span style="flex:1"><b class="vNm">${esc(r.profils?.pseudo||'?')}</b><br><small class="vNote">${ttn(v,'{n} relevé validé','{n} relevés validés')} · ${rf?ttn(rf,'{n} refusé','{n} refusés'):tt('aucun refus')} · ${quand(r.cree_le)}</small></span></div>
  <div class="vNums"><div><span class="vLab">${tt('Écart')}</span><b class="a">${r.ancien_lat!=null?Math.round(dist(r))+' m':'–'}</b></div><div><span class="vLab">${tt('Précision')}</span><b class="${r.precision_m>ALERTE?'a':''}">±${fr(r.precision_m)} m</b></div><div><span class="vLab">${tt('Mesure')}</span><b>${r.duree_s??'–'} s</b></div></div>
  ${r.note?`<p style="margin-top:10px;font-size:15px">${tt('« {0} »',esc(r.note))}</p>`:''}${r.precision_m>ALERTE?`<p class="vMsg">${tt('Précision faible : au-delà de ±{0} m, le point peut être décalé.',ALERTE)}</p>`:''}
  ${MS.msg?`<p class="vMsg">${esc(MS.msg)}</p>`:''}`;
  if(r.statut==='attente')h+=`<div class="vBtns"><button class="vB o" style="flex:1" id="vRef">${ic('x',16)} ${tt('Refuser')}</button><button class="vB ok" style="flex:1.4" id="vVal">${ic('ok',16)} ${ttc('relevé','Valider')}</button></div>`;
  else h+=`<p style="margin-top:14px">${etat(r)} <span class="vNote">${r.decide_le?quand(r.decide_le):''}</span></p>${r.commentaire?`<p class="vNote" style="margin-top:6px;color:var(--ik)">${tt('Ton mot : « {0} »',esc(r.commentaire))}</p>`:''}`;
  h+='</div>';
  if(MS.ref){const R=[tt('Précision trop faible'),tt('Mauvais trou'),tt('Déjà corrigé'),r.genre==='drapeau'?tt('Hors du green'):tt('Hors de l’aire de départ')];
    h+=`<div style="position:fixed;inset:0;background:rgba(43,42,38,.35);z-index:4" id="vRfV"></div><div class="vSheet" style="z-index:5"><div class="vGrab"></div>
     <b class="vShT">${tt('Refuser')}</b>
     <p class="vLab" style="margin-top:14px">${tt('Raison rapide')}</p><div class="vChips">${R.map(t=>`<button data-rs="${esc(t)}" class="${MS.ref.r===t?'on':''}">${esc(t)}</button>`).join('')}</div>
     <p class="vLab" style="margin-top:14px">${tt('Commentaire')}</p><textarea id="vRfT" class="vIn" style="margin-top:6px" maxlength="300" placeholder="${tt('Un mot pour {0} (facultatif)',esc(r.profils?.pseudo||tt('le contributeur')))}">${esc(MS.ref.t||'')}</textarea>
     <div class="vBtns"><button class="vB o" id="vRfNo">${tt('Retour')}</button><button class="vB" id="vRfOk">${tt('Envoyer')}</button></div></div>`;}
  m.innerHTML=h;m.scrollTop=0;vignette($('vDC'),r,{lab:true,min:46,marge:34});
  const on=(id,f)=>{const e=$(id);if(e)e.onclick=f;};
  on('vDB',()=>{MS.det=null;MS.ref=null;MS.msg='';dm();});
  on('vRef',()=>{MS.ref={r:'',t:''};detail();});on('vRfV',()=>{MS.ref=null;detail();});on('vRfNo',()=>{MS.ref=null;detail();});
  m.querySelectorAll('[data-rs]').forEach(b=>b.onclick=()=>{MS.ref.t=$('vRfT').value;MS.ref.r=MS.ref.r===b.dataset.rs?'':b.dataset.rs;detail();});
  const dec=async(ok,txt,btn)=>{btn.disabled=true;try{const c=await client();const {error}=await c.rpc('decider_releve',{p_id:r.id,p_valider:ok,p_commentaire:txt||null});if(error)throw error;
      if(ok){cacheUn(r.parcours,r);if(H&&H.golf===r.parcours){appliquer(H.D,[r]);H.applique();}}
      MS.ref=null;MS.msg='';await charger();const nxt=MS.list.find(x=>x.statut==='attente');MS.det=nxt||null;MS.vue='att';MS.det?detail():dm();}
    catch(e){MS.ref=null;MS.msg=errFr(e);detail();}};
  on('vVal',()=>dec(true,'',$('vVal')));
  on('vRfOk',()=>{const t=($('vRfT').value||'').trim(),rs=MS.ref.r;dec(false,[rs,t].filter(Boolean).join(' : '),$('vRfOk'));});}

/* ---------- mes relevés (contributeur) ---------- */
export async function ouvrirMesReleves(retour){dela=retour||null;style();const m=el('vipM');m.hidden=false;
  m.innerHTML=`<div class="vTop p"><button id="vMX" aria-label="${tt('Retour')}">${ic('back',22)}</button><b>${tt('Mes relevés')}</b></div><div class="vPad"><p class="vEmpty" role="status" aria-label="${tt('Chargement…')}"><span class="teeFil"><i></i></span></p></div>`;
  $('vMX').onclick=()=>quitter(m);
  const p=profilLocal();let l=[];try{const c=await client();const {data,error}=await c.from('releves').select('*').eq('auteur',p.id).order('cree_le',{ascending:false}).limit(60);if(error)throw error;l=data||[];
    c.rpc('releves_vus').then(()=>{},()=>{});}catch(e){m.querySelector('.vPad').innerHTML=`<p class="vMsg">${esc(errFr(e))}</p>`;return;}
  const neuf=l.filter(r=>r.statut!=='attente'&&!r.vu_le);
  let h=neuf.map(r=>r.statut==='valide'?`<div class="vRep ok"><span><b>${tt('{0} du trou {1} validé',esc(quoi(r)),r.trou)}</b><small>${tt('En ligne pour tous les joueurs {0}. Merci !',r.decide_le?tt('depuis {0}',quand(r.decide_le)):'')}</small></span></div>`
    :`<div class="vRep"><span><b>${tt('{0} du trou {1} refusé',esc(quoi(r)),r.trou)}</b>${r.commentaire?`<small>${tt('« {0} »',esc(r.commentaire))}</small>`:''}<small>${tt('Refais-le sur le parcours')}</small></span></div>`).join('');
  h+=l.length?`<p class="vLab" style="margin-top:6px">${tt('Historique')}</p>${l.map(r=>`<div class="vRow">${geo(18,'var(--ik)')}<span style="flex:1;min-width:0"><b style="font-size:15.5px">${esc(quoi(r))} · <u>${tt('Trou')} ${r.trou}</u></b><small>${esc(nomParcours(r.parcours))} · ${quand(r.cree_le)} · ±${fr(r.precision_m)} m${r.statut==='refuse'&&r.commentaire&&r.vu_le?' · '+tt('« {0} »',esc(r.commentaire)):''}</small></span>
     ${etat(r)}</div>`).join('')}`:`<p class="vEmpty">${tt('Ton premier relevé s’affichera ici.')}<br>${tt('En partie : menu « ··· », puis Édition.')}</p>`;
  m.querySelector('.vPad').innerHTML=h;}
