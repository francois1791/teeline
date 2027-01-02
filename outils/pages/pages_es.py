"""L'espagnol des pages d'information (Crédits, Mentions légales, Confidentialité, Conditions).

Même principe que pages_en.py : d'abord le texte français, tel qu'il est écrit dans pages_info.py, puis sa traduction.
{0}, {1}… sont les liens, les adresses et les noms que pages_info.py y place.
Après tout changement : python3 outils/pages/pages_info.py, qui dit ce qui manque et ce qui ne sert plus.
Un texte sans traduction reste en français dans la page espagnole.

Écriture : on vouvoie (« usted »), guillemets «…» sans espace, ¿ et ¡ en tête, pas d'espace avant : ; ? !, virgule
décimale, et les mots de l'app pour ses écrans et ses boutons : campo (parcours), vuelta (partie), salida (départ),
bandera (drapeau), medición (relevé), alias (pseudo), «Informar de un problema», «Eliminar la cuenta»,
colaborador (contributeur), relieve, taludes (talus)."""
MOIS={'janvier':'enero','février':'febrero','mars':'marzo','avril':'abril','mai':'mayo','juin':'junio','juillet':'julio',
      'août':'agosto','septembre':'septiembre','octobre':'octubre','novembre':'noviembre','décembre':'diciembre'}
DATE='{j} de {m} de {a}'          # « 21 décembre 2026 » → « 21 de diciembre de 2026 »
# En tête des trois pages traduites qui engagent, avant le lien vers le français (relecture juridique du 21 décembre 2026).
# 'information' (mentions, données) : une information doit être comprise de qui la lit, on ne dit pas que seul le français compte.
# 'contrat' (conditions) : le français l'emporte, mais seulement là où les deux versions diffèrent.
NOTES={'information':'Traducción del original francés.',
       'contrat':'Esto es una traducción. Si las dos versiones difieren, prevalece la versión francesa.'}
VOIR='Leer en francés'
RETOUR='Volver a la traducción al español'

TEXTES={
 # ---------------------------------------------------------------- Crédits
 'Crédits':
   'Créditos',
 "Tee Line s'appuie sur des données et des logiciels ouverts. Voici à qui on les doit.":
   'Tee Line se apoya en datos y programas abiertos. Aquí se indica a quién se los debemos.',
 'Cartes des parcours':
   'Mapas de los campos',
 "Les contours des golfs, les greens, les fairways, les bunkers, les plans d'eau et les lignes de jeu viennent d'{0}. © les contributeurs d'OpenStreetMap. Ces données sont disponibles sous la licence Open Database License (ODbL).":
   'Los contornos de los campos de golf, los greens, las calles, los búnkeres, las láminas de agua y las líneas de juego proceden de {0}. © Colaboradores de OpenStreetMap. Estos datos están disponibles bajo la licencia Open Database License (ODbL).',
 "Là où OpenStreetMap était incomplet, le tracé est complété à la main d'après les photos aériennes de l'IGN en France, de Geobasis NRW, de la Bayerische Vermessungsverwaltung, de GeoBasis-DE / LGB, du LGL, de GeoBasis-DE/M-V, du LVermGeo SH, du LGLN, du GeoSN, du LVermGeoRP et du LVGL Saarland en Allemagne, du PNOA en Espagne, de la Direção-Geral do Território au Portugal, de Digitaal Vlaanderen et du Service public de Wallonie en Belgique, du DAERA et de Bluesky en Irlande du Nord (Contains public sector information licensed under the Open Government Licence v3.0), de l'Administration du cadastre et de la topographie au Luxembourg (CC0), et d'après la photo satellite Esri World Imagery à l'île Maurice.":
   'Donde OpenStreetMap estaba incompleto, el trazado se ha completado a mano a partir de las fotos aéreas del IGN en Francia, de Geobasis NRW, de la Bayerische Vermessungsverwaltung, de GeoBasis-DE / LGB, del LGL, de GeoBasis-DE/M-V, del LVermGeo SH, del LGLN, del GeoSN, del LVermGeoRP y del LVGL Saarland en Alemania, del PNOA en España, de la Direção-Geral do Território en Portugal, de Digitaal Vlaanderen y del Service public de Wallonie en Bélgica, del DAERA y de Bluesky en Irlanda del Norte (Contains public sector information licensed under the Open Government Licence v3.0), de la Administration du cadastre et de la topographie en Luxemburgo (CC0), y a partir de la foto de satélite Esri World Imagery en Mauricio.',
 "Chaque parcours détaille ses sources : dans l'app, touchez la ligne « © OpenStreetMap · IGN » sous la carte.":
   'Cada campo detalla sus fuentes: en la app, toque la línea «© OpenStreetMap · IGN» bajo el mapa.',
 'Relief':
   'Relieve',
 "<b>France.</b> Le relief, les courbes de niveau, les arbres et les talus sont calculés à partir du LiDAR HD et du RGE ALTI de l'{0}, publiés sous {1}. Source : IGN, données téléchargées en décembre 2026.":
   '<b>Francia.</b> El relieve, las curvas de nivel, los árboles y los taludes se calculan a partir del LiDAR HD y del RGE ALTI del {0}, publicados bajo la {1}. Fuente: IGN, datos descargados en diciembre de 2026.',
 "<b>Île Maurice.</b> Le relief de Heritage, Mont Choisy et Anahita vient du relevé d'altitude 2021 de la Land Drainage Authority de Maurice.":
   '<b>Mauricio.</b> El relieve de Heritage, Mont Choisy y Anahita procede del levantamiento altimétrico de 2021 de la Land Drainage Authority de Mauricio.',
 'https://creativecommons.org/licenses/by/4.0/deed.fr':
   'https://creativecommons.org/licenses/by/4.0/deed.es',
 "<b>Espagne.</b> Le relief et la photo aérienne qui sert à contrôler les tracés viennent du PNOA, le plan national d'orthophotographie aérienne du Sistema Cartográfico Nacional (scne.es), sous licence {0}. Œuvre dérivée de PNOA-LiDAR et de PNOA CC-BY 4.0 scne.es : Tee Line en tire les courbes de niveau et les talus. Une partie du relief est redistribuée par {1}.":
   '<b>España.</b> El relieve y la foto aérea que sirve para comprobar los trazados proceden del PNOA, el Plan Nacional de Ortofotografía Aérea del Sistema Cartográfico Nacional (scne.es), bajo licencia {0}. Obra derivada de PNOA-LiDAR y de PNOA CC-BY 4.0 scne.es: Tee Line obtiene de ellos las curvas de nivel y los taludes. Una parte del relieve la redistribuye {1}.',
 '<b>Portugal.</b> Le relief et la photo aérienne qui sert à contrôler les tracés viennent de la {0}, sous licence {1} ; le relief est redistribué par {2}. Fonte: Direção-Geral do Território (DGT). Données transformées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Portugal.</b> El relieve y la foto aérea que sirve para comprobar los trazados proceden de la {0}, bajo licencia {1}; el relieve lo redistribuye {2}. Fonte: Direção-Geral do Território (DGT). Datos transformados: Tee Line obtiene de ellos las curvas de nivel y los taludes.',
 "<b>Angleterre.</b> Le relief vient des relevés laser de l'{0}, sous {1}, redistribués par {2}. © Environment Agency copyright and/or database right 2022. Contains public sector information licensed under the Open Government Licence v3.0. Tee Line en tire les courbes de niveau et les talus.":
   '<b>Inglaterra.</b> El relieve procede de los datos láser de la {0}, bajo la {1}, redistribuidos por {2}. © Environment Agency copyright and/or database right 2022. Contains public sector information licensed under the Open Government Licence v3.0. Tee Line obtiene de ellos las curvas de nivel y los taludes.',
 '<b>Écosse.</b> Le relief vient des relevés laser {0} et de ceux du {1} de 2025 et 2026, sous {2}. Crown copyright Scottish Government, SEPA and Scottish Water (2012). Crown copyright Scottish Government © Crown copyright and database right (2025). Les premiers sont redistribués par {3}. Tee Line en tire les courbes de niveau et les talus.':
   '<b>Escocia.</b> El relieve procede de los datos láser {0} y de los del {1} de 2025 y 2026, bajo la {2}. Crown copyright Scottish Government, SEPA and Scottish Water (2012). Crown copyright Scottish Government © Crown copyright and database right (2025). Los primeros los redistribuye {3}. Tee Line obtiene de ellos las curvas de nivel y los taludes.',
 'gouvernement écossais':
   'Gobierno escocés',
 '<b>Pays de Galles.</b> Le relief vient des relevés laser du gouvernement gallois et de {0}, sous {1}, redistribués par {2}. Contains Natural Resources Wales information © Natural Resources Wales and Database Right. Tee Line en tire les courbes de niveau et les talus.':
   '<b>Gales.</b> El relieve procede de los datos láser del Gobierno galés y de {0}, bajo la {1}, redistribuidos por {2}. Contains Natural Resources Wales information © Natural Resources Wales and Database Right. Tee Line obtiene de ellos las curvas de nivel y los taludes.',
 "<b>Pays-Bas.</b> Le relief et la hauteur des arbres viennent de l'{0} (Actueel Hoogtebestand Nederland), domaine public {1}. La photo aérienne qui sert à contrôler les tracés vient de {2}, sous licence {3}.":
   '<b>Países Bajos.</b> El relieve y la altura de los árboles proceden del {0} (Actueel Hoogtebestand Nederland), dominio público {1}. La foto aérea que sirve para comprobar los trazados procede de {2}, bajo licencia {3}.',
 "<b>Belgique.</b> En Flandre et à Bruxelles, le relief vient du Digitaal Hoogtemodel Vlaanderen II de l'{0}, sous sa licence de réutilisation gratuite. En Wallonie, il vient des relevés laser du {1}, sous licence {2}. Les deux sont redistribués par {3}. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Les photos aériennes qui servent à compléter les tracés viennent des mêmes services, sous les mêmes licences (Flandre : bevat overheidsinformatie, verkregen onder de modellicentie voor gratis hergebruik Vlaanderen v1.0).":
   '<b>Bélgica.</b> En Flandes y en Bruselas, el relieve procede del Digitaal Hoogtemodel Vlaanderen II de la {0}, bajo su licencia de reutilización gratuita. En Valonia, procede de los datos láser del {1}, bajo licencia {2}. Ambos los redistribuye {3}. Datos modificados: Tee Line obtiene de ellos las curvas de nivel y los taludes. Las fotos aéreas que sirven para completar los trazados proceden de los mismos servicios, bajo las mismas licencias (Flandes: bevat overheidsinformatie, verkregen onder de modellicentie voor gratis hergebruik Vlaanderen v1.0).',
 "<b>Martinique et Guadeloupe.</b> Le relief vient du RGE ALTI de l'IGN, sous {0}, redistribué par {1}. Photo aérienne regardée pour contrôler et compléter les tracés : IGN.":
   "<b>Martinica y Guadalupe.</b> El relieve procede del RGE ALTI del IGN, con {0}, redistribuido por {1}. Foto aérea consultada para comprobar y completar los trazados: IGN.",
 "<b>Sardaigne.</b> Le relief vient du relevé laser côtier de 2008 de la {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau.":
   "<b>Cerdeña.</b> El relieve procede del levantamiento láser costero de 2008 de la {0}, con licencia {1}, redistribuido por {2}. Datos modificados: Tee Line obtiene de él las curvas de nivel.",
 "<b>Islande.</b> Le relief vient d'ÍslandsDEM de {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau. Les tracés viennent d'OpenStreetMap seul.":
   "<b>Islandia.</b> El relieve procede de ÍslandsDEM, de {0}, con licencia {1}, redistribuido por {2}. Datos modificados: Tee Line obtiene de él las curvas de nivel. Los trazados proceden solo de OpenStreetMap.",
 "<b>Hong Kong.</b> Le relief vient du relevé laser de 2020 du Civil Engineering and Development Department, et la photo aérienne qui sert à contrôler et compléter les tracés vient du Lands Department. Source : Government of the Hong Kong Special Administrative Region, {0} et {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
   "<b>Hong Kong.</b> El relieve procede del levantamiento láser de 2020 del Civil Engineering and Development Department, y la foto aérea consultada para comprobar y completar los trazados procede del Lands Department. Fuente: Government of the Hong Kong Special Administrative Region, {0} y {1}. Datos modificados: Tee Line obtiene de ellos las curvas de nivel y los taludes.",
 "<b>Maroc.</b> À Samanah, les greens, les départs, les fairways et les bunkers sont tracés d'après le carnet de parcours de Patrick F. Lacroix (Odobook), posé sur OpenStreetMap. Pas de relief.":
   '<b>Marruecos.</b> En Samanah, los greens, los tees, las calles y los búnkeres están trazados a partir del libro de campo de Patrick F. Lacroix (Odobook), situado sobre OpenStreetMap. Sin relieve.',
 '<b>Danemark.</b> Le relief vient du Danmarks Højdemodel de {0}, sous licence {1}, redistribué par {2}. Indeholder data fra Klimadatastyrelsen, Danmarks Højdemodel, 2025. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Photo aérienne regardée pour contrôler et compléter les tracés : GeoDanmark (orthophoto de printemps 2026), CC BY 4.0.':
   '<b>Dinamarca.</b> El relieve procede del Danmarks Højdemodel de {0}, bajo licencia {1}, redistribuido por {2}. Indeholder data fra Klimadatastyrelsen, Danmarks Højdemodel, 2025. Datos modificados: Tee Line obtiene de ellos las curvas de nivel y los taludes. Foto aérea consultada para comprobar y completar los trazados: GeoDanmark (ortofoto de primavera de 2026), CC BY 4.0.',
 '<b>Suisse.</b> Le relief vient de swissALTI3D, redistribué par {0}. Source : {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Photo aérienne regardée pour contrôler et compléter les tracés : SWISSIMAGE, © swisstopo.':
   '<b>Suiza.</b> El relieve procede de swissALTI3D, redistribuido por {0}. Fuente: {1}. Datos modificados: Tee Line obtiene de ellos las curvas de nivel y los taludes. Foto aérea consultada para comprobar y completar los trazados: SWISSIMAGE, © swisstopo.',
 'Office fédéral de topographie swisstopo':
   'Oficina Federal de Topografía swisstopo',
 '<b>Autriche.</b> Le relief vient des relevés laser du {0} et du Land Salzburg, sous licence {1}, redistribués par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Photo aérienne regardée pour contrôler et compléter les tracés : basemap.at, CC BY 4.0.':
   '<b>Austria.</b> El relieve procede de los datos láser del {0} y del Land de Salzburgo, bajo licencia {1}, redistribuidos por {2}. Datos modificados: Tee Line obtiene de ellos las curvas de nivel y los taludes. Foto aérea consultada para comprobar y completar los trazados: basemap.at, CC BY 4.0.',
 '<b>Norvège.</b> Le relief vient du modèle de terrain de {0}, sous licence {1}, redistribué par {2}. ©Kartverket. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Noruega.</b> El relieve procede del modelo del terreno de {0}, bajo licencia {1}, redistribuido por {2}. ©Kartverket. Datos modificados: Tee Line obtiene de ellos las curvas de nivel y los taludes.',
 '<b>Finlande.</b> Le relief vient du modèle altimétrique à 2 m du {0}, sous licence {1}, redistribué par {2}. Contains data from the National Land Survey of Finland, Elevation model 2 m, 2025. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Finlandia.</b> El relieve procede del modelo de elevación de 2 m del {0}, bajo licencia {1}, redistribuido por {2}. Contains data from the National Land Survey of Finland, Elevation model 2 m, 2025. Datos modificados: Tee Line obtiene de ellos las curvas de nivel y los taludes.',
 '<b>Tchéquie.</b> Le relief vient du modèle de terrain DMR 4G du {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Chequia.</b> El relieve procede del modelo del terreno DMR 4G del {0}, bajo licencia {1}, redistribuido por {2}. Datos modificados: Tee Line obtiene de ellos las curvas de nivel y los taludes.',
 '<b>Pologne.</b> Le relief vient du modèle numérique de terrain du {0}, données publiques de la ressource nationale PZGiK, redistribué par {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Polonia.</b> El relieve procede del modelo digital del terreno del {0}, datos públicos del recurso nacional PZGiK, redistribuido por {1}. Datos modificados: Tee Line obtiene de ellos las curvas de nivel y los taludes.',
 "<b>Slovaquie.</b> Le relief vient du modèle de terrain DMR 5.0 de l'{0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
   '<b>Eslovaquia.</b> El relieve procede del modelo del terreno DMR 5.0 de la {0}, bajo licencia {1}, redistribuido por {2}. Datos modificados: Tee Line obtiene de ellos las curvas de nivel y los taludes.',
 "<b>Slovénie.</b> Le relief vient des relevés laser (modèle numérique du relief, 2011 à 2015) de l'{0}, sous licence {1}, redistribués par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
   "<b>Eslovenia.</b> El relieve procede de los levantamientos láser (modelo digital del relieve, 2011 a 2015) de la {0}, bajo licencia {1}, redistribuidos por {2}. Datos modificados: Tee Line obtiene de ellos las curvas de nivel y los taludes.",
 "<b>Polynésie française.</b> Le relief vient des {0} (Moorea 2015, Tahiti 2013), sous licence CC BY. Les tracés de Tahiti sont faits d'après la {1} de 2020, sous Licence Ouverte Etalab 2.0. Données modifiées : Tee Line en tire les tracés et les courbes de niveau.":
   '<b>Polinesia Francesa.</b> El relieve procede de los {0} (Moorea 2015, Tahití 2013), bajo licencia CC BY. Los trazados de Tahití se basan en la {1} de 2020, bajo Licence Ouverte Etalab 2.0. Datos modificados: Tee Line obtiene de ellos los trazados y las curvas de nivel.',
 'modèles de terrain de la Direction des affaires foncières':
   'modelos de terreno de la Direction des affaires foncières',
 "photo aérienne de la Direction de l'équipement":
   "fotografía aérea de la Direction de l’équipement",
 "<b>Irlande du Nord.</b> Sur la côte, le relief et les arbres viennent du relevé laser NI 3D Coastal Survey de 2021 ({0} et Bluesky), sous {1}. Contains public sector information licensed under the Open Government Licence v3.0. Données modifiées : Tee Line en tire les courbes de niveau, les talus et la place des arbres.":
   "<b>Irlanda del Norte.</b> En la costa, el relieve y los árboles proceden del levantamiento láser NI 3D Coastal Survey de 2021 ({0} y Bluesky), bajo la {1}. Contains public sector information licensed under the Open Government Licence v3.0. Datos modificados: Tee Line obtiene de ellos las curvas de nivel, los taludes y la posición de los árboles.",
 "<b>Italie, relief.</b> Il vient des modèles de terrain de la {0} (DTM 5X5, 2015), de la {1} (DTM 5, ICE 2009-2011) et de la {2} (2012-2013), et ailleurs de {3}, le modèle national de l'Istituto Nazionale di Geofisica e Vulcanologia. Ils sont tous sous licence {4} et redistribués par {5}. Données modifiées : Tee Line en tire les courbes de niveau.":
   "<b>Italia, relieve.</b> Procede de los modelos del terreno de la {0} (DTM 5X5, 2015), de la {1} (DTM 5, ICE 2009-2011) y de la {2} (2012-2013), y en el resto del país de {3}, el modelo nacional del Istituto Nazionale di Geofisica e Vulcanologia. Todos están bajo licencia {4} y redistribuidos por {5}. Datos modificados: Tee Line obtiene de ellos las curvas de nivel.",
 "<b>Arbres.</b> Là où aucun relevé laser ne donne la hauteur des arbres, ils viennent de {0}, sous licence {1}. Meta and World Resources Institute (WRI) - 2026. Version 2 High Resolution Canopy Height Maps (CHMv2). Source imagery for CHM © 2016 Vantor. Données modifiées : Tee Line garde la végétation de 3 m et plus, dans le contour du golf.":
   "<b>Árboles.</b> Donde ningún levantamiento láser da la altura de los árboles, proceden de {0}, bajo licencia {1}. Meta and World Resources Institute (WRI) - 2026. Version 2 High Resolution Canopy Height Maps (CHMv2). Source imagery for CHM © 2016 Vantor. Datos modificados: Tee Line conserva la vegetación de 3 m o más, dentro del contorno del campo.",
 "la carte mondiale CHMv2":
   "el mapa mundial CHMv2",
 "<b>Italie.</b> Les tracés sont complétés et contrôlés d'après les photos aériennes de l'{0} (2022 à 2024), sous licence {1}. Dans le Haut-Adige, le relief vient du modèle de terrain de l'Autonome Provinz Bozen - Südtirol (CC0), redistribué par {2}. Données modifiées : Tee Line en tire les tracés et les courbes de niveau.":
   "<b>Italia.</b> Los trazados se completan y comprueban con las fotos aéreas de la {0} (2022 a 2024), bajo licencia {1}. En el Alto Adigio, el relieve procede del modelo del terreno de la Autonome Provinz Bozen - Südtirol (CC0), redistribuido por {2}. Datos modificados: Tee Line obtiene de ellos los trazados y las curvas de nivel.",
 "<b>Luxembourg.</b> Le relief vient du LiDAR 2019 de l'{0}, domaine public CC0, redistribué par {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
   '<b>Luxemburgo.</b> El relieve procede del LiDAR 2019 de la {0}, dominio público CC0, redistribuido por {1}. Datos modificados: Tee Line obtiene de ellos las curvas de nivel y los taludes.',
 '<b>Estonie.</b> Le relief vient des données altimétriques 2021-2024 du {0}, sous {1}, redistribuées par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Estonia.</b> El relieve procede de los datos altimétricos 2021-2024 del {0}, bajo la {1}, redistribuidos por {2}. Datos modificados: Tee Line obtiene de ellos las curvas de nivel y los taludes.',
 '<b>Chypre.</b> Le relief vient du modèle de terrain 2019 du {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Chipre.</b> El relieve procede del modelo del terreno de 2019 del {0}, bajo licencia {1}, redistribuido por {2}. Datos modificados: Tee Line obtiene de ellos las curvas de nivel y los taludes.',
 'licence de données ouvertes 2025':
   'licencia de datos abiertos de 2025',
 "modèle numérique d'élévation à haute résolution":
   'modelo digital de elevación de alta resolución',
 'Licence du gouvernement ouvert - Canada':
   'Open Government Licence - Canada',
 "<b>Canada.</b> Le relief et la hauteur des arbres viennent du {0} de Ressources naturelles Canada. Contient de l'information visée par la {1}.":
   '<b>Canadá.</b> El relieve y la altura de los árboles proceden del {0} de Natural Resources Canada. Contiene información sujeta a la {1}.',
 "<b>Irlande.</b> À Portmarnock, Royal Dublin, Baltray et Druids Glen, le relief et la hauteur des arbres viennent du {0} et de l'Office of Public Works : Contains Irish Public Sector Data (Geological Survey Ireland &amp; the Office of Public Works) licensed under a Creative Commons Attribution 4.0 International ({1}) licence. Les données sont modifiées : maille réduite à 1 m.":
   '<b>Irlanda.</b> En Portmarnock, Royal Dublin, Baltray y Druids Glen, el relieve y la altura de los árboles proceden del {0} y de la Office of Public Works: Contains Irish Public Sector Data (Geological Survey Ireland &amp; the Office of Public Works) licensed under a Creative Commons Attribution 4.0 International ({1}) licence. Los datos están modificados: malla reducida a 1 m.',
 '<b>Suède.</b> Le relief vient des relevés laser de {0}, sous licence {1}, redistribués par {2}. ©Lantmäteriet, Markhöjdmodell. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Suecia.</b> El relieve procede de los datos láser de {0}, bajo licencia {1}, redistribuidos por {2}. ©Lantmäteriet, Markhöjdmodell. Datos modificados: Tee Line obtiene de ellos las curvas de nivel y los taludes.',
 # noms de services allemands : laissés tels quels (seul l'allemand les accorde)
 'Hessische Verwaltung für Bodenmanagement und Geoinformation': 'Hessische Verwaltung für Bodenmanagement und Geoinformation',
 'Bayerische Vermessungsverwaltung': 'Bayerische Vermessungsverwaltung',
 '<b>Hesse, Berlin et Hambourg.</b> Le relief vient des relevés laser de la {0} et de la {1}, données ouvertes publiées sous la licence {2}, et, à Hambourg, de {3} (Freie und Hansestadt Hamburg, Landesbetrieb Geoinformation und Vermessung), sous licence {4}. Ces relevés sont redistribués par {5}. Tee Line en tire les courbes de niveau et les talus. La photo aérienne qui sert à contrôler les tracés à Berlin vient de GeoBasis-DE / LGB.':
   '<b>Hesse, Berlín y Hamburgo.</b> El relieve procede de los datos láser de la {0} y de la {1}, datos abiertos publicados bajo la licencia {2}, y, en Hamburgo, del {3} (Freie und Hansestadt Hamburg, Landesbetrieb Geoinformation und Vermessung), bajo licencia {4}. Estos datos los redistribuye {5}. Tee Line obtiene de ellos las curvas de nivel y los taludes. La foto aérea que sirve para comprobar los trazados en Berlín procede de GeoBasis-DE / LGB.',
 '<b>Allemagne.</b> En Rhénanie-du-Nord-Westphalie, le relief, les arbres et la photo aérienne qui sert à contrôler les tracés viennent de {0}, données ouvertes publiées sous la licence {1}. En Bavière, ils viennent de la {2} (www.geodaten.bayern.de), sous licence {3} ; Tee Line en tire les courbes de niveau, les talus et la hauteur des arbres. Dans le Brandebourg, ils viennent de {4} (Landesvermessung und Geobasisinformation Brandenburg), sous licence {5}. Dans le Bade-Wurtemberg, ils viennent du {6} (Landesamt für Geoinformation und Landentwicklung, www.lgl-bw.de), sous la même licence. Dans le Mecklembourg-Poméranie-Occidentale, ils viennent de {7} (© GeoBasis-DE/M-V 2026), sous licence {8}. Dans le Schleswig-Holstein, ils viennent du {9} (© GeoBasis-DE/LVermGeo SH/CC BY 4.0), sous la même licence. En Basse-Saxe, ils viennent du {10} (LGLN (2026), CC BY 4.0), sous la même licence. En Saxe, ils viennent du {11} (GeoSN), sous licence {12}. En Rhénanie-Palatinat, ils viennent du {13} (©GeoBasis-DE / LVermGeoRP 2026, dl-de/by-2-0, www.lvermgeo.rlp.de, données transformées), sous la même licence. Dans la Sarre, la photo aérienne vient du {14} (GeoBasis DE/LVGL-SL (2026)), sous la même licence. Ils sont transformés de la même façon.':
   '<b>Alemania.</b> En Renania del Norte-Westfalia, el relieve, los árboles y la foto aérea que sirve para comprobar los trazados proceden de {0}, datos abiertos publicados bajo la licencia {1}. En Baviera, proceden de la {2} (www.geodaten.bayern.de), bajo licencia {3}; Tee Line obtiene de ellos las curvas de nivel, los taludes y la altura de los árboles. En Brandeburgo, proceden de {4} (Landesvermessung und Geobasisinformation Brandenburg), bajo licencia {5}. En Baden-Wurtemberg, proceden del {6} (Landesamt für Geoinformation und Landentwicklung, www.lgl-bw.de), bajo la misma licencia. En Mecklemburgo-Pomerania Occidental, proceden de {7} (© GeoBasis-DE/M-V 2026), bajo licencia {8}. En Schleswig-Holstein, proceden del {9} (© GeoBasis-DE/LVermGeo SH/CC BY 4.0), bajo la misma licencia. En Baja Sajonia, proceden del {10} (LGLN (2026), CC BY 4.0), bajo la misma licencia. En Sajonia, proceden del {11} (GeoSN), bajo licencia {12}. En Renania-Palatinado, proceden del {13} (©GeoBasis-DE / LVermGeoRP 2026, dl-de/by-2-0, www.lvermgeo.rlp.de, datos modificados), bajo la misma licencia. En el Sarre, la fotografía aérea procede del {14} (GeoBasis DE/LVGL-SL (2026)), bajo la misma licencia. Se transforman de la misma manera.',
 'Cartes de score':
   'Tarjetas',
 'Le par, les handicaps et les longueurs des trous viennent des cartes de score. En cas de différence, la carte du club fait foi.':
   'El par, los hándicaps y las longitudes de los hoyos proceden de las tarjetas. En caso de diferencia, prevalece la tarjeta del club.',
 "Une erreur sur un parcours ? Écrivez à {0}, ou utilisez « Signaler un problème » dans l'app.":
   '¿Un error en un campo? Escriba a {0}, o utilice «Informar de un problema» en la app.',
 'Vent':
   'Viento',
 "Prévisions de {0}, l'Institut météorologique norvégien, sous licence {1}. Tee Line convertit la vitesse en km/h ou en mph et rapporte la direction à l'axe du trou.":
   'Previsiones de {0}, el Instituto Meteorológico de Noruega, bajo licencia {1}. Tee Line convierte la velocidad a km/h o a mph y refiere la dirección al eje del hoyo.',
 'Clubs de golf':
   'Clubes de golf',
 "Tee Line est une application indépendante. Elle n'est liée à aucun des clubs affichés, et aucun ne la parraine. Les noms des clubs et des parcours servent seulement à désigner les lieux.":
   'Tee Line es una aplicación independiente. No está vinculada a ninguno de los clubes mostrados, y ninguno la patrocina. Los nombres de los clubes y de los campos solo sirven para designar los lugares.',
 'Licence de Tee Line':
   'Licencia de Tee Line',
 "<b>Le code</b> de Tee Line est protégé par le droit d'auteur. © {0}, tous droits réservés. Il ne peut pas être copié, modifié ou redistribué sans accord écrit.":
   '<b>El código</b> de Tee Line está protegido por derechos de autor. © {0}, todos los derechos reservados. No se puede copiar, modificar ni redistribuir sin autorización escrita.',
 "<b>Les fichiers de parcours</b> de Tee Line sont partagés sous la licence {0}, celle d'OpenStreetMap : vous pouvez les réutiliser en citant les sources et en partageant vos propres améliorations sous la même licence. Ils sont en accès libre sur teeline.eu, un fichier par parcours. Pour en recevoir la liste, écrivez-nous. Le relief de l'île Maurice n'est pas compris dans ce partage.":
   '<b>Los archivos de los campos</b> de Tee Line se comparten bajo la licencia {0}, la de OpenStreetMap: puede reutilizarlos citando las fuentes y compartiendo sus propias mejoras bajo la misma licencia. Son de libre acceso en teeline.eu, un archivo por campo. Para recibir la lista, escríbanos. El relieve de Mauricio no está incluido.',
 'Logiciels libres utilisés':
   'Software libre utilizado',
 '<b>three.js</b> (affichage de la carte en 3D), avec ses modules OrbitControls et BufferGeometryUtils. © 2010-2024 three.js authors. Licence MIT.':
   '<b>three.js</b> (visualización del mapa en 3D), con sus módulos OrbitControls y BufferGeometryUtils. © 2010-2024 three.js authors. Licencia MIT.',
 '<b>supabase-js</b> (lien avec le serveur des comptes). © 2020 Supabase. Licence MIT. Il contient <b>tslib</b>, © Microsoft Corporation, licence 0BSD.':
   '<b>supabase-js</b> (conexión con el servidor de cuentas). © 2020 Supabase. Licencia MIT. Contiene <b>tslib</b>, © Microsoft Corporation, licencia 0BSD.',
 '<b>Capacitor</b> (app iPhone). © 2017-present Drifty Co. Licence MIT.':
   '<b>Capacitor</b> (app para iPhone). © 2017-present Drifty Co. Licencia MIT.',
 "<b>ion-ios-geolocation</b> (position dans l'app iPhone). © 2025 Ionic. Licence MIT.":
   '<b>ion-ios-geolocation</b> (ubicación en la app para iPhone). © 2025 Ionic. Licencia MIT.',
 "<b>Apache Cordova</b> (une partie, reprise par Capacitor dans l'app iPhone). © The Apache Software Foundation. Licence Apache 2.0.":
   '<b>Apache Cordova</b> (una parte, incluida por Capacitor en la app para iPhone). © The Apache Software Foundation. Licencia Apache 2.0.',
 'Licence MIT :':
   'Licencia MIT:',
 'Licence 0BSD :':
   'Licencia 0BSD:',
 'Licence Apache 2.0 :':
   'Licencia Apache 2.0:',
 'Polices':
   'Tipografías',
 'IBM Plex Mono et IBM Plex Sans Condensed. © 2017 IBM Corp., nom de police réservé « Plex ». Newsreader. © 2020 The Newsreader Project Authors. Licence {0}.':
   'IBM Plex Mono e IBM Plex Sans Condensed. © 2017 IBM Corp., nombre de fuente reservado «Plex». Newsreader. © 2020 The Newsreader Project Authors. Licencia {0}.',
 # ---------------------------------------------------------------- Communs aux quatre pages : leurs noms, le retour, la ligne de contact
 'Mentions légales':
   'Aviso legal',
 'Confidentialité':
   'Privacidad',
 'Conditions':
   'Condiciones',
 'Retour':
   'Volver',
 'Autres informations':
   'Más información',
 'Contact : {0} · mise à jour le {1}':
   'Contacto: {0} · actualizado el {1}',
 # ---------------------------------------------------------------- Mentions légales
 'Éditeur':
   'Editor',
 'Siège social : {0}.':
   'Domicilio social: {0}, Francia.',
 'Registre du commerce et des sociétés de {0}, numéro {1}.':
   'Registro Mercantil y de Sociedades (RCS) de {0}, número {1}.',
 'TVA : {0}.':
   'Número de IVA: {0}.',
 'Téléphone : {0}.':
   'Teléfono: {0}.',
 'Email : {0}.':
   'Correo electrónico: {0}.',
 'société par actions simplifiée à associé unique':
   'sociedad por acciones simplificada unipersonal de derecho francés (société par actions simplifiée à associé unique)',
 'euro':
   'euro',
 'Tee Line est éditée par <b>{0}</b>, {1} au capital de {2} {3}.':
   'Tee Line está editada por <b>{0}</b>, {1} con un capital de {2} {3}.',
 'Directeur de la publication : {0}.':
   'Director de la publicación: {0}.',
 'Hébergement':
   'Alojamiento',
 "<b>Le site et l'app</b> (teeline.eu) sont hébergés par OVHcloud : OVH SAS, 2 rue Kellermann, 59100 Roubaix, France. Téléphone : 1007 en France, ou +33 9 72 10 10 07 depuis l'étranger. {0}.":
   '<b>El sitio y la app</b> (teeline.eu) están alojados en OVHcloud: OVH SAS, 2 rue Kellermann, 59100 Roubaix, Francia. Teléfono: 1007 en Francia o +33 9 72 10 10 07 desde el extranjero. {0}.',
 '<b>Les comptes et les parties</b> sont hébergés par Supabase Pte. Ltd., 65 Chulia Street #38-02/03, OCBC Centre, Singapour 049513, sur des serveurs situés à Paris. {0}.':
   '<b>Las cuentas y las vueltas</b> las aloja Supabase Pte. Ltd., 65 Chulia Street #38-02/03, OCBC Centre, Singapur 049513, en servidores situados en París. {0}.',
 'Propriété intellectuelle':
   'Propiedad intelectual',
 'Le code de Tee Line est protégé par le droit d\'auteur, tous droits réservés. Les fichiers de parcours, eux, sont partagés sous licence ODbL. Le détail des sources et des licences est dans les <a href="credits.html">Crédits</a>.':
   'El código de Tee Line está protegido por derechos de autor, todos los derechos reservados. Los archivos de los campos, en cambio, se comparten bajo licencia ODbL. El detalle de las fuentes y de las licencias está en los <a href="credits.html">Créditos</a>.',
 'Le nom « Tee Line » et son logo désignent cette application : merci de ne pas les reprendre pour une autre app sans accord.':
   'El nombre «Tee Line» y su logotipo designan esta aplicación: le rogamos que no los utilice para otra app sin autorización.',
 'Exactitude des cartes':
   'Exactitud de los mapas',
 'Les cartes, les distances et le relief sont donnés à titre indicatif. Ils dépendent des données disponibles et de la précision du GPS du téléphone. Sur le parcours, les repères du club et vos yeux priment.':
   'Los mapas, las distancias y el relieve se ofrecen a título orientativo. Dependen de los datos disponibles y de la precisión del GPS del teléfono. En el campo, prevalecen las marcas del club y sus propios ojos.',
 'Vos données':
   'Sus datos',
 'Tout est expliqué dans la page <a href="confidentialite.html">Confidentialité</a>. Les règles d\'usage de l\'app sont dans les <a href="conditions.html">Conditions</a>.':
   'Todo se explica en la página <a href="confidentialite.html">Privacidad</a>. Las normas de uso de la app están en las <a href="conditions.html">Condiciones</a>.',
 # ---------------------------------------------------------------- Confidentialité
 'Sans compte, vos parties restent dans le téléphone':
   'Sin cuenta, sus vueltas se quedan en el teléfono',
 "Votre position aussi. L'app télécharge seulement les cartes et le vent du parcours.":
   'Su posición también. La app solo descarga los mapas y el viento del campo.',
 'Ni pub, ni suivi, ni revente':
   'Ni publicidad, ni seguimiento, ni venta de datos',
 "Aucun outil de mesure d'audience, aucun cookie de suivi.":
   'Ninguna herramienta de medición de audiencia, ninguna cookie de seguimiento.',
 'Tout effacer en un geste':
   'Borrarlo todo con un gesto',
 'Supprimer le compte efface vos données du serveur, tout de suite et définitivement.':
   '«Eliminar la cuenta» borra sus datos del servidor, de inmediato y de forma definitiva.',
 'Qui est responsable':
   'Quién es el responsable',
 "Le responsable de vos données est {0}, {1}, {2}, l'éditeur de Tee Line. Pour toute question ou demande : {3}.":
   'El responsable del tratamiento de sus datos es {0}, {1}, {2}, Francia, el editor de Tee Line. Para cualquier pregunta o solicitud: {3}.',
 'Ce que le compte enregistre':
   'Qué guarda la cuenta',
 "<b>Votre adresse email</b>, uniquement pour vous connecter à votre compte et répondre à vos messages « Signaler un problème ». Elle n'est ni affichée aux autres joueurs, ni utilisée pour de la publicité.":
   '<b>Su dirección de correo electrónico</b>, únicamente para que pueda acceder a su cuenta y para responder a sus mensajes de «Informar de un problema». No se muestra a los demás jugadores ni se utiliza para publicidad.',
 "<b>Un identifiant technique donné par Apple</b>, si vous choisissez « Continuer avec Apple » dans l'app iPhone. Il sert seulement à vous reconnaître. Apple nous le transmet avec votre adresse email, ou avec une adresse de relais si vous masquez la vôtre. Nous ne demandons pas votre nom, et nous ne recevons jamais votre mot de passe Apple.":
   '<b>Un identificador técnico facilitado por Apple</b>, si elige «Continuar con Apple» en la app para iPhone. Solo sirve para reconocerle. Apple nos lo transmite junto con su dirección de correo electrónico, o con una dirección de retransmisión si oculta la suya. No le pedimos su nombre y nunca recibimos su contraseña de Apple.',
 'Si vous choisissez « Continuer avec Apple », Apple sait que vous utilisez Tee Line. Si vous masquez votre adresse, Apple fait aussi suivre les emails que nous vous envoyons. Apple applique alors sa propre politique de confidentialité. Vos parties et votre position ne lui sont pas envoyées.':
   'Si elige «Continuar con Apple», Apple sabe que usted utiliza Tee Line. Si oculta su dirección, Apple también le reenvía los correos que le enviamos. Apple aplica entonces su propia política de privacidad. Sus vueltas y su posición no se envían a Apple.',
 '<b>Votre pseudo</b> : au départ, le début de votre adresse email, ou « Joueur » si Apple masque votre adresse. Vous pouvez le changer quand vous voulez.':
   '<b>Su alias</b>: al principio, el comienzo de su dirección de correo electrónico, o «Jugador» si Apple oculta su dirección. Puede cambiarlo cuando quiera.',
 '<b>Le type de compte</b> (membre ou contributeur).':
   '<b>El tipo de cuenta</b> (miembro o colaborador).',
 "<b>Une clé d'accès Face ID / Touch ID</b>, si vous l'activez dans la version web. Votre visage ou votre empreinte ne quittent jamais votre téléphone : le serveur ne garde qu'une clé publique, inutilisable seule.":
   '<b>Una llave de acceso Face ID / Touch ID</b>, si la activa en la versión web. Su rostro o su huella nunca salen de su teléfono: el servidor solo guarda una clave pública, inservible por sí sola.',
 "<b>Vos parties</b> : le parcours, la couleur de départ, les heures de début et de fin, le score et le par de chaque trou, la version de l'app et celle de la carte et, pour chaque coup, l'heure, le club, la distance, l'endroit où la balle s'est arrêtée, la précision du GPS à cet endroit, le motif d'une pénalité et si vous étiez sur le golf ; pour le premier coup d'un trou, aussi l'endroit d'où vous l'avez joué.":
   '<b>Sus vueltas</b>: el campo, el color de salida, las horas de inicio y de fin, el resultado y el par de cada hoyo, la versión de la app y la del mapa y, para cada golpe, la hora, el palo, la distancia, el lugar donde se detuvo la bola, la precisión del GPS en ese lugar, el motivo de una penalización y si usted estaba en el campo; para el primer golpe de un hoyo, también el lugar desde donde lo jugó.',
 "<b>Vos messages « Signaler un problème »</b>, avec le parcours ouvert, la version de l'app et celle du système du téléphone. Ils sont lus seulement par l'éditeur de l'app.":
   '<b>Sus mensajes de «Informar de un problema»</b>, con el campo abierto, la versión de la app y la del sistema del teléfono. Solo los lee el editor de la app.',
 '<b>Votre demande pour devenir contributeur</b>, si vous en faites une.':
   '<b>Su solicitud para hacerse colaborador</b>, si presenta una.',
 '<b>Vos relevés de départs et de drapeaux</b>, si vous êtes contributeur : la position GPS de chaque relevé, sa précision et votre note.':
   '<b>Sus mediciones de salidas y banderas</b>, si es colaborador: la posición GPS de cada medición, su precisión y su nota.',
 'Pourquoi, et de quel droit':
   'Para qué, y con qué base jurídica',
 '<b>Faire marcher votre compte</b> (connexion, parties, statistiques) : c\'est le service que vous demandez en créant un compte. La base est le contrat, c\'est-à-dire les <a href="conditions.html">Conditions</a> de l\'app.':
   '<b>Hacer funcionar su cuenta</b> (acceso, vueltas, estadísticas): es el servicio que usted solicita al crear una cuenta. La base jurídica es el contrato, es decir, las <a href="conditions.html">Condiciones</a> de la app.',
 "<b>Corriger les cartes</b> avec vos signalements et vos relevés : c'est l'intérêt légitime de l'éditeur et des joueurs d'avoir des cartes justes.":
   '<b>Corregir los mapas</b> con sus avisos y sus mediciones: es el interés legítimo del editor y de los jugadores en disponer de mapas exactos.',
 "<b>Protéger le service</b> : les hébergeurs gardent des journaux techniques (adresse IP, date, page demandée) pour la sécurité. C'est aussi un intérêt légitime.":
   '<b>Proteger el servicio</b>: los proveedores de alojamiento conservan registros técnicos (dirección IP, fecha, página solicitada) por seguridad. También es un interés legítimo.',
 "Vos données ne servent à rien d'autre : pas de publicité, pas de profilage, pas de décision automatique.":
   'Sus datos no sirven para nada más: ni publicidad, ni elaboración de perfiles, ni decisiones automatizadas.',
 "Ce que Tee Line n'enregistre pas":
   'Qué no guarda Tee Line',
 "Pas de suivi de votre position en continu : la position sert à l'écran pour trouver les golfs proches et calculer les distances. Elle reste dans le téléphone, sauf pour les coups que vous enregistrez avec un compte et, si vous êtes contributeur, pour vos relevés.":
   'No hay seguimiento continuo de su posición: la posición sirve en pantalla para encontrar campos cercanos y calcular las distancias. Se queda en el teléfono, salvo en los golpes que registra con una cuenta y, si es colaborador, en sus mediciones.',
 'Pas de mot de passe.':
   'Sin contraseña.',
 "Pas de publicité, pas d'outil de mesure d'audience, pas de revente de données.":
   'Ni publicidad, ni herramientas de medición de audiencia, ni venta de datos.',
 "Pas de cookies de suivi. L'app utilise seulement le stockage du téléphone pour fonctionner (partie en cours, réglages, dernière position, session de connexion) : aucun bandeau de consentement n'est donc nécessaire.":
   'Sin cookies de seguimiento. La app solo utiliza el almacenamiento del teléfono para funcionar (vuelta en curso, ajustes, última posición, sesión iniciada): por eso no hace falta ningún aviso de consentimiento.',
 'Qui reçoit les données':
   'Quién recibe los datos',
 '<b>Supabase</b> (Supabase Pte. Ltd.) héberge les comptes et les parties sur des serveurs situés à <b>Paris</b>.':
   '<b>Supabase</b> (Supabase Pte. Ltd.) aloja las cuentas y las vueltas en servidores situados en <b>París</b>.',
 '<b>OVHcloud</b> (OVH SAS, 2 rue Kellermann, 59100 Roubaix, France) héberge le site et l\'app, achemine les emails de connexion et vos messages « Signaler un problème », et héberge la boîte de contact. Il voit votre adresse email, le contenu de ces messages et, comme tout hébergeur, l\'adresse IP de l\'appareil qui charge l\'app.':
   '<b>OVHcloud</b> (OVH SAS, 2 rue Kellermann, 59100 Roubaix, Francia) aloja el sitio y la app, transmite los correos de acceso y sus mensajes de «Informar de un problema», y aloja el buzón de contacto. Ve su dirección de correo, el contenido de esos mensajes y, como todo proveedor de alojamiento, la dirección IP del dispositivo que carga la app.',
 "<b>GitHub</b> (GitHub, Inc.) garde, pendant 30 jours, une copie de sauvegarde chiffrée de la base.":
   '<b>GitHub</b> (GitHub, Inc.) conserva, durante 30 días, una copia de seguridad cifrada de la base de datos.',
 '<b>Les autres joueurs</b> ne voient rien de vous.':
   '<b>Los demás jugadores</b> no ven nada de usted.',
 "Le vent est demandé par le serveur de Tee Line à MET Norway pour la position du golf : votre téléphone n'appelle pas ce service et aucune donnée sur vous ne lui est envoyée.":
   'El viento lo solicita el servidor de Tee Line a MET Norway para la posición del campo: su teléfono no llama a ese servicio y no se le envía ningún dato sobre usted.',
 "Vos données ne sont ni vendues, ni louées, ni transmises à d'autres sociétés que ces trois prestataires et, dans le cas ci-dessus, Apple.":
   'Sus datos no se venden, ni se alquilan, ni se transmiten a otras empresas que no sean estos tres proveedores y, en el caso anterior, Apple.',
 "Ces trois prestataires protègent vos données au moins aussi bien que le dit cette page : Supabase et OVHcloud s'y engagent par contrat, et la copie gardée par GitHub est chiffrée.":
   'Estos tres proveedores protegen sus datos al menos tan bien como se indica en esta página: Supabase y OVHcloud se comprometen a ello por contrato, y la copia que conserva GitHub está cifrada.',
 "Hors de l'Union européenne":
   'Fuera de la Unión Europea',
 "Les comptes sont stockés à Paris. Supabase (Singapour, États-Unis) et GitHub (États-Unis) peuvent toutefois traiter des données hors de l'Union européenne, par exemple pour l'assistance technique ou les sauvegardes. Ces transferts sont encadrés : clauses contractuelles types de la Commission européenne pour Supabase, cadre de protection des données UE-États-Unis (Data Privacy Framework) et clauses contractuelles types pour GitHub.":
   'Las cuentas se almacenan en París. No obstante, Supabase (Singapur, Estados Unidos) y GitHub (Estados Unidos) pueden tratar datos fuera de la Unión Europea, por ejemplo para la asistencia técnica o las copias de seguridad. Estas transferencias están reguladas: cláusulas contractuales tipo de la Comisión Europea para Supabase, Marco de Privacidad de Datos UE-EE. UU. (Data Privacy Framework) y cláusulas contractuales tipo para GitHub.',
 'Combien de temps':
   'Durante cuánto tiempo',
 "<b>Compte, parties, messages, relevés</b> : tant que le compte existe. <b>Supprimer le compte</b>, dans l'app, les efface immédiatement et définitivement. Si vous vous connectiez avec Apple, retirez aussi Tee Line dans les réglages de votre iPhone : votre nom, puis « Se connecter avec Apple ».":
   '<b>Cuenta, vueltas, mensajes, mediciones</b>: mientras exista la cuenta. <b>Eliminar la cuenta</b>, en la app, los borra de inmediato y de forma definitiva. Si accedía con Apple, quite también Tee Line en los ajustes de su iPhone: su nombre y, después, «Iniciar sesión con Apple».',
 "<b>Messages « Signaler un problème »</b> : une copie arrive par email dans la boîte de contact, avec votre pseudo et votre adresse pour pouvoir vous répondre. Elle y reste un an au plus, même si le compte est supprimé. Pour l'effacer plus tôt, écrivez à {0}.":
   '<b>Mensajes de «Informar de un problema»</b>: una copia llega por correo al buzón de contacto, con su alias y su dirección para poder responderle. Permanece allí un año como máximo, aunque se elimine la cuenta. Para borrarla antes, escriba a {0}.',
 "<b>Copies de sauvegarde</b> : 30 jours au plus, puis elles s'effacent.":
   '<b>Copias de seguridad</b>: 30 días como máximo; después se borran.',
 "<b>Partie jouée sans compte</b> : elle reste dans le téléphone et n'est pas envoyée.":
   '<b>Vuelta jugada sin cuenta</b>: se queda en el teléfono y no se envía.',
 'Les emplacements de départs et de drapeaux déjà validés restent dans les cartes après la suppression du compte, sans lien avec vous.':
   'Las posiciones de salidas y banderas ya validadas permanecen en los mapas tras la eliminación de la cuenta, sin relación con usted.',
 'Vos droits':
   'Sus derechos',
 'Vous pouvez à tout moment consulter, corriger, récupérer ou effacer vos données, en limiter l\'usage ou vous y opposer, en écrivant à {0}. La réponse arrive sous un mois. Si elle ne vous satisfait pas, vous pouvez saisir la <a href="https://www.cnil.fr/fr/plaintes" rel="noopener">CNIL</a>, ou l\'autorité de protection des données du pays où vous vivez.':
   'En cualquier momento puede consultar, corregir, recuperar o borrar sus datos, limitar su uso u oponerse a él, escribiendo a {0}. La respuesta llega en el plazo de un mes. Si no le satisface, puede reclamar ante la <a href="https://www.cnil.fr/fr/plaintes" rel="noopener">CNIL</a>, la autoridad francesa de protección de datos, o ante la autoridad de protección de datos del país donde vive.',
 "<b>Pour couper la position</b>, ouvrez les réglages de votre iPhone : « Confidentialité et sécurité », « Service de localisation », « Tee Line », puis « Jamais ». Dans la version web, passez par les réglages de votre navigateur. L'app marche aussi sans la position : vous placez alors la balle en touchant la carte.":
   '<b>Para desactivar la posición</b>, abra los ajustes de su iPhone: «Privacidad y seguridad», «Localización», «Tee Line» y, después, «Nunca». En la versión web, use los ajustes de su navegador. La app también funciona sin la posición: en ese caso, coloque la bola tocando el mapa.',
 # ---------------------------------------------------------------- Conditions
 "Conditions d'utilisation":
   'Condiciones de uso',
 "Les règles du jeu de Tee Line, en clair. Utiliser l'app, c'est les accepter.":
   'Las reglas del juego de Tee Line, en lenguaje claro. Utilizar la app supone aceptarlas.',
 'Le service':
   'El servicio',
 "Tee Line affiche la carte de parcours de golf, la distance au drapeau avec le GPS du téléphone, et garde vos parties. L'app est éditée par {0}. Elle est gratuite et s'utilise sans compte.":
   'Tee Line muestra el mapa de campos de golf y la distancia a la bandera con el GPS del teléfono, y guarda sus vueltas. La app está editada por {0}. Es gratuita y se puede utilizar sin cuenta.',
 'Le compte':
   'La cuenta',
 "Le compte est facultatif. Il sert à garder vos parties et vos statistiques d'un appareil à l'autre. Il se crée avec une adresse email qui est la vôtre ou, dans l'app iPhone, avec « Continuer avec Apple ». Un compte est personnel.":
   'La cuenta es opcional. Sirve para conservar sus vueltas y sus estadísticas de un dispositivo a otro. Se crea con una dirección de correo electrónico que sea la suya o, en la app para iPhone, con «Continuar con Apple». La cuenta es personal.',
 "Si vous avez moins de 16 ans, demandez l'accord d'un parent avant de créer un compte.":
   'Si tiene menos de 16 años, pida permiso a su padre, madre o tutor antes de crear una cuenta.',
 "Vous pouvez supprimer votre compte à tout moment, dans l'app. L'éditeur peut fermer un compte utilisé pour nuire au service ou aux autres joueurs.":
   'Puede eliminar su cuenta en cualquier momento, en la app. El editor puede cerrar una cuenta utilizada para perjudicar al servicio o a los demás jugadores.',
 'Sur le parcours':
   'En el campo',
 'Les cartes, les distances, le relief et le vent sont donnés à titre indicatif. Ils dépendent des données disponibles et de la précision du GPS (souvent 3 à 10 mètres). Les repères du club, ses règles locales et les consignes de sécurité priment toujours.':
   'Los mapas, las distancias, el relieve y el viento se ofrecen a título orientativo. Dependen de los datos disponibles y de la precisión del GPS (a menudo de 3 a 10 metros). Las marcas del club, sus reglas locales y las indicaciones de seguridad prevalecen siempre.',
 "Regardez autour de vous avant de jouer : l'app ne voit ni les autres joueurs, ni les travaux, ni l'orage.":
   'Mire a su alrededor antes de jugar: la app no ve a los demás jugadores, ni las obras, ni la tormenta.',
 "En compétition, vérifiez que l'usage d'un appareil de mesure est autorisé par le règlement.":
   'En competición, compruebe que el reglamento autoriza el uso de un dispositivo de medición.',
 'Vos contributions':
   'Sus contribuciones',
 'Quand vous signalez une erreur ou envoyez un relevé de départ ou de drapeau, vous acceptez qu\'il serve à corriger les cartes et qu\'il soit publié avec elles sous la licence ouverte ODbL (voir les <a href="credits.html">Crédits</a>). Envoyez seulement des relevés que vous avez faits vous-même.':
   'Cuando avisa de un error o envía una medición de salida o de bandera, acepta que sirva para corregir los mapas y que se publique con ellos bajo la licencia abierta ODbL (véanse los <a href="credits.html">Créditos</a>). Envíe solo mediciones que haya hecho usted mismo.',
 "Ce qui n'est pas permis":
   'Lo que no está permitido',
 "Chercher à accéder aux données d'autres joueurs, perturber le service, ou envoyer de faux relevés.":
   'Intentar acceder a los datos de otros jugadores, perturbar el servicio o enviar mediciones falsas.',
 'Copier ou redistribuer le code de l\'app sans accord écrit. Les fichiers de parcours, eux, sont libres : leur licence est dans les <a href="credits.html">Crédits</a>.':
   'Copiar o redistribuir el código de la app sin autorización escrita. Los archivos de los campos, en cambio, son libres: su licencia está en los <a href="credits.html">Créditos</a>.',
 'Disponibilité et responsabilité':
   'Disponibilidad y responsabilidad',
 "Tee Line est fournie telle quelle. L'éditeur fait de son mieux pour qu'elle soit juste et disponible, sans pouvoir le garantir : une carte peut contenir une erreur, le service peut s'interrompre, changer ou s'arrêter.":
   'Tee Line se ofrece tal cual. El editor hace todo lo posible para que sea exacta y esté disponible, sin poder garantizarlo: un mapa puede contener un error, y el servicio puede interrumpirse, cambiar o cesar.',
 "L'éditeur ne peut pas être tenu responsable d'un score, d'une balle perdue ou d'un dommage lié à une distance ou une carte inexacte. Cette limite ne joue pas en cas de faute lourde ou intentionnelle de l'éditeur, ni pour un dommage corporel dû à sa faute, ni dans les cas où la loi interdit de limiter la responsabilité. Rien dans ces conditions ne retire les droits que la loi vous donne.":
   'El editor no puede ser considerado responsable de un resultado, de una bola perdida o de un daño derivado de una distancia o de un mapa inexactos. Este límite no se aplica en caso de culpa grave o dolo del editor, ni en caso de muerte o daños corporales causados por su culpa, ni en los casos en que la ley prohíbe limitar la responsabilidad. Nada de lo dispuesto en estas condiciones le priva de los derechos que la ley le reconoce.',
 'Changements':
   'Cambios',
 "Ces conditions peuvent évoluer avec l'app. La date de mise à jour est en bas de page. Si un changement est important, il est annoncé dans l'app.":
   'Estas condiciones pueden evolucionar con la app. La fecha de actualización figura al pie de la página. Si un cambio es importante, se anuncia en la app.',
 'Droit applicable':
   'Derecho aplicable',
 "Ces conditions suivent le droit français. En cas de désaccord, écrivez d'abord au contact ci-dessous : la plupart des problèmes se règlent ainsi. À défaut, les tribunaux français sont compétents. Si vous êtes un consommateur et vivez dans un autre pays, vous gardez la protection des règles impératives de ce pays et vous pouvez aussi saisir les tribunaux du lieu où vous vivez.":
   'Estas condiciones se rigen por el derecho francés. En caso de desacuerdo, escriba primero al contacto indicado más abajo: la mayoría de los problemas se resuelven así. Si no se llega a un acuerdo, son competentes los tribunales franceses. Si usted es consumidor y vive en otro país, conserva la protección de las normas imperativas de ese país y también puede acudir a los tribunales del lugar donde vive.',
}
