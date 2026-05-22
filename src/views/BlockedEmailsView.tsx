import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import axios from 'axios';
import { ShieldAlert, Trash2, Plus } from 'lucide-react';

export default function BlockedEmailsView() {
  const [emails, setEmails] = useState<string[]>([]);
  const [newEmail, setNewEmail] = useState('');

  useEffect(() => {
    fetchEmails();
  }, []);

  const fetchEmails = async () => {
    try {
      const res = await axios.get('/api/blacklist/emails');
      setEmails(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error(e);
      setEmails([]);
    }
  };

  const addEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail) return;
    try {
      await axios.post('/api/blacklist/emails', { email: newEmail });
      setNewEmail('');
      fetchEmails();
    } catch (e) {
      console.error(e);
    }
  };

  const removeEmail = async (email: string) => {
    try {
      await axios.delete(`/api/blacklist/emails/${encodeURIComponent(email)}`);
      fetchEmails();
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
          <h2 className="text-xl font-bold uppercase tracking-widest text-white">E-mails Bloqueados (Remetentes)</h2>
        </div>
        
        <form onSubmit={addEmail} className="flex gap-4 mb-6">
          <input 
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="Adicionar e-mail malicioso (ex: scammer@bad.com)"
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
          {emails.length === 0 ? (
            <div className="text-center py-8 text-slate-500 font-mono text-xs uppercase">Nenhum e-mail bloqueado.</div>
          ) : (
            emails.map((email) => (
              <div key={email} className="flex items-center justify-between p-4 bg-black/40 border border-border-slate rounded-xl hover:border-slate-700 transition-colors">
                <span className="font-mono text-sm text-slate-300">{email}</span>
                <button 
                  onClick={() => removeEmail(email)}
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
