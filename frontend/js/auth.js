import { CONFIG, CONFIG_BASE_URL } from './config.js';

/**
 * Modulo per la gestione dell'autenticazione tramite Supabase.
 */

// Inizializzazione client Supabase (caricato via CDN nelle pagine HTML)
let supabase = null;

export function getSupabase() {
  if (!supabase) {
    supabase = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  }
  return supabase;
}

/**
 * Verifica se un dominio email è professionale.
 * @param {string} email 
 * @returns {boolean}
 */
export function isProfessionalEmail(email) {
  const forbiddenDomains = [
    'gmail.com', 'yahoo.com', 'yahoo.it', 'hotmail.com', 'hotmail.it', 
    'outlook.com', 'outlook.it', 'icloud.com', 'me.com', 'live.com', 
    'msn.com', 'aol.com', 'libero.it', 'virgilio.it', 'alice.it', 'tiscali.it'
  ];
  const domain = email.split('@')[1]?.toLowerCase();
  return domain && !forbiddenDomains.includes(domain);
}

/**
 * Registrazione nuovo utente.
 */
export async function signUp(email, password) {
  if (!isProfessionalEmail(email)) {
    throw new Error('auth.error.professional_only');
  }
  
  // Determina l'URL di redirect (fondamentale per tornare all'app dopo il click sulla mail)
  const redirectTo = `${window.location.origin}${CONFIG_BASE_URL}pages/assessment.html`;
  
  const { data, error } = await getSupabase().auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: redirectTo
    }
  });

  if (error) throw error;

  // Supabase non restituisce errore per email duplicate (anti-enumeration),
  // ma segnala il duplicato con identities vuoto.
  if (data.user && data.user.identities && data.user.identities.length === 0) {
    throw new Error('auth.error.email_exists');
  }

  return data;
}

/**
 * Accesso utente esistente.
 */
export async function signIn(email, password) {
  const { data, error } = await getSupabase().auth.signInWithPassword({
    email,
    password,
  });
  
  if (error) throw error;
  return data;
}

/**
 * Logout.
 */
export async function signOut() {
  const { error } = await getSupabase().auth.signOut();
  if (error) throw error;
  window.location.href = `${window.location.origin}${CONFIG_BASE_URL}index.html`;
}

/**
 * Ottiene la sessione corrente.
 */
export async function getSession() {
  try {
    const { data: { session }, error } = await getSupabase().auth.getSession();
    if (error) {
      console.warn('Errore recupero sessione Supabase:', error.message);
      return null;
    }
    return session;
  } catch (e) {
    console.error('Errore di rete durante il recupero sessione:', e);
    return null;
  }
}

/**
 * Reindirizza al login se non autenticato.
 */
export async function requireAuth() {
  const session = await getSession();
  if (!session) {
    window.location.href = `${window.location.origin}${CONFIG_BASE_URL}pages/login.html`;
    return null;
  }
  return session;
}
