use std::process::Command;
use std::path::Path;
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct VisionOutput {
    pub is_suspicious: bool,
    pub vision_score: f32,
    pub confidence: f32,
    pub tags: Vec<String>,
}

/// Tenta localizar o Python do venv do projeto, fallback para python3 do sistema
fn find_python() -> String {
    // Tenta o venv relativo ao CWD do engine_rust
    let venv_paths = vec![
        "../.venv/bin/python3",
        ".venv/bin/python3",
        "../../.venv/bin/python3",
    ];
    
    for venv in &venv_paths {
        if Path::new(venv).exists() {
            return venv.to_string();
        }
    }
    
    "python3".to_string()
}

/// Extrai imagens de um e-mail MIME parseado recursivamente
pub fn extract_images_from_email(parsed: &mailparse::ParsedMail) -> Vec<(String, Vec<u8>)> {
    let mut images = Vec::new();
    collect_images(parsed, &mut images);
    images
}

fn collect_images(part: &mailparse::ParsedMail, images: &mut Vec<(String, Vec<u8>)>) {
    let mime = part.ctype.mimetype.to_lowercase();
    
    if mime.starts_with("image/") {
        if let Ok(body) = part.get_body_raw() {
            // Limite de segurança: ignora imagens > 15 MB
            if body.len() <= 15 * 1024 * 1024 {
                let filename = part.ctype.params.get("name")
                    .cloned()
                    .unwrap_or_else(|| {
                        let ext = mime.split('/').last().unwrap_or("bin");
                        // Normaliza extensão
                        let ext = match ext {
                            "jpeg" => "jpg",
                            other => other,
                        };
                        format!("attachment.{}", ext)
                    });
                images.push((filename, body));
            }
        }
    }
    
    // Recursa nos subparts (MIME multipart)
    for subpart in &part.subparts {
        collect_images(subpart, images);
    }
}

/// Executa a análise OpenCV em uma imagem salva em disco
pub fn run_vision_analysis(image_path: &str) -> Option<VisionOutput> {
    let python = find_python();
    
    // Rust invoca o Python processando a imagem via OpenCV
    let output = Command::new(&python)
        .arg("vision_engine.py")
        .arg(image_path)
        .output()
        .ok()?;

    if output.status.success() {
        let stdout = String::from_utf8_lossy(&output.stdout);
        serde_json::from_str(&stdout).ok()
    } else {
        let stderr = String::from_utf8_lossy(&output.stderr);
        eprintln!("[Vision] Erro ao executar vision_engine.py com {}: {}", python, stderr);
        None
    }
}

/// Analisa todas as imagens de um e-mail e retorna os resultados
pub fn analyze_email_images(
    parsed: &mailparse::ParsedMail,
) -> Vec<(String, VisionOutput)> {
    let images = extract_images_from_email(parsed);
    let mut results = Vec::new();
    
    for (filename, data) in &images {
        // Cria arquivo temporário para o OpenCV
        let timestamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis();
        
        let tmp_path = format!("/tmp/anubis_vision_{}.bin", timestamp);
        
        if std::fs::write(&tmp_path, data).is_ok() {
            if let Some(vision_result) = run_vision_analysis(&tmp_path) {
                results.push((filename.clone(), vision_result));
            }
            // Cleanup
            let _ = std::fs::remove_file(&tmp_path);
        }
    }
    
    results
}
