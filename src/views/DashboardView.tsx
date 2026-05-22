import React from 'react';
import { motion } from 'motion/react';
import { ShieldAlert, Image as ImageIcon, Trash2, ShieldCheck } from 'lucide-react';
import { AppStatus } from '../types';

const DashboardView: React.FC<{ status: AppStatus | null }> = ({ status }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="grid grid-cols-12 gap-6 flex-1 h-full"
    >
      <div className="col-span-12">
        <div className="bento-card bg-black/40 border border-brand-green/20 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-brand-green/20 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-brand-green" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white uppercase tracking-widest">Motor Anubis Ativo</h2>
            <p className="text-xs text-slate-400 font-mono">Última checagem: {status?.stats.lastCheck || 'Agora'}</p>
          </div>
        </div>
      </div>

      <div className="col-span-4 bento-card bg-black/30 border border-brand-primary/20 flex flex-col justify-center items-center relative overflow-hidden group py-12">
        <div className="absolute inset-0 bg-brand-primary/5 group-hover:bg-brand-primary/10 transition-colors" />
        <ShieldAlert className="w-8 h-8 text-brand-primary mb-4 z-10 opacity-80" />
        <p className="text-xs text-slate-400 uppercase mb-2 tracking-widest font-bold z-10 text-center">Phishings<br/>Detectados</p>
        <p className="text-5xl font-bold text-brand-primary font-mono z-10">{status?.stats.phishDetected || 0}</p>
      </div>

      <div className="col-span-4 bento-card bg-black/30 border border-brand-blue/20 flex flex-col justify-center items-center relative overflow-hidden group py-12">
        <div className="absolute inset-0 bg-brand-blue/5 group-hover:bg-brand-blue/10 transition-colors" />
        <ImageIcon className="w-8 h-8 text-brand-blue mb-4 z-10 opacity-80" />
        <p className="text-xs text-slate-400 uppercase mb-2 tracking-widest font-bold z-10 text-center">Phishing via<br/>Imagem</p>
        <p className="text-5xl font-bold text-brand-blue font-mono z-10">{status?.stats.phishImageDetected || 0}</p>
      </div>

      <div className="col-span-4 bento-card bg-black/30 border border-slate-600/50 flex flex-col justify-center items-center relative overflow-hidden group py-12">
        <div className="absolute inset-0 bg-slate-500/5 group-hover:bg-slate-500/10 transition-colors" />
        <Trash2 className="w-8 h-8 text-slate-400 mb-4 z-10 opacity-80" />
        <p className="text-xs text-slate-400 uppercase mb-2 tracking-widest font-bold z-10 text-center">E-mails movidos<br/>para Lixeira</p>
        <p className="text-5xl font-bold text-slate-300 font-mono z-10">{status?.stats.emailsTrashed || 0}</p>
      </div>
    </motion.div>
  );
}

export default DashboardView;
