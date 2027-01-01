// Tee Line : ce que « Mes parties » doit savoir de chaque parcours sans charger sa carte : son nom et le par de chaque trou,
// dans l'ordre (trou 1 en premier). Tout vient de la liste des golfs (catalogue.js).
import {COURSES} from './catalogue.js';
export const parDe=id=>COURSES[id]?.pars||[];
export const nomParcours=id=>TeeL.apos(COURSES[id]?.short||id);
