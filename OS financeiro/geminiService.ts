
import { GoogleGenAI, Type } from "@google/genai";
import { Transaction } from "./types.ts";

export const analyzeFinances = async (transactions: Transaction[]): Promise<string> => {
  const apiKey = process.env.API_KEY;
  
  if (!apiKey) {
    console.warn("API_KEY is not defined in process.env");
    return "Erro: Sistema em modo offline. Verifique as configurações de acesso.";
  }

  const ai = new GoogleGenAI({ apiKey });
  
  const prompt = `
    Analise os seguintes dados financeiros e gere um balanço estratégico detalhado para o Sr. Trindade.
    Foco principal: Clareza sobre a DÍVIDA TOTAL e o SALDO LIVRE REAL.
    
    REGRAS DE NEGÓCIO DO TRINDADE (Baseadas nos últimos prints):
    1. Fechamento das OS (Ordens de Serviço) é sempre no ÚLTIMO DIA do mês.
    2. Recebimento do dinheiro das OS só acontece no dia 10 do mês seguinte.
    3. DÍVIDA TOTAL ESTIMADA: R$ 9.7k - 9.8k (Fixos + Cartões).
    4. CARTÃO PERNAMBUCANAS: Fecha todo dia 07. 
    5. CARTÃO NEON (Dados Atuais): Fatura Aberta de R$ 244,96 com vencimento em 12 de Jan. Limite total é R$ 500 (Disponível R$ 255,04). Saldo em conta R$ 15,56.
    
    DADOS PARA ANÁLISE:
    ${JSON.stringify(transactions)}
    
    SUA TAREFA:
    1. Calcule a média diária de ganhos (OS) e veja se cobre as dívidas.
    2. Alerte sobre a fatura do Neon de R$ 244,96 (vence dia 12 Jan) e o saldo atual baixo de R$ 15,56.
    3. Informe o SALDO LIVRE REAL após quitar os R$ 9.7k previstos.
    4. Dê um veredito: O mês está FÁCIL ou DIFÍCIL? 
    5. Recomende ações para garantir o pagamento da fatura do dia 12.
    
    FORMATO FIXO DE RESPOSTA (Obrigatório):
    
    VALOR QUE VOCÊ DEVE (DÍVIDA):
    R$ [valor de 9.7k somado a novos gastos]
    
    SALDO LIVRE (SOBRA REAL):
    R$ [valor que sobra após pagar tudo o que deve]
    
    ALERTA CARTÕES:
    - Neon: Fatura R$ 244,96 (12/Jan). Saldo atual R$ 15,56.
    - Pernambucanas: [Status baseado na data atual vs dia 07]
    
    SITUAÇÃO DO MÊS:
    [Fácil / Médio / Difícil]
    
    CONSELHO DO DIA:
    [Frase curta e impactante para o Sr. Trindade]
    
    ANÁLISE ESTRATÉGICA:
    [Análise focada em como o dinheiro das OS do dia 10 será usado para cobrir os cartões do dia 12 e demais contas fixas.]
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text || "Dados processados. Verifique os lançamentos abaixo.";
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return "Ocorreu um erro ao processar a análise inteligente.";
  }
};

export const analyzeReceiptImage = async (base64Image: string): Promise<{
  description: string;
  amount: number;
  date: string;
  category: string;
} | null> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) return null;

  const ai = new GoogleGenAI({ apiKey });
  const base64Data = base64Image.split(',')[1] || base64Image;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Data,
            },
          },
          {
            text: "Extraia os dados desta nota fiscal. ATENÇÃO: Identifique a DATA DE EMISSÃO original presente no papel (ex: 15/05/2024). Retorne essa data exata no formato YYYY-MM-DD. Identifique também o valor total e o nome do local.",
          },
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            description: { type: Type.STRING, description: "Nome do estabelecimento" },
            amount: { type: Type.NUMBER, description: "Valor total" },
            date: { type: Type.STRING, description: "Data de emissão (YYYY-MM-DD)" },
            category: { type: Type.STRING, description: "Categoria sugerida" },
          },
          required: ["description", "amount", "date", "category"],
        },
      },
    });

    const text = response.text;
    return text ? JSON.parse(text) : null;
  } catch (error) {
    console.error("Erro na leitura da imagem:", error);
    return null;
  }
};

export const analyzeOSImage = async (base64Image: string): Promise<{
  client: string;
  osNumber: string;
  date: string;
  shift: string;
  address: string;
  activities: string;
  amount: number;
} | null> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) return null;

  const ai = new GoogleGenAI({ apiKey });
  const base64Data = base64Image.split(',')[1] || base64Image;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Data,
            },
          },
          {
            text: "Analise esta Ordem de Serviço (OS). Extraia: Nome do Cliente, Número da OS, Data (YYYY-MM-DD), Turno (MANHÃ, TARDE, NOITE ou INTEGRAL), Endereço, Atividades Executadas e o Valor Total. Se não encontrar algum campo, deixe em branco ou use 'N/A'.",
          },
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            client: { type: Type.STRING },
            osNumber: { type: Type.STRING },
            date: { type: Type.STRING },
            shift: { type: Type.STRING },
            address: { type: Type.STRING },
            activities: { type: Type.STRING },
            amount: { type: Type.NUMBER },
          },
          required: ["client", "osNumber", "date", "shift", "address", "activities", "amount"],
        },
      },
    });

    const text = response.text;
    return text ? JSON.parse(text) : null;
  } catch (error) {
    console.error("Erro na leitura da OS:", error);
    return null;
  }
};
