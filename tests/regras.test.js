const test = require('node:test');
const assert = require('node:assert/strict');
const { categorias, normalizarCategoria, identificadorValido, validarPreferencias, validarPublicacao, validarInscricao } = require('../src/regras');
test('sete categorias previstas no enunciado', () => assert.equal(categorias.length, 7));
test('normalização de categoria no terminal', () => {
  assert.equal(normalizarCategoria('Estágios'), 'estagios');
  assert.equal(normalizarCategoria('itens para doação'), 'doacao');
  assert.equal(normalizarCategoria('oportunidades em projetos'), 'projetos');
  assert.equal(normalizarCategoria('inexistente'), null);
});
test('validação do identificador', () => {
  assert.equal(identificadorValido('aluno01'), true);
  assert.equal(identificadorValido('../aluno'), false);
  assert.equal(identificadorValido(''), false);
});
test('preferências vazias, válidas, duplicadas e inválidas', () => {
  assert.deepEqual(validarPreferencias([]), []);
  assert.deepEqual(validarPreferencias(['moradia','moradia','eventos']), ['moradia','eventos']);
  assert.equal(validarPreferencias(['futebol']), null);
  assert.equal(validarPreferencias('moradia'), null);
});
test('validação da publicação', () => {
  assert.deepEqual(validarPublicacao('notícias','  Texto  '), { categoria:'noticias', texto:'Texto' });
  assert.equal(validarPublicacao('moradia','   '), null);
  assert.equal(validarPublicacao('moradia','x'.repeat(2001)), null);
  assert.equal(validarPublicacao('inválida','Texto'), null);
});
test('inscrição de push válida e bloqueio de endpoint arbitrário', () => {
  const s = { endpoint:'https://fcm.googleapis.com/fcm/send/exemplo', keys:{p256dh:Buffer.concat([Buffer.from([4]),Buffer.alloc(64)]).toString('base64url'), auth:Buffer.alloc(16).toString('base64url')} };
  assert.equal(validarInscricao(s), true);
  assert.equal(validarInscricao({...s,endpoint:'https://fcm.googleapis.com.evil.example/x'}), false);
  assert.equal(validarInscricao({...s,endpoint:'http://127.0.0.1/x'}), false);
  assert.equal(validarInscricao({...s,keys:{p256dh:'aaa',auth:'abc'}}), false);
});
