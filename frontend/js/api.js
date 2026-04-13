import { CONFIG } from './config.js';
import { t } from './i18n.js';

/**
 * Modulo per le chiamate API verso il backend (n8n).
 */

/**
 * Invia le risposte dell'assessment al webhook n8n.
 * @param {Object} data - Payload con schema_version, language e answers
 * @param {string} token - JWT di Supabase per l'autenticazione
 * @returns {Promise<Object>} Risposta dal backend (acknowledgment con status e assessment_id)
 */
export async function submitAssessment(data, token) {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 secondi

    const response = await fetch(CONFIG.N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(data),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      let errorMessage = t('api.error.server').replace('{status}', response.status);
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
      } catch (e) {
        // La risposta non è JSON, usiamo il messaggio di default col codice stato
      }
      throw new Error(errorMessage);
    }

    const contentType = response.headers.get("content-type");
    if (contentType && contentType.indexOf("application/json") !== -1) {
      return await response.json();
    } else {
      throw new Error(t('api.error.invalid_json'));
    }
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}

/**
 * Recupera i risultati di un assessment salvato.
 * TODO: endpoint non ancora implementato nel workflow n8n.
 * Quando sarà disponibile, configurare l'URL base in config.json
 * separatamente dal webhook_url di submit.
 * @param {string} id - UUID dell'assessment
 * @param {string} token - JWT di Supabase
 * @returns {Promise<Object>}
 */
export async function getAssessmentResults(id, token) {
  throw new Error(t('api.error.results_unavailable'));
}
