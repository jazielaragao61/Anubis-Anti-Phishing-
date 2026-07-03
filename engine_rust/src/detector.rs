use rusqlite::{Connection, Result as SqlResult};
use mailparse::parse_mail;
use regex::Regex;
use std::collections::HashMap;
use std::sync::Arc;
use scraper::Html;
use serde::{Deserialize, Serialize};

pub struct DetectorConfig {
    pub peso_maximo: i32,
    pub keywords: HashMap<String, i32>,
    pub blacklist_urls: Vec<String>,
    pub blacklist_emails: Vec<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ThreatResult {
    pub is_threat: bool,
    pub score: f32,
    pub alerts: Vec<String>,
}

pub struct DetectionResult {
    pub score: i32,
    pub triggers: Vec<String>,
    pub alerts: Vec<String>,
    pub is_threat: bool,
}

pub async fn analyze_email(
    raw_body: &[u8],
    from: &str,
    config: Arc<DetectorConfig>,
    _attachment_path: Option<&str>,
) -> DetectionResult {
    let mut score = 0;
    let mut triggers = Vec::new();
    let mut alerts = Vec::new();

    let parsed = parse_mail(raw_body).expect("Failed to parse email");
    
    // Extrai o Assunto
    let mut subject = String::new();
    for header in parsed.get_headers() {
        if header.get_key().to_lowercase() == "subject" {
            subject = header.get_value();
        }
    }
    
    // Junta Assunto + Corpo do E-mail
    let body_text = format!("{} {}", subject, extract_full_text(&parsed)).to_lowercase();

    // 0. Sender Blacklist Check
    let from_lower = from.to_lowercase();
    if config.blacklist_emails.iter().any(|bad| from_lower.contains(&bad.to_lowercase())) {
        alerts.push(format!("[BLACKLIST] Suspicious sender: {}", from));
        score += config.peso_maximo; // Instant threat
    }

    // 1. Bayesian Keywords
    for (word, peso) in &config.keywords {
        if body_text.contains(word) {
            score += *peso;
            triggers.push(word.clone());
        }
    }

    // 2. URL Analysis
    let re_url = Regex::new(r#"(?i)(?:https?://|www\.)[^\s<>"'\]]+"#).unwrap();
    for cap in re_url.captures_iter(&body_text) {
        let url_str = &cap[0];
        if config.blacklist_urls.iter().any(|bad| url_str.contains(bad)) {
            alerts.push(format!("[BLACKLIST] Suspicious domain: {}", url_str));
            score += 5;
        }
    }

    DetectionResult {
        is_threat: score >= config.peso_maximo || alerts.iter().any(|a| a.contains("BLACKLIST")),
        score,
        triggers,
        alerts,
    }
}

fn extract_full_text(parsed: &mailparse::ParsedMail) -> String {
    let mut text = String::new();
    if parsed.ctype.mimetype == "text/plain" {
        text.push_str(&parsed.get_body().unwrap_or_default());
    } else if parsed.ctype.mimetype == "text/html" {
        let html_content = parsed.get_body().unwrap_or_default();
        let fragment = Html::parse_fragment(&html_content);
        for node in fragment.root_element().text() {
            text.push_str(node);
            text.push(' ');
        }
    }

    for subpart in &parsed.subparts {
        text.push_str(&extract_full_text(subpart));
    }
    text
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;

    fn get_test_config() -> Arc<DetectorConfig> {
        let mut keywords = HashMap::new();
        keywords.insert("urgente".to_string(), 3);
        keywords.insert("senha".to_string(), 2);
        keywords.insert("paypal".to_string(), 4);

        Arc::new(DetectorConfig {
            peso_maximo: 8,
            keywords,
            blacklist_urls: vec!["evil.com".to_string(), "phish.net".to_string()],
            blacklist_emails: vec![],
        })
    }

    #[tokio::test]
    async fn test_analyze_email_clean() {
        let config = get_test_config();
        // A simple plain text email body (RFC 822 format for mailparse)
        let email_raw = b"From: sender@example.com\r\n\r\nHello, how are you?";
        let result = analyze_email(email_raw, "sender@example.com", config, None).await;
        
        assert_eq!(result.is_threat, false);
        assert_eq!(result.score, 0);
        assert_eq!(result.triggers.len(), 0);
    }

    #[tokio::test]
    async fn test_analyze_email_with_keywords() {
        let config = get_test_config();
        let email_raw = b"From: attacker@example.com\r\n\r\nurgente: envie sua senha do paypal";
        let result = analyze_email(email_raw, "attacker@example.com", config, None).await;
        
        assert_eq!(result.is_threat, true); // 3+2+4 = 9, limit is 8
        assert_eq!(result.score, 9);
        assert!(result.triggers.contains(&"urgente".to_string()));
    }

    #[tokio::test]
    async fn test_analyze_email_with_blacklisted_url() {
        let config = get_test_config();
        let email_raw = b"From: spammer@example.com\r\n\r\nCheck this out: http://evil.com/login";
        let result = analyze_email(email_raw, "spammer@example.com", config, None).await;
        
        // URL analysis adds 5, but ANY blacklist alert forces is_threat = true
        assert_eq!(result.is_threat, true);
        assert_eq!(result.score, 5);
        assert!(result.alerts.iter().any(|a| a.contains("evil.com")));
    }
}
