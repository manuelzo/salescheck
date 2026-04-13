/**
 * Modulo di validazione per input — type-aware, basato su registry.
 * Ogni validatore riceve il valore e le regole, ritorna risultato strutturato.
 */

/**
 * Valida un campo textarea.
 * @param {string} value - Valore inserito
 * @param {Object} rules - Regole di validazione { required, minLength, maxLength }
 * @returns {{ valid: boolean, errorKey: string|null, params: Object }}
 */
function validateTextarea(value, rules) {
  if (rules.required && (!value || value.trim().length === 0)) {
    return { valid: false, errorKey: 'assessment.validation.required', params: {} };
  }
  if (rules.minLength && value.length < rules.minLength) {
    return { valid: false, errorKey: 'assessment.validation.too_short', params: { min: rules.minLength } };
  }
  if (rules.maxLength && value.length > rules.maxLength) {
    return { valid: false, errorKey: 'assessment.validation.too_long', params: { max: rules.maxLength } };
  }
  return { valid: true, errorKey: null, params: {} };
}

/**
 * Registry dei validatori per tipo di input.
 * Estendibile con nuovi tipi (radio, slider, select, etc.).
 */
const VALIDATORS = {
  textarea: validateTextarea
};

/**
 * Dispatcher: valida un elemento in base al suo tipo.
 * @param {string} type - Tipo di input (es. "textarea")
 * @param {*} value - Valore inserito
 * @param {Object} rules - Regole di validazione
 * @returns {{ valid: boolean, errorKey: string|null, params: Object }}
 */
export function validateElement(type, value, rules) {
  const validator = VALIDATORS[type];
  if (!validator) {
    return { valid: true, errorKey: null, params: {} };
  }
  return validator(value, rules || {});
}
