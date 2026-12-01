import { Component, computed, input } from '@angular/core';
import { Contagem } from '../../services/store';

@Component({
  selector: 'app-rosca',
  templateUrl: './rosca.html',
  styleUrl: './rosca.css',
})
export class Rosca {
  dados = input.required<Contagem[]>();
  cores = input<Record<string, string>>({});

  private readonly circunferencia = 2 * Math.PI * 40;
  private readonly padrao = ['#6366F1', '#F59E0B', '#22C55E', '#EF4444', '#3B82F6', '#8B5CF6'];

  total = computed(() => this.dados().reduce((soma, d) => soma + d.valor, 0));

  itens = computed(() => {
    const t = this.total();
    return this.dados().map((d, i) => ({
      ...d,
      cor: this.cores()[d.rotulo] ?? this.padrao[i % this.padrao.length],
      pct: t > 0 ? Math.round((d.valor / t) * 100) : 0,
    }));
  });

  fatias = computed(() => {
    const t = this.total();
    let acumulado = 0;
    return this.itens()
      .filter(i => i.valor > 0)
      .map(i => {
        const comprimento = (i.valor / t) * this.circunferencia;
        const fatia = {
          rotulo: i.rotulo,
          cor: i.cor,
          dash: `${comprimento} ${this.circunferencia - comprimento}`,
          offset: -acumulado,
        };
        acumulado += comprimento;
        return fatia;
      });
  });

  resumo = computed(() => this.itens().map(i => `${i.rotulo}: ${i.valor}`).join('; '));
}