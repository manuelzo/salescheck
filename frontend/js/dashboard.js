import { t, initI18n, getLinguaSalvata, getLinks } from './i18n.js';
import { initNavbar } from '../components/navbar.js';
import { requireAuth } from './auth.js';
import { CONFIG, initWorkflowConfig } from './config.js';
import { renderDashboard } from './components/layout-engine.js';

/**
 * Results Dashboard Management — Schema-Driven UI.
 * Reads output_data.sections/widgets from config.json and generates the dashboard dynamically.
 */

async function init() {
  const userSession = await requireAuth();
  if (!userSession) return;

  await initWorkflowConfig();
  const lingua = getLinguaSalvata();
  await initI18n(lingua, '../locales/');
  await initNavbar({ session: userSession });
  document.title = t('page.title.dashboard');

  let results;
  try {
    results = JSON.parse(sessionStorage.getItem('last_assessment_results'));
  } catch (e) {
    console.error('sessionStorage data corrupted:', e);
    results = null;
  }

  console.log("Retrieved data for dashboard:", results);

  if (!results) {
    console.error("No data found in sessionStorage");
    window.location.href = 'assessment.html';
    return;
  }

  // If n8n returns an array, take the first element
  if (Array.isArray(results)) {
    console.log("Results are in an array, extracting the first element.");
    results = results[0];
  }

  // Verify that essential data is present
  if (!results.scores || typeof results.overall_score === 'undefined') {
    console.error("Invalid data format:", results);
    document.body.innerHTML = `
      <div class="flex flex-col items-center justify-center h-screen p-4 text-center">
        <h1 class="text-2xl font-bold text-red-600 mb-4">${t('dashboard.error.title')}</h1>
        <p class="text-gray-600 mb-8">${t('dashboard.error.body')}</p>
        <a href="assessment.html" class="bg-blue-700 text-white px-6 py-2 rounded-lg">${t('dashboard.error.back')}</a>
      </div>
    `;
    return;
  }

  try {
    if (CONFIG.OUTPUT_LAYOUT) {
      // Schema-Driven rendering via layout engine
      const root = document.getElementById('dashboard-root');
      if (!root) return;
      root.innerHTML = '';

      const { fragment, afterMountCallbacks } = renderDashboard(CONFIG.OUTPUT_LAYOUT, results, lingua);
      root.appendChild(fragment);

      // Execute afterMount callbacks (e.g., Chart.js init which requires canvas in the DOM)
      afterMountCallbacks.forEach(cb => cb());

      // Set UPSELL CTA URL from config credentials
      const links = getLinks();
      const urlKey = lingua === 'en' ? 'url_en' : 'url_it';
      const ctaLinkEl = document.getElementById('cta-link');
      if (ctaLinkEl && links?.upsell?.[urlKey]) {
        ctaLinkEl.href = links.upsell[urlKey];
        ctaLinkEl.target = '_blank';
        ctaLinkEl.rel = 'noopener';
      }

      console.log("Dashboard rendered via Schema-Driven UI.");
    } else {
      console.warn("OUTPUT_LAYOUT not configured. Dashboard cannot be rendered.");
    }
  } catch (err) {
    console.error("Error during dashboard rendering:", err);
  }
}

init();
