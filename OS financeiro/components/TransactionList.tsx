
import React, { useState } from 'react';
import { Transaction } from '../types.ts';

interface TransactionListProps {
  transactions: Transaction[];
  onDelete: (id: string) => void;
}

const TransactionList: React.FC<TransactionListProps> = ({ transactions, onDelete }) => {
  const [viewingReceipt, setViewingReceipt] = useState<string | null>(null);

  if (transactions.length === 0) {
    return (
      <div className="py-20 text-center">
        <p className="text-zinc-600 font-black text-[10px] uppercase tracking-[0.5em]">Sistema sem registros</p>
      </div>
    );
  }

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  return (
    <>
      <div className="divide-y divide-white/5">
        {transactions.map((t) => (
          <div key={t.id} className="px-12 py-8 flex justify-between items-center hover:bg-white/[0.02] transition-all group">
            <div className="flex items-center space-x-6">
              <div className={`w-14 h-14 rounded-[1.25rem] flex items-center justify-center text-white text-xl shadow-lg border border-white/10 ${
                t.type === 'GASTO' ? 'bg-bank-red' : 
                t.type === 'RECEBIMENTO' ? 'bg-bank-blue' : 
                'bg-bank-orange'
              }`}>
                {t.type === 'GASTO' ? '↓' : t.type === 'RECEBIMENTO' ? '↑' : '≡'}
              </div>
              <div>
                <div className="flex items-center space-x-3">
                  <h4 className="font-black text-lg text-zinc-100 tracking-tighter">
                    {t.type === 'OS' && t.osNumber ? `OS #${t.osNumber}` : t.description}
                  </h4>
                  {t.type === 'OS' && t.client && <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">{t.client}</span>}
                </div>
                <div className="flex items-center space-x-3 mt-2">
                  <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-lg border ${
                    t.paymentMethod === 'CREDITO' ? 'border-bank-red/30 text-bank-red bg-bank-red/5' : 'border-white/10 text-zinc-500'
                  }`}>
                    {t.type === 'OS' ? (t.shift || 'INTEGRAL') : (t.paymentMethod || 'OUTRO')}
                  </span>
                  {t.bankName && (
                    <span className="text-[10px] font-black text-bank-blue uppercase tracking-widest">{t.bankName}</span>
                  )}
                  <span className="text-zinc-700 font-black">•</span>
                  <span className="text-[10px] font-bold text-zinc-500">{new Date(t.date).toLocaleDateString('pt-BR')}</span>
                  {t.receiptUrl && (
                    <button onClick={() => setViewingReceipt(t.receiptUrl!)} className="text-[9px] bg-white/5 text-zinc-400 font-black px-2 py-0.5 rounded-lg hover:bg-white hover:text-black transition-all">Ver Mídia</button>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-8">
              <span className={`text-xl font-black ${
                t.type === 'GASTO' ? 'text-bank-red' : 
                t.type === 'RECEBIMENTO' ? 'text-bank-blue' : 
                'text-bank-orange'
              }`}>
                {t.type === 'GASTO' ? '-' : ''}{formatCurrency(t.amount)}
              </span>
              <button 
                onClick={() => onDelete(t.id)}
                className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-700 hover:text-bank-red hover:bg-bank-red/10 transition-all opacity-0 group-hover:opacity-100"
              >
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>

      {viewingReceipt && (
        <div className="fixed inset-0 z-[100] bg-bank-bg/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 animate-in fade-in duration-300" onClick={() => setViewingReceipt(null)}>
          <img src={viewingReceipt} className="max-w-full max-h-[85vh] rounded-[2.5rem] shadow-[0_0_50px_rgba(0,0,0,0.5)] border border-white/10" alt="Recibo" />
          <button className="mt-10 bg-white text-black px-12 py-5 rounded-full font-black text-xs uppercase tracking-widest shadow-2xl">Fechar Visualização</button>
        </div>
      )}
    </>
  );
};

export default TransactionList;
