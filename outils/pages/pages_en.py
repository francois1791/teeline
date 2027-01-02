"""L'anglais britannique des pages d'information (Crédits, Mentions légales, Confidentialité, Conditions).

Même principe que beta/langues/en.js pour l'app : d'abord le texte français, tel qu'il est écrit dans pages_info.py,
puis sa traduction. {0}, {1}… sont les liens, les adresses et les noms que pages_info.py y place.
Après tout changement : python3 outils/pages/pages_info.py, qui dit ce qui manque et ce qui ne sert plus.
Un texte sans traduction reste en français dans la page anglaise.

Écriture, comme dans l'app : orthographe britannique (licence, colour, metres), apostrophes et guillemets
typographiques (’ “ ”), pas d'espace avant : ; ? !, et les mots de l'app pour ses écrans et ses boutons :
Members (espace membre), My account, Delete my account, Report a problem, Round (partie), Tee (départ),
Pin (drapeau), Reading (relevé), Display name (pseudo), sign-in (connexion), Relief, banks (talus)."""
MOIS={'janvier':'January','février':'February','mars':'March','avril':'April','mai':'May','juin':'June','juillet':'July',
      'août':'August','septembre':'September','octobre':'October','novembre':'November','décembre':'December'}
DATE='{j} {m} {a}'          # « 21 décembre 2026 » → « 21 December 2026 »
# En tête des trois pages traduites qui engagent, avant le lien vers le français (relecture juridique du 21 décembre 2026).
# 'information' (mentions, données) : une information doit être comprise de qui la lit, on ne dit pas que seul le français compte.
# 'contrat' (conditions) : le français l'emporte, mais seulement là où les deux versions diffèrent.
NOTES={'information':'Translated from the French original.',
       'contrat':'This is a translation. If the two versions differ, the French version applies.'}
VOIR='Read it in French'
RETOUR='Back to the English translation'

TEXTES={
 # ---------------------------------------------------------------- Crédits
 'Crédits':
   'Credits',
 "Tee Line s'appuie sur des données et des logiciels ouverts. Voici à qui on les doit.":
   'Tee Line is built on open data and open-source software. Here is who we owe them to.',
 'Cartes des parcours':
   'Course maps',
 "Les contours des golfs, les greens, les fairways, les bunkers, les plans d'eau et les lignes de jeu viennent d'{0}. © les contributeurs d'OpenStreetMap. Ces données sont disponibles sous la licence Open Database License (ODbL).":
   'The outlines of the golf courses, the greens, fairways, bunkers, water features and lines of play come from {0}. © OpenStreetMap contributors. This data is available under the Open Database License (ODbL).',
 "Là où OpenStreetMap était incomplet, le tracé est complété à la main d'après les photos aériennes de l'IGN en France, de Geobasis NRW, de la Bayerische Vermessungsverwaltung, de GeoBasis-DE / LGB, du LGL, de GeoBasis-DE/M-V, du LVermGeo SH, du LGLN, du GeoSN, du LVermGeoRP et du LVGL Saarland en Allemagne, du PNOA en Espagne, de la Direção-Geral do Território au Portugal, de Digitaal Vlaanderen et du Service public de Wallonie en Belgique, du DAERA et de Bluesky en Irlande du Nord (Contains public sector information licensed under the Open Government Licence v3.0), de l'Administration du cadastre et de la topographie au Luxembourg (CC0), et d'après la photo satellite Esri World Imagery à l'île Maurice.":
   'Where OpenStreetMap was incomplete, the layout has been completed by hand from aerial photographs from IGN in France and from Geobasis NRW, the Bayerische Vermessungsverwaltung, GeoBasis-DE / LGB, the LGL, GeoBasis-DE/M-V, LVermGeo SH, the LGLN, GeoSN, LVermGeoRP and LVGL Saarland in Germany, from PNOA in Spain, from the Direção-Geral do Território in Portugal, from Digitaal Vlaanderen and the Service public de Wallonie in Belgium, from DAERA and Bluesky in Northern Ireland (Contains public sector information licensed under the Open Government Licence v3.0), from the Administration du cadastre et de la topographie in Luxembourg (CC0), and from Esri World Imagery satellite imagery in Mauritius.',
 "Chaque parcours détaille ses sources : dans l'app, touchez la ligne « © OpenStreetMap · IGN » sous la carte.":
   'Each course lists its sources: in the app, tap the “© OpenStreetMap · IGN” line under the map.',
 'Relief':
   'Relief',
 "<b>France.</b> Le relief, les courbes de niveau, les arbres et les talus sont calculés à partir du LiDAR HD et du RGE ALTI de l'{0}, publiés sous {1}. Source : IGN, données téléchargées en décembre 2026.":
   '<b>France.</b> The relief, contour lines, trees and banks are computed from the LiDAR HD and RGE ALTI data of {0}, published under the {1} open licence. Source: IGN, data downloaded in December 2026.',
 "<b>Île Maurice.</b> Le relief de Heritage, Mont Choisy et Anahita vient du relevé d'altitude 2021 de la Land Drainage Authority de Maurice.":
   '<b>Mauritius.</b> The relief of Heritage, Mont Choisy and Anahita comes from the 2021 elevation survey by the Land Drainage Authority of Mauritius.',
 'https://creativecommons.org/licenses/by/4.0/deed.fr':
   'https://creativecommons.org/licenses/by/4.0/deed.en',
 "<b>Espagne.</b> Le relief et la photo aérienne qui sert à contrôler les tracés viennent du PNOA, le plan national d'orthophotographie aérienne du Sistema Cartográfico Nacional (scne.es), sous licence {0}. Œuvre dérivée de PNOA-LiDAR et de PNOA CC-BY 4.0 scne.es : Tee Line en tire les courbes de niveau et les talus. Une partie du relief est redistribuée par {1}.":
   '<b>Spain.</b> The relief and the aerial photographs used to check the layouts come from PNOA, the national plan for aerial orthophotography of the Sistema Cartográfico Nacional (scne.es), under the {0} licence. Derived from PNOA-LiDAR and PNOA CC-BY 4.0 scne.es: Tee Line derives the contour lines and banks from it. Part of the relief is redistributed by {1}.',
 "<b>Portugal.</b> Le relief et la photo aérienne qui sert à contrôler les tracés viennent de la {0}, sous licence {1} ; le relief est redistribué par {2}. Fonte: Direção-Geral do Território (DGT). Données transformées : Tee Line en tire les courbes de niveau et les talus.":
  "<b>Portugal.</b> The terrain and the aerial photo used to check the outlines come from the {0}, under the {1} licence; the terrain is redistributed by {2}. Fonte: Direção-Geral do Território (DGT). Transformed data: Tee Line derives contour lines and slopes from it.",
 "<b>Angleterre.</b> Le relief vient des relevés laser de l'{0}, sous {1}, redistribués par {2}. © Environment Agency copyright and/or database right 2022. Contains public sector information licensed under the Open Government Licence v3.0. Tee Line en tire les courbes de niveau et les talus.":
  "<b>England.</b> The terrain comes from laser surveys by the {0}, under the {1}, redistributed by {2}. © Environment Agency copyright and/or database right 2022. Contains public sector information licensed under the Open Government Licence v3.0. Tee Line derives contour lines and slopes from them.",
 "<b>Écosse.</b> Le relief vient des relevés laser {0} et de ceux du {1} de 2025 et 2026, sous {2}. Crown copyright Scottish Government, SEPA and Scottish Water (2012). Crown copyright Scottish Government © Crown copyright and database right (2025). Les premiers sont redistribués par {3}. Tee Line en tire les courbes de niveau et les talus.":
  "<b>Scotland.</b> The terrain comes from the {0} laser surveys and from the {1} surveys of 2025 and 2026, under the {2}. Crown copyright Scottish Government, SEPA and Scottish Water (2012). Crown copyright Scottish Government © Crown copyright and database right (2025). The former are redistributed by {3}. Tee Line derives contour lines and slopes from them.",
 "gouvernement écossais": "Scottish Government",
 "<b>Pays de Galles.</b> Le relief vient des relevés laser du gouvernement gallois et de {0}, sous {1}, redistribués par {2}. Contains Natural Resources Wales information © Natural Resources Wales and Database Right. Tee Line en tire les courbes de niveau et les talus.":
  "<b>Wales.</b> The terrain comes from laser surveys by the Welsh Government and {0}, under the {1}, redistributed by {2}. Contains Natural Resources Wales information © Natural Resources Wales and Database Right. Tee Line derives contour lines and slopes from them.",
 "<b>Pays-Bas.</b> Le relief et la hauteur des arbres viennent de l'{0} (Actueel Hoogtebestand Nederland), domaine public {1}. La photo aérienne qui sert à contrôler les tracés vient de {2}, sous licence {3}.":
  "<b>Netherlands.</b> The terrain and tree heights come from {0} (Actueel Hoogtebestand Nederland), public domain {1}. The aerial photo used to check the course outlines comes from {2}, under the {3} licence.",
 "<b>Belgique.</b> En Flandre et à Bruxelles, le relief vient du Digitaal Hoogtemodel Vlaanderen II de l'{0}, sous sa licence de réutilisation gratuite. En Wallonie, il vient des relevés laser du {1}, sous licence {2}. Les deux sont redistribués par {3}. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Les photos aériennes qui servent à compléter les tracés viennent des mêmes services, sous les mêmes licences (Flandre : bevat overheidsinformatie, verkregen onder de modellicentie voor gratis hergebruik Vlaanderen v1.0).":
  "<b>Belgium.</b> In Flanders and Brussels, the terrain comes from the Digitaal Hoogtemodel Vlaanderen II by the {0}, under its free reuse licence. In Wallonia, it comes from laser surveys by the {1}, under the {2} licence. Both are redistributed by {3}. Modified data: Tee Line derives contour lines and slopes from them. The aerial photographs used to complete the layouts come from the same agencies, under the same licences (Flanders: bevat overheidsinformatie, verkregen onder de modellicentie voor gratis hergebruik Vlaanderen v1.0).",
 "<b>Martinique et Guadeloupe.</b> Le relief vient du RGE ALTI de l'IGN, sous {0}, redistribué par {1}. Photo aérienne regardée pour contrôler et compléter les tracés : IGN.":
   "<b>Martinique and Guadeloupe.</b> The terrain data comes from the IGN’s RGE ALTI, under the {0}, redistributed by {1}. Aerial photo used to check and complete the outlines: IGN.",
 "<b>Sardaigne.</b> Le relief vient du relevé laser côtier de 2008 de la {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau.":
   "<b>Sardinia.</b> The terrain data comes from the 2008 coastal laser survey by the {0}, under the {1} licence, redistributed by {2}. Modified data: Tee Line derives the contour lines from it.",
 "<b>Islande.</b> Le relief vient d'ÍslandsDEM de {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau. Les tracés viennent d'OpenStreetMap seul.":
   "<b>Iceland.</b> The terrain data comes from ÍslandsDEM by {0}, under the {1} licence, redistributed by {2}. Modified data: Tee Line derives the contour lines from it. The outlines come from OpenStreetMap alone.",
 "<b>Hong Kong.</b> Le relief vient du relevé laser de 2020 du Civil Engineering and Development Department, et la photo aérienne qui sert à contrôler et compléter les tracés vient du Lands Department. Source : Government of the Hong Kong Special Administrative Region, {0} et {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
   "<b>Hong Kong.</b> The terrain data comes from the 2020 laser survey by the Civil Engineering and Development Department, and the aerial photo used to check and complete the outlines comes from the Lands Department. Source: Government of the Hong Kong Special Administrative Region, {0} and {1}. Modified data: Tee Line derives the contour lines and slopes from it.",
 "<b>Maroc.</b> À Samanah, les greens, les départs, les fairways et les bunkers sont tracés d'après le carnet de parcours de Patrick F. Lacroix (Odobook), posé sur OpenStreetMap. Pas de relief.":
   '<b>Morocco.</b> At Samanah, the greens, tees, fairways and bunkers are drawn from the course guide by Patrick F. Lacroix (Odobook), placed on OpenStreetMap. No terrain data.',
 "<b>Danemark.</b> Le relief vient du Danmarks Højdemodel de {0}, sous licence {1}, redistribué par {2}. Indeholder data fra Klimadatastyrelsen, Danmarks Højdemodel, 2025. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Photo aérienne regardée pour contrôler et compléter les tracés : GeoDanmark (orthophoto de printemps 2026), CC BY 4.0.":
  "<b>Denmark.</b> The terrain comes from the Danmarks Højdemodel by {0}, under the {1} licence, redistributed by {2}. Indeholder data fra Klimadatastyrelsen, Danmarks Højdemodel, 2025. Modified data: Tee Line derives contour lines and slopes from it. Aerial photo used to check and complete the course outlines: GeoDanmark (spring 2026 orthophoto), CC BY 4.0.",
 "<b>Suisse.</b> Le relief vient de swissALTI3D, redistribué par {0}. Source : {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Photo aérienne regardée pour contrôler et compléter les tracés : SWISSIMAGE, © swisstopo.":
  "<b>Switzerland.</b> The terrain comes from swissALTI3D, redistributed by {0}. Source: {1}. Modified data: Tee Line derives contour lines and slopes from it. Aerial photo used to check and complete the course outlines: SWISSIMAGE, © swisstopo.",
 "Office fédéral de topographie swisstopo":
  "Federal Office of Topography swisstopo",
 "<b>Autriche.</b> Le relief vient des relevés laser du {0} et du Land Salzburg, sous licence {1}, redistribués par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Photo aérienne regardée pour contrôler et compléter les tracés : basemap.at, CC BY 4.0.":
  "<b>Austria.</b> The terrain comes from laser surveys by the {0} and Land Salzburg, under the {1} licence, redistributed by {2}. Modified data: Tee Line derives contour lines and slopes from them. Aerial photo used to check and complete the course outlines: basemap.at, CC BY 4.0.",
 "<b>Norvège.</b> Le relief vient du modèle de terrain de {0}, sous licence {1}, redistribué par {2}. ©Kartverket. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
  "<b>Norway.</b> The terrain comes from the terrain model of {0}, under the {1} licence, redistributed by {2}. ©Kartverket. Modified data: Tee Line derives contour lines and slopes from it.",
 "<b>Finlande.</b> Le relief vient du modèle altimétrique à 2 m du {0}, sous licence {1}, redistribué par {2}. Contains data from the National Land Survey of Finland, Elevation model 2 m, 2025. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
  "<b>Finland.</b> The terrain comes from the 2 m elevation model of the {0}, under the {1} licence, redistributed by {2}. Contains data from the National Land Survey of Finland, Elevation model 2 m, 2025. Modified data: Tee Line derives contour lines and slopes from it.",
 "<b>Tchéquie.</b> Le relief vient du modèle de terrain DMR 4G du {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
  "<b>Czechia.</b> The terrain comes from the DMR 4G terrain model of the {0}, under the {1} licence, redistributed by {2}. Modified data: Tee Line derives contour lines and slopes from it.",
 "<b>Pologne.</b> Le relief vient du modèle numérique de terrain du {0}, données publiques de la ressource nationale PZGiK, redistribué par {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
  "<b>Poland.</b> The terrain comes from the digital terrain model of {0}, public data from the national PZGiK resource, redistributed by {1}. Modified data: Tee Line derives contour lines and slopes from it.",
 "<b>Slovaquie.</b> Le relief vient du modèle de terrain DMR 5.0 de l'{0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
  "<b>Slovakia.</b> The terrain comes from the DMR 5.0 terrain model of {0}, under the {1} licence, redistributed by {2}. Modified data: Tee Line derives contour lines and slopes from it.",
 "<b>Slovénie.</b> Le relief vient des relevés laser (modèle numérique du relief, 2011 à 2015) de l'{0}, sous licence {1}, redistribués par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
   "<b>Slovenia.</b> The terrain comes from the laser surveys (digital terrain model, 2011 to 2015) of the {0}, under the {1} licence, redistributed by {2}. Modified data: Tee Line derives contour lines and slopes from it.",
 "<b>Polynésie française.</b> Le relief vient des {0} (Moorea 2015, Tahiti 2013), sous licence CC BY. Les tracés de Tahiti sont faits d'après la {1} de 2020, sous Licence Ouverte Etalab 2.0. Données modifiées : Tee Line en tire les tracés et les courbes de niveau.":
   '<b>French Polynesia.</b> The terrain comes from the {0} (Moorea 2015, Tahiti 2013), under the CC BY licence. The Tahiti layouts are drawn from the {1} of 2020, under the Licence Ouverte Etalab 2.0. Modified data: Tee Line derives the layouts and contour lines from it.',
 'modèles de terrain de la Direction des affaires foncières':
   'terrain models of the Direction des affaires foncières',
 "photo aérienne de la Direction de l'équipement":
   "aerial photograph of the Direction de l’équipement",
 "<b>Irlande du Nord.</b> Sur la côte, le relief et les arbres viennent du relevé laser NI 3D Coastal Survey de 2021 ({0} et Bluesky), sous {1}. Contains public sector information licensed under the Open Government Licence v3.0. Données modifiées : Tee Line en tire les courbes de niveau, les talus et la place des arbres.":
   "<b>Northern Ireland.</b> On the coast, the terrain and the trees come from the 2021 NI 3D Coastal Survey laser survey ({0} and Bluesky), under the {1}. Contains public sector information licensed under the Open Government Licence v3.0. Modified data: Tee Line derives contour lines, slopes and the position of trees from it.",
 "<b>Italie, relief.</b> Il vient des modèles de terrain de la {0} (DTM 5X5, 2015), de la {1} (DTM 5, ICE 2009-2011) et de la {2} (2012-2013), et ailleurs de {3}, le modèle national de l'Istituto Nazionale di Geofisica e Vulcanologia. Ils sont tous sous licence {4} et redistribués par {5}. Données modifiées : Tee Line en tire les courbes de niveau.":
   "<b>Italy, terrain.</b> It comes from the terrain models of {0} (DTM 5X5, 2015), {1} (DTM 5, ICE 2009-2011) and {2} (2012-2013), and elsewhere from {3}, the national model of the Istituto Nazionale di Geofisica e Vulcanologia. They are all under the {4} licence and redistributed by {5}. Modified data: Tee Line derives contour lines from them.",
 "<b>Arbres.</b> Là où aucun relevé laser ne donne la hauteur des arbres, ils viennent de {0}, sous licence {1}. Meta and World Resources Institute (WRI) - 2026. Version 2 High Resolution Canopy Height Maps (CHMv2). Source imagery for CHM © 2016 Vantor. Données modifiées : Tee Line garde la végétation de 3 m et plus, dans le contour du golf.":
   "<b>Trees.</b> Where no laser survey gives the height of the trees, they come from {0}, under the {1} licence. Meta and World Resources Institute (WRI) - 2026. Version 2 High Resolution Canopy Height Maps (CHMv2). Source imagery for CHM © 2016 Vantor. Modified data: Tee Line keeps vegetation of 3 m and above, within the outline of the golf course.",
 "la carte mondiale CHMv2":
   "the global CHMv2 map",
 "<b>Italie.</b> Les tracés sont complétés et contrôlés d'après les photos aériennes de l'{0} (2022 à 2024), sous licence {1}. Dans le Haut-Adige, le relief vient du modèle de terrain de l'Autonome Provinz Bozen - Südtirol (CC0), redistribué par {2}. Données modifiées : Tee Line en tire les tracés et les courbes de niveau.":
   "<b>Italy.</b> The layouts are completed and checked from the aerial photographs of {0} (2022 to 2024), under the {1} licence. In South Tyrol, the terrain comes from the terrain model of the Autonome Provinz Bozen - Südtirol (CC0), redistributed by {2}. Modified data: Tee Line derives the layouts and contour lines from it.",
 "<b>Luxembourg.</b> Le relief vient du LiDAR 2019 de l'{0}, domaine public CC0, redistribué par {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
  "<b>Luxembourg.</b> The terrain comes from the 2019 LiDAR of the {0}, CC0 public domain, redistributed by {1}. Modified data: Tee Line derives contour lines and slopes from it.",
 "<b>Estonie.</b> Le relief vient des données altimétriques 2021-2024 du {0}, sous {1}, redistribuées par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
  "<b>Estonia.</b> The terrain comes from the 2021-2024 elevation data of the {0}, under the {1}, redistributed by {2}. Modified data: Tee Line derives contour lines and slopes from it.",
 "<b>Chypre.</b> Le relief vient du modèle de terrain 2019 du {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
  "<b>Cyprus.</b> The terrain comes from the 2019 terrain model of the {0}, under the {1} licence, redistributed by {2}. Modified data: Tee Line derives contour lines and slopes from it.",
 "licence de données ouvertes 2025": "2025 open data licence",
 "modèle numérique d'élévation à haute résolution": "High Resolution Digital Elevation Model",
 "Licence du gouvernement ouvert - Canada": "Open Government Licence - Canada",
 "<b>Canada.</b> Le relief et la hauteur des arbres viennent du {0} de Ressources naturelles Canada. Contient de l'information visée par la {1}.":
  "<b>Canada.</b> The terrain and tree heights come from the {0} by Natural Resources Canada. Contains information licensed under the {1}.",
 "<b>Irlande.</b> À Portmarnock, Royal Dublin, Baltray et Druids Glen, le relief et la hauteur des arbres viennent du {0} et de l'Office of Public Works : Contains Irish Public Sector Data (Geological Survey Ireland &amp; the Office of Public Works) licensed under a Creative Commons Attribution 4.0 International ({1}) licence. Les données sont modifiées : maille réduite à 1 m.":
  "<b>Ireland.</b> At Portmarnock, Royal Dublin, Baltray and Druids Glen, the terrain and tree heights come from {0} and the Office of Public Works: Contains Irish Public Sector Data (Geological Survey Ireland &amp; the Office of Public Works) licensed under a Creative Commons Attribution 4.0 International ({1}) licence. The data is modified: resampled to 1 m.",
 "<b>Suède.</b> Le relief vient des relevés laser de {0}, sous licence {1}, redistribués par {2}. ©Lantmäteriet, Markhöjdmodell. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
  "<b>Sweden.</b> The terrain comes from laser surveys by {0}, under the {1} licence, redistributed by {2}. ©Lantmäteriet, Markhöjdmodell. Modified data: Tee Line derives contour lines and slopes from them.",
 # noms de services allemands : laissés tels quels (seul l'allemand les accorde)
 'Hessische Verwaltung für Bodenmanagement und Geoinformation': 'Hessische Verwaltung für Bodenmanagement und Geoinformation',
 'Bayerische Vermessungsverwaltung': 'Bayerische Vermessungsverwaltung',
 '<b>Hesse, Berlin et Hambourg.</b> Le relief vient des relevés laser de la {0} et de la {1}, données ouvertes publiées sous la licence {2}, et, à Hambourg, de {3} (Freie und Hansestadt Hamburg, Landesbetrieb Geoinformation und Vermessung), sous licence {4}. Ces relevés sont redistribués par {5}. Tee Line en tire les courbes de niveau et les talus. La photo aérienne qui sert à contrôler les tracés à Berlin vient de GeoBasis-DE / LGB.':
   '<b>Hesse, Berlin and Hamburg.</b> The terrain comes from the laser surveys of the {0} and the {1}, open data published under the {2} licence, and, in Hamburg, of the {3} (Freie und Hansestadt Hamburg, Landesbetrieb Geoinformation und Vermessung), under the {4} licence. These surveys are redistributed by {5}. Tee Line derives the contour lines and banks from them. The aerial photographs used to check the layouts in Berlin come from GeoBasis-DE / LGB.',
 '<b>Allemagne.</b> En Rhénanie-du-Nord-Westphalie, le relief, les arbres et la photo aérienne qui sert à contrôler les tracés viennent de {0}, données ouvertes publiées sous la licence {1}. En Bavière, ils viennent de la {2} (www.geodaten.bayern.de), sous licence {3} ; Tee Line en tire les courbes de niveau, les talus et la hauteur des arbres. Dans le Brandebourg, ils viennent de {4} (Landesvermessung und Geobasisinformation Brandenburg), sous licence {5}. Dans le Bade-Wurtemberg, ils viennent du {6} (Landesamt für Geoinformation und Landentwicklung, www.lgl-bw.de), sous la même licence. Dans le Mecklembourg-Poméranie-Occidentale, ils viennent de {7} (© GeoBasis-DE/M-V 2026), sous licence {8}. Dans le Schleswig-Holstein, ils viennent du {9} (© GeoBasis-DE/LVermGeo SH/CC BY 4.0), sous la même licence. En Basse-Saxe, ils viennent du {10} (LGLN (2026), CC BY 4.0), sous la même licence. En Saxe, ils viennent du {11} (GeoSN), sous licence {12}. En Rhénanie-Palatinat, ils viennent du {13} (©GeoBasis-DE / LVermGeoRP 2026, dl-de/by-2-0, www.lvermgeo.rlp.de, données transformées), sous la même licence. Dans la Sarre, la photo aérienne vient du {14} (GeoBasis DE/LVGL-SL (2026)), sous la même licence. Ils sont transformés de la même façon.':
   '<b>Germany.</b> In North Rhine-Westphalia, the relief, the trees and the aerial photographs used to check the layouts come from {0}, open data published under the {1} licence. In Bavaria, they come from the {2} (www.geodaten.bayern.de), under the {3} licence; Tee Line derives the contour lines, banks and tree heights from them. In Brandenburg, they come from {4} (Landesvermessung und Geobasisinformation Brandenburg), under the {5} licence. In Baden-Württemberg, they come from the {6} (Landesamt für Geoinformation und Landentwicklung, www.lgl-bw.de), under the same licence. In Mecklenburg-Vorpommern, they come from {7} (© GeoBasis-DE/M-V 2026), under the {8} licence. In Schleswig-Holstein, they come from the {9} (© GeoBasis-DE/LVermGeo SH/CC BY 4.0), under the same licence. In Lower Saxony, they come from the {10} (LGLN (2026), CC BY 4.0), under the same licence. In Saxony, they come from the {11} (GeoSN), under the {12} licence. In Rhineland-Palatinate, they come from the {13} (©GeoBasis-DE / LVermGeoRP 2026, dl-de/by-2-0, www.lvermgeo.rlp.de, data modified), under the same licence. In Saarland, the aerial photograph comes from the {14} (GeoBasis DE/LVGL-SL (2026)), under the same licence. They are processed in the same way.',
 'Cartes de score':
   'Scorecards',
 'Le par, les handicaps et les longueurs des trous viennent des cartes de score. En cas de différence, la carte du club fait foi.':
   'Par, stroke indexes and hole lengths come from scorecards. If anything differs, the club’s own scorecard prevails.',
 "Une erreur sur un parcours ? Écrivez à {0}, ou utilisez « Signaler un problème » dans l'app.":
   'Spotted a mistake on a course? Write to {0}, or use “Report a problem” in the app.',
 'Vent':
   'Wind',
 "Prévisions de {0}, l'Institut météorologique norvégien, sous licence {1}. Tee Line convertit la vitesse en km/h ou en mph et rapporte la direction à l'axe du trou.":
   'Forecasts from {0}, the Norwegian Meteorological Institute, under the {1} licence. Tee Line converts the speed to km/h or mph and gives the direction relative to the line of the hole.',
 'Clubs de golf':
   'Golf clubs',
 "Tee Line est une application indépendante. Elle n'est liée à aucun des clubs affichés, et aucun ne la parraine. Les noms des clubs et des parcours servent seulement à désigner les lieux.":
   'Tee Line is an independent app. It is not affiliated with any of the clubs shown, and none of them endorses it. The names of clubs and courses are used only to identify the places.',
 'Licence de Tee Line':
   'Tee Line licence',
 "<b>Le code</b> de Tee Line est protégé par le droit d'auteur. © {0}, tous droits réservés. Il ne peut pas être copié, modifié ou redistribué sans accord écrit.":
   '<b>The code</b> of Tee Line is protected by copyright. © {0}, all rights reserved. It may not be copied, modified or redistributed without written permission.',
 "<b>Les fichiers de parcours</b> de Tee Line sont partagés sous la licence {0}, celle d'OpenStreetMap : vous pouvez les réutiliser en citant les sources et en partageant vos propres améliorations sous la même licence. Ils sont en accès libre sur teeline.eu, un fichier par parcours. Pour en recevoir la liste, écrivez-nous. Le relief de l'île Maurice n'est pas compris dans ce partage.":
   '<b>The course files</b> of Tee Line are shared under the {0}, the same licence as OpenStreetMap: you may reuse them as long as you credit the sources and share your own improvements under the same licence. They are freely available on teeline.eu, one file per course. To receive the list, write to us. The relief of Mauritius is not included.',
 'Logiciels libres utilisés':
   'Open-source software used',
 '<b>three.js</b> (affichage de la carte en 3D), avec ses modules OrbitControls et BufferGeometryUtils. © 2010-2024 three.js authors. Licence MIT.':
   '<b>three.js</b> (3D display of the map), with its OrbitControls and BufferGeometryUtils modules. © 2010-2024 three.js authors. MIT licence.',
 '<b>supabase-js</b> (lien avec le serveur des comptes). © 2020 Supabase. Licence MIT. Il contient <b>tslib</b>, © Microsoft Corporation, licence 0BSD.':
   '<b>supabase-js</b> (connection to the account server). © 2020 Supabase. MIT licence. It includes <b>tslib</b>, © Microsoft Corporation, 0BSD licence.',
 '<b>Capacitor</b> (app iPhone). © 2017-present Drifty Co. Licence MIT.':
   '<b>Capacitor</b> (iPhone app). © 2017-present Drifty Co. MIT licence.',
 "<b>ion-ios-geolocation</b> (position dans l'app iPhone). © 2025 Ionic. Licence MIT.":
   '<b>ion-ios-geolocation</b> (location in the iPhone app). © 2025 Ionic. MIT licence.',
 "<b>Apache Cordova</b> (une partie, reprise par Capacitor dans l'app iPhone). © The Apache Software Foundation. Licence Apache 2.0.":
   '<b>Apache Cordova</b> (a part of it, included by Capacitor in the iPhone app). © The Apache Software Foundation. Apache 2.0 licence.',
 'Licence MIT :':
   'MIT licence:',
 'Licence 0BSD :':
   '0BSD licence:',
 'Licence Apache 2.0 :':
   'Apache 2.0 licence:',
 'Polices':
   'Fonts',
 'IBM Plex Mono et IBM Plex Sans Condensed. © 2017 IBM Corp., nom de police réservé « Plex ». Newsreader. © 2020 The Newsreader Project Authors. Licence {0}.':
   'IBM Plex Mono and IBM Plex Sans Condensed. © 2017 IBM Corp., with Reserved Font Name “Plex”. Newsreader. © 2020 The Newsreader Project Authors. Both licensed under the {0}.',
 # ---------------------------------------------------------------- Communs aux quatre pages : leurs noms, le retour, la ligne de contact
 'Mentions légales':
   'Legal notice',
 'Confidentialité':
   'Privacy',
 'Conditions':
   'Terms',
 'Retour':
   'Back',
 'Autres informations':
   'Other information',
 'Contact : {0} · mise à jour le {1}':
   'Contact: {0} · updated {1}',
 # ---------------------------------------------------------------- Mentions légales
 'Éditeur':
   'Publisher',
 'Siège social : {0}.':
   'Registered office: {0}, France.',
 'Registre du commerce et des sociétés de {0}, numéro {1}.':
   'Trade and Companies Register (RCS) of {0}, number {1}.',
 'TVA : {0}.':
   'VAT number: {0}.',
 'Téléphone : {0}.':
   'Phone: {0}.',
 'Email : {0}.':
   'Email: {0}.',
 'société par actions simplifiée à associé unique':
   'a French single-shareholder simplified joint-stock company (société par actions simplifiée à associé unique)',
 'euro':
   'euro',
 'Tee Line est éditée par <b>{0}</b>, {1} au capital de {2} {3}.':
   'Tee Line is published by <b>{0}</b>, {1} with a share capital of {2} {3}.',
 'Directeur de la publication : {0}.':
   'Publication director: {0}.',
 'Hébergement':
   'Hosting',
 "<b>Le site et l'app</b> (teeline.eu) sont hébergés par OVHcloud : OVH SAS, 2 rue Kellermann, 59100 Roubaix, France. Téléphone : 1007 en France, ou +33 9 72 10 10 07 depuis l'étranger. {0}.":
   '<b>The site and the app</b> (teeline.eu) are hosted by OVHcloud: OVH SAS, 2 rue Kellermann, 59100 Roubaix, France. Telephone: 1007 in France, or +33 9 72 10 10 07 from abroad. {0}.',
 '<b>Les comptes et les parties</b> sont hébergés par Supabase Pte. Ltd., 65 Chulia Street #38-02/03, OCBC Centre, Singapour 049513, sur des serveurs situés à Paris. {0}.':
   '<b>Accounts and rounds</b> are hosted by Supabase Pte. Ltd., 65 Chulia Street #38-02/03, OCBC Centre, Singapore 049513, on servers located in Paris. {0}.',
 'Propriété intellectuelle':
   'Intellectual property',
 'Le code de Tee Line est protégé par le droit d\'auteur, tous droits réservés. Les fichiers de parcours, eux, sont partagés sous licence ODbL. Le détail des sources et des licences est dans les <a href="credits.html">Crédits</a>.':
   'The code of Tee Line is protected by copyright, all rights reserved. The course files are shared under the ODbL licence. Details of the sources and licences are in the <a href="credits.html">Credits</a>.',
 'Le nom « Tee Line » et son logo désignent cette application : merci de ne pas les reprendre pour une autre app sans accord.':
   'The name “Tee Line” and its logo identify this app: please do not reuse them for another app without permission.',
 'Exactitude des cartes':
   'Accuracy of the maps',
 'Les cartes, les distances et le relief sont donnés à titre indicatif. Ils dépendent des données disponibles et de la précision du GPS du téléphone. Sur le parcours, les repères du club et vos yeux priment.':
   'Maps, distances and relief are given for guidance only. They depend on the data available and on the accuracy of your phone’s GPS. On the course, the club’s markers and your own eyes come first.',
 'Vos données':
   'Your data',
 'Tout est expliqué dans la page <a href="confidentialite.html">Confidentialité</a>. Les règles d\'usage de l\'app sont dans les <a href="conditions.html">Conditions</a>.':
   'Everything is explained on the <a href="confidentialite.html">Privacy</a> page. The rules for using the app are in the <a href="conditions.html">Terms</a>.',
 # ---------------------------------------------------------------- Confidentialité
 'Sans compte, vos parties restent dans le téléphone':
   'Without an account, your rounds stay on your phone',
 "Votre position aussi. L'app télécharge seulement les cartes et le vent du parcours.":
   'So does your location. The app only downloads the course’s maps and wind.',
 'Ni pub, ni suivi, ni revente':
   'No ads, no tracking, no selling of data',
 "Aucun outil de mesure d'audience, aucun cookie de suivi.":
   'No analytics tools, no tracking cookies.',
 'Tout effacer en un geste':
   'Erase everything in one go',
 'Supprimer le compte efface vos données du serveur, tout de suite et définitivement.':
   'Deleting your account erases your data from the server, immediately and permanently.',
 'Qui est responsable':
   'Who is responsible',
 "Le responsable de vos données est {0}, {1}, {2}, l'éditeur de Tee Line. Pour toute question ou demande : {3}.":
   'The data controller is {0}, {1}, {2}, France, the publisher of Tee Line. For any question or request: {3}.',
 'Ce que le compte enregistre':
   'What the account stores',
 "<b>Votre adresse email</b>, uniquement pour vous connecter à votre compte et répondre à vos messages « Signaler un problème ». Elle n'est ni affichée aux autres joueurs, ni utilisée pour de la publicité.":
   '<b>Your email address</b>, only to sign you in to your account and to reply to your “Report a problem” messages. It is neither shown to other players nor used for advertising.',
 "<b>Un identifiant technique donné par Apple</b>, si vous choisissez « Continuer avec Apple » dans l'app iPhone. Il sert seulement à vous reconnaître. Apple nous le transmet avec votre adresse email, ou avec une adresse de relais si vous masquez la vôtre. Nous ne demandons pas votre nom, et nous ne recevons jamais votre mot de passe Apple.":
   '<b>A technical identifier provided by Apple</b>, if you choose “Continue with Apple” in the iPhone app. It is only used to recognise you. Apple sends it to us with your email address, or with a relay address if you hide yours. We do not ask for your name, and we never receive your Apple password.',
 '<b>Votre pseudo</b> : au départ, le début de votre adresse email, ou « Joueur » si Apple masque votre adresse. Vous pouvez le changer quand vous voulez.':
   '<b>Your display name</b>: at first, the beginning of your email address, or “Player” if Apple hides your address. You can change it at any time.',
 '<b>Le type de compte</b> (membre ou contributeur).':
   '<b>The account type</b> (member or contributor).',
 "<b>Une clé d'accès Face ID / Touch ID</b>, si vous l'activez dans la version web. Votre visage ou votre empreinte ne quittent jamais votre téléphone : le serveur ne garde qu'une clé publique, inutilisable seule.":
   '<b>A Face ID / Touch ID passkey</b>, if you turn it on in the web version. Your face or fingerprint never leaves your phone: the server only keeps a public key, which is useless on its own.',
 "<b>Vos parties</b> : le parcours, la couleur de départ, les heures de début et de fin, le score et le par de chaque trou, la version de l'app et celle de la carte et, pour chaque coup, l'heure, le club, la distance, l'endroit où la balle s'est arrêtée, la précision du GPS à cet endroit, le motif d'une pénalité et si vous étiez sur le golf ; pour le premier coup d'un trou, aussi l'endroit d'où vous l'avez joué.":
   '<b>Your rounds</b>: the course, the tee colour, the start and end times, the score and par for each hole, the app version and the map version and, for each shot, the time, the club, the distance, where the ball came to rest, how accurate the GPS was there, the reason for a penalty and whether you were at the course; for the first shot on a hole, also where you played it from.',
 "<b>Vos messages « Signaler un problème »</b>, avec le parcours ouvert, la version de l'app et celle du système du téléphone. Ils sont lus seulement par l'éditeur de l'app.":
   '<b>Your “Report a problem” messages</b>, with the course that was open, the app version and the phone’s system version. They are read only by the app’s publisher.',
 '<b>Votre demande pour devenir contributeur</b>, si vous en faites une.':
   '<b>Your request to become a contributor</b>, if you make one.',
 '<b>Vos relevés de départs et de drapeaux</b>, si vous êtes contributeur : la position GPS de chaque relevé, sa précision et votre note.':
   '<b>Your tee and pin readings</b>, if you are a contributor: the GPS position of each reading, its accuracy and your note.',
 'Pourquoi, et de quel droit':
   'Why, and on what legal basis',
 '<b>Faire marcher votre compte</b> (connexion, parties, statistiques) : c\'est le service que vous demandez en créant un compte. La base est le contrat, c\'est-à-dire les <a href="conditions.html">Conditions</a> de l\'app.':
   '<b>Running your account</b> (sign-in, rounds, statistics): this is the service you ask for when you create an account. The legal basis is the performance of the contract, that is, the app’s <a href="conditions.html">Terms</a>.',
 "<b>Corriger les cartes</b> avec vos signalements et vos relevés : c'est l'intérêt légitime de l'éditeur et des joueurs d'avoir des cartes justes.":
   '<b>Correcting the maps</b> with your reports and readings: the publisher and the players have a legitimate interest in accurate maps.',
 "<b>Protéger le service</b> : les hébergeurs gardent des journaux techniques (adresse IP, date, page demandée) pour la sécurité. C'est aussi un intérêt légitime.":
   '<b>Protecting the service</b>: the hosting providers keep technical logs (IP address, date, page requested) for security. This is also a legitimate interest.',
 "Vos données ne servent à rien d'autre : pas de publicité, pas de profilage, pas de décision automatique.":
   'Your data is used for nothing else: no advertising, no profiling, no automated decisions.',
 "Ce que Tee Line n'enregistre pas":
   'What Tee Line does not store',
 "Pas de suivi de votre position en continu : la position sert à l'écran pour trouver les golfs proches et calculer les distances. Elle reste dans le téléphone, sauf pour les coups que vous enregistrez avec un compte et, si vous êtes contributeur, pour vos relevés.":
   'No continuous tracking of your location: your location is used on screen to find nearby courses and work out distances. It stays on your phone, except for the shots you record with an account and, if you are a contributor, for your readings.',
 'Pas de mot de passe.':
   'No password.',
 "Pas de publicité, pas d'outil de mesure d'audience, pas de revente de données.":
   'No advertising, no analytics tools, no selling of data.',
 "Pas de cookies de suivi. L'app utilise seulement le stockage du téléphone pour fonctionner (partie en cours, réglages, dernière position, session de connexion) : aucun bandeau de consentement n'est donc nécessaire.":
   'No tracking cookies. The app only uses the phone’s storage in order to work (round in progress, settings, last location, sign-in session), so no consent banner is needed.',
 'Qui reçoit les données':
   'Who receives the data',
 '<b>Supabase</b> (Supabase Pte. Ltd.) héberge les comptes et les parties sur des serveurs situés à <b>Paris</b>.':
   '<b>Supabase</b> (Supabase Pte. Ltd.) hosts the accounts and rounds on servers located in <b>Paris</b>.',
 '<b>OVHcloud</b> (OVH SAS, 2 rue Kellermann, 59100 Roubaix, France) héberge le site et l\'app, achemine les emails de connexion et vos messages « Signaler un problème », et héberge la boîte de contact. Il voit votre adresse email, le contenu de ces messages et, comme tout hébergeur, l\'adresse IP de l\'appareil qui charge l\'app.':
   '<b>OVHcloud</b> (OVH SAS, 2 rue Kellermann, 59100 Roubaix, France) hosts the site and the app, delivers the sign-in emails and your “Report a problem” messages, and hosts the contact mailbox. It sees your email address, the content of those messages and, like any hosting provider, the IP address of the device that loads the app.',
 "<b>GitHub</b> (GitHub, Inc.) garde, pendant 30 jours, une copie de sauvegarde chiffrée de la base.":
   '<b>GitHub</b> (GitHub, Inc.) keeps an encrypted backup copy of the database for 30 days.',
 '<b>Les autres joueurs</b> ne voient rien de vous.':
   '<b>Other players</b> see nothing about you.',
 "Le vent est demandé par le serveur de Tee Line à MET Norway pour la position du golf : votre téléphone n'appelle pas ce service et aucune donnée sur vous ne lui est envoyée.":
   'The wind is requested from MET Norway by Tee Line’s server, for the location of the course: your phone does not call this service and no data about you is sent to it.',
 'Si vous choisissez « Continuer avec Apple », Apple sait que vous utilisez Tee Line. Si vous masquez votre adresse, Apple fait aussi suivre les emails que nous vous envoyons. Apple applique alors sa propre politique de confidentialité. Vos parties et votre position ne lui sont pas envoyées.':
   'If you choose “Continue with Apple”, Apple knows that you use Tee Line. If you hide your address, Apple also forwards the emails we send you. Apple then applies its own privacy policy. Your rounds and your location are not sent to it.',
 "Vos données ne sont ni vendues, ni louées, ni transmises à d'autres sociétés que ces trois prestataires et, dans le cas ci-dessus, Apple.":
   'Your data is not sold, rented or passed on to any company other than these three providers and, in the case above, Apple.',
 "Ces trois prestataires protègent vos données au moins aussi bien que le dit cette page : Supabase et OVHcloud s'y engagent par contrat, et la copie gardée par GitHub est chiffrée.":
   'These three providers protect your data at least as well as this page says: Supabase and OVHcloud are bound to do so by contract, and the copy kept by GitHub is encrypted.',
 "Hors de l'Union européenne":
   'Outside the European Union',
 "Les comptes sont stockés à Paris. Supabase (Singapour, États-Unis) et GitHub (États-Unis) peuvent toutefois traiter des données hors de l'Union européenne, par exemple pour l'assistance technique ou les sauvegardes. Ces transferts sont encadrés : clauses contractuelles types de la Commission européenne pour Supabase, cadre de protection des données UE-États-Unis (Data Privacy Framework) et clauses contractuelles types pour GitHub.":
   'Accounts are stored in Paris. However, Supabase (Singapore, United States) and GitHub (United States) may process data outside the European Union, for example for technical support or backups. These transfers are covered by safeguards: the European Commission’s standard contractual clauses for Supabase, and the EU-U.S. Data Privacy Framework and standard contractual clauses for GitHub.',
 'Combien de temps':
   'For how long',
 "<b>Compte, parties, messages, relevés</b> : tant que le compte existe. <b>Supprimer le compte</b>, dans l'app, les efface immédiatement et définitivement. Si vous vous connectiez avec Apple, retirez aussi Tee Line dans les réglages de votre iPhone : votre nom, puis « Se connecter avec Apple ».":
   '<b>Account, rounds, messages, readings</b>: for as long as the account exists. <b>Deleting your account</b>, in the app, erases them immediately and permanently. If you signed in with Apple, also remove Tee Line in your iPhone settings: your name, then “Sign in with Apple”.',
 "<b>Messages « Signaler un problème »</b> : une copie arrive par email dans la boîte de contact, avec votre pseudo et votre adresse pour pouvoir vous répondre. Elle y reste un an au plus, même si le compte est supprimé. Pour l'effacer plus tôt, écrivez à {0}.":
   '<b>“Report a problem” messages</b>: a copy is emailed to the contact mailbox, with your display name and address so that we can reply. It stays there for one year at most, even if the account is deleted. To have it erased sooner, write to {0}.',
 "<b>Copies de sauvegarde</b> : 30 jours au plus, puis elles s'effacent.":
   '<b>Backup copies</b>: 30 days at most, then they are erased.',
 "<b>Partie jouée sans compte</b> : elle reste dans le téléphone et n'est pas envoyée.":
   '<b>A round played without an account</b>: it stays on the phone and is not sent anywhere.',
 'Les emplacements de départs et de drapeaux déjà validés restent dans les cartes après la suppression du compte, sans lien avec vous.':
   'Tee and pin positions that have already been approved stay in the maps after the account is deleted, with no link to you.',
 'Vos droits':
   'Your rights',
 'Vous pouvez à tout moment consulter, corriger, récupérer ou effacer vos données, en limiter l\'usage ou vous y opposer, en écrivant à {0}. La réponse arrive sous un mois. Si elle ne vous satisfait pas, vous pouvez saisir la <a href="https://www.cnil.fr/fr/plaintes" rel="noopener">CNIL</a>, ou l\'autorité de protection des données du pays où vous vivez.':
   'At any time you can access, correct, obtain a copy of or erase your data, restrict its use or object to its use, by writing to {0}. You will receive a reply within one month. If you are not satisfied with it, you can lodge a complaint with the <a href="https://www.cnil.fr/fr/plaintes" rel="noopener">CNIL</a>, the French data protection authority, or with the data protection authority of the country where you live.',
 "<b>Pour couper la position</b>, ouvrez les réglages de votre iPhone : « Confidentialité et sécurité », « Service de localisation », « Tee Line », puis « Jamais ». Dans la version web, passez par les réglages de votre navigateur. L'app marche aussi sans la position : vous placez alors la balle en touchant la carte.":
   '<b>To turn location off</b>, open your iPhone settings: “Privacy &amp; Security”, “Location Services”, “Tee Line”, then “Never”. In the web version, use your browser settings. The app also works without your location: you then place the ball by tapping the map.',
 # ---------------------------------------------------------------- Conditions
 "Conditions d'utilisation":
   'Terms of use',
 "Les règles du jeu de Tee Line, en clair. Utiliser l'app, c'est les accepter.":
   'The rules of Tee Line, in plain words. By using the app, you accept them.',
 'Le service':
   'The service',
 "Tee Line affiche la carte de parcours de golf, la distance au drapeau avec le GPS du téléphone, et garde vos parties. L'app est éditée par {0}. Elle est gratuite et s'utilise sans compte.":
   'Tee Line shows maps of golf courses and the distance to the pin using your phone’s GPS, and keeps your rounds. The app is published by {0}. It is free and can be used without an account.',
 'Le compte':
   'The account',
 "Le compte est facultatif. Il sert à garder vos parties et vos statistiques d'un appareil à l'autre. Il se crée avec une adresse email qui est la vôtre ou, dans l'app iPhone, avec « Continuer avec Apple ». Un compte est personnel.":
   'The account is optional. It is used to keep your rounds and statistics across your devices. It is created with an email address that is your own or, in the iPhone app, with “Continue with Apple”. An account is personal.',
 "Si vous avez moins de 16 ans, demandez l'accord d'un parent avant de créer un compte.":
   'If you are under 16, ask a parent for permission before creating an account.',
 "Vous pouvez supprimer votre compte à tout moment, dans l'app. L'éditeur peut fermer un compte utilisé pour nuire au service ou aux autres joueurs.":
   'You can delete your account at any time, in the app. The publisher may close an account that is used to harm the service or other players.',
 'Sur le parcours':
   'On the course',
 'Les cartes, les distances, le relief et le vent sont donnés à titre indicatif. Ils dépendent des données disponibles et de la précision du GPS (souvent 3 à 10 mètres). Les repères du club, ses règles locales et les consignes de sécurité priment toujours.':
   'Maps, distances, relief and wind are given for guidance only. They depend on the data available and on GPS accuracy (often 3 to 10 metres). The club’s markers, its local rules and safety instructions always come first.',
 "Regardez autour de vous avant de jouer : l'app ne voit ni les autres joueurs, ni les travaux, ni l'orage.":
   'Look around you before you play: the app cannot see other players, maintenance work or thunderstorms.',
 "En compétition, vérifiez que l'usage d'un appareil de mesure est autorisé par le règlement.":
   'In competition, check that the rules allow the use of a distance-measuring device.',
 'Vos contributions':
   'Your contributions',
 'Quand vous signalez une erreur ou envoyez un relevé de départ ou de drapeau, vous acceptez qu\'il serve à corriger les cartes et qu\'il soit publié avec elles sous la licence ouverte ODbL (voir les <a href="credits.html">Crédits</a>). Envoyez seulement des relevés que vous avez faits vous-même.':
   'When you report a mistake or send a tee or pin reading, you agree that it may be used to correct the maps and published with them under the ODbL open licence (see the <a href="credits.html">Credits</a>). Only send readings you have taken yourself.',
 "Ce qui n'est pas permis":
   'What is not allowed',
 "Chercher à accéder aux données d'autres joueurs, perturber le service, ou envoyer de faux relevés.":
   'Trying to access other players’ data, disrupting the service, or sending false readings.',
 'Copier ou redistribuer le code de l\'app sans accord écrit. Les fichiers de parcours, eux, sont libres : leur licence est dans les <a href="credits.html">Crédits</a>.':
   'Copying or redistributing the app’s code without written permission. The course files, on the other hand, are open: their licence is in the <a href="credits.html">Credits</a>.',
 'Disponibilité et responsabilité':
   'Availability and liability',
 "Tee Line est fournie telle quelle. L'éditeur fait de son mieux pour qu'elle soit juste et disponible, sans pouvoir le garantir : une carte peut contenir une erreur, le service peut s'interrompre, changer ou s'arrêter.":
   'Tee Line is provided as is. The publisher does its best to keep it accurate and available, but cannot guarantee it: a map may contain a mistake, and the service may be interrupted, change or stop.',
 "L'éditeur ne peut pas être tenu responsable d'un score, d'une balle perdue ou d'un dommage lié à une distance ou une carte inexacte. Cette limite ne joue pas en cas de faute lourde ou intentionnelle de l'éditeur, ni pour un dommage corporel dû à sa faute, ni dans les cas où la loi interdit de limiter la responsabilité. Rien dans ces conditions ne retire les droits que la loi vous donne.":
   'The publisher cannot be held liable for a score, a lost ball or any damage resulting from an inaccurate distance or map. This limit does not apply to gross negligence or wilful misconduct by the publisher, to death or personal injury caused by its negligence, or wherever the law does not allow liability to be limited. Nothing in these terms takes away the rights the law gives you.',
 'Changements':
   'Changes',
 "Ces conditions peuvent évoluer avec l'app. La date de mise à jour est en bas de page. Si un changement est important, il est annoncé dans l'app.":
   'These terms may change as the app evolves. The date of the last update is at the bottom of the page. If a change is significant, it is announced in the app.',
 'Droit applicable':
   'Governing law',
 "Ces conditions suivent le droit français. En cas de désaccord, écrivez d'abord au contact ci-dessous : la plupart des problèmes se règlent ainsi. À défaut, les tribunaux français sont compétents. Si vous êtes un consommateur et vivez dans un autre pays, vous gardez la protection des règles impératives de ce pays et vous pouvez aussi saisir les tribunaux du lieu où vous vivez.":
   'These terms are governed by French law. If a dispute arises, first write to the contact address below: most problems are settled that way. Failing that, the French courts have jurisdiction. If you are a consumer living in another country, you keep the protection of the mandatory rules of that country and you may also bring your case before the courts of the place where you live.',
}
