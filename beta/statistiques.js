// Version beta : les données restent à la racine du site. À retirer à la bascule.
const RACINE='../';
// Tee Line : les calculs de l'espace membre. Aucun écran ici : membre.js dessine la page.
// Tout vient des parties enregistrées : la position GPS de chaque coup, le club s'il a été choisi,
// et la carte du parcours (fairways, bunkers, greens : fichiers data*.json). Rien de plus à saisir en jouant.
import {client} from './compte.js';
import {profilLocal} from './clubs.js';
import {PARCOURS} from './parcours.js';
import {lire,echelle} from './fichiers.js';
import {effacees} from './parties.js';

const FICHIER={phare:'data.json',ilbarritz:'data-ilbarritz.json',chiberta:'data-chiberta.json',imperatrice:'data-imperatrice.json',arcangues:'data-arcangues.json',hossegor:'data-hossegor.json',seignosse:'data-seignosse.json',moliets:'data-moliets.json',airial:'data-airial.json',chantaco:'data-chantaco.json',anahita:'data-anahita.json',montchoisy:'data-montchoisy.json',heritage:'data-heritage.json',ileauxcerfs:'data-ileauxcerfs.json',pinsolle:'data-pinsolle.json',souraide:'data-souraide.json',makila:'data-makila.json',vieilletoulouse:'data-vieilletoulouse.json',medocchateaux:'data-medocchateaux.json',medocvignes:'data-medocvignes.json',pau:'data-pau.json',artiguelouve:'data-artiguelouve.json',lourdes:'data-lourdes.json',planchetorte:'data-planchetorte.json',arcachon:'data-arcachon.json',saintes:'data-saintes.json',ariege:'data-ariege.json',montauban:'data-montauban.json',albi:'data-albi.json',touquetmer:'data-touquetmer.json',touquetforet:'data-touquetforet.json',albatros:'data-albatros.json',bordeauxjalle:'data-bordeauxjalle.json',bordeauxetangs:'data-bordeauxetangs.json',saintcloudvert:'data-saintcloudvert.json',saintcloudjaune:'data-saintcloudjaune.json',hardelotpins:'data-hardelotpins.json',hardelotdunes:'data-hardelotdunes.json',bonduestj:'data-bonduestj.json',bondueshawtree:'data-bondueshawtree.json',fontainebleau:'data-fontainebleau.json',nantes:'data-nantes.json',aixmarseille:'data-aixmarseille.json',terreblanchechateau:'data-terreblanchechateau.json',terreblancheriou:'data-terreblancheriou.json',aigle:'data-aigle.json',boulievallee:'data-boulievallee.json',bouliefore:'data-bouliefore.json',saintgermain:'data-saintgermain.json',touquetmanoir:'data-touquetmanoir.json',coursonlilas:'data-coursonlilas.json',coursonorange:'data-coursonorange.json',coursonvert:'data-coursonvert.json',coursonnoir:'data-coursonnoir.json',chantilly:'data-chantilly.json',saintnomrouge:'data-saintnomrouge.json',saintnombleu:'data-saintnombleu.json',joyenvalretz:'data-joyenvalretz.json',joyenvalmarly:'data-joyenvalmarly.json',saintquentinrouge:'data-saintquentinrouge.json',saintquentinbleu:'data-saintquentinbleu.json',cannesoldcourse:'data-cannesoldcourse.json',saintgermaingenets:'data-saintgermaingenets.json',gutlarchenhof:'data-gutlarchenhof.json',koln:'data-koln.json',badmunstereifel:'data-badmunstereifel.json',beuerberg:'data-beuerberg.json',wurzburg:'data-wurzburg.json',klingenburg:'data-klingenburg.json',wilkendorf:'data-wilkendorf.json',badsaarowfaldo:'data-badsaarowfaldo.json',badsaarowpalmer:'data-badsaarowpalmer.json',seddinersud:'data-seddinersud.json',motzenersee:'data-motzenersee.json',stleonrot:'data-stleonrot.json',winstonlinks:'data-winstonlinks.json',winstonopen:'data-winstonopen.json',budersand:'data-budersand.json',altenhof:'data-altenhof.json',stdionys:'data-stdionys.json',greeneaglenord:'data-greeneaglenord.json',hardenbergniedersachsen:'data-hardenbergniedersachsen.json',elbflorenz:'data-elbflorenz.json',jakobsberg:'data-jakobsberg.json',rheinwied:'data-rheinwied.json',badneuenahr:'data-badneuenahr.json',timmendorfnord:'data-timmendorfnord.json',travemundebc:'data-travemundebc.json',fohr:'data-fohr.json',rohrenfeld:'data-rohrenfeld.json',sainteurach:'data-sainteurach.json',wittenbeck:'data-wittenbeck.json',semlin:'data-semlin.json',hubbelrathost:'data-hubbelrathost.json',hittfeld:'data-hittfeld.json',langenstein:'data-langenstein.json',camiralstadium:'data-camiralstadium.json',lascolinas:'data-lascolinas.json',songual:'data-songual.json',losnaranjos:'data-losnaranjos.json',fincacortesin:'data-fincacortesin.json',lacalaasia:'data-lacalaasia.json',lacalaamerica:'data-lacalaamerica.json',lacalaeuropa:'data-lacalaeuropa.json',elsaler:'data-elsaler.json',golfdelsur:'data-golfdelsur.json',valderrama:'data-valderrama.json',lareservasotogrande:'data-lareservasotogrande.json',oldcoursevilamoura:'data-oldcoursevilamoura.json',quintadolagosouth:'data-quintadolagosouth.json',comportadunas:'data-comportadunas.json',westcliffs:'data-westcliffs.json',monterei:'data-monterei.json',oitavosdunes:'data-oitavosdunes.json',valedoloboocean:'data-valedoloboocean.json',valedoloboroyal:'data-valedoloboroyal.json',praiadelrey:'data-praiadelrey.json',sunningdaleold:'data-sunningdaleold.json',sunningdalenew:'data-sunningdalenew.json',wentworthwest:'data-wentworthwest.json',westerham:'data-westerham.json',chelsfieldlakes:'data-chelsfieldlakes.json',cobtree:'data-cobtree.json',royalstgeorges:'data-royalstgeorges.json',royalcinqueports:'data-royalcinqueports.json',silvermere:'data-silvermere.json',pyrfordlakes:'data-pyrfordlakes.json',waltonheathold:'data-waltonheathold.json',abbeyhill:'data-abbeyhill.json',richingspark:'data-richingspark.json',hamptoncourt:'data-hamptoncourt.json',shirelondon:'data-shirelondon.json',thegrove:'data-thegrove.json',heron:'data-heron.json',manorhouse:'data-manorhouse.json',stenodoc:'data-stenodoc.json',sauntoneast:'data-sauntoneast.json',belfrybrabazon:'data-belfrybrabazon.json',formby:'data-formby.json',ganton:'data-ganton.json',woodhallspa:'data-woodhallspa.json',barsebackocean:'data-barsebackocean.json',barsebackpine:'data-barsebackpine.json',bastadgamla:'data-bastadgamla.json',brohofstadium:'data-brohofstadium.json',falsterbo:'data-falsterbo.json',halmstadnorra:'data-halmstadnorra.json',haverdal:'data-haverdal.json',hills:'data-hills.json',hookspark:'data-hookspark.json',kristianstadostra:'data-kristianstadostra.json',linkoping:'data-linkoping.json',ljunghusen:'data-ljunghusen.json',nationallakes:'data-nationallakes.json',osterakeroster:'data-osterakeroster.json',sollentuna:'data-sollentuna.json',torekov:'data-torekov.json',ullna:'data-ullna.json',vallda:'data-vallda.json',vasatorpclassic:'data-vasatorpclassic.json',vasatorptournament:'data-vasatorptournament.json',depan:'data-depan.json',haagsche:'data-haagsche.json',kennemer:'data-kennemer.json',noordwijkse:'data-noordwijkse.json',bernardus:'data-bernardus.json',thedutch:'data-thedutch.json',hilversumsche:'data-hilversumsche.json',rosendaelsche:'data-rosendaelsche.json',nationalbrussels:'data-nationalbrussels.json',cleydael:'data-cleydael.json',damme:'data-damme.json',anderlecht:'data-anderlecht.json',tournetteamericain:'data-tournetteamericain.json',naxhelet:'data-naxhelet.json',cabotcliffs:'data-cabotcliffs.json',cabotlinks:'data-cabotlinks.json',highlandslinks:'data-highlandslinks.json',stgeorges:'data-stgeorges.json',jasper:'data-jasper.json',banffsprings:'data-banffsprings.json',capilano:'data-capilano.json',greywolf:'data-greywolf.json',royalcountydown:'data-royalcountydown.json',ballybunionold:'data-ballybunionold.json',lahinchold:'data-lahinchold.json',waterville:'data-waterville.json',tralee:'data-tralee.json',oldhead:'data-oldhead.json',portmarnock:'data-portmarnock.json',europeanclub:'data-europeanclub.json',marcosimone:'data-marcosimone.json',yaslinks:'data-yaslinks.json',majlis:'data-majlis.json',jumeirahearth:'data-jumeirahearth.json',dubaicreek:'data-dubaicreek.json',lykialinks:'data-lykialinks.json',gloriaold:'data-gloriaold.json',durban:'data-durban.json',abudhabi:'data-abudhabi.json',rinkvennorth:'data-rinkvennorth.json',rinkvensouth:'data-rinkvensouth.json',tournetteanglais:'data-tournetteanglais.json',standrewsold:'data-standrewsold.json',kingsbarns:'data-kingsbarns.json',carnoustie:'data-carnoustie.json',gleneaglesking:'data-gleneaglesking.json',muirfield:'data-muirfield.json',northberwick:'data-northberwick.json',gullane:'data-gullane.json',turnberryailsa:'data-turnberryailsa.json',royaltroon:'data-royaltroon.json',prestwick:'data-prestwick.json',westerngailes:'data-westerngailes.json',royaldornoch:'data-royaldornoch.json',castlestuart:'data-castlestuart.json',nairn:'data-nairn.json',crudenbay:'data-crudenbay.json',royalaberdeen:'data-royalaberdeen.json',royalporthcawl:'data-royalporthcawl.json',pennard:'data-pennard.json',royalstdavids:'data-royalstdavids.json',aberdovey:'data-aberdovey.json',llavaneras:'data-llavaneras.json',realsevilla:'data-realsevilla.json',morfontaine:'data-morfontaine.json',ozoir:'data-ozoir.json',bethemont:'data-bethemont.json',gouverneurbreuil:'data-gouverneurbreuil.json',gouverneurmontaplan:'data-gouverneurmontaplan.json',fregate:'data-fregate.json',wantzenau:'data-wantzenau.json',royalwimbledon:'data-royalwimbledon.json',midsurreytaylor:'data-midsurreytaylor.json',midsurreybarton:'data-midsurreybarton.json',coombehill:'data-coombehill.json',berlinwannsee:'data-berlinwannsee.json',stolperheidewest:'data-stolperheidewest.json',stolperheideost:'data-stolperheideost.json',hanau:'data-hanau.json',hofhausen:'data-hofhausen.json',falkenstein:'data-falkenstein.json',nippenburg:'data-nippenburg.json',royaldublin:'data-royaldublin.json',portmarnocklinks:'data-portmarnocklinks.json',theisland:'data-theisland.json',baltray:'data-baltray.json',druidsglen:'data-druidsglen.json',tolcinasco:'data-tolcinasco.json',lerobinie:'data-lerobinie.json',bogognobonora:'data-bogognobonora.json',parcomedici:'data-parcomedici.json',castelgandolfo:'data-castelgandolfo.json',golfvenezia:'data-golfvenezia.json',kobenhavn:'data-kobenhavn.json',rungsted:'data-rungsted.json',scandinavianold:'data-scandinavianold.json',scandinaviannew:'data-scandinaviannew.json',greatnorthern:'data-greatnorthern.json',himmerland:'data-himmerland.json',lubker:'data-lubker.json',geneve:'data-geneve.json',domaineimperial:'data-domaineimperial.json',lausanne:'data-lausanne.json',zurichzumikon:'data-zurichzumikon.json',cransballesteros:'data-cransballesteros.json',andermatt:'data-andermatt.json',luzern:'data-luzern.json',sempachwoodside:'data-sempachwoodside.json',sempachlakeside:'data-sempachlakeside.json',badragaz:'data-badragaz.json',wienfreudenau:'data-wienfreudenau.json',fontana:'data-fontana.json',diamondatzenbrugg:'data-diamondatzenbrugg.json',gutenhofwest:'data-gutenhofwest.json',gutenhofost:'data-gutenhofost.json',eugendorf:'data-eugendorf.json',schmittenhohe:'data-schmittenhohe.json',innsbruckrinn:'data-innsbruckrinn.json',schwarzsee:'data-schwarzsee.json',oslo:'data-oslo.json',losby:'data-losby.json',miklagard:'data-miklagard.json',byneset:'data-byneset.json',baerum:'data-baerum.json',linna:'data-linna.json',vuosaari:'data-vuosaari.json',tapiola:'data-tapiola.json',espoo:'data-espoo.json',kytajase:'data-kytajase.json',hirsala:'data-hirsala.json',albatross:'data-albatross.json',karlovyvary:'data-karlovyvary.json',celadnaold:'data-celadnaold.json',celadnanew:'data-celadnanew.json',firstwarsaw:'data-firstwarsaw.json',modrylas:'data-modrylas.json',krakowvalley:'data-krakowvalley.json',tokary:'data-tokary.json',penatilegend:'data-penatilegend.json',penatiheritage:'data-penatiheritage.json',hrubaborsa:'data-hrubaborsa.json',royalbled:'data-royalbled.json',grandducal:'data-grandducal.json',egccsea:'data-egccsea.json',parnubay:'data-parnubay.json',niitvalja:'data-niitvalja.json',aphrodite:'data-aphrodite.json',eleafaldo:'data-eleafaldo.json',seilhjaune:'data-seilhjaune.json',seilhrouge:'data-seilhrouge.json',donnery:'data-donnery.json',barbaroux:'data-barbaroux.json',saintemaxime:'data-saintemaxime.json',sperone:'data-sperone.json',bentham:'data-bentham.json',alwoodley:'data-alwoodley.json',stgeorgeshill:'data-stgeorgeshill.json',wallasey:'data-wallasey.json',dunstanburgh:'data-dunstanburgh.json',closehousecolt:'data-closehousecolt.json',broomemanor:'data-broomemanor.json',richmondprinces:'data-richmondprinces.json',richmonddukes:'data-richmonddukes.json',braidhills:'data-braidhills.json',landerydclassic:'data-landerydclassic.json',thraciancliffs:'data-thraciancliffs.json',koelnerchampionship:'data-koelnerchampionship.json',valcros:'data-valcros.json',bordesold:'data-bordesold.json',bordesnew:'data-bordesnew.json',evian:'data-evian.json',gapbayard:'data-gapbayard.json',aisses:'data-aisses.json',correncon:'data-correncon.json',phierroarriba:'data-phierroarriba.json',phierroabajo:'data-phierroabajo.json',zagaletanew:'data-zagaletanew.json',zagaletaold:'data-zagaletaold.json',pedrena:'data-pedrena.json',alcanada:'data-alcanada.json',sotogrande:'data-sotogrande.json',lasbrisas:'data-lasbrisas.json',sanroqueold:'data-sanroqueold.json',royalobidos:'data-royalobidos.json',quintadaria:'data-quintadaria.json',quintadecima:'data-quintadecima.json',pontedelima:'data-pontedelima.json',gelpenberg:'data-gelpenberg.json',lauswolt:'data-lauswolt.json',lochemse:'data-lochemse.json',palingbeek:'data-palingbeek.json',lobenfeld:'data-lobenfeld.json',badenbaden:'data-badenbaden.json',weissensberg:'data-weissensberg.json',mieming:'data-mieming.json',seltenheim:'data-seltenheim.json',westendorf:'data-westendorf.json',mondsee:'data-mondsee.json',millstatt:'data-millstatt.json',dellach:'data-dellach.json',hankley:'data-hankley.json',royallytham:'data-royallytham.json',westhill:'data-westhill.json',westsussex:'data-westsussex.json',silloth:'data-silloth.json',burnhamberrow:'data-burnhamberrow.json',hillside:'data-hillside.json',mullion:'data-mullion.json',burhill:'data-burhill.json',hollinwell:'data-hollinwell.json',lochlomond:'data-lochlomond.json',dumbarnie:'data-dumbarnie.json',renaissance:'data-renaissance.json',machrie:'data-machrie.json',elie:'data-elie.json',nefyn:'data-nefyn.json',machynys:'data-machynys.json',langlandbay:'data-langlandbay.json',tenby:'data-tenby.json',aberystwyth:'data-aberystwyth.json',lenzerheide:'data-lenzerheide.json',interlaken:'data-interlaken.json',losone:'data-losone.json',nuolen:'data-nuolen.json',vuissens:'data-vuissens.json',clervaux:'data-clervaux.json',royalliverpool:'data-royalliverpool.json',dundonaldlinks:'data-dundonaldlinks.json',panmure:'data-panmure.json',celtictwentyten:'data-celtictwentyten.json',celticromanroad:'data-celticromanroad.json',celticmontgomerie:'data-celticmontgomerie.json',ardglass:'data-ardglass.json',portstewart:'data-portstewart.json',malone:'data-malone.json',galgorm:'data-galgorm.json',castlerock:'data-castlerock.json',sand:'data-sand.json',herrljunga:'data-herrljunga.json',romeleasen:'data-romeleasen.json',skogaby:'data-skogaby.json',mariagerfjord:'data-mariagerfjord.json',trehoje:'data-trehoje.json',ledreborg:'data-ledreborg.json',lemvig:'data-lemvig.json',mariboso:'data-mariboso.json'};
const COURT={phare:'Phare',ilbarritz:'Ilbarritz',chiberta:'Chiberta',imperatrice:'Impératrice',arcangues:'Arcangues',hossegor:'Hossegor',seignosse:'Seignosse',moliets:'Moliets',airial:'Airial',chantaco:'Chantaco',anahita:'Anahita',montchoisy:'Mont Choisy',heritage:'Heritage',ileauxcerfs:'Île aux Cerfs',pinsolle:'Pinsolle',souraide:'Souraïde',makila:'Makila',vieilletoulouse:'Vieille-Toulouse',medocchateaux:'Médoc Châteaux',medocvignes:'Médoc Vignes',pau:'Pau',artiguelouve:'Artiguelouve',lourdes:'Lourdes',planchetorte:'Planchetorte',arcachon:'Arcachon',saintes:'Saintes',ariege:'Ariège',montauban:'Montauban',albi:'Albi',touquetmer:'Touquet La Mer',touquetforet:'Touquet La Forêt',albatros:'Albatros',bordeauxjalle:'Bordeaux Jalle',bordeauxetangs:'Bordeaux Étangs',saintcloudvert:'Saint-Cloud Vert',saintcloudjaune:'Saint-Cloud Jaune',hardelotpins:'Hardelot Pins',hardelotdunes:'Hardelot Dunes',bonduestj:'Bondues Trent Jones',bondueshawtree:'Bondues Hawtree',fontainebleau:'Fontainebleau',nantes:'Nantes',aixmarseille:'Aix-Marseille',terreblanchechateau:'Terre Blanche Château',terreblancheriou:'Terre Blanche Riou',aigle:'Golf National Aigle',boulievallee:'La Boulie Vallée',bouliefore:'La Boulie Forêt',saintgermain:'Saint-Germain',touquetmanoir:'Touquet Le Manoir',coursonlilas:'Courson Lilas',coursonorange:'Courson Orange',coursonvert:'Courson Vert',coursonnoir:'Courson Noir',chantilly:'Chantilly Vineuil',saintnomrouge:'Saint-Nom Rouge',saintnombleu:'Saint-Nom Bleu',joyenvalretz:'Joyenval Retz',joyenvalmarly:'Joyenval Marly',saintquentinrouge:'Saint-Quentin Rouge',saintquentinbleu:'Saint-Quentin Bleu',cannesoldcourse:'Cannes Old Course',saintgermaingenets:'Saint-Germain Genêts',gutlarchenhof:'Gut Lärchenhof',koln:'Köln Refrath',badmunstereifel:'Bad Münstereifel',beuerberg:'Beuerberg',wurzburg:'Würzburg',klingenburg:'Klingenburg',wilkendorf:'Wilkendorf Sandy Lyle',badsaarowfaldo:'Bad Saarow Faldo',badsaarowpalmer:'Bad Saarow Palmer',seddinersud:'Seddiner See Süd',motzenersee:'Motzener See',stleonrot:'St. Leon-Rot St. Leon',winstonlinks:'WINSTONlinks',winstonopen:'WINSTONopen',budersand:'Budersand',altenhof:'Altenhof',stdionys:'St. Dionys',greeneaglenord:'Green Eagle Nord',hardenbergniedersachsen:'Hardenberg Niedersachsen',elbflorenz:'Dresden Elbflorenz',jakobsberg:'Jakobsberg',rheinwied:'Rhein-Wied',badneuenahr:'Bad Neuenahr',timmendorfnord:'Timmendorfer Strand Nord',travemundebc:'Travemünde B + C',fohr:'Föhr',rohrenfeld:'Rohrenfeld',sainteurach:'St. Eurach',wittenbeck:'Wittenbeck',semlin:'Semlin',hubbelrathost:'Hubbelrath Ost',hittfeld:'Hittfeld',langenstein:'Langenstein',camiralstadium:'Camiral Stadium',lascolinas:'Las Colinas',songual:'Son Gual',losnaranjos:'Los Naranjos',fincacortesin:'Finca Cortesín',lacalaasia:'La Cala Asia',lacalaamerica:'La Cala América',lacalaeuropa:'La Cala Europa',elsaler:'El Saler',golfdelsur:'Golf del Sur',valderrama:'Valderrama',lareservasotogrande:'La Reserva',oldcoursevilamoura:'Old Course',quintadolagosouth:'Quinta do Lago South',comportadunas:'Comporta Dunas',westcliffs:'West Cliffs',monterei:'Monte Rei',oitavosdunes:'Oitavos Dunes',valedoloboocean:'Ocean',valedoloboroyal:'Royal',praiadelrey:'Praia D\'El Rey',sunningdaleold:'Sunningdale Old',sunningdalenew:'Sunningdale New',wentworthwest:'Wentworth West',westerham:'Westerham',chelsfieldlakes:'Chelsfield Lakes',cobtree:'Cobtree Manor',royalstgeorges:'Royal St George\'s',royalcinqueports:'Royal Cinque Ports',silvermere:'Silvermere',pyrfordlakes:'Pyrford Lakes',waltonheathold:'Walton Heath Old',abbeyhill:'Abbey Hill',richingspark:'Richings Park',hamptoncourt:'Hampton Court Palace',shirelondon:'The Shire London',thegrove:'The Grove',heron:'Heron',manorhouse:'The Manor House',stenodoc:'St Enodoc',sauntoneast:'Saunton East',belfrybrabazon:'The Brabazon',formby:'Formby',ganton:'Ganton',woodhallspa:'Woodhall Spa',barsebackocean:'Barsebäck Ocean',barsebackpine:'Barsebäck Pine',bastadgamla:'Båstad Gamla',brohofstadium:'Bro Hof Stadium',falsterbo:'Falsterbo',halmstadnorra:'Halmstad Norra',haverdal:'Haverdal',hills:'Hills',hookspark:'Hook Park',kristianstadostra:'Kristianstad Östra',linkoping:'Linköping',ljunghusen:'Ljunghusen',nationallakes:'The National Lakes',osterakeroster:'Österåker Öster',sollentuna:'Sollentuna',torekov:'Torekov',ullna:'Ullna',vallda:'Vallda',vasatorpclassic:'Vasatorp Classic',vasatorptournament:'Vasatorp Tournament',depan:'De Pan',haagsche:'Haagsche',kennemer:'Kennemer',noordwijkse:'Noordwijkse',bernardus:'Bernardus',thedutch:'The Dutch',hilversumsche:'Hilversumsche',rosendaelsche:'Rosendaelsche',nationalbrussels:'National Brussels',cleydael:'Cleydael',damme:'Damme',anderlecht:'Anderlecht',tournetteamericain:'Tournette Américain',naxhelet:'Naxhelet',cabotcliffs:'Cabot Cliffs',cabotlinks:'Cabot Links',highlandslinks:'Highlands Links',stgeorges:'St. George\'s Toronto',jasper:'Jasper Park',banffsprings:'Banff Springs',capilano:'Capilano',greywolf:'Greywolf',royalcountydown:'Royal County Down',ballybunionold:'Ballybunion Old',lahinchold:'Lahinch Old',waterville:'Waterville',tralee:'Tralee',oldhead:'Old Head',portmarnock:'Portmarnock',europeanclub:'European Club',marcosimone:'Marco Simone',yaslinks:'Yas Links',majlis:'Emirates Majlis',jumeirahearth:'Jumeirah Earth',dubaicreek:'Dubai Creek',lykialinks:'Lykia Links',gloriaold:'Gloria Old',durban:'Durban CC',abudhabi:'Abu Dhabi National',rinkvennorth:'Rinkven North',rinkvensouth:'Rinkven South',tournetteanglais:'Tournette Anglais',standrewsold:'St Andrews Old Course',kingsbarns:'Kingsbarns',carnoustie:'Carnoustie',gleneaglesking:'Gleneagles King\'s',muirfield:'Muirfield',northberwick:'North Berwick',gullane:'Gullane No. 1',turnberryailsa:'Turnberry Ailsa',royaltroon:'Royal Troon',prestwick:'Prestwick',westerngailes:'Western Gailes',royaldornoch:'Royal Dornoch',castlestuart:'Castle Stuart',nairn:'Nairn',crudenbay:'Cruden Bay',royalaberdeen:'Royal Aberdeen',royalporthcawl:'Royal Porthcawl',pennard:'Pennard',royalstdavids:'Royal St David\'s',aberdovey:'Aberdovey',llavaneras:'Llavaneras',realsevilla:'Real Sevilla',morfontaine:'Morfontaine',ozoir:'Ozoir',bethemont:'Béthemont',gouverneurbreuil:'Gouverneur Le Breuil',gouverneurmontaplan:'Gouverneur Montaplan',fregate:'Frégate Provence',wantzenau:'La Wantzenau',royalwimbledon:'Royal Wimbledon',midsurreytaylor:'Mid-Surrey J.H. Taylor',midsurreybarton:'Mid-Surrey Pam Barton',coombehill:'Coombe Hill',berlinwannsee:'Berlin-Wannsee',stolperheidewest:'Stolper Heide West',stolperheideost:'Stolper Heide Ost',hanau:'Hanau',hofhausen:'Hof Hausen',falkenstein:'Hamburg Falkenstein',nippenburg:'Nippenburg',royaldublin:'Royal Dublin',portmarnocklinks:'Jameson Golf Links',theisland:'The Island',baltray:'Baltray (County Louth)',druidsglen:'Druids Glen',tolcinasco:'Tolcinasco',lerobinie:'Le Robinie',bogognobonora:'Bogogno Bonora',parcomedici:'Parco de\' Medici',castelgandolfo:'Castelgandolfo',golfvenezia:'Golf Venezia',kobenhavn:'København',rungsted:'Rungsted',scandinavianold:'The Scandinavian Old',scandinaviannew:'The Scandinavian New',greatnorthern:'Great Northern',himmerland:'HimmerLand',lubker:'Lübker',geneve:'Genève',domaineimperial:'Domaine Impérial',lausanne:'Lausanne',zurichzumikon:'Zürich-Zumikon',cransballesteros:'Crans-sur-Sierre',andermatt:'Andermatt',luzern:'Luzern',sempachwoodside:'Sempach Woodside',sempachlakeside:'Sempach Lakeside',badragaz:'Bad Ragaz',wienfreudenau:'Wien-Freudenau',fontana:'Fontana',diamondatzenbrugg:'Diamond',gutenhofwest:'Gutenhof West',gutenhofost:'Gutenhof Ost',eugendorf:'Salzburg-Eugendorf',schmittenhohe:'Schmittenhöhe',innsbruckrinn:'Innsbruck Rinn',schwarzsee:'Kitzbühel-Schwarzsee',oslo:'Oslo',losby:'Losby',miklagard:'Miklagard',byneset:'Byneset',baerum:'Bærum',linna:'Linna',vuosaari:'Vuosaari',tapiola:'Tapiola',espoo:'Espoo',kytajase:'Kytäjä South East',hirsala:'Hirsala',albatross:'Albatross',karlovyvary:'Karlovy Vary',celadnaold:'Čeladná Old',celadnanew:'Čeladná New',firstwarsaw:'First Warsaw',modrylas:'Modry Las',krakowvalley:'Kraków Valley',tokary:'Tokary',penatilegend:'Penati Legend',penatiheritage:'Penati Heritage',hrubaborsa:'Hrubá Borša',royalbled:'Royal Bled',grandducal:'Grand-Ducal',egccsea:'Estonian Sea',parnubay:'Pärnu Bay',niitvalja:'Niitvälja',aphrodite:'Aphrodite Hills',eleafaldo:'Eléa',seilhjaune:'Toulouse-Seilh Jaune',seilhrouge:'Toulouse-Seilh Rouge',donnery:'Orléans-Donnery',barbaroux:'Barbaroux',saintemaxime:'Sainte-Maxime',sperone:'Spérone',bentham:'Bentham',alwoodley:'Alwoodley',stgeorgeshill:'St George\'s Hill',wallasey:'Wallasey',dunstanburgh:'Dunstanburgh',closehousecolt:'Close House Colt',broomemanor:'Broome Manor',richmondprinces:'Richmond Park Prince\'s',richmonddukes:'Richmond Park Duke\'s',braidhills:'Braid Hills',landerydclassic:'Landeryd Classic',thraciancliffs:'Thracian Cliffs',koelnerchampionship:'Kölner Golfclub',valcros:'Valcros',bordesold:'Les Bordes Old',bordesnew:'Les Bordes New',evian:'Evian Champions',gapbayard:'Gap-Bayard',aisses:'Les Aisses',correncon:'Corrençon',phierroarriba:'Puerta de Hierro Arriba',phierroabajo:'Puerta de Hierro Abajo',zagaletanew:'La Zagaleta New',zagaletaold:'La Zagaleta Old',pedrena:'Pedreña',alcanada:'Alcanada',sotogrande:'Real Sotogrande',lasbrisas:'Las Brisas',sanroqueold:'San Roque Old',royalobidos:'Royal Óbidos',quintadaria:'Quinta da Ria',quintadecima:'Quinta de Cima',pontedelima:'Ponte de Lima',gelpenberg:'De Gelpenberg',lauswolt:'Lauswolt',lochemse:'Lochemse',palingbeek:'De Palingbeek',lobenfeld:'Heidelberg-Lobenf.',badenbaden:'Baden-Baden',weissensberg:'Weißensberg',mieming:'Mieminger Plateau',seltenheim:'Klagenfurt-Seltenheim',westendorf:'Westendorf',mondsee:'Am Mondsee',millstatt:'Millstätter See',dellach:'Dellach',hankley:'Hankley Common',royallytham:'Royal Lytham',westhill:'West Hill',westsussex:'West Sussex',silloth:'Silloth on Solway',burnhamberrow:'Burnham & Berrow',hillside:'Hillside',mullion:'Mullion',burhill:'Burhill',hollinwell:'Notts (Hollinwell)',lochlomond:'Loch Lomond',dumbarnie:'Dumbarnie Links',renaissance:'Renaissance Club',machrie:'The Machrie',elie:'Elie',nefyn:'Nefyn',machynys:'Machynys',langlandbay:'Langland Bay',tenby:'Tenby',aberystwyth:'Aberystwyth',lenzerheide:'Lenzerheide',interlaken:'Interlaken',losone:'Gerre Losone',nuolen:'Zürichsee',vuissens:'Vuissens',clervaux:'Clervaux',royalliverpool:'Royal Liverpool',dundonaldlinks:'Dundonald Links',panmure:'Panmure',celtictwentyten:'Celtic Manor Twenty Ten',celticromanroad:'Celtic Manor Roman Road',celticmontgomerie:'Celtic Manor Montgomerie',ardglass:'Ardglass',portstewart:'Portstewart Strand',malone:'Malone Championship',galgorm:'Galgorm Castle',castlerock:'Castlerock Mussenden',sand:'Sand',herrljunga:'Herrljunga',romeleasen:'Romeleåsen',skogaby:'Skogaby',mariagerfjord:'Mariagerfjord',trehoje:'Trehøje',ledreborg:'Ledreborg Palace',lemvig:'Lemvig',mariboso:'Maribo Sø'};
export {COURT};
export const moy=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const part=(a,b)=>b?a/b*100:null;
const moi=()=>profilLocal()?.id||null;

/* ---------- géométrie des parcours (repère en mètres : x vers l'est, z vers le sud) ---------- */
const GEO={};
export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function bb(p){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const [x,z] of p){if(x<a)a=x;if(z<b)b=z;if(x>c)c=x;if(z>d)d=z;}return [a,b,c,d];}
// les côtés d'un contour rangés par tranches de huit mètres : on ne regarde que ceux qui sont à la hauteur du point (le fairway du Phare a des centaines de côtés)
const TR=8;
function tranches(a){const T=[],p=a.p,z0=a.b[1];for(let i=0,j=p.length-1;i<p.length;j=i++)for(let k=Math.floor((Math.min(p[i][1],p[j][1])-z0)/TR),n=Math.floor((Math.max(p[i][1],p[j][1])-z0)/TR);k<=n;k++)(T[k]=T[k]||[]).push(p[i],p[j]);return T;}
function dans(pt,a){const x=pt[0],z=pt[1],b=a.b;if(x<b[0]||x>b[2]||z<b[1]||z>b[3])return false;
  const T=(a.t=a.t||tranches(a))[Math.floor((z-b[1])/TR)];if(!T)return false;
  let o=false;for(let i=0;i<T.length;i+=2){const xi=T[i][0],zi=T[i][1],xj=T[i+1][0],zj=T[i+1][1];
    if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)o=!o;}return o;}
// le point de la ligne L le plus proche de pt : s = avance depuis le départ, o = écart (+ à droite, - à gauche), q = ce point, u = le sens de la ligne
export function repere(L,pt){let best=1e9,r=null,av=0;
  for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;
    const t=Math.max(0,Math.min(1,((pt[0]-a[0])*dx+(pt[1]-a[1])*dz)/(l*l))),q=[a[0]+t*dx,a[1]+t*dz],e=dist(q,pt);
    if(e<best){best=e;r={s:av+t*l,o:(dx*(pt[1]-a[1])-dz*(pt[0]-a[0])<0?-1:1)*e,q,u:[dx/l,dz/l]};}
    av+=l;}
  return r;}
// le point à s mètres du départ sur la ligne L
export function avance(L,s){for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],l=dist(a,b)||1;if(s<=l||i===L.length-1){const t=Math.max(0,Math.min(1,s/l));return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}s-=l;}return L[0];}
const aire=p=>Math.abs(p.reduce((a,[x,z],i)=>{const [x2,z2]=p[(i+1)%p.length];return a+x*z2-x2*z;},0))/2;
export const longueur=L=>L.slice(1).reduce((a,p,i)=>a+dist(L[i],p),0);
export async function geo(cid){
  if(GEO[cid])return GEO[cid];
  const r=await lire(RACINE+FICHIER[cid]);const d=await r.json();
  {const [ex,ez]=echelle(d.proj),v=([x,z])=>[x*ex,z*ez]; // la carte entière en vrais mètres : les coups y sont mesurés comme pendant la partie
   for(const a of d.areas)if(LIES.includes(a.k)||BOIS.includes(a.k)){a.p=a.p.map(v);}
   for(const t of d.tees)t.p=v(t.p);for(const h of d.holes)h.p=h.p.map(v);d.proj={...d.proj,mx:d.proj.mx*ex,my:d.proj.my*ez};}
  const poly={};for(const a of d.areas)if(LIES.includes(a.k))(poly[a.k]=poly[a.k]||[]).push({p:a.p,b:bb(a.p),h:a.h});
  const tees={};for(const t of d.tees){let n=t.h;if(!n){let bd=60;for(const h of d.holes){const e=dist(h.p[0],t.p);if(e<bd){bd=e;n=h.n;}}}if(n)(tees[n]=tees[n]||{})[t.c]=t.p;}
  const holes={};for(const h of d.holes)holes[h.n]={n:h.n,par:h.par,p:h.p,pin:h.p[h.p.length-1],tees:tees[h.n]||{}};
  // un contour de fairway peut servir à plusieurs trous (au Phare, ils se touchent) : on note les trous dont la ligne de jeu le traverse
  for(const a of poly.fairway||[]){a.trous=[];for(const n in holes){const L=holes[n].p,l=longueur(L);for(let s=40;s<l;s+=8)if(dans(avance(L,s),a)){a.trous.push(+n);break;}}}
  const G=GEO[cid]={proj:d.proj,poly,holes,bois:d.areas.filter(a=>BOIS.includes(a.k)).map(a=>({p:a.p,b:bb(a.p)}))};G.local=(lat,lon)=>local(G,lat,lon);return G;
}
export const geoLue=cid=>GEO[cid]||null; // la carte d'un golf déjà lue
const LIES=['green','bunker','water','fairway','tee'],BOIS=['wood','grove','scrub'];
export function lie(g,pt){for(const k of LIES)for(const a of g.poly[k]||[])if(dans(pt,a))return k;return 'rough';}
const local=(g,lat,lon)=>[(lon-g.proj.lon0)*g.proj.mx,-(lat-g.proj.lat0)*g.proj.my];
// ce point est-il sur le fairway de CE trou ? Dans un contour partagé, il appartient au trou dont la ligne de jeu est la plus proche.
function monFairway(g,h,pt){for(const a of g.poly.fairway||[]){if(!dans(pt,a))continue;
    if(a.trous.length===1&&a.trous[0]===h.n)return true;
    const L=a.trous.length?a.trous:Object.keys(g.holes);if(a.trous.length&&!a.trous.includes(h.n))continue;
    const e=Math.abs(repere(h.p,pt).o);if(L.every(n=>+n===h.n||Math.abs(repere(g.holes[n].p,pt).o)>=e))return true;}
  return false;}
// les bords du fairway en face d'un point de la ligne de jeu : [gauche, droite] en mètres depuis la ligne, ou null s'il n'y a pas de fairway là
function bords(g,h,q,u,pas=1){let deb=null,best=null,bd=13;
  for(let o=-45;o<=45+pas;o+=pas){const y=o<=45&&monFairway(g,h,[q[0]-u[1]*o,q[1]+u[0]*o]);
    if(y&&deb==null)deb=o;
    if(!y&&deb!=null){const a=deb,b=o-pas,e=a<=0&&b>=0?0:Math.min(Math.abs(a),Math.abs(b));if(b-a>=4&&e<bd){bd=e;best=[a,b];}deb=null;}}
  return best;}

/* ---------- analyse d'un trou joué ---------- */
// t = {g (parcours), h (trou), score, depart, coups:[{genre,club,pos}]}. Un coup se range d'après l'endroit d'où il part :
// dep = coup de départ d'un par 4 ou 5, app = de plus de 40 m du drapeau, aut = de 40 m ou moins (petit jeu), put = depuis le green
function analyse(t){
  const {g,h}=t,pin=h.pin,tee=h.tees[t.depart]||h.p[0],long=h.par>=4;
  let pos=tee,cnt=0,gir=false,putts=0,pen=0,fw=null,drive=null,fin1=null,app=null,longPutt=null;
  const strokes=[],sect={dep:0,app:0,aut:0,put:0};
  for(const c of t.coups){
    const start=pos,ls=lie(g,start),ds=dist(start,pin);
    if(c.genre==='drop'){pos=c.pos;continue;}
    cnt++;
    if(c.genre==='penalite'){pen++;pos=c.pos;continue;}
    const cat=ls==='green'?'put':long&&(cnt===1||dist(start,tee)<3)?'dep':ds<=40?'aut':'app';sect[cat]++;
    if(c.genre==='perdu'){strokes.push({cat,ds,club:c.club,perdu:true});if(cnt===1&&long)fw=false;continue;}
    const fini=c.genre==='trou',end=fini?pin:c.pos,le=fini?'trou':lie(g,end),vert=fini||le==='green',m=dist(start,end);
    strokes.push({cat,ds,m,club:c.club});
    if(cat==='put'){putts++;if(fini)longPutt=ds;}
    if(cat==='app'){ // la dernière approche du trou reste : où elle finit, vu du joueur, le drapeau au milieu (x à droite, y au-delà)
      const u=[(pin[0]-start[0])/ds,(pin[1]-start[1])/ds],v=[end[0]-pin[0],end[1]-pin[1]],x=u[0]*v[1]-u[1]*v[0],y=u[0]*v[0]+u[1]*v[1];
      app={x,y,end,q:vert?'green':Math.abs(x)>Math.abs(y)?'cote':y<0?'court':'long'};}
    if(cnt===1){fin1=end;if(long){drive=m;fw=vert||(le==='fairway'&&monFairway(g,h,end));}}
    if(vert&&cnt<=h.par-2)gir=true;
    pos=end;}
  return {cid:t.cid,pid:t.pid,date:t.date,n:h.n,par:h.par,score:t.score,e:t.score-h.par,depart:t.depart,strokes,sect,gir,putts,pen,fw,drive,fin1,app,longPutt,g,h,
    vert1:!!fin1&&(lie(g,fin1)==='green'||dist(fin1,pin)<.01),sauve:gir?null:t.score<=h.par};
}

/* ---------- les parties du joueur : celles du serveur, et celles qui attendent dans le téléphone ---------- */
// gardées en mémoire tant que l'app est ouverte : au retour sur la page, seules les parties nouvelles ou changées sont relues
let STOCK={qui:null,lignes:{},coups:{},trous:{}};
const enAttente=()=>{try{return Object.values(JSON.parse(localStorage.getItem('tee.envoi.v1'))||{}).filter(e=>e.owner===moi());}catch(e){return [];}};
// la partie se joue-t-elle encore ? Oui tant que ce téléphone la garde ; abandonnée, elle reste sur le serveur sans heure de fin
const ici=id=>{try{return Object.keys(localStorage).some(k=>k.endsWith('.partie.v1')&&JSON.parse(localStorage.getItem(k))?.id===id);}catch(e){return false;}};
export const oublier=id=>{delete STOCK.lignes[id];delete STOCK.coups[id];delete STOCK.trous[id];};
const COLS='trou,numero,genre,lat,lon,club,metres,joue_le';
// les coups d'une liste de parties, par paquets de huit (un paquet tient dans une réponse du serveur, mille lignes)
async function lireCoups(c,ids){const R={};for(const id of ids)R[id]=[];const lots=[];for(let i=0;i<ids.length;i+=8)lots.push(ids.slice(i,i+8));
  const un=async lot=>{for(let a=0;;a+=1000){const q=await c.from('coups').select('partie,'+COLS).in('partie',lot).order('partie').order('trou').order('numero').range(a,a+999);
    if(q.error)throw q.error;for(const {partie,...x} of q.data)(R[partie]=R[partie]||[]).push(x);if(q.data.length<1000)return;}};
  await Promise.all(Array.from({length:Math.min(6,lots.length)},async()=>{while(lots.length)await un(lots.shift());}));
  return R;}
// une partie : son score vient de la carte (scores), ses statistiques des trous dont les coups sont enregistrés
export async function partie(p,coups,attente){
  // un parcours que cette version de l'app ne connaît pas encore (jouée sur le site, relue dans une app pas à jour) : son total seulement, sans écart au par
  const par=PARCOURS[p.parcours]?.par||[],n=par.length||18,sc=(par.length&&p.scores)||[],ordre=Array.from({length:n},(_,i)=>((p.trou_debut||1)-1+i)%n+1);
  const finis=ordre.filter(k=>sc[k-1]!=null).map(k=>({n:k,s:sc[k-1],par:par[k-1]||0,e:sc[k-1]-(par[k-1]||0)}));
  let trous=attente?null:STOCK.trous[p.id];
  if(!trous){trous=[];let g=null;if(FICHIER[p.parcours])try{g=await geo(p.parcours);}catch(e){}
    if(g){const parT={};for(const c of coups||[])(parT[c.trou]=parT[c.trou]||[]).push(c);
      for(const {n:k,s} of finis){const h=g.holes[k];if(!parT[k]||!h)continue;
        trous.push(analyse({g,h,cid:p.parcours,pid:p.id,date:p.debut,score:s,depart:p.depart||'white',
          coups:parT[k].sort((a,b)=>a.numero-b.numero).map(c=>({genre:c.genre,club:c.club,pos:c.lat!=null?local(g,c.lat,c.lon):h.pin}))}));}
      if(!attente)STOCK.trous[p.id]=trous;}}
  const e=finis.reduce((a,x)=>a+x.e,0),enCours=!p.fin&&ici(p.id);
  return {id:p.id,cid:p.parcours,date:p.debut,enCours,attente:!!attente,total:p.total,n,ordre,finis,trous,ligne:p,coups:coups||[],
    s:finis.reduce((a,x)=>a+x.s,0),e,e18:finis.length>=Math.min(9,n)?e/finis.length*18:null, // écart ramené à 18 trous : à partir de neuf trous joués
    suivant:!enCours?0:ordre.find(k=>sc[k-1]==null)||ordre.at(-1)};
}
// → {parties (de la plus ancienne à la plus récente), reseau: false si le serveur n'a pas répondu}, ou null si le joueur a changé entre-temps
export async function charger(){
  const qui=moi();if(STOCK.qui!==qui)STOCK={qui,lignes:{},coups:{},trous:{}};
  let reseau=true;
  try{if(navigator.onLine===false)throw new Error('hors ligne'); // sans attendre les nouveaux essais de la bibliothèque du serveur
    const c=await client();
    const r=await c.from('parties').select('id,parcours,depart,trou_debut,debut,fin,total,trous,scores').order('debut',{ascending:false}).limit(400);
    if(r.error)throw r.error;
    const L=r.data||[],neuves=L.filter(p=>JSON.stringify(p)!==JSON.stringify(STOCK.lignes[p.id])).map(p=>p.id),R=neuves.length?await lireCoups(c,neuves):{};
    if(moi()!==qui)return null;
    for(const id of neuves){delete STOCK.trous[id];STOCK.coups[id]=R[id];}
    STOCK.lignes=Object.fromEntries(L.map(p=>[p.id,p]));}
  catch(e){reseau=false;console.warn('parties',e);}
  const att=enAttente(),vus=new Set([...att.map(e=>e.p.id),...Object.keys(effacees())]); // une partie en attente est plus récente que sa copie du serveur ; une partie supprimée y est peut-être encore
  const P=await Promise.all([...att.map(e=>partie(e.p,e.c,true)),...Object.values(STOCK.lignes).filter(p=>!vus.has(p.id)).map(p=>partie(p,STOCK.coups[p.id]))]);
  if(moi()!==qui)return null;
  P.sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  return {parties:P,reseau};
}
// l'exemple de la page Statistiques (exemple.js) : ses parties n'existent qu'ici, le temps de la visite
let EX={};
export const garderExemple=P=>{EX=Object.fromEntries(P.map(p=>[p.id,p]));};
// une seule partie et ses coups (retour de « revoir un trou » : elle s'ouvre avant que tout le reste soit lu)
export async function chargerUne(id){
  if(EX[id])return EX[id];
  const a=enAttente().find(e=>e.p.id===id);if(a)return partie(a.p,a.c,true);
  if(STOCK.qui===moi()&&STOCK.lignes[id])return partie(STOCK.lignes[id],STOCK.coups[id]);
  const c=await client(),r=await c.from('parties').select('id,parcours,depart,trou_debut,debut,fin,total,trous,scores').eq('id',id).maybeSingle();
  if(r.error)throw r.error;if(!r.data)return null;
  return partie(r.data,(await lireCoups(c,[id]))[id],false);
}

/* ---------- calculs sur une liste de trous joués ---------- */
export function stats(T){
  const n=T.length,k=n?18/n:0,tot=f=>T.reduce((a,t)=>a+f(t),0),cpt=f=>T.filter(f).length;
  const D=T.filter(t=>t.fw!=null),A=T.filter(t=>t.app),rate=T.filter(t=>t.sauve!=null),dr=D.filter(t=>t.drive!=null),q=x=>part(A.filter(t=>t.app.q===x).length,A.length);
  return {n,fw:part(cpt(t=>t.fw),D.length),gir:part(cpt(t=>t.gir),n),putts:n?tot(t=>t.putts)/n:null,sauves:part(rate.filter(t=>t.sauve).length,rate.length),
    drive:moy(dr.map(t=>t.drive)),pen:n?tot(t=>t.pen)*k:null,
    rep:[cpt(t=>t.e<=-1),cpt(t=>t.e===0),cpt(t=>t.e===1),cpt(t=>t.e===2),cpt(t=>t.e>=3)].map(v=>v*k), // birdie ou mieux, par, bogey, double, triple ou plus : par tour de 18 trous
    coups:{put:tot(t=>t.sect.put)*k,app:tot(t=>t.sect.app)*k,dep:tot(t=>t.sect.dep)*k,aut:tot(t=>t.sect.aut)*k,pen:tot(t=>t.pen)*k},
    drives:D,approches:A,green:q('green'),court:q('court'),cote:q('cote'),long:q('long')};
}
// où un drive est tombé, sur un fairway ramené à une largeur commune (de -LARGE à +LARGE) : au-delà, x compte les mètres après le bord
export const LARGE=15;
export function lateral(t){
  if(t.lat!==undefined)return t.lat;
  if(!t.fin1)return t.lat=null;
  const r=repere([t.h.tees[t.depart]||t.h.p[0],...t.h.p.slice(1)],t.fin1),b=bords(t.g,t.h,r.q,r.u)||[-LARGE,LARGE],m=(b[0]+b[1])/2,w=Math.max(2,(b[1]-b[0])/2);
  let x=r.o<b[0]?-LARGE-(b[0]-r.o):r.o>b[1]?LARGE+(r.o-b[1]):(r.o-m)/w*LARGE;
  if(t.fw)x=Math.max(-LARGE+1.5,Math.min(LARGE-1.5,x)); // sur le fairway : toujours entre les deux bords
  return t.lat=x;
}
export function plusLongDrive(T){let b=null;for(const t of T)if(t.drive!=null&&(!b||t.drive>b))b=t.drive;return b;}
export function records(P){
  const T=P.flatMap(p=>p.trous),best=n=>P.filter(p=>!p.enCours&&p.finis.length===n).reduce((a,p)=>a==null||p.e<a?p.e:a,null);
  let serie=0;for(const p of P){let c=0;for(const x of p.finis){c=x.e<=0?c+1:0;serie=Math.max(serie,c);}}
  return {b18:best(18),b9:best(9),drive:plusLongDrive(T),putt:T.reduce((a,t)=>t.longPutt!=null&&t.longPutt>a?t.longPutt:a,0),
    birdies:P.reduce((a,p)=>a+p.finis.filter(x=>x.e<0).length,0),serie};
}
// les clubs, du plus long au plus court : chaque coup de plus de 40 m du drapeau, hors balle perdue (mètres)
export function parClub(T){const par={};
  for(const t of T)for(const s of t.strokes)if(s.club&&s.club!=='PT'&&!s.perdu&&s.m>=5&&s.ds>40)(par[s.club]=par[s.club]||[]).push({m:s.m,date:t.date});
  return Object.entries(par).map(([c,L])=>({c,L,m:moy(L.map(s=>s.m)),mx:Math.max(...L.map(s=>s.m))})).sort((a,b)=>b.m-a.m);}

/* ---------- le plan d'un trou : départ en bas, drapeau en haut (x = écart à droite, y = mètres depuis le départ) ---------- */
export function planTrou(cid,n,depart){
  const g=GEO[cid],h=g&&g.holes[n];if(!h)return null;
  const tee=h.tees[depart]||h.p[0],pin=h.pin,L=dist(tee,pin)||1,u=[(pin[0]-tee[0])/L,(pin[1]-tee[1])/L];
  const loc=p=>{const x=p[0]-tee[0],z=p[1]-tee[1];return [u[0]*z-u[1]*x,x*u[0]+z*u[1]];};
  const jeu=[tee,...h.p.slice(1)],autres=Object.values(g.holes).filter(x=>x.n!==n),ec=(M,p)=>Math.abs(repere(M,p).o),cen=a=>[(a.b[0]+a.b[2])/2,(a.b[1]+a.b[3])/2];
  const zones=[],zone=(k,p)=>zones.push({k,p:p.map(loc)});
  for(const a of g.poly.water||[])if(aire(a.p)>200&&a.p.some(p=>ec(jeu,p)<30))zone('water',a.p); // une piscine de jardin n'est pas un obstacle d'eau
  for(const a of g.poly.fairway||[]){if(a.trous.length===1&&a.trous[0]===n)zone('fairway',a.p);
    else if(!a.trous.length&&ec(jeu,cen(a))<30&&autres.every(x=>ec(x.p,cen(a))>=ec(jeu,cen(a))))zone('fairway',a.p);}
  if((g.poly.fairway||[]).some(a=>a.trous.length>1&&a.trous.includes(n)))for(const p of couloir(g,h))zone('fairway',p);
  for(const a of g.poly.tee||[])if(a.h===n||dist(cen(a),tee)<14)zone('tee',a.p);
  for(const a of g.poly.bunker||[]){const c=cen(a),e=ec(jeu,c);if(e<48&&autres.every(x=>ec(x.p,c)>=e-4))zone('bunker',a.p);}
  for(const a of g.poly.green||[])if(dans(pin,a)||dist(cen(a),pin)<12)zone('green',a.p);
  return {L,loc,zones,ligne:jeu.map(loc),pin:[0,L]};
}
// le fairway de ce trou dans un contour partagé : d'un bord à l'autre, tous les trois mètres le long de la ligne de jeu
function couloir(g,h){const L=longueur(h.p),R=[];let A=null;
  for(let s=0;s<=L+24;s+=3){const c=s<=L?avance(h.p,s):null,a=avance(h.p,Math.max(0,Math.min(L,s)-14)),b=avance(h.p,Math.min(L,s+14)),l=dist(a,b)||1,u=[(b[0]-a[0])/l,(b[1]-a[1])/l];
    const q=c||[h.pin[0]+u[0]*(s-L),h.pin[1]+u[1]*(s-L)],w=bords(g,h,q,u,1.5);
    if(!w){A=null;continue;}
    if(!A)R.push(A={g:[],d:[]});A.g.push([q[0]-u[1]*w[0],q[1]+u[0]*w[0]]);A.d.push([q[0]-u[1]*w[1],q[1]+u[0]*w[1]]);}
  return R.filter(A=>A.g.length>8).map(A=>[...A.g,...A.d.reverse()]);}
