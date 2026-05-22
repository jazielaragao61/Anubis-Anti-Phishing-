use std::process::Command;
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct VisionOutput {
    pub is_suspicious: bool,
    pub vision_score: f32,
    pub tags: Vec<String>,
}

pub fn run_vision_analysis(image_path: &str) -> Option<VisionOutput> {
    // Rust invoca o Python processando a imagem via OpenCV
    let output = Command::new("python3")
        .arg("vision_engine.py")
        .arg(image_path)
        .output()
        .ok()?;

    if output.status.success() {
        let stdout = String::from_utf8_lossy(&output.stdout);
        serde_json::from_str(&stdout).ok()
    } else {
        None
    }
}
