// Regras comuns da API e do terminal.
const categorias = Object.freeze([
  { id: 'moradia', nome: 'Moradia' },
  { id: 'doacao', nome: 'Itens para doação' },
  { id: 'noticias', nome: 'Notícias' },
  { id: 'eventos', nome: 'Eventos' },
  { id: 'estagios', nome: 'Estágios' },
  { id: 'projetos', nome: 'Oportunidades em projetos' },
  { id: 'outros', nome: 'Outros' }
]);
const ids = new Set(categorias.map(c => c.id));
function normalizarCategoria(valor) {
  if (typeof valor !== 'string') return null;
  const s = valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  const aliases = { 'itens para doacao': 'doacao', 'oportunidades em projetos': 'projetos', 'estagio': 'estagios', 'noticia': 'noticias', 'evento': 'eventos', 'projeto': 'projetos' };
  const id = Object.hasOwn(aliases, s) ? aliases[s] : s;
  return ids.has(id) ? id : null;
}
function identificadorValido(id) {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{1,40}$/.test(id);
}
function validarPreferencias(valor) {
  if (!Array.isArray(valor) || valor.length > categorias.length || valor.some(c => !ids.has(c))) return null;
  return [...new Set(valor)];
}
function validarPublicacao(categoria, texto) {
  const id = normalizarCategoria(categoria);
  if (!id || typeof texto !== 'string' || !texto.trim() || texto.trim().length > 2000) return null;
  return { categoria: id, texto: texto.trim() };
}
function validarInscricao(s) {
  if (!s || typeof s !== 'object' || typeof s.endpoint !== 'string' || s.endpoint.length > 2048) return false;
  // Aceita apenas serviços conhecidos de push, não URLs arbitrárias fornecidas pelo cliente.
  try {
    const url = new URL(s.endpoint);
    const host = url.hostname;
    const permitido = ['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com', 'notify.windows.com', 'wns.windows.com'].some(h => host === h || host.endsWith('.' + h));
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !permitido) return false;
  } catch { return false; }
  const chave = s.keys?.p256dh;
  const auth = s.keys?.auth;
  const b64 = /^[A-Za-z0-9_-]+={0,2}$/;
  return typeof chave === 'string' && chave.length <= 100 && b64.test(chave) && Buffer.from(chave, 'base64url').length === 65 && Buffer.from(chave, 'base64url')[0] === 4 &&
    typeof auth === 'string' && auth.length <= 30 && b64.test(auth) && Buffer.from(auth, 'base64url').length === 16;
}
module.exports = { categorias, normalizarCategoria, identificadorValido, validarPreferencias, validarPublicacao, validarInscricao };
