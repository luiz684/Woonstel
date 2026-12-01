import { Component, computed, effect, inject, OnInit, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import {AdminCondominio, AdminDashboard, AdminService, AdminSindico, SolicitacaoSindico,} from '../../services/admin';
import { Profile, StoreService } from '../../services/store';
import { ToastService } from '../../services/toast';
import { dataHoraBR, formatDateBR } from '../../utils/format';
import { CancelarReserva } from '../../components/cancelar-reserva/cancelar-reserva';
import { Icone } from '../../components/icone/icone';
import { NotificacoesService } from '../../services/notificacoes';


type Secao = 'dashboard' | 'solicitacoes' | 'condominios' | 'sindicos';
const SECOES: string[] = ['dashboard', 'solicitacoes', 'condominios', 'sindicos'];
const FILTROS: Record<string, string | null> = { Pendentes: 'Pendente', Aprovadas: 'Aprovada', Recusadas: 'Recusada', Todas: null };

@Component({
  selector: 'app-admin',
  imports: [RouterLink, Icone, CancelarReserva],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
})
export class Admin implements OnInit {
  private admin = inject(AdminService);
  private store = inject(StoreService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);
  private notif = inject(NotificacoesService);

  constructor() {
    effect(() => {
      if (this.notif.ultima() && this.carregado()) untracked(() => void this.carregar());
    });
  }

  secao = toSignal(this.route.paramMap.pipe(map(m => (m.get('secao') ?? 'dashboard') as Secao)),
    { initialValue: 'dashboard' as Secao });

  menu: { id: Secao; rotulo: string; icone: string }[] = [
    { id: 'dashboard', rotulo: 'Dashboard', icone: 'monitor' },
    { id: 'solicitacoes', rotulo: 'Solicitações de síndico', icone: 'escudo' },
    { id: 'condominios', rotulo: 'Condomínios', icone: 'tijolos' },
    { id: 'sindicos', rotulo: 'Síndicos', icone: 'cadeado' },
  ];
  filtros = Object.keys(FILTROS);
  motivos = ['Documento ilegível', 'Documento não comprova que é síndico',
    'Dados não conferem com o documento', 'Condomínio não localizado', 'Outro'];

  perfil = signal<Profile | null>(null);
  carregado = signal(false);
  dash = signal<AdminDashboard | null>(null);
  condos = signal<AdminCondominio[]>([]);
  sindicos = signal<AdminSindico[]>([]);
  sols = signal<SolicitacaoSindico[]>([]);

  filtro = signal('Pendentes');
  lista = computed(() => {
    const st = FILTROS[this.filtro()];
    return this.sols().filter(s => !st || s.status === st);
  });
  selecionada = signal<SolicitacaoSindico | null>(null);
  docs = signal<{ identidade: string | null; comprovante: string | null }>({ identidade: null, comprovante: null });
  acao = signal<'recusar' | null>(null);
  link = signal('');
  salvando = signal(false);
  confirmandoId = signal<string | null>(null);

  data = formatDateBR;
  dataHora = dataHoraBR;

  

  async ngOnInit() {
    const p = await this.admin.requireAdmin();
    if (!p) { this.router.navigate(['/admin/entrar']); return; }
    if (!SECOES.includes(this.secao())) { this.router.navigate(['/admin']); return; }
    this.perfil.set(p);
    void this.notif.iniciar(p.id);
    await this.carregar();
    await this.carregar();
    this.carregado.set(true);
  }

  private async carregar() {
    const [d, c, si, so] = await Promise.all([
      this.admin.getDashboard(), this.admin.getCondominios(),
      this.admin.getSindicos(), this.admin.getSolicitacoes(),
    ]);
    this.dash.set(d);
    this.condos.set(c);
    this.sindicos.set(si);
    this.sols.set(so);
  }

  pct(c: AdminCondominio): number {
    return c.unidades ? Math.min(100, Math.round((c.moradores / c.unidades) * 100)) : 0;
  }

  ehPdf(path: string): boolean {
    return path.toLowerCase().endsWith('.pdf');
  }

  recentes(): SolicitacaoSindico[] {
    return this.sols().filter(s => s.status === 'Pendente').slice(0, 5);
  }

  async abrir(s: SolicitacaoSindico) {
    this.selecionada.set(s);
    this.acao.set(null);
    this.link.set('');
    this.docs.set({ identidade: null, comprovante: null });
    const [identidade, comprovante] = await Promise.all([
      this.admin.getDocumentoUrl(s.doc_identidade), this.admin.getDocumentoUrl(s.doc_comprovante),
    ]);
    if (this.selecionada()?.id === s.id) this.docs.set({ identidade, comprovante });
  }

  private reselecionar(id: string) {
    this.selecionada.set(this.sols().find(s => s.id === id) ?? null);
  }

  async aprovar() {
    const s = this.selecionada();
    if (!s) return;
    this.salvando.set(true);
    const { data, error } = await this.admin.aprovar(s.id);
    this.salvando.set(false);
    if (error || !data) { this.toast.show(error?.message ?? 'Não foi possível aprovar.'); return; }
    this.link.set(`${window.location.origin}/convite/${data as string}`);
    this.toast.show('Aprovado! O síndico já vê a resposta na tela de acompanhamento.');
    await this.carregar();
    this.reselecionar(s.id);
  }

  async recusar(motivo: string) {
    const s = this.selecionada();
    if (!s) return;
    this.salvando.set(true);
    const { error } = await this.admin.recusar(s.id, motivo);
    this.salvando.set(false);
    if (error) { this.toast.show(error.message); return; }
    this.acao.set(null);
    this.toast.show('Solicitação recusada.');
    await this.carregar();
    this.reselecionar(s.id);
  }

  async copiar() {
    try {
      await navigator.clipboard.writeText(this.link());
      this.toast.show('Link copiado!');
    } catch {
      this.toast.show('Não foi possível copiar. Selecione o link e copie.');
    }
  }

  whatsapp(s: SolicitacaoSindico) {
    const tel = (s.telefone ?? '').replace(/\D/g, '');
    const texto = `Olá, ${s.nome}! Seu acesso como síndico no Woonstel foi aprovado. ` +
      `Crie sua senha por este link (vale por 7 dias): ${this.link()}`;
    window.open((tel ? `https://wa.me/55${tel}` : 'https://wa.me/') + '?text=' + encodeURIComponent(texto), '_blank');
  }


  async alternarAcesso(s: AdminSindico) {
    const { error } = await this.admin.definirAcessoSindico(s.id, !s.ativo);
    if (error) { this.toast.show(error.message); return; }
    this.confirmandoId.set(null);
    this.toast.show(s.ativo ? 'Acesso bloqueado.' : 'Acesso liberado.');
    await this.carregar();
  }

  async sair() {
    await this.store.signOut();
    this.router.navigate(['/admin/entrar']);
  }
}