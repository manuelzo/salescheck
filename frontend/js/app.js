import { t, initI18n, getLinguaSalvata, salvaLingua } from './i18n.js';
import { getSession } from './auth.js';
import { CONFIG, initWorkflowConfig } from './config.js';

/**
 * Logica principale dell'applicazione (Landing Page).
 */

async function init() {
  console.log("Inizializzazione landing page...");
  // Carica config.json per LOCALIZATION_MODE e altre impostazioni
  await initWorkflowConfig();
  // Inizializza i18n per la landing page
  await initI18n(getLinguaSalvata(), 'locales/');

  // Controlla sessione
  let session = null;
  try {
    session = await getSession();
    console.log("Sessione rilevata:", session ? "Sì" : "No");
  } catch (e) {
    console.error("Errore verifica sessione:", e);
  }

  // Traduci i testi della pagina
  translatePage();
  document.title = t('page.title.home');

  // Aggiorna UI in base all'auth
  updateAuthUI(session);

  // Switcher lingua nella navbar inline di index.html
  const linguaCorrente = getLinguaSalvata();
  const linguaAlternativa = linguaCorrente === 'it' ? 'en' : 'it';
  const flagCorrente = linguaCorrente === 'it' ? '🇮🇹' : '🇬🇧';
  const langBtn = document.getElementById('lang-switcher');
  if (langBtn) {
    if (!CONFIG.LOCALIZATION_MODE) {
      langBtn.style.display = 'none';
    } else {
      langBtn.innerHTML = `<span>${linguaCorrente.toUpperCase()}</span><span style="font-size:1.25rem">${flagCorrente}</span>`;
      langBtn.onclick = () => {
        salvaLingua(linguaAlternativa);
        window.location.reload();
      };
    }
  }

  // Segnala che la pagina è pronta (rimuove il visibility:hidden)
  document.body.classList.add('i18n-ready');
}

function updateAuthUI(session) {
  const heroBtn = document.getElementById('hero-cta');

  if (session) {
    heroBtn.href = 'pages/assessment.html';
  } else {
    heroBtn.href = 'pages/login.html';
  }
}

function translatePage() {
  // Traduzione dinamica basata su attributi data-i18n (approccio più pulito)
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const translation = t(key);
    if (translation !== key) {
      if (el.tagName === 'INPUT') el.placeholder = translation;
      else el.innerHTML = translation;
    }
  });
}

// Avvia l'app
init();
