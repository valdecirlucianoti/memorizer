require('dotenv').config();

const { spawnSync } = require('child_process');
const fs = require('fs');

if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL não encontrada no .env');
    process.exit(1);
}

const resultado = spawnSync(
    'C:/Program Files/PostgreSQL/18/bin/pg_dump.exe',
    [
        '--schema-only',
        '--no-owner',
        '--no-privileges',
        process.env.DATABASE_URL
    ],
    { encoding: 'utf8' }
);

if (resultado.error) {
    console.error('Erro ao executar pg_dump:', resultado.error.message);
    process.exit(1);
}

if (resultado.status !== 0) {
    console.error('Falha ao exportar:', resultado.stderr);
    process.exit(1);
}

fs.writeFileSync('database/schema-atual.sql', resultado.stdout);

console.log('Estrutura salva em database/schema-atual.sql');
