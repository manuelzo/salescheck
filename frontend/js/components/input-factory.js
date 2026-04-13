/**
 * Input Component Factory — genera elementi form dall'input_data schema.
 * Registry di renderer per tipo di input (textarea, radio, slider, etc.).
 */

import { escapeHtml, resolveText } from '../utils.js';
import { t } from '../i18n.js';

/**
 * Renderizza un elemento textarea con label, descrizione, contatore caratteri.
 * @param {Object} element - Descriptor dall'input_data.questions
 * @param {number} index - Indice (0-based) per numerazione
 * @param {string} locale - Lingua attiva ('it' o 'en')
 * @returns {HTMLElement}
 */
function renderTextarea(element, index, locale) {
  const label = resolveText(element.label, locale);
  const description = resolveText(element.description, locale);
  const placeholder = resolveText(element.placeholder, locale);
  const minLen = element.validation?.minLength || 0;
  const maxLen = element.validation?.maxLength || 1500;
  const required = element.validation?.required || false;

  const suggestedLabel = t('input.suggested_chars');

  const questionEl = document.createElement('div');
  questionEl.className = 'question-block space-y-4 p-6 rounded-lg border border-gray-100 hover:border-blue-100 transition-colors bg-gray-50/50';

  questionEl.innerHTML = `
    <div class="flex items-start gap-4">
      <span class="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-blue-900 text-white font-bold text-lg">
        ${index + 1}
      </span>
      <div class="flex-grow">
        <label for="${element.id}" class="block text-xl font-bold text-gray-800 mb-2">
          ${escapeHtml(label)}
        </label>
        <p class="text-gray-600 mb-4 leading-relaxed">${escapeHtml(description)}</p>
        <textarea
          id="${element.id}"
          name="${element.id}"
          rows="5"
          placeholder="${escapeHtml(placeholder)}"
          required="${required}"
          minlength="${minLen}"
          maxlength="${maxLen}"
          class="w-full p-4 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder:text-gray-400 text-gray-800"
        ></textarea>
        <div class="mt-2 flex justify-between items-center text-xs text-gray-400">
          <span>${suggestedLabel}: ${minLen} - ${maxLen}</span>
          <span class="char-count" id="count-${element.id}">0 / ${maxLen}</span>
        </div>
      </div>
    </div>
  `;

  // Gestione contatore caratteri
  const textarea = questionEl.querySelector('textarea');
  const counter = questionEl.querySelector(`#count-${element.id}`);
  textarea.addEventListener('input', () => {
    const len = textarea.value.length;
    counter.textContent = `${len} / ${maxLen}`;
    if (len < minLen && len > 0) {
      counter.classList.add('text-orange-500');
    } else {
      counter.classList.remove('text-orange-500');
    }
  });

  return questionEl;
}

/**
 * Registry dei renderer per tipo di input.
 * Estendibile con nuovi tipi (radio, slider, select, etc.).
 */
const INPUT_RENDERERS = {
  textarea: renderTextarea
};

/**
 * Dispatcher: renderizza un elemento in base al suo tipo.
 * @param {Object} element - Descriptor dall'input_data.questions
 * @param {number} index - Indice (0-based)
 * @param {string} locale - Lingua attiva
 * @returns {HTMLElement}
 */
export function renderElement(element, index, locale) {
  const renderer = INPUT_RENDERERS[element.type];
  if (!renderer) {
    const fallback = document.createElement('div');
    fallback.className = 'p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-700';
    fallback.textContent = `Tipo input non supportato: "${element.type}" (${element.id})`;
    return fallback;
  }
  return renderer(element, index, locale);
}
