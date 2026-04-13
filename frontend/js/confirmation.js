import { t, initI18n, getLinguaSalvata, getLinks } from './i18n.js';
import { initNavbar } from '../components/navbar.js';
import { requireAuth } from './auth.js';
import { initWorkflowConfig } from './config.js';

/**
 * Initializes the post-assessment submission confirmation page.
 * Displays a success message and informs the user that they will receive the report via email.
 */
async function init() {
  const userSession = await requireAuth();
  if (!userSession) return;

  await initWorkflowConfig();
  await initI18n(getLinguaSalvata(), '../locales/');
  await initNavbar({ session: userSession });
  document.title = t('page.title.confirmation');

  // Guard: show this page only if the assessment has just been submitted
  const submitted = sessionStorage.getItem('assessment_submitted');
  if (!submitted) {
    window.location.href = 'assessment.html';
    return;
  }
  sessionStorage.removeItem('assessment_submitted');

  // User email for the notification message
  const userEmail = userSession.user?.email || '';

  // Populate localized texts
  const setEl = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  const setHtml = (id, html) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  };

  setEl('confirmation-title', t('confirmation.title'));
  setEl('confirmation-subtitle', t('confirmation.subtitle'));
  setHtml('confirmation-email-notice', t('confirmation.email_notice', { email: userEmail }));
  setEl('confirmation-what-next', t('confirmation.what_next'));
  setEl('confirmation-step1', t('confirmation.step1'));
  setEl('confirmation-step2', t('confirmation.step2'));
  setEl('confirmation-step3', t('confirmation.step3'));
  setEl('back-home-link', t('confirmation.back_home'));

  // UPSELL CTA
  setEl('cta-title', t('confirmation.cta.title'));
  setEl('cta-body', t('confirmation.cta.body'));
  setEl('cta-link', t('confirmation.cta.link'));

  const links = getLinks();
  const urlKey = getLinguaSalvata() === 'en' ? 'url_en' : 'url_it';
  const ctaLinkEl = document.getElementById('cta-link');
  if (ctaLinkEl && links?.upsell?.[urlKey]) {
    ctaLinkEl.href = links.upsell[urlKey];
    ctaLinkEl.target = '_blank';
    ctaLinkEl.rel = 'noopener';
  }
}

init();
