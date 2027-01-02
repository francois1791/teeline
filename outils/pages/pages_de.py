"""L'allemand des pages d'information (Crédits, Mentions légales, Confidentialité, Conditions).

Même principe que pages_en.py : d'abord le texte français, tel qu'il est écrit dans pages_info.py, puis sa traduction.
{0}, {1}… sont les liens, les adresses et les noms que pages_info.py y place.
Après tout changement : python3 outils/pages/pages_info.py, qui dit ce qui manque et ce qui ne sert plus.
Un texte sans traduction reste en français dans la page allemande.

Écriture : on vouvoie (« Sie »), guillemets „…“, pas d'espace avant : ; ? !, virgule décimale, et les mots de l'app pour
ses écrans et ses boutons : Platz (parcours), Runde (partie), Abschlag (départ), Fahne (drapeau), Messung (relevé),
Spielername (pseudo), „Problem melden“, „Konto löschen“, Mitwirkender (contributeur), Relief, Böschungen (talus).
Relecture juridique du 21 décembre 2026 : la page des mentions s'appelle « Impressum » et dit qui représente la société
(« Vertreten durch »), comme un lecteur allemand l'attend ; le fond reste celui du français."""
MOIS={'janvier':'Januar','février':'Februar','mars':'März','avril':'April','mai':'Mai','juin':'Juni','juillet':'Juli',
      'août':'August','septembre':'September','octobre':'Oktober','novembre':'November','décembre':'Dezember'}
DATE='{j}. {m} {a}'          # « 21 décembre 2026 » → « 21. Dezember 2026 »
# En tête des trois pages traduites qui engagent, avant le lien vers le français (relecture juridique du 21 décembre 2026).
# 'information' (mentions, données) : une information doit être comprise de qui la lit, on ne dit pas que seul le français compte.
# 'contrat' (conditions) : le français l'emporte, mais seulement là où les deux versions diffèrent.
NOTES={'information':'Übersetzung aus dem französischen Original.',
       'contrat':'Dies ist eine Übersetzung. Weichen die beiden Fassungen voneinander ab, gilt die französische Fassung.'}
VOIR='Auf Französisch lesen'
RETOUR='Zurück zur deutschen Übersetzung'

TEXTES={
 # ---------------------------------------------------------------- Crédits
 'Crédits':
   'Credits',
 "Tee Line s'appuie sur des données et des logiciels ouverts. Voici à qui on les doit.":
   'Tee Line stützt sich auf offene Daten und freie Software. Hier steht, wem wir sie verdanken.',
 'Cartes des parcours':
   'Platzkarten',
 "Les contours des golfs, les greens, les fairways, les bunkers, les plans d'eau et les lignes de jeu viennent d'{0}. © les contributeurs d'OpenStreetMap. Ces données sont disponibles sous la licence Open Database License (ODbL).":
   'Die Umrisse der Golfplätze, die Grüns, Fairways, Bunker, Wasserflächen und Spiellinien stammen von {0}. © OpenStreetMap-Mitwirkende. Diese Daten stehen unter der Open Database License (ODbL) zur Verfügung.',
 "Là où OpenStreetMap était incomplet, le tracé est complété à la main d'après les photos aériennes de l'IGN en France, de Geobasis NRW, de la Bayerische Vermessungsverwaltung, de GeoBasis-DE / LGB, du LGL, de GeoBasis-DE/M-V, du LVermGeo SH, du LGLN, du GeoSN, du LVermGeoRP et du LVGL Saarland en Allemagne, du PNOA en Espagne, de la Direção-Geral do Território au Portugal, de Digitaal Vlaanderen et du Service public de Wallonie en Belgique, du DAERA et de Bluesky en Irlande du Nord (Contains public sector information licensed under the Open Government Licence v3.0), de l'Administration du cadastre et de la topographie au Luxembourg (CC0), et d'après la photo satellite Esri World Imagery à l'île Maurice.":
   'Wo OpenStreetMap unvollständig war, wurde die Zeichnung von Hand ergänzt, anhand der Luftbilder des IGN in Frankreich, von Geobasis NRW, der Bayerischen Vermessungsverwaltung, GeoBasis-DE / LGB, des LGL, von GeoBasis-DE/M-V, des LVermGeo SH, des LGLN, des GeoSN, des LVermGeoRP und des LVGL Saarland in Deutschland, des PNOA in Spanien, der Direção-Geral do Território in Portugal, von Digitaal Vlaanderen und des Service public de Wallonie in Belgien, des DAERA und von Bluesky in Nordirland (Contains public sector information licensed under the Open Government Licence v3.0), der Administration du cadastre et de la topographie in Luxemburg (CC0) sowie anhand des Satellitenbilds Esri World Imagery auf Mauritius.',
 "Chaque parcours détaille ses sources : dans l'app, touchez la ligne « © OpenStreetMap · IGN » sous la carte.":
   'Jeder Platz nennt seine Quellen: Tippen Sie in der App auf die Zeile „© OpenStreetMap · IGN“ unter der Karte.',
 'Relief':
   'Relief',
 "<b>France.</b> Le relief, les courbes de niveau, les arbres et les talus sont calculés à partir du LiDAR HD et du RGE ALTI de l'{0}, publiés sous {1}. Source : IGN, données téléchargées en décembre 2026.":
   '<b>Frankreich.</b> Relief, Höhenlinien, Bäume und Böschungen werden aus den LiDAR-HD- und RGE-ALTI-Daten des {0} berechnet, die unter der {1} veröffentlicht sind. Quelle: IGN, Daten heruntergeladen im Dezember 2026.',
 "<b>Île Maurice.</b> Le relief de Heritage, Mont Choisy et Anahita vient du relevé d'altitude 2021 de la Land Drainage Authority de Maurice.":
   '<b>Mauritius.</b> Das Relief von Heritage, Mont Choisy und Anahita stammt aus der Höhenvermessung 2021 der Land Drainage Authority von Mauritius.',
 'https://creativecommons.org/licenses/by/4.0/deed.fr':
   'https://creativecommons.org/licenses/by/4.0/deed.de',
 "<b>Espagne.</b> Le relief et la photo aérienne qui sert à contrôler les tracés viennent du PNOA, le plan national d'orthophotographie aérienne du Sistema Cartográfico Nacional (scne.es), sous licence {0}. Œuvre dérivée de PNOA-LiDAR et de PNOA CC-BY 4.0 scne.es : Tee Line en tire les courbes de niveau et les talus. Une partie du relief est redistribuée par {1}.":
   '<b>Spanien.</b> Das Relief und das Luftbild, mit dem die Zeichnungen geprüft werden, stammen vom PNOA, dem nationalen Plan für Luftbild-Orthofotos des Sistema Cartográfico Nacional (scne.es), unter der Lizenz {0}. Abgeleitetes Werk aus PNOA-LiDAR und PNOA CC-BY 4.0 scne.es: Tee Line leitet daraus die Höhenlinien und Böschungen ab. Ein Teil des Reliefs wird von {1} weiterverteilt.',
 '<b>Portugal.</b> Le relief et la photo aérienne qui sert à contrôler les tracés viennent de la {0}, sous licence {1} ; le relief est redistribué par {2}. Fonte: Direção-Geral do Território (DGT). Données transformées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Portugal.</b> Das Relief und das Luftbild, mit dem die Zeichnungen geprüft werden, stammen von der {0}, unter der Lizenz {1}; das Relief wird von {2} weiterverteilt. Fonte: Direção-Geral do Território (DGT). Umgewandelte Daten: Tee Line leitet daraus die Höhenlinien und Böschungen ab.',
 "<b>Angleterre.</b> Le relief vient des relevés laser de l'{0}, sous {1}, redistribués par {2}. © Environment Agency copyright and/or database right 2022. Contains public sector information licensed under the Open Government Licence v3.0. Tee Line en tire les courbes de niveau et les talus.":
   '<b>England.</b> Das Relief stammt aus den Laserscandaten der {0}, unter der {1}, weiterverteilt von {2}. © Environment Agency copyright and/or database right 2022. Contains public sector information licensed under the Open Government Licence v3.0. Tee Line leitet daraus die Höhenlinien und Böschungen ab.',
 '<b>Écosse.</b> Le relief vient des relevés laser {0} et de ceux du {1} de 2025 et 2026, sous {2}. Crown copyright Scottish Government, SEPA and Scottish Water (2012). Crown copyright Scottish Government © Crown copyright and database right (2025). Les premiers sont redistribués par {3}. Tee Line en tire les courbes de niveau et les talus.':
   '<b>Schottland.</b> Das Relief stammt aus den Laserscandaten {0} und aus denen der {1} von 2025 und 2026, unter der {2}. Crown copyright Scottish Government, SEPA and Scottish Water (2012). Crown copyright Scottish Government © Crown copyright and database right (2025). Erstere werden von {3} weiterverteilt. Tee Line leitet daraus die Höhenlinien und Böschungen ab.',
 'gouvernement écossais':
   'schottischen Regierung',
 '<b>Pays de Galles.</b> Le relief vient des relevés laser du gouvernement gallois et de {0}, sous {1}, redistribués par {2}. Contains Natural Resources Wales information © Natural Resources Wales and Database Right. Tee Line en tire les courbes de niveau et les talus.':
   '<b>Wales.</b> Das Relief stammt aus den Laserscandaten der walisischen Regierung und von {0}, unter der {1}, weiterverteilt von {2}. Contains Natural Resources Wales information © Natural Resources Wales and Database Right. Tee Line leitet daraus die Höhenlinien und Böschungen ab.',
 "<b>Pays-Bas.</b> Le relief et la hauteur des arbres viennent de l'{0} (Actueel Hoogtebestand Nederland), domaine public {1}. La photo aérienne qui sert à contrôler les tracés vient de {2}, sous licence {3}.":
   '<b>Niederlande.</b> Das Relief und die Höhe der Bäume stammen aus dem {0} (Actueel Hoogtebestand Nederland), gemeinfrei ({1}). Das Luftbild, mit dem die Zeichnungen geprüft werden, stammt von {2}, unter der Lizenz {3}.',
 "<b>Belgique.</b> En Flandre et à Bruxelles, le relief vient du Digitaal Hoogtemodel Vlaanderen II de l'{0}, sous sa licence de réutilisation gratuite. En Wallonie, il vient des relevés laser du {1}, sous licence {2}. Les deux sont redistribués par {3}. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Les photos aériennes qui servent à compléter les tracés viennent des mêmes services, sous les mêmes licences (Flandre : bevat overheidsinformatie, verkregen onder de modellicentie voor gratis hergebruik Vlaanderen v1.0).":
   '<b>Belgien.</b> In Flandern und Brüssel stammt das Relief aus dem Digitaal Hoogtemodel Vlaanderen II des {0}, unter dessen Lizenz zur kostenlosen Weiterverwendung. In Wallonien stammt es aus den Laserscandaten des {1}, unter der Lizenz {2}. Beide werden von {3} weiterverteilt. Veränderte Daten: Tee Line leitet daraus die Höhenlinien und Böschungen ab. Die Luftbilder, mit denen die Zeichnungen ergänzt werden, stammen von denselben Stellen, unter denselben Lizenzen (Flandern: bevat overheidsinformatie, verkregen onder de modellicentie voor gratis hergebruik Vlaanderen v1.0).',
 "<b>Martinique et Guadeloupe.</b> Le relief vient du RGE ALTI de l'IGN, sous {0}, redistribué par {1}. Photo aérienne regardée pour contrôler et compléter les tracés : IGN.":
   "<b>Martinique und Guadeloupe.</b> Das Relief stammt aus dem RGE ALTI des IGN, unter der {0}, weiterverbreitet von {1}. Luftbild zur Kontrolle und Ergänzung der Umrisse: IGN.",
 "<b>Sardaigne.</b> Le relief vient du relevé laser côtier de 2008 de la {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau.":
   "<b>Sardinien.</b> Das Relief stammt aus der Laservermessung der Küste von 2008 der {0}, unter der Lizenz {1}, weiterverbreitet von {2}. Daten verändert: Tee Line leitet daraus die Höhenlinien ab.",
 "<b>Islande.</b> Le relief vient d'ÍslandsDEM de {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau. Les tracés viennent d'OpenStreetMap seul.":
   "<b>Island.</b> Das Relief stammt aus ÍslandsDEM von {0}, unter der Lizenz {1}, weiterverbreitet von {2}. Daten verändert: Tee Line leitet daraus die Höhenlinien ab. Die Umrisse stammen allein aus OpenStreetMap.",
 "<b>Hong Kong.</b> Le relief vient du relevé laser de 2020 du Civil Engineering and Development Department, et la photo aérienne qui sert à contrôler et compléter les tracés vient du Lands Department. Source : Government of the Hong Kong Special Administrative Region, {0} et {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
   "<b>Hongkong.</b> Das Relief stammt aus der Laservermessung 2020 des Civil Engineering and Development Department, und das Luftbild zur Kontrolle und Ergänzung der Umrisse stammt vom Lands Department. Quelle: Government of the Hong Kong Special Administrative Region, {0} und {1}. Daten verändert: Tee Line leitet daraus die Höhenlinien und Böschungen ab.",
 "<b>Maroc.</b> À Samanah, les greens, les départs, les fairways et les bunkers sont tracés d'après le carnet de parcours de Patrick F. Lacroix (Odobook), posé sur OpenStreetMap. Pas de relief.":
   '<b>Marokko.</b> In Samanah sind Grüns, Abschläge, Fairways und Bunker nach dem Platzführer von Patrick F. Lacroix (Odobook) gezeichnet und auf OpenStreetMap gelegt. Kein Relief.',
 '<b>Danemark.</b> Le relief vient du Danmarks Højdemodel de {0}, sous licence {1}, redistribué par {2}. Indeholder data fra Klimadatastyrelsen, Danmarks Højdemodel, 2025. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Photo aérienne regardée pour contrôler et compléter les tracés : GeoDanmark (orthophoto de printemps 2026), CC BY 4.0.':
   '<b>Dänemark.</b> Das Relief stammt aus dem Danmarks Højdemodel von {0}, unter der Lizenz {1}, weiterverteilt von {2}. Indeholder data fra Klimadatastyrelsen, Danmarks Højdemodel, 2025. Veränderte Daten: Tee Line leitet daraus die Höhenlinien und Böschungen ab. Luftbild zum Prüfen und Ergänzen der Platzkonturen: GeoDanmark (Orthofoto Frühjahr 2026), CC BY 4.0.',
 '<b>Suisse.</b> Le relief vient de swissALTI3D, redistribué par {0}. Source : {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Photo aérienne regardée pour contrôler et compléter les tracés : SWISSIMAGE, © swisstopo.':
   '<b>Schweiz.</b> Das Relief stammt aus swissALTI3D, weiterverteilt von {0}. Quelle: {1}. Veränderte Daten: Tee Line leitet daraus die Höhenlinien und Böschungen ab. Luftbild zum Prüfen und Ergänzen der Platzkonturen: SWISSIMAGE, © swisstopo.',
 'Office fédéral de topographie swisstopo':
   'Bundesamt für Landestopografie swisstopo',
 '<b>Autriche.</b> Le relief vient des relevés laser du {0} et du Land Salzburg, sous licence {1}, redistribués par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Photo aérienne regardée pour contrôler et compléter les tracés : basemap.at, CC BY 4.0.':
   '<b>Österreich.</b> Das Relief stammt aus den Laserscandaten vom {0} und vom Land Salzburg, unter der Lizenz {1}, weiterverteilt von {2}. Veränderte Daten: Tee Line leitet daraus die Höhenlinien und Böschungen ab. Luftbild zum Prüfen und Ergänzen der Platzkonturen: basemap.at, CC BY 4.0.',
 '<b>Norvège.</b> Le relief vient du modèle de terrain de {0}, sous licence {1}, redistribué par {2}. ©Kartverket. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Norwegen.</b> Das Relief stammt aus dem Geländemodell von {0}, unter der Lizenz {1}, weiterverteilt von {2}. ©Kartverket. Veränderte Daten: Tee Line leitet daraus die Höhenlinien und Böschungen ab.',
 '<b>Finlande.</b> Le relief vient du modèle altimétrique à 2 m du {0}, sous licence {1}, redistribué par {2}. Contains data from the National Land Survey of Finland, Elevation model 2 m, 2025. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Finnland.</b> Das Relief stammt aus dem 2-m-Höhenmodell des {0}, unter der Lizenz {1}, weiterverteilt von {2}. Contains data from the National Land Survey of Finland, Elevation model 2 m, 2025. Veränderte Daten: Tee Line leitet daraus die Höhenlinien und Böschungen ab.',
 '<b>Tchéquie.</b> Le relief vient du modèle de terrain DMR 4G du {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Tschechien.</b> Das Relief stammt aus dem Geländemodell DMR 4G des {0}, unter der Lizenz {1}, weiterverteilt von {2}. Veränderte Daten: Tee Line leitet daraus die Höhenlinien und Böschungen ab.',
 '<b>Pologne.</b> Le relief vient du modèle numérique de terrain du {0}, données publiques de la ressource nationale PZGiK, redistribué par {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Polen.</b> Das Relief stammt aus dem digitalen Geländemodell des {0}, öffentliche Daten des nationalen Bestands PZGiK, weiterverteilt von {1}. Veränderte Daten: Tee Line leitet daraus die Höhenlinien und Böschungen ab.',
 "<b>Slovaquie.</b> Le relief vient du modèle de terrain DMR 5.0 de l'{0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
   '<b>Slowakei.</b> Das Relief stammt aus dem Geländemodell DMR 5.0 des {0}, unter der Lizenz {1}, weiterverteilt von {2}. Veränderte Daten: Tee Line leitet daraus die Höhenlinien und Böschungen ab.',
 "<b>Slovénie.</b> Le relief vient des relevés laser (modèle numérique du relief, 2011 à 2015) de l'{0}, sous licence {1}, redistribués par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
   "<b>Slowenien.</b> Das Relief stammt aus den Laservermessungen (digitales Geländemodell, 2011 bis 2015) der {0}, unter der Lizenz {1}, weiterverteilt von {2}. Veränderte Daten: Tee Line leitet daraus die Höhenlinien und Böschungen ab.",
 "<b>Polynésie française.</b> Le relief vient des {0} (Moorea 2015, Tahiti 2013), sous licence CC BY. Les tracés de Tahiti sont faits d'après la {1} de 2020, sous Licence Ouverte Etalab 2.0. Données modifiées : Tee Line en tire les tracés et les courbes de niveau.":
   '<b>Französisch-Polynesien.</b> Das Relief stammt aus den {0} (Moorea 2015, Tahiti 2013), Lizenz CC BY. Die Zeichnungen auf Tahiti beruhen auf dem {1} von 2020, Licence Ouverte Etalab 2.0. Veränderte Daten: Tee Line leitet daraus die Zeichnungen und Höhenlinien ab.',
 'modèles de terrain de la Direction des affaires foncières':
   'Geländemodellen der Direction des affaires foncières',
 "photo aérienne de la Direction de l'équipement":
   "Luftbild der Direction de l’équipement",
 "<b>Irlande du Nord.</b> Sur la côte, le relief et les arbres viennent du relevé laser NI 3D Coastal Survey de 2021 ({0} et Bluesky), sous {1}. Contains public sector information licensed under the Open Government Licence v3.0. Données modifiées : Tee Line en tire les courbes de niveau, les talus et la place des arbres.":
   "<b>Nordirland.</b> An der Küste stammen das Relief und die Bäume aus der Laservermessung NI 3D Coastal Survey von 2021 ({0} und Bluesky), unter der {1}. Contains public sector information licensed under the Open Government Licence v3.0. Veränderte Daten: Tee Line leitet daraus die Höhenlinien, die Böschungen und die Lage der Bäume ab.",
 "<b>Italie, relief.</b> Il vient des modèles de terrain de la {0} (DTM 5X5, 2015), de la {1} (DTM 5, ICE 2009-2011) et de la {2} (2012-2013), et ailleurs de {3}, le modèle national de l'Istituto Nazionale di Geofisica e Vulcanologia. Ils sont tous sous licence {4} et redistribués par {5}. Données modifiées : Tee Line en tire les courbes de niveau.":
   "<b>Italien, Relief.</b> Es stammt aus den Geländemodellen der {0} (DTM 5X5, 2015), der {1} (DTM 5, ICE 2009-2011) und der {2} (2012-2013), sonst aus {3}, dem nationalen Modell des Istituto Nazionale di Geofisica e Vulcanologia. Alle stehen unter der Lizenz {4} und werden von {5} weiterverteilt. Veränderte Daten: Tee Line leitet daraus die Höhenlinien ab.",
 "<b>Arbres.</b> Là où aucun relevé laser ne donne la hauteur des arbres, ils viennent de {0}, sous licence {1}. Meta and World Resources Institute (WRI) - 2026. Version 2 High Resolution Canopy Height Maps (CHMv2). Source imagery for CHM © 2016 Vantor. Données modifiées : Tee Line garde la végétation de 3 m et plus, dans le contour du golf.":
   "<b>Bäume.</b> Wo keine Laservermessung die Höhe der Bäume liefert, stammen sie aus {0}, unter der Lizenz {1}. Meta and World Resources Institute (WRI) - 2026. Version 2 High Resolution Canopy Height Maps (CHMv2). Source imagery for CHM © 2016 Vantor. Veränderte Daten: Tee Line behält die Vegetation ab 3 m Höhe innerhalb der Platzgrenzen.",
 "la carte mondiale CHMv2":
   "der weltweiten Karte CHMv2",
 "<b>Italie.</b> Les tracés sont complétés et contrôlés d'après les photos aériennes de l'{0} (2022 à 2024), sous licence {1}. Dans le Haut-Adige, le relief vient du modèle de terrain de l'Autonome Provinz Bozen - Südtirol (CC0), redistribué par {2}. Données modifiées : Tee Line en tire les tracés et les courbes de niveau.":
   "<b>Italien.</b> Die Zeichnungen wurden anhand der Luftbilder der {0} (2022 bis 2024) ergänzt und geprüft, unter der Lizenz {1}. In Südtirol stammt das Relief aus dem Geländemodell der Autonomen Provinz Bozen - Südtirol (CC0), weiterverteilt von {2}. Veränderte Daten: Tee Line leitet daraus die Zeichnungen und Höhenlinien ab.",
 "<b>Luxembourg.</b> Le relief vient du LiDAR 2019 de l'{0}, domaine public CC0, redistribué par {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.":
   '<b>Luxemburg.</b> Das Relief stammt aus dem LiDAR 2019 der {0}, gemeinfrei (CC0), weiterverteilt von {1}. Veränderte Daten: Tee Line leitet daraus die Höhenlinien und Böschungen ab.',
 '<b>Estonie.</b> Le relief vient des données altimétriques 2021-2024 du {0}, sous {1}, redistribuées par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Estland.</b> Das Relief stammt aus den Höhendaten 2021-2024 des {0}, unter der {1}, weiterverteilt von {2}. Veränderte Daten: Tee Line leitet daraus die Höhenlinien und Böschungen ab.',
 '<b>Chypre.</b> Le relief vient du modèle de terrain 2019 du {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Zypern.</b> Das Relief stammt aus dem Geländemodell 2019 des {0}, unter der Lizenz {1}, weiterverteilt von {2}. Veränderte Daten: Tee Line leitet daraus die Höhenlinien und Böschungen ab.',
 'licence de données ouvertes 2025':
   'Open-Data-Lizenz 2025',
 "modèle numérique d'élévation à haute résolution":
   'hochauflösenden digitalen Höhenmodell',
 'Licence du gouvernement ouvert - Canada':
   'Open Government Licence - Canada',
 "<b>Canada.</b> Le relief et la hauteur des arbres viennent du {0} de Ressources naturelles Canada. Contient de l'information visée par la {1}.":
   '<b>Kanada.</b> Das Relief und die Höhe der Bäume stammen aus dem {0} von Natural Resources Canada. Enthält Informationen, die unter der {1} lizenziert sind.',
 "<b>Irlande.</b> À Portmarnock, Royal Dublin, Baltray et Druids Glen, le relief et la hauteur des arbres viennent du {0} et de l'Office of Public Works : Contains Irish Public Sector Data (Geological Survey Ireland &amp; the Office of Public Works) licensed under a Creative Commons Attribution 4.0 International ({1}) licence. Les données sont modifiées : maille réduite à 1 m.":
   '<b>Irland.</b> In Portmarnock, Royal Dublin, Baltray und Druids Glen stammen das Relief und die Höhe der Bäume von {0} und dem Office of Public Works: Contains Irish Public Sector Data (Geological Survey Ireland &amp; the Office of Public Works) licensed under a Creative Commons Attribution 4.0 International ({1}) licence. Die Daten sind verändert: auf ein 1-m-Raster umgerechnet.',
 '<b>Suède.</b> Le relief vient des relevés laser de {0}, sous licence {1}, redistribués par {2}. ©Lantmäteriet, Markhöjdmodell. Données modifiées : Tee Line en tire les courbes de niveau et les talus.':
   '<b>Schweden.</b> Das Relief stammt aus den Laserscandaten von {0}, unter der Lizenz {1}, weiterverteilt von {2}. ©Lantmäteriet, Markhöjdmodell. Veränderte Daten: Tee Line leitet daraus die Höhenlinien und Böschungen ab.',
 # un nom de service allemand glissé dans une phrase prend la marque du cas : « der Hessischen Verwaltung », « von der Bayerischen… »
 'Hessische Verwaltung für Bodenmanagement und Geoinformation': 'Hessischen Verwaltung für Bodenmanagement und Geoinformation',
 'Bayerische Vermessungsverwaltung': 'Bayerischen Vermessungsverwaltung',
 '<b>Hesse, Berlin et Hambourg.</b> Le relief vient des relevés laser de la {0} et de la {1}, données ouvertes publiées sous la licence {2}, et, à Hambourg, de {3} (Freie und Hansestadt Hamburg, Landesbetrieb Geoinformation und Vermessung), sous licence {4}. Ces relevés sont redistribués par {5}. Tee Line en tire les courbes de niveau et les talus. La photo aérienne qui sert à contrôler les tracés à Berlin vient de GeoBasis-DE / LGB.':
   '<b>Hessen, Berlin und Hamburg.</b> Das Relief stammt aus den Laserscandaten der {0} und der {1}, offene Daten unter der Lizenz {2}, und in Hamburg vom {3} (Freie und Hansestadt Hamburg, Landesbetrieb Geoinformation und Vermessung), unter der Lizenz {4}. Diese Daten werden von {5} weiterverteilt. Tee Line leitet daraus die Höhenlinien und Böschungen ab. Das Luftbild, mit dem die Zeichnungen in Berlin geprüft werden, stammt von GeoBasis-DE / LGB.',
 '<b>Allemagne.</b> En Rhénanie-du-Nord-Westphalie, le relief, les arbres et la photo aérienne qui sert à contrôler les tracés viennent de {0}, données ouvertes publiées sous la licence {1}. En Bavière, ils viennent de la {2} (www.geodaten.bayern.de), sous licence {3} ; Tee Line en tire les courbes de niveau, les talus et la hauteur des arbres. Dans le Brandebourg, ils viennent de {4} (Landesvermessung und Geobasisinformation Brandenburg), sous licence {5}. Dans le Bade-Wurtemberg, ils viennent du {6} (Landesamt für Geoinformation und Landentwicklung, www.lgl-bw.de), sous la même licence. Dans le Mecklembourg-Poméranie-Occidentale, ils viennent de {7} (© GeoBasis-DE/M-V 2026), sous licence {8}. Dans le Schleswig-Holstein, ils viennent du {9} (© GeoBasis-DE/LVermGeo SH/CC BY 4.0), sous la même licence. En Basse-Saxe, ils viennent du {10} (LGLN (2026), CC BY 4.0), sous la même licence. En Saxe, ils viennent du {11} (GeoSN), sous licence {12}. En Rhénanie-Palatinat, ils viennent du {13} (©GeoBasis-DE / LVermGeoRP 2026, dl-de/by-2-0, www.lvermgeo.rlp.de, données transformées), sous la même licence. Dans la Sarre, la photo aérienne vient du {14} (GeoBasis DE/LVGL-SL (2026)), sous la même licence. Ils sont transformés de la même façon.':
   '<b>Deutschland.</b> In Nordrhein-Westfalen stammen das Relief, die Bäume und das Luftbild, mit dem die Zeichnungen geprüft werden, von {0}, offene Daten unter der Lizenz {1}. In Bayern stammen sie von der {2} (www.geodaten.bayern.de), unter der Lizenz {3}; Tee Line leitet daraus die Höhenlinien, die Böschungen und die Höhe der Bäume ab. In Brandenburg stammen sie von {4} (Landesvermessung und Geobasisinformation Brandenburg), unter der Lizenz {5}. In Baden-Württemberg stammen sie vom {6} (Landesamt für Geoinformation und Landentwicklung, www.lgl-bw.de), unter derselben Lizenz. In Mecklenburg-Vorpommern stammen sie von {7} (© GeoBasis-DE/M-V 2026), unter der Lizenz {8}. In Schleswig-Holstein stammen sie vom {9} (© GeoBasis-DE/LVermGeo SH/CC BY 4.0), unter derselben Lizenz. In Niedersachsen stammen sie vom {10} (LGLN (2026), CC BY 4.0), unter derselben Lizenz. In Sachsen stammen sie vom {11} (GeoSN), unter der Lizenz {12}. In Rheinland-Pfalz stammen sie vom {13} (©GeoBasis-DE / LVermGeoRP 2026, dl-de/by-2-0, www.lvermgeo.rlp.de, Daten bearbeitet), unter derselben Lizenz. Im Saarland stammt das Luftbild vom {14} (GeoBasis DE/LVGL-SL (2026)), unter derselben Lizenz. Sie werden auf dieselbe Weise verarbeitet.',
 'Cartes de score':
   'Scorekarten',
 'Le par, les handicaps et les longueurs des trous viennent des cartes de score. En cas de différence, la carte du club fait foi.':
   'Par, Vorgaben und Lochlängen stammen aus Scorekarten. Bei Abweichungen gilt die Scorekarte des Clubs.',
 "Une erreur sur un parcours ? Écrivez à {0}, ou utilisez « Signaler un problème » dans l'app.":
   'Ein Fehler auf einem Platz? Schreiben Sie an {0} oder nutzen Sie „Problem melden“ in der App.',
 'Vent':
   'Wind',
 "Prévisions de {0}, l'Institut météorologique norvégien, sous licence {1}. Tee Line convertit la vitesse en km/h ou en mph et rapporte la direction à l'axe du trou.":
   'Vorhersagen von {0}, dem Norwegischen Meteorologischen Institut, unter der Lizenz {1}. Tee Line rechnet die Geschwindigkeit in km/h oder mph um und bezieht die Richtung auf die Achse des Lochs.',
 'Clubs de golf':
   'Golfclubs',
 "Tee Line est une application indépendante. Elle n'est liée à aucun des clubs affichés, et aucun ne la parraine. Les noms des clubs et des parcours servent seulement à désigner les lieux.":
   'Tee Line ist eine unabhängige App. Sie ist mit keinem der angezeigten Clubs verbunden, und keiner von ihnen unterstützt sie. Die Namen der Clubs und Plätze dienen nur dazu, die Orte zu bezeichnen.',
 'Licence de Tee Line':
   'Lizenz von Tee Line',
 "<b>Le code</b> de Tee Line est protégé par le droit d'auteur. © {0}, tous droits réservés. Il ne peut pas être copié, modifié ou redistribué sans accord écrit.":
   '<b>Der Code</b> von Tee Line ist urheberrechtlich geschützt. © {0}, alle Rechte vorbehalten. Er darf ohne schriftliche Zustimmung nicht kopiert, verändert oder weiterverbreitet werden.',
 "<b>Les fichiers de parcours</b> de Tee Line sont partagés sous la licence {0}, celle d'OpenStreetMap : vous pouvez les réutiliser en citant les sources et en partageant vos propres améliorations sous la même licence. Ils sont en accès libre sur teeline.eu, un fichier par parcours. Pour en recevoir la liste, écrivez-nous. Le relief de l'île Maurice n'est pas compris dans ce partage.":
   '<b>Die Platzdateien</b> von Tee Line werden unter der Lizenz {0} geteilt, der Lizenz von OpenStreetMap: Sie dürfen sie weiterverwenden, wenn Sie die Quellen nennen und Ihre eigenen Verbesserungen unter derselben Lizenz teilen. Sie sind auf teeline.eu frei zugänglich, eine Datei pro Platz. Schreiben Sie uns, um die Liste zu erhalten. Das Relief von Mauritius ist davon ausgenommen.',
 'Logiciels libres utilisés':
   'Verwendete freie Software',
 '<b>three.js</b> (affichage de la carte en 3D), avec ses modules OrbitControls et BufferGeometryUtils. © 2010-2024 three.js authors. Licence MIT.':
   '<b>three.js</b> (3D-Darstellung der Karte), mit seinen Modulen OrbitControls und BufferGeometryUtils. © 2010-2024 three.js authors. MIT-Lizenz.',
 '<b>supabase-js</b> (lien avec le serveur des comptes). © 2020 Supabase. Licence MIT. Il contient <b>tslib</b>, © Microsoft Corporation, licence 0BSD.':
   '<b>supabase-js</b> (Verbindung zum Kontoserver). © 2020 Supabase. MIT-Lizenz. Enthält <b>tslib</b>, © Microsoft Corporation, 0BSD-Lizenz.',
 '<b>Capacitor</b> (app iPhone). © 2017-present Drifty Co. Licence MIT.':
   '<b>Capacitor</b> (iPhone-App). © 2017-present Drifty Co. MIT-Lizenz.',
 "<b>ion-ios-geolocation</b> (position dans l'app iPhone). © 2025 Ionic. Licence MIT.":
   '<b>ion-ios-geolocation</b> (Standort in der iPhone-App). © 2025 Ionic. MIT-Lizenz.',
 "<b>Apache Cordova</b> (une partie, reprise par Capacitor dans l'app iPhone). © The Apache Software Foundation. Licence Apache 2.0.":
   '<b>Apache Cordova</b> (ein Teil davon, von Capacitor in die iPhone-App übernommen). © The Apache Software Foundation. Apache-2.0-Lizenz.',
 'Licence MIT :':
   'MIT-Lizenz:',
 'Licence 0BSD :':
   '0BSD-Lizenz:',
 'Licence Apache 2.0 :':
   'Apache-2.0-Lizenz:',
 'Polices':
   'Schriftarten',
 'IBM Plex Mono et IBM Plex Sans Condensed. © 2017 IBM Corp., nom de police réservé « Plex ». Newsreader. © 2020 The Newsreader Project Authors. Licence {0}.':
   'IBM Plex Mono und IBM Plex Sans Condensed. © 2017 IBM Corp., mit dem reservierten Schriftnamen „Plex“. Newsreader. © 2020 The Newsreader Project Authors. Lizenz: {0}.',
 # ---------------------------------------------------------------- Communs aux quatre pages : leurs noms, le retour, la ligne de contact
 'Mentions légales':
   'Impressum',
 'Confidentialité':
   'Datenschutz',
 'Conditions':
   'Bedingungen',
 'Retour':
   'Zurück',
 'Autres informations':
   'Weitere Informationen',
 'Contact : {0} · mise à jour le {1}':
   'Kontakt: {0} · Stand: {1}',
 # ---------------------------------------------------------------- Mentions légales
 'Éditeur':
   'Herausgeber',
 'Siège social : {0}.':
   'Sitz der Gesellschaft: {0}, Frankreich.',
 'Registre du commerce et des sociétés de {0}, numéro {1}.':
   'Handels- und Gesellschaftsregister (RCS) {0}, Nummer {1}.',
 'TVA : {0}.':
   'Umsatzsteuer-Identifikationsnummer: {0}.',
 'Téléphone : {0}.':
   'Telefon: {0}.',
 'Email : {0}.':
   'E-Mail: {0}.',
 'société par actions simplifiée à associé unique':
   'vereinfachte Aktiengesellschaft französischen Rechts mit einem einzigen Gesellschafter (société par actions simplifiée à associé unique)',
 'euro':
   'Euro',
 'Tee Line est éditée par <b>{0}</b>, {1} au capital de {2} {3}.':
   'Herausgeber von Tee Line ist <b>{0}</b>, {1} mit einem Gesellschaftskapital von {2} {3}.',
 'Directeur de la publication : {0}.':
   'Vertreten durch den Präsidenten: {0}. Verantwortlich für den Inhalt: {0}.',
 'Hébergement':
   'Hosting',
 "<b>Le site et l'app</b> (teeline.eu) sont hébergés par OVHcloud : OVH SAS, 2 rue Kellermann, 59100 Roubaix, France. Téléphone : 1007 en France, ou +33 9 72 10 10 07 depuis l'étranger. {0}.":
   '<b>Die Website und die App</b> (teeline.eu) werden von OVHcloud gehostet: OVH SAS, 2 rue Kellermann, 59100 Roubaix, Frankreich. Telefon: 1007 in Frankreich oder +33 9 72 10 10 07 aus dem Ausland. {0}.',
 '<b>Les comptes et les parties</b> sont hébergés par Supabase Pte. Ltd., 65 Chulia Street #38-02/03, OCBC Centre, Singapour 049513, sur des serveurs situés à Paris. {0}.':
   '<b>Die Konten und Runden</b> werden von Supabase Pte. Ltd., 65 Chulia Street #38-02/03, OCBC Centre, Singapur 049513, auf Servern in Paris gehostet. {0}.',
 'Propriété intellectuelle':
   'Geistiges Eigentum',
 'Le code de Tee Line est protégé par le droit d\'auteur, tous droits réservés. Les fichiers de parcours, eux, sont partagés sous licence ODbL. Le détail des sources et des licences est dans les <a href="credits.html">Crédits</a>.':
   'Der Code von Tee Line ist urheberrechtlich geschützt, alle Rechte vorbehalten. Die Platzdateien werden dagegen unter der ODbL-Lizenz geteilt. Die Einzelheiten zu Quellen und Lizenzen stehen in den <a href="credits.html">Credits</a>.',
 'Le nom « Tee Line » et son logo désignent cette application : merci de ne pas les reprendre pour une autre app sans accord.':
   'Der Name „Tee Line“ und sein Logo bezeichnen diese App: Bitte verwenden Sie sie nicht ohne Zustimmung für eine andere App.',
 'Exactitude des cartes':
   'Genauigkeit der Karten',
 'Les cartes, les distances et le relief sont donnés à titre indicatif. Ils dépendent des données disponibles et de la précision du GPS du téléphone. Sur le parcours, les repères du club et vos yeux priment.':
   'Karten, Entfernungen und Relief dienen nur zur Orientierung. Sie hängen von den verfügbaren Daten und von der Genauigkeit des Smartphone-GPS ab. Auf dem Platz haben die Markierungen des Clubs und Ihre eigenen Augen Vorrang.',
 'Vos données':
   'Ihre Daten',
 'Tout est expliqué dans la page <a href="confidentialite.html">Confidentialité</a>. Les règles d\'usage de l\'app sont dans les <a href="conditions.html">Conditions</a>.':
   'Alles ist auf der Seite <a href="confidentialite.html">Datenschutz</a> erklärt. Die Regeln für die Nutzung der App stehen in den <a href="conditions.html">Nutzungsbedingungen</a>.',
 # ---------------------------------------------------------------- Confidentialité
 'Sans compte, vos parties restent dans le téléphone':
   'Ohne Konto bleiben Ihre Runden auf dem Smartphone',
 "Votre position aussi. L'app télécharge seulement les cartes et le vent du parcours.":
   'Ihr Standort auch. Die App lädt nur die Karten und den Wind des Platzes herunter.',
 'Ni pub, ni suivi, ni revente':
   'Keine Werbung, kein Tracking, kein Weiterverkauf',
 "Aucun outil de mesure d'audience, aucun cookie de suivi.":
   'Kein Analysewerkzeug, kein Tracking-Cookie.',
 'Tout effacer en un geste':
   'Alles mit einem Handgriff löschen',
 'Supprimer le compte efface vos données du serveur, tout de suite et définitivement.':
   'Mit „Konto löschen“ werden Ihre Daten sofort und endgültig vom Server entfernt.',
 'Qui est responsable':
   'Wer verantwortlich ist',
 "Le responsable de vos données est {0}, {1}, {2}, l'éditeur de Tee Line. Pour toute question ou demande : {3}.":
   'Verantwortlicher für die Verarbeitung Ihrer Daten ist {0}, {1}, {2}, Frankreich, Herausgeber von Tee Line. Für jede Frage oder Anfrage: {3}.',
 'Ce que le compte enregistre':
   'Was das Konto speichert',
 "<b>Votre adresse email</b>, uniquement pour vous connecter à votre compte et répondre à vos messages « Signaler un problème ». Elle n'est ni affichée aux autres joueurs, ni utilisée pour de la publicité.":
   '<b>Ihre E-Mail-Adresse</b>, nur um Sie bei Ihrem Konto anzumelden und auf Ihre Nachrichten über „Problem melden“ zu antworten. Sie wird weder anderen Spielern angezeigt noch für Werbung verwendet.',
 "<b>Un identifiant technique donné par Apple</b>, si vous choisissez « Continuer avec Apple » dans l'app iPhone. Il sert seulement à vous reconnaître. Apple nous le transmet avec votre adresse email, ou avec une adresse de relais si vous masquez la vôtre. Nous ne demandons pas votre nom, et nous ne recevons jamais votre mot de passe Apple.":
   '<b>Eine technische Kennung von Apple</b>, wenn Sie in der iPhone-App „Mit Apple fortfahren“ wählen. Sie dient nur dazu, Sie wiederzuerkennen. Apple übermittelt sie uns zusammen mit Ihrer E-Mail-Adresse oder mit einer Weiterleitungsadresse, wenn Sie Ihre Adresse verbergen. Wir fragen nicht nach Ihrem Namen, und wir erhalten niemals Ihr Apple-Passwort.',
 'Si vous choisissez « Continuer avec Apple », Apple sait que vous utilisez Tee Line. Si vous masquez votre adresse, Apple fait aussi suivre les emails que nous vous envoyons. Apple applique alors sa propre politique de confidentialité. Vos parties et votre position ne lui sont pas envoyées.':
   'Wenn Sie „Mit Apple fortfahren“ wählen, weiß Apple, dass Sie Tee Line verwenden. Wenn Sie Ihre Adresse verbergen, leitet Apple außerdem die E-Mails weiter, die wir Ihnen schicken. Apple wendet dann seine eigene Datenschutzrichtlinie an. Ihre Runden und Ihr Standort werden nicht an Apple gesendet.',
 '<b>Votre pseudo</b> : au départ, le début de votre adresse email, ou « Joueur » si Apple masque votre adresse. Vous pouvez le changer quand vous voulez.':
   '<b>Ihr Spielername</b>: zunächst der Anfang Ihrer E-Mail-Adresse oder „Spieler“, wenn Apple Ihre Adresse verbirgt. Sie können ihn jederzeit ändern.',
 '<b>Le type de compte</b> (membre ou contributeur).':
   '<b>Die Art des Kontos</b> (Mitglied oder Mitwirkender).',
 "<b>Une clé d'accès Face ID / Touch ID</b>, si vous l'activez dans la version web. Votre visage ou votre empreinte ne quittent jamais votre téléphone : le serveur ne garde qu'une clé publique, inutilisable seule.":
   '<b>Ein Passkey für Face ID / Touch ID</b>, wenn Sie ihn in der Webversion aktivieren. Ihr Gesicht oder Ihr Fingerabdruck verlassen nie Ihr Smartphone: Der Server speichert nur einen öffentlichen Schlüssel, der allein nutzlos ist.',
 "<b>Vos parties</b> : le parcours, la couleur de départ, les heures de début et de fin, le score et le par de chaque trou, la version de l'app et celle de la carte et, pour chaque coup, l'heure, le club, la distance, l'endroit où la balle s'est arrêtée, la précision du GPS à cet endroit, le motif d'une pénalité et si vous étiez sur le golf ; pour le premier coup d'un trou, aussi l'endroit d'où vous l'avez joué.":
   '<b>Ihre Runden</b>: der Platz, die Abschlagfarbe, Beginn und Ende, das Ergebnis und das Par jedes Lochs, die Version der App und die der Karte und für jeden Schlag die Uhrzeit, der Schläger, die Entfernung, die Stelle, an der der Ball liegen geblieben ist, die GPS-Genauigkeit an dieser Stelle, der Grund eines Strafschlags und ob Sie auf dem Golfplatz waren; beim ersten Schlag eines Lochs auch die Stelle, von der aus Sie ihn gespielt haben.',
 "<b>Vos messages « Signaler un problème »</b>, avec le parcours ouvert, la version de l'app et celle du système du téléphone. Ils sont lus seulement par l'éditeur de l'app.":
   '<b>Ihre Nachrichten über „Problem melden“</b>, mit dem geöffneten Platz, der Version der App und der Systemversion des Smartphones. Sie werden nur vom Herausgeber der App gelesen.',
 '<b>Votre demande pour devenir contributeur</b>, si vous en faites une.':
   '<b>Ihre Anfrage, Mitwirkender zu werden</b>, falls Sie eine stellen.',
 '<b>Vos relevés de départs et de drapeaux</b>, si vous êtes contributeur : la position GPS de chaque relevé, sa précision et votre note.':
   '<b>Ihre Messungen von Abschlägen und Fahnen</b>, wenn Sie Mitwirkender sind: die GPS-Position jeder Messung, ihre Genauigkeit und Ihre Notiz.',
 'Pourquoi, et de quel droit':
   'Wozu, und auf welcher Rechtsgrundlage',
 '<b>Faire marcher votre compte</b> (connexion, parties, statistiques) : c\'est le service que vous demandez en créant un compte. La base est le contrat, c\'est-à-dire les <a href="conditions.html">Conditions</a> de l\'app.':
   '<b>Ihr Konto betreiben</b> (Anmeldung, Runden, Statistiken): Das ist der Dienst, den Sie mit dem Anlegen eines Kontos anfordern. Rechtsgrundlage ist der Vertrag, also die <a href="conditions.html">Nutzungsbedingungen</a> der App.',
 "<b>Corriger les cartes</b> avec vos signalements et vos relevés : c'est l'intérêt légitime de l'éditeur et des joueurs d'avoir des cartes justes.":
   '<b>Die Karten berichtigen</b> mit Ihren Meldungen und Messungen: Das ist das berechtigte Interesse des Herausgebers und der Spieler an richtigen Karten.',
 "<b>Protéger le service</b> : les hébergeurs gardent des journaux techniques (adresse IP, date, page demandée) pour la sécurité. C'est aussi un intérêt légitime.":
   '<b>Den Dienst schützen</b>: Die Hoster führen zur Sicherheit technische Protokolle (IP-Adresse, Datum, aufgerufene Seite). Auch das ist ein berechtigtes Interesse.',
 "Vos données ne servent à rien d'autre : pas de publicité, pas de profilage, pas de décision automatique.":
   'Ihre Daten dienen keinem anderen Zweck: keine Werbung, kein Profiling, keine automatisierte Entscheidung.',
 "Ce que Tee Line n'enregistre pas":
   'Was Tee Line nicht speichert',
 "Pas de suivi de votre position en continu : la position sert à l'écran pour trouver les golfs proches et calculer les distances. Elle reste dans le téléphone, sauf pour les coups que vous enregistrez avec un compte et, si vous êtes contributeur, pour vos relevés.":
   'Keine laufende Verfolgung Ihres Standorts: Der Standort dient auf dem Bildschirm dazu, Golfplätze in der Nähe zu finden und Entfernungen zu berechnen. Er bleibt auf dem Smartphone, außer bei den Schlägen, die Sie mit einem Konto aufzeichnen, und, wenn Sie Mitwirkender sind, bei Ihren Messungen.',
 'Pas de mot de passe.':
   'Kein Passwort.',
 "Pas de publicité, pas d'outil de mesure d'audience, pas de revente de données.":
   'Keine Werbung, kein Analysewerkzeug, kein Weiterverkauf von Daten.',
 "Pas de cookies de suivi. L'app utilise seulement le stockage du téléphone pour fonctionner (partie en cours, réglages, dernière position, session de connexion) : aucun bandeau de consentement n'est donc nécessaire.":
   'Keine Tracking-Cookies. Die App nutzt nur den Speicher des Smartphones, um zu funktionieren (laufende Runde, Einstellungen, letzter Standort, Anmeldesitzung): Ein Einwilligungsbanner ist deshalb nicht nötig.',
 'Qui reçoit les données':
   'Wer die Daten erhält',
 '<b>Supabase</b> (Supabase Pte. Ltd.) héberge les comptes et les parties sur des serveurs situés à <b>Paris</b>.':
   '<b>Supabase</b> (Supabase Pte. Ltd.) hostet die Konten und Runden auf Servern in <b>Paris</b>.',
 '<b>OVHcloud</b> (OVH SAS, 2 rue Kellermann, 59100 Roubaix, France) héberge le site et l\'app, achemine les emails de connexion et vos messages « Signaler un problème », et héberge la boîte de contact. Il voit votre adresse email, le contenu de ces messages et, comme tout hébergeur, l\'adresse IP de l\'appareil qui charge l\'app.':
   '<b>OVHcloud</b> (OVH SAS, 2 rue Kellermann, 59100 Roubaix, Frankreich) hostet die Website und die App, stellt die Anmelde-E-Mails und Ihre Nachrichten über „Problem melden“ zu und hostet das Kontaktpostfach. Es sieht Ihre E-Mail-Adresse, den Inhalt dieser Nachrichten und, wie jeder Hoster, die IP-Adresse des Geräts, das die App lädt.',
 "<b>GitHub</b> (GitHub, Inc.) garde, pendant 30 jours, une copie de sauvegarde chiffrée de la base.":
   '<b>GitHub</b> (GitHub, Inc.) bewahrt 30 Tage lang eine verschlüsselte Sicherungskopie der Datenbank auf.',
 '<b>Les autres joueurs</b> ne voient rien de vous.':
   '<b>Die anderen Spieler</b> sehen nichts von Ihnen.',
 "Le vent est demandé par le serveur de Tee Line à MET Norway pour la position du golf : votre téléphone n'appelle pas ce service et aucune donnée sur vous ne lui est envoyée.":
   'Der Wind wird vom Server von Tee Line bei MET Norway für den Standort des Golfplatzes abgefragt: Ihr Smartphone ruft diesen Dienst nicht auf, und es werden ihm keine Daten über Sie gesendet.',
 "Vos données ne sont ni vendues, ni louées, ni transmises à d'autres sociétés que ces trois prestataires et, dans le cas ci-dessus, Apple.":
   'Ihre Daten werden weder verkauft noch vermietet noch an andere Unternehmen weitergegeben als an diese drei Dienstleister und, im oben genannten Fall, an Apple.',
 "Ces trois prestataires protègent vos données au moins aussi bien que le dit cette page : Supabase et OVHcloud s'y engagent par contrat, et la copie gardée par GitHub est chiffrée.":
   'Diese drei Dienstleister schützen Ihre Daten mindestens so gut, wie es auf dieser Seite steht: Supabase und OVHcloud sind vertraglich dazu verpflichtet, und die von GitHub aufbewahrte Kopie ist verschlüsselt.',
 "Hors de l'Union européenne":
   'Außerhalb der Europäischen Union',
 "Les comptes sont stockés à Paris. Supabase (Singapour, États-Unis) et GitHub (États-Unis) peuvent toutefois traiter des données hors de l'Union européenne, par exemple pour l'assistance technique ou les sauvegardes. Ces transferts sont encadrés : clauses contractuelles types de la Commission européenne pour Supabase, cadre de protection des données UE-États-Unis (Data Privacy Framework) et clauses contractuelles types pour GitHub.":
   'Die Konten werden in Paris gespeichert. Supabase (Singapur, USA) und GitHub (USA) können jedoch Daten außerhalb der Europäischen Union verarbeiten, zum Beispiel für den technischen Support oder für Sicherungen. Diese Übermittlungen sind abgesichert: Standardvertragsklauseln der Europäischen Kommission für Supabase, EU-US-Datenschutzrahmen (Data Privacy Framework) und Standardvertragsklauseln für GitHub.',
 'Combien de temps':
   'Wie lange',
 "<b>Compte, parties, messages, relevés</b> : tant que le compte existe. <b>Supprimer le compte</b>, dans l'app, les efface immédiatement et définitivement. Si vous vous connectiez avec Apple, retirez aussi Tee Line dans les réglages de votre iPhone : votre nom, puis « Se connecter avec Apple ».":
   '<b>Konto, Runden, Nachrichten, Messungen</b>: solange das Konto besteht. <b>Konto löschen</b>, in der App, entfernt sie sofort und endgültig. Wenn Sie sich mit Apple angemeldet haben, entfernen Sie Tee Line auch in den Einstellungen Ihres iPhone: Ihr Name, dann „Mit Apple anmelden“.',
 "<b>Messages « Signaler un problème »</b> : une copie arrive par email dans la boîte de contact, avec votre pseudo et votre adresse pour pouvoir vous répondre. Elle y reste un an au plus, même si le compte est supprimé. Pour l'effacer plus tôt, écrivez à {0}.":
   '<b>Nachrichten über „Problem melden“</b>: Eine Kopie geht per E-Mail an das Kontaktpostfach, mit Ihrem Spielernamen und Ihrer Adresse, damit wir Ihnen antworten können. Sie bleibt dort höchstens ein Jahr, auch wenn das Konto gelöscht wird. Um sie früher löschen zu lassen, schreiben Sie an {0}.',
 "<b>Copies de sauvegarde</b> : 30 jours au plus, puis elles s'effacent.":
   '<b>Sicherungskopien</b>: höchstens 30 Tage, dann werden sie gelöscht.',
 "<b>Partie jouée sans compte</b> : elle reste dans le téléphone et n'est pas envoyée.":
   '<b>Runde ohne Konto</b>: Sie bleibt auf dem Smartphone und wird nicht gesendet.',
 'Les emplacements de départs et de drapeaux déjà validés restent dans les cartes après la suppression du compte, sans lien avec vous.':
   'Bereits bestätigte Positionen von Abschlägen und Fahnen bleiben nach dem Löschen des Kontos in den Karten, ohne Bezug zu Ihnen.',
 'Vos droits':
   'Ihre Rechte',
 'Vous pouvez à tout moment consulter, corriger, récupérer ou effacer vos données, en limiter l\'usage ou vous y opposer, en écrivant à {0}. La réponse arrive sous un mois. Si elle ne vous satisfait pas, vous pouvez saisir la <a href="https://www.cnil.fr/fr/plaintes" rel="noopener">CNIL</a>, ou l\'autorité de protection des données du pays où vous vivez.':
   'Sie können Ihre Daten jederzeit einsehen, berichtigen, erhalten oder löschen lassen, ihre Verwendung einschränken oder ihr widersprechen, indem Sie an {0} schreiben. Die Antwort kommt innerhalb eines Monats. Wenn sie Sie nicht zufriedenstellt, können Sie sich an die <a href="https://www.cnil.fr/fr/plaintes" rel="noopener">CNIL</a>, die französische Datenschutzbehörde, oder an die Datenschutzbehörde des Landes wenden, in dem Sie leben.',
 "<b>Pour couper la position</b>, ouvrez les réglages de votre iPhone : « Confidentialité et sécurité », « Service de localisation », « Tee Line », puis « Jamais ». Dans la version web, passez par les réglages de votre navigateur. L'app marche aussi sans la position : vous placez alors la balle en touchant la carte.":
   '<b>Um den Standort auszuschalten</b>, öffnen Sie die Einstellungen Ihres iPhone: „Datenschutz &amp; Sicherheit“, „Ortungsdienste“, „Tee Line“, dann „Nie“. In der Webversion nutzen Sie die Einstellungen Ihres Browsers. Die App funktioniert auch ohne Standort: Dann platzieren Sie den Ball, indem Sie auf die Karte tippen.',
 # ---------------------------------------------------------------- Conditions
 "Conditions d'utilisation":
   'Nutzungsbedingungen',
 "Les règles du jeu de Tee Line, en clair. Utiliser l'app, c'est les accepter.":
   'Die Spielregeln von Tee Line, in klaren Worten. Wer die App nutzt, akzeptiert sie.',
 'Le service':
   'Der Dienst',
 "Tee Line affiche la carte de parcours de golf, la distance au drapeau avec le GPS du téléphone, et garde vos parties. L'app est éditée par {0}. Elle est gratuite et s'utilise sans compte.":
   'Tee Line zeigt die Karte von Golfplätzen und, mit dem GPS des Smartphones, die Entfernung zur Fahne, und bewahrt Ihre Runden auf. Die App wird von {0} herausgegeben. Sie ist kostenlos und lässt sich ohne Konto nutzen.',
 'Le compte':
   'Das Konto',
 "Le compte est facultatif. Il sert à garder vos parties et vos statistiques d'un appareil à l'autre. Il se crée avec une adresse email qui est la vôtre ou, dans l'app iPhone, avec « Continuer avec Apple ». Un compte est personnel.":
   'Das Konto ist freiwillig. Es dient dazu, Ihre Runden und Statistiken von einem Gerät zum anderen zu behalten. Es wird mit einer E-Mail-Adresse angelegt, die Ihnen gehört, oder, in der iPhone-App, mit „Mit Apple fortfahren“. Ein Konto ist persönlich.',
 "Si vous avez moins de 16 ans, demandez l'accord d'un parent avant de créer un compte.":
   'Wenn Sie jünger als 16 Jahre sind, bitten Sie einen Elternteil um Zustimmung, bevor Sie ein Konto anlegen.',
 "Vous pouvez supprimer votre compte à tout moment, dans l'app. L'éditeur peut fermer un compte utilisé pour nuire au service ou aux autres joueurs.":
   'Sie können Ihr Konto jederzeit in der App löschen. Der Herausgeber kann ein Konto schließen, das genutzt wird, um dem Dienst oder anderen Spielern zu schaden.',
 'Sur le parcours':
   'Auf dem Platz',
 'Les cartes, les distances, le relief et le vent sont donnés à titre indicatif. Ils dépendent des données disponibles et de la précision du GPS (souvent 3 à 10 mètres). Les repères du club, ses règles locales et les consignes de sécurité priment toujours.':
   'Karten, Entfernungen, Relief und Wind dienen nur zur Orientierung. Sie hängen von den verfügbaren Daten und von der Genauigkeit des GPS ab (oft 3 bis 10 Meter). Die Markierungen des Clubs, seine Platzregeln und die Sicherheitshinweise haben immer Vorrang.',
 "Regardez autour de vous avant de jouer : l'app ne voit ni les autres joueurs, ni les travaux, ni l'orage.":
   'Schauen Sie sich um, bevor Sie spielen: Die App sieht weder andere Spieler noch Arbeiten auf dem Platz noch ein Gewitter.',
 "En compétition, vérifiez que l'usage d'un appareil de mesure est autorisé par le règlement.":
   'Prüfen Sie im Turnier, ob die Regeln die Verwendung eines Entfernungsmessgeräts erlauben.',
 'Vos contributions':
   'Ihre Beiträge',
 'Quand vous signalez une erreur ou envoyez un relevé de départ ou de drapeau, vous acceptez qu\'il serve à corriger les cartes et qu\'il soit publié avec elles sous la licence ouverte ODbL (voir les <a href="credits.html">Crédits</a>). Envoyez seulement des relevés que vous avez faits vous-même.':
   'Wenn Sie einen Fehler melden oder eine Messung eines Abschlags oder einer Fahne senden, sind Sie damit einverstanden, dass sie zur Berichtigung der Karten dient und mit ihnen unter der offenen Lizenz ODbL veröffentlicht wird (siehe <a href="credits.html">Credits</a>). Senden Sie nur Messungen, die Sie selbst gemacht haben.',
 "Ce qui n'est pas permis":
   'Was nicht erlaubt ist',
 "Chercher à accéder aux données d'autres joueurs, perturber le service, ou envoyer de faux relevés.":
   'Zu versuchen, auf die Daten anderer Spieler zuzugreifen, den Dienst zu stören oder falsche Messungen zu senden.',
 'Copier ou redistribuer le code de l\'app sans accord écrit. Les fichiers de parcours, eux, sont libres : leur licence est dans les <a href="credits.html">Crédits</a>.':
   'Den Code der App ohne schriftliche Zustimmung zu kopieren oder weiterzuverbreiten. Die Platzdateien dagegen sind frei: Ihre Lizenz steht in den <a href="credits.html">Credits</a>.',
 'Disponibilité et responsabilité':
   'Verfügbarkeit und Haftung',
 "Tee Line est fournie telle quelle. L'éditeur fait de son mieux pour qu'elle soit juste et disponible, sans pouvoir le garantir : une carte peut contenir une erreur, le service peut s'interrompre, changer ou s'arrêter.":
   'Tee Line wird so bereitgestellt, wie es ist. Der Herausgeber tut sein Bestes, damit die App richtig und verfügbar ist, kann es aber nicht garantieren: Eine Karte kann einen Fehler enthalten, der Dienst kann unterbrochen, geändert oder eingestellt werden.',
 "L'éditeur ne peut pas être tenu responsable d'un score, d'une balle perdue ou d'un dommage lié à une distance ou une carte inexacte. Cette limite ne joue pas en cas de faute lourde ou intentionnelle de l'éditeur, ni pour un dommage corporel dû à sa faute, ni dans les cas où la loi interdit de limiter la responsabilité. Rien dans ces conditions ne retire les droits que la loi vous donne.":
   'Der Herausgeber haftet nicht für ein Spielergebnis, einen verlorenen Ball oder einen Schaden, der auf eine ungenaue Entfernung oder Karte zurückgeht. Diese Beschränkung gilt nicht bei grober Fahrlässigkeit oder Vorsatz des Herausgebers, nicht für Schäden aus der Verletzung des Lebens, des Körpers oder der Gesundheit, die auf sein Verschulden zurückgehen, und nicht in den Fällen, in denen das Gesetz eine Haftungsbeschränkung untersagt. Nichts in diesen Bedingungen nimmt Ihnen die Rechte, die Ihnen das Gesetz gibt.',
 'Changements':
   'Änderungen',
 "Ces conditions peuvent évoluer avec l'app. La date de mise à jour est en bas de page. Si un changement est important, il est annoncé dans l'app.":
   'Diese Bedingungen können sich mit der App weiterentwickeln. Das Datum der letzten Änderung steht unten auf der Seite. Eine wichtige Änderung wird in der App angekündigt.',
 'Droit applicable':
   'Anwendbares Recht',
 "Ces conditions suivent le droit français. En cas de désaccord, écrivez d'abord au contact ci-dessous : la plupart des problèmes se règlent ainsi. À défaut, les tribunaux français sont compétents. Si vous êtes un consommateur et vivez dans un autre pays, vous gardez la protection des règles impératives de ce pays et vous pouvez aussi saisir les tribunaux du lieu où vous vivez.":
   'Für diese Bedingungen gilt französisches Recht. Schreiben Sie bei Unstimmigkeiten zuerst an den unten genannten Kontakt: Die meisten Probleme lassen sich so lösen. Lässt sich keine Einigung finden, sind die französischen Gerichte zuständig. Wenn Sie Verbraucher sind und in einem anderen Land leben, behalten Sie den Schutz der zwingenden Vorschriften dieses Landes und können auch die Gerichte Ihres Wohnorts anrufen.',
}
