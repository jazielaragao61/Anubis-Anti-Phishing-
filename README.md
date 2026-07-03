# Anubis Security Engine v2.0 (Self-Hosted)

## Visão Geral

O **Anubis Security Engine** é uma plataforma híbrida de segurança de ponta a ponta projetada para funcionar de forma **100% Self-Hosted e Autônoma**. Ela oferece monitoramento e defesa ativa contra ameaças (como phishing, spams e links maliciosos) integrando diretamente as caixas de e-mail (Gmail via OAuth2 + IMAP).

A arquitetura é dividida em três camadas altamente eficientes:
1. **Interface Web (React/Vite)**: Para controle de estatísticas, configurações, blacklists e alertas visuais.
2. **Backend de Orquestração (Node.js/Express)**: Gerencia o tráfego da API, persistência segura das credenciais e integração com o motor de visão.
3. **Core Engine (Rust + Python)**: Um motor de segurança veloz que roda em background, executando análises heurísticas de texto e processamento avançado de imagens (OpenCV) para limpar caixas de entrada automaticamente.

Tudo é sincronizado através de uma **Única Fonte da Verdade**: o banco de dados `anubis.db` (SQLite).

## Principais Funcionalidades

- **Configuração 100% Dinâmica (Sem arquivos `.env`):** Chaves da API do Google Cloud, credenciais IMAP e tokens de autenticação são salvos criptografados nativamente no banco de dados. Você configura tudo pela interface de usuário na aba **Engine Config**.
- **Segurança Autônoma:** O backend gera automaticamente uma Chave Mestra AES-256 no primeiro acesso para criptografar tokens sensíveis.
- **Painel de Vigilância (Dashboard):** Visualização em tempo real alimentada pelo banco de dados com contadores ativos das operações do motor Rust (Phishings Detectados, Phishings de Imagem, E-mails isolados na Lixeira).
- **Integração Letal de Blacklists:**
  - **Controle de URLs:** O motor pontua severamente e-mails com links suspeitos adicionados à blacklist.
  - **Controle de E-mails:** Remetentes maliciosos na blacklist ativam resposta instantânea e são isolados pelo Rust.
- **Motor de Visão Computacional (OpenCV):** Extração e análise automática de imagens de e-mails, detectando técnicas de phishing visual (como formulários falsos ou QR Codes maliciosos) utilizando 6 heurísticas avançadas.
- **Motor Rust Embutido (`bundled`):** O Rust baixa e compila sua própria versão em C do SQLite, rodando em qualquer distribuição Linux sem necessidade de instalar pacotes do sistema como o `libsqlite3-dev`.

## Stack Tecnológico

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Framer Motion, Recharts.
- **Backend:** Node.js, Express.js, `better-sqlite3`, Google Auth Library, Crypto Nativo.
- **Engine Core:** Rust, `tokio` (Assíncrono), `rusqlite` (banco de dados), `imap` (Conexões IMAP seguras com TLS nativo).
- **Vision Engine:** Python 3, OpenCV (Processamento de Imagem).

## Pré-requisitos

- **Node.js** (v18.0+ recomendado)
- **Rust e Cargo** (Instale via rustup.rs)
- **Python 3** (Com módulo `venv`)
- Credenciais OAuth2 do Google (Client ID e Client Secret) configuradas para Web Application na sua conta Google Cloud.

## Como Executar o Projeto

O sistema opera com os dois motores trabalhando em paralelo, conversando com o mesmo arquivo `anubis.db`. Você precisará de dois terminais:

### Terminal 1: Interface e API (Node.js)
Inicie a interface de usuário e a API de conexão do banco. Esse processo cria automaticamente as tabelas SQLite se não existirem.

```bash
git clone https://github.com/seu-usuario/Anubisv2.git
cd Anubisv2
npm install
# Para instalar as dependências do Vision Engine
python3 -m venv .venv
source .venv/bin/activate
pip install opencv-python-headless numpy
deactivate

npm run dev
```
> O painel de controle estará disponível no navegador em `http://localhost:5173`.
> Acesse a aba **Engine Config** na interface e insira seu Google Client ID e Secret. Salve.
> Autentique uma conta de E-mail pelo botão "Sign in with Google".

### Terminal 2: Motor de Segurança Ativo (Rust)
Abra outra aba no terminal e inicie a vigilância contínua do Anubis:

```bash
cd Anubisv2/engine_rust
cargo run
```
> Na primeira execução, o Cargo irá baixar e compilar o SQLite de forma independente, o que pode demorar alguns minutos. Após isso, o sistema entra em **Modo Autônomo** verificando sua caixa de entrada a cada 5 segundos e comunicando-se com a Dashboard através do SQLite.

## Estrutura de Diretórios Críticos

- `/anubis.db`: Criado automaticamente na raiz. É o coração do sistema que armazena dados para o Node e para o Rust.
- `/src/`: Interface de controle e painéis de Blacklist e Visão Computacional.
- `/server.ts`: API REST Node.js que faz o meio-campo entre o React e as tabelas SQLite do Rust.
- `/engine_rust/src/main.rs`: Loop infinito do Anubis. Gerencia a autenticação IMAP via tokens *Refresh* de OAuth2.
- `/engine_rust/src/detector.rs`: Lógica de pontuação de ameaças em texto.
- `/engine_rust/src/vision.rs` e `vision_engine.py`: Responsáveis por extrair as imagens dos e-mails MIME e pontuá-las usando heurísticas avançadas do OpenCV.
- `/engine_rust/src/db.rs`: Módulo que permite ao motor de segurança interagir com o SQLite.

---
**Anubis Intelligence Systems &copy; 2026** - Automação, Performance e Segurança.
