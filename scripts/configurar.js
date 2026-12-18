// Gera chaves uma única vez. Nunca coloque .env em um repositório público.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const webpush = require('web-push');
const dotenv = require('dotenv');
const arquivo = path.join(__dirname, '..', '.env');
if (fs.existsSync(arquivo)) {
  const dados = dotenv.parse(fs.readFileSync(arquivo));
  if (dados.ADMIN_TOKEN && dados.VAPID_PUBLIC_KEY && dados.VAPID_PRIVATE_KEY) {
    console.log('.env já configurado. Chaves preservadas.');
    process.exit(0);
  }
  console.error('.env existe, mas está incompleto. Faça backup, renomeie-o e execute npm run setup novamente.');
  process.exit(1);
}
const chaves = webpush.generateVAPIDKeys();
const modelo = fs.readFileSync(path.join(__dirname, '..', '.env.example'), 'utf8');
const conteudo = modelo.replace(/^ADMIN_TOKEN=$/m, 'ADMIN_TOKEN=' + crypto.randomBytes(32).toString('hex'))
  .replace(/^VAPID_PUBLIC_KEY=$/m, 'VAPID_PUBLIC_KEY=' + chaves.publicKey)
  .replace(/^VAPID_PRIVATE_KEY=$/m, 'VAPID_PRIVATE_KEY=' + chaves.privateKey);
fs.writeFileSync(arquivo, conteudo, { flag: 'wx', mode: 0o600 });
console.log('.env criado. Edite VAPID_SUBJECT com seu e-mail e confira a conexão do MongoDB.');
