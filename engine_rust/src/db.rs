use rusqlite::{Connection, Result as SqlResult};
use std::collections::HashMap;
use crate::detector::DetectorConfig;

pub fn init_db() -> SqlResult<Connection> {
    // Aponta para o anubis.db na raiz do projeto
    let conn = Connection::open("../anubis.db")?;
    
    // Cria tabelas essenciais para o Rust caso o Node.js ainda não tenha criado
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS spam_keywords (palavra TEXT PRIMARY KEY, peso INTEGER);
         CREATE TABLE IF NOT EXISTS configuracoes (chave TEXT PRIMARY KEY, valor TEXT);
         CREATE TABLE IF NOT EXISTS users (email TEXT PRIMARY KEY, auth_type TEXT, encrypted_token TEXT, iv TEXT, password TEXT);"
    )?;
    
    Ok(conn)
}

pub fn load_config(conn: &Connection) -> SqlResult<DetectorConfig> {
    // 1. Carregar Palavras
    let mut keywords = HashMap::new();
    if let Ok(mut stmt) = conn.prepare("SELECT palavra, peso FROM spam_keywords") {
        if let Ok(keyword_iter) = stmt.query_map([], |row| Ok((row.get::<_, String>(0)?, row.get::<_, i32>(1)?))) {
            for kw in keyword_iter {
                if let Ok((p, w)) = kw {
                    keywords.insert(p, w);
                }
            }
        }
    }

    // 2. Carregar URLs
    let mut urls = Vec::new();
    if let Ok(mut stmt) = conn.prepare("SELECT url FROM blacklist_urls") {
        if let Ok(url_iter) = stmt.query_map([], |row| row.get::<_, String>(0)) {
            for u in url_iter {
                if let Ok(u) = u { urls.push(u); }
            }
        }
    }

    // 3. Carregar Emails
    let mut emails = Vec::new();
    if let Ok(mut stmt) = conn.prepare("SELECT email FROM blacklist_emails") {
        if let Ok(email_iter) = stmt.query_map([], |row| row.get::<_, String>(0)) {
            for e in email_iter {
                if let Ok(e) = e { emails.push(e); }
            }
        }
    }

    // 4. Carregar Peso Máximo
    let peso_maximo = conn.query_row(
        "SELECT valor FROM configuracoes WHERE chave = 'peso_maximo_permitido'",
        [],
        |row| row.get::<_, String>(0)
    ).unwrap_or_else(|_| "8".to_string()).parse().unwrap_or(8);

    Ok(DetectorConfig {
        peso_maximo,
        keywords,
        blacklist_urls: urls,
        blacklist_emails: emails,
    })
}

pub struct UserConfig {
    pub email: String,
    pub auth_type: String,
    pub encrypted_token: Option<String>,
    pub iv: Option<String>,
    pub password: Option<String>,
}

pub fn load_users(conn: &Connection) -> SqlResult<Vec<UserConfig>> {
    // If the table doesn't exist yet (migration just applied), this might fail initially, so we can ignore errors and return empty.
    let mut stmt = match conn.prepare("SELECT email, auth_type, encrypted_token, iv, password FROM users") {
        Ok(s) => s,
        Err(_) => return Ok(Vec::new()),
    };
    
    let user_iter = stmt.query_map([], |row| {
        Ok(UserConfig {
            email: row.get(0)?,
            auth_type: row.get(1)?,
            encrypted_token: row.get(2)?,
            iv: row.get(3)?,
            password: row.get(4)?,
        })
    })?;

    let mut users = Vec::new();
    for u in user_iter {
        users.push(u?);
    }
    Ok(users)
}

pub fn load_setting(conn: &Connection, key: &str) -> Option<String> {
    let mut stmt = match conn.prepare("SELECT value FROM system_settings WHERE key = ?") {
        Ok(s) => s,
        Err(_) => return None,
    };
    let mut rows = match stmt.query([key]) {
        Ok(r) => r,
        Err(_) => return None,
    };
    if let Ok(Some(row)) = rows.next() {
        return row.get(0).ok();
    }
    None
}

pub fn increment_stat(conn: &Connection, key: &str) {
    let _ = conn.execute(
        "UPDATE stats SET value = value + 1 WHERE key = ?",
        [key],
    );
}
