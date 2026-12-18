# Estudo e apresentação — T3

## Fluxo principal

1. O estudante informa o identificador. `app.js` envia POST à API, que cria ou recupera o documento de `estudantes`.
2. A interface carrega as sete categorias e monta os checkboxes. Ao salvar, envia PUT com as categorias para MongoDB.
3. O feed é filtrado pelo servidor usando `$in`. Nenhuma publicação de outra categoria deve aparecer.
4. O estudante concede permissão de notificações. O service worker é registrado, `pushManager.subscribe` cria uma inscrição usando a chave pública VAPID, e a API salva endpoint e chaves no MongoDB.
5. O administrador executa `node linhaComando.js moradia "Texto"`. `process.argv` captura os argumentos, `fetch` envia POST à rota administrativa. O token não é exposto no frontend.
6. O servidor valida os dados, salva a publicação e seleciona estudantes cujo array de categorias inclui `moradia`. Busca os endpoints correspondentes e usa `web-push` para enviar a notificação.
7. O service worker recebe o evento `push` mesmo com a página fechada, sujeito ao suporte e às permissões do dispositivo. `showNotification` exibe o aviso. Ao tocar, `notificationclick` abre ou focaliza o mural. O texto completo vem da API.

## O que revisar no código

| Arquivo | Conceitos a explicar |
|---|---|
| `servidor.js` | Express, MongoClient, configuração e índices |
| `src/api.js` | GET, POST, PUT, DELETE, status HTTP, JSON e filtros |
| `src/regras.js` | validação e normalização das categorias |
| `linhaComando.js` | `process.argv`, `fetch`, método POST e tratamento da resposta |
| `src/notificacoes.js` | consulta aos interessados, envio por inscrição, remoção de endpoint expirado |
| `public/app.js` | DOM, eventos, async/await, fetch, PushManager, localStorage |
| `public/sw.js` | service worker, cache, push e notificationclick |
| `manifest.webmanifest` | nome, ícones, start_url e display standalone |

## Perguntas possíveis

- Qual a diferença entre PWA e site comum? Uma PWA usa recursos web como manifest e service worker para instalação, comportamento semelhante a aplicativo e funcionalidades como push.
- O que a API REST faz? Disponibiliza rotas HTTP para comunicação da PWA e do terminal com o servidor.
- Por que usar MongoDB? Permite persistir documentos, inclusive arrays de categorias e objetos de inscrição.
- O que faz `process.argv`? É um array de argumentos da execução do Node; índice 2 é a categoria e o restante é o texto.
- Quem envia a notificação? O servidor, após cadastrar a publicação e selecionar os destinatários. O terminal apenas solicita o cadastro.
- Qual a diferença entre chave pública e privada VAPID? A pública é usada pelo navegador na inscrição; a privada autentica o servidor perante o serviço de push e não deve sair do backend.
- Por que o ngrok? Cria um endereço HTTPS acessível pelo smartphone, encaminhando as requisições para o servidor local.
- Se uma publicação falhar no push, ela se perde? Não, o documento já foi gravado; aparece no feed quando consultado.
- Existe login com senha? Não, o professor permite identificação simplificada. Isso não seria suficiente para uma aplicação pública real.

## Checklist de demonstração (marcar somente após testar)

- [ ] Servidor Node.js inicia com MongoDB conectado.
- [ ] URL HTTPS ngrok abre no smartphone.
- [ ] PWA instalada e aberta a partir da tela inicial.
- [ ] Estudante fictício identificado.
- [ ] Categorias marcadas e salvas; comprovar no Compass (`estudantes`).
- [ ] Notificações permitidas e inscrição registrada (`inscricoes`).
- [ ] Publicação cadastrada com o terminal; comprovar no Compass (`publicacoes`).
- [ ] Terminal indica interessado e inscrição, sem falha de envio.
- [ ] Notificação recebida no smartphone.
- [ ] Ao tocar na notificação, publicação completa aparece.
- [ ] Publicação de categoria não selecionada não aparece e não notifica esse estudante.
- [ ] Preferências continuam salvas após recarregar a página.

Prazo original do enunciado: 07/12/2026. Confirme com o professor a autorização de apresentação posterior, se necessária.
