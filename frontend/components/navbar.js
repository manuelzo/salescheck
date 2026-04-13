import { t, getLinguaSalvata, salvaLingua } from '../js/i18n.js';
import { getSession, signOut } from '../js/auth.js';
import { CONFIG } from '../js/config.js';

/**
 * Componente Navbar dinamica.
 * Si inietta automaticamente nel placeholder 'navbar-placeholder'.
 * @param {Object} [options]
 * @param {boolean} [options.hideLangSwitcher=false] - Nasconde il bottone cambio lingua (es. durante l'assessment)
 * @param {Object|null} [options.session=null] - Sessione Supabase già recuperata (evita doppio fetch)
 */
export async function initNavbar(options = {}) {
  const placeholder = document.getElementById('navbar-placeholder');
  if (!placeholder) return;

  const session = options.session !== undefined ? options.session : await getSession();
  const rawEmail = session?.user?.email || "";
  const userEmail = rawEmail.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  const linguaCorrente = getLinguaSalvata();
  const linguaAlternativa = linguaCorrente === 'it' ? 'en' : 'it';
  const flagCorrente = linguaCorrente === 'it' ? '🇮🇹' : '🇬🇧';

  placeholder.innerHTML = `
    <nav class="bg-white border-b border-gray-100 px-6 py-4 flex justify-between items-center shadow-sm sticky top-0 z-40">
        <a href="../index.html" class="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <span class="w-8 h-8 bg-blue-900 rounded-lg flex items-center justify-center text-white font-bold">S</span>
            <span class="text-xl font-black text-blue-900 tracking-tighter">${t('app.title')}</span>
        </a>

        <div class="flex items-center gap-4">
            ${(!options.hideLangSwitcher && CONFIG.LOCALIZATION_MODE) ? `
            <button id="lang-switcher" title="${linguaAlternativa === 'it' ? 'Passa a Italiano' : 'Switch to English'}"
                class="flex items-center gap-1.5 text-base font-bold text-gray-500 hover:text-blue-700 px-2 py-1 rounded-lg hover:bg-gray-50 transition-all">
                <span>${linguaCorrente.toUpperCase()}</span>
                <span class="text-xl">${flagCorrente}</span>
            </button>` : ''}
            ${session ? `
                <div class="hidden md:flex flex-col items-end">
                    <span class="text-xs text-gray-400 uppercase font-bold">${t('nav.account_label')}</span>
                    <span class="text-sm font-medium text-gray-700">${userEmail}</span>
                </div>
                <button id="logout-btn" class="text-sm font-bold text-red-500 hover:text-red-700 border border-red-100 hover:border-red-200 px-4 py-2 rounded-lg transition-all bg-red-50/50">
                    ${t('auth.logout')}
                </button>
            ` : `
                <a href="login.html" class="bg-blue-700 hover:bg-blue-800 text-white font-bold py-2 px-6 rounded-lg transition-all shadow-md">
                    ${t('auth.login')}
                </a>
            `}
        </div>
    </nav>
  `;

  const langSwitcher = document.getElementById('lang-switcher');
  if (langSwitcher) {
    langSwitcher.onclick = () => {
      salvaLingua(linguaAlternativa);
      window.location.reload();
    };
  }

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.onclick = async () => {
      if (confirm(t('nav.logout_confirm'))) {
        await signOut();
      }
    };
  }
}
