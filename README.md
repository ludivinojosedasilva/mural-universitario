# Mural Universitário

![Ícone do Mural Universitário](public/icons/icon-192.png)

Aplicação web progressiva (PWA) desenvolvida para facilitar a divulgação de informações e oportunidades na comunidade acadêmica. O estudante seleciona as categorias de seu interesse, consulta publicações personalizadas e pode receber notificações quando uma nova publicação correspondente é cadastrada.

Projeto acadêmico da disciplina de Programação Web — Alternativa A.

## Funcionalidades

- Identificação simplificada do estudante por matrícula ou identificador.
- Seleção e armazenamento das sete categorias de interesse.
- Consulta de publicações filtradas pelas preferências salvas.
- Cadastro de publicações pelo administrador via linha de comando.
- Notificações Web Push direcionadas aos estudantes interessados.
- Interface responsiva e recursos de instalação como PWA.
- Suporte a múltiplas inscrições Push por estudante.

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Node.js, Express |
| Banco de dados | MongoDB |
| Comunicação | API REST, HTTP, Fetch API e JSON |
| PWA e notificações | Web App Manifest, Service Worker, Web Push, VAPID |
| Ferramentas | npm, Git, ngrok (testes) |

## Arquitetura

```mermaid
flowchart LR
    A["Estudante / PWA"] <-->|HTTP / JSON| B["API REST / Express"]
    C["Administrador / CLI"] -->|POST| B
    B <-->|Consultas e gravações| D[("MongoDB")]
    B --> E["Serviço Web Push"]
    E --> F["Service Worker"]
    F --> G["Notificação"]
```

O servidor registra a publicação no MongoDB, consulta os estudantes interessados na categoria e envia as notificações aos dispositivos inscritos. O frontend consulta as publicações por meio da API REST; ele não acessa diretamente o banco de dados.

<!-- Adicione capturas reais aqui quando estiverem disponíveis.
## Demonstração
![Interface do mural](docs/imagens/mural.png)
![Notificação no smartphone](docs/imagens/notificacao.png)
-->

## Como executar

### Pré-requisitos

- Node.js 22 ou superior, com npm
- MongoDB Community Server em execução ou uma conexão MongoDB configurada
- Navegador compatível com Service Worker e Web Push

Clone o repositório:

```bash
git clone https://github.com/ludivinojosedasilva/mural-universitario.git
cd mural-universitario
npm install
npm run setup
```

O comando de configuração cria o arquivo `.env` com um token administrativo e o par de chaves VAPID. Confira a URI de conexão do MongoDB e substitua o e-mail de exemplo em `VAPID_SUBJECT` por um e-mail de contato. Não compartilhe o arquivo `.env` nem regenere as chaves sem necessidade.

Inicie o servidor:

```bash
npm start
```

Acesse [http://localhost:5000](http://localhost:5000). O endpoint `/api/saude` verifica a conexão com o banco.

### Cadastro de publicações

Em outro terminal, com o servidor em execução:

```bash
node linhaComando.js moradia "Apartamento disponível próximo à universidade"
node linhaComando.js estagios "Vaga de estágio em desenvolvimento web"
node linhaComando.js eventos "Semana acadêmica de tecnologia"
```

O comando envia a categoria e o texto da publicação para a API administrativa. A aplicação utiliza um token administrativo no backend.

### Testes no smartphone

Para uma demonstração temporária com HTTPS, configure o ngrok e execute em outro terminal:

```bash
ngrok http 5000
```

Abra a URL HTTPS no smartphone, identifique-se com um ID fictício, selecione e salve uma categoria e autorize as notificações. Utilize o navegador ou o aplicativo instalado para conferir a entrega. Mantenha o servidor e o túnel ativos durante a demonstração.

## Estrutura do projeto

```text
mural-universitario/
├── public/
│   ├── icons/
│   ├── index.html
│   ├── estilo.css
│   ├── app.js
│   ├── sw.js
│   └── manifest.webmanifest
├── src/
│   ├── api.js
│   ├── notificacoes.js
│   └── regras.js
├── scripts/
│   └── configurar.js
├── tests/
├── servidor.js
├── linhaComando.js
├── package.json
├── .env.example
└── README.md
```

## Banco de dados

O banco `mural_universitario` utiliza três coleções:

- `estudantes`: identificação e categorias selecionadas.
- `publicacoes`: categoria, conteúdo e data de cadastro.
- `inscricoes`: dados necessários ao envio de notificações para cada dispositivo.

## Testes e limitações

```bash
npm test
```

Os testes unitários verificam as regras de validação e a seleção de destinatários com simulações. Consulte [STATUS_TESTES.md](STATUS_TESTES.md) para conhecer os testes realizados e os que ainda precisam de validação real.

O projeto possui identificação simplificada por matrícula ou identificador, conforme o objetivo acadêmico. Não se destina à implantação pública permanente sem melhorias de autenticação, autorização e proteção de dados. O uso de notificações depende de permissão, compatibilidade e conectividade do dispositivo.

## Aprendizados

O projeto reúne conceitos de desenvolvimento web full stack, manipulação do DOM, programação assíncrona, APIs REST, banco de dados não relacional, integração entre cliente e servidor e notificações Push.

Para informações complementares sobre o código, consulte [ROTEIRO_ESTUDO.md](ROTEIRO_ESTUDO.md).
