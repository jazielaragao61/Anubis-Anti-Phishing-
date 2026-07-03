import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  AlertTriangle, Eye, CheckCircle, X, ChevronDown, ChevronUp,
  Mail, Image as ImageIcon, Shield, Clock, XCircle, Bell, BellOff
} from 'lucide-react';
import axios from 'axios';

type ImageAlert = {
  id: number;
  sender_email: string;
  subject: string;
  image_filename: string;
  vision_score: number;
  confidence: number;
  tags: string[];
  is_suspicious: boolean;
  action_taken: string;
  created_at: string;
  dismissed: boolean;
};

function getSeverityConfig(score: number) {
  if (score >= 70) return { 
    color: 'red', 
    label: 'CRÍTICO', 
    bg: 'bg-red-500/10', 
    border: 'border-red-500/30',
    text: 'text-red-400',
    glow: 'shadow-[0_0_15px_rgba(239,68,68,0.15)]'
  };
  if (score >= 40) return { 
    color: 'amber', 
    label: 'SUSPEITO', 
    bg: 'bg-amber-500/10', 
    border: 'border-amber-500/30',
    text: 'text-amber-400',
    glow: 'shadow-[0_0_15px_rgba(245,158,11,0.15)]'
  };
  return { 
    color: 'green', 
    label: 'SEGURO', 
    bg: 'bg-brand-green/10', 
    border: 'border-brand-green/30',
    text: 'text-brand-green',
    glow: ''
  };
}

function AlertCard({ alert, onDismiss }: { alert: ImageAlert; onDismiss: (id: number) => void }) {
  const [expanded, setExpanded] = useState(false);
  const severity = getSeverityConfig(alert.vision_score);
  
  const actionLabel = {
    quarantined: 'E-mail movido para lixeira',
    none: 'Nenhuma ação automática',
  }[alert.action_taken] || alert.action_taken;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20, height: 0, marginBottom: 0 }}
      className={`${severity.bg} ${severity.border} ${severity.glow} border rounded-xl overflow-hidden transition-all`}
    >
      {/* Main Row */}
      <div className="p-4 flex items-start gap-4">
        {/* Severity Icon */}
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
          alert.is_suspicious ? 'bg-red-500/20' : 'bg-brand-green/20'
        }`}>
          {alert.is_suspicious 
            ? <AlertTriangle size={20} className="text-red-500" />
            : <CheckCircle size={20} className="text-brand-green" />
          }
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Alert Message */}
          <p className={`text-sm font-bold ${severity.text} mb-1`}>
            {alert.is_suspicious 
              ? '⚠ Este e-mail possui uma imagem suspeita que pode ser phishing!'
              : 'Imagem verificada — nenhuma anomalia detectada.'
            }
          </p>
          
          {/* Email Details */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mb-2">
            <div className="flex items-center gap-1.5">
              <Mail size={11} className="text-slate-500" />
              <span className="text-[10px] font-mono text-slate-400 truncate max-w-[200px]" title={alert.sender_email}>
                {alert.sender_email}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <ImageIcon size={11} className="text-slate-500" />
              <span className="text-[10px] font-mono text-slate-400">{alert.image_filename}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock size={11} className="text-slate-500" />
              <span className="text-[10px] font-mono text-slate-500">{alert.created_at}</span>
            </div>
          </div>

          {/* Subject */}
          <p className="text-xs text-slate-300 italic truncate" title={alert.subject}>
            Assunto: "{alert.subject}"
          </p>

          {/* Tags */}
          <div className="flex flex-wrap gap-1.5 mt-2">
            {alert.tags.map((tag, i) => (
              <span 
                key={i}
                className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                  tag.startsWith('Clean') || tag.startsWith('CLEAN')
                    ? 'bg-brand-green/10 text-brand-green border border-brand-green/20'
                    : tag.startsWith('CRITICAL')
                      ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                      : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                }`}
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Right: Score + Actions */}
        <div className="flex flex-col items-end gap-2 flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className={`text-lg font-bold font-mono ${severity.text}`}>
              {alert.vision_score}
            </div>
            <span className={`text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${severity.bg} ${severity.text} border ${severity.border}`}>
              {severity.label}
            </span>
          </div>
          
          <div className="flex items-center gap-1">
            <button 
              onClick={() => setExpanded(!expanded)}
              className="p-1.5 rounded-lg hover:bg-white/5 transition-colors"
              title="Detalhes"
            >
              {expanded ? <ChevronUp size={14} className="text-slate-500" /> : <ChevronDown size={14} className="text-slate-500" />}
            </button>
            <button 
              onClick={() => onDismiss(alert.id)}
              className="p-1.5 rounded-lg hover:bg-white/5 transition-colors"
              title="Dispensar alerta"
            >
              <X size={14} className="text-slate-500 hover:text-slate-300" />
            </button>
          </div>
        </div>
      </div>

      {/* Expanded Details */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="px-4 pb-4"
          >
            <div className="border-t border-white/5 pt-3 grid grid-cols-3 gap-3">
              <div className="bg-black/30 rounded-lg p-3">
                <p className="text-[9px] text-slate-500 uppercase tracking-widest font-bold mb-1">Vision Score</p>
                <p className={`text-xl font-bold font-mono ${severity.text}`}>{alert.vision_score}</p>
              </div>
              <div className="bg-black/30 rounded-lg p-3">
                <p className="text-[9px] text-slate-500 uppercase tracking-widest font-bold mb-1">Confiança</p>
                <p className="text-xl font-bold font-mono text-white">{Math.round(alert.confidence * 100)}%</p>
              </div>
              <div className="bg-black/30 rounded-lg p-3">
                <p className="text-[9px] text-slate-500 uppercase tracking-widest font-bold mb-1">Ação Tomada</p>
                <p className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">
                  {alert.action_taken === 'quarantined' ? (
                    <span className="text-brand-primary flex items-center gap-1">
                      <Shield size={10} /> Quarentena
                    </span>
                  ) : (
                    <span className="text-slate-500">Monitorando</span>
                  )}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function EmailImageAlerts() {
  const [alerts, setAlerts] = useState<ImageAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [alertCount, setAlertCount] = useState(0);

  useEffect(() => {
    fetchAlerts();
    fetchCount();
    
    // Poll a cada 10 segundos para novos alertas
    const interval = setInterval(() => {
      fetchAlerts();
      fetchCount();
    }, 10000);
    
    return () => clearInterval(interval);
  }, []);

  const fetchAlerts = async () => {
    try {
      const res = await axios.get('/api/alerts/images');
      setAlerts(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchCount = async () => {
    try {
      const res = await axios.get('/api/alerts/images/count');
      setAlertCount(res.data.count);
    } catch (e) {
      console.error(e);
    }
  };

  const dismissAlert = async (id: number) => {
    try {
      await axios.post(`/api/alerts/images/${id}/dismiss`);
      setAlerts(prev => prev.filter(a => a.id !== id));
      setAlertCount(prev => Math.max(0, prev - 1));
    } catch (e) {
      console.error(e);
    }
  };

  const dismissAll = async () => {
    try {
      await axios.post('/api/alerts/images/dismiss-all');
      setAlerts([]);
      setAlertCount(0);
    } catch (e) {
      console.error(e);
    }
  };

  const suspiciousAlerts = alerts.filter(a => a.is_suspicious);
  const cleanAlerts = alerts.filter(a => !a.is_suspicious);

  if (loading) return null;
  if (alerts.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-3"
    >
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Eye size={18} className="text-brand-blue" />
            {alertCount > 0 && (
              <motion.span 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center text-[8px] font-bold text-white"
              >
                {alertCount}
              </motion.span>
            )}
          </div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-white">
            Alertas de Imagem em E-mails
          </h3>
          <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">
            Vision Engine • OpenCV Auto-Scan
          </span>
        </div>
        
        {suspiciousAlerts.length > 0 && (
          <button 
            onClick={dismissAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-slate hover:bg-white/5 transition-colors"
          >
            <BellOff size={12} className="text-slate-500" />
            <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Dispensar Todos</span>
          </button>
        )}
      </div>

      {/* Alert Cards */}
      <AnimatePresence>
        {suspiciousAlerts.map(alert => (
          <AlertCard key={alert.id} alert={alert} onDismiss={dismissAlert} />
        ))}
        {cleanAlerts.slice(0, 3).map(alert => (
          <AlertCard key={alert.id} alert={alert} onDismiss={dismissAlert} />
        ))}
      </AnimatePresence>
    </motion.div>
  );
}
