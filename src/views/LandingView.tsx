import React from 'react';
import { Shield, Lock, Zap, Eye, ChevronRight, Inbox, Send, FileWarning, Cloud, Server, Target } from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import AnubisLogo from '../components/AnubisLogo';

export default function LandingView() {
  return (
    <div className="min-h-screen bg-[#050505] text-slate-300 font-sans selection:bg-brand-primary selection:text-white overflow-x-hidden">
      {/* Background Effects */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-brand-primary/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-blue-600/10 blur-[120px] rounded-full" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMiIgY3k9IjIiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wNSkiLz48L3N2Zz4=')] opacity-20" />
      </div>

      {/* Navigation */}
      <nav className="relative z-10 flex items-center justify-between px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-black border border-brand-primary/30 rounded-lg flex items-center justify-center shadow-[0_0_20px_rgba(241,80,47,0.4)]">
            <AnubisLogo className="w-6 h-6 text-brand-primary" />
          </div>
          <h1 className="text-2xl font-bold tracking-tighter text-white uppercase italic">Anubis <span className="text-brand-primary">Engine</span></h1>
        </div>
        <div className="hidden md:flex items-center gap-8 text-sm font-medium tracking-widest uppercase">
          <a href="#features" className="hover:text-brand-primary transition-colors">Recursos</a>
          <a href="#architecture" className="hover:text-brand-primary transition-colors">Arquitetura</a>
          <Link to="/login" className="hover:text-white transition-colors">Login</Link>
        </div>
        <Link to="/dashboard" className="px-6 py-2.5 bg-white text-black font-bold uppercase tracking-wider text-xs rounded-full hover:bg-slate-200 transition-all shadow-[0_0_15px_rgba(255,255,255,0.2)]">
          Abrir Painel
        </Link>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 max-w-7xl mx-auto px-8 pt-20 pb-32 flex flex-col items-center text-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-primary/10 border border-brand-primary/30 text-brand-primary text-xs uppercase tracking-widest mb-8"
        >
          <span className="w-2 h-2 rounded-full bg-brand-primary animate-pulse" />
          Anubis v2.0-RC1 Online
        </motion.div>

        <motion.h2 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="text-6xl md:text-8xl font-black text-white tracking-tighter leading-[1.1] mb-6"
        >
          SEGURANÇA <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-primary to-orange-400">NEURAL</span><br />
          EM TEMPO REAL.
        </motion.h2>

        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-lg md:text-xl text-slate-400 max-w-2xl mb-12"
        >
          O Anubis Security Engine utiliza um núcleo de alta performance escrito em Rust para interceptar, analisar e destruir ameaças de phishing e spam diretamente no protocolo IMAP antes que cheguem aos usuários.
        </motion.p>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center gap-4"
        >
          <Link to="/register" className="flex items-center gap-2 px-8 py-4 bg-brand-primary text-white font-bold uppercase tracking-wider text-sm rounded-lg hover:bg-brand-primary/90 transition-all shadow-[0_0_30px_rgba(241,80,47,0.4)]">
            Criar Conta Grátis
            <ChevronRight size={18} />
          </Link>
          <Link to="/dashboard" className="flex items-center gap-2 px-8 py-4 bg-[#111] border border-border-slate text-white font-bold uppercase tracking-wider text-sm rounded-lg hover:bg-[#1a1a1a] transition-all">
            Acessar Painel
          </Link>
        </motion.div>

        {/* Feature Grid */}
        <div id="features" className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mt-32 text-left">
          <FeatureCard 
            icon={<Zap className="text-yellow-400" size={24} />}
            title="Alta Performance em Rust"
            desc="O núcleo do motor processa e-mails em milissegundos operando diretamente via socket TLS."
            delay={0.4}
          />
          <FeatureCard 
            icon={<Shield className="text-brand-primary" size={24} />}
            title="Detecção Heurística"
            desc="Motor autônomo baseado em algoritmos Bayesianos com pesos customizáveis via painel."
            delay={0.5}
          />
          <FeatureCard 
            icon={<Eye className="text-blue-400" size={24} />}
            title="Motor OCR Integrado"
            desc="Visão computacional profunda (Tesseract) para extrair ameaças ocultas em imagens."
            delay={0.6}
          />
        </div>

        {/* Estatísticas (Baseado no Anubis) */}
        <div className="w-full mt-32 grid grid-cols-1 md:grid-cols-3 gap-12 text-center border-t border-b border-border-slate py-16 bg-[#0A0A0C]/50">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.1 }}>
            <h3 className="text-6xl font-black text-white mb-4">98,5%</h3>
            <div className="w-12 h-1 bg-brand-primary mx-auto mb-4" />
            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest border-b border-dashed border-slate-600 pb-2 inline-block">Precisão Heurística</p>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.2 }}>
            <h3 className="text-6xl font-black text-white mb-4">&lt; 15ms</h3>
            <div className="w-12 h-1 bg-brand-primary mx-auto mb-4" />
            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest border-b border-dashed border-slate-600 pb-2 inline-block">Tempo de Interceptação</p>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.3 }}>
            <h3 className="text-6xl font-black text-white mb-4">100%</h3>
            <div className="w-12 h-1 bg-brand-primary mx-auto mb-4" />
            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest border-b border-dashed border-slate-600 pb-2 inline-block">Integração Transparente</p>
          </motion.div>
        </div>

        {/* Casos de Uso Reais do Anubis */}
        <div className="w-full mt-32 text-left">
          <h2 className="text-4xl font-black text-white mb-4">Casos de uso do Anubis</h2>
          <div className="w-20 h-1.5 bg-brand-primary mb-16" />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
            <UseCaseCard 
              icon={<Inbox size={32} className="text-brand-primary" />}
              title="PROTEÇÃO DE INBOX EM TEMPO REAL"
              desc="O Anubis monitora caixas de entrada silenciosamente através do protocolo IMAP, detectando golpes de phishing, links maliciosos e engenharia social instantaneamente."
              delay={0.1}
            />
            <UseCaseCard 
              icon={<Shield size={32} className="text-slate-300" />}
              title="ISOLAMENTO NEURAL AUTOMÁTICO"
              desc="Quando uma ameaça rompe o limite do score heurístico, o sistema automaticamente sequestra a mensagem e a transfere para a Lixeira antes que o usuário possa clicar."
              delay={0.2}
            />
            <UseCaseCard 
              icon={<Target size={32} className="text-brand-primary" />}
              title="ANÁLISE HEURÍSTICA CUSTOMIZÁVEL"
              desc="Diferente de filtros engessados, o Anubis permite que o usuário configure palavras-chave específicas do seu nicho e atribua pesos dinâmicos de ameaça via painel."
              delay={0.3}
            />
            <UseCaseCard 
              icon={<Cloud size={32} className="text-slate-300" />}
              title="INTERCEPTAÇÃO SEM ATRITO (ZERO FRICTION)"
              desc="Não é necessário instalar nenhum software ou extensão na máquina do usuário. O Anubis roda direto nas nuvens usando integração limpa via Google OAuth2."
              delay={0.4}
            />
            <UseCaseCard 
              icon={<Lock size={32} className="text-brand-primary" />}
              title="BLINDAGEM DE BLACKLISTS"
              desc="Sistemas alimentados por banco de dados barram automaticamente e-mails enviados por remetentes maliciosos conhecidos ou que contenham URLs suspeitas."
              delay={0.5}
            />
            <UseCaseCard 
              icon={<Server size={32} className="text-slate-300" />}
              title="TELEMETRIA E GRÁFICOS AO VIVO"
              desc="Através de um dashboard avançado e criptografado, empresas monitoram todo o tráfego neural e ameaças mitigadas visualizando o combate em tempo real."
              delay={0.6}
            />
          </div>
        </div>
      </main>

      <footer className="relative z-10 border-t border-border-slate bg-[#0a0a0a] py-8 text-center text-xs text-slate-500 uppercase tracking-widest">
        Anubis Intelligence Systems &copy; 2026. Todos os direitos reservados.
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, desc, delay }: { icon: React.ReactNode, title: string, desc: string, delay: number }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay }}
      className="p-8 rounded-2xl bg-[#0F0F13] border border-border-slate hover:border-brand-primary/50 transition-colors group"
    >
      <div className="w-12 h-12 bg-black/50 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
        {icon}
      </div>
      <h3 className="text-lg font-bold text-white mb-3">{title}</h3>
      <p className="text-slate-400 text-sm leading-relaxed">{desc}</p>
    </motion.div>
  );
}

function UseCaseCard({ icon, title, desc, delay }: { icon: React.ReactNode, title: string, desc: string, delay: number }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay }}
      className="flex gap-4"
    >
      <div className="flex-shrink-0 mt-1">
        {icon}
      </div>
      <div>
        <h4 className="text-sm font-bold text-white mb-2 uppercase tracking-wide leading-tight">{title}</h4>
        <p className="text-slate-400 text-sm leading-relaxed">{desc}</p>
      </div>
    </motion.div>
  );
}
