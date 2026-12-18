require('dotenv').config({ path: require('node:path').join(__dirname, '.env') });
const { MongoClient } = require('mongodb');
const webpush = require('web-push');
const { criarApp } = require('./src/api');

async function iniciar() {
  const { MONGODB_URI, MONGODB_DB, ADMIN_TOKEN, VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY } = process.env;
  const port = Number(process.env.PORT || 5000);
  if (!MONGODB_URI || !MONGODB_DB || !ADMIN_TOKEN || !VAPID_SUBJECT || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) throw new Error('Configuração incompleta. Execute npm run setup e confira .env.');
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    const db = client.db(MONGODB_DB);
    await db.command({ ping: 1 });
    // Cria coleções e índices na primeira execução, sem apagar dados existentes.
    await db.collection('estudantes').createIndex({ categorias: 1 });
    await db.collection('publicacoes').createIndex({ categoria: 1, criadoEm: -1 });
    await db.collection('inscricoes').createIndex({ estudanteId: 1 });
    const app = criarApp(db, webpush, { adminToken: ADMIN_TOKEN, publicKey: VAPID_PUBLIC_KEY });
    const server = app.listen(port, '0.0.0.0', () => console.log(`MongoDB conectado. Mural disponível em http://localhost:${port}`));
    server.on('error', async err => { console.error(err.message); await client.close(); process.exitCode = 1; });
    const encerrar = () => server.close(async () => { await client.close(); process.exit(0); });
    process.once('SIGINT', encerrar);
    process.once('SIGTERM', encerrar);
  } catch (erro) { await client.close(); throw erro; }
}
iniciar().catch(erro => { console.error('Não foi possível iniciar:', erro.message); process.exitCode = 1; });
