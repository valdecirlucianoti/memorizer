# 🧠 MEMORIZADOR

<p align="center">
  <img src="./assets/imagem_animada.gif" alt="Demonstração do Memorizador" width="700">
</p>

<p align="center">
  Plataforma de estudos baseada em métodos de memorização ativa, com flashcards, jogos de palavras, pontuação e ranking.
</p>

---

## Sobre o projeto

O **Memorizador** é uma aplicação web desenvolvida para facilitar e enriquecer a retenção de informações por meio de **ciclos de aprendizado**.

O projeto surgiu da aplicação de um método pessoal de ensino, com o objetivo de tornar o estudo mais **dinâmico, mensurável e eficiente**. A plataforma reúne diferentes formatos de memorização ativa em um só lugar.

A aplicação utiliza autenticação de usuários, controle de acesso por perfis e persistência de dados em banco de dados relacional. Sua arquitetura foi estruturada para permitir a evolução e a inclusão de novos métodos de estudo.

O projeto também conta com mecanismos de proteção de sessões, validação de requisições e uma estrutura de migrações para facilitar a manutenção do banco de dados.

## Funcionalidades

### Usuários e segurança
- [x] Cadastro e login de usuários.
- [x] Criptografia de senhas com bcrypt.
- [x] Controle de acesso baseado em perfis (Free, VIP1, VIP2 e Admin).
- [x] Gerenciamento de sessões com express-session.
- [x] Regeneração da sessão após autenticação.
- [x] Proteção CSRF em formulários e requisições protegidas.
- [x] Cookies de sessão com configurações de segurança.
- [x] Limitação de tentativas de login e cadastro.
- [x] Cabeçalhos de segurança com Helmet.
- [x] Política de segurança de conteúdo (CSP).

### Estudos e aprendizagem
- [x] Criação, edição e exclusão de decks (baralhos).
- [x] Criação de flashcards individualmente ou em lote (texto/CSV).
- [x] Sessão de estudo com flashcards (virar, avaliar e revisar).
- [x] Sistema de pontuação e níveis.
- [x] Ranking semanal, mensal e geral.
- [x] Sequência de dias estudados (streak).
- [x] Meta diária de pontos.
- [x] Catálogo de métodos de aprendizagem.
- [ ] Validação completa de palavras por dicionário.
- [ ] Persistência das partidas do jogo de palavras.
- [ ] Expansão para novos métodos de estudo.

### Banco de dados e infraestrutura
- [x] Integração com PostgreSQL.
- [x] Armazenamento de sessões no PostgreSQL.
- [x] Estrutura de migrações do banco de dados.
- [x] Registro da estrutura inicial existente.
- [x] Execução automatizada de seeds.
- [x] Seeds preparados para execução idempotente.
- [x] Configuração por variáveis de ambiente.
- [x] Preparação para acesso externo via Cloudflare Tunnel.

## Tecnologias utilizadas

| Tecnologia | Aplicação |
|---|---|
| Node.js | Ambiente de execução |
| Express | Framework backend |
| EJS | Templates da aplicação |
| JavaScript | Lógica frontend e backend |
| HTML5 | Estrutura das páginas |
| CSS3 | Estilização |
| Bootstrap 5 | Componentes e layout |
| PostgreSQL | Banco de dados relacional |
| node-postgres (pg) | Conexão com PostgreSQL |
| bcryptjs | Criptografia de senhas |
| express-session | Gerenciamento de sessões |
| connect-pg-simple | Armazenamento de sessões no PostgreSQL |
| csrf-sync | Proteção contra CSRF |
| Helmet | Cabeçalhos de segurança |
| express-rate-limit | Limitação de requisições |
| dotenv | Gerenciamento de variáveis de ambiente |
| Cloudflare Tunnel | Exposição da aplicação à internet |
| Git e GitHub | Versionamento do código |

## Níveis de acesso

A aplicação possui diferentes níveis de permissão:

| Perfil | Descrição |
|---|---|
| Free | Acesso básico à plataforma. |
| VIP 1 | Acesso a métodos de estudo adicionais. |
| VIP 2 | Acesso a métodos avançados e recursos exclusivos. |
| Admin | Acesso administrativo e permissões globais. |

As permissões são controladas por meio do cadastro de perfis no banco de dados.

## Estrutura do banco de dados

O projeto utiliza PostgreSQL para armazenar os dados da aplicação.

Entre as tabelas atualmente existentes:

- `users` — usuários cadastrados, com pontuação e meta diária.
- `perfis` — perfis de acesso e permissões.
- `study_items` — tabela unificada que armazena decks e flashcards.
- `learning_methods` — catálogo de métodos de estudo disponíveis.
- `study_sessions` — sessões de estudo realizadas pelos usuários.
- `events` — registros de eventos e pontuação.
- `user_sessions` — sessões de autenticação dos usuários.

A tabela `study_items` utiliza o padrão de **tabela única + JSONB**, permitindo flexibilidade para adicionar novos tipos de itens de estudo, como flashcards, quizzes e mapas mentais, sem exigir uma tabela específica para cada tipo.

### Migrações do banco de dados

O projeto possui uma estrutura de migrações para organizar a evolução do banco de dados.

Arquivos principais:

- `database/migrations/001_initial_schema.sql` — estrutura inicial do banco.
- `database/seeds/001_learning_methods.sql` — dados iniciais dos métodos de aprendizagem.
- `database/seeds/002_perfis.sql` — dados iniciais dos perfis de acesso.
- `database/migrate.js` — executor das migrações e seeds.

O processo reconhece uma estrutura já existente, evitando recriar tabelas desnecessariamente, e utiliza transações para aplicar as alterações.

## Como executar localmente

### Pré-requisitos

- Node.js e NPM.
- PostgreSQL instalado e em execução.
- Git.
- Visual Studio Code (opcional).

### 1. Clonar o repositório

```bash
git clone https://github.com/valdecirlucianoti/memorizer.git
cd memorizer
```

### 2. Instalar as dependências

```bash
npm install
```

### 3. Configurar as variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto, utilizando o `.env.example` como referência, caso esteja disponível.

Exemplo:

```env
NODE_ENV=development
PORT=3000

DATABASE_URL=postgresql://usuario:senha@localhost:5432/memorizer

SESSION_SECRET=coloque_aqui_uma_chave_aleatoria_com_pelo_menos_64_caracteres

PSQL_PATH=C:/Program Files/PostgreSQL/18/bin/psql.exe
```

**Importante:**
- Ajuste os dados de conexão conforme sua instalação do PostgreSQL.
- Configure o caminho de `PSQL_PATH` de acordo com a versão e instalação do PostgreSQL.
- Utilize uma chave aleatória e segura para `SESSION_SECRET`.
- Nunca compartilhe ou envie o arquivo `.env` para o GitHub.
- O arquivo `.env` deve permanecer no `.gitignore`.

### 4. Preparar o banco de dados

Com o PostgreSQL instalado, crie o banco de dados `memorizer` e execute:

```bash
npm run migrate
```

O comando executa o processo de preparação do banco, registra a estrutura inicial quando necessário e aplica os seeds.

### 5. Iniciar a aplicação

Para executar em ambiente de desenvolvimento:

```bash
npm run dev
```

Ou, para iniciar normalmente:

```bash
npm start
```

A aplicação ficará disponível em:

```text
http://localhost:3000
```

## Acesso externo com Cloudflare Tunnel

O projeto pode ser disponibilizado temporariamente na internet utilizando o **Cloudflare Tunnel**, sem necessidade de configurar redirecionamento de portas no roteador.

Com o servidor local em execução na porta 3000, abra outro terminal e execute:

```bash
cloudflared tunnel --url http://localhost:3000
```

O Cloudflare fornecerá um endereço público temporário, geralmente no formato:

```text
https://nome-aleatorio.trycloudflare.com
```

**Observações:**
- O terminal do Cloudflare Tunnel deve permanecer aberto.
- O servidor Node.js também precisa continuar em execução.
- O endereço Quick Tunnel é temporário e pode mudar quando o túnel for reiniciado.
- Para um endereço permanente e personalizado, é necessário configurar um domínio próprio com um Named Tunnel.
- A disponibilização externa exige atenção especial à segurança da aplicação e do banco de dados.

## Segurança

O projeto possui mecanismos de proteção implementados para reduzir riscos comuns em aplicações web:

- Criptografia de senhas.
- Proteção CSRF.
- Gerenciamento seguro de sessões.
- Regeneração de sessão após autenticação.
- Cookies HTTP-only e SameSite.
- Cookies Secure em ambiente de produção.
- Cabeçalhos HTTP de segurança com Helmet.
- Política CSP.
- Limitação de tentativas de autenticação.
- Controle de acesso por perfil.
- Consultas parametrizadas ao PostgreSQL.

A segurança continua sendo aprimorada conforme novas funcionalidades são desenvolvidas.

## Versionamento

O projeto utiliza Git para controle de versão e GitHub para hospedagem do código-fonte.

Repositório:

[https://github.com/valdecirlucianoti/memorizer](https://github.com/valdecirlucianoti/memorizer)

## Próximos passos

- [ ] Concluir a validação do jogo de palavras.
- [ ] Implementar persistência das partidas.
- [ ] Reforçar a validação de eventos e pontuação no backend.
- [ ] Implementar controle de requisições para os recursos de áudio.
- [ ] Expandir os métodos de aprendizagem.
- [ ] Aprimorar a experiência em dispositivos móveis.
- [ ] Evoluir a infraestrutura para disponibilização pública permanente.

---

<p align="center">
  Desenvolvido com dedicação para tornar o aprendizado mais dinâmico e eficiente. 🧠
</p>