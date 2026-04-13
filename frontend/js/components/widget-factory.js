/**
 * Widget Component Factory — genera widget dashboard dall'output_data schema.
 * Ogni renderer riceve un widget descriptor, i dati API, e la locale,
 * e ritorna { element, afterMount? } dove afterMount e' un callback
 * da eseguire dopo che l'elemento e' nel DOM (necessario per Chart.js).
 */

import { escapeHtml, resolveText, resolvePath } from '../utils.js';

// ── DashboardHeader ──────────────────────────────────────────────

function renderDashboardHeader(widget, data, locale) {
  const el = document.createElement('div');
  el.innerHTML = `
    <h1 class="text-4xl font-bold text-blue-900 mb-2">${escapeHtml(resolveText(widget.title, locale))}</h1>
    <p class="text-xl text-gray-600">${escapeHtml(resolveText(widget.subtitle, locale))}</p>
  `;
  return { element: el };
}

// ── HeroScore ────────────────────────────────────────────────────

function renderHeroScore(widget, data, locale) {
  const score = resolvePath(data, widget.data_binding.score) || 0;
  const benchmark = resolvePath(data, widget.data_binding.benchmark) || 0;
  const scoreLabel = resolveText(widget.options?.score_label, locale);
  const benchmarkPrefix = resolveText(widget.options?.benchmark_prefix, locale);

  const el = document.createElement('div');
  el.className = 'bg-blue-900 text-white p-6 rounded-2xl shadow-xl text-center min-w-[200px]';
  el.innerHTML = `
    <p class="text-sm uppercase tracking-wider mb-1 opacity-80">${escapeHtml(scoreLabel)}</p>
    <p class="text-5xl font-black">${score.toFixed(1)}</p>
    <p class="text-xs mt-2 opacity-70">${escapeHtml(benchmarkPrefix)}: ${benchmark.toFixed(1)}</p>
  `;
  return { element: el };
}

// ── RadarChart ───────────────────────────────────────────────────

function renderRadarChart(widget, data, locale) {
  const scores = resolvePath(data, widget.data_binding.scores);
  const maxValue = widget.options?.max_value || 5;
  const yourScoreLabel = resolveText(widget.options?.your_score_label, locale);
  const benchmarkLabel = resolveText(widget.options?.benchmark_label, locale);
  const title = resolveText(widget.title, locale);

  const wrapper = document.createElement('div');
  wrapper.className = 'bg-white p-8 rounded-2xl shadow-lg border border-gray-100';
  wrapper.innerHTML = `
    <h3 class="text-xl font-bold mb-6 text-center text-gray-800">${escapeHtml(title)}</h3>
    <div class="relative h-64 md:h-80">
      <canvas></canvas>
    </div>
  `;

  const canvas = wrapper.querySelector('canvas');

  const afterMount = () => {
    if (!scores || typeof Chart === 'undefined') return;
    const ctx = canvas.getContext('2d');
    const labels = Object.values(scores).map(s => s.label || 'N/D');
    const dataValues = Object.values(scores).map(s => s.score || 0);
    const benchmarkData = Object.values(scores).map(s => s.benchmark || 0);

    new Chart(ctx, {
      type: 'radar',
      data: {
        labels,
        datasets: [
          {
            label: yourScoreLabel,
            data: dataValues,
            fill: true,
            backgroundColor: 'rgba(30, 58, 138, 0.2)',
            borderColor: 'rgb(30, 58, 138)',
            pointBackgroundColor: 'rgb(30, 58, 138)',
            pointBorderColor: '#fff',
            pointHoverBackgroundColor: '#fff',
            pointHoverBorderColor: 'rgb(30, 58, 138)'
          },
          {
            label: benchmarkLabel,
            data: benchmarkData,
            fill: true,
            backgroundColor: 'rgba(156, 163, 175, 0.1)',
            borderColor: 'rgba(156, 163, 175, 0.5)',
            borderDash: [5, 5],
            pointBackgroundColor: 'rgba(156, 163, 175, 0.5)',
            pointBorderColor: '#fff'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        elements: { line: { borderWidth: 3 } },
        scales: {
          r: {
            angleLines: { display: true },
            suggestedMin: 0,
            suggestedMax: maxValue,
            ticks: { stepSize: 1, display: false }
          }
        },
        plugins: { legend: { position: 'bottom' } }
      }
    });
  };

  return { element: wrapper, afterMount };
}

// ── ScoreCards ────────────────────────────────────────────────────

function renderScoreCards(widget, data, locale) {
  const scores = resolvePath(data, widget.data_binding.scores);
  const benchmarkPrefix = resolveText(widget.options?.benchmark_prefix, locale);

  const container = document.createElement('div');
  container.className = 'grid grid-cols-1 md:grid-cols-2 gap-4';

  if (!scores) return { element: container };

  Object.entries(scores).forEach(([id, dim]) => {
    const gap = dim.gap || 0;
    const gapColor = gap >= 0 ? 'text-green-600' : (gap > -1 ? 'text-orange-500' : 'text-red-600');
    const gapIcon = gap >= 0 ? '\u2191' : '\u2193';

    const card = document.createElement('div');
    card.className = 'bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-between';
    card.innerHTML = `
      <div class="flex justify-between items-start mb-4">
        <h4 class="font-bold text-gray-500 uppercase text-xs tracking-wider">${escapeHtml(dim.label || id)}</h4>
        <span class="text-2xl font-black text-blue-900">${(dim.score || 0).toFixed(1)}</span>
      </div>
      <div class="w-full bg-gray-100 h-2 rounded-full mb-4 overflow-hidden">
        <div class="bg-blue-600 h-full rounded-full" style="width: ${((dim.score || 0) / 5) * 100}%"></div>
      </div>
      <div class="flex justify-between items-center text-xs">
        <span class="text-gray-400">${escapeHtml(benchmarkPrefix)}: ${(dim.benchmark || 0).toFixed(1)}</span>
        <span class="font-bold ${gapColor}">${gapIcon} ${Math.abs(gap).toFixed(1)}</span>
      </div>
    `;
    container.appendChild(card);
  });

  return { element: container };
}

// ── PriorityList ─────────────────────────────────────────────────

function renderPriorityList(widget, data, locale) {
  const items = resolvePath(data, widget.data_binding.items) || [];
  const title = resolveText(widget.title, locale);
  const gapLabel = resolveText(widget.options?.gap_label, locale);
  const noPrioritiesText = resolveText(widget.options?.no_priorities_text, locale);
  const showCta = widget.options?.show_cta || false;

  const wrapper = document.createElement('div');
  wrapper.className = 'space-y-6';

  // Card priorita'
  const priorityCard = document.createElement('div');
  priorityCard.className = 'bg-white p-8 rounded-2xl shadow-lg border-l-8 border-orange-500';
  priorityCard.innerHTML = `<h3 class="text-2xl font-bold mb-6 text-gray-800">${escapeHtml(title)}</h3>`;

  const listContainer = document.createElement('div');
  listContainer.className = 'space-y-6';

  if (items.length === 0) {
    listContainer.innerHTML = `<p class="text-gray-400 italic text-sm">${escapeHtml(noPrioritiesText)}</p>`;
  } else {
    items.forEach((p, index) => {
      const item = document.createElement('div');
      item.className = 'flex items-center gap-4 group';
      item.innerHTML = `
        <div class="flex-shrink-0 w-8 h-8 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-sm">
          ${index + 1}
        </div>
        <div class="flex-grow">
          <h4 class="font-bold text-gray-800 group-hover:text-orange-600 transition-colors">${escapeHtml(p.label)}</h4>
          <div class="flex items-center gap-2 text-xs text-gray-500 mt-1">
            <span>${escapeHtml(gapLabel)}: <span class="text-red-500 font-bold">${(p.gap || 0).toFixed(1)}</span></span>
          </div>
        </div>
      `;
      listContainer.appendChild(item);
    });
  }

  priorityCard.appendChild(listContainer);
  wrapper.appendChild(priorityCard);

  // CTA opzionale
  if (showCta) {
    const ctaTitle = resolveText(widget.options?.cta_title, locale);
    const ctaBody = resolveText(widget.options?.cta_body, locale);
    const ctaLinkText = resolveText(widget.options?.cta_link_text, locale);

    const ctaCard = document.createElement('div');
    ctaCard.className = 'bg-blue-50 p-6 rounded-2xl border border-blue-100';
    ctaCard.innerHTML = `
      <h4 class="font-bold text-blue-900 mb-2">${escapeHtml(ctaTitle)}</h4>
      <p class="text-sm text-blue-800 mb-4">${escapeHtml(ctaBody)}</p>
      <a id="cta-link" href="#" class="inline-block bg-blue-700 text-white font-bold py-3 px-6 rounded-lg text-center w-full">${escapeHtml(ctaLinkText)}</a>
    `;
    wrapper.appendChild(ctaCard);
  }

  return { element: wrapper };
}

// ── MarkdownViewer ───────────────────────────────────────────────

function renderMarkdownViewer(widget, data, locale) {
  const content = resolvePath(data, widget.data_binding.content) || '';
  const title = resolveText(widget.title, locale);

  const wrapper = document.createElement('div');
  wrapper.className = 'bg-white p-8 rounded-2xl shadow-lg border border-gray-100';
  wrapper.innerHTML = `
    <div class="flex items-center gap-3 mb-6">
      <span class="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-100 text-blue-700">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" />
          <path fill-rule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clip-rule="evenodd" />
        </svg>
      </span>
      <h3 class="text-2xl font-bold text-gray-800">${escapeHtml(title)}</h3>
    </div>
    <div class="prose prose-blue max-w-none text-gray-700 leading-relaxed"></div>
  `;

  const proseContainer = wrapper.querySelector('.prose');
  if (window.marked && content) {
    const rawHtml = marked.parse(content);
    proseContainer.innerHTML = window.DOMPurify ? DOMPurify.sanitize(rawHtml) : rawHtml;
  } else {
    proseContainer.textContent = content;
  }

  return { element: wrapper };
}

// ── DetailsList ──────────────────────────────────────────────────

function renderDetailsList(widget, data, locale) {
  const scores = resolvePath(data, widget.data_binding.scores);
  const title = resolveText(widget.title, locale);

  const wrapper = document.createElement('div');
  wrapper.innerHTML = `<h3 class="text-2xl font-bold mb-8 text-gray-800">${escapeHtml(title)}</h3>`;

  const detailsContainer = document.createElement('div');
  detailsContainer.className = 'space-y-4';

  if (scores) {
    Object.values(scores).forEach(dim => {
      if (!dim.dettagli || dim.dettagli.length === 0) return;

      const dimSection = document.createElement('div');
      dimSection.className = 'mb-8';
      dimSection.innerHTML = `<h4 class="text-lg font-bold text-blue-900 mb-4 border-b pb-2">${escapeHtml(dim.label)}</h4>`;

      const questionsGrid = document.createElement('div');
      questionsGrid.className = 'grid grid-cols-1 gap-4';

      dim.dettagli.forEach(d => {
        const detailItem = document.createElement('div');
        detailItem.className = 'p-4 bg-white rounded-lg border border-gray-100 shadow-sm';
        detailItem.innerHTML = `
          <div class="flex justify-between items-start mb-2">
            <p class="font-bold text-gray-800 text-sm">${escapeHtml(d.titolo)}</p>
            <span class="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs font-bold">${d.score}/5</span>
          </div>
          <p class="text-gray-600 text-sm italic">"${escapeHtml(d.motivazione)}"</p>
        `;
        questionsGrid.appendChild(detailItem);
      });

      dimSection.appendChild(questionsGrid);
      detailsContainer.appendChild(dimSection);
    });
  }

  wrapper.appendChild(detailsContainer);
  return { element: wrapper };
}

// ── Registry e Dispatcher ────────────────────────────────────────

const WIDGET_RENDERERS = {
  DashboardHeader: renderDashboardHeader,
  HeroScore: renderHeroScore,
  RadarChart: renderRadarChart,
  ScoreCards: renderScoreCards,
  PriorityList: renderPriorityList,
  MarkdownViewer: renderMarkdownViewer,
  DetailsList: renderDetailsList
};

/**
 * Dispatcher: renderizza un widget in base al suo component type.
 * @param {Object} widgetDef - Descriptor del widget dall'output_data.widgets
 * @param {Object} data - Dati della risposta API
 * @param {string} locale - Lingua attiva
 * @returns {{ element: HTMLElement, afterMount?: Function }}
 */
export function renderWidget(widgetDef, data, locale) {
  const renderer = WIDGET_RENDERERS[widgetDef.component];
  if (!renderer) {
    const fallback = document.createElement('div');
    fallback.className = 'p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-700';
    fallback.textContent = `Widget non supportato: "${widgetDef.component}" (${widgetDef.id})`;
    return { element: fallback };
  }
  return renderer(widgetDef, data, locale);
}
