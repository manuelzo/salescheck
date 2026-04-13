/**
 * Modulo utility condiviso per SalesCheckPMI.
 * Centralizza funzioni comuni usate da assessment, dashboard e componenti.
 */

/**
 * Escape HTML per prevenire XSS da dati esterni.
 * @param {string} str
 * @returns {string}
 */
export function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Risolve un campo testo che puo' essere un oggetto i18n { it, en } o una stringa semplice.
 * @param {string|Object} field - Stringa o oggetto { it: "...", en: "..." }
 * @param {string} [locale='it'] - Codice lingua attivo
 * @returns {string}
 */
export function resolveText(field, locale = 'it') {
  if (!field) return '';
  if (typeof field === 'string') return field;
  if (typeof field === 'object') return field[locale] || field['it'] || '';
  return String(field);
}

/**
 * Risolve un percorso dot-notation su un oggetto dati.
 * Es: resolvePath(data, "scores.strategia.score") => 3.25
 * @param {Object} data - Oggetto sorgente
 * @param {string} path - Percorso dot-notation (es. "overall_score", "scores.strategia")
 * @returns {*} Valore trovato o undefined
 */
export function resolvePath(data, path) {
  if (!data || !path) return undefined;
  return path.split('.').reduce((obj, key) => obj?.[key], data);
}
