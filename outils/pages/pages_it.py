"""L'italien des pages d'information (Crédits, Mentions légales, Confidentialité, Conditions).

Même principe que pages_en.py : d'abord le texte français, tel qu'il est écrit dans pages_info.py, puis sa traduction.
{0}, {1}… sont les liens, les adresses et les noms que pages_info.py y place.
Après tout changement : python3 outils/pages/pages_info.py, qui dit ce qui manque et ce qui ne sert plus.
Un texte sans traduction reste en français dans la page italienne.

Écriture : on vouvoie (« Lei », avec la majuscule de politesse : Lei, Suo, La), guillemets «…» sans espace, pas d'espace
avant : ; ? !, virgule décimale, et les mots de l'app pour ses écrans et ses boutons : campo (parcours), giro (partie),
partenza (départ), bandiera (drapeau), rilievo (relevé d'un contributeur), nickname (pseudo), «Segnala un problema»,
«Elimina l'account», contributore (contributeur), rilievo (relief), scarpate (talus)."""
MOIS={'janvier':'gennaio','février':'febbraio','mars':'marzo','avril':'aprile','mai':'maggio','juin':'giugno','juillet':'luglio',
      'août':'agosto','septembre':'settembre','octobre':'ottobre','novembre':'novembre','décembre':'dicembre'}
DATE='{j} {m} {a}'          # « 21 décembre 2026 » → « 21 dicembre 2026 »
# En tête des trois pages traduites qui engagent, avant le lien vers le français (relecture juridique du 21 décembre 2026).
# 'information' (mentions, données) : une information doit être comprise de qui la lit, on ne dit pas que seul le français compte.
# 'contrat' (conditions) : le français l'emporte, mais seulement là où les deux versions diffèrent.
NOTES={'information':'Traduzione dall’originale francese.',
       'contrat':'Questa è una traduzione. Se le due versioni differiscono, prevale la versione francese.'}
VOIR='Leggere in francese'
RETOUR='Tornare alla traduzione italiana'

TEXTES={
 # ---------------------------------------------------------------- Crédits
 'Crédits':
   'Crediti',
 "Tee Line s'appuie sur des données et des logiciels ouverts. Voici à qui on les doit.":
   'Tee Line si basa su dati e software aperti. Ecco a chi li dobbiamo.',
 'Cartes des parcours':
   'Mappe dei campi',
 "Les contours des golfs, les greens, les fairways, les bunkers, les plans d'eau et les lignes de jeu viennent d'{0}. © les contributeurs d'OpenStreetMap. Ces données sont disponibles sous la licence Open Database License (ODbL).":
   'I contorni dei campi da golf, i green, i fairway, i bunker, gli specchi d’acqua e le linee di gioco provengono da {0}. © I contributori di OpenStreetMap. Questi dati sono disponibili con licenza Open Database License (ODbL).',
 "Là où OpenStreetMap était incomplet, le tracé est complété à la main d'après les photos aériennes de l'IGN en France, de Geobasis NRW, de la Bayerische Vermessungsverwaltung, de GeoBasis-DE / LGB, du LGL, de GeoBasis-DE/M-V, du LVermGeo SH, du LGLN, du GeoSN, du LVermGeoRP et du LVGL Saarland en Allemagne, du PNOA en Espagne, de la Direção-Geral do Território au Portugal, de Digitaal Vlaanderen et du Service public de Wallonie en Belgique, du DAERA et de Bluesky en Irlande du Nord (Contains public sector information licensed under the Open Government Licence v3.0), de l'Administration du cadastre et de la topographie au Luxembourg (CC0), et d'après la photo satellite Esri World Imagery à l'île Maurice.":
   'Dove OpenStreetMap era incompleto, il tracciato è stato completato a mano in base alle foto aeree dell’IGN in Francia, di Geobasis NRW, della Bayerische Vermessungsverwaltung, di GeoBasis-DE / LGB, del LGL, di GeoBasis-DE/M-V, del LVermGeo SH, del LGLN, del GeoSN, del LVermGeoRP e del LVGL Saarland in Germania, del PNOA in Spagna, della Direção-Geral do Território in Portogallo, di Digitaal Vlaanderen e del Service public de Wallonie in Belgio, del DAERA e di Bluesky in Irlanda del Nord (Contains public sector information licensed under the Open Government Licence v3.0), dell’Administration du cadastre et de la topographie in Lussemburgo (CC0), e in base alla foto satellitare Esri World Imagery a Mauritius.',
 "Chaque parcours détaille ses sources : dans l'app, touchez la ligne « © OpenStreetMap · IGN » sous la carte.":
   'Ogni campo indica le proprie fonti: nell’app, tocchi la riga «© OpenStreetMap · IGN» sotto la mappa.',
 'Relief':
   'Rilievo',
 "<b>France.</b> Le relief, les courbes de niveau, les arbres et les talus sont calculés à partir du LiDAR HD et du RGE ALTI de l'{0}, publiés sous {1}. Source : IGN, données téléchargées en décembre 2026.":
   '<b>Francia.</b> Il rilievo, le curve di livello, gli alberi e le scarpate sono calcolati a partire dal LiDAR HD e dal RGE ALTI dell’{0}, pubblicati con licenza {1}. Fonte: IGN, dati scaricati a dicembre 2026.',
 "<b>Île Maurice.</b> Le relief de Heritage, Mont Choisy et Anahita vient du relevé d'altitude 2021 de la Land Drainage Authority de Maurice.":
   '<b>Mauritius.</b> Il rilievo di Heritage, Mont Choisy e Anahita proviene dal rilevamento altimetrico 2021 della Land Drainage Authority di Mauritius.',
 'https://creativecommons.org/licenses/by/4.0/deed.fr':
   'https://creativecommons.org/licenses/by/4.0/deed.it',
 "<b>Espagne.</b> Le relief et la photo aérienne qui sert à contrôler les tracés viennent du PNOA, le plan national d'orthophotographie aérienne du Sistema Cartográfico Nacional (scne.es), sous licence {0}. Œuvre dérivée de PNOA-LiDAR et de PNOA CC-BY 4.0 scne.es : Tee Line en tire les courbes de niveau et les talus. Une partie du relief est redistribuée par {1}.":
   '<b>Spagna.</b> Il rilievo e la foto aerea usata per controllare i tracciati provengono dal PNOA, il piano nazionale di ortofotografia aerea del Sistema Cartográfico Nacional (scne.es), con licenza {0}. Opera derivata da PNOA-LiDAR e da PNOA CC-BY 4.0 scne.es: Tee Line ne ricava le curve di livello e le scarpate. Una parte del rilievo è ridistribuita da {1}.',
 '<b>Portugal.</b> Le relief et la photo aérienne qui sert à contrôler les tracés viennent de la {0}, sous licence {1} ; le relief est redistribué par {2}. Fonte: Direção-Geral do Território (DGT). Données transformées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Portogallo.</b> Il rilievo e la foto aerea usata per controllare i tracciati provengono dalla {0}, con licenza {1}; il rilievo è ridistribuito da {2}. Fonte: Direção-Geral do Território (DGT). Dati trasformati: Tee Line ne ricava le curve di livello e le scarpate.',
 "<b>Angleterre.</b> Le relief vient des relevés laser de l'{0}, sous {1}, redistribués par {2}. © Environment Agency copyright and/or database right 2022. Contains public sector information licensed under the Open Government Licence v3.0. Tee Line en tire les courbes de niveau et les talus.":
   '<b>Inghilterra.</b> Il rilievo proviene dai dati laser della {0}, con licenza {1}, ridistribuiti da {2}. © Environment Agency copyright and/or database right 2022. Contains public sector information licensed under the Open Government Licence v3.0. Tee Line ne ricava le curve di livello e le scarpate.',
 '<b>Écosse.</b> Le relief vient des relevés laser {0} et de ceux du {1} de 2025 et 2026, sous {2}. Crown copyright Scottish Government, SEPA and Scottish Water (2012). Crown copyright Scottish Government © Crown copyright and database right (2025). Les premiers sont redistribués par {3}. Tee Line en tire les courbes de niveau et les talus.':
   '<b>Scozia.</b> Il rilievo proviene dai dati laser {0} e da quelli del {1} del 2025 e 2026, con licenza {2}. Crown copyright Scottish Government, SEPA and Scottish Water (2012). Crown copyright Scottish Government © Crown copyright and database right (2025). I primi sono ridistribuiti da {3}. Tee Line ne ricava le curve di livello e le scarpate.',
 'gouvernement écossais':
   'governo scozzese',
 '<b>Pays de Galles.</b> Le relief vient des relevés laser du gouvernement gallois et de {0}, sous {1}, redistribués par {2}. Contains Natural Resources Wales information © Natural Resources Wales and Database Right. Tee Line en tire les courbes de niveau et les talus.':
   '<b>Galles.</b> Il rilievo proviene dai dati laser del governo gallese e di {0}, con licenza {1}, ridistribuiti da {2}. Contains Natural Resources Wales information © Natural Resources Wales and Database Right. Tee Line ne ricava le curve di livello e le scarpate.',
 "<b>Pays-Bas.</b> Le relief et la hauteur des arbres viennent de l'{0} (Actueel Hoogtebestand Nederland), domaine public {1}. La photo aérienne qui sert à contrôler les tracés vient de {2}, sous licence {3}.":
   '<b>Paesi Bassi.</b> Il rilievo e l’altezza degli alberi provengono dall’{0} (Actueel Hoogtebestand Nederland), pubblico dominio {1}. La foto aerea usata per controllare i tracciati proviene da {2}, con licenza {3}.',
 "<b>Belgique.</b> En Flandre et à Bruxelles, le relief vient du Digitaal Hoogtemodel Vlaanderen II de l'{0}, sous sa licence de réutilisation gratuite. En Wallonie, il vient des relevés laser du {1}, sous licence {2}. Les deux sont redistribués par {3}. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Les photos aériennes qui servent à compléter les tracés viennent des mêmes services, sous les mêmes licences (Flandre : bevat overheidsinformatie, verkregen onder de modellicentie voor gratis hergebruik Vlaanderen v1.0).":
   '<b>Belgio.</b> Nelle Fiandre e a Bruxelles, il rilievo proviene dal Digitaal Hoogtemodel Vlaanderen II dell’{0}, con la sua licenza di riutilizzo gratuito. In Vallonia, proviene dai dati laser del {1}, con licenza {2}. Entrambi sono ridistribuiti da {3}. Dati modificati: Tee Line ne ricava le curve di livello e le scarpate. Le foto aeree usate per completare i tracciati provengono dagli stessi servizi, con le stesse licenze (Fiandre: bevat overheidsinformatie, verkregen onder de modellicentie voor gratis hergebruik Vlaanderen v1.0).',
 "<b>Martinique et Guadeloupe.</b> Le relief vient du RGE ALTI de l'IGN, sous {0}, redistribué par {1}. Photo aérienne regardée pour contrôler et compléter les tracés : IGN.":
   "<b>Martinica e Guadalupa.</b> Il rilievo proviene dal RGE ALTI dell’IGN, con {0}, ridistribuito da {1}. Foto aerea consultata per controllare e completare i tracciati: IGN.",
 "<b>Sardaigne.</b> Le relief vient du relevé laser côtier de 2008 de la {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau.":
   "<b>Sardegna.</b> Il rilievo proviene dal rilievo laser costiero del 2008 della {0}, con licenza {1}, ridistribuito da {2}. Dati modificati: Tee Line ne ricava le curve di livello.",
 "<b>Islande.</b> Le relief vient d'ÍslandsDEM de {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau. Les tracés viennent d'OpenStreetMap seul.":
   "<b>Islanda.</b> Il rilievo proviene da ÍslandsDEM di {0}, con licenza {1}, ridistribuito da {2}. Dati modificati: Tee Line ne ricava le curve di livello. I tracciati provengono solo da OpenStreetMap.",
 "<b>Hong Kong.</b> Le relief vient du relevé laser de 2020 du Civil Engineering and Development Department, et la photo aérienne qui sert à contrôler et compléter les tracés vient du Lands Department. Source : Government of the Hong Kong Special Administrative Region, {0} et {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
   "<b>Hong Kong.</b> Il rilievo proviene dal rilievo laser del 2020 del Civil Engineering and Development Department, e la foto aerea consultata per controllare e completare i tracciati proviene dal Lands Department. Fonte: Government of the Hong Kong Special Administrative Region, {0} e {1}. Dati modificati: Tee Line ne ricava le curve di livello e le scarpate.",
 "<b>Maroc.</b> À Samanah, les greens, les départs, les fairways et les bunkers sont tracés d'après le carnet de parcours de Patrick F. Lacroix (Odobook), posé sur OpenStreetMap. Pas de relief.":
   '<b>Marocco.</b> A Samanah, i green, i tee, i fairway e i bunker sono tracciati in base alla guida del percorso di Patrick F. Lacroix (Odobook), posizionata su OpenStreetMap. Nessun rilievo.',
 '<b>Danemark.</b> Le relief vient du Danmarks Højdemodel de {0}, sous licence {1}, redistribué par {2}. Indeholder data fra Klimadatastyrelsen, Danmarks Højdemodel, 2025. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Photo aérienne regardée pour contrôler et compléter les tracés : GeoDanmark (orthophoto de printemps 2026), CC BY 4.0.':
   '<b>Danimarca.</b> Il rilievo proviene dal Danmarks Højdemodel di {0}, con licenza {1}, ridistribuito da {2}. Indeholder data fra Klimadatastyrelsen, Danmarks Højdemodel, 2025. Dati modificati: Tee Line ne ricava le curve di livello e le scarpate. Foto aerea consultata per controllare e completare i tracciati: GeoDanmark (ortofoto della primavera 2026), CC BY 4.0.',
 '<b>Suisse.</b> Le relief vient de swissALTI3D, redistribué par {0}. Source : {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Photo aérienne regardée pour contrôler et compléter les tracés : SWISSIMAGE, © swisstopo.':
   '<b>Svizzera.</b> Il rilievo proviene da swissALTI3D, ridistribuito da {0}. Fonte: {1}. Dati modificati: Tee Line ne ricava le curve di livello e le scarpate. Foto aerea consultata per controllare e completare i tracciati: SWISSIMAGE, © swisstopo.',
 'Office fédéral de topographie swisstopo':
   'Ufficio federale di topografia swisstopo',
 '<b>Autriche.</b> Le relief vient des relevés laser du {0} et du Land Salzburg, sous licence {1}, redistribués par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Photo aérienne regardée pour contrôler et compléter les tracés : basemap.at, CC BY 4.0.':
   '<b>Austria.</b> Il rilievo proviene dai dati laser del {0} e del Land Salisburgo, con licenza {1}, ridistribuiti da {2}. Dati modificati: Tee Line ne ricava le curve di livello e le scarpate. Foto aerea consultata per controllare e completare i tracciati: basemap.at, CC BY 4.0.',
 '<b>Norvège.</b> Le relief vient du modèle de terrain de {0}, sous licence {1}, redistribué par {2}. ©Kartverket. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Norvegia.</b> Il rilievo proviene dal modello del terreno di {0}, con licenza {1}, ridistribuito da {2}. ©Kartverket. Dati modificati: Tee Line ne ricava le curve di livello e le scarpate.',
 '<b>Finlande.</b> Le relief vient du modèle altimétrique à 2 m du {0}, sous licence {1}, redistribué par {2}. Contains data from the National Land Survey of Finland, Elevation model 2 m, 2025. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Finlandia.</b> Il rilievo proviene dal modello altimetrico a 2 m del {0}, con licenza {1}, ridistribuito da {2}. Contains data from the National Land Survey of Finland, Elevation model 2 m, 2025. Dati modificati: Tee Line ne ricava le curve di livello e le scarpate.',
 '<b>Tchéquie.</b> Le relief vient du modèle de terrain DMR 4G du {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Cechia.</b> Il rilievo proviene dal modello del terreno DMR 4G del {0}, con licenza {1}, ridistribuito da {2}. Dati modificati: Tee Line ne ricava le curve di livello e le scarpate.',
 '<b>Pologne.</b> Le relief vient du modèle numérique de terrain du {0}, données publiques de la ressource nationale PZGiK, redistribué par {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Polonia.</b> Il rilievo proviene dal modello digitale del terreno del {0}, dati pubblici della risorsa nazionale PZGiK, ridistribuito da {1}. Dati modificati: Tee Line ne ricava le curve di livello e le scarpate.',
 "<b>Slovaquie.</b> Le relief vient du modèle de terrain DMR 5.0 de l'{0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
   '<b>Slovacchia.</b> Il rilievo proviene dal modello del terreno DMR 5.0 dell’{0}, con licenza {1}, ridistribuito da {2}. Dati modificati: Tee Line ne ricava le curve di livello e le scarpate.',
 "<b>Slovénie.</b> Le relief vient des relevés laser (modèle numérique du relief, 2011 à 2015) de l'{0}, sous licence {1}, redistribués par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
   "<b>Slovenia.</b> Il rilievo proviene dai rilevamenti laser (modello digitale del terreno, 2011-2015) dell’{0}, con licenza {1}, ridistribuiti da {2}. Dati modificati: Tee Line ne ricava le curve di livello e le scarpate.",
 "<b>Polynésie française.</b> Le relief vient des {0} (Moorea 2015, Tahiti 2013), sous licence CC BY. Les tracés de Tahiti sont faits d'après la {1} de 2020, sous Licence Ouverte Etalab 2.0. Données modifiées : Tee Line en tire les tracés et les courbes de niveau.":
   '<b>Polinesia Francese.</b> Il rilievo proviene dai {0} (Moorea 2015, Tahiti 2013), con licenza CC BY. I tracciati di Tahiti si basano sulla {1} del 2020, con Licence Ouverte Etalab 2.0. Dati modificati: Tee Line ne ricava i tracciati e le curve di livello.',
 'modèles de terrain de la Direction des affaires foncières':
   'modelli del terreno della Direction des affaires foncières',
 "photo aérienne de la Direction de l'équipement":
   "foto aerea della Direction de l’équipement",
 "<b>Irlande du Nord.</b> Sur la côte, le relief et les arbres viennent du relevé laser NI 3D Coastal Survey de 2021 ({0} et Bluesky), sous {1}. Contains public sector information licensed under the Open Government Licence v3.0. Données modifiées : Tee Line en tire les courbes de niveau, les talus et la place des arbres.":
   "<b>Irlanda del Nord.</b> Sulla costa, il rilievo e gli alberi provengono dal rilevamento laser NI 3D Coastal Survey del 2021 ({0} e Bluesky), con la {1}. Contains public sector information licensed under the Open Government Licence v3.0. Dati modificati: Tee Line ne ricava le curve di livello, le scarpate e la posizione degli alberi.",
 "<b>Italie, relief.</b> Il vient des modèles de terrain de la {0} (DTM 5X5, 2015), de la {1} (DTM 5, ICE 2009-2011) et de la {2} (2012-2013), et ailleurs de {3}, le modèle national de l'Istituto Nazionale di Geofisica e Vulcanologia. Ils sont tous sous licence {4} et redistribués par {5}. Données modifiées : Tee Line en tire les courbes de niveau.":
   "<b>Italia, rilievo.</b> Proviene dai modelli del terreno della {0} (DTM 5X5, 2015), della {1} (DTM 5, ICE 2009-2011) e della {2} (2012-2013), e altrove da {3}, il modello nazionale dell’Istituto Nazionale di Geofisica e Vulcanologia. Sono tutti con licenza {4} e ridistribuiti da {5}. Dati modificati: Tee Line ne ricava le curve di livello.",
 "<b>Arbres.</b> Là où aucun relevé laser ne donne la hauteur des arbres, ils viennent de {0}, sous licence {1}. Meta and World Resources Institute (WRI) - 2026. Version 2 High Resolution Canopy Height Maps (CHMv2). Source imagery for CHM © 2016 Vantor. Données modifiées : Tee Line garde la végétation de 3 m et plus, dans le contour du golf.":
   "<b>Alberi.</b> Dove nessun rilevamento laser dà l’altezza degli alberi, provengono da {0}, con licenza {1}. Meta and World Resources Institute (WRI) - 2026. Version 2 High Resolution Canopy Height Maps (CHMv2). Source imagery for CHM © 2016 Vantor. Dati modificati: Tee Line conserva la vegetazione di 3 m e oltre, entro il perimetro del campo.",
 "la carte mondiale CHMv2":
   "la mappa mondiale CHMv2",
 "<b>Italie.</b> Les tracés sont complétés et contrôlés d'après les photos aériennes de l'{0} (2022 à 2024), sous licence {1}. Dans le Haut-Adige, le relief vient du modèle de terrain de l'Autonome Provinz Bozen - Südtirol (CC0), redistribué par {2}. Données modifiées : Tee Line en tire les tracés et les courbes de niveau.":
   "<b>Italia.</b> I tracciati sono completati e controllati in base alle foto aeree dell’{0} (2022-2024), con licenza {1}. In Alto Adige, il rilievo proviene dal modello del terreno della Provincia autonoma di Bolzano - Alto Adige (CC0), ridistribuito da {2}. Dati modificati: Tee Line ne ricava i tracciati e le curve di livello.",
 "<b>Luxembourg.</b> Le relief vient du LiDAR 2019 de l'{0}, domaine public CC0, redistribué par {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
   '<b>Lussemburgo.</b> Il rilievo proviene dal LiDAR 2019 dell’{0}, pubblico dominio CC0, ridistribuito da {1}. Dati modificati: Tee Line ne ricava le curve di livello e le scarpate.',
 '<b>Estonie.</b> Le relief vient des données altimétriques 2021-2024 du {0}, sous {1}, redistribuées par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Estonia.</b> Il rilievo proviene dai dati altimetrici 2021-2024 del {0}, con {1}, ridistribuiti da {2}. Dati modificati: Tee Line ne ricava le curve di livello e le scarpate.',
 '<b>Chypre.</b> Le relief vient du modèle de terrain 2019 du {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Cipro.</b> Il rilievo proviene dal modello del terreno 2019 del {0}, con licenza {1}, ridistribuito da {2}. Dati modificati: Tee Line ne ricava le curve di livello e le scarpate.',
 'licence de données ouvertes 2025':
   'licenza di dati aperti 2025',
 "modèle numérique d'élévation à haute résolution":
   'modello digitale di elevazione ad alta risoluzione',
 'Licence du gouvernement ouvert - Canada':
   'Open Government Licence - Canada',
 "<b>Canada.</b> Le relief et la hauteur des arbres viennent du {0} de Ressources naturelles Canada. Contient de l'information visée par la {1}.":
   '<b>Canada.</b> Il rilievo e l’altezza degli alberi provengono dal {0} di Natural Resources Canada. Contiene informazioni concesse in licenza secondo la {1}.',
 "<b>Irlande.</b> À Portmarnock, Royal Dublin, Baltray et Druids Glen, le relief et la hauteur des arbres viennent du {0} et de l'Office of Public Works : Contains Irish Public Sector Data (Geological Survey Ireland &amp; the Office of Public Works) licensed under a Creative Commons Attribution 4.0 International ({1}) licence. Les données sont modifiées : maille réduite à 1 m.":
   '<b>Irlanda.</b> A Portmarnock, Royal Dublin, Baltray e Druids Glen, il rilievo e l’altezza degli alberi provengono dal {0} e dall’Office of Public Works: Contains Irish Public Sector Data (Geological Survey Ireland &amp; the Office of Public Works) licensed under a Creative Commons Attribution 4.0 International ({1}) licence. I dati sono modificati: maglia ridotta a 1 m.',
 '<b>Suède.</b> Le relief vient des relevés laser de {0}, sous licence {1}, redistribués par {2}. ©Lantmäteriet, Markhöjdmodell. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Svezia.</b> Il rilievo proviene dai dati laser di {0}, con licenza {1}, ridistribuiti da {2}. ©Lantmäteriet, Markhöjdmodell. Dati modificati: Tee Line ne ricava le curve di livello e le scarpate.',
 # noms de services allemands : laissés tels quels (seul l'allemand les accorde)
 'Hessische Verwaltung für Bodenmanagement und Geoinformation': 'Hessische Verwaltung für Bodenmanagement und Geoinformation',
 'Bayerische Vermessungsverwaltung': 'Bayerische Vermessungsverwaltung',
 '<b>Hesse, Berlin et Hambourg.</b> Le relief vient des relevés laser de la {0} et de la {1}, données ouvertes publiées sous la licence {2}, et, à Hambourg, de {3} (Freie und Hansestadt Hamburg, Landesbetrieb Geoinformation und Vermessung), sous licence {4}. Ces relevés sont redistribués par {5}. Tee Line en tire les courbes de niveau et les talus. La photo aérienne qui sert à contrôler les tracés à Berlin vient de GeoBasis-DE / LGB.':
   '<b>Assia, Berlino e Amburgo.</b> Il rilievo proviene dai dati laser della {0} e della {1}, dati aperti pubblicati con licenza {2}, e, ad Amburgo, del {3} (Freie und Hansestadt Hamburg, Landesbetrieb Geoinformation und Vermessung), con licenza {4}. Questi dati sono ridistribuiti da {5}. Tee Line ne ricava le curve di livello e le scarpate. La foto aerea usata per controllare i tracciati a Berlino proviene da GeoBasis-DE / LGB.',
 '<b>Allemagne.</b> En Rhénanie-du-Nord-Westphalie, le relief, les arbres et la photo aérienne qui sert à contrôler les tracés viennent de {0}, données ouvertes publiées sous la licence {1}. En Bavière, ils viennent de la {2} (www.geodaten.bayern.de), sous licence {3} ; Tee Line en tire les courbes de niveau, les talus et la hauteur des arbres. Dans le Brandebourg, ils viennent de {4} (Landesvermessung und Geobasisinformation Brandenburg), sous licence {5}. Dans le Bade-Wurtemberg, ils viennent du {6} (Landesamt für Geoinformation und Landentwicklung, www.lgl-bw.de), sous la même licence. Dans le Mecklembourg-Poméranie-Occidentale, ils viennent de {7} (© GeoBasis-DE/M-V 2026), sous licence {8}. Dans le Schleswig-Holstein, ils viennent du {9} (© GeoBasis-DE/LVermGeo SH/CC BY 4.0), sous la même licence. En Basse-Saxe, ils viennent du {10} (LGLN (2026), CC BY 4.0), sous la même licence. En Saxe, ils viennent du {11} (GeoSN), sous licence {12}. En Rhénanie-Palatinat, ils viennent du {13} (©GeoBasis-DE / LVermGeoRP 2026, dl-de/by-2-0, www.lvermgeo.rlp.de, données transformées), sous la même licence. Dans la Sarre, la photo aérienne vient du {14} (GeoBasis DE/LVGL-SL (2026)), sous la même licence. Ils sont transformés de la même façon.':
   '<b>Germania.</b> Nella Renania Settentrionale-Vestfalia, il rilievo, gli alberi e la foto aerea usata per controllare i tracciati provengono da {0}, dati aperti pubblicati con licenza {1}. In Baviera, provengono dalla {2} (www.geodaten.bayern.de), con licenza {3}; Tee Line ne ricava le curve di livello, le scarpate e l’altezza degli alberi. Nel Brandeburgo, provengono da {4} (Landesvermessung und Geobasisinformation Brandenburg), con licenza {5}. Nel Baden-Württemberg, provengono dal {6} (Landesamt für Geoinformation und Landentwicklung, www.lgl-bw.de), con la stessa licenza. Nel Meclemburgo-Pomerania Anteriore, provengono da {7} (© GeoBasis-DE/M-V 2026), con licenza {8}. Nello Schleswig-Holstein, provengono dal {9} (© GeoBasis-DE/LVermGeo SH/CC BY 4.0), con la stessa licenza. In Bassa Sassonia, provengono dal {10} (LGLN (2026), CC BY 4.0), con la stessa licenza. In Sassonia, provengono dal {11} (GeoSN), con licenza {12}. Nella Renania-Palatinato, provengono dal {13} (©GeoBasis-DE / LVermGeoRP 2026, dl-de/by-2-0, www.lvermgeo.rlp.de, dati trasformati), con la stessa licenza. Nella Saar, la foto aerea proviene dal {14} (GeoBasis DE/LVGL-SL (2026)), con la stessa licenza. Sono trasformati allo stesso modo.',
 'Cartes de score':
   'Scorecard',
 'Le par, les handicaps et les longueurs des trous viennent des cartes de score. En cas de différence, la carte du club fait foi.':
   'Il par, gli handicap e le lunghezze delle buche provengono dagli scorecard. In caso di differenze, fa fede lo scorecard del circolo.',
 "Une erreur sur un parcours ? Écrivez à {0}, ou utilisez « Signaler un problème » dans l'app.":
   'Un errore su un campo? Scriva a {0}, oppure usi «Segnala un problema» nell’app.',
 'Vent':
   'Vento',
 "Prévisions de {0}, l'Institut météorologique norvégien, sous licence {1}. Tee Line convertit la vitesse en km/h ou en mph et rapporte la direction à l'axe du trou.":
   'Previsioni di {0}, l’Istituto meteorologico norvegese, con licenza {1}. Tee Line converte la velocità in km/h o in mph e riferisce la direzione all’asse della buca.',
 'Clubs de golf':
   'Circoli di golf',
 "Tee Line est une application indépendante. Elle n'est liée à aucun des clubs affichés, et aucun ne la parraine. Les noms des clubs et des parcours servent seulement à désigner les lieux.":
   'Tee Line è un’applicazione indipendente. Non è legata a nessuno dei circoli mostrati, e nessuno di essi la sponsorizza. I nomi dei circoli e dei campi servono solo a indicare i luoghi.',
 'Licence de Tee Line':
   'Licenza di Tee Line',
 "<b>Le code</b> de Tee Line est protégé par le droit d'auteur. © {0}, tous droits réservés. Il ne peut pas être copié, modifié ou redistribué sans accord écrit.":
   '<b>Il codice</b> di Tee Line è protetto dal diritto d’autore. © {0}, tutti i diritti riservati. Non può essere copiato, modificato o ridistribuito senza autorizzazione scritta.',
 "<b>Les fichiers de parcours</b> de Tee Line sont partagés sous la licence {0}, celle d'OpenStreetMap : vous pouvez les réutiliser en citant les sources et en partageant vos propres améliorations sous la même licence. Ils sont en accès libre sur teeline.eu, un fichier par parcours. Pour en recevoir la liste, écrivez-nous. Le relief de l'île Maurice n'est pas compris dans ce partage.":
   '<b>I file dei campi</b> di Tee Line sono condivisi con la licenza {0}, quella di OpenStreetMap: può riutilizzarli citando le fonti e condividendo i Suoi miglioramenti con la stessa licenza. Sono liberamente accessibili su teeline.eu, un file per campo. Per riceverne l’elenco, ci scriva. Il rilievo di Mauritius non è compreso in questa condivisione.',
 'Logiciels libres utilisés':
   'Software libero utilizzato',
 '<b>three.js</b> (affichage de la carte en 3D), avec ses modules OrbitControls et BufferGeometryUtils. © 2010-2024 three.js authors. Licence MIT.':
   '<b>three.js</b> (visualizzazione della mappa in 3D), con i suoi moduli OrbitControls e BufferGeometryUtils. © 2010-2024 three.js authors. Licenza MIT.',
 '<b>supabase-js</b> (lien avec le serveur des comptes). © 2020 Supabase. Licence MIT. Il contient <b>tslib</b>, © Microsoft Corporation, licence 0BSD.':
   '<b>supabase-js</b> (collegamento con il server degli account). © 2020 Supabase. Licenza MIT. Contiene <b>tslib</b>, © Microsoft Corporation, licenza 0BSD.',
 '<b>Capacitor</b> (app iPhone). © 2017-present Drifty Co. Licence MIT.':
   '<b>Capacitor</b> (app per iPhone). © 2017-present Drifty Co. Licenza MIT.',
 "<b>ion-ios-geolocation</b> (position dans l'app iPhone). © 2025 Ionic. Licence MIT.":
   '<b>ion-ios-geolocation</b> (posizione nell’app per iPhone). © 2025 Ionic. Licenza MIT.',
 "<b>Apache Cordova</b> (une partie, reprise par Capacitor dans l'app iPhone). © The Apache Software Foundation. Licence Apache 2.0.":
   '<b>Apache Cordova</b> (una parte, inclusa da Capacitor nell’app per iPhone). © The Apache Software Foundation. Licenza Apache 2.0.',
 'Licence MIT :':
   'Licenza MIT:',
 'Licence 0BSD :':
   'Licenza 0BSD:',
 'Licence Apache 2.0 :':
   'Licenza Apache 2.0:',
 'Polices':
   'Font',
 'IBM Plex Mono et IBM Plex Sans Condensed. © 2017 IBM Corp., nom de police réservé « Plex ». Newsreader. © 2020 The Newsreader Project Authors. Licence {0}.':
   'IBM Plex Mono e IBM Plex Sans Condensed. © 2017 IBM Corp., nome di carattere riservato «Plex». Newsreader. © 2020 The Newsreader Project Authors. Licenza {0}.',
 # ---------------------------------------------------------------- Communs aux quatre pages : leurs noms, le retour, la ligne de contact
 'Mentions légales':
   'Note legali',
 'Confidentialité':
   'Privacy',
 'Conditions':
   'Condizioni',
 'Retour':
   'Indietro',
 'Autres informations':
   'Altre informazioni',
 'Contact : {0} · mise à jour le {1}':
   'Contatto: {0} · aggiornamento: {1}',
 # ---------------------------------------------------------------- Mentions légales
 'Éditeur':
   'Editore',
 'Siège social : {0}.':
   'Sede legale: {0}, Francia.',
 'Registre du commerce et des sociétés de {0}, numéro {1}.':
   'Registro del commercio e delle società (RCS) di {0}, numero {1}.',
 'TVA : {0}.':
   'Partita IVA: {0}.',
 'Téléphone : {0}.':
   'Telefono: {0}.',
 'Email : {0}.':
   'E-mail: {0}.',
 'société par actions simplifiée à associé unique':
   'società per azioni semplificata a socio unico di diritto francese (société par actions simplifiée à associé unique)',
 'euro':
   'euro',
 'Tee Line est éditée par <b>{0}</b>, {1} au capital de {2} {3}.':
   'Tee Line è edita da <b>{0}</b>, {1} con un capitale di {2} {3}.',
 'Directeur de la publication : {0}.':
   'Direttore della pubblicazione: {0}.',
 'Hébergement':
   'Hosting',
 "<b>Le site et l'app</b> (teeline.eu) sont hébergés par OVHcloud : OVH SAS, 2 rue Kellermann, 59100 Roubaix, France. Téléphone : 1007 en France, ou +33 9 72 10 10 07 depuis l'étranger. {0}.":
   '<b>Il sito e l’app</b> (teeline.eu) sono ospitati da OVHcloud: OVH SAS, 2 rue Kellermann, 59100 Roubaix, Francia. Telefono: 1007 in Francia o +33 9 72 10 10 07 dall’estero. {0}.',
 '<b>Les comptes et les parties</b> sont hébergés par Supabase Pte. Ltd., 65 Chulia Street #38-02/03, OCBC Centre, Singapour 049513, sur des serveurs situés à Paris. {0}.':
   '<b>Gli account e i giri</b> sono ospitati da Supabase Pte. Ltd., 65 Chulia Street #38-02/03, OCBC Centre, Singapore 049513, su server situati a Parigi. {0}.',
 'Propriété intellectuelle':
   'Proprietà intellettuale',
 'Le code de Tee Line est protégé par le droit d\'auteur, tous droits réservés. Les fichiers de parcours, eux, sont partagés sous licence ODbL. Le détail des sources et des licences est dans les <a href="credits.html">Crédits</a>.':
   'Il codice di Tee Line è protetto dal diritto d’autore, tutti i diritti riservati. I file dei campi, invece, sono condivisi con licenza ODbL. Il dettaglio delle fonti e delle licenze è nei <a href="credits.html">Crediti</a>.',
 'Le nom « Tee Line » et son logo désignent cette application : merci de ne pas les reprendre pour une autre app sans accord.':
   'Il nome «Tee Line» e il suo logo identificano questa applicazione: La preghiamo di non riutilizzarli per un’altra app senza autorizzazione.',
 'Exactitude des cartes':
   'Esattezza delle mappe',
 'Les cartes, les distances et le relief sont donnés à titre indicatif. Ils dépendent des données disponibles et de la précision du GPS du téléphone. Sur le parcours, les repères du club et vos yeux priment.':
   'Le mappe, le distanze e il rilievo sono forniti a titolo indicativo. Dipendono dai dati disponibili e dalla precisione del GPS del telefono. Sul campo prevalgono gli indicatori del circolo e i Suoi occhi.',
 'Vos données':
   'I Suoi dati',
 'Tout est expliqué dans la page <a href="confidentialite.html">Confidentialité</a>. Les règles d\'usage de l\'app sont dans les <a href="conditions.html">Conditions</a>.':
   'Tutto è spiegato nella pagina <a href="confidentialite.html">Privacy</a>. Le regole d’uso dell’app sono nelle <a href="conditions.html">Condizioni</a>.',
 # ---------------------------------------------------------------- Confidentialité
 'Sans compte, vos parties restent dans le téléphone':
   'Senza account, i Suoi giri restano nel telefono',
 "Votre position aussi. L'app télécharge seulement les cartes et le vent du parcours.":
   'Anche la Sua posizione. L’app scarica soltanto le mappe e il vento del campo.',
 'Ni pub, ni suivi, ni revente':
   'Niente pubblicità, niente tracciamento, niente rivendita',
 "Aucun outil de mesure d'audience, aucun cookie de suivi.":
   'Nessuno strumento di analytics, nessun cookie di tracciamento.',
 'Tout effacer en un geste':
   'Cancellare tutto con un gesto',
 'Supprimer le compte efface vos données du serveur, tout de suite et définitivement.':
   '«Elimina l’account» cancella i Suoi dati dal server, subito e definitivamente.',
 'Qui est responsable':
   'Chi è il titolare del trattamento',
 "Le responsable de vos données est {0}, {1}, {2}, l'éditeur de Tee Line. Pour toute question ou demande : {3}.":
   'Il titolare del trattamento dei Suoi dati è {0}, {1}, {2}, Francia, editore di Tee Line. Per qualsiasi domanda o richiesta: {3}.',
 'Ce que le compte enregistre':
   'Che cosa registra l’account',
 "<b>Votre adresse email</b>, uniquement pour vous connecter à votre compte et répondre à vos messages « Signaler un problème ». Elle n'est ni affichée aux autres joueurs, ni utilisée pour de la publicité.":
   '<b>Il Suo indirizzo e-mail</b>, soltanto per farLa accedere al Suo account e rispondere ai Suoi messaggi «Segnala un problema». Non viene mostrato agli altri giocatori né usato per la pubblicità.',
 "<b>Un identifiant technique donné par Apple</b>, si vous choisissez « Continuer avec Apple » dans l'app iPhone. Il sert seulement à vous reconnaître. Apple nous le transmet avec votre adresse email, ou avec une adresse de relais si vous masquez la vôtre. Nous ne demandons pas votre nom, et nous ne recevons jamais votre mot de passe Apple.":
   '<b>Un identificativo tecnico fornito da Apple</b>, se sceglie «Continua con Apple» nell’app per iPhone. Serve soltanto a riconoscerLa. Apple ce lo trasmette insieme al Suo indirizzo e-mail, oppure con un indirizzo di inoltro se nasconde il Suo. Non Le chiediamo il nome e non riceviamo mai la Sua password Apple.',
 'Si vous choisissez « Continuer avec Apple », Apple sait que vous utilisez Tee Line. Si vous masquez votre adresse, Apple fait aussi suivre les emails que nous vous envoyons. Apple applique alors sa propre politique de confidentialité. Vos parties et votre position ne lui sont pas envoyées.':
   'Se sceglie «Continua con Apple», Apple sa che Lei utilizza Tee Line. Se nasconde il Suo indirizzo, Apple inoltra anche le e-mail che Le inviamo. Apple applica allora la propria informativa sulla privacy. I Suoi giri e la Sua posizione non vengono inviati ad Apple.',
 '<b>Votre pseudo</b> : au départ, le début de votre adresse email, ou « Joueur » si Apple masque votre adresse. Vous pouvez le changer quand vous voulez.':
   '<b>Il Suo nickname</b>: all’inizio, la prima parte del Suo indirizzo e-mail, o «Giocatore» se Apple nasconde il Suo indirizzo. Può cambiarlo quando vuole.',
 '<b>Le type de compte</b> (membre ou contributeur).':
   '<b>Il tipo di account</b> (membro o contributore).',
 "<b>Une clé d'accès Face ID / Touch ID</b>, si vous l'activez dans la version web. Votre visage ou votre empreinte ne quittent jamais votre téléphone : le serveur ne garde qu'une clé publique, inutilisable seule.":
   '<b>Una passkey Face ID / Touch ID</b>, se la attiva nella versione web. Il Suo volto o la Sua impronta non lasciano mai il telefono: il server conserva soltanto una chiave pubblica, inutilizzabile da sola.',
 "<b>Vos parties</b> : le parcours, la couleur de départ, les heures de début et de fin, le score et le par de chaque trou, la version de l'app et celle de la carte et, pour chaque coup, l'heure, le club, la distance, l'endroit où la balle s'est arrêtée, la précision du GPS à cet endroit, le motif d'une pénalité et si vous étiez sur le golf ; pour le premier coup d'un trou, aussi l'endroit d'où vous l'avez joué.":
   '<b>I Suoi giri</b>: il campo, il colore della partenza, l’ora di inizio e di fine, il punteggio e il par di ogni buca, la versione dell’app e quella della mappa e, per ogni colpo, l’ora, il bastone, la distanza, il punto in cui la palla si è fermata, la precisione del GPS in quel punto, il motivo di una penalità e se Lei era sul campo; per il primo colpo di una buca, anche il punto da cui lo ha giocato.',
 "<b>Vos messages « Signaler un problème »</b>, avec le parcours ouvert, la version de l'app et celle du système du téléphone. Ils sont lus seulement par l'éditeur de l'app.":
   '<b>I Suoi messaggi «Segnala un problema»</b>, con il campo aperto, la versione dell’app e quella del sistema del telefono. Sono letti soltanto dall’editore dell’app.',
 '<b>Votre demande pour devenir contributeur</b>, si vous en faites une.':
   '<b>La Sua richiesta di diventare contributore</b>, se ne presenta una.',
 '<b>Vos relevés de départs et de drapeaux</b>, si vous êtes contributeur : la position GPS de chaque relevé, sa précision et votre note.':
   '<b>I Suoi rilievi di partenze e bandiere</b>, se è contributore: la posizione GPS di ogni rilievo, la sua precisione e la Sua nota.',
 'Pourquoi, et de quel droit':
   'Perché, e su quale base giuridica',
 '<b>Faire marcher votre compte</b> (connexion, parties, statistiques) : c\'est le service que vous demandez en créant un compte. La base est le contrat, c\'est-à-dire les <a href="conditions.html">Conditions</a> de l\'app.':
   '<b>Far funzionare il Suo account</b> (accesso, giri, statistiche): è il servizio che Lei richiede creando un account. La base giuridica è il contratto, cioè le <a href="conditions.html">Condizioni</a> dell’app.',
 "<b>Corriger les cartes</b> avec vos signalements et vos relevés : c'est l'intérêt légitime de l'éditeur et des joueurs d'avoir des cartes justes.":
   '<b>Correggere le mappe</b> con le Sue segnalazioni e i Suoi rilievi: è l’interesse legittimo dell’editore e dei giocatori ad avere mappe esatte.',
 "<b>Protéger le service</b> : les hébergeurs gardent des journaux techniques (adresse IP, date, page demandée) pour la sécurité. C'est aussi un intérêt légitime.":
   '<b>Proteggere il servizio</b>: i fornitori di hosting conservano registri tecnici (indirizzo IP, data, pagina richiesta) per la sicurezza. Anche questo è un interesse legittimo.',
 "Vos données ne servent à rien d'autre : pas de publicité, pas de profilage, pas de décision automatique.":
   'I Suoi dati non servono a nient’altro: niente pubblicità, niente profilazione, nessuna decisione automatizzata.',
 "Ce que Tee Line n'enregistre pas":
   'Che cosa Tee Line non registra',
 "Pas de suivi de votre position en continu : la position sert à l'écran pour trouver les golfs proches et calculer les distances. Elle reste dans le téléphone, sauf pour les coups que vous enregistrez avec un compte et, si vous êtes contributeur, pour vos relevés.":
   'Nessun tracciamento continuo della Sua posizione: la posizione serve sullo schermo per trovare i campi vicini e calcolare le distanze. Resta nel telefono, tranne per i colpi che registra con un account e, se è contributore, per i Suoi rilievi.',
 'Pas de mot de passe.':
   'Nessuna password.',
 "Pas de publicité, pas d'outil de mesure d'audience, pas de revente de données.":
   'Niente pubblicità, nessuno strumento di analytics, nessuna rivendita di dati.',
 "Pas de cookies de suivi. L'app utilise seulement le stockage du téléphone pour fonctionner (partie en cours, réglages, dernière position, session de connexion) : aucun bandeau de consentement n'est donc nécessaire.":
   'Nessun cookie di tracciamento. L’app usa soltanto la memoria del telefono per funzionare (giro in corso, impostazioni, ultima posizione, sessione di accesso): non serve quindi alcun banner di consenso.',
 'Qui reçoit les données':
   'Chi riceve i dati',
 '<b>Supabase</b> (Supabase Pte. Ltd.) héberge les comptes et les parties sur des serveurs situés à <b>Paris</b>.':
   '<b>Supabase</b> (Supabase Pte. Ltd.) ospita gli account e i giri su server situati a <b>Parigi</b>.',
 '<b>OVHcloud</b> (OVH SAS, 2 rue Kellermann, 59100 Roubaix, France) héberge le site et l\'app, achemine les emails de connexion et vos messages « Signaler un problème », et héberge la boîte de contact. Il voit votre adresse email, le contenu de ces messages et, comme tout hébergeur, l\'adresse IP de l\'appareil qui charge l\'app.':
   '<b>OVHcloud</b> (OVH SAS, 2 rue Kellermann, 59100 Roubaix, Francia) ospita il sito e l’app, recapita le e-mail di accesso e i Suoi messaggi «Segnala un problema», e ospita la casella di contatto. Vede il Suo indirizzo e-mail, il contenuto di questi messaggi e, come ogni fornitore di hosting, l’indirizzo IP del dispositivo che carica l’app.',
 "<b>GitHub</b> (GitHub, Inc.) garde, pendant 30 jours, une copie de sauvegarde chiffrée de la base.":
   '<b>GitHub</b> (GitHub, Inc.) conserva, per 30 giorni, una copia di backup cifrata della base di dati.',
 '<b>Les autres joueurs</b> ne voient rien de vous.':
   '<b>Gli altri giocatori</b> non vedono nulla di Lei.',
 "Le vent est demandé par le serveur de Tee Line à MET Norway pour la position du golf : votre téléphone n'appelle pas ce service et aucune donnée sur vous ne lui est envoyée.":
   'Il vento viene richiesto dal server di Tee Line a MET Norway per la posizione del campo: il Suo telefono non chiama questo servizio e non gli viene inviato alcun dato su di Lei.',
 "Vos données ne sont ni vendues, ni louées, ni transmises à d'autres sociétés que ces trois prestataires et, dans le cas ci-dessus, Apple.":
   'I Suoi dati non vengono venduti, né affittati, né trasmessi ad altre società oltre a questi tre fornitori e, nel caso indicato sopra, ad Apple.',
 "Ces trois prestataires protègent vos données au moins aussi bien que le dit cette page : Supabase et OVHcloud s'y engagent par contrat, et la copie gardée par GitHub est chiffrée.":
   'Questi tre fornitori proteggono i Suoi dati almeno quanto indicato in questa pagina: Supabase e OVHcloud vi si impegnano per contratto, e la copia conservata da GitHub è cifrata.',
 "Hors de l'Union européenne":
   'Fuori dall’Unione europea',
 "Les comptes sont stockés à Paris. Supabase (Singapour, États-Unis) et GitHub (États-Unis) peuvent toutefois traiter des données hors de l'Union européenne, par exemple pour l'assistance technique ou les sauvegardes. Ces transferts sont encadrés : clauses contractuelles types de la Commission européenne pour Supabase, cadre de protection des données UE-États-Unis (Data Privacy Framework) et clauses contractuelles types pour GitHub.":
   'Gli account sono conservati a Parigi. Supabase (Singapore, Stati Uniti) e GitHub (Stati Uniti) possono tuttavia trattare dati fuori dall’Unione europea, per esempio per l’assistenza tecnica o i backup. Questi trasferimenti sono regolati: clausole contrattuali tipo della Commissione europea per Supabase, quadro UE-USA per la protezione dei dati (Data Privacy Framework) e clausole contrattuali tipo per GitHub.',
 'Combien de temps':
   'Per quanto tempo',
 "<b>Compte, parties, messages, relevés</b> : tant que le compte existe. <b>Supprimer le compte</b>, dans l'app, les efface immédiatement et définitivement. Si vous vous connectiez avec Apple, retirez aussi Tee Line dans les réglages de votre iPhone : votre nom, puis « Se connecter avec Apple ».":
   '<b>Account, giri, messaggi, rilievi</b>: finché esiste l’account. <b>Elimina l’account</b>, nell’app, li cancella subito e definitivamente. Se accedeva con Apple, rimuova anche Tee Line nelle impostazioni del Suo iPhone: il Suo nome, poi «Accedi con Apple».',
 "<b>Messages « Signaler un problème »</b> : une copie arrive par email dans la boîte de contact, avec votre pseudo et votre adresse pour pouvoir vous répondre. Elle y reste un an au plus, même si le compte est supprimé. Pour l'effacer plus tôt, écrivez à {0}.":
   '<b>Messaggi «Segnala un problema»</b>: una copia arriva per e-mail nella casella di contatto, con il Suo nickname e il Suo indirizzo per poterLe rispondere. Vi resta al massimo un anno, anche se l’account viene eliminato. Per farla cancellare prima, scriva a {0}.',
 "<b>Copies de sauvegarde</b> : 30 jours au plus, puis elles s'effacent.":
   '<b>Copie di backup</b>: al massimo 30 giorni, poi vengono cancellate.',
 "<b>Partie jouée sans compte</b> : elle reste dans le téléphone et n'est pas envoyée.":
   '<b>Giro giocato senza account</b>: resta nel telefono e non viene inviato.',
 'Les emplacements de départs et de drapeaux déjà validés restent dans les cartes après la suppression du compte, sans lien avec vous.':
   'Le posizioni di partenze e bandiere già convalidate restano nelle mappe dopo l’eliminazione dell’account, senza alcun legame con Lei.',
 'Vos droits':
   'I Suoi diritti',
 'Vous pouvez à tout moment consulter, corriger, récupérer ou effacer vos données, en limiter l\'usage ou vous y opposer, en écrivant à {0}. La réponse arrive sous un mois. Si elle ne vous satisfait pas, vous pouvez saisir la <a href="https://www.cnil.fr/fr/plaintes" rel="noopener">CNIL</a>, ou l\'autorité de protection des données du pays où vous vivez.':
   'In qualsiasi momento può consultare, correggere, recuperare o cancellare i Suoi dati, limitarne l’uso od opporsi ad esso, scrivendo a {0}. La risposta arriva entro un mese. Se non La soddisfa, può rivolgersi alla <a href="https://www.cnil.fr/fr/plaintes" rel="noopener">CNIL</a>, l’autorità francese per la protezione dei dati, oppure all’autorità per la protezione dei dati del Paese in cui vive.',
 "<b>Pour couper la position</b>, ouvrez les réglages de votre iPhone : « Confidentialité et sécurité », « Service de localisation », « Tee Line », puis « Jamais ». Dans la version web, passez par les réglages de votre navigateur. L'app marche aussi sans la position : vous placez alors la balle en touchant la carte.":
   '<b>Per disattivare la posizione</b>, apra le impostazioni del Suo iPhone: «Privacy e sicurezza», «Localizzazione», «Tee Line», poi «Mai». Nella versione web, usi le impostazioni del Suo browser. L’app funziona anche senza la posizione: in quel caso posizioni la palla toccando la mappa.',
 # ---------------------------------------------------------------- Conditions
 "Conditions d'utilisation":
   'Condizioni d’uso',
 "Les règles du jeu de Tee Line, en clair. Utiliser l'app, c'est les accepter.":
   'Le regole del gioco di Tee Line, in chiaro. Usare l’app significa accettarle.',
 'Le service':
   'Il servizio',
 "Tee Line affiche la carte de parcours de golf, la distance au drapeau avec le GPS du téléphone, et garde vos parties. L'app est éditée par {0}. Elle est gratuite et s'utilise sans compte.":
   'Tee Line mostra la mappa dei campi da golf, la distanza dalla bandiera con il GPS del telefono, e conserva i Suoi giri. L’app è edita da {0}. È gratuita e si usa senza account.',
 'Le compte':
   'L’account',
 "Le compte est facultatif. Il sert à garder vos parties et vos statistiques d'un appareil à l'autre. Il se crée avec une adresse email qui est la vôtre ou, dans l'app iPhone, avec « Continuer avec Apple ». Un compte est personnel.":
   'L’account è facoltativo. Serve a conservare i Suoi giri e le Sue statistiche da un dispositivo all’altro. Si crea con un indirizzo e-mail che sia il Suo oppure, nell’app per iPhone, con «Continua con Apple». Un account è personale.',
 "Si vous avez moins de 16 ans, demandez l'accord d'un parent avant de créer un compte.":
   'Se ha meno di 16 anni, chieda il consenso di un genitore prima di creare un account.',
 "Vous pouvez supprimer votre compte à tout moment, dans l'app. L'éditeur peut fermer un compte utilisé pour nuire au service ou aux autres joueurs.":
   'Può eliminare il Suo account in qualsiasi momento, nell’app. L’editore può chiudere un account usato per nuocere al servizio o agli altri giocatori.',
 'Sur le parcours':
   'Sul campo',
 'Les cartes, les distances, le relief et le vent sont donnés à titre indicatif. Ils dépendent des données disponibles et de la précision du GPS (souvent 3 à 10 mètres). Les repères du club, ses règles locales et les consignes de sécurité priment toujours.':
   'Le mappe, le distanze, il rilievo e il vento sono forniti a titolo indicativo. Dipendono dai dati disponibili e dalla precisione del GPS (spesso da 3 a 10 metri). Gli indicatori del circolo, le sue regole locali e le indicazioni di sicurezza prevalgono sempre.',
 "Regardez autour de vous avant de jouer : l'app ne voit ni les autres joueurs, ni les travaux, ni l'orage.":
   'Si guardi intorno prima di giocare: l’app non vede né gli altri giocatori, né i lavori, né il temporale.',
 "En compétition, vérifiez que l'usage d'un appareil de mesure est autorisé par le règlement.":
   'In gara, verifichi che il regolamento autorizzi l’uso di un dispositivo di misurazione.',
 'Vos contributions':
   'I Suoi contributi',
 'Quand vous signalez une erreur ou envoyez un relevé de départ ou de drapeau, vous acceptez qu\'il serve à corriger les cartes et qu\'il soit publié avec elles sous la licence ouverte ODbL (voir les <a href="credits.html">Crédits</a>). Envoyez seulement des relevés que vous avez faits vous-même.':
   'Quando segnala un errore o invia un rilievo di una partenza o di una bandiera, accetta che serva a correggere le mappe e che sia pubblicato con esse con la licenza aperta ODbL (veda i <a href="credits.html">Crediti</a>). Invii soltanto rilievi che ha fatto Lei stesso.',
 "Ce qui n'est pas permis":
   'Che cosa non è permesso',
 "Chercher à accéder aux données d'autres joueurs, perturber le service, ou envoyer de faux relevés.":
   'Cercare di accedere ai dati di altri giocatori, disturbare il servizio o inviare rilievi falsi.',
 'Copier ou redistribuer le code de l\'app sans accord écrit. Les fichiers de parcours, eux, sont libres : leur licence est dans les <a href="credits.html">Crédits</a>.':
   'Copiare o ridistribuire il codice dell’app senza autorizzazione scritta. I file dei campi, invece, sono liberi: la loro licenza è nei <a href="credits.html">Crediti</a>.',
 'Disponibilité et responsabilité':
   'Disponibilità e responsabilità',
 "Tee Line est fournie telle quelle. L'éditeur fait de son mieux pour qu'elle soit juste et disponible, sans pouvoir le garantir : une carte peut contenir une erreur, le service peut s'interrompre, changer ou s'arrêter.":
   'Tee Line è fornita così com’è. L’editore fa del suo meglio perché sia esatta e disponibile, senza poterlo garantire: una mappa può contenere un errore, il servizio può interrompersi, cambiare o cessare.',
 "L'éditeur ne peut pas être tenu responsable d'un score, d'une balle perdue ou d'un dommage lié à une distance ou une carte inexacte. Cette limite ne joue pas en cas de faute lourde ou intentionnelle de l'éditeur, ni pour un dommage corporel dû à sa faute, ni dans les cas où la loi interdit de limiter la responsabilité. Rien dans ces conditions ne retire les droits que la loi vous donne.":
   'L’editore non può essere ritenuto responsabile di un punteggio, di una palla persa o di un danno legato a una distanza o a una mappa inesatta. Questo limite non vale in caso di colpa grave o dolo dell’editore, né in caso di morte o di danno alla persona dovuti a sua colpa, né nei casi in cui la legge vieta di limitare la responsabilità. Nulla in queste condizioni Le toglie i diritti che la legge Le riconosce.',
 'Changements':
   'Modifiche',
 "Ces conditions peuvent évoluer avec l'app. La date de mise à jour est en bas de page. Si un changement est important, il est annoncé dans l'app.":
   'Queste condizioni possono evolvere con l’app. La data di aggiornamento è in fondo alla pagina. Se una modifica è importante, viene annunciata nell’app.',
 'Droit applicable':
   'Legge applicabile',
 "Ces conditions suivent le droit français. En cas de désaccord, écrivez d'abord au contact ci-dessous : la plupart des problèmes se règlent ainsi. À défaut, les tribunaux français sont compétents. Si vous êtes un consommateur et vivez dans un autre pays, vous gardez la protection des règles impératives de ce pays et vous pouvez aussi saisir les tribunaux du lieu où vous vivez.":
   'Queste condizioni sono regolate dal diritto francese. In caso di disaccordo, scriva prima al contatto indicato qui sotto: la maggior parte dei problemi si risolve così. In mancanza di accordo, sono competenti i tribunali francesi. Se Lei è un consumatore e vive in un altro Paese, conserva la protezione delle norme imperative di quel Paese e può anche rivolgersi ai tribunali del luogo in cui vive.',
}
