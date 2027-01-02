"""Sources de relief et de photo aérienne hors de France, une par pays ou par Land.

La fiche d'un parcours (outils/parcours/fiches/<id>.json) porte `relief` : absent = IGN (France), sinon une clé de SOURCES.
Chaque source donne :
  module   le module de outils/lidar qui sait lire le relief (fetch(data, id, out) et grille(S, W, N, E, largeur, hauteur)) ;
  photo    l'adresse WMS de la photo aérienne (EPSG:4326, mêmes paramètres que l'IGN), ou 'module' : la fonction photo(s, w, n, e, W, H) du module ;
  cr       la légende sous la carte dans l'app ;
  relief   la phrase de la note « Sources » du parcours ;
  court    le nom court de la source dans le champ src des données ;
  nom_photo  comment nommer la photo dans les notes de tracé.
Licences vérifiées avant tout usage : voir docs ou la mémoire du projet (usage commercial permis, crédit si la licence le demande)."""
import json, os

IGN = dict(module='fetch_lidar', photo='https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
           cr=None, relief="Relief, courbes de niveau, arbres et talus des bunkers : relevés LiDAR HD de l'IGN (maille 0,5 m).", court='IGN LiDAR HD', nom_photo="photo IGN (BD ORTHO)")
SOURCES = {
    # France, là où le LiDAR HD n'est pas encore publié : RGE ALTI et modèle de surface de l'IGN, Licence Ouverte 2.0 (déjà aux Crédits).
    'rge': dict(IGN, module='fetch_rge', relief="Relief, courbes de niveau et talus des bunkers : RGE ALTI de l'IGN (maille 1 m).", court='IGN RGE ALTI'),
    # Antilles (Guadeloupe, Martinique) : photo de l'IGN, et RGE ALTI 1 m de l'IGN lu chez Mapterhorn (frrgealti1caribbean), Licence Ouverte 2.0.
    'ant': dict(IGN, module='fetch_mapterhorn', relief="Relief, courbes de niveau et talus des bunkers : RGE ALTI de l'IGN (maille 1 m).", court='IGN RGE ALTI'),
    # Rhénanie-du-Nord-Westphalie : Geobasis NRW, Datenlizenz Deutschland Zero 2.0 (aucune condition ; la source est citée quand même).
    'nrw': dict(module='fetch_nrw', photo='https://www.wms.nrw.de/geobasis/wms_nw_dop?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=nw_dop_rgb&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
                cr='© OpenStreetMap · Geobasis NRW', relief="Relief, courbes de niveau, arbres et talus des bunkers : relevés laser de Geobasis NRW (maille 1 m, données ouvertes dl-de/zero-2-0).",
                court='Geobasis NRW (DGM1, nDOM50)', nom_photo='photo aérienne de Geobasis NRW'),
    # Bavière : Bayerische Vermessungsverwaltung, CC BY 4.0 (crédit obligatoire).
    'bayern': dict(module='fetch_bayern', photo='module',
                   cr='© OpenStreetMap · Bayerische Vermessungsverwaltung', relief="Relief, courbes de niveau, arbres et talus des bunkers : relevés de la Bayerische Vermessungsverwaltung, www.geodaten.bayern.de (relief à la maille 1 m, licence CC BY 4.0).",
                   court='Bayerische Vermessungsverwaltung (DGM1, DOM20)', nom_photo='photo aérienne de la Bayerische Vermessungsverwaltung'),
    # Brandebourg : GeoBasis-DE / LGB, Datenlizenz Deutschland Namensnennung 2.0 (crédit obligatoire).
    'brandenburg': dict(module='fetch_brandenburg', photo='https://isk.geobasis-bb.de/mapproxy/dop20c/service/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=bebb_dop20c&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
                        cr='© OpenStreetMap · GeoBasis-DE / LGB', relief="Relief, courbes de niveau, arbres et talus des bunkers : relevés de GeoBasis-DE / LGB, la Landesvermessung und Geobasisinformation Brandenburg (relief à la maille 1 m, licence dl-de/by-2-0).",
                        court='GeoBasis-DE / LGB (DGM1, bDOM)', nom_photo='photo aérienne de GeoBasis-DE / LGB'),
    # Bade-Wurtemberg : LGL, Datenlizenz Deutschland Namensnennung 2.0 (crédit obligatoire : LGL, www.lgl-bw.de).
    'bw': dict(module='fetch_bw', photo='module',
               cr='© OpenStreetMap · LGL, www.lgl-bw.de', relief="Relief, courbes de niveau, arbres et talus des bunkers : relevés du Landesamt für Geoinformation und Landentwicklung Baden-Württemberg (LGL, www.lgl-bw.de ; relief à la maille 1 m, licence dl-de/by-2-0).",
               court='LGL Baden-Württemberg (DGM1, nDOM1)', nom_photo='photo aérienne du LGL Baden-Württemberg'),
    # Mecklembourg-Poméranie-Occidentale : GeoBasis-DE/M-V, CC BY 4.0 (crédit obligatoire : © GeoBasis-DE/M-V).
    'mv': dict(module='fetch_mv', photo='https://www.geodaten-mv.de/dienste/adv_dop?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=mv_dop&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
               cr='© OpenStreetMap · GeoBasis-DE/M-V', relief="Relief, courbes de niveau, arbres et talus des bunkers : relevés de GeoBasis-DE/M-V, le service de géoinformation du Mecklembourg-Poméranie-Occidentale (relief à la maille 1 m, licence CC BY 4.0).",
               court='GeoBasis-DE/M-V (DGM1, DOM1)', nom_photo='photo aérienne de GeoBasis-DE/M-V'),
    # Schleswig-Holstein : LVermGeo SH, CC BY 4.0 (crédit obligatoire : © GeoBasis-DE/LVermGeo SH/CC BY 4.0).
    'sh': dict(module='fetch_sh', photo='https://dienste.gdi-sh.de/WMS_SH_DOP20col_OpenGBD?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=sh_dop20_rgb&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
               cr='© OpenStreetMap · GeoBasis-DE/LVermGeo SH/CC BY 4.0', relief="Relief, courbes de niveau, arbres et talus des bunkers : relevés du Landesamt für Vermessung und Geoinformation Schleswig-Holstein (© GeoBasis-DE/LVermGeo SH/CC BY 4.0 ; relief à la maille 1 m).",
               court='LVermGeo SH (DGM1, bDOM)', nom_photo='photo aérienne du LVermGeo SH'),
    # Basse-Saxe : LGLN, CC BY 4.0 (crédit obligatoire : LGLN (année de la récupération), CC BY 4.0).
    'ni': dict(module='fetch_ni', photo='https://opendata.lgln.niedersachsen.de/doorman/noauth/dop_wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ni_dop20&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
               cr='© OpenStreetMap · LGLN (2026), CC BY 4.0', relief="Relief, courbes de niveau, arbres et talus des bunkers : relevés du Landesamt für Geoinformation und Landesvermessung Niedersachsen (LGLN (2026), CC BY 4.0 ; relief à la maille 1 m).",
               court='LGLN (DGM1, DOM1)', nom_photo='photo aérienne du LGLN'),
    'sn': dict(module='fetch_sn', photo='https://geodienste.sachsen.de/wms_geosn_dop-rgb/guest?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=sn_dop_020&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
               cr='© OpenStreetMap · GeoSN, dl-de/by-2-0', relief="Relief, courbes de niveau, arbres et talus des bunkers : relevés du Landesamt für Geobasisinformation Sachsen (GeoSN, dl-de/by-2-0 ; relief à la maille 1 m).",
               court='GeoSN (DGM1, DOM1)', nom_photo='photo aérienne du GeoSN'),
    'rp': dict(module='fetch_rp', photo='https://geo4.service24.rlp.de/wms/rp_dop20.fcgi?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=rp_dop20&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
               cr='© OpenStreetMap · GeoBasis-DE / LVermGeoRP 2026', relief="Relief, courbes de niveau, arbres et talus des bunkers : relevés du Landesamt für Vermessung und Geobasisinformation Rheinland-Pfalz (©GeoBasis-DE / LVermGeoRP 2026, dl-de/by-2-0, www.lvermgeo.rlp.de, données transformées ; relief à la maille 1 m).",
               court='LVermGeoRP (DGM1, DOM1)', nom_photo='photo aérienne du LVermGeoRP'),
    # Espagne : PNOA (Sistema Cartográfico Nacional, IGN / CNIG), CC BY 4.0 (crédit obligatoire : « PNOA CC-BY 4.0 scne.es »).
    # Les modèles fins (0,5 m, ou 2 m là où le 0,5 m n'existe pas encore) se téléchargent à la main sur le Centro de Descargas du CNIG
    # et se déposent dans l'atelier ($TEE_ATELIER/es/depot) ; sans eux, fetch_es retombe sur le service à 5 m. Pas de hauteur d'arbres.
    'es': dict(module='fetch_es', photo='https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
               cr='© OpenStreetMap · PNOA CC-BY 4.0 scne.es', relief="Relief, courbes de niveau et talus des bunkers : relevés laser du PNOA, le plan national espagnol d'observation du territoire (œuvre dérivée de PNOA-LiDAR CC-BY 4.0 scne.es ; relief à la maille 0,5 m).",
               court='PNOA-LiDAR (MDT 0,5 m)', nom_photo='photo aérienne du PNOA'),
    'es2': dict(module='fetch_es', photo='https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
                cr='© OpenStreetMap · PNOA CC-BY 4.0 scne.es', relief="Relief, courbes de niveau et talus des bunkers : relevés laser du PNOA, le plan national espagnol d'observation du territoire (œuvre dérivée de PNOA-LiDAR CC-BY 4.0 scne.es ; relief à la maille 2 m).",
                court='PNOA-LiDAR (MDT02)', nom_photo='photo aérienne du PNOA'),
    # Portugal : Direção-Geral do Território, CC BY 4.0 (crédit obligatoire : « Fonte: Direção-Geral do Território (DGT) », licence, modifications).
    # Le relief est lu chez Mapterhorn, qui redistribue ce modèle ; la photo de 2025 est ouverte. L'image OrtoSat 2023 du même service est interdite d'usage commercial.
    'pt': dict(module='fetch_mapterhorn', photo='https://cartografia.dgterritorio.gov.pt/wms/ortos2025?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=Ortos2025-RGB&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
               cr='© OpenStreetMap · Fonte: DGT, CC BY 4.0', relief="Relief, courbes de niveau et talus des bunkers : levé laser national du Portugal (Fonte: Direção-Geral do Território (DGT), CC BY 4.0, données transformées ; relief à la maille 0,5 m).",
               court='DGT (MDT 0,5 m)', nom_photo='photo aérienne de la DGT'),
    # Angleterre : Environment Agency, Open Government Licence v3.0 (crédit obligatoire : « © Environment Agency copyright and/or database right 2022 »).
    # Relief lu chez Mapterhorn, qui redistribue ce modèle. Pas de photo aérienne libre couvrant tout le pays : le contrôle se fait sur le relief ombré.
    'uk': dict(module='fetch_mapterhorn', photo='module',
               cr='© OpenStreetMap · Environment Agency, OGL v3.0', relief="Relief, courbes de niveau et talus des bunkers : relevés laser de l'Environment Agency (© Environment Agency copyright and/or database right 2022, Open Government Licence v3.0 ; relief à la maille 1 m).",
               court='Environment Agency (DTM 1 m)', nom_photo="relief laser de l'Environment Agency"),
    # Écosse : LiDAR for Scotland Phase 1 (2011-2012), Open Government Licence, mention imposée relue le 22/12/2026 sur spatialdata.gov.scot.
    'ec': dict(module='fetch_mapterhorn', photo='module',
               cr='© OpenStreetMap · Scottish Government, SEPA, Scottish Water, OGL v3.0', relief="Relief, courbes de niveau et talus des bunkers : relevés laser LiDAR for Scotland (Crown copyright Scottish Government, SEPA and Scottish Water (2012), Open Government Licence v3.0 ; relief à la maille 1 m).",
               court='LiDAR for Scotland (DTM 1 m)', nom_photo='relief laser LiDAR for Scotland'),
    # Écosse, levés récents du portail public : littoral 2025-2026 et programme national 2025 (OGL v3.0 : registry.opendata.aws/scottish-lidar, lu le 22/12/2026).
    'ecn': dict(module='fetch_srsp', photo='module',
                cr='© OpenStreetMap · Scottish Government, SEPA, Scottish Water, OGL v3.0', relief="Relief, courbes de niveau et talus des bunkers : relevés laser du gouvernement écossais, 2025-2026 (Crown copyright Scottish Government © Crown copyright and database right (2025), Open Government Licence v3.0 ; relief à la maille 0,5 m), complétés par LiDAR for Scotland (Crown copyright Scottish Government, SEPA and Scottish Water (2012)).",
                court='Scottish Government (DTM 0,5 m, 2025-2026)', nom_photo='relief laser du gouvernement écossais'),
    # Pays de Galles : Welsh Government et Natural Resources Wales, Open Government Licence, lue le 22/12/2026 sur datamap.gov.wales.
    'ga': dict(module='fetch_mapterhorn', photo='module',
               cr='© OpenStreetMap · Welsh Government, Natural Resources Wales, OGL v3.0', relief="Relief, courbes de niveau et talus des bunkers : relevés laser du gouvernement gallois et de Natural Resources Wales (Contains Natural Resources Wales information © Natural Resources Wales and Database Right, Open Government Licence v3.0 ; relief à la maille 1 m).",
               court='Pays de Galles (DTM 1 m)', nom_photo='relief laser du pays de Galles'),
    # Espagne sans fichier à la main : le modèle de terrain à 0,5 m du PNOA (3e couverture, 2022-2025, CC BY 4.0) est redistribué par Mapterhorn.
    'esm': dict(module='fetch_mapterhorn', photo='https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
                cr='© OpenStreetMap · PNOA CC-BY 4.0 scne.es', relief="Relief, courbes de niveau et talus des bunkers : relevés laser du PNOA, le plan national espagnol d'observation du territoire (œuvre dérivée de PNOA-LiDAR CC-BY 4.0 scne.es ; relief à la maille 0,5 m).",
                court='PNOA-LiDAR (MDT 0,5 m)', nom_photo='photo aérienne du PNOA'),
    # Hesse, Berlin et Hambourg : modèles à 1 m redistribués par Mapterhorn. Licences relues le 22/12/2026 : Hesse et Berlin dl-de/zero-2-0
    # (opendata.hessen.de, gdi.berlin.de), Hambourg dl-de/by-2-0 (gdk.gdi-de.org), mention imposée du LGV.
    'he': dict(module='fetch_mapterhorn', photo='module',
               cr='© OpenStreetMap · HVBG', relief="Relief, courbes de niveau et talus des bunkers : relevés laser de la Hessische Verwaltung für Bodenmanagement und Geoinformation (relief à la maille 1 m, données ouvertes dl-de/zero-2-0).",
               court='HVBG (DGM1)', nom_photo='relief laser de la Hesse'),
    'be': dict(module='fetch_mapterhorn', photo='https://isk.geobasis-bb.de/mapproxy/dop20c/service/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=bebb_dop20c&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
               cr='© OpenStreetMap · Berlin', relief="Relief, courbes de niveau et talus des bunkers : relevés laser de la Senatsverwaltung für Stadtentwicklung, Bauen und Wohnen Berlin (relief à la maille 1 m, données ouvertes dl-de/zero-2-0).",
               court='Berlin (ATKIS DGM1)', nom_photo='photo aérienne de GeoBasis-DE / LGB'),
    'hh': dict(module='fetch_mapterhorn', photo='module',
               cr='© OpenStreetMap · LGV Hamburg', relief="Relief, courbes de niveau et talus des bunkers : Freie und Hansestadt Hamburg, Landesbetrieb Geoinformation und Vermessung (LGV) (relief à la maille 1 m, licence dl-de/by-2-0).",
               court='LGV Hamburg (DGM1)', nom_photo='relief laser de Hambourg'),
    'se': dict(module='fetch_mapterhorn', photo='module',
               cr='© OpenStreetMap · ©Lantmäteriet, CC BY 4.0', relief="Relief, courbes de niveau et talus des bunkers : relevés laser de Lantmäteriet (©Lantmäteriet, CC BY 4.0, données modifiées ; relief à la maille 1 m).",
               court='Lantmäteriet (relief 1 m)', nom_photo='relief laser de Lantmäteriet'),
    # Danemark, Suisse et Autriche : modèles redistribués par Mapterhorn. Licences relues le 22/12/2026 : Danmarks Højdemodel, CC BY 4.0
    # (usage commercial permis) ; swissALTI3D, usage libre « for all purposes », source obligatoire (swisstopo.admin.ch) ; ALS-DGM du BEV et Land Salzburg, CC BY 4.0.
    'dk': dict(module='fetch_mapterhorn', photo='module',
               cr='© OpenStreetMap · Klimadatastyrelsen, CC BY 4.0', relief="Relief, courbes de niveau et talus des bunkers : Danmarks Højdemodel (Indeholder data fra Klimadatastyrelsen, Danmarks Højdemodel, 2025, CC BY 4.0, données modifiées ; relief à la maille 0,4 m).",
               court='Danmarks Højdemodel (0,4 m)', nom_photo='relief laser du Danemark'),
    # Photos (autorisées par francois le 27/12/2026) : SWISSIMAGE, usage libre, source obligatoire ; orthophoto de basemap.at, CC BY 4.0.
    'ch': dict(module='fetch_mapterhorn', photo='https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ch.swisstopo.swissimage&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
               cr='© OpenStreetMap · swisstopo', relief="Relief, courbes de niveau et talus des bunkers : swissALTI3D (source : Office fédéral de topographie swisstopo, données modifiées ; relief à la maille 0,5 m).",
               court='swisstopo (swissALTI3D 0,5 m)', nom_photo='photo aérienne de swisstopo (SWISSIMAGE)'),
    'at': dict(module='fetch_mapterhorn', photo='tuiles', tuiles='https://mapsneu.wien.gv.at/basemap/bmaporthofoto30cm/normal/google3857/{z}/{y}/{x}.jpeg', zoom=19,
               cr='© OpenStreetMap · BEV, Land Salzburg, CC BY 4.0', relief="Relief, courbes de niveau et talus des bunkers : relevés laser du Bundesamt für Eich- und Vermessungswesen (BEV) et du Land Salzburg (CC BY 4.0, données modifiées ; relief à la maille 1 m).",
               court='BEV (ALS-DGM 1 m)', nom_photo='photo aérienne de basemap.at'),
    # Norvège, Finlande, Tchéquie, Pologne, Slovaquie, Luxembourg, Estonie, Chypre : lus chez Mapterhorn (licences lues le 22/12/2026, commerce permis, source citée).
    'no': dict(module='fetch_mapterhorn', photo='module',
               cr='© OpenStreetMap · Kartverket, CC BY 4.0', relief="Relief, courbes de niveau et talus des bunkers : modèle de terrain de Kartverket (©Kartverket, CC BY 4.0, données modifiées ; relief à la maille 1 m).",
               court='Kartverket (DTM 1 m)', nom_photo='relief laser de Kartverket'),
    'fi': dict(module='fetch_mapterhorn', photo='module',
               cr='© OpenStreetMap · Maanmittauslaitos, CC BY 4.0', relief="Relief, courbes de niveau et talus des bunkers : modèle altimétrique à 2 m (contient des données du National Land Survey of Finland, Elevation model 2 m, 2025, CC BY 4.0, données modifiées ; relief à la maille 2 m).",
               court='National Land Survey of Finland (2 m)', nom_photo='relief laser de Finlande'),
    'cz': dict(module='fetch_mapterhorn', photo='module',
               cr='© OpenStreetMap · ČÚZK, CC BY 4.0', relief="Relief et courbes de niveau : modèle de terrain DMR 4G (ČÚZK, CC BY 4.0, données modifiées ; relief à la maille 5 m).",
               court='ČÚZK (DMR 4G 5 m)', nom_photo='relief laser du ČÚZK'),
    'pl': dict(module='fetch_mapterhorn', photo='module',
               cr='© OpenStreetMap · GUGiK', relief="Relief, courbes de niveau et talus des bunkers : modèle numérique de terrain de la Pologne (source : GUGiK, ressource nationale PZGiK, données publiques, données modifiées ; relief à la maille 1 m, ou 5 m là où le relevé fin manque).",
               court='GUGiK (NMT 1 m)', nom_photo='relief laser du GUGiK'),
    'sk': dict(module='fetch_mapterhorn', photo='module',
               cr='© OpenStreetMap · ÚGKK SR, CC BY 4.0', relief="Relief, courbes de niveau et talus des bunkers : modèle de terrain DMR 5.0 (ÚGKK SR, CC BY 4.0, données modifiées ; relief à la maille 1 m).",
               court='ÚGKK SR (DMR 5.0)', nom_photo='relief laser de Slovaquie'),
    'lu': dict(module='fetch_mapterhorn', photo='module',
               cr='© OpenStreetMap · ACT Luxembourg', relief="Relief, courbes de niveau et talus des bunkers : LiDAR 2019 du Luxembourg (Administration du cadastre et de la topographie, domaine public CC0 ; relief à la maille 0,5 m).",
               court='Administration du cadastre et de la topographie (LiDAR 2019)', nom_photo='relief laser du Luxembourg'),
    # Irlande du Nord, bord de mer : photo 2021 seule (NI 3D Coastal Survey, DAERA et Bluesky, Open Government Licence v3.0), terrain à plat.
    'nirl': dict(module='fetch_plat', photo='tuiles', tuiles='https://tiles-eu1.arcgis.com/kswen6BYexuc1SUk/arcgis/rest/services/Lot1_Ortho_NI/MapServer/tile/{z}/{y}/{x}', zoom=20,
               cr='© OpenStreetMap · DAERA, Bluesky (OGL v3.0)', relief="Pas de relief : aucun relevé laser public et à jour pour ce parcours.",
               court='photo aérienne DAERA / Bluesky 2021 (Open Government Licence v3.0)', nom_photo='photo aérienne du DAERA (NI 3D Coastal Survey 2021)'),
    # Luxembourg avec l'orthophoto officielle de mai 2025 (CC0), pour tracer ; relief comme « lu ».
    'lup': dict(module='fetch_mapterhorn', photo='tuiles', tuiles='https://wms.geoportail.lu/wmts-proxy/mapproxy_4_v3/wmts/ortho_2025/GLOBAL_WEBMERCATOR_4_V3/{z}/{x}/{y}.jpeg', zoom=20,
               cr='© OpenStreetMap · ACT Luxembourg', relief="Relief, courbes de niveau et talus des bunkers : LiDAR 2019 du Luxembourg (Administration du cadastre et de la topographie, domaine public CC0 ; relief à la maille 0,5 m).",
               court='Administration du cadastre et de la topographie (LiDAR 2019, orthophoto 2025, CC0)', nom_photo='photo aérienne 2025 du Luxembourg (ACT, CC0)'),
    'si': dict(module='fetch_mapterhorn', photo='module',
               cr='© OpenStreetMap · ARSO, CC BY 4.0', relief="Relief, courbes de niveau et talus des bunkers : relevé laser de la Slovénie (Agencija Republike Slovenije za okolje, modèle numérique du relief, relevé de 2011 à 2015, CC BY 4.0, données modifiées ; relief à la maille 1 m).",
               court='Agencija RS za okolje (DMR 1 m)', nom_photo='relief laser de Slovénie (ARSO)'),
    # Italie : photos de l'AGEA (20 cm, tuiles publiques au zoom 18), CC BY 4.0 lue sur https://geoportale.agea.gov.it/legal-notes. 2022 : Ligurie, Toscane, Marches, Abruzzes, Pouilles, Sicile, Sardaigne ; 2023 : Trentin, Haut-Adige, Frioul, Émilie-Romagne, Ombrie, Latium, Campanie, Basilicate ; 2024 : Aoste, Piémont, Lombardie, Vénétie, Molise, Calabre.
    'ita22': dict(module='fetch_plat', photo='tuiles', tuiles='https://geoportale.agea.gov.it/image/rest/services/AgEA/Ortofoto_AgEA_2022/ImageServer/tile/{z}/{y}/{x}', zoom=18,
               cr='© OpenStreetMap · AGEA, CC BY 4.0', relief="Pas de relief : aucun relevé laser public et à jour pour ce parcours.",
               court='photo aérienne AGEA 2022 (CC BY 4.0)', nom_photo="photo aérienne de l'AGEA (2022, CC BY 4.0)"),
    'ita23': dict(module='fetch_plat', photo='tuiles', tuiles='https://geoportale.agea.gov.it/image/rest/services/AgEA/Ortofoto_AgEA_2023/ImageServer/tile/{z}/{y}/{x}', zoom=18,
               cr='© OpenStreetMap · AGEA, CC BY 4.0', relief="Pas de relief : aucun relevé laser public et à jour pour ce parcours.",
               court='photo aérienne AGEA 2023 (CC BY 4.0)', nom_photo="photo aérienne de l'AGEA (2023, CC BY 4.0)"),
    'ita24': dict(module='fetch_plat', photo='tuiles', tuiles='https://geoportale.agea.gov.it/image/rest/services/AgEA/Ortofoto_AgEA_2024/ImageServer/tile/{z}/{y}/{x}', zoom=18,
               cr='© OpenStreetMap · AGEA, CC BY 4.0', relief="Pas de relief : aucun relevé laser public et à jour pour ce parcours.",
               court='photo aérienne AGEA 2024 (CC BY 4.0)', nom_photo="photo aérienne de l'AGEA (2024, CC BY 4.0)"),
    'itsar': dict(module='fetch_mapterhorn', photo='tuiles', tuiles='https://geoportale.agea.gov.it/image/rest/services/AgEA/Ortofoto_AgEA_2022/ImageServer/tile/{z}/{y}/{x}', zoom=18,
               cr='© OpenStreetMap · Regione Autonoma della Sardegna · AGEA, CC BY 4.0', relief="Relief et courbes de niveau : relevé laser côtier de 2008 (Regione Autonoma della Sardegna, CC BY 4.0, données modifiées ; relief à la maille 1 m).",
               court='Regione Autonoma della Sardegna (relevé laser côtier de 2008, maille 1 m) et photo aérienne AGEA 2022', nom_photo="photo aérienne de l'AGEA (2022, CC BY 4.0)"),
    'itsic': dict(module='fetch_mapterhorn', photo='tuiles', tuiles='https://geoportale.agea.gov.it/image/rest/services/AgEA/Ortofoto_AgEA_2022/ImageServer/tile/{z}/{y}/{x}', zoom=18,
               cr='© OpenStreetMap · Regione Siciliana · AGEA, CC BY 4.0', relief="Relief et courbes de niveau : modèle de terrain 2012-2013 (Regione Siciliana, CC BY 4.0, données modifiées ; relief à la maille 2 m).",
               court='Regione Siciliana (modèle de terrain 2012-2013, maille 2 m) et photo aérienne AGEA 2022', nom_photo="photo aérienne de l'AGEA (2022, CC BY 4.0)"),
    'itbz': dict(module='fetch_mapterhorn', photo='tuiles', tuiles='https://geoportale.agea.gov.it/image/rest/services/AgEA/Ortofoto_AgEA_2023/ImageServer/tile/{z}/{y}/{x}', zoom=18,
               cr='© OpenStreetMap · Autonome Provinz Bozen - Südtirol · AGEA, CC BY 4.0', relief="Relief et courbes de niveau : modèle de terrain (Autonome Provinz Bozen - Südtirol, domaine public CC0, données modifiées ; relief à la maille 2,5 m).",
               court='Autonome Provinz Bozen - Südtirol (modèle de terrain, maille 2,5 m) et photo aérienne AGEA 2023', nom_photo="photo aérienne de l'AGEA (2023, CC BY 4.0)"),
    'ee': dict(module='fetch_mapterhorn', photo='module',
               cr='© OpenStreetMap · Maa- ja Ruumiamet', relief="Relief, courbes de niveau et talus des bunkers : données altimétriques d'Estonie (Republic of Estonia Land and Spatial Development Board, Elevation data 2021-2024, licence de données ouvertes 2025, données modifiées ; relief à la maille 1 m).",
               court='Land and Spatial Development Board (1 m)', nom_photo="relief laser d'Estonie"),
    'cy': dict(module='fetch_mapterhorn', photo='module',
               cr='© OpenStreetMap · Department of Lands and Surveys, CC BY 4.0', relief="Relief, courbes de niveau et talus des bunkers : modèle de terrain 2019 (Department of Lands and Surveys, Chypre, CC BY 4.0, données modifiées ; relief à la maille 1 m).",
               court='Department of Lands and Surveys (DTM 2019)', nom_photo='relief laser de Chypre'),
    # Pays-Bas : AHN (Actueel Hoogtebestand Nederland), domaine public CC0 1.0 ; photo Beeldmateriaal Nederland, CC BY 4.0, servies par PDOK.
    'nl': dict(module='fetch_nl', photo='https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=Actueel_orthoHR&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
               cr='© OpenStreetMap · AHN', relief="Relief, courbes de niveau, arbres et talus des bunkers : relevés laser de l'AHN, le modèle altimétrique national des Pays-Bas (Actueel Hoogtebestand Nederland, domaine public CC0 ; relief à la maille 0,5 m).",
               court='AHN (DTM et DSM 0,5 m)', nom_photo='photo aérienne de Beeldmateriaal Nederland'),
    # Belgique : relief lu chez Mapterhorn. Flandre : agentschap Digitaal Vlaanderen, licence modèle de réutilisation gratuite ; Wallonie : SPW, CC BY 4.0.
    # Photos : Flandre, licence ouverte flamande (réutilisation gratuite, aussi commerciale, source à citer) ; Wallonie, CC BY 4.0 (lues le 22/12/2026).
    'vl': dict(module='fetch_mapterhorn', photo='https://geo.api.vlaanderen.be/OMWRGBMRVL/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=Ortho&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
               cr='© OpenStreetMap · Digitaal Vlaanderen', relief="Relief, courbes de niveau et talus des bunkers : relevés laser de la Flandre (Digitaal Hoogtemodel Vlaanderen II, agentschap Digitaal Vlaanderen, licence de réutilisation gratuite ; relief à la maille 1 m).",
               court='Digitaal Vlaanderen (DHMV II)', nom_photo='photo aérienne de Digitaal Vlaanderen'),
    'wa': dict(module='fetch_mapterhorn', photo='https://geoservices.wallonie.be/arcgis/services/IMAGERIE/ORTHO_LAST/MapServer/WMSServer?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=0&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
               cr='© OpenStreetMap · Service public de Wallonie, CC BY 4.0', relief="Relief, courbes de niveau et talus des bunkers : relevés laser du Service public de Wallonie (CC BY 4.0, données modifiées ; relief à la maille 0,5 m).",
               court='Service public de Wallonie (MNT 0,5 m)', nom_photo='photo aérienne du Service public de Wallonie'),
    # Parcours ouvert après le relevé de la Wallonie (Bois d'Arlon) : pentes adoucies, ni courbes de green ni talus.
    'wal': dict(module='fetch_mapterhorn', large=True, lisse=10, photo='https://geoservices.wallonie.be/arcgis/services/IMAGERIE/ORTHO_LAST/MapServer/WMSServer?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=0&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
               cr='© OpenStreetMap · Service public de Wallonie, CC BY 4.0', relief="Relief et courbes de niveau : pentes générales seulement, car le relevé laser date d'avant la construction du parcours (Service public de Wallonie, CC BY 4.0, données modifiées).",
               court='Service public de Wallonie (MNT 0,5 m, avant la construction du parcours)', nom_photo='photo aérienne du Service public de Wallonie'),
    # Golfs wallons dont la photo d'été de la Flandre (OMZ 2024, qui déborde sur le Brabant wallon) a servi au tracé.
    'wav': dict(module='fetch_mapterhorn', photo='https://geo.api.vlaanderen.be/omz/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OMZRGB24VL&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
               cr='© OpenStreetMap · Service public de Wallonie, CC BY 4.0 · Digitaal Vlaanderen', relief="Relief, courbes de niveau et talus des bunkers : relevés laser du Service public de Wallonie (CC BY 4.0, données modifiées ; relief à la maille 0,5 m).",
               court='Service public de Wallonie (MNT 0,5 m)', nom_photo='photo aérienne de Digitaal Vlaanderen'),
    # Sarre, golf refait après le relevé laser de 2016 : photo seule. Licence dl-de/by-2-0.
    'slp': dict(module='fetch_plat', photo='https://geoportal.saarland.de/freewms/truedop?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=sl_dop20_rgb&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
               cr='© OpenStreetMap · GeoBasis DE/LVGL-SL (2026)', relief="Pas de relief : le relevé laser public lisible date d'avant la construction du parcours.",
               court='photo aérienne du LVGL Saarland (GeoBasis DE/LVGL-SL (2026), dl-de/by-2-0)', nom_photo='photo aérienne du LVGL Saarland'),
    # Le même, avec les pentes générales du relevé de 2016 (modèle à 1 m du LVGL, lu chez Mapterhorn, dl-de/by-2-0) : les collines n'ont pas bougé.
    'sll': dict(module='fetch_mapterhorn', large=True, lisse=10, photo='https://geoportal.saarland.de/freewms/truedop?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=sl_dop20_rgb&STYLES=&CRS=EPSG:4326&BBOX={s},{w},{n},{e}&WIDTH={W}&HEIGHT={H}&FORMAT=image/jpeg',
               cr='© OpenStreetMap · GeoBasis DE/LVGL-SL (2026)', relief="Relief et courbes de niveau : pentes générales seulement, car le relevé laser de 2016 date d'avant la construction du parcours (© GeoBasis DE/LVGL-SL (2026), dl-de/by-2-0, données modifiées).",
               court='relief (relevé de 2016, avant la construction du parcours) et photo aérienne du LVGL Saarland (GeoBasis DE/LVGL-SL (2026), dl-de/by-2-0)', nom_photo='photo aérienne du LVGL Saarland'),
    # Canada : modèle numérique d'élévation à haute résolution (MNEHR), Licence du gouvernement ouvert - Canada.
    'ca': dict(module='fetch_ca', photo='module',
               cr='© OpenStreetMap · Gouvernement du Canada', relief="Relief, courbes de niveau, arbres et talus des bunkers : modèle numérique d'élévation à haute résolution du Canada (Ressources naturelles Canada, Licence du gouvernement ouvert – Canada ; relief à la maille 1 m).",
               court='Ressources naturelles Canada (MNEHR 1 m)', nom_photo='relief laser de Ressources naturelles Canada'),
    # Irlande : relevés laser GSI et OPW, CC BY 4.0 (crédit obligatoire, repris mot pour mot sur la page Crédits).
    'ie': dict(module='fetch_ie', photo='module',
               cr='© OpenStreetMap · Geological Survey Ireland / OPW, CC BY 4.0', relief="Relief, courbes de niveau, arbres et talus des bunkers : relevés laser du Geological Survey Ireland et de l'Office of Public Works (CC BY 4.0, données modifiées ; relief à la maille 1 m).",
               court='Geological Survey Ireland (LiDAR 1 m)', nom_photo='relief laser du Geological Survey Ireland'),
    # Polynésie française : modèles de terrain de la Direction des affaires foncières (data.gouv.fr, CC BY) ; photo de 2020 de la Direction de l'équipement,
    # 7 cm, Licence Ouverte Etalab 2.0 (fiche e7871ea0dbba4545b799c85a15517b82 sur arcgis.com, lue le 1/1/2027).
    'moo': dict(module='fetch_pf', photo='module',
                cr='© OpenStreetMap · DAF Polynésie française, CC BY', relief="Relief, courbes de niveau et talus des bunkers : relevé laser de Moorea de 2015 (Direction des affaires foncières de la Polynésie française, CC BY, données modifiées ; relief à la maille 1 m).",
                court='DAF Polynésie française (MNT 1 m, 2015)', nom_photo='relief laser de Moorea'),
    'tah': dict(module='fetch_pf', photo='tuiles', tuiles='https://tiles.arcgis.com/tiles/L4H4rU26VyhEF588/arcgis/rest/services/Route_du_sud_7cm/MapServer/tile/{z}/{y}/{x}', zoom=20,
                cr="© OpenStreetMap · DAF, CC BY · Direction de l'équipement, Polynésie française", relief="Relief et courbes de niveau : modèle de terrain de Tahiti de 2013, pentes générales seulement (Direction des affaires foncières de la Polynésie française, CC BY, données modifiées ; relief à la maille 5 m).",
                court="DAF Polynésie française (MNT 5 m, 2013) et photo aérienne de la Direction de l'équipement (2020)", nom_photo="photo aérienne de la Direction de l'équipement (2020)"),
    # Maroc : photos du satellite Satellogic, jeu EarthView, CC BY 4.0 (registry.opendata.aws/satellogic-earthview, lu le 1/1/2027).
    'satel': dict(module='fetch_satellogic', photo='module',
                  cr='© OpenStreetMap · Satellogic EarthView, CC BY 4.0', relief="Pas de relief : aucun relevé laser public pour ce parcours.",
                  court='photo satellite Satellogic EarthView (2022, 1 m, CC BY 4.0)', nom_photo='photo satellite Satellogic (2022)'),
    # Danemark avec photo : GeoDanmark, orthophoto de printemps 2026, CC BY 4.0 (fiche d391c4b396d14df1891c61143257aaae sur arcgis.com, lue le 2/1/2027).
    'dko': dict(module='fetch_danemark', photo='module',
                cr='© OpenStreetMap · Klimadatastyrelsen · GeoDanmark, CC BY 4.0', relief="Relief, courbes de niveau et talus des bunkers : Danmarks Højdemodel (Indeholder data fra Klimadatastyrelsen, Danmarks Højdemodel, 2025, CC BY 4.0, données modifiées ; relief à la maille 0,4 m).",
                court='Danmarks Højdemodel (0,4 m)', nom_photo='photo aérienne de GeoDanmark (2026)'),
    # Islande : ÍslandsDEM de Náttúrufræðistofnun, maille 10 m, lu chez Mapterhorn. CC BY 4.0. Pas de photo libre sur ces golfs (la mosaïque de 2025 ne couvre que l'est,
    # vérifié le 2/1/2027) : tracé d'OpenStreetMap seul, contrôlé par les longueurs de la carte de score.
    'isl': dict(module='fetch_mapterhorn', photo='module', large=True,
                cr='© OpenStreetMap · Náttúrufræðistofnun, CC BY 4.0', relief="Relief et courbes de niveau : ÍslandsDEM, pentes générales seulement (Náttúrufræðistofnun, CC BY 4.0, données modifiées ; relief à la maille 10 m).",
                court='ÍslandsDEM (Náttúrufræðistofnun, maille 10 m)', nom_photo='relief ÍslandsDEM (pas de photo libre)'),
    # Hong Kong : photo du Lands Department et relevé laser 2020 du CEDD, portail CSDI (usage commercial permis si le Gouvernement et le portail sont cités ; conditions lues le 2/1/2027).
    'hk': dict(module='fetch_hk', photo='tuiles', tuiles='https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/{z}/{x}/{y}.png', zoom=19,
               cr='© OpenStreetMap · HKSAR Government, CSDI Portal', relief="Relief, courbes de niveau et talus des bunkers : relevé laser de 2020 du Civil Engineering and Development Department (Government of the Hong Kong SAR, CSDI Portal, data.gov.hk ; données modifiées, maille 0,5 m).",
               court='CEDD, Government of the Hong Kong SAR, CSDI Portal (LiDAR 2020, 0,5 m)', nom_photo='photo aérienne du Lands Department (Hong Kong)'),
    # Maroc, Samanah : tracé d'après le carnet de parcours de Patrick F. Lacroix (Odobook), accord donné par téléphone à francois le 2/1/2027 ; terrain à plat.
    'odo': dict(module='fetch_plat', photo='module',
                cr='© OpenStreetMap · Patrick F. Lacroix (Odobook)', relief="Pas de relief : aucun relevé laser public et à jour pour ce parcours.",
                court='aucun relevé laser public à jour', nom_photo='fond uni, pas de photo libre'),
    # Littoral d'Irlande du Nord : nuage de points du même levé de 2021 que la photo (NI 3D Coastal Survey). Licence lue sur la fiche du service, arcgis.com : Open Government Licence v3.0.
    'nic': dict(module='fetch_nicote', photo='tuiles', tuiles='https://tiles-eu1.arcgis.com/kswen6BYexuc1SUk/arcgis/rest/services/Lot1_Ortho_NI/MapServer/tile/{z}/{y}/{x}', zoom=20,
               cr='© OpenStreetMap · DAERA, Bluesky (OGL v3.0)', relief="Relief, courbes de niveau, arbres et talus des bunkers : relevé laser du littoral de 2021 (NI 3D Coastal Survey, DAERA et Bluesky, Open Government Licence v3.0, données modifiées ; relief à la maille 0,5 m).",
               court='relevé laser du littoral 2021, DAERA / Bluesky (Open Government Licence v3.0)', nom_photo='photo aérienne du DAERA (NI 3D Coastal Survey 2021)'),
    # Slovénie, parcours refait après le relevé laser (Royal Bled, 2016-2017) : pentes adoucies, ni courbes de green ni talus.
    'siv': dict(module='fetch_mapterhorn', photo='module', large=True, lisse=10,
               cr='© OpenStreetMap · ARSO, CC BY 4.0', relief="Relief et courbes de niveau : pentes générales seulement, car le relevé laser de la Slovénie date d'avant la rénovation du parcours (Agencija Republike Slovenije za okolje, modèle numérique du relief, relevé de 2011 à 2015, CC BY 4.0, données modifiées).",
               court='Agencija RS za okolje (DMR 1 m, avant la rénovation du parcours)', nom_photo='relief laser de Slovénie (ARSO)'),
    # Italie, modèles régionaux à 5 m (Lombardie, Piémont) et modèle national TINITALY à 10 m, lus chez Mapterhorn. CC BY 4.0 (attribution.json de Mapterhorn et tinitaly.pi.ingv.it, lus le 2/1/2027) : pentes générales seulement.
    'itlo': dict(module='fetch_mapterhorn', large=True, lisse=3, photo='tuiles', tuiles='https://geoportale.agea.gov.it/image/rest/services/AgEA/Ortofoto_AgEA_2024/ImageServer/tile/{z}/{y}/{x}', zoom=18,
               cr='© OpenStreetMap · Reg. Lombardia · AGEA, CC BY 4.0', relief="Relief et courbes de niveau : modèle de terrain de la Lombardie, pentes générales seulement (Regione Lombardia, DTM 5X5 2015, CC BY 4.0, données modifiées ; relief à la maille 5 m).",
               court='Regione Lombardia (DTM 5X5 2015, maille 5 m) et photo aérienne AGEA 2024', nom_photo="photo aérienne de l'AGEA (2024, CC BY 4.0)"),
    'itpi': dict(module='fetch_mapterhorn', large=True, lisse=3, photo='tuiles', tuiles='https://geoportale.agea.gov.it/image/rest/services/AgEA/Ortofoto_AgEA_2024/ImageServer/tile/{z}/{y}/{x}', zoom=18,
               cr='© OpenStreetMap · Regione Piemonte · AGEA, CC BY 4.0', relief="Relief et courbes de niveau : modèle de terrain du Piémont, pentes générales seulement (Regione Piemonte, DTM 5 ICE 2009-2011, CC BY 4.0, données modifiées ; relief à la maille 5 m).",
               court='Regione Piemonte (DTM 5 ICE 2009-2011, maille 5 m) et photo aérienne AGEA 2024', nom_photo="photo aérienne de l'AGEA (2024, CC BY 4.0)"),
    'itt22': dict(module='fetch_mapterhorn', large=True, lisse=8, photo='tuiles', tuiles='https://geoportale.agea.gov.it/image/rest/services/AgEA/Ortofoto_AgEA_2022/ImageServer/tile/{z}/{y}/{x}', zoom=18,
               cr='© OpenStreetMap · INGV (TINITALY) · AGEA, CC BY 4.0', relief="Relief et courbes de niveau : TINITALY, pentes générales seulement (Istituto Nazionale di Geofisica e Vulcanologia, CC BY 4.0, données modifiées ; relief à la maille 10 m).",
               court='TINITALY (INGV, maille 10 m) et photo aérienne AGEA 2022', nom_photo="photo aérienne de l'AGEA (2022, CC BY 4.0)"),
    'itt23': dict(module='fetch_mapterhorn', large=True, lisse=8, photo='tuiles', tuiles='https://geoportale.agea.gov.it/image/rest/services/AgEA/Ortofoto_AgEA_2023/ImageServer/tile/{z}/{y}/{x}', zoom=18,
               cr='© OpenStreetMap · INGV (TINITALY) · AGEA, CC BY 4.0', relief="Relief et courbes de niveau : TINITALY, pentes générales seulement (Istituto Nazionale di Geofisica e Vulcanologia, CC BY 4.0, données modifiées ; relief à la maille 10 m).",
               court='TINITALY (INGV, maille 10 m) et photo aérienne AGEA 2023', nom_photo="photo aérienne de l'AGEA (2023, CC BY 4.0)"),
    'itlop': dict(module='fetch_mapterhorn', large=True, lisse=3, photo='module',
               cr='© OpenStreetMap · Regione Lombardia, CC BY 4.0', relief="Relief et courbes de niveau : modèle de terrain de la Lombardie, pentes générales seulement (Regione Lombardia, DTM 5X5 2015, CC BY 4.0, données modifiées ; relief à la maille 5 m).",
               court='Regione Lombardia (DTM 5X5 2015, maille 5 m)', nom_photo='relief ombré, pas de photo libre'),
    'itpip': dict(module='fetch_mapterhorn', large=True, lisse=3, photo='module',
               cr='© OpenStreetMap · Regione Piemonte, CC BY 4.0', relief="Relief et courbes de niveau : modèle de terrain du Piémont, pentes générales seulement (Regione Piemonte, DTM 5 ICE 2009-2011, CC BY 4.0, données modifiées ; relief à la maille 5 m).",
               court='Regione Piemonte (DTM 5 ICE 2009-2011, maille 5 m)', nom_photo='relief ombré, pas de photo libre'),
    'ittp': dict(module='fetch_mapterhorn', large=True, lisse=8, photo='module',
               cr='© OpenStreetMap · INGV (TINITALY), CC BY 4.0', relief="Relief et courbes de niveau : TINITALY, pentes générales seulement (Istituto Nazionale di Geofisica e Vulcanologia, CC BY 4.0, données modifiées ; relief à la maille 10 m).",
               court='TINITALY (INGV, maille 10 m)', nom_photo='relief ombré, pas de photo libre'),
    # Aucun relevé laser public, ou relevé plus ancien que le parcours : terrain laissé à plat.
    'plat': dict(module='fetch_plat', photo='module',
                 cr='© OpenStreetMap', relief="Pas de relief : aucun relevé laser public et à jour pour ce parcours.",
                 court='aucun relevé laser public à jour', nom_photo='fond uni, pas de photo libre'),
}
_RAC = os.path.normpath(os.path.dirname(os.path.abspath(__file__)) + '/../..')


def de_la_fiche(cid):
    """La source d'un parcours d'après sa fiche ; IGN si la fiche n'existe pas ou ne dit rien."""
    f = f'{_RAC}/outils/parcours/fiches/{cid}.json'
    r = json.load(open(f, encoding='utf-8')).get('relief') if os.path.exists(f) else None
    return SOURCES.get(r, IGN)


def photo(S, s, w, n, e, W, H):
    """Pour une source sans WMS : la photo (BGR) lue par son module, ou recousue depuis des tuiles Web Mercator (`tuiles`)."""
    if S.get('tuiles'): return photo_tuiles(S, s, w, n, e, W, H)
    import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    return __import__(S['module']).photo(s, w, n, e, W, H)


def photo_tuiles(S, s, w, n, e, W, H):
    """Photo (BGR) sur la grille lon/lat demandée, depuis des tuiles de 256 px en Web Mercator, gardées dans l'atelier."""
    import math, subprocess, hashlib, numpy as np, cv2
    from concurrent.futures import ThreadPoolExecutor
    z = S['zoom']
    while z > 12 and math.cos(math.radians(s)) * 156543.034 / 2 ** z < .8 * (n - s) * 111320 / H / 1.25: z -= 1
    N = 256 * 2 ** z; px = lambda lon: (lon + 180) / 360 * N; py = lambda lat: (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * N
    X = px(w + (np.arange(W) + .5) / W * (e - w)); Y = py(n - (np.arange(H) + .5) / H * (n - s))
    x0, x1, y0, y1 = int(X[0] // 256), int(X[-1] // 256) + 1, int(Y[0] // 256), int(Y[-1] // 256) + 1
    C = os.environ.get('TEE_ATELIER', '/home/user/w') + '/tuiles/' + hashlib.md5(S['tuiles'].encode()).hexdigest()[:8]; os.makedirs(C, exist_ok=True)
    def une(t):
        x, y = t; f = f'{C}/{z}_{x}_{y}.jpg'
        for _ in range(3):
            if os.path.exists(f) and (a := cv2.imread(f)) is not None: return t, a
            p = f'{f}.{os.getpid()}'; subprocess.run(['curl', '-s', '-m', '40', '-o', p, S['tuiles'].format(z=z, x=x, y=y)]); os.path.exists(p) and os.replace(p, f)
        return t, None
    im = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256, 3), np.uint8)
    with ThreadPoolExecutor(6) as ex:
        for (x, y), a in ex.map(une, [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]):
            if a is not None and a.shape[:2] == (256, 256): im[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = a
    mx, my = np.meshgrid((X - x0 * 256 - .5).astype(np.float32), (Y - y0 * 256 - .5).astype(np.float32))
    return cv2.remap(im, mx, my, cv2.INTER_LINEAR)
