import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import axios from 'axios';
import { ShieldAlert, Trash2, Plus } from 'lucide-react';

export default function BlockedUrlsView() {
  const [urls, setUrls] = useState<string[]>([]);
  const [newUrl, setNewUrl] = useState('');

  useEffect(() => {
    fetchUrls();
  }, []);

  const fetchUrls = async () => {
    try {
      const res = await axios.get('/api/blacklist/urls');
      setUrls(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error(e);
      setUrls([]);
    }
  };

  const addUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl) return;
    try {
      await axios.post('/api/blacklist/urls', { url: newUrl });
      setNewUrl('');
      fetchUrls();
    } catch (e) {
      console.error(e);
    }
  };

  const removeUrl = async (url: string) => {
    try {
      await axios.delete(`/api/blacklist/urls/${encodeURIComponent(url)}`);
      fetchUrls();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl w-full mx-auto space-y-6"
    >
      <div className="bento-card bg-black/30">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-border-slate">
          <ShieldAlert className="text-brand-primary" />
          <h2 className="text-xl font-bold uppercase tracking-widest text-white">URLs Bloqueadas (IOCs)</h2>
        </div>
        
        <form onSubmit={addUrl} className="flex gap-4 mb-6">
          <input 
            type="text"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            placeholder="Adicionar nova URL (ex: evil-phishing.com)"
            className="flex-1 bg-black/40 border border-border-slate rounded-xl p-3 font-mono text-xs focus:outline-none focus:border-brand-primary/40 text-white"
          />
          <button 
            type="submit"
            className="px-6 py-3 bg-brand-primary text-white font-bold rounded-xl flex items-center gap-2 hover:bg-brand-primary/80 transition-all uppercase tracking-widest text-xs"
          >
            <Plus className="w-4 h-4" />
            Adicionar
          </button>
        </form>

        <div className="space-y-2">
          {urls.length === 0 ? (
            <div className="text-center py-8 text-slate-500 font-mono text-xs uppercase">Nenhuma URL bloqueada.</div>
          ) : (
            urls.map((url) => (
              <div key={url} className="flex items-center justify-between p-4 bg-black/40 border border-border-slate rounded-xl hover:border-slate-700 transition-colors">
                <span className="font-mono text-sm text-slate-300">{url}</span>
                <button 
                  onClick={() => removeUrl(url)}
                  className="text-slate-500 hover:text-red-500 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </motion.div>
  );
}
