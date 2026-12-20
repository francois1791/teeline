// Tee Line : ce que « Mes parties » doit savoir de chaque parcours sans charger sa carte 3D.
// Par de chaque trou, dans l'ordre (trou 1 en premier). Source : fichiers data*.json.
export const PARCOURS={
  phare:{nom:'Le Phare',par:[5,3,5,4,3,4,4,3,4,4,4,3,4,3,4,5,3,4]},
  ilbarritz:{nom:'Ilbarritz',par:[4,4,3,3,3,3,4,5,3]},
  chiberta:{nom:'Chiberta',par:[5,4,4,3,5,3,4,3,4,3,4,5,4,3,4,4,4,4]},
  imperatrice:{nom:"L'Impératrice",par:[4,3,3,3,3,3,4,3,3]},
  arcangues:{nom:'Arcangues',par:[4,5,4,3,4,3,5,4,4,4,3,5,4,3,4,4,4,5]},
  hossegor:{nom:'Hossegor',par:[5,3,4,5,3,4,4,3,4,4,4,5,4,3,5,4,3,4]},
  seignosse:{nom:'Seignosse',par:[4,4,4,5,3,4,5,3,4,4,5,3,4,4,4,3,4,5]},
  moliets:{nom:'Moliets',par:[4,4,5,4,5,3,4,3,4,4,4,3,4,4,5,3,5,4]},
  airial:{nom:'Airial',par:[3,3,3,4,3,5,3,3,4]},
  chantaco:{nom:'Chantaco',par:[4,4,3,4,4,5,3,4,4,3,4,3,5,3,4,5,4,4]},
  makila:{nom:'Makila',par:[4,5,4,3,5,4,4,4,3,5,4,4,4,4,3,5,3,4]},
  souraide:{nom:'Souraïde',par:[4,5,4,3,4,4,3,4,3,3,4,3,5,3,4,3,5,3]},
  pinsolle:{nom:'Pinsolle',par:[3,5,4,5,4,4,3,4,4]},
  ileauxcerfs:{nom:'Île aux Cerfs',par:[4,4,3,5,4,5,4,3,5,4,5,4,3,4,3,4,4,4]},
  heritage:{nom:'Heritage',par:[4,5,3,4,4,4,5,3,4,4,4,4,3,5,3,4,4,5]},
  montchoisy:{nom:'Mont Choisy',par:[4,4,4,3,5,4,5,3,4,4,3,5,4,5,3,4,3,5]},
  anahita:{nom:'Anahita',par:[4,5,4,5,3,4,4,3,4,4,4,3,5,4,4,4,3,5]},
  vieilletoulouse:{nom:'Vieille-Toulouse',par:[5,3,5,4,4,4,4,3,4,4,5,3,4,4,3,4,3,4]},
};
export const nomParcours=id=>PARCOURS[id]?.nom||id;
