import { t, initI18n, getLinguaSalvata, getLinks } from './i18n.js';
import { submitAssessment } from './api.js';
import { CONFIG, initWorkflowConfig } from './config.js';
import { requireAuth, getSupabase, getSession } from './auth.js';
import { initNavbar } from '../components/navbar.js';
import { escapeHtml, resolveText } from './utils.js';
import { renderElement } from './components/input-factory.js';
import { validateElement } from './components/validators.js';

/**
 * Returns the UPSELL URL from configuration.
 * @returns {string}
 */
function getUpsellUrl() {
  const links = getLinks();
  const urlKey = getLinguaSalvata() === 'en' ? 'url_en' : 'url_it';
  return links?.upsell?.[urlKey] || '#';
}

/**
 * Assessment form management.
 */

const form = document.getElementById('assessment-form');
const container = document.getElementById('questions-container');
const submitBtn = document.getElementById('submit-btn');
const statusMsg = document.getElementById('status-message');

let schema = null;
let userSession = null;

const ANALYSIS_LIMIT = 3;

/**
 * Counts the assessments already performed by the current user.
 * @param {string} userId
 * @returns {number}
 */
async function countUserAssessments(userId) {
  const { count, error } = await getSupabase()
    .from('assessments')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId);
  if (error) {
    console.error('Error counting assessments:', error);
    return 0;
  }
  return count ?? 0;
}

/**
 * Displays the limit reached message instead of the form.
 */
function showLimitMessage() {
  const main = document.querySelector('main');
  if (!main) return;
  main.innerHTML = `
    <div class="text-center py-20 max-w-lg mx-auto">
      <div class="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        </svg>
      </div>
      <h2 class="text-2xl font-bold text-gray-800 mb-4">${t('assessment.limit.reached.title')}</h2>
      <p class="text-gray-600 mb-8 leading-relaxed">${t('assessment.limit.reached.body')}</p>
      <a href="${getUpsellUrl()}" target="_blank" rel="noopener" class="inline-block bg-blue-700 hover:bg-blue-800 text-white font-bold py-3 px-8 rounded-lg transition-all transform hover:scale-105 shadow-md">
        ${t('assessment.limit.reached.cta')}
      </a>
    </div>
  `;
}

/**
 * Displays the remaining assessment counter at the top of the form.
 * @param {number} remaining
 */
function showRemainingAssessments(remaining) {
  const header = document.querySelector('main header');
  if (!header) return;
  const badge = document.createElement('p');
  badge.className = 'inline-block mt-4 px-4 py-2 bg-blue-50 text-blue-800 text-sm font-semibold rounded-full border border-blue-200';
  badge.textContent = t('assessment.remaining').replace('{remaining}', remaining);
  header.appendChild(badge);
}

/**
 * Initializes the assessment page.
 */
async function init() {
  console.log("Initializing assessment...");

  // Verify authentication (mandatory)
  userSession = await requireAuth();
  if (!userSession) return; // requireAuth handles the redirect

  await initWorkflowConfig();
  const lingua = getLinguaSalvata();
  await initI18n(lingua, '../locales/');
  // Language locked during completion: hide language switcher in navbar
  await initNavbar({ hideLangSwitcher: true, session: userSession });

  // Verify assessment limit before showing the form
  const assessmentCount = await countUserAssessments(userSession.user.id);
  if (assessmentCount >= ANALYSIS_LIMIT) {
    showLimitMessage();
    return;
  }

  showRemainingAssessments(ANALYSIS_LIMIT - assessmentCount);

  if (submitBtn) submitBtn.textContent = t('assessment.submit');
  if (document.getElementById('assessment-title')) document.getElementById('assessment-title').textContent = t('assessment.title');
  if (document.getElementById('assessment-subtitle')) document.getElementById('assessment-subtitle').textContent = t('assessment.subtitle');
  document.title = t('page.title.assessment');

  try {
    schema = CONFIG.ASSESSMENT_SCHEMA;
    if (!schema) throw new Error("Assessment schema not found in config.json (input_data field)");
    renderQuestions(schema.questions, lingua);

    // Add test button if in DEV_MODE
    if (CONFIG.DEV_MODE) {
      addTestButton();
    }
    console.log("Schema loaded and questions rendered.");
  } catch (error) {
    console.error('Error during init:', error);
    if (container) container.innerHTML = `<p class="text-red-500 font-bold">${t('common.error')}: ${error.message}</p>`;
  }
}

/**
 * Adds a floating button to load test data.
 */
function addTestButton() {
  const btn = document.createElement('button');
  btn.innerHTML = '🧪 Load ACME Data';
  btn.className = 'fixed bottom-8 right-8 bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-6 rounded-full shadow-2xl transition-all transform hover:scale-110 z-50 flex items-center gap-2';
  btn.onclick = async (e) => {
    e.preventDefault();
    try {
      const testFile = getLinguaSalvata() === 'en' ? '../test-response-acme-en.json' : '../test-response-acme.json';
      const response = await fetch(testFile);
      const testData = await response.json();
      
      for (const qid in testData.answers) {
        const textarea = document.getElementById(qid);
        if (textarea) {
          textarea.value = testData.answers[qid].risposta;
          // Trigger input event to update char counts
          textarea.dispatchEvent(new Event('input'));
        }
      }
      statusMsg.textContent = "Test data loaded successfully!";
      statusMsg.classList.remove('hidden', 'text-red-600');
      statusMsg.classList.add('text-green-600');
      setTimeout(() => statusMsg.classList.add('hidden'), 3000);
    } catch (err) {
      console.error("Error loading test data:", err);
      alert("Error loading test-response-acme.json file");
    }
  };
  document.body.appendChild(btn);
}

/**
 * Renders questions in the container using the Component Factory.
 * Delegates DOM element creation to renderElement() which handles
 * different types (textarea, radio, slider, etc.) based on the 'type' field.
 * @param {Object[]} questions - Array of questions from input_data.questions (schema v2.0)
 * @param {string} [lingua='it'] - Active language ('it' or 'en')
 */
function renderQuestions(questions, lingua = 'it') {
  if (!container) return;
  container.innerHTML = '';

  questions.forEach((q, index) => {
    const questionEl = renderElement(q, index, lingua);
    container.appendChild(questionEl);
  });
}

/**
 * Form submission management.
 */
if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    console.log("Form submitted, starting validation...");

    const formData = new FormData(form);
    const answers = {};

    for (const [key, value] of formData.entries()) {
      answers[key] = value;
    }

    // Validation based on type and rules from schema v2.0
    let valid = true;
    if (!schema) {
      console.error("Schema not loaded, cannot validate");
      return;
    }

    let firstError = null;
    let firstErrorParams = {};
    schema.questions.forEach(q => {
      const val = answers[q.id] || '';
      const field = document.getElementById(q.id);
      const result = validateElement(q.type, val, q.validation);
      if (!result.valid) {
        valid = false;
        if (field) {
          field.classList.add('border-red-500');
          if (!firstError) {
            firstError = field;
            firstErrorParams = { errorKey: result.errorKey, params: result.params };
          }
        }
      } else {
        if (field) field.classList.remove('border-red-500');
      }
    });
    if (firstError) {
      firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      firstError.focus();
    }

    if (!valid) {
      statusMsg.textContent = t(firstErrorParams.errorKey, firstErrorParams.params);
      statusMsg.classList.remove('hidden', 'text-blue-600');
      statusMsg.classList.add('text-red-600');
      return;
    }

    // Submission
    try {
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = t('assessment.submitting');
      }

      const payload = {
        schema_version: schema.version || "1.0",
        language: getLinguaSalvata(),
        answers: answers,
        user_email: userSession.user?.email || ''
      };

      // Retrieve fresh session token (avoids expired tokens)
      const freshSession = await getSession();
      const token = freshSession?.access_token || userSession.access_token;
      console.log("JWT Token (first 20 chars):", token?.substring(0, 20));
      console.log("Calling n8n API with real token...");
      await submitAssessment(payload, token);
      console.log("Assessment submitted, n8n will process in background.");

      // Signal to confirmation page that submission has occurred
      sessionStorage.setItem('assessment_submitted', 'true');

      // Redirect to confirmation page
      window.location.href = 'confirmation.html';

    } catch (error) {
      console.error('Error during submission:', error);
      statusMsg.textContent = error.message || t('common.error');
      statusMsg.classList.remove('hidden', 'text-blue-600');
      statusMsg.classList.add('text-red-600');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = t('assessment.submit');
      }
    }
  });
}

init();
