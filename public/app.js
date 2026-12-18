// Cliente PWA: fetch comunica a interface com a API REST.
const $ = id => document.getElementById(id);
let estudante = null;
let categorias = [];
let registroSW = null;
let promptInstalacao = null;
let ocupado = false;

async function api(rota, metodo = 'GET', dados) {
  const opcoes = { method: metodo, cache: 'no-store' };
  if (dados !== undefined) { opcoes.headers = { 'Content-Type': 'application/json' }; opcoes.body = JSON.stringify(dados); }
  const resposta = await fetch('/api' + rota, opcoes);
  const json = await resposta.json();
  if (!resposta.ok) throw new Error(json.erro || 'Falha na comunicação com o servidor.');
  return json;
}
function mensagem(texto, erro = false) {
  $('mensagem').textContent = texto;
  $('mensagem').classList.toggle('erro', erro);
  $('mensagem').hidden = !texto;
}
function erroAmigavel(erro) { return erro instanceof TypeError ? 'Não foi possível acessar o servidor. Verifique a conexão.' : erro.message; }
async function executar(acao) {
  if (ocupado) return;
  ocupado = true;
  document.querySelectorAll('button').forEach(b => b.disabled = true);
  try { await acao(); } catch (erro) { mensagem(erroAmigavel(erro), true); }
  finally { ocupado = false; document.querySelectorAll('button').forEach(b => b.disabled = false); }
}
function rotaEstudante() { return '/estudantes/' + encodeURIComponent(estudante.identificador); }
function selecionadas() { return [...document.querySelectorAll('#categorias input:checked')].map(i => i.value); }
function atualizarContagem() { $('total-categorias').textContent = `${selecionadas().length} de ${categorias.length}`; }
function renderizarCategorias() {
  const campo = $('categorias');
  campo.querySelectorAll('label').forEach(el => el.remove());
  for (const c of categorias) {
    const label = document.createElement('label'); label.className = 'categoria';
    const input = document.createElement('input'); input.type = 'checkbox'; input.value = c.id;
    input.checked = estudante.categorias.includes(c.id);
    input.addEventListener('change', atualizarContagem);
    const nome = document.createElement('span'); nome.textContent = c.nome;
    label.append(input, nome); campo.append(label);
  }
  atualizarContagem();
}
function vazio(texto) { const el = document.createElement('div'); el.className = 'vazio'; el.textContent = texto; $('lista-publicacoes').replaceChildren(el); }
async function carregarPublicacoes() {
  if (!estudante) return;
  const lista = await api(rotaEstudante() + '/publicacoes');
  $('resumo-feed').textContent = `${lista.length} publicação(ões) nas suas categorias salvas.`;
  if (!lista.length) { vazio(estudante.categorias.length ? 'Ainda não há publicações para suas categorias.' : 'Selecione e salve ao menos uma categoria para visualizar publicações.'); return; }
  const elementos = lista.map(p => {
    const artigo = document.createElement('article'); artigo.className = 'publicacao';
    const topo = document.createElement('header');
    const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = categorias.find(c => c.id === p.categoria)?.nome || p.categoria;
    const data = document.createElement('time'); data.dateTime = p.criadoEm; data.textContent = new Date(p.criadoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    const texto = document.createElement('p'); texto.textContent = p.texto; // Evita injetar HTML de publicações.
    topo.append(tag, data); artigo.append(topo, texto); return artigo;
  });
  $('lista-publicacoes').replaceChildren(...elementos);
}
async function entrar(id) {
  categorias = await api('/categorias');
  estudante = await api('/estudantes', 'POST', { identificador: id });
  localStorage.setItem('mural-estudante', estudante.identificador);
  $('estudante-atual').textContent = estudante.identificador;
  $('identificacao').hidden = true; $('area-estudante').hidden = false;
  renderizarCategorias(); vazio('Carregando publicações…');
  await carregarPublicacoes();
  try { await sincronizarPush(); } catch (erro) { estadoPush(false, 'Não foi possível verificar as notificações: ' + erroAmigavel(erro)); }
}
function estadoPush(ativo, texto) {
  $('status-push').textContent = texto;
  $('ativar-push').hidden = ativo;
  $('desativar-push').hidden = !ativo;
}
function suportaPush() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && window.isSecureContext; }
async function obterRegistro() {
  if (!suportaPush()) throw new Error('Push indisponível. Use HTTPS (ngrok) ou localhost e um navegador compatível.');
  if (!registroSW) registroSW = await navigator.serviceWorker.register('/sw.js');
  return navigator.serviceWorker.ready;
}
function converterChave(chave) {
  const base = (chave + '='.repeat((4 - chave.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base), c => c.charCodeAt(0));
}
async function sincronizarPush() {
  if (!suportaPush()) { estadoPush(false, 'Use o app em HTTPS e um navegador compatível. No iPhone, instale na tela de início primeiro.'); return; }
  const reg = await obterRegistro();
  const s = await reg.pushManager.getSubscription();
  if (s && Notification.permission === 'granted') {
    const { chave } = await api('/push/chave-publica');
    const atual = s.options.applicationServerKey;
    const nova = converterChave(chave);
    if (atual && (atual.byteLength !== nova.length || new Uint8Array(atual).some((v,i) => v !== nova[i]))) {
      estadoPush(false, 'As chaves do servidor mudaram. Ative as notificações novamente.'); return;
    }
    await api(rotaEstudante() + '/inscricoes', 'POST', { subscription: s.toJSON() });
    estadoPush(true, 'Notificações ativas neste dispositivo.');
  } else estadoPush(false, Notification.permission === 'denied' ? 'Permissão bloqueada. Altere nas configurações do navegador.' : 'Ative as notificações para receber as novidades.');
}
async function ativarPush() {
  if (!suportaPush()) throw new Error('Use HTTPS ou localhost, com navegador compatível com push.');
  // O pedido de permissão ocorre após o clique do usuário.
  const permissao = await Notification.requestPermission();
  if (permissao !== 'granted') throw new Error('Permissão não concedida. Você pode continuar usando o mural.');
  const reg = await obterRegistro();
  const { chave } = await api('/push/chave-publica');
  let s = await reg.pushManager.getSubscription();
  if (s) {
    const atual = s.options.applicationServerKey;
    const nova = converterChave(chave);
    if (atual && (atual.byteLength !== nova.length || new Uint8Array(atual).some((v,i) => v !== nova[i]))) {
      await api(rotaEstudante() + '/inscricoes', 'DELETE', { endpoint: s.endpoint });
      await s.unsubscribe(); s = null;
    }
  }
  if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: converterChave(chave) });
  await api(rotaEstudante() + '/inscricoes', 'POST', { subscription: s.toJSON() });
  estadoPush(true, 'Notificações ativas neste dispositivo.'); mensagem('Notificações ativadas.');
}
async function desativarPush() {
  if (suportaPush()) {
    const reg = await obterRegistro(); const s = await reg.pushManager.getSubscription();
    if (s) { await api(rotaEstudante() + '/inscricoes', 'DELETE', { endpoint: s.endpoint }); await s.unsubscribe(); }
  }
  estadoPush(false, 'Notificações desativadas neste dispositivo.');
}
$('form-identificacao').addEventListener('submit', e => { e.preventDefault(); executar(async () => { await entrar($('identificador').value.trim()); mensagem('Identificação realizada.'); }); });
$('form-preferencias').addEventListener('submit', e => { e.preventDefault(); executar(async () => { const r = await api(rotaEstudante() + '/preferencias', 'PUT', { categorias: selecionadas() }); estudante.categorias = r.categorias; renderizarCategorias(); await carregarPublicacoes(); mensagem('Preferências salvas no servidor.'); }); });
$('ativar-push').addEventListener('click', () => executar(ativarPush));
$('desativar-push').addEventListener('click', () => executar(async () => { await desativarPush(); mensagem('Notificações desativadas.'); }));
$('atualizar').addEventListener('click', () => executar(async () => { await carregarPublicacoes(); mensagem('Mural atualizado.'); }));
$('sair').addEventListener('click', () => executar(async () => {
  if (suportaPush()) await desativarPush();
  localStorage.removeItem('mural-estudante'); estudante = null;
  $('area-estudante').hidden = true; $('identificacao').hidden = false; $('identificador').value = ''; mensagem('Identificação encerrada neste dispositivo.');
}));
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptInstalacao = e; $('instalar').hidden = false; });
$('instalar').addEventListener('click', async () => { if (!promptInstalacao) return; await promptInstalacao.prompt(); promptInstalacao = null; $('instalar').hidden = true; });
window.addEventListener('appinstalled', () => { $('instalar').hidden = true; });
// Quando o usuário retorna ao app, consulta novamente o servidor.
document.addEventListener('visibilitychange', () => { if (!document.hidden && estudante && !ocupado) executar(carregarPublicacoes); });
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').then(r => { registroSW = r; }).catch(e => console.warn('Service worker:', e.message));
  navigator.serviceWorker.addEventListener('message', e => { if (e.data?.tipo === 'nova-publicacao' && estudante && !ocupado) executar(carregarPublicacoes); });
}
const salvo = localStorage.getItem('mural-estudante');
if (salvo) { $('identificador').value = salvo; executar(() => entrar(salvo)); }
