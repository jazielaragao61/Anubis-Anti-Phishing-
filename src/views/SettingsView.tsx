import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import axios from 'axios';
import { Settings, Save, Key, Shield } from 'lucide-react';

export default function SettingsView() {
  const [googleClientId, setGoogleClientId] = useState('');
  const [googleClientSecret, setGoogleClientSecret] = useState('');
  const [hasSecret, setHasSecret] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await axios.get('/api/settings');
      if (res.data.googleClientId) setGoogleClientId(res.data.googleClientId);
      setHasSecret(res.data.hasGoogleClientSecret);
    } catch (e) {
      console.error(e);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      await axios.post('/api/settings', { googleClientId, googleClientSecret });
      setGoogleClientSecret(''); // Clear it from UI after save
      alert("Configurações salvas com sucesso no SQLite!");
      fetchSettings();
    } catch (e) {
      console.error(e);
      alert("Erro ao salvar configurações");
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-4xl w-full mx-auto space-y-6 flex-1 flex flex-col"
    >
      <div className="bento-card bg-black/30 flex flex-col">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-border-slate">
          <Settings className="text-brand-primary" />
          <h2 className="text-xl font-bold uppercase tracking-widest text-white">Configurações do Sistema</h2>
        </div>
        
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
              <Key className="w-3 h-3 text-brand-primary" />
              Google OAuth Client ID
            </label>
            <input 
              type="text" 
              value={googleClientId}
              onChange={(e) => setGoogleClientId(e.target.value)}
              placeholder="Ex: 123456789-abcdef.apps.googleusercontent.com"
              className="w-full bg-black/40 border border-border-slate rounded-xl p-3 font-mono text-xs focus:outline-none focus:border-brand-primary/40 transition-all text-white"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
              <Shield className="w-3 h-3 text-brand-primary" />
              Google OAuth Client Secret
            </label>
            <input 
              type="password" 
              value={googleClientSecret}
              onChange={(e) => setGoogleClientSecret(e.target.value)}
              placeholder={hasSecret ? "•••••••••••• (Salvo no banco)" : "Cole o seu client secret aqui"}
              className="w-full bg-black/40 border border-border-slate rounded-xl p-3 font-mono text-xs focus:outline-none focus:border-brand-primary/40 transition-all text-white"
            />
          </div>
          
          <button 
            onClick={saveSettings}
            disabled={saving}
            className="w-full py-4 bg-brand-primary text-white font-bold rounded-xl flex items-center justify-center gap-3 hover:bg-brand-primary/80 transition-all uppercase tracking-widest text-xs mt-6"
          >
            {saving ? "Salvando..." : (
              <>
                <Save className="w-4 h-4" />
                Salvar Configurações no Banco de Dados
              </>
            )}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
