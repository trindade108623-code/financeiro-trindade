import React, { useState } from 'react';

interface LoginProps {
  onLogin: () => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username === 'trindade01' && password === '130101') {
      onLogin();
    } else {
      setError('Credenciais inválidas.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-black px-4">
      <div className="max-w-md w-full space-y-8 bg-white p-10 rounded-3xl shadow-2xl border border-white/10">
        <div className="text-center">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white font-black text-3xl mx-auto mb-4 shadow-xl">F</div>
          <h2 className="text-[10px] font-black text-blue-600 tracking-[0.3em] uppercase mb-2">Segurança Máxima</h2>
          <h1 className="text-4xl font-black text-black tracking-tight">Financeiro Pro</h1>
        </div>
        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Usuário</label>
            <input
              type="text"
              required
              className="w-full px-4 py-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-black font-bold focus:ring-4 focus:ring-blue-500/10 focus:border-blue-600 focus:outline-none transition-all"
              placeholder="trindade01"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Senha Secreta</label>
            <input
              type="password"
              required
              className="w-full px-4 py-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-black font-bold focus:ring-4 focus:ring-blue-500/10 focus:border-blue-600 focus:outline-none transition-all"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <div className="text-red-600 text-xs text-center font-black uppercase tracking-widest">{error}</div>}

          <button
            type="submit"
            className="w-full bg-black text-white py-5 rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-blue-600 transition-all shadow-xl active:scale-95"
          >
            Acessar Sistema
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;