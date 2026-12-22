// Reglas compartidas por el navegador y el servidor.

/** Motivos de salida que son ventas: reciben referencia BTUA. (0 = B2C, 1 = B2B, 2 = consignación) */
export const SALE = [0, 1, 2];

/** Número de motivos de cada tipo (ver los textos en app.js). */
export const N_MOTIVOS = { in: 4, out: 7 };

/** Id de un producto a partir de su SKU: mayúsculas, sin espacios, solo caracteres seguros. */
export const pid = (s) =>
  String(s).trim().toUpperCase().replace(/\s+/g, '').replace(/[^A-Z0-9_.~:@+-]/g, '-');
