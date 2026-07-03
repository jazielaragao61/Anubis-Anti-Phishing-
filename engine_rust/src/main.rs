mod detector;
mod db;
mod vision;

use detector::{DetectorConfig, analyze_email};
use std::sync::Arc;
use tokio::time::{sleep, Duration};
use imap::Session;
use native_tls::TlsConnector;

use aes_gcm::{Aes256Gcm, Key, Nonce};
use aes_gcm::aead::{Aead, KeyInit};
use base64::{Engine as _, engine::general_purpose};
use serde::Deserialize;

#[derive(Deserialize)]
struct TokenResponse {
    access_token: String,
}

struct OAuth2Authenticator {
    user: String,
    access_token: String,
}

impl imap::Authenticator for OAuth2Authenticator {
    type Response = String;
    #[allow(unused_variables)]
    fn process(&self, data: &[u8]) -> Self::Response {
        format!("user={}\x01auth=Bearer {}\x01\x01", self.user, self.access_token)
    }
}

async fn get_access_token(
    encrypted_token: &str, 
    iv_and_tag: &str,
    encryption_key: &str,
    client_id: &str,
    client_secret: &str
) -> Result<String, Box<dyn std::error::Error>> {
    let key = Key::<Aes256Gcm>::from_slice(encryption_key.as_bytes());
    let cipher = Aes256Gcm::new(key);
    
    let parts: Vec<&str> = iv_and_tag.split(':').collect();
    if parts.len() != 2 {
        return Err("Invalid IV/Tag format".into());
    }
    
    let iv = general_purpose::STANDARD.decode(parts[0])?;
    let tag = general_purpose::STANDARD.decode(parts[1])?;
    let mut payload = general_purpose::STANDARD.decode(encrypted_token)?;
    payload.extend_from_slice(&tag);
    
    let nonce = Nonce::from_slice(&iv);
    
    let plaintext = cipher.decrypt(nonce, payload.as_ref()).map_err(|_| "Decryption failed")?;
    let refresh_token = String::from_utf8(plaintext)?;
    
    let client = reqwest::Client::new();
    let resp = client.post("https://oauth2.googleapis.com/token")
        .form(&[
            ("client_id", client_id),
            ("client_secret", client_secret),
            ("refresh_token", refresh_token.as_str()),
            ("grant_type", "refresh_token"),
        ])
        .send()
        .await?;
        
    let token_resp: TokenResponse = resp.json().await?;
    Ok(token_resp.access_token)
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    env_logger::init();
    println!("Anubis Rust Engine v2.0.0 - Neural Surveillance Mode (OAuth2 Secured)");

    let conn = db::init_db()?;
    let config_data = db::load_config(&conn)?;
    let config = Arc::new(config_data);
    
    println!("DB Loaded: {} keywords, {} blacklisted URLs", config.keywords.len(), config.blacklist_urls.len());

    loop {
        let enc_key = db::load_setting(&conn, "ENCRYPTION_KEY").unwrap_or_else(|| "01234567890123456789012345678901".to_string());
        let client_id = db::load_setting(&conn, "GOOGLE_CLIENT_ID").unwrap_or_default();
        let client_secret = db::load_setting(&conn, "GOOGLE_CLIENT_SECRET").unwrap_or_default();

        let users = db::load_users(&conn).unwrap_or_default();
        if users.is_empty() {
            println!("Nenhum usuário configurado. Aguardando contas...");
            sleep(Duration::from_secs(10)).await;
            continue;
        }

        for user in users {
            println!("Processando caixa de e-mail: {}", user.email);
            let domain = db::load_setting(&conn, "IMAP_DOMAIN").unwrap_or_else(|| "imap.gmail.com".to_string());
            let tls = TlsConnector::builder().build()?;
            let client = match imap::connect((domain.as_str(), 993), domain.as_str(), &tls) {
                Ok(c) => c,
                Err(e) => {
                    println!("Erro conectando ao IMAP para {}: {}", user.email, e);
                    continue;
                }
            };
            
            let mut session = if user.auth_type == "OAUTH" {
                let enc_token = user.encrypted_token.clone().unwrap_or_default();
                let iv = user.iv.clone().unwrap_or_default();
                
                let access_token = match get_access_token(&enc_token, &iv, &enc_key, &client_id, &client_secret).await {
                    Ok(t) => t,
                    Err(e) => {
                        println!("Erro gerando token OAuth para {}: {:?}", user.email, e);
                        continue;
                    }
                };
                
                match client.authenticate("XOAUTH2", &OAuth2Authenticator { user: user.email.clone(), access_token }) {
                    Ok(s) => s,
                    Err(e) => {
                        println!("Erro autenticando XOAUTH2 para {}: {:?}", user.email, e.0);
                        continue;
                    }
                }
            } else {
                let password = user.password.clone().unwrap_or_default();
                match client.login(&user.email, &password) {
                    Ok(s) => s,
                    Err(e) => {
                        println!("Erro de login para {}: {}", user.email, e.0);
                        continue;
                    }
                }
            };
            
            if let Ok(mailboxes) = session.list(None, Some("*")) {
                println!("Listando pastas disponíveis no seu Gmail:");
                for mbox in mailboxes.iter() {
                    println!(" - Pasta: {}", mbox.name());
                }
            }

            if let Err(e) = session.select("INBOX") {
                println!("Erro selecionando INBOX para {}: {}", user.email, e);
                let _ = session.logout();
                continue;
            }
            
                let mut config_data = db::load_config(&conn).unwrap();
                let config = Arc::new(config_data);

                if let Ok(messages) = session.search("UNSEEN") {
                    for seq_num in messages.iter() {
                        if let Ok(fetch_res) = session.fetch(seq_num.to_string(), "RFC822") {
                            if let Some(msg) = fetch_res.iter().next() {
                                let body: &[u8] = msg.body().unwrap_or_default();
                                
                                // Parse sender
                                let parsed = mailparse::parse_mail(body).unwrap();
                                let mut sender_email = String::from("unknown");
                                for header in parsed.get_headers() {
                                    if header.get_key().to_lowercase() == "from" {
                                        sender_email = header.get_value();
                                    }
                                }

                                let result = analyze_email(body, &sender_email, Arc::clone(&config), None).await;
                            
                            // ═══ VISION ENGINE: Análise Automática de Imagens do E-mail ═══
                            let mut has_suspicious_image = false;
                            let mut vision_alerts: Vec<String> = Vec::new();
                            
                            // Extrair assunto do e-mail para contexto
                            let mut email_subject = String::from("(sem assunto)");
                            for header in parsed.get_headers() {
                                if header.get_key().to_lowercase() == "subject" {
                                    email_subject = header.get_value();
                                }
                            }
                            
                            // Extrair e analisar todas as imagens do e-mail
                            let image_results = vision::analyze_email_images(&parsed);
                            
                            if !image_results.is_empty() {
                                println!("[VISION] {} imagem(ns) encontrada(s) no e-mail de {}", image_results.len(), sender_email);
                                
                                for (img_name, vision_result) in &image_results {
                                    let action = if vision_result.is_suspicious {
                                        has_suspicious_image = true;
                                        vision_alerts.push(format!(
                                            "⚠ Imagem suspeita '{}': score={}, tags={:?}",
                                            img_name, vision_result.vision_score, vision_result.tags
                                        ));
                                        db::increment_stat(&conn, "phish_image_detected");
                                        println!("[VISION] ALERTA: Imagem '{}' é SUSPEITA (score: {:.0})", img_name, vision_result.vision_score);
                                        "quarantined"
                                    } else {
                                        println!("[VISION] Imagem '{}' está LIMPA (score: {:.0})", img_name, vision_result.vision_score);
                                        "none"
                                    };
                                    
                                    // Salvar resultado no banco de dados para o frontend
                                    db::insert_image_alert(
                                        &conn,
                                        &sender_email,
                                        &email_subject,
                                        img_name,
                                        vision_result.vision_score,
                                        vision_result.confidence,
                                        &vision_result.tags,
                                        vision_result.is_suspicious,
                                        action,
                                    );
                                }
                            }
                            
                            // Decisão final: ameaça por texto OU por imagem
                            let is_final_threat = result.is_threat || has_suspicious_image;

                            if is_final_threat {
                                if has_suspicious_image && !result.is_threat {
                                    println!("SECURITY ALERT: Phishing via IMAGEM detectado no e-mail de {}!", sender_email);
                                    println!("  O texto do e-mail parecia limpo, mas as imagens são suspeitas.");
                                } else if has_suspicious_image && result.is_threat {
                                    println!("SECURITY ALERT: Phishing DUPLO detectado! Texto E imagens suspeitos! Score texto: {}", result.score);
                                } else {
                                    println!("SECURITY ALERT: Phishing detectado via texto! Score: {}", result.score);
                                }
                                
                                db::increment_stat(&conn, "phish_detected");
                                
                                for alert in &result.alerts {
                                    println!(" - {}", alert);
                                }
                                for va in &vision_alerts {
                                    println!(" - {}", va);
                                }
                                
                                let seq_str = seq_num.to_string();
                                let _trash_folder = std::env::var("TRASH_FOLDER").unwrap_or_else(|_| "\"[Gmail]/Trash\"".to_string());
                                
                                println!("Tentando mover email suspeito para a lixeira...");
                                
                                if let Err(e1) = session.copy(&seq_str, "[Gmail]/Lixeira") {
                                    println!("Falha ao mover para Lixeira pt-br: {}", e1);
                                    if let Err(e2) = session.copy(&seq_str, "[Gmail]/Trash") {
                                        println!("Falha ao mover para Trash en-us: {}", e2);
                                        let _ = session.copy(&seq_str, "[Gmail]/Spam");
                                    }
                                }
                                
                                if let Err(e) = session.store(&seq_str, "+FLAGS (\\Deleted)") {
                                    println!("Erro ao marcar email original para deleção: {}", e);
                                } else {
                                    db::increment_stat(&conn, "emails_trashed");
                                }
                                
                                let _ = session.expunge();
                                println!("Ameaça isolada com sucesso. Email movido para a lixeira.");
                            } else {
                                println!("Email verificado. Limpo. (Score: {}) | Triggers: {:?} | Imagens: {} (todas seguras)", 
                                    result.score, result.triggers, image_results.len());
                            }
                        }
                    }
                }
            }
            let _ = session.logout();
        }

        sleep(Duration::from_secs(5)).await;
    }
}
