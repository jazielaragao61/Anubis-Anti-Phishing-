import cv2
import numpy as np
import sys
import json
import os

# Limite de segurança: 15 MB (Evita tentar carregar arquivos absurdos)
MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024 

def analyze_image(path):
    """
    Anubis Vision Engine — Análise Heurística de Imagens via OpenCV.
    Detecta padrões suspeitos em imagens de e-mail (phishing visual, screenshots forjados, etc).
    """

    # 1. Defesa contra Image Bombs (Tamanho do arquivo)
    try:
        file_size = os.path.getsize(path)
        if file_size > MAX_FILE_SIZE_BYTES:
            return {
                "is_suspicious": True,
                "vision_score": 100,
                "confidence": 1.0,
                "tags": ["CRITICAL: File too large (Image Bomb)"],
                "diagnostics": {
                    "file_size_mb": round(file_size / (1024 * 1024), 2),
                    "dimensions": None,
                    "heuristics": {}
                }
            }
    except OSError:
        return {
            "is_suspicious": True,
            "vision_score": 100,
            "confidence": 1.0,
            "tags": ["CRITICAL: File unreadable"],
            "diagnostics": {"file_size_mb": 0, "dimensions": None, "heuristics": {}}
        }

    # 2. Carrega a imagem
    img = cv2.imread(path)
    
    # 3. Tratamento Fail-Closed (Se não conseguiu ler, é altamente suspeito)
    if img is None:
        return {
            "is_suspicious": True,
            "vision_score": 100,
            "confidence": 1.0,
            "tags": ["CRITICAL: OpenCV decode failed (Corrupted/Malicious format)"],
            "diagnostics": {
                "file_size_mb": round(file_size / (1024 * 1024), 2),
                "dimensions": None,
                "heuristics": {}
            }
        }

    # Defesa contra dimensões abusivas no cabeçalho
    height, width = img.shape[:2]
    if height > 8000 or width > 8000:
        return {
            "is_suspicious": True,
            "vision_score": 100,
            "confidence": 1.0,
            "tags": ["CRITICAL: Abnormal dimensions (possible decompression bomb)"],
            "diagnostics": {
                "file_size_mb": round(file_size / (1024 * 1024), 2),
                "dimensions": {"width": width, "height": height},
                "heuristics": {}
            }
        }

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    
    # Aplica um Blur para suavizar artefatos de compressão pesada (ex: WhatsApp)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    
    tags = []
    heuristics = {}
    score = 0

    # ──── Heurística 1: Brilho Excessivo ────
    mean_brightness = float(np.mean(blurred))
    heuristics["brightness"] = {
        "value": round(mean_brightness, 2),
        "threshold": 240,
        "triggered": mean_brightness > 240
    }
    if mean_brightness > 240: 
        tags.append("High Brightness Pattern (Whiteout)")
        score += 30

    # ──── Heurística 2: Anomalia de Contornos (Edge Pattern) ────
    edges = cv2.Canny(blurred, 50, 150)
    contours, _ = cv2.findContours(edges, cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)
    contour_count = len(contours)
    
    heuristics["contours"] = {
        "value": contour_count,
        "threshold": 500,
        "triggered": contour_count > 500
    }
    if contour_count > 500:
        tags.append("Irregular Vector/Edge Pattern")
        score += 30

    # ──── Heurística 3: Variância de Cor (Detecção de imagens artificiais) ────
    # Imagens sintéticas de phishing tendem a ter pouca variância de cor
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    h_std = float(np.std(hsv[:, :, 0]))
    s_std = float(np.std(hsv[:, :, 1]))
    
    low_color_variance = h_std < 10 and s_std < 20
    heuristics["color_variance"] = {
        "hue_std": round(h_std, 2),
        "saturation_std": round(s_std, 2),
        "triggered": low_color_variance
    }
    if low_color_variance:
        tags.append("Low Color Variance (Synthetic/Flat Image)")
        score += 20

    # ──── Heurística 4: Detecção de Regiões de Texto (MSER) ────
    # Screenshots de phishing costumam ter muitas regiões de texto
    mser = cv2.MSER_create()
    mser.setMinArea(60)
    mser.setMaxArea(14400)
    regions, _ = mser.detectRegions(gray)
    text_region_count = len(regions)
    
    high_text_density = text_region_count > 200
    heuristics["text_regions"] = {
        "value": text_region_count,
        "threshold": 200,
        "triggered": high_text_density
    }
    if high_text_density:
        tags.append("High Text Density (Screenshot/Form Pattern)")
        score += 25

    # ──── Heurística 5: Detecção de Spikes no Histograma ────
    # Imagens manipuladas podem ter picos anormais no histograma
    hist = cv2.calcHist([gray], [0], None, [256], [0, 256])
    hist_norm = hist / hist.sum()
    max_peak = float(np.max(hist_norm))
    
    histogram_spike = max_peak > 0.15
    heuristics["histogram"] = {
        "max_peak": round(max_peak, 4),
        "threshold": 0.15,
        "triggered": histogram_spike
    }
    if histogram_spike:
        tags.append("Histogram Spike (Possible Manipulation)")
        score += 15

    # ──── Heurística 6: Análise de Ruído (Laplacian Variance) ────
    # Imagens com compressão agressiva ou steganografia podem ter ruído anormal
    laplacian_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    
    abnormal_noise = laplacian_var > 2000 or laplacian_var < 5
    heuristics["noise"] = {
        "laplacian_variance": round(laplacian_var, 2),
        "triggered": abnormal_noise,
        "note": "too noisy" if laplacian_var > 2000 else ("too smooth" if laplacian_var < 5 else "normal")
    }
    if abnormal_noise:
        tags.append(f"Abnormal Noise Level ({'Steganography Risk' if laplacian_var > 2000 else 'Synthetic Image'})")
        score += 20

    # ──── Score Composto e Confiança ────
    # Cap score at 100
    final_score = min(score, 100)
    
    # Calcular confiança baseada no número de heurísticas que dispararam
    triggered_count = sum(1 for h in heuristics.values() if h.get("triggered", False))
    total_heuristics = len(heuristics)
    confidence = round(triggered_count / total_heuristics, 2) if total_heuristics > 0 else 0

    is_suspicious = final_score >= 40 or triggered_count >= 3

    if not tags:
        tags.append("Clean — No anomalies detected")

    return {
        "is_suspicious": is_suspicious,
        "vision_score": float(final_score),
        "confidence": confidence,
        "tags": tags,
        "diagnostics": {
            "file_size_mb": round(file_size / (1024 * 1024), 2),
            "dimensions": {"width": width, "height": height},
            "heuristics": heuristics
        }
    }

if __name__ == "__main__":
    if len(sys.argv) > 1:
        # Pega o caminho, processa e joga pro stdout para o Rust ler
        result = analyze_image(sys.argv[1])
        print(json.dumps(result))
    else:
        # Se falhar o argumento, o Rust recebe isso
        print(json.dumps({
            "is_suspicious": True,
            "vision_score": 100,
            "confidence": 1.0,
            "tags": ["CRITICAL: No path provided"],
            "diagnostics": {"file_size_mb": 0, "dimensions": None, "heuristics": {}}
        }))