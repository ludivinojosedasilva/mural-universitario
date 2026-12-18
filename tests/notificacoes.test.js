const test = require('node:test');
const assert = require('node:assert/strict');
const { notificarInteressados } = require('../src/notificacoes');
function simular() {
  const estudantes = [{_id:'a',categorias:['moradia']},{_id:'b',categorias:['eventos']},{_id:'c',categorias:['moradia','eventos']}];
  const inscricoes = [{_id:'1',estudanteId:'a',subscription:{endpoint:'a1'}},{_id:'2',estudanteId:'b',subscription:{endpoint:'b1'}},{_id:'3',estudanteId:'c',subscription:{endpoint:'c1'}},{_id:'4',estudanteId:'c',subscription:{endpoint:'c2'}}];
  const enviadas = [], removidas = [];
  const db = { collection(nome) { return nome==='estudantes' ? {find(f){return {toArray:async()=>estudantes.filter(e=>e.categorias.includes(f.categorias))}}} : {find(f){return {toArray:async()=>inscricoes.filter(i=>f.estudanteId.$in.includes(i.estudanteId))}},deleteOne:async f=>removidas.push(f._id)}; } };
  const webpush = { sendNotification:async(s,p)=>{ enviadas.push({endpoint:s.endpoint,payload:JSON.parse(p)}); if(s.endpoint==='c2')throw Object.assign(new Error('expirada'),{statusCode:410}); } };
  return {db,webpush,enviadas,removidas};
}
test('notifica somente interessados, contabiliza sucesso e remove inscrição expirada', async()=>{
  const s=simular(); const r=await notificarInteressados(s.db,s.webpush,{_id:'p1',categoria:'moradia',texto:'Apartamento disponível'});
  assert.deepEqual(s.enviadas.map(e=>e.endpoint).sort(),['a1','c1','c2']);
  assert.equal(s.enviadas[0].payload.texto,'Apartamento disponível');
  assert.deepEqual(r,{estudantesInteressados:2,inscricoes:3,enviadas:2,expiradas:1,falhas:0});
  assert.deepEqual(s.removidas,['4']);
});
test('sem interessados, não envia notificações',async()=>{
  const s=simular(); const r=await notificarInteressados(s.db,s.webpush,{_id:'p2',categoria:'projetos',texto:'Projeto'});
  assert.equal(r.estudantesInteressados,0); assert.equal(s.enviadas.length,0);
});
