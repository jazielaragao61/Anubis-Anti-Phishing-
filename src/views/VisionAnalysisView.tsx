import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Eye, Upload, AlertTriangle, CheckCircle, XCircle, Loader2, 
  Trash2, Clock, FileImage, ChevronDown, ChevronUp, Info,
  Zap, BarChart3, Palette, Type, Activity, Waves
} from 'lucide-react';
import axios from 'axios';

type VisionResult = {
  is_suspicious: boolean;
  vision_score: number;
  confidence: number;
  tags: string[];
  diagnostics: {
    file_size_mb: number;
    dimensions: { width: number; height: number } | null;
    heuristics: Record<string, any>;
  };
};

type ScanHistoryItem = {
  id: number;
  filename: string;
  is_suspicious: boolean;
  vision_score: number;
  confidence: number;
  tags: string[];
  diagnostics: any;
  scanned_at: string;
};

const HEURISTIC_ICONS: Record<string, React.ReactNode> = {
  brightness: <Zap size={14} />,
  contours: <Activity size={14} />,
  color_variance: <Palette size={14} />,
  text_regions: <Type size={14} />,
  histogram: <BarChart3 size={14} />,
  noise: <Waves size={14} />,
};

const HEURISTIC_LABELS: Record<string, string> = {
  brightness: 'Brilho',
  contours: 'Contornos/Bordas',
  color_variance: 'Variância de Cor',
  text_regions: 'Regiões de Texto',
  histogram: 'Histograma',
  noise: 'Ruído',
};

function ScoreGauge({ score, size = 140 }: { score: number; size?: number }) {
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 100) * circumference;
  
  const getColor = () => {
    if (score >= 70) return '#ef4444';
    if (score >= 40) return '#f59e0b';
    return '#22c55e';
  };

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke="#1e293b" strokeWidth="8"
        />
        <motion.circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke={getColor()} strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference - progress }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
          style={{
            filter: `drop-shadow(0 0 8px ${getColor()}60)`
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span 
          className="text-3xl font-bold font-mono"
          style={{ color: getColor() }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          {score}
        </motion.span>
        <span className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">Risk Score</span>
      </div>
    </div>
  );
}

function HeuristicCard({ name, data }: { name: string; data: any }) {
  const [expanded, setExpanded] = useState(false);
  const triggered = data?.triggered;

  return (
    <motion.div
      layout
      className={`border rounded-xl p-3 transition-all cursor-pointer ${
        triggered 
          ? 'border-brand-primary/40 bg-brand-primary/5' 
          : 'border-border-slate bg-black/20'
      }`}
      onClick={() => setExpanded(!expanded)}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${
            triggered ? 'bg-brand-primary/20 text-brand-primary' : 'bg-slate-800 text-slate-500'
          }`}>
            {HEURISTIC_ICONS[name] || <Info size={14} />}
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-white">
            {HEURISTIC_LABELS[name] || name}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {triggered ? (
            <span className="text-[9px] font-bold uppercase tracking-widest text-brand-primary bg-brand-primary/10 px-2 py-0.5 rounded-full">
              Alerta
            </span>
          ) : (
            <span className="text-[9px] font-bold uppercase tracking-widest text-brand-green bg-brand-green/10 px-2 py-0.5 rounded-full">
              OK
            </span>
          )}
          {expanded ? <ChevronUp size={14} className="text-slate-500" /> : <ChevronDown size={14} className="text-slate-500" />}
        </div>
      </div>
      
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-3 pt-3 border-t border-border-slate"
          >
            <pre className="text-[10px] font-mono text-slate-400 whitespace-pre-wrap overflow-x-auto">
              {JSON.stringify(data, null, 2)}
            </pre>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function VisionAnalysisView() {
  const [isDragging, setIsDragging] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [filename, setFilename] = useState('');
  const [result, setResult] = useState<VisionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await axios.get('/api/vision/history');
      setHistory(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const processFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Por favor, selecione um arquivo de imagem válido.');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setError('Arquivo muito grande (máx: 15 MB).');
      return;
    }

    setError(null);
    setResult(null);
    setFilename(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  }, [processFile]);

  const analyzeImage = async () => {
    if (!previewUrl) return;

    setAnalyzing(true);
    setError(null);
    setResult(null);

    try {
      const res = await axios.post('/api/vision/analyze', {
        imageData: previewUrl,
        filename
      }, {
        // Increase limit for large base64 payloads
        maxBodyLength: 20 * 1024 * 1024,
        maxContentLength: 20 * 1024 * 1024,
      });

      setResult(res.data);
      fetchHistory();
    } catch (e: any) {
      setError(e.response?.data?.error || e.response?.data?.details || 'Erro ao analisar imagem. Verifique se o Python3 e OpenCV estão instalados.');
    } finally {
      setAnalyzing(false);
    }
  };

  const clearAll = () => {
    setPreviewUrl(null);
    setFilename('');
    setResult(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const deleteHistoryItem = async (id: number) => {
    try {
      await axios.delete(`/api/vision/history/${id}`);
      setHistory(prev => prev.filter(h => h.id !== id));
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="flex flex-col gap-6 flex-1"
    >
      {/* Header Banner */}
      <div className="bento-card bg-black/40 border border-brand-blue/20 flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-brand-blue/20 flex items-center justify-center">
          <Eye className="w-6 h-6 text-brand-blue" />
        </div>
        <div className="flex-1">
          <h2 className="text-lg font-bold text-white uppercase tracking-widest">Anubis Vision Engine</h2>
          <p className="text-xs text-slate-400 font-mono">OpenCV • Análise heurística de imagens • Detecção de phishing visual</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-brand-blue animate-pulse" />
          <span className="text-[9px] font-mono text-brand-blue uppercase tracking-widest font-bold">Engine Ready</span>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Upload Area */}
        <div className="col-span-5 flex flex-col gap-4">
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => !previewUrl && fileInputRef.current?.click()}
            className={`bento-card border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center min-h-[280px] relative overflow-hidden ${
              isDragging 
                ? 'border-brand-blue bg-brand-blue/5' 
                : previewUrl 
                  ? 'border-border-slate' 
                  : 'border-border-slate hover:border-brand-blue/40 hover:bg-brand-blue/5'
            }`}
          >
            {previewUrl ? (
              <>
                <img 
                  src={previewUrl} 
                  alt="Preview" 
                  className="max-h-[240px] max-w-full object-contain rounded-lg"
                />
                <div className="flex items-center gap-2 mt-3">
                  <FileImage size={12} className="text-slate-500" />
                  <span className="text-[10px] font-mono text-slate-400 truncate max-w-[200px]">{filename}</span>
                </div>
              </>
            ) : (
              <>
                <Upload size={32} className={`mb-3 transition-colors ${isDragging ? 'text-brand-blue' : 'text-slate-600'}`} />
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mb-1">
                  {isDragging ? 'Solte a imagem aqui' : 'Arraste e solte'}
                </p>
                <p className="text-[10px] text-slate-600 font-mono">ou clique para selecionar • PNG, JPG, WEBP</p>
              </>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />

          <div className="flex gap-2">
            <button
              onClick={analyzeImage}
              disabled={!previewUrl || analyzing}
              className="flex-1 py-3 bg-brand-blue text-white font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-brand-blue/80 transition-all uppercase tracking-widest text-xs disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {analyzing ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Analisando...
                </>
              ) : (
                <>
                  <Eye size={14} />
                  Analisar Imagem
                </>
              )}
            </button>
            {previewUrl && (
              <button
                onClick={clearAll}
                className="px-4 py-3 border border-border-slate rounded-xl hover:bg-white/5 transition-all"
              >
                <Trash2 size={14} className="text-slate-400" />
              </button>
            )}
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="bento-card bg-red-500/5 border border-red-500/30 flex items-start gap-3"
            >
              <XCircle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-red-400">{error}</p>
            </motion.div>
          )}
        </div>

        {/* Result Area */}
        <div className="col-span-7 flex flex-col gap-4">
          <AnimatePresence mode="wait">
            {analyzing ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="bento-card bg-black/30 flex flex-col items-center justify-center min-h-[380px]"
              >
                <div className="relative">
                  <div className="w-20 h-20 rounded-full border-2 border-brand-blue/20 border-t-brand-blue animate-spin" />
                  <Eye size={24} className="absolute inset-0 m-auto text-brand-blue" />
                </div>
                <p className="text-xs text-slate-400 uppercase tracking-widest font-bold mt-6">Processando via OpenCV</p>
                <p className="text-[10px] text-slate-600 font-mono mt-1">Executando 6 heurísticas de detecção...</p>
              </motion.div>
            ) : result ? (
              <motion.div
                key="result"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col gap-4"
              >
                {/* Score Card */}
                <div className={`bento-card flex items-center gap-6 border ${
                  result.is_suspicious 
                    ? 'bg-red-500/5 border-red-500/20' 
                    : 'bg-brand-green/5 border-brand-green/20'
                }`}>
                  <ScoreGauge score={result.vision_score} />
                  
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      {result.is_suspicious ? (
                        <AlertTriangle size={18} className="text-red-500" />
                      ) : (
                        <CheckCircle size={18} className="text-brand-green" />
                      )}
                      <span className={`text-sm font-bold uppercase tracking-widest ${
                        result.is_suspicious ? 'text-red-400' : 'text-brand-green'
                      }`}>
                        {result.is_suspicious ? 'Imagem Suspeita' : 'Imagem Segura'}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-4 mb-3">
                      <div className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">
                        Confiança: <span className="text-white">{Math.round(result.confidence * 100)}%</span>
                      </div>
                      {result.diagnostics.dimensions && (
                        <div className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">
                          {result.diagnostics.dimensions.width}×{result.diagnostics.dimensions.height}px
                        </div>
                      )}
                      <div className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">
                        {result.diagnostics.file_size_mb} MB
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {result.tags.map((tag, i) => (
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
                </div>

                {/* Heuristic Breakdown */}
                {result.diagnostics.heuristics && Object.keys(result.diagnostics.heuristics).length > 0 && (
                  <div className="bento-card bg-black/30">
                    <div className="flex items-center gap-2 mb-4">
                      <BarChart3 size={14} className="text-brand-blue" />
                      <span className="text-xs font-bold uppercase tracking-widest text-white">Diagnóstico por Heurística</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {Object.entries(result.diagnostics.heuristics).map(([name, data]) => (
                        <HeuristicCard key={name} name={name} data={data} />
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="bento-card bg-black/20 border border-dashed border-border-slate flex flex-col items-center justify-center min-h-[380px]"
              >
                <Eye size={40} className="text-slate-800 mb-4" />
                <p className="text-xs text-slate-600 uppercase tracking-widest font-bold">Nenhuma análise em andamento</p>
                <p className="text-[10px] text-slate-700 font-mono mt-1">Faça upload de uma imagem para iniciar</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Scan History */}
      <div className="bento-card bg-black/30">
        <button 
          onClick={() => setShowHistory(!showHistory)}
          className="flex items-center justify-between w-full"
        >
          <div className="flex items-center gap-2">
            <Clock size={14} className="text-brand-blue" />
            <span className="text-xs font-bold uppercase tracking-widest text-white">
              Histórico de Scans ({history.length})
            </span>
          </div>
          {showHistory ? <ChevronUp size={14} className="text-slate-500" /> : <ChevronDown size={14} className="text-slate-500" />}
        </button>

        <AnimatePresence>
          {showHistory && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 space-y-2 overflow-hidden"
            >
              {history.length === 0 ? (
                <p className="text-[10px] text-slate-600 font-mono text-center py-6">Nenhum scan realizado ainda</p>
              ) : (
                history.map((item) => (
                  <div 
                    key={item.id} 
                    className={`flex items-center gap-4 p-3 rounded-xl border transition-all ${
                      item.is_suspicious 
                        ? 'border-red-500/20 bg-red-500/5' 
                        : 'border-border-slate bg-black/20'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      item.is_suspicious ? 'bg-red-500/20' : 'bg-brand-green/20'
                    }`}>
                      {item.is_suspicious 
                        ? <AlertTriangle size={14} className="text-red-500" />
                        : <CheckCircle size={14} className="text-brand-green" />
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-white truncate">{item.filename}</p>
                      <p className="text-[10px] text-slate-500 font-mono">{item.scanned_at}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-sm font-bold font-mono ${
                        item.vision_score >= 70 ? 'text-red-400' : item.vision_score >= 40 ? 'text-amber-400' : 'text-brand-green'
                      }`}>
                        {item.vision_score}
                      </span>
                      <button 
                        onClick={(e) => { e.stopPropagation(); deleteHistoryItem(item.id); }}
                        className="p-1.5 rounded-lg hover:bg-white/5 transition-colors"
                      >
                        <Trash2 size={12} className="text-slate-600 hover:text-red-400" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
