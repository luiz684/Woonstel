import { Component, HostListener, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DashboardDados, StoreService } from '../../services/store';
import { ToastService } from '../../services/toast';
import { baixarCsv } from '../../utils/csv';
import { brl, dataHoraBR, formatarDuracao, formatDateOnlyBR, rotuloReserva } from '../../utils/format';
import { BottomNavSindico } from '../../components/bottom-nav-sindico/bottom-nav-sindico';
import { Icone } from '../../components/icone/icone';
import { Barras } from '../../components/barras/barras';
import { Rosca } from '../../components/rosca/rosca';
import { Linha } from '../../components/linha/linha';

@Component({
  selector: 'app-sindico-dashboard',
  imports: [RouterLink, BottomNavSindico, Icone, Barras, Rosca, Linha],
  templateUrl: './sindico-dashboard.html',
  styleUrl: './sindico-dashboard.css',
})
export class SindicoDashboard implements OnInit {
  private store = inject(StoreService);
  private router = inject(Router);
  private toast = inject(ToastService);

  private condId = '';
  private pedido = 0;

  condNome = signal('');
  dados = signal<DashboardDados | null>(null);
  dias = signal(30);
  carregando = signal(true);
  erro = signal(false);
  sheet = signal(false);
  exportando = signal(false);
  geradoEm = signal('');

  opcoes = [
    { dias: 7, rotulo: '7 dias' },
    { dias: 30, rotulo: '30 dias' },
    { dias: 90, rotulo: '90 dias' },
    { dias: 0, rotulo: 'Tudo' },
  ];
  coresStatus: Record<string, string> = {
    Pendente: '#F59E0B', 'Em andamento': '#3B82F6', Resolvida: '#22C55E', Recusada: '#EF4444',
  };
  coresPrioridade: Record<string, string> = { Alta: '#EF4444', 'Média': '#F59E0B', Baixa: '#22C55E' };

  brl = brl;
  duracao = formatarDuracao;

  async ngOnInit() {
    const ctx = await this.store.requireSindico();
    if (!ctx) { this.router.navigate(['/']); return; }
    if (!ctx.cond) { this.router.navigate(['/sindico/cadastrar-condominio']); return; }
    this.condId = ctx.cond.id;
    this.condNome.set(ctx.cond.nome);
    await this.carregar();
  }

  @HostListener('document:keydown.escape')
  aoEsc() {
    this.sheet.set(false);
  }

  async trocar(d: number) {
    if (this.dias() === d) return;
    this.dias.set(d);
    await this.carregar();
  }

  async carregar() {
    const id = ++this.pedido;
    this.carregando.set(true);
    this.erro.set(false);
    const r = await this.store.getDashboard(this.condId, this.dias());
    if (id !== this.pedido) return; 
    if (r) this.dados.set(r);
    else this.erro.set(true);
    this.carregando.set(false);
  }

  rotuloPeriodo(d: DashboardDados): string {
    const ini = formatDateOnlyBR(d.periodo.inicio);
    const fim = formatDateOnlyBR(d.periodo.fim);
    return d.periodo.dias ? `${ini} a ${fim}` : `Desde ${ini}`;
  }

  imprimir() {
    const d = this.dados();
    if (!d) return;
    this.sheet.set(false);
    this.geradoEm.set(new Date().toLocaleString('pt-BR'));

    // o navegador usa o título da página como nome sugerido do PDF
    const original = document.title;
    const nome = this.condNome().replace(/[^\p{L}\p{N}]+/gu, '-');
    document.title = `Relatorio-Woonstel-${nome}-${d.periodo.fim}`;
    const restaurar = () => {
      document.title = original;
      window.removeEventListener('afterprint', restaurar);
    };
    window.addEventListener('afterprint', restaurar);
    setTimeout(() => window.print(), 80);
  }

  async exportarSolicitacoes() {
    const d = this.dados();
    if (!d) return;
    this.sheet.set(false);
    this.exportando.set(true);

    const desde = d.periodo.dias ? new Date(`${d.periodo.inicio}T00:00:00`).toISOString() : null;
    const itens = await this.store.solicitacoesParaCsv(this.condId, desde);
    this.exportando.set(false);
    if (itens.length === 0) { this.toast.show('Não há solicitações neste período.'); return; }

    baixarCsv(`solicitacoes-${d.periodo.fim}.csv`,
      ['Abertura', 'Morador', 'Unidade', 'Categoria', 'Prioridade', 'Status', 'Título', 'Localização',
       'Descrição', 'Motivo da recusa', 'Resolvida em', 'Horas até resolver'],
      itens.map(s => [
        dataHoraBR(s.created_at), s.morador_nome, s.apto, s.categoria, s.prioridade, s.status, s.titulo,
        s.localizacao, s.descricao, s.motivo_recusa,
        s.resolvida_em ? dataHoraBR(s.resolvida_em) : '',
        s.resolvida_em
          ? ((new Date(s.resolvida_em).getTime() - new Date(s.created_at).getTime()) / 3600000)
              .toFixed(1).replace('.', ',')
          : '',
      ]));
    this.toast.show('Planilha gerada.');
  }

  async exportarReservas() {
    const d = this.dados();
    if (!d) return;
    this.sheet.set(false);
    this.exportando.set(true);

    const itens = await this.store.reservasParaCsv(this.condId, d.periodo.inicio, d.periodo.fim);
    this.exportando.set(false);
    if (itens.length === 0) { this.toast.show('Não há reservas neste período.'); return; }

    baixarCsv(`reservas-${d.periodo.fim}.csv`,
      ['Data', 'Início', 'Fim', 'Área', 'Morador', 'Unidade', 'Valor (R$)', 'Situação', 'Cancelada por', 'Motivo'],
      itens.map(r => [
        formatDateOnlyBR(r.data), r.horario_inicio?.slice(0, 5), r.horario_fim?.slice(0, 5), r.area_nome,
        r.morador_nome, r.apto, Number(r.valor).toFixed(2).replace('.', ','), rotuloReserva(r),
        r.cancelada_por_tipo === 'sindico' ? 'Síndico' : r.cancelada_por_tipo === 'morador' ? 'Morador' : '',
        r.motivo_cancelamento,
      ]));
    this.toast.show('Planilha gerada.');
  }
}