const express = require('express');
const path = require('path');
const session = require('express-session');
const helmet = require('helmet');
const { csrfSync } = require('csrf-sync');
const PgSession = require('connect-pg-simple')(session);
const pool = require('./config/database');

// Importando os arquivos de rotas
const authRouter = require('./routes/auth');   // Login/Register
const pagesRouter = require('./routes/pages'); // Telas (index, flashcards, etc)
const apiRouter = require('./routes/api');     // Dados JSON (eventos, decks)
const { carregarUsuario } = require('./utils/middleware'); // importe lá em cima

const app = express();

if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
}

app.disable('x-powered-by');
app.use(helmet());

// Configuração da View Engine (EJS)
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// Middlewares para receber dados de formulários
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Arquivos estáticos (CSS, JS, imagens)
app.use(express.static(path.join(__dirname, 'public')));

// Configuração da Sessão
const sessionSecret = process.env.SESSION_SECRET;

if (!sessionSecret || sessionSecret.length < 64) {
    throw new Error(
        'SESSION_SECRET não configurada ou inválida. Confira o arquivo .env.'
    );
}

app.use(session({
    store: new PgSession({
        pool: pool,
        tableName: 'user_sessions',
        createTableIfMissing: true
    }),
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 1000 * 60 * 60 * 24
    }
}));

const {
    generateToken,
    csrfSynchronisedProtection
} = csrfSync({
    getTokenFromRequest: (req) => {
        if (req.is('application/x-www-form-urlencoded')) {
            return req.body._csrf;
        }

        return req.headers['x-csrf-token'];
    }
});

app.use((req, res, next) => {
    res.locals.csrfToken = generateToken(req);
    next();
});

app.use(csrfSynchronisedProtection);

app.use(carregarUsuario); 


// ==========================================
// ROTAS
// ==========================================

// 1. Rotas de Login/Register (na raiz)
app.use('/', authRouter);

// 2. Rotas de Telas (aqui está a index, flashcards, etc)
app.use('/', pagesRouter);

// 3. Rotas de API
app.use('/api', apiRouter);

module.exports = app;