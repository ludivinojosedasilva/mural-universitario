const express = require('express');
const crypto = require('node:crypto');
const path = require('node:path');
const { categorias, identificadorValido, validarPreferencias, validarPublicacao, validarInscricao } = require('./regras');
const { notificarInteressados } = require('./notificacoes');

function criarApp(db, webpush, config) {
  const app = express();
  const estudantes = db.collection('estudantes');
  const publicacoes = db.collection('publicacoes');
  const inscricoes = db.collection('inscricoes');
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));
  app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

  app.get('/api/saude', async (req, res) => {
    await db.command({ ping: 1 });
    res.json({ status: 'ok', banco: 'MongoDB' });
  });
  app.get('/api/categorias', (req, res) => res.json(categorias));
  app.get('/api/push/chave-publica', (req, res) => res.json({ chave: config.publicKey }));

  // A identificação simples é uma escolha explícita do enunciado: não é autenticação real.
  app.post('/api/estudantes', async (req, res) => {
    const id = req.body?.identificador;
    if (!identificadorValido(id)) return res.status(400).json({ erro: 'Identificador inválido (1 a 40 letras, números, hífen ou sublinhado).' });
    const estudante = await estudantes.findOneAndUpdate({ _id: id }, {
      $setOnInsert: { categorias: [], criadoEm: new Date() }
    }, { upsert: true, returnDocument: 'after' });
    res.json({ identificador: estudante._id, categorias: estudante.categorias });
  });
  app.param('id', (req, res, next, id) => identificadorValido(id) ? next() : res.status(400).json({ erro: 'Identificador inválido.' }));
  app.get('/api/estudantes/:id', async (req, res) => {
    const estudante = await estudantes.findOne({ _id: req.params.id });
    if (!estudante) return res.status(404).json({ erro: 'Estudante não encontrado.' });
    res.json({ identificador: estudante._id, categorias: estudante.categorias });
  });
  app.put('/api/estudantes/:id/preferencias', async (req, res) => {
    const selecionadas = validarPreferencias(req.body?.categorias);
    if (selecionadas === null) return res.status(400).json({ erro: 'Categorias inválidas.' });
    const r = await estudantes.updateOne({ _id: req.params.id }, { $set: { categorias: selecionadas, atualizadoEm: new Date() } });
    if (!r.matchedCount) return res.status(404).json({ erro: 'Estudante não encontrado.' });
    res.json({ categorias: selecionadas });
  });
  app.get('/api/estudantes/:id/publicacoes', async (req, res) => {
    const estudante = await estudantes.findOne({ _id: req.params.id });
    if (!estudante) return res.status(404).json({ erro: 'Estudante não encontrado.' });
    const lista = await publicacoes.find({ categoria: { $in: estudante.categorias } }).sort({ criadoEm: -1, _id: -1 }).toArray();
    res.json(lista);
  });
  app.post('/api/estudantes/:id/inscricoes', async (req, res) => {
    if (!await estudantes.findOne({ _id: req.params.id })) return res.status(404).json({ erro: 'Estudante não encontrado.' });
    const s = req.body?.subscription;
    if (!validarInscricao(s)) return res.status(400).json({ erro: 'Inscrição de push inválida ou serviço de push não suportado.' });
    // Um endpoint pertence a um estudante por vez. Um estudante pode ter vários dispositivos.
    await inscricoes.updateOne({ _id: s.endpoint }, { $set: {
      estudanteId: req.params.id, updatedAt: new Date(),
      subscription: { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }
    } }, { upsert: true });
    res.status(201).json({ ativa: true });
  });
  app.delete('/api/estudantes/:id/inscricoes', async (req, res) => {
    const endpoint = req.body?.endpoint;
    if (typeof endpoint !== 'string' || !endpoint || endpoint.length > 2048) return res.status(400).json({ erro: 'Endpoint inválido.' });
    await inscricoes.deleteOne({ _id: endpoint, estudanteId: req.params.id });
    res.json({ ativa: false });
  });

  // Rota exclusiva do administrador, separada das rotas utilizadas pela PWA.
  app.post('/api/admin/publicacoes', async (req, res) => {
    const recebido = Buffer.from(req.get('authorization') || '');
    const esperado = Buffer.from('Bearer ' + config.adminToken);
    if (recebido.length !== esperado.length || !crypto.timingSafeEqual(recebido, esperado)) return res.status(401).json({ erro: 'Token administrativo inválido.' });
    const dados = validarPublicacao(req.body?.categoria, req.body?.texto);
    if (!dados) return res.status(400).json({ erro: 'Informe categoria válida e texto de 1 a 2000 caracteres.' });
    const doc = { ...dados, criadoEm: new Date() };
    const { insertedId } = await publicacoes.insertOne(doc);
    const publicacao = { ...doc, _id: insertedId };
    // Mesmo se o push falhar, a publicação permanece disponível no mural.
    let notificacoes;
    try { notificacoes = await notificarInteressados(db, webpush, publicacao); }
    catch (erro) { console.error('Erro ao selecionar destinatários:', erro.message); notificacoes = { erro: 'Publicação salva; não foi possível concluir o envio de notificações.' }; }
    res.status(201).json({ publicacao, notificacoes });
  });
  app.use('/api', (req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));
  app.use(express.static(path.join(__dirname, '..', 'public'), { setHeaders(res, arquivo) {
    if (arquivo.endsWith('sw.js')) res.set('Cache-Control', 'no-cache');
  } }));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.status === 400 || err.status === 413) return res.status(err.status).json({ erro: 'JSON inválido ou requisição muito grande.' });
    console.error(err.message);
    res.status(500).json({ erro: 'Erro interno. Verifique o terminal do servidor.' });
  });
  return app;
}
module.exports = { criarApp };
