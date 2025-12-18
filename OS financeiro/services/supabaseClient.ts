
/* 
  INSTRUÇÃO IMPORTANTE:
  No painel do Supabase, vá em: Project Settings > API.
  1. Copie o "Project URL" (Ex: https://xyz.supabase.co)
  2. Copie a "anon" public key (Ex: eyJhbGci...)
*/

const SUPABASE_URL = 'https://txildufkwefyeeiqdtot.supabase.co'; 
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR4aWxkdWZrd2VmeWVlaXFkdG90Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjYwMTY3ODEsImV4cCI6MjA4MTU5Mjc4MX0.YZYkmkoYzh0eFaix_3FEHWixnUBtw3CevSWvD22uN_0';

// Validação se o sistema está configurado para nuvem
export const isCloudConfigured = () => {
  return SUPABASE_URL.startsWith('https://') && SUPABASE_KEY.length > 20;
};

export const syncToCloud = async (userId: string, transactions: any[]) => {
  if (!isCloudConfigured()) return false;

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/finances`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates'
      },
      body: JSON.stringify({
        user_id: userId,
        data: transactions,
        updated_at: new Date().toISOString()
      })
    });
    return response.ok;
  } catch (e) {
    return false;
  }
};

export const fetchFromCloud = async (userId: string) => {
  if (!isCloudConfigured()) return null;

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/finances?user_id=eq.${userId}&select=data`, {
      method: 'GET',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json'
      }
    });
    const result = await response.json();
    return result[0]?.data || null;
  } catch (e) {
    return null;
  }
};
