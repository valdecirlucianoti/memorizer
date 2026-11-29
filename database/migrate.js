
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const db = require('../config/database');

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');
const SEEDS_DIR = path.join(__dirname, 'seeds');

const PSQL_PATH =
  process.env.PSQL_PATH ||
  'C:/Program Files/PostgreSQL/18/bin/psql.exe';

const TABELAS_ESPERADAS = [
  'events',
  'learning_methods',
  'perfis',
  'study_items',
  'study_sessions',
  'user_sessions',
  'users'
];

function listarSql(diretorio) {
  return fs.readdirSync(diretorio)
    .filter(nome => nome.endsWith('.sql'))
    .sort();
}

function obterConexaoPsql() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL não está configurada no .env.');
  }

  const url = new URL(process.env.DATABASE_URL);

  const ambiente = { ...process.env };

  if (url.password) {
    ambiente.PGPASSWORD = decodeURIComponent(url.password);
  }

  const sslmode = url.searchParams.get('sslmode');
  if (sslmode) {
    ambiente.PGSSLMODE = sslmode;
  }

  const argumentos = [
    '--no-psqlrc',
    '--set=ON_ERROR_STOP=1',
    '--host', url.hostname,
    '--port', url.port || '5432',
    '--username', decodeURIComponent(url.username),
    '--dbname', decodeURIComponent(url.pathname.slice(1))
  ];

  return { argumentos, ambiente };
}

function executarSqlPsql(arquivo) {
  if (!fs.existsSync(PSQL_PATH)) {
    throw new Error(
      `psql não encontrado em: ${PSQL_PATH}\n` +
      'Configure PSQL_PATH no ambiente se estiver em outro local.'
    );
  }

  const { argumentos, ambiente } = obterConexaoPsql();

  const resultado = spawnSync(
    PSQL_PATH,
    [
      ...argumentos,
      '--single-transaction',
      '--file',
      arquivo
    ],
    {
      encoding: 'utf8',
      env: ambiente,
      windowsHide: true
    }
  );

  if (resultado.error) {
    throw resultado.error;
  }

  if (resultado.stdout) process.stdout.write(resultado.stdout);
  if (resultado.stderr) process.stderr.write(resultado.stderr);

  if (resultado.status !== 0) {
    throw new Error(`Falha ao executar: ${path.basename(arquivo)}`);
  }
}

async function verificarBancoExistente(client) {
  const resultado = await client.query(`
    SELECT
      ${TABELAS_ESPERADAS.map(
        tabela =>
          `to_regclass('public.${tabela}') IS NOT NULL AS ${tabela}`
      ).join(',\n      ')},
      to_regprocedure(
        'public.fn_atualiza_pontos_usuario()'
      ) IS NOT NULL AS func_pontos,
      to_regprocedure(
        'public.fn_update_timestamp()'
      ) IS NOT NULL AS func_timestamp,
      (
        SELECT COUNT(*)
        FROM pg_trigger
        WHERE NOT tgisinternal
          AND tgname IN (
            'trg_atualiza_pontos',
            'trg_study_items_updated',
            'trg_users_updated'
          )
      ) = 3 AS triggers_ok
  `);

  const dados = resultado.rows[0];

  const tabelasPresentes = TABELAS_ESPERADAS.filter(
    tabela => dados[tabela]
  );

  if (tabelasPresentes.length === 0) {
    return false;
  }

  if (tabelasPresentes.length !== TABELAS_ESPERADAS.length) {
    throw new Error(
      'O banco possui uma estrutura parcial. ' +
      'A migration inicial não será executada automaticamente. ' +
      `Tabelas encontradas: ${tabelasPresentes.join(', ')}`
    );
  }

  if (!dados.func_pontos || !dados.func_timestamp || !dados.triggers_ok) {
    throw new Error(
      'As tabelas existem, mas faltam funções ou triggers esperados. ' +
      'A migration inicial não será executada automaticamente.'
    );
  }

  return true;
}

async function main() {
  const migrations = listarSql(MIGRATIONS_DIR);
  const seeds = listarSql(SEEDS_DIR);

  if (!migrations.length) {
    throw new Error('Nenhuma migration SQL encontrada.');
  }

  const client = await db.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.schema_migrations (
        filename text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT NOW()
      )
    `);

    const aplicadas = await client.query(
      'SELECT filename FROM public.schema_migrations'
    );

    const nomesAplicados = new Set(
      aplicadas.rows.map(row => row.filename)
    );

    for (const nome of migrations) {
      if (nomesAplicados.has(nome)) {
        console.log(`Migration já aplicada: ${nome}`);
        continue;
      }

      const arquivo = path.join(MIGRATIONS_DIR, nome);

      if (nome === '001_initial_schema.sql') {
        const existe = await verificarBancoExistente(client);

        if (existe) {
          console.log(
            'Estrutura existente reconhecida. ' +
            'Registrando migration inicial sem recriar tabelas.'
          );
        } else {
          console.log(`Criando estrutura: ${nome}`);
          executarSqlPsql(arquivo);
        }
      } else {
        console.log(`Executando migration: ${nome}`);
        executarSqlPsql(arquivo);
      }

      await client.query(
        'INSERT INTO public.schema_migrations (filename) VALUES ($1)',
        [nome]
      );

      console.log(`Migration registrada: ${nome}`);
    }
  } finally {
    client.release();
  }

  for (const nome of seeds) {
    console.log(`Aplicando seed: ${nome}`);
    executarSqlPsql(path.join(SEEDS_DIR, nome));
  }

  console.log('\nBanco de dados preparado com sucesso!');
}

main()
  .catch(erro => {
    console.error('\nErro na preparação do banco:');
    console.error(erro.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.end();
  });
