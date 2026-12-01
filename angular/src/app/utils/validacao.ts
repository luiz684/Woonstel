const ERROS_COMUNS: Record<string, string> = {
  'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.comm': 'gmail.com',
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com',
  'hotmail.co': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'hotmal.com': 'hotmail.com',
  'outlook.co': 'outlook.com', 'outlook.con': 'outlook.com',
  'yahoo.co': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'yaho.com': 'yahoo.com',
  'icloud.co': 'icloud.com', 'icloud.con': 'icloud.com',
};

export function erroEmail(valor: string): string | null {
  const e = valor.trim().toLowerCase();
  if (!e) return 'Informe o e-mail.';
  if (!e.includes('@')) return 'Falta o @ no e-mail.';
  const m = /^[a-z0-9._%+-]+@([a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,})$/.exec(e);
  if (!m) return 'E-mail incompleto. Use o formato nome@dominio.com.';
  const certo = ERROS_COMUNS[m[1]];
  if (certo) return `Confira o domínio: você quis dizer ${e.split('@')[0]}@${certo}?`;
  return null;
}