import React, { useState } from 'react';
import axios from 'axios';
import { Mail } from 'lucide-react';

export default function GoogleLoginButton() {
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/auth/google/url');
      window.location.href = res.data.url;
    } catch (e) {
      console.error(e);
      alert('Failed to initialize Google Login');
      setLoading(false);
    }
  };

  return (
    <button 
      onClick={handleLogin}
      disabled={loading}
      className="flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 border bg-white text-black border-white shadow-[0_4px_10px_rgba(255,255,255,0.2)] hover:bg-slate-200 w-full justify-center disabled:opacity-50 font-bold uppercase tracking-wider text-xs mt-4"
    >
      <Mail className="w-4 h-4" />
      {loading ? 'Redirecionando...' : 'Conectar Gmail'}
    </button>
  );
}
