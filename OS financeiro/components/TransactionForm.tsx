
import React, { useState, useRef } from 'react';
import { TransactionType, Transaction, PaymentMethod, BankOwner, BankName, OSShift } from '../types.ts';
import { analyzeReceiptImage, analyzeOSImage } from '../geminiService.ts';

interface TransactionFormProps {
  onAdd: (t: Omit<Transaction, 'id'>) => void;
  onCancel: () => void;
}

const TransactionForm: React.FC<TransactionFormProps> = ({ onAdd, onCancel }) => {
  const [type, setType] = useState<TransactionType>('GASTO');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState<number>(0);
  const [category, setCategory] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('PIX');
  const [bankOwner, setBankOwner] = useState<BankOwner | undefined>(undefined);
  const [bankName, setBankName] = useState<BankName | undefined>(undefined);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [receiptUrl, setReceiptUrl] = useState<string | undefined>(undefined);
  
  // Novos estados para OS
  const [client, setClient] = useState('');
  const [osNumber, setOsNumber] = useState('');
  const [shift, setShift] = useState<OSShift>('INTEGRAL');
  const [address, setAddress] = useState('');
  const [activities, setActivities] = useState('');

  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const MAX_WIDTH = 800;
        const scaleSize = MAX_WIDTH / img.width;
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * scaleSize;
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setReceiptUrl(dataUrl);

        if (type === 'OS') {
          const extracted = await analyzeOSImage(dataUrl);
          if (extracted) {
            setClient(extracted.client || '');
            setOsNumber(extracted.osNumber || '');
            setDate(extracted.date || date);
            setShift((extracted.shift as OSShift) || 'INTEGRAL');
            setAddress(extracted.address || '');
            setActivities(extracted.activities || '');
            setAmount(extracted.amount || 0);
            setDescription(`OS #${extracted.osNumber} - ${extracted.client}`);
          }
        } else {
          const extracted = await analyzeReceiptImage(dataUrl);
          if (extracted) {
            setDescription(extracted.description);
            setAmount(extracted.amount);
            setDate(extracted.date);
            setType('GASTO');
          }
        }
        setIsProcessing(false);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Para OS, a descrição é o Cliente + Número se não estiver preenchida
    const finalDescription = type === 'OS' ? (description || `OS #${osNumber} - ${client}`) : description;

    if (!finalDescription || amount <= 0) return;
    
    const needsBank = paymentMethod === 'CREDITO' || paymentMethod === 'DEBITO' || paymentMethod === 'PIX';
    
    onAdd({ 
      type, 
      description: finalDescription, 
      amount, 
      date, 
      category, 
      receiptUrl, 
      paymentMethod,
      bankOwner: needsBank && type !== 'OS' ? bankOwner : undefined,
      bankName: needsBank && type !== 'OS' ? bankName : undefined,
      // Campos de OS
      client: type === 'OS' ? client : undefined,
      osNumber: type === 'OS' ? osNumber : undefined,
      shift: type === 'OS' ? shift : undefined,
      address: type === 'OS' ? address : undefined,
      activities: type === 'OS' ? activities : undefined,
    });
  };

  const needsBankDetails = (paymentMethod === 'CREDITO' || paymentMethod === 'DEBITO' || paymentMethod === 'PIX') && type !== 'OS';

  return (
    <div className="bg-white dark:bg-zinc-900 p-8 rounded-[3rem] shadow-2xl border-4 border-black dark:border-white/10 w-full animate-in slide-in-from-bottom duration-500">
      <div className="flex justify-between items-center mb-8">
        <button 
          onClick={onCancel} 
          className="w-10 h-10 rounded-full bg-slate-100 dark:bg-white/5 flex items-center justify-center text-xl font-bold hover:bg-slate-200 transition-all"
        >
          ✕
        </button>
        <h3 className="text-lg font-black dark:text-white uppercase tracking-tighter">Registrar Operação</h3>
        <div className="w-10"></div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Tipo de Operação */}
        <div className="grid grid-cols-3 gap-2 bg-slate-100 dark:bg-white/5 p-1 rounded-2xl">
          {(['GASTO', 'RECEBIMENTO', 'OS'] as TransactionType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`py-3 text-[10px] font-black rounded-xl transition-all ${
                type === t 
                ? t === 'GASTO' ? 'bg-bank-red text-white' : t === 'RECEBIMENTO' ? 'bg-bank-blue text-white' : 'bg-bank-orange text-white'
                : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Campos Condicionais para OS */}
        {type === 'OS' && (
          <div className="space-y-4 p-4 bg-bank-orange/5 border-2 border-bank-orange/20 rounded-[2rem] animate-in fade-in slide-in-from-top-4">
             <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Cliente</label>
                  <input
                    type="text"
                    className="w-full px-4 py-3 bg-white dark:bg-white/5 border-2 border-slate-200 dark:border-white/10 rounded-xl text-xs font-bold dark:text-white"
                    placeholder="Nome do Cliente"
                    value={client}
                    onChange={(e) => setClient(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Nº da OS</label>
                  <input
                    type="text"
                    className="w-full px-4 py-3 bg-white dark:bg-white/5 border-2 border-slate-200 dark:border-white/10 rounded-xl text-xs font-bold dark:text-white"
                    placeholder="0001"
                    value={osNumber}
                    onChange={(e) => setOsNumber(e.target.value)}
                  />
                </div>
             </div>
             
             <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Turno</label>
                  <select 
                    className="w-full px-4 py-3 bg-white dark:bg-white/5 border-2 border-slate-200 dark:border-white/10 rounded-xl text-xs font-bold dark:text-white appearance-none"
                    value={shift}
                    onChange={(e) => setShift(e.target.value as OSShift)}
                  >
                    <option value="MANHÃ">Manhã</option>
                    <option value="TARDE">Tarde</option>
                    <option value="NOITE">Noite</option>
                    <option value="INTEGRAL">Integral</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Endereço</label>
                  <input
                    type="text"
                    className="w-full px-4 py-3 bg-white dark:bg-white/5 border-2 border-slate-200 dark:border-white/10 rounded-xl text-xs font-bold dark:text-white"
                    placeholder="Rua, Bairro..."
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
             </div>

             <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Atividades Executadas</label>
                <textarea
                  className="w-full px-4 py-3 bg-white dark:bg-white/5 border-2 border-slate-200 dark:border-white/10 rounded-xl text-xs font-bold dark:text-white h-20"
                  placeholder="Descreva o que foi feito..."
                  value={activities}
                  onChange={(e) => setActivities(e.target.value)}
                />
             </div>
          </div>
        )}

        {/* Input Descrição (Sempre visível, mas focado se não for OS) */}
        {type !== 'OS' && (
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">O que foi isso?</label>
            <input
              type="text"
              className="w-full px-6 py-4 bg-slate-50 dark:bg-white/5 border-2 border-slate-200 dark:border-white/10 rounded-2xl text-black dark:text-white font-black focus:border-bank-blue outline-none transition-all"
              placeholder={isProcessing ? "IA LENDO..." : "Ex: Posto Ipiranga, Almoço..."}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>
        )}

        {/* Input Valor */}
        <div className="relative">
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Valor Total</label>
          <span className="absolute left-6 top-[3.25rem] font-black text-bank-blue">R$</span>
          <input
            type="number"
            step="0.01"
            className="w-full pl-14 pr-6 py-5 bg-slate-50 dark:bg-white/5 border-2 border-slate-200 dark:border-white/10 rounded-2xl text-3xl font-black text-black dark:text-white focus:border-bank-blue outline-none transition-all"
            value={amount || ''}
            onChange={(e) => setAmount(Number(e.target.value))}
            required
          />
        </div>

        {/* Métodos de Pagamento (Esconder para OS por enquanto pois é valor a receber) */}
        {type !== 'OS' && (
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Como pagou/recebeu?</label>
              <div className="grid grid-cols-2 gap-2">
                {(['PIX', 'DEBITO', 'CREDITO', 'DINHEIRO'] as PaymentMethod[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setPaymentMethod(m);
                      if (m === 'CREDITO' || m === 'DEBITO' || m === 'PIX') {
                        if (!bankOwner) setBankOwner('MARCOS');
                        if (!bankName) setBankName('BRADESCO');
                      }
                    }}
                    className={`py-3 text-[10px] font-black rounded-xl border-2 transition-all ${
                      paymentMethod === m 
                      ? 'bg-black dark:bg-white text-white dark:text-black border-black dark:border-white shadow-lg' 
                      : 'bg-white dark:bg-transparent text-slate-400 border-slate-200 dark:border-white/10 hover:border-bank-blue'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {needsBankDetails && (
              <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Titular da Conta / Cartão</label>
                  <div className="flex gap-2">
                    {(['MARCOS', 'MARIA'] as BankOwner[]).map((o) => (
                      <button
                        key={o}
                        type="button"
                        onClick={() => setBankOwner(o)}
                        className={`flex-1 py-2 text-[9px] font-black rounded-xl border-2 transition-all ${
                          bankOwner === o 
                          ? 'bg-bank-orange text-white border-bank-orange' 
                          : 'bg-slate-50 dark:bg-white/5 text-slate-400 border-slate-200 dark:border-white/10'
                        }`}
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Instituição Financeira</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['BRADESCO', 'PERNAMBUCANAS', 'NEON', 'NUBANK', 'OUTROS'] as BankName[]).map((bn) => (
                      <button
                        key={bn}
                        type="button"
                        onClick={() => setBankName(bn)}
                        className={`py-2 text-[8px] font-black rounded-xl border-2 transition-all ${
                          bankName === bn 
                          ? 'bg-bank-blue text-white border-bank-blue' 
                          : 'bg-slate-50 dark:bg-white/5 text-slate-400 border-slate-200 dark:border-white/10'
                        }`}
                      >
                        {bn}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Data e Foto */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Quando?</label>
            <input
              type="date"
              className="w-full px-4 py-4 bg-slate-50 dark:bg-white/5 border-2 border-slate-200 dark:border-white/10 rounded-2xl text-xs font-black dark:text-white outline-none"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`w-full py-4 border-2 border-dashed rounded-2xl flex items-center justify-center space-x-2 font-black text-[10px] uppercase transition-all ${
                receiptUrl ? 'border-bank-blue text-bank-blue bg-bank-blue/5' : 'border-slate-300 dark:border-white/20 text-slate-400 hover:text-bank-blue hover:border-bank-blue'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>
              <span>{isProcessing ? 'LENDO...' : (receiptUrl ? 'FOTO OK' : 'FOTO/PRINT')}</span>
            </button>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" capture="environment" className="hidden" />
          </div>
        </div>

        <button
          type="submit"
          disabled={isProcessing}
          className={`w-full py-5 rounded-[2rem] font-black text-xs uppercase tracking-widest transition-all shadow-xl active:scale-95 ${
            type === 'GASTO' ? 'bg-bank-red shadow-red-500/20' : type === 'RECEBIMENTO' ? 'bg-bank-blue shadow-blue-500/20' : 'bg-bank-orange shadow-orange-500/20'
          } text-white`}
        >
          {isProcessing ? 'PROCESSANDO...' : 'CONFIRMAR AGORA'}
        </button>
        
        <button 
          type="button" 
          onClick={onCancel}
          className="w-full text-[10px] font-black text-slate-400 uppercase tracking-widest py-2"
        >
          Cancelar e Voltar
        </button>
      </form>
    </div>
  );
};

export default TransactionForm;
