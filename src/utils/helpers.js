const SESSION_ID_MAX_LENGTH = 30;

function sanitizeSessionId(raw) {
  return String(raw || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, SESSION_ID_MAX_LENGTH);
}

function normalizePhone(raw) {
  let digits = String(raw).replace(/\D/g, '').replace(/^0+/, '');
  if (!digits) return null;
  if (!digits.startsWith('55')) digits = '55' + digits;
  if (digits.length < 12 || digits.length > 13) return null;
  return digits + '@c.us';
}

function removeNinthDigit(id) {
  const m = id.match(/^55(\d{2})9(\d{8})@c\.us$/);
  return m ? `55${m[1]}${m[2]}@c.us` : null;
}

function personalizeMessage(template, rowData) {
  if (!template) return '';
  return template.replace(/\{\{([^}]+)\}\}/g, (_, key) => {
    const k = key.trim();
    return rowData[k] !== undefined ? rowData[k] : `{{${k}}}`;
  });
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

/**
 * Classifica o erro de client.initialize() para decidir se o LocalAuth deve ser apagado.
 * Só 'context' justifica apagar a sessão; os demais preservam o login do usuário.
 * Aceita Error ou string (whatsapp-web.js lança strings, ex: 'auth timeout').
 * @param {unknown} err
 * @returns {'already_running'|'browser_launch'|'context'|'transient'}
 */
function classifyInitError(err) {
  const msg = String(err?.message ?? err ?? '');
  if (msg.includes('already running')) return 'already_running';
  if (/Failed to launch|Could not find|ENOENT|spawn /i.test(msg)) return 'browser_launch';
  if (msg.includes('context') || msg.includes('Target closed') || msg.includes('detached')) return 'context';
  return 'transient';
}

/**
 * Lê o conteúdo do arquivo de versão pinada do WhatsApp Web.
 * O pin expira: o WhatsApp força logout de builds antigos, e como o
 * whatsapp-web.js serve o HTML cacheado em toda navegação, um pin velho
 * prende o cliente num loop de logout/reload sem nunca mostrar o QR.
 * Formato legado (texto puro, sem data) é tratado como expirado.
 * @param {string|undefined} raw
 * @param {number} now
 * @param {number} ttlMs
 * @returns {string|undefined}
 */
function parsePinnedVersion(raw, now, ttlMs) {
  let data;
  try { data = JSON.parse(String(raw ?? '')); } catch { return undefined; }
  if (!data || typeof data.version !== 'string' || !data.version) return undefined;
  const age = now - Number(data.pinnedAt);
  if (!Number.isFinite(age) || age < 0 || age > ttlMs) return undefined;
  return data.version;
}

module.exports = {
  parsePinnedVersion,
  classifyInitError,
  sanitizeSessionId,
  normalizePhone,
  removeNinthDigit,
  personalizeMessage,
  sleep,
};
