const { categorias } = require('./regras');

// O servidor, não o terminal, seleciona os estudantes e envia o push.
async function notificarInteressados(db, webpush, publicacao) {
  const estudantes = await db.collection('estudantes').find({ categorias: publicacao.categoria }, { projection: { _id: 1 } }).toArray();
  const resultado = { estudantesInteressados: estudantes.length, inscricoes: 0, enviadas: 0, expiradas: 0, falhas: 0 };
  if (!estudantes.length) return resultado;
  const inscricoes = db.collection('inscricoes');
  const destinos = await inscricoes.find({ estudanteId: { $in: estudantes.map(e => e._id) } }).toArray();
  resultado.inscricoes = destinos.length;
  const categoria = categorias.find(c => c.id === publicacao.categoria).nome;
  const payload = JSON.stringify({
    titulo: 'Nova publicação: ' + categoria,
    texto: Array.from(publicacao.texto).slice(0, 160).join(''),
    id: String(publicacao._id),
    url: '/'
  });
  // Limita a concorrência para evitar disparos excessivos.
  for (let i = 0; i < destinos.length; i += 10) {
    await Promise.all(destinos.slice(i, i + 10).map(async d => {
      try {
        await webpush.sendNotification(d.subscription, payload, { TTL: 3600, timeout: 10000 });
        resultado.enviadas++;
      } catch (erro) {
        if ([404, 410].includes(erro.statusCode)) {
          try {
            await inscricoes.deleteOne({ _id: d._id, updatedAt: d.updatedAt });
            resultado.expiradas++;
          } catch { resultado.falhas++; }
        } else {
          resultado.falhas++;
          console.warn('Falha push:', erro.statusCode || erro.code || 'erro de envio');
        }
      }
    }));
  }
  return resultado;
}
module.exports = { notificarInteressados };
