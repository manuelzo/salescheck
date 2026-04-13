/**
 * CONFIG_BASE_URL: percorso base per config.json e config_credentials.json.
 * Calcolato dinamicamente dal pathname della pagina corrente, così lo stesso
 * codice funziona sia alla root ("/") sia sotto sub-path ("/aida/", "/salescheck/").
 */
function computeBaseUrl() {
  const p = window.location.pathname;
  // Siamo in /xxx/pages/foo.html → base è /xxx/
  const pagesIdx = p.indexOf('/pages/');
  if (pagesIdx !== -1) return p.substring(0, pagesIdx + 1);
  // Siamo in /xxx/index.html o /xxx/ → base è /xxx/
  return p.substring(0, p.lastIndexOf('/') + 1) || '/';
}
const CONFIG_BASE_URL = computeBaseUrl();

export const CONFIG = {
  SUPABASE_URL: "https://YOUR_PROJECT.supabase.co",
  SUPABASE_ANON_KEY: "YOUR_SUPABASE_ANON_KEY",
  N8N_WEBHOOK_URL: "",     // Valorizzato da config.json tramite initWorkflowConfig()
  ASSESSMENT_SCHEMA: null, // Valorizzato da config.json (campo input_data)
  OUTPUT_LAYOUT: null,     // Valorizzato da config.json (campo output_data.sections/widgets)
  DEV_MODE: true,            // Abilita bottone test sulla pagina assessment
  LOCALIZATION_MODE: false   // Abilita cambio lingua nell'interfaccia (false = solo italiano)
};

/**
 * Carica config.json e popola CONFIG con webhook_url e lo schema dell'assessment.
 * Va chiamata all'avvio di ogni pagina che usa il webhook n8n o il form assessment.
 * @returns {Promise<void>}
 */
export async function initWorkflowConfig() {
  try {
    const response = await fetch(`${CONFIG_BASE_URL}config.json?v=${Date.now()}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const config = await response.json();
    if (config.webhook_url)        CONFIG.N8N_WEBHOOK_URL    = config.webhook_url;
    if (config.input_data)         CONFIG.ASSESSMENT_SCHEMA  = config.input_data;
    if (config.output_data?.sections && config.output_data?.widgets) {
      CONFIG.OUTPUT_LAYOUT = { sections: config.output_data.sections, widgets: config.output_data.widgets };
    }
    if (config.dev_mode !== undefined) CONFIG.DEV_MODE        = config.dev_mode;
    if (config.localization_mode !== undefined) CONFIG.LOCALIZATION_MODE = config.localization_mode;
    console.log('config.json caricato. Webhook:', CONFIG.N8N_WEBHOOK_URL, '| DEV_MODE:', CONFIG.DEV_MODE);
  } catch (error) {
    console.error('ERRORE CRITICO: config.json non trovato o non valido.', error);
    throw new Error('Impossibile caricare la configurazione (config.json). L\'applicazione non può funzionare.');
  }
}

export { CONFIG_BASE_URL };
