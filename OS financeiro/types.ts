
export type TransactionType = 'OS' | 'RECEBIMENTO' | 'GASTO';
export type PaymentMethod = 'DEBITO' | 'CREDITO' | 'PIX' | 'DINHEIRO';
export type BankOwner = 'MARCOS' | 'MARIA';
export type BankName = 'BRADESCO' | 'PERNAMBUCANAS' | 'NEON' | 'NUBANK' | 'OUTROS';
export type OSShift = 'MANHÃ' | 'TARDE' | 'NOITE' | 'INTEGRAL';

export interface Transaction {
  id: string;
  type: TransactionType;
  description: string;
  amount: number;
  date: string;
  category?: string;
  receiptUrl?: string;
  paymentMethod?: PaymentMethod;
  bankOwner?: BankOwner;
  bankName?: BankName;
  // Campos exclusivos para OS
  client?: string;
  osNumber?: string;
  shift?: OSShift;
  address?: string;
  activities?: string;
}

export interface FinanceAnalysis {
  saldoDisponivel: number;
  totalRecebido: number;
  totalGasto: number;
  totalAReceber: number;
  situacao: 'Positiva' | 'Atenção' | 'Negativa';
  resumoInteligente: string;
  alertas: string[];
}
