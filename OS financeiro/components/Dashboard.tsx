
import React, { useState, useEffect, useMemo } from 'react';
import { Transaction, BankName, OSShift } from '../types.ts';
import { analyzeFinances } from '../geminiService.ts';
import { syncToCloud, fetchFromCloud, isCloudConfigured } from '../services/supabaseClient.ts';
import TransactionList from './TransactionList.tsx';
import TransactionForm from './TransactionForm.tsx';
import { safeStorage } from '../storage.ts';

interface DashboardProps {
  onLogout: () => void;
}

const NEON_INITIAL_DEBT = 244.96;
const NEON_BANK_BALANCE = 15.56;
const OTHER_BANKS_BALANCE = 8.26;

const FIXED_OBLIGATIONS = [
  { name: 'Combustível', value: 600, note: 'Gasto rodagem.' },
  { name: 'Parcela MEI', value: 80, note: 'Imposto.' },
  { name: 'Ajudante Admir', value: 2600, note: 'Fixo Mão de Obra.' },
  { name: 'Amil Pai (9/12)', value: 335, note: 'Saúde.' },
  { name: 'Luciano (9/10)', value: 323.89, note: 'Acordo.' },
  { name: 'Celular', value: 70, note: 'Net/Voz.' },
  { name: 'Rancho', value: 1000, note: 'Alimentação.' },
  { name: 'Cesar (4/12)', value: 80, note: 'Outros.' },
  { name: 'Pensão', value: 1000, note: 'Prioridade.' },
  { name: 'Mercado Livre', value: 334.6, note: 'Parcelas.' },
];

const CARD_BASES: Record<BankName, number> = {
  'NEON': NEON_INITIAL_DEBT,
  'PERNAMBUCANAS': 2289.87,
  'BRADESCO': 0,
  'NUBANK': 123.63,
  'OUTROS': 89.43,
};

// LISTA DE OS FORNECIDA PELO USUÁRIO
const INITIAL_OS_DATA: Transaction[] = [
  { id: 'os-1', type: 'OS', date: '2025-12-01', client: 'ROSELINE TOLEDO GONÇALVES', osNumber: '9527', shift: 'TARDE', address: 'RUA GUARIROBA, 89 - VILA NOVA', activities: 'Ativação - MPE/Residencial', amount: 130, description: 'OS #9527 - ROSELINE TOLEDO GONÇALVES' },
  { id: 'os-2', type: 'OS', date: '2025-12-01', client: 'LETÍCIA MORAES DE OLIVEIRA', osNumber: '9353', shift: 'TARDE', address: 'RUA SÃO JOSÉ DO NORTE, 77 - BELÉM VELHO', activities: 'Visita Técnica', amount: 80, description: 'OS #9353 - LETÍCIA MORAES DE OLIVEIRA' },
  { id: 'os-3', type: 'OS', date: '2025-12-01', client: 'Cleonice Pires Cabral', osNumber: '9530', shift: 'TARDE', address: 'Rua Estrela, 133 - Belém Velho', activities: 'Visita Técnica', amount: 80, description: 'OS #9530 - Cleonice Pires Cabral' },
  { id: 'os-4', type: 'OS', date: '2025-12-01', client: 'Ana Paula Nunes Correa', osNumber: '9517', shift: 'TARDE', address: 'Rua Abolição, 335 - Restinga', activities: 'Visita Técnica', amount: 80, description: 'OS #9517 - Ana Paula Nunes Correa' },
  { id: 'os-5', type: 'OS', date: '2025-12-01', client: 'Meiri Catarina Rosa da Silva', osNumber: '9514', shift: 'TARDE', address: 'Rua 7116 , 57, S/N - Restinga', activities: 'Visita Técnica', amount: 80, description: 'OS #9514 - Meiri Catarina Rosa da Silva' },
  { id: 'os-6', type: 'OS', date: '2025-12-01', client: 'A MIL INTERNET FIBRA OPTICA LTDA', osNumber: '9567', shift: 'TARDE', address: 'Rompimento Rua Estrela 133, - Belém Velho', activities: 'Lançamento 100m as 12vias + 2 CEO', amount: 230, description: 'OS #9567 - A MIL INTERNET FIBRA OPTICA LTDA' },
  { id: 'os-7', type: 'OS', date: '2025-12-03', client: 'Pedro Henrique Henssler Garcez', osNumber: '9303', shift: 'TARDE', address: 'Avenida Economista Nilo Wulff, 660 - Restinga', activities: 'Retirada de Equipamento', amount: 20, description: 'OS #9303 - Pedro Henrique Henssler Garcez' },
  { id: 'os-8', type: 'OS', date: '2025-12-03', client: 'Karen Viviane Pereira de Pereira', osNumber: '9543', shift: 'TARDE', address: 'Rua Darcy Pereira Pozzi, 350 - Restinga', activities: 'Retirada de Equipamento', amount: 20, description: 'OS #9543 - Karen Viviane Pereira de Pereira' },
  { id: 'os-9', type: 'OS', date: '2025-12-03', client: 'Willyam Ricardo Tito Maciel', osNumber: '9578', shift: 'TARDE', address: 'Avenida Economista Nilo Wulff, 800 - Restinga', activities: 'Visita Técnica', amount: 80, description: 'OS #9578 - Willyam Ricardo Tito Maciel' },
  { id: 'os-10', type: 'OS', date: '2025-12-04', client: 'Lebon Produtos Químicos Farmacêuticos Ltda', osNumber: '9584', shift: 'MANHÃ', address: 'Avenida Ricardo Leônidas Ribas, 439 - Restinga', activities: 'Visita Técnica', amount: 80, description: 'OS #9584 - Lebon Produtos Químicos Farmacêuticos Ltda' },
  { id: 'os-11', type: 'OS', date: '2025-12-04', client: 'Maria Regina nascimento', osNumber: '9586', shift: 'TARDE', address: 'Rua Berbere, 140 - Restinga', activities: 'Visita Técnica', amount: 80, description: 'OS #9586 - Maria Regina nascimento' },
  { id: 'os-12', type: 'OS', date: '2025-12-04', client: 'KAHIAN FERNANDES', osNumber: '9604', shift: 'TARDE', address: 'Estrada dos Alpes, 2475 - Cascat', activities: 'Ativação - MPE/Residencial', amount: 130, description: 'OS #9604 - KAHIAN FERNANDES' },
  { id: 'os-13', type: 'OS', date: '2025-12-04', client: 'JANETE CARVALHO RODRIGUES', osNumber: '9602', shift: 'TARDE', address: 'RUA ESTRELA, 180 - BELÉM VELHO', activities: 'Visita Técnica', amount: 80, description: 'OS #9602 - JANETE CARVALHO RODRIGUES' },
  { id: 'os-14', type: 'OS', date: '2025-12-05', client: 'Thierry Ribeiro Romanelli e Cia LTDA', osNumber: '9611', shift: 'MANHÃ', address: 'Avenida João Antônio da Silveira, 1960 - Restinga', activities: 'Visita Técnica', amount: 80, description: 'OS #9611 - Thierry Ribeiro Romanelli e Cia LTDA' },
  { id: 'os-15', type: 'OS', date: '2025-12-05', client: 'A MIL INTERNET FIBRA OPTICA LTDA', osNumber: '9671', shift: 'TARDE', address: 'Avenida Edgar Pires de Castro, - Hípica', activities: 'Lançamento 460m AS 12 vias + 1 Ceo + 1 picole', amount: 698, description: 'OS #9671 - A MIL INTERNET FIBRA OPTICA LTDA' },
  { id: 'os-16', type: 'OS', date: '2025-12-05', client: 'Andrey Nazario Afonso', osNumber: '9583', shift: 'MANHÃ', address: 'Avenida Edgar Pires de Castro, 1953 - Hípica', activities: 'Ativação - MPE/Residencial', amount: 50, description: 'OS #9583 - Andrey Nazario Afonso' },
  { id: 'os-17', type: 'OS', date: '2025-12-05', client: 'Cintia Ribeiro da Silva', osNumber: '9614', shift: 'TARDE', address: 'Acesso Um, 4284 - Restinga', activities: 'Ativação - MPE/Residencial', amount: 50, description: 'OS #9614 - Cintia Ribeiro da Silva' },
  { id: 'os-18', type: 'OS', date: '2025-12-05', client: 'Francielli Oliveira da Silva', osNumber: '9622', shift: 'TARDE', address: 'Rua Clara Nunes, 744 - Restinga', activities: 'Visita Técnica', amount: 80, description: 'OS #9622 - Francielli Oliveira da Silva' },
  { id: 'os-19', type: 'OS', date: '2025-12-08', client: 'Luis Fernando Rodrigues', osNumber: '9607', shift: 'TARDE', address: 'Avenida João Antônio Silveira, 350 - Restinga', activities: 'Ativação - MPE/Residencial', amount: 130, description: 'OS #9607 - Luis Fernando Rodrigues' },
  { id: 'os-20', type: 'OS', date: '2025-12-08', client: 'Marcelo Lima Bica', osNumber: '9629', shift: 'TARDE', address: 'Rua Rudy Osmar Auler, 251 Quadra D Bloco F Apartamento 321', activities: 'Visita Técnica', amount: 80, description: 'OS #9629 - Marcelo Lima Bica' },
  { id: 'os-21', type: 'OS', date: '2025-12-08', client: 'Karina da Silva Damian', osNumber: '9639', shift: 'TARDE', address: 'Avenida Luiz Francisco Zanella, 8 - Restinga', activities: 'Visita Técnica', amount: 80, description: 'OS #9639 - Karina da Silva Damian' },
  { id: 'os-22', type: 'OS', date: '2025-12-08', client: 'CESAR AUGUSTO MALESSA', osNumber: '9646', shift: 'TARDE', address: 'ESTRADA COSTA GAMA, 1520 - 712/2', activities: 'Visita Técnica', amount: 80, description: 'OS #9646 - CESAR AUGUSTO MALESSA' },
  { id: 'os-23', type: 'OS', date: '2025-12-08', client: 'Rita de Cássia de Souza Geyer', osNumber: '9436', shift: 'TARDE', address: 'Estrada do Barro Vermelho 904, S/N - Restinga', activities: 'Retirada de Equipamento', amount: 20, description: 'OS #9436 - Rita de Cássia de Souza Geyer' },
  { id: 'os-24', type: 'OS', date: '2025-12-08', client: 'ROSÂNGELA MARIA CARVALHO DE SOUZA', osNumber: '9647', shift: 'TARDE', address: 'RUA ARROIO DOS PADRES, 19 - VILA NOVA', activities: 'Visita Técnica', amount: 80, description: 'OS #9647 - ROSÂNGELA MARIA CARVALHO DE SOUZA' },
  { id: 'os-25', type: 'OS', date: '2025-12-10', client: 'Hilda Maria Machado Martins', osNumber: '9675', shift: 'MANHÃ', address: 'Avenida Economista Nilo Wulff, 660 - Restinga', activities: 'Ativação - MPE/Residencial', amount: 130, description: 'OS #9675 - Hilda Maria Machado Martins' },
  { id: 'os-26', type: 'OS', date: '2025-12-11', client: 'rompimento belize', osNumber: '9788', shift: 'TARDE', address: 'Rompimento rua belize', activities: 'lançamento 252metros AS12VIAS + 2 CEO', amount: 427, description: 'OS #9788 - rompimento belize' },
  { id: 'os-27', type: 'OS', date: '2025-12-11', client: 'Anderson Luís de Oliveira Martins dos Santos', osNumber: '9704', shift: 'TARDE', address: 'Rua Enfermeiro Ventura, 220 - Vila Nova', activities: 'Ativação - MPE/Residencial', amount: 130, description: 'OS #9704 - Anderson Luís de Oliveira Martins dos Santos' },
  { id: 'os-28', type: 'OS', date: '2025-12-11', client: 'Thainara Alexandra Rocha Silveira', osNumber: '9656', shift: 'MANHÃ', address: 'Avenida João Antônio Silveira, 350 - / FUNDOS - CASA 10', activities: 'Ativação - MPE/Residencial', amount: 130, description: 'OS #9656 - Thainara Alexandra Rocha Silveira' },
  { id: 'os-29', type: 'OS', date: '2025-12-13', client: 'Maria Paula Balin da Silva', osNumber: '9742', shift: 'TARDE', address: 'Avenida João Antônio Silveira, 924 - Restinga casa 13', activities: 'Ativação - MPE/Residencial', amount: 130, description: 'OS #9742 - Maria Paula Balin da Silva' },
  { id: 'os-30', type: 'OS', date: '2025-12-13', client: 'Edemar de Farias', osNumber: '9739', shift: 'MANHÃ', address: 'Rua Bispo Marino Prudêncio Moreira, 58 - Restinga', activities: 'Ativação - MPE/Residencial', amount: 130, description: 'OS #9739 - Edemar de Farias' },
  { id: 'os-31', type: 'OS', date: '2025-12-13', client: 'Guacira Martins Antunes', osNumber: '9736', shift: 'TARDE', address: 'Rua Baltimore, 363 - Restinga', activities: 'Ativação - MPE/Residencial', amount: 130, description: 'OS #9736 - Guacira Martins Antunes' },
  { id: 'os-32', type: 'OS', date: '2025-12-14', client: 'A MIL INTERNET FIBRA OPTICA LTDA', osNumber: '9787', shift: 'NOITE', address: 'Avenida Edgar Pires de Castro, - Hípica', activities: 'Lançamento 741m AS 12 vias + 1 Ceo + 1 picole', amount: 636.25, description: 'OS #9787 - A MIL INTERNET FIBRA OPTICA LTDA' },
  { id: 'os-33', type: 'OS', date: '2025-12-15', client: 'Giehl Comercio de Produtos Farmaceuticos EIRELI', osNumber: '9786', shift: 'TARDE', address: 'Avenida Edgar Pires de Castro, 991 - Aberta dos Morros', activities: 'Ativação - MPE/Residencial', amount: 130, description: 'OS #9786 - Giehl Comercio de Produtos Farmaceuticos EIRELI' },
  { id: 'os-34', type: 'OS', date: '2025-12-15', client: 'Suellem Castilho Alves', osNumber: '9766', shift: 'TARDE', address: 'Avenida Doutor João Dentice, 1030', activities: 'Visita Técnica', amount: 80, description: 'OS #9766 - Suellem Castilho Alves' },
  { id: 'os-35', type: 'OS', date: '2025-12-15', client: 'Marcia Elena Costa de Vargas', osNumber: '9752', shift: 'TARDE', address: 'Rua Salem, 441 - Restinga', activities: 'Visita Técnica', amount: 80, description: 'OS #9752 - Marcia Elena Costa de Vargas' },
  { id: 'os-36', type: 'OS', date: '2025-12-15', client: 'Jenifer Goulart da Rosa', osNumber: '9720', shift: 'MANHÃ', address: 'Acesso UM, 96 - Restinga', activities: 'Ativação - MPE/Residencial', amount: 130, description: 'OS #9720 - Jenifer Goulart da Rosa' },
  { id: 'os-37', type: 'OS', date: '2025-12-16', client: 'Cakrys dos Santos Machado', osNumber: '9785', shift: 'MANHÃ', address: 'Rua Rudy Osmar Auler, 251', activities: 'Visita Técnica', amount: 80, description: 'OS #9785 - Cakrys dos Santos Machado' },
  { id: 'os-38', type: 'OS', date: '2025-12-16', client: 'Lucas Rogério Trassante', osNumber: '9783', shift: 'TARDE', address: 'Rua Abolição, 410 - Restinga', activities: 'Visita Técnica', amount: 80, description: 'OS #9783 - Lucas Rogério Trassante' },
  { id: 'os-39', type: 'OS', date: '2025-12-16', client: 'Naiandre da Cruz Silva de Moraes', osNumber: '9782', shift: 'TARDE', address: 'Rudi Osmar auler, 175 - casa 4', activities: 'Visita Técnica', amount: 80, description: 'OS #9782 - Naiandre da Cruz Silva de Moraes' },
  { id: 'os-40', type: 'OS', date: '2025-12-17', client: 'A MIL INTERNET FIBRA OPTICA LTDA', osNumber: 'S/N', shift: 'TARDE', address: 'alamenda mil e setenta e nove', activities: 'lançamento 160m AS12vias + 2 CEO', amount: 308, description: 'OS S/N - A MIL INTERNET FIBRA OPTICA LTDA' },
];

const Dashboard: React.FC<DashboardProps> = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState<'main' | 'debts'>('main');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'syncing' | 'offline'>('offline');
  
  const [showForm, setShowForm] = useState(false);
  const [showSyncInfo, setShowSyncInfo] = useState(false);
  const [aiSummary, setAiSummary] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Carregar dados iniciais (Nuvem ou Local ou Lista Padrão)
  useEffect(() => {
    const init = async () => {
      setIsInitialLoading(true);
      
      // 1. Tentar Nuvem
      if (isCloudConfigured()) {
        const cloudData = await fetchFromCloud('trindade01');
        if (cloudData && Array.isArray(cloudData) && cloudData.length > 0) {
          setTransactions(cloudData);
          setSyncStatus('synced');
          setIsInitialLoading(false);
          return;
        }
      }
      
      // 2. Tentar Local
      const saved = safeStorage.getItem('fin_transactions');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setTransactions(parsed);
            setSyncStatus('offline');
            setIsInitialLoading(false);
            return;
          }
        } catch (e) { console.error(e); }
      }
      
      // 3. Fallback para Lista de OS fornecida
      setTransactions(INITIAL_OS_DATA);
      setSyncStatus('offline');
      setIsInitialLoading(false);
    };
    init();
  }, []);

  // Sincronizar automaticamente ao mudar dados
  useEffect(() => {
    if (isInitialLoading) return;
    
    const persist = async () => {
      safeStorage.setItem('fin_transactions', JSON.stringify(transactions));
      
      if (isCloudConfigured()) {
        setSyncStatus('syncing');
        const success = await syncToCloud('trindade01', transactions);
        setSyncStatus(success ? 'synced' : 'offline');
      }
    };

    const timer = setTimeout(persist, 1000);
    return () => clearTimeout(timer);
  }, [transactions, isInitialLoading]);

  // Inteligência Artificial
  useEffect(() => {
    if (transactions.length === 0 || isInitialLoading) return;
    const timer = setTimeout(handleAnalyze, 3000);
    return () => clearTimeout(timer);
  }, [transactions, isInitialLoading]);

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    try {
      const summary = await analyzeFinances(transactions);
      setAiSummary(summary);
    } catch (e) {
      setAiSummary("IA temporariamente indisponível.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const totals = useMemo(() => {
    const osTotal = transactions.filter(t => t.type === 'OS').reduce((acc, t) => acc + t.amount, 0);
    const recebido = transactions.filter(t => t.type === 'RECEBIMENTO').reduce((acc, t) => acc + t.amount, 0);
    const expenses = transactions.filter(t => t.type === 'GASTO').reduce((acc, t) => acc + t.amount, 0);
    
    const fixedTotal = FIXED_OBLIGATIONS.reduce((acc, c) => acc + c.value, 0);
    const cardsInitial = Object.values(CARD_BASES).reduce((acc, v) => acc + v, 0);
    
    const dividaTotal = fixedTotal + cardsInitial;
    const bancosTotal = NEON_BANK_BALANCE + OTHER_BANKS_BALANCE;
    const saldoLivre = (bancosTotal + recebido + osTotal) - (expenses + dividaTotal);
    
    return { saldoLivre, osTotal, dividaTotal, bancosTotal };
  }, [transactions]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  if (isInitialLoading) {
    return (
      <div className="min-h-screen bg-bank-bg flex flex-col items-center justify-center text-white">
        <div className="w-12 h-12 border-4 border-bank-blue border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-[10px] font-black uppercase tracking-widest opacity-50">Autenticando Acesso...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-bank-bg text-zinc-100">
      <header className="glass border-b border-white/5 sticky top-0 z-40 px-6 py-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <div className="w-10 h-10 bg-bank-blue rounded-xl flex items-center justify-center text-white font-black text-lg shadow-lg">T</div>
            <div>
              <h1 className="text-xs font-black uppercase tracking-tighter">Financeiro Trindade</h1>
              <div className="flex items-center space-x-1.5">
                <div className={`w-1.5 h-1.5 rounded-full ${syncStatus === 'synced' ? 'bg-green-500 shadow-[0_0_8px_#22c55e]' : syncStatus === 'syncing' ? 'bg-amber-500 animate-pulse' : 'bg-red-500 shadow-[0_0_8px_#ef4444]'}`}></div>
                <span className="text-[8px] font-black uppercase text-zinc-500 tracking-widest">
                  {syncStatus === 'synced' ? 'Nuvem Conectada' : syncStatus === 'syncing' ? 'Sincronizando...' : 'Apenas Local'}
                </span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
             <button onClick={() => setShowSyncInfo(!showSyncInfo)} className="p-2.5 bg-white/5 rounded-xl border border-white/5 hover:bg-white/10 transition-all">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>
             </button>
             <button onClick={onLogout} className="px-4 py-2 bg-zinc-800 text-[9px] font-black uppercase rounded-lg hover:bg-bank-red transition-all">Sair</button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto w-full px-6 py-8 space-y-8 flex-grow">
        {showSyncInfo && !isCloudConfigured() && (
          <div className="bg-amber-500/10 border border-amber-500/20 p-6 rounded-[2rem] animate-in slide-in-from-top-4">
            <h3 className="text-amber-500 text-[10px] font-black uppercase tracking-widest mb-2">Cloud Não Configurada</h3>
            <p className="text-zinc-400 text-[10px] leading-relaxed font-bold uppercase">
              Para acessar seus dados em outros dispositivos, você precisa colar a URL e a Chave no arquivo <code className="text-white">services/supabaseClient.ts</code>.
            </p>
          </div>
        )}

        {activeTab === 'main' ? (
          <div className="space-y-10 animate-in fade-in duration-500">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className={`p-6 rounded-3xl border ${totals.saldoLivre >= 0 ? 'bg-bank-blue/5 border-bank-blue/20' : 'bg-bank-red/5 border-bank-red/20'}`}>
                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Saldo Livre Real</p>
                <p className="text-3xl font-black mt-1">{formatCurrency(totals.saldoLivre)}</p>
              </div>
              <div className="bg-bank-orange/5 border border-bank-orange/20 p-6 rounded-3xl">
                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">OS Pendentes ({transactions.length})</p>
                <p className="text-3xl font-black mt-1 text-bank-orange">{formatCurrency(totals.osTotal)}</p>
              </div>
              <button onClick={() => setActiveTab('debts')} className="bg-zinc-900/50 border border-white/5 p-6 rounded-3xl text-left hover:border-bank-red transition-all group">
                <p className="text-[9px] font-black text-bank-red uppercase tracking-widest">Dívida Fixa/Cartões</p>
                <p className="text-2xl font-black mt-1 opacity-80 group-hover:opacity-100">{formatCurrency(totals.dividaTotal)}</p>
              </button>
              <div className="bg-zinc-900/50 border border-white/5 p-6 rounded-3xl">
                <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Saldo em Banco</p>
                <p className="text-2xl font-black mt-1 text-bank-neon">{formatCurrency(totals.bancosTotal)}</p>
              </div>
            </div>

            <div className="bg-white p-10 rounded-[3rem] text-black shadow-2xl relative overflow-hidden">
               <div className="flex items-center space-x-3 mb-6">
                 <div className="px-3 py-1 bg-bank-blue text-white text-[9px] font-black rounded-full uppercase">Trindade AI</div>
                 {isAnalyzing && <div className="text-[9px] font-black text-bank-blue animate-pulse uppercase">Analisando...</div>}
               </div>
               <p className="text-xl font-black leading-tight tracking-tight">
                 {aiSummary || "Aguardando novos dados para gerar seu balanço estratégico..."}
               </p>
            </div>

            <div className="bg-zinc-900/50 rounded-[3rem] border border-white/5 overflow-hidden shadow-xl">
               <div className="p-8 border-b border-white/5 flex flex-col md:flex-row justify-between items-center gap-4">
                  <h2 className="text-xl font-black uppercase tracking-tighter">Últimas Movimentações</h2>
                  <button onClick={() => setShowForm(true)} className="bg-bank-blue text-white px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-500/20 active:scale-95 transition-all">+ Novo Registro</button>
               </div>
               <TransactionList transactions={transactions} onDelete={(id) => setTransactions(transactions.filter(t => t.id !== id))} />
            </div>
          </div>
        ) : (
          <div className="animate-in slide-in-from-right duration-500 space-y-6">
            <button onClick={() => setActiveTab('main')} className="flex items-center space-x-2 text-[10px] font-black uppercase text-zinc-500 hover:text-white mb-4 transition-all">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="m15 18-6-6 6-6"/></svg>
              <span>Voltar</span>
            </button>
            <h2 className="text-3xl font-black uppercase tracking-tighter mb-8">Obrigações Fixas</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {FIXED_OBLIGATIONS.map((debt, i) => (
                <div key={i} className="bg-zinc-900/80 p-6 rounded-3xl border border-white/5 flex justify-between items-center">
                  <div>
                    <p className="text-[11px] font-black uppercase">{debt.name}</p>
                    <p className="text-[9px] text-zinc-500 font-bold uppercase">{debt.note}</p>
                  </div>
                  <span className="text-lg font-black text-bank-red">{formatCurrency(debt.value)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex items-center justify-center p-6 overflow-y-auto">
          <div className="max-w-xl w-full my-8">
            <TransactionForm 
              onAdd={(t) => {
                const id = Math.random().toString(36).substring(2, 11);
                setTransactions(prev => [{ ...t, id }, ...prev]);
                setShowForm(false);
              }} 
              onCancel={() => setShowForm(false)} 
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
