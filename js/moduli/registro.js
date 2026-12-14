// Registro dei moduli: l'architettura modulare del Manager.
// T7: diviso per area (registro-admin.js, registro-gestionale.js) perché ognuna si carichi solo quando serve; questo file li riunisce.
export { MODULI_ADMIN } from './registro-admin.js';
export { MODULI_GESTIONALE } from './registro-gestionale.js';
