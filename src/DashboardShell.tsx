import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  Search, 
  Database, 
  Settings, 
  Eye, 
  Terminal,
  ShieldAlert,
  ScanEye
} from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import axios from 'axios';

// Types
import { AppStatus } from './types';

// Views
import DashboardView from './views/DashboardView';
import BlockedUrlsView from './views/BlockedUrlsView';
import BlockedEmailsView from './views/BlockedEmailsView';
import VisionAnalysisView from './views/VisionAnalysisView';
import SettingsView from './views/SettingsView';

// Components
import GoogleLoginButton from './components/GoogleLoginButton';
import AnubisLogo from './components/AnubisLogo';

export default function DashboardShell() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'blocked_urls' | 'blocked_emails' | 'vision' | 'settings'>('dashboard');
  const [status, setStatus] = useState<AppStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStatus();
  }, []);

  const fetchStatus = async () => {
    try {
      const res = await axios.get('/api/status');
      setStatus(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-bg-dark overflow-hidden cyber-grid text-slate-300">
      {/* Sidebar */}
      <nav className="w-64 border-r border-border-slate bg-[#0A0A0C] flex flex-col p-6 z-20">
        <div className="flex items-center gap-3 mb-10 group">
          <div className="w-8 h-8 bg-black border border-brand-primary/30 rounded flex items-center justify-center">
            <AnubisLogo className="w-5 h-5 text-brand-primary" />
          </div>
          <h1 className="text-lg font-bold tracking-tighter text-white uppercase italic">Anubis <span className="text-brand-primary">Engine</span></h1>
        </div>

        <div className="space-y-1 flex-1">
          <NavBtn icon={<Activity />} label="Dashboard" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
          <NavBtn icon={<ShieldAlert />} label="URLs Bloqueadas" active={activeTab === 'blocked_urls'} onClick={() => setActiveTab('blocked_urls')} />
          <NavBtn icon={<ShieldAlert />} label="E-mails Bloqueados" active={activeTab === 'blocked_emails'} onClick={() => setActiveTab('blocked_emails')} />
          <NavBtn icon={<ScanEye />} label="Vision Engine" active={activeTab === 'vision'} onClick={() => setActiveTab('vision')} />
        </div>

        <div className="pt-6 border-t border-border-slate">
          <NavBtn icon={<Settings />} label="Engine Config" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
          
          <GoogleLoginButton />

          <div className="mt-4 p-4 bento-card bg-black/40">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest leading-none">Migration Status</span>
              <div className="w-2 h-2 rounded-full bg-brand-primary animate-pulse shadow-[0_0_8px_rgba(241,80,47,0.8)]" />
            </div>
            <div className="text-[10px] font-mono text-slate-400">RUST v2.0-RC1</div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8 relative flex flex-col">
        <header className="flex justify-between items-end mb-8">
          <div>
            <h2 className="text-2xl font-bold tracking-tighter text-white mb-1 uppercase italic">
              {activeTab === 'dashboard' && 'Painel de Vigilância '}
              {activeTab === 'blocked_urls' && 'Controle de URLs Bloqueadas'}
              {activeTab === 'blocked_emails' && 'Controle de E-mails Bloqueados'}
              {activeTab === 'vision' && 'Análise Visual (OpenCV)'}
              {activeTab === 'settings' && 'Engine Configuration'}
            </h2>
            <div className="flex items-center gap-2 text-[10px] text-slate-500 uppercase tracking-[0.2em] font-bold">
              <span className="text-brand-primary">Mode: Autonomous</span>
              <span className="text-slate-800">|</span>
              <span>Encrypted V-Tunnel</span>
            </div>
          </div>
          <div className="flex items-center gap-6 text-[9px] uppercase tracking-[0.2em] font-bold">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-green"></span>
              <span>Kernel: Stable</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-blue"></span>
              <span>Sync: 0.1ms</span>
            </div>
          </div>
        </header>

        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && <DashboardView status={status} key="dashboard" />}
          {activeTab === 'blocked_urls' && <BlockedUrlsView key="blocked_urls" />}
          {activeTab === 'blocked_emails' && <BlockedEmailsView key="blocked_emails" />}
          {activeTab === 'vision' && <VisionAnalysisView key="vision" />}
          {activeTab === 'settings' && <SettingsView key="settings" />}
        </AnimatePresence>

        <footer className="mt-auto pt-6 flex items-center justify-between text-[10px] text-slate-500 uppercase tracking-widest border-t border-border-slate">
          <div className="flex gap-4">
            <span>Kernel: Linux 6.1.0-rt</span>
            <span>Port: 3000 (TCP)</span>
          </div>
          <div className="text-brand-primary font-bold">Anubis Intelligence Systems &copy; 2026</div>
        </footer>
      </main>
    </div>
  );
}

function NavBtn({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 border ${
        active 
          ? 'bg-brand-primary text-white border-brand-primary shadow-[0_4px_10px_rgba(241,80,47,0.3)]' 
          : 'text-slate-500 border-transparent hover:bg-slate-800/50 hover:text-slate-300'
      }`}
    >
      {React.cloneElement(icon as React.ReactElement, { size: 16 })}
      <span className="text-xs font-semibold uppercase tracking-wider">{label}</span>
    </button>
  );
}
