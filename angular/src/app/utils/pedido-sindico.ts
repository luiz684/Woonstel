const CHAVE = 'woonstel_protocolo';

export const CONTATO_EQUIPE = 'nslubreak@gmail.com';

export function lerProtocolo(): string | null {
  try { return localStorage.getItem(CHAVE); } catch { return null; }
}

export function gravarProtocolo(valor: string) {
  try { localStorage.setItem(CHAVE, valor); } catch {}
}

export function limparProtocolo() {
  try { localStorage.removeItem(CHAVE); } catch {}
}