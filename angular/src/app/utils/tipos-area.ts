export const TIPOS_AREA = [
  { valor: 'EVENTOS', rotulo: 'Eventos e Confraternizações' },
  { valor: 'LAZER', rotulo: 'Lazer e Esportes' },
];

export function rotuloTipo(valor: string | null | undefined): string {
  return TIPOS_AREA.find(t => t.valor === valor)?.rotulo ?? 'Outros';
}