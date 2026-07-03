import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Mail, Lock, User, ArrowRight } from 'lucide-react';
import GoogleLoginButton from '../components/GoogleLoginButton';

export default function RegisterView() {
  const [formData, setFormData] = useState({ name: '', email: '', password: '', confirm: '' });
  const navigate = useNavigate();

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulate registration
    console.log("Registrando usuário:", formData);
    // After mock registration, send them to the dashboard
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#050505] text-slate-300 font-sans flex items-center justify-center relative overflow-hidden">
      {/* Background Effects */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-20%] right-[-10%] w-[50%] h-[50%] bg-brand-primary/10 blur-[120px] rounded-full" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMiIgY3k9IjIiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wNSkiLz48L3N2Zz4=')] opacity-20" />
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md relative z-10 bg-[#0F0F13] border border-border-slate rounded-2xl p-8 shadow-2xl shadow-black"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 bg-brand-primary rounded-lg flex items-center justify-center shadow-[0_0_20px_rgba(241,80,47,0.4)] mb-4">
            <Shield className="text-white" size={24} />
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight uppercase italic">Criar Conta</h2>
          <p className="text-slate-500 text-sm mt-1">Junte-se à rede de defesa Anubis</p>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Nome Completo</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <User size={16} className="text-slate-500" />
              </div>
              <input 
                type="text" 
                required
                className="w-full bg-[#1A1A20] border border-border-slate text-white text-sm rounded-lg focus:ring-brand-primary focus:border-brand-primary block pl-10 p-3 outline-none transition-all" 
                placeholder="John Doe"
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">E-mail</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Mail size={16} className="text-slate-500" />
              </div>
              <input 
                type="email" 
                required
                className="w-full bg-[#1A1A20] border border-border-slate text-white text-sm rounded-lg focus:ring-brand-primary focus:border-brand-primary block pl-10 p-3 outline-none transition-all" 
                placeholder="seu@email.com"
                value={formData.email}
                onChange={e => setFormData({...formData, email: e.target.value})}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Senha</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock size={16} className="text-slate-500" />
              </div>
              <input 
                type="password" 
                required
                className="w-full bg-[#1A1A20] border border-border-slate text-white text-sm rounded-lg focus:ring-brand-primary focus:border-brand-primary block pl-10 p-3 outline-none transition-all" 
                placeholder="••••••••"
                value={formData.password}
                onChange={e => setFormData({...formData, password: e.target.value})}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Confirmar Senha</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock size={16} className="text-slate-500" />
              </div>
              <input 
                type="password" 
                required
                className="w-full bg-[#1A1A20] border border-border-slate text-white text-sm rounded-lg focus:ring-brand-primary focus:border-brand-primary block pl-10 p-3 outline-none transition-all" 
                placeholder="••••••••"
                value={formData.confirm}
                onChange={e => setFormData({...formData, confirm: e.target.value})}
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-brand-primary text-white font-bold uppercase tracking-wider text-sm rounded-lg hover:bg-brand-primary/90 transition-all shadow-[0_0_20px_rgba(241,80,47,0.3)] mt-2"
          >
            Alistamento
            <ArrowRight size={18} />
          </button>
        </form>

        <div className="mt-6 flex items-center">
          <div className="flex-1 border-t border-border-slate"></div>
          <span className="px-3 text-xs text-slate-500 uppercase tracking-widest">Ou via Google</span>
          <div className="flex-1 border-t border-border-slate"></div>
        </div>

        <div className="mt-6 flex justify-center">
          <GoogleLoginButton />
        </div>

        <div className="mt-8 text-center">
          <p className="text-xs text-slate-500">
            Já possui acesso militar?{' '}
            <Link to="/login" className="text-brand-primary hover:text-white transition-colors">Faça Login</Link>
          </p>
          <p className="text-xs text-slate-500 mt-2">
            <Link to="/" className="hover:text-white transition-colors underline">Voltar para a base</Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
