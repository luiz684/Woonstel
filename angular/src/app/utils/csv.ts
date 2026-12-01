type Celula = string | number | null | undefined;

function escapar(v: Celula): string {
  let s = v === null || v === undefined ? '' : String(v);
  
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[";\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function baixarCsv(nome: string, cabecalhos: string[], linhas: Celula[][]) {
  const corpo = [cabecalhos, ...linhas].map(l => l.map(escapar).join(';')).join('\r\n');
  const blob = new Blob(['\uFEFF' + corpo], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
  URL.revokeObjectURL(url);
}