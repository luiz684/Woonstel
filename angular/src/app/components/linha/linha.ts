import { Component, computed, input } from '@angular/core';
import { PontoSerie } from '../../services/store';

@Component({
  selector: 'app-linha',
  templateUrl: './linha.html',
  styleUrl: './linha.css',
})
export class Linha {
  pontos = input.required<PontoSerie[]>();
  granularidade = input<'day' | 'week' | 'month'>('day');

  readonly W = 320;
  readonly H = 170;
  readonly ML = 28;
  readonly MR = 10;
  readonly MT = 12;
  readonly MB = 26;

  max = computed(() => {
    const m = Math.max(0, ...this.pontos().flatMap(p => [p.recebidas, p.resolvidas]));
    return m <= 4 ? 4 : Math.ceil(m / 4) * 4;
  });

  private x(i: number): number {
    const n = this.pontos().length;
    const largura = this.W - this.ML - this.MR;
    return n <= 1 ? this.ML + largura / 2 : this.ML + (i * largura) / (n - 1);
  }

  private y(v: number): number {
    return this.MT + (this.H - this.MT - this.MB) * (1 - v / this.max());
  }

  private caminho(campo: 'recebidas' | 'resolvidas'): string {
    return this.pontos()
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${this.x(i).toFixed(1)},${this.y(p[campo]).toFixed(1)}`)
      .join(' ');
  }

  recebidas = computed(() => this.caminho('recebidas'));
  resolvidas = computed(() => this.caminho('resolvidas'));

  grades = computed(() =>
    [0, 1, 2, 3, 4].map(k => {
      const v = (this.max() * k) / 4;
      return { y: this.y(v), v };
    }));

  marcas = computed(() =>
    this.pontos().length <= 14
      ? this.pontos().map((p, i) => ({ x: this.x(i), yr: this.y(p.recebidas), yv: this.y(p.resolvidas) }))
      : []);

  rotulos = computed(() => {
    const n = this.pontos().length;
    if (n === 0) return [];
    const indices = n === 1 ? [0] : n === 2 ? [0, 1] : [0, Math.floor((n - 1) / 2), n - 1];
    return indices.map(i => ({ x: this.x(i), t: this.formatar(this.pontos()[i].data) }));
  });

  resumo = computed(() => {
    const r = this.pontos().reduce((s, p) => s + p.recebidas, 0);
    const v = this.pontos().reduce((s, p) => s + p.resolvidas, 0);
    return `Solicitações recebidas: ${r}. Resolvidas: ${v}.`;
  });

  private formatar(iso: string): string {
    const [a, m, d] = iso.split('-');
    return this.granularidade() === 'month' ? `${m}/${a.slice(2)}` : `${d}/${m}`;
  }
}