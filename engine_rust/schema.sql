-- Esquema do Banco de Dados Anubis v2 (Rust/SQLite)

-- 1. Regras Bayesianas (Palavras-chave e pesos)
CREATE TABLE IF NOT EXISTS spam_keywords (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    palavra TEXT UNIQUE NOT NULL,
    peso    INTEGER NOT NULL CHECK(peso BETWEEN 1 AND 5)
);

-- 2. Lista Negra de E-mails (Bloqueio de remetente)
CREATE TABLE IF NOT EXISTS blacklist_emails (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL
);

-- 3. Lista Negra de URLs (Bloqueio de domínios)
CREATE TABLE IF NOT EXISTS blacklist_urls (
    id  INTEGER PRIMARY KEY AUTOINCREMENT,
    url TEXT UNIQUE NOT NULL
);

-- 4. Configurações Globais do Motor
CREATE TABLE IF NOT EXISTS configuracoes (
    chave TEXT PRIMARY KEY,
    valor TEXT NOT NULL
);

-- 5. Contas de Usuário (OAuth2 ou Basic)
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    auth_type TEXT NOT NULL, -- 'OAUTH' ou 'PASS'
    encrypted_token TEXT, -- Refresh token (se OAUTH)
    iv TEXT, -- Initialization vector (se OAUTH)
    password TEXT -- Senha plana/app (se PASS)
);

-- Inserção de dados padrão (Seeds)
INSERT OR IGNORE INTO configuracoes (chave, valor) VALUES ('peso_maximo_permitido', '8');
INSERT OR IGNORE INTO spam_keywords (palavra, peso) VALUES ('urgente', 4), ('senha', 5), ('vence hoje', 3);
