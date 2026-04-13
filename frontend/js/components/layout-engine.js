/**
 * Layout Engine — interpreta sections/widgets da output_data e produce DOM tree.
 * Pattern afterMount: i widget che richiedono post-DOM init (es. Chart.js)
 * ritornano un callback afterMount eseguito dopo l'append al DOM.
 */

import { renderWidget } from './widget-factory.js';

/**
 * Renderizza l'intera dashboard a partire dallo schema layout.
 * @param {Object} layoutConfig - { sections: [...], widgets: [...] } da output_data
 * @param {Object} data - Dati della risposta API (da sessionStorage)
 * @param {string} locale - Lingua attiva ('it' o 'en')
 * @returns {{ fragment: DocumentFragment, afterMountCallbacks: Function[] }}
 */
export function renderDashboard(layoutConfig, data, locale) {
  const fragment = document.createDocumentFragment();
  const afterMountCallbacks = [];

  // Mappa widget per ID per lookup rapido
  const widgetMap = {};
  layoutConfig.widgets.forEach(w => { widgetMap[w.id] = w; });

  for (const section of layoutConfig.sections) {
    const sectionEl = document.createElement('div');
    sectionEl.id = section.id;
    if (section.css_class) sectionEl.className = section.css_class;

    for (const widgetId of section.widgets) {
      const widgetDef = widgetMap[widgetId];
      if (!widgetDef) {
        console.warn(`Widget "${widgetId}" non trovato nella configurazione.`);
        continue;
      }

      const { element, afterMount } = renderWidget(widgetDef, data, locale);

      // Applica grid_span come classe CSS se specificato
      if (widgetDef.grid_span) {
        widgetDef.grid_span.split(' ').forEach(cls => element.classList.add(cls));
      }

      sectionEl.appendChild(element);

      if (afterMount) {
        afterMountCallbacks.push(afterMount);
      }
    }

    fragment.appendChild(sectionEl);
  }

  return { fragment, afterMountCallbacks };
}
