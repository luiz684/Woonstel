import { Component, computed, input } from '@angular/core';
import { Contagem } from '../../services/store';

@Component({
  selector: 'app-barras',
  templateUrl: './barras.html',
  styleUrl: './barras.css',
})
export class Barras {
  dados = input.required<Contagem[]>();
  cor = input('var(--primary)');
  cores = input<Record<string, string>>({});

  max = computed(() => Math.max(1, ...this.dados().map(d => d.valor)));

  fundo(d: Contagem): string {
    return this.cores()[d.rotulo] ?? this.cor();
  }
}