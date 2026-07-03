import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldAlert, Image as ImageIcon, Trash2, ShieldCheck, Activity } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { AppStatus } from '../types';
import EmailImageAlerts from '../components/EmailImageAlerts';

const generateMockData = () => {
  const data = [];
  let time = new Date();
  time.setMinutes(time.getMinutes() - 20); // 20 mins ago
  for (let i = 0; i < 20; i++) {
    data.push({
      time: time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      phishing: Math.floor(Math.random() * 5) + 1,
      ocr: Math.floor(Math.random() * 2),
      trashed: Math.floor(Math.random() * 5) + 1,
    });
    time.setMinutes(time.getMinutes() + 1);
  }
  return data;
};

const DashboardView: React.FC<{ status: AppStatus | null }> = ({ status }) => {
  const [showCharts, setShowCharts] = useState(false);
  const [chartData, setChartData] = useState(generateMockData());

  useEffect(() => {
    if (!showCharts) return;
    const interval = setInterval(() => {
      setChartData(prev => {
        const newData = [...prev.slice(1)];
        const now = new Date();
        newData.push({
          time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          phishing: Math.floor(Math.random() * 8),
          ocr: Math.floor(Math.random() * 3),
          trashed: Math.floor(Math.random() * 8),
        });
        return newData;
      });
    }, 3000);
    return () => clearInterval(interval);
  }, [showCharts]);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="flex flex-col gap-6 flex-1 h-full"
    >
      <div className="bento-card bg-black/40 border border-brand-green/20 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-brand-green/20 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-brand-green" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white uppercase tracking-widest">Motor Anubis Ativo</h2>
            <p className="text-xs text-slate-400 font-mono">Última checagem: {status?.stats.lastCheck || 'Agora'}</p>
          </div>
        </div>
        {showCharts && (
          <button 
            onClick={() => setShowCharts(false)}
            className="px-4 py-2 border border-border-slate rounded hover:bg-white/5 text-xs font-bold uppercase tracking-widest text-slate-300 transition-colors"
          >
            Fechar Gráficos
          </button>
        )}
      </div>

      <div className={`grid grid-cols-12 gap-6 transition-all duration-500`}>
        <div 
          onClick={() => setShowCharts(true)}
          className={`col-span-4 bento-card bg-black/30 border border-brand-primary/20 flex flex-col justify-center items-center relative overflow-hidden group cursor-pointer transition-all ${showCharts ? 'py-6' : 'py-12'}`}
        >
          <div className="absolute inset-0 bg-brand-primary/5 group-hover:bg-brand-primary/10 transition-colors" />
          <ShieldAlert className={`${showCharts ? 'w-6 h-6 mb-2' : 'w-8 h-8 mb-4'} text-brand-primary z-10 opacity-80 transition-all`} />
          <p className="text-[10px] text-slate-400 uppercase mb-1 tracking-widest font-bold z-10 text-center">Phishings Detectados</p>
          <p className={`${showCharts ? 'text-3xl' : 'text-5xl'} font-bold text-brand-primary font-mono z-10 transition-all`}>{status?.stats.phishDetected || 0}</p>
        </div>

        <div 
          onClick={() => setShowCharts(true)}
          className={`col-span-4 bento-card bg-black/30 border border-brand-blue/20 flex flex-col justify-center items-center relative overflow-hidden group cursor-pointer transition-all ${showCharts ? 'py-6' : 'py-12'}`}
        >
          <div className="absolute inset-0 bg-brand-blue/5 group-hover:bg-brand-blue/10 transition-colors" />
          <ImageIcon className={`${showCharts ? 'w-6 h-6 mb-2' : 'w-8 h-8 mb-4'} text-brand-blue z-10 opacity-80 transition-all`} />
          <p className="text-[10px] text-slate-400 uppercase mb-1 tracking-widest font-bold z-10 text-center">Phishing via Imagem</p>
          <p className={`${showCharts ? 'text-3xl' : 'text-5xl'} font-bold text-brand-blue font-mono z-10 transition-all`}>{status?.stats.phishImageDetected || 0}</p>
        </div>

        <div 
          onClick={() => setShowCharts(true)}
          className={`col-span-4 bento-card bg-black/30 border border-slate-600/50 flex flex-col justify-center items-center relative overflow-hidden group cursor-pointer transition-all ${showCharts ? 'py-6' : 'py-12'}`}
        >
          <div className="absolute inset-0 bg-slate-500/5 group-hover:bg-slate-500/10 transition-colors" />
          <Trash2 className={`${showCharts ? 'w-6 h-6 mb-2' : 'w-8 h-8 mb-4'} text-slate-400 z-10 opacity-80 transition-all`} />
          <p className="text-[10px] text-slate-400 uppercase mb-1 tracking-widest font-bold z-10 text-center">E-mails Lixeira</p>
          <p className={`${showCharts ? 'text-3xl' : 'text-5xl'} font-bold text-slate-300 font-mono z-10 transition-all`}>{status?.stats.emailsTrashed || 0}</p>
        </div>
      </div>

      {/* ─── Alertas de Imagem em E-mails (Vision Engine) ─── */}
      <EmailImageAlerts />

      <AnimatePresence>
        {showCharts && (
          <motion.div 
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: 'auto', marginTop: 10 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            className="flex-1 min-h-[400px] bento-card bg-[#0A0A0C] border border-border-slate flex flex-col overflow-hidden"
          >
            <div className="flex items-center gap-3 mb-6">
              <Activity className="text-brand-primary" size={20} />
              <h3 className="text-sm font-bold uppercase tracking-widest text-white">Análise de Tráfego em Tempo Real</h3>
              <div className="ml-auto flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-brand-primary animate-pulse" />
                <span className="text-[10px] font-mono text-brand-primary uppercase">Live Stream</span>
              </div>
            </div>

            <div className="flex-1 w-full h-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorPhish" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F1502F" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#F1502F" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorOcr" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorTrash" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#94A3B8" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#94A3B8" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                  <XAxis dataKey="time" stroke="#ffffff40" tick={{ fill: '#ffffff40', fontSize: 10 }} tickMargin={10} />
                  <YAxis stroke="#ffffff40" tick={{ fill: '#ffffff40', fontSize: 10 }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0F0F13', borderColor: '#333', borderRadius: '8px' }}
                    itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                    labelStyle={{ fontSize: '10px', color: '#888', marginBottom: '4px' }}
                  />
                  <Area type="monotone" name="Phishing Bloqueado" dataKey="phishing" stroke="#F1502F" strokeWidth={2} fillOpacity={1} fill="url(#colorPhish)" />
                  <Area type="monotone" name="OCR Detecção" dataKey="ocr" stroke="#3B82F6" strokeWidth={2} fillOpacity={1} fill="url(#colorOcr)" />
                  <Area type="monotone" name="Movidos Lixeira" dataKey="trashed" stroke="#94A3B8" strokeWidth={2} fillOpacity={1} fill="url(#colorTrash)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default DashboardView;
