#!/usr/bin/env node
require('dotenv').config({ path: require('node:path').join(__dirname, '.env') });
const { categorias, validarPublicacao } = require('./src/regras');

async function main() {
  // process.argv[2] = categoria; process.argv[3] = texto entre aspas.
  const [, , categoria, ...partes] = process.argv;
  const dados = validarPublicacao(categoria, partes.join(' '));
  if (!dados) {
    console.log('Uso: node linhaComando.js <categoria> "Texto da publicação"');
    console.log('Categorias: ' + categorias.map(c => c.id).join(', '));
    process.exitCode = 1; return;
  }
  if (!process.env.ADMIN_TOKEN) throw new Error('Execute npm run setup antes de publicar.');
  const base = (process.env.API_URL || 'http://localhost:5000').replace(/\/$/, '');
  const resposta = await fetch(base + '/api/admin/publicacoes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.ADMIN_TOKEN },
    body: JSON.stringify(dados)
  });
  const r = await resposta.json();
  if (!resposta.ok) throw new Error(r.erro || `HTTP ${resposta.status}`);
  console.log('Publicação cadastrada no MongoDB:', r.publicacao._id);
  console.log('Categoria:', r.publicacao.categoria, '\nTexto:', r.publicacao.texto);
  if (r.notificacoes.erro) { console.warn(r.notificacoes.erro); process.exitCode = 2; }
  else {
    console.log('Estudantes interessados:', r.notificacoes.estudantesInteressados);
    console.log('Dispositivos inscritos:', r.notificacoes.inscricoes);
    console.log('Push aceitos pelo serviço:', r.notificacoes.enviadas);
    console.log('Inscrições expiradas:', r.notificacoes.expiradas);
    console.log('Falhas de envio:', r.notificacoes.falhas);
    if (r.notificacoes.falhas) process.exitCode = 2;
  }
}
main().catch(err => { console.error('Erro:', err.message, '\nConfira o servidor e o arquivo .env.'); process.exitCode = 1; });
