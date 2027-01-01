#!/usr/bin/env python3
"""Écrit la liste des parcours pour la table du vent (public.vent, voir supabase/migrations/20261220130000_vent.sql).

    python3 outils/parcours/vent_sql.py                (depuis la racine du dépôt)

Le vent de chaque parcours est relevé par la base, pour le centre du parcours (ll dans catalogue.json).
Un parcours absent de la table n'a pas de vent : la tuile affiche « — ».
Pour un nouveau parcours : lancer ce script, coller ce qu'il affiche dans une nouvelle migration
(supabase/migrations/AAAAMMJJHHMMSS_vent_<parcours>.sql). Elle s'applique à la fusion sur main.
Les positions sont arrondies à 4 décimales (environ 10 m) : MET Norway refuse davantage.
"""
import json, os
from decimal import Decimal, ROUND_HALF_UP

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')


def arrondi(x):
    return Decimal(x).quantize(Decimal('0.0001'), rounding=ROUND_HALF_UP)


def parcours():
    C = json.load(open(os.path.join(RACINE, 'catalogue.json'), encoding='utf-8'))
    return [(i, arrondi(str(c['ll'][0])), arrondi(str(c['ll'][1]))) for i, c in C['parcours'].items()]


def main():
    lignes = [f"  ('{i}', {lat}, {lon})" for i, lat, lon in parcours()]
    print('insert into public.vent (parcours, lat, lon) values')
    print(',\n'.join(lignes))
    print('on conflict (parcours) do update set lat = excluded.lat, lon = excluded.lon;')


if __name__ == '__main__':
    main()
