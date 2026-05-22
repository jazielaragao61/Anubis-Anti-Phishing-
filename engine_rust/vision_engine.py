import cv2
import numpy as np
import sys
import json
import os

# Limite de segurança: 15 MB (Evita tentar carregar arquivos absurdos)
MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024 

def analyze_image(path):
    # 1. Defesa contra Image Bombs (Tamanho do arquivo)
    try:
        if os.path.getsize(path) > MAX_FILE_SIZE_BYTES:
            return {"is_suspicious": True, "vision_score": 100, "tags": ["error: file too large (Image Bomb)"]}
    except OSError:
        return {"is_suspicious": True, "vision_score": 100, "tags": ["error: file unreadable"]}

    # 2. Carrega a imagem
    img = cv2.imread(path)
    
    # 3. Tratamento Fail-Closed (Se não conseguiu ler, é altamente suspeito)
    if img is None:
        return {"is_suspicious": True, "vision_score": 100, "tags": ["error: OpenCV decode failed (Corrupted/Malicious format)"]}

    # Defesa contra dimensões abusivas no cabeçalho
    height, width = img.shape[:2]
    if height > 8000 or width > 8000:
        return {"is_suspicious": True, "vision_score": 100, "tags": ["error: abnormal dimensions"]}

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    
    # Aplica um Blur para suavizar artefatos de compressão pesada (ex: WhatsApp)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    
    is_suspicious = False
    tags = []
    score = 0

    # Heurística 1: Brilho Excessivo
    mean_brightness = np.mean(blurred)
    if mean_brightness > 240: 
        tags.append("High Brightness Pattern")
        score += 30

    # Heurística 2: Detecção de anomalia de vetores
    # Uso correto do findContours e aplicação no Canny para pegar bordas antes
    edges = cv2.Canny(blurred, 50, 150)
    contours, _ = cv2.findContours(edges, cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)
    
    if len(contours) > 500:
        tags.append("Irregular Vector/Edge Pattern")
        score += 45
        is_suspicious = True

    return {
        "is_suspicious": is_suspicious or score > 50,
        "vision_score": float(score),
        "tags": tags
    }

if __name__ == "__main__":
    if len(sys.argv) > 1:
        # Pega o caminho, processa e joga pro stdout para o Rust ler
        result = analyze_image(sys.argv[1])
        print(json.dumps(result))
    else:
        # Se falhar o argumento, o Rust recebe isso
        print(json.dumps({"is_suspicious": True, "vision_score": 100, "tags": ["error: no path provided"]}))