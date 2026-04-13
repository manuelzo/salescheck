/**
 * Modulo per l'internazionalizzazione (i18n).
 * Carica le traduzioni da config_credentials.json (source of truth).
 * Se il file non è disponibile, usa i file locales/{lingua}.json come fallback.
 */

import { CONFIG_BASE_URL, CONFIG } from './config.js';

const STORAGE_KEY = 'salescheck_lang';
const LINGUE_SUPPORTATE = ['it', 'en'];

let currentLocale = 'it';
let translations = {};
let configLinks = null;

/**
 * Restituisce la lingua salvata in localStorage, con fallback a 'it'.
 * @returns {string}
 */
export function getLinguaSalvata() {
  // Se LOCALIZATION_MODE è disattivato, forza italiano
  if (!CONFIG.LOCALIZATION_MODE) return 'it';
  const salvata = localStorage.getItem(STORAGE_KEY);
  if (salvata && LINGUE_SUPPORTATE.includes(salvata)) return salvata;
  const browserLang = navigator.language?.slice(0, 2).toLowerCase();
  return LINGUE_SUPPORTATE.includes(browserLang) ? browserLang : 'it';
}

/**
 * Salva la lingua scelta in localStorage.
 * @param {string} lingua
 */
export function salvaLingua(lingua) {
  if (LINGUE_SUPPORTATE.includes(lingua)) {
    localStorage.setItem(STORAGE_KEY, lingua);
  }
}

/**
 * Inizializza il modulo caricando le traduzioni.
 * Tenta prima config_credentials.json (root del server), poi fallback ai file locale.
 * @param {string} locale - Lingua da caricare (default 'it')
 * @param {string} basePath - Percorso base per la cartella locales (usato nel fallback)
 */
export async function initI18n(locale = 'it', basePath = 'locales/') {
  currentLocale = locale;

  // Tentativo primario: config_credentials.json
  try {
    const response = await fetch(`${CONFIG_BASE_URL}config_credentials.json`);
    if (response.ok) {
      const config = await response.json();
      if (config.translations?.[locale]) {
        // Appiattisce l'oggetto translations (le chiavi _ sono metadati, da ignorare)
        translations = {};
        for (const [key, value] of Object.entries(config.translations[locale])) {
          if (!key.startsWith('_')) translations[key] = value;
        }
        configLinks = config.links || null;
        console.log(`Traduzioni caricate da config_credentials.json per: ${locale}`);
        return;
      }
    }
  } catch (error) {
    console.warn('config_credentials.json non raggiungibile, uso fallback locale files.', error);
  }

  // Fallback: file locales/{lingua}.json
  const formattedPath = basePath.endsWith('/') ? basePath : `${basePath}/`;
  try {
    const response = await fetch(`${formattedPath}${locale}.json`);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    translations = await response.json();
    console.log(`Traduzioni caricate da file locale: ${formattedPath}${locale}.json`);
  } catch (error) {
    console.error(`Errore nel caricamento delle traduzioni per ${locale}:`, error);
  }
}

/**
 * Traduce una chiave nel testo corrispondente.
 * Supporta parametri dinamici nel formato {param}.
 * @param {string} key - Chiave di traduzione
 * @param {Object} params - Parametri per la sostituzione dinamica
 * @returns {string} Testo tradotto o chiave se non trovata
 */
export function t(key, params = {}) {
  let text = translations[key] || key;

  for (const [param, value] of Object.entries(params)) {
    text = text.replaceAll(`{${param}}`, value);
  }

  return text;
}

/**
 * Restituisce i link configurati in config_credentials.json.
 * Null se il file non è stato caricato o non contiene la sezione links.
 * @returns {Object|null}
 */
export function getLinks() {
  return configLinks;
}

/**
 * Restituisce la lingua corrente.
 * @returns {string}
 */
export function getLocale() {
  return currentLocale;
}
