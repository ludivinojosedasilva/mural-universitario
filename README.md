# Mural Universitário — T3 de Programação Web

Alternativa A: PWA de publicações universitárias, com preferências por categoria, API REST em Node.js/Express, MongoDB e Web Push. O administrador publica exclusivamente pelo terminal. Projeto didático, sem autenticação completa de estudantes, conforme o enunciado.

## 1. Configuração no Windows

1. Extraia o ZIP em uma pasta, por exemplo `C:\Projetos\MuralUniversitario`.
2. Instale Node.js LTS (versão 22 ou superior), MongoDB Community Server e MongoDB Compass, se ainda não os possuir. Instale o MongoDB como serviço do Windows. Use VS Code para abrir a pasta que contém `package.json`.
3. Abra um terminal CMD no VS Code e execute:

```cmd
node -v
npm -v
sc query MongoDB
npm install
npm run setup
```

Se o MongoDB estiver parado, execute `net start MongoDB` em um CMD aberto como administrador. Se não houver serviço, configure a instalação antes de continuar. O Compass é opcional, mas facilita a apresentação. Conecte-o em `mongodb://127.0.0.1:27017`.

O comando `npm run setup` cria `.env` a partir do modelo `.env.example`, gera duas chaves VAPID e um token administrativo aleatório. Não compartilhe esse arquivo. Edite `VAPID_SUBJECT=mailto:estudante@example.com` substituindo o e-mail de exemplo pelo seu e-mail de contato. Se necessário, altere a URI do MongoDB. Mantenha as chaves para que as inscrições já existentes continuem funcionando.

## 2. Executar

No terminal 1, dentro da pasta do projeto:

```cmd
npm start
```

Abra `http://localhost:5000` no Chrome. O endereço `http://localhost:5000/api/saude` deverá responder `{"status":"ok","banco":"MongoDB"}`. O banco `mural_universitario` e suas três coleções são preparados automaticamente. Não é necessário criar manualmente um esquema SQL.

Na interface, informe um identificador fictício como `aluno01`, marque Moradia e Estágios, salve as preferências e, se desejar testar push no navegador, clique em Ativar notificações e permita a solicitação.

No terminal 2, na mesma pasta (mantenha o servidor aberto):

```cmd
node linhaComando.js moradia "Aluga-se apartamento próximo à universidade."
node linhaComando.js estagios "Vaga de estágio em desenvolvimento web."
node linhaComando.js eventos "Semana acadêmica de tecnologia."
```

Use aspas duplas no CMD. Categorias aceitas: `moradia`, `doacao`, `noticias`, `eventos`, `estagios`, `projetos`, `outros`. Os nomes completos também são aceitos quando entre aspas. O terminal mostra o ID da publicação, quantidade de interessados, dispositivos inscritos e resultado de envio. Uma publicação pode ser cadastrada mesmo sem assinaturas push.

## 3. Testar no smartphone usando ngrok

Instale o ngrok pelo site oficial https://ngrok.com/download e configure o authtoken da sua conta, seguindo as instruções do painel. Não compartilhe o authtoken. No terminal 3:

```cmd
ngrok http 5000
```

Abra o endereço HTTPS exibido pelo ngrok no smartphone. Se houver tela de aviso do túnel, prossiga para a página. No Android/Chrome, use Instalar app ou o menu do navegador para adicionar à tela inicial. No iPhone, use Safari, Compartilhar e Adicionar à Tela de Início; abra o app instalado (Web Push no iOS/iPadOS 16.4 ou posterior, sujeito à compatibilidade do dispositivo).

Entre com um identificador de teste, selecione e salve Moradia e ative notificações. Faça uma publicação de Moradia no terminal 2. Depois faça uma publicação de Eventos e confirme que ela não aparece nem gera uma notificação para o aluno que selecionou apenas Moradia. Toque na notificação para abrir o app e ver o texto completo. Se possível teste outro estudante num dispositivo/perfil separado, com Eventos selecionado.

**Importante:** `localhost` no celular é o próprio celular, não o computador. Use o endereço HTTPS do ngrok. Não feche os terminais do servidor e ngrok durante a demonstração. Mudança de URL do túnel significa outra origem web: poderá exigir nova instalação e ativação de push. O resultado "Push aceitos pelo serviço" não comprova recebimento físico; confira no smartphone.

## 4. Estrutura do projeto

```text
MuralUniversitario/
  package.json               Dependências e comandos npm
  .env.example               Modelo de configuração
  servidor.js                Conexão MongoDB e inicialização do servidor
  linhaComando.js            Aplicação administrativa (process.argv + fetch)
  src/
    api.js                   Rotas da API REST e persistência
    regras.js                Categorias e validação
    notificacoes.js          Seleção de destinatários e envio Web Push
  public/
    index.html               Interface do estudante
    estilo.css               Layout responsivo
    app.js                   Eventos da interface, fetch e inscrição push
    manifest.webmanifest      Metadados da PWA
    sw.js                    Service worker, cache e notificações
    icons/                   Ícones do aplicativo
  scripts/configurar.js      Geração de configuração e chaves
  tests/                     Testes unitários
  ROTEIRO_ESTUDO.md           Revisão e checklist de apresentação
```

## 5. API REST

| Método | Rota | Função |
|---|---|---|
| GET | `/api/saude` | Verifica servidor e MongoDB |
| GET | `/api/categorias` | Lista as sete categorias |
| POST | `/api/estudantes` | Cria ou recupera estudante pelo identificador |
| GET | `/api/estudantes/:id` | Consulta preferências |
| PUT | `/api/estudantes/:id/preferencias` | Salva categorias selecionadas |
| GET | `/api/estudantes/:id/publicacoes` | Lista publicações das categorias salvas |
| GET | `/api/push/chave-publica` | Consulta chave VAPID pública |
| POST | `/api/estudantes/:id/inscricoes` | Registra inscrição push do dispositivo |
| DELETE | `/api/estudantes/:id/inscricoes` | Remove inscrição push do dispositivo |
| POST | `/api/admin/publicacoes` | Valida, cadastra publicação e dispara push (token administrativo) |

Exemplos de JSON: identificação `{"identificador":"aluno01"}`, preferências `{"categorias":["moradia","estagios"]}`, publicação `{"categoria":"moradia","texto":"Apartamento disponível"}`. A rota administrativa requer `Authorization: Bearer <ADMIN_TOKEN>`; a ferramenta de terminal faz isso automaticamente. A chave VAPID privada fica no servidor.

## 6. Banco de dados

- `estudantes`: `_id` (identificador informado), `categorias` (array), `criadoEm`, `atualizadoEm`.
- `publicacoes`: `_id` (ObjectId MongoDB), `categoria`, `texto`, `criadoEm`.
- `inscricoes`: `_id` (endpoint único), `estudanteId`, `subscription` (endpoint e chaves do navegador), `updatedAt`.

A separação das inscrições permite vários dispositivos por estudante. A consulta MongoDB `{categorias: categoria}` seleciona documentos cujo array contém aquela categoria. O feed utiliza `$in` com as preferências salvas. Trocar estudante no mesmo dispositivo desativa a inscrição anterior; o novo estudante precisa ativá-la novamente.

## 7. Testes e problemas comuns

Execute `npm test` para testar regras e seleção de notificações usando simulações, sem MongoDB. Os testes unitários não substituem os testes reais de integração e smartphone.

- `node` não reconhecido: instale Node.js e reabra o terminal.
- `ECONNREFUSED 127.0.0.1:27017`: inicie o serviço MongoDB.
- `EADDRINUSE`: encerre o outro processo usando a porta 5000 ou ajuste `PORT` e `API_URL` no `.env` e a porta do ngrok.
- Token inválido: confira se o servidor e terminal estão na mesma pasta e usam o mesmo `.env`.
- Push sem permissão: revise as permissões de notificação do navegador e do sistema operacional; confirme HTTPS e inscrição ativa. Se as chaves VAPID forem alteradas, ative novamente. O projeto aceita endpoints de serviços push conhecidos (Chrome/FCM, Firefox/Mozilla, Apple e WNS); navegadores com outro provedor podem exigir inclusão explícita de seu domínio em `src/regras.js`.
- Se houver zero interessados, verifique as preferências salvas; se houver interessados mas zero inscritos, ative as notificações.
- Se a interface estiver desatualizada após editar arquivos, recarregue com Ctrl+F5 ou atualize o service worker pelo DevTools. Em uma nova versão do shell offline, altere o nome do cache em `sw.js`.

## 8. Limites e segurança

Projeto acadêmico demonstrativo, não pronto para publicação pública permanente. A identificação simplificada não comprova identidade e permite consultar/alterar preferências de identificadores conhecidos. Use identificadores e publicações fictícios durante a exposição via ngrok. Não coloque dados pessoais, chaves privadas ou credenciais no código. O ngrok expõe a aplicação temporariamente; encerre-o após os testes. A interface offline guarda apenas o shell, não os dados privados nem o feed; para consultar ou salvar publicações precisa de conexão. A notificação depende de permissão, serviço externo e condições do dispositivo.
