import { Location } from '@angular/common';
import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AdminService, StatusSolicitacao } from '../../services/admin';
import { ToastService } from '../../services/toast';
import { formatCpf } from '../../utils/cpf';
import { reduzirImagem } from '../../utils/imagem';
import { CONTATO_EQUIPE, gravarProtocolo, lerProtocolo, limparProtocolo } from '../../utils/pedido-sindico';
import { formatTelefone, telefoneCompleto } from '../../utils/telefone';
import { erroEmail } from '../../utils/validacao';
import { Icone } from '../../components/icone/icone';

type Documento = 'identidade' | 'comprovante';
const TIPOS = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Component({
  selector: 'app-solicitar-acesso',
  imports: [FormsModule, RouterLink, Icone],
  templateUrl: './solicitar-acesso.html',
  styleUrl: './solicitar-acesso.css',
})
export class SolicitarAcesso implements OnInit, OnDestroy {
  private admin = inject(AdminService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private location = inject(Location);
  private toast = inject(ToastService);

  private timer: ReturnType<typeof setInterval> | null = null;
  private protocolo: string | null = null;

  contato = CONTATO_EQUIPE;
  encodeURIComponent = encodeURIComponent;

  acompanhando = signal(false);
  status = signal<StatusSolicitacao | null>(null);
  carregado = signal(false);
  enviando = signal(false);
  identidade = signal<File | null>(null);
  comprovante = signal<File | null>(null);
  erros = signal<Record<string, string>>({});

  nome = '';
  cpf = '';
  email = '';
  telefone = '';
  condominio = '';
  endereco = '';
  aceite = false;

  async ngOnInit() {
    const param = this.route.snapshot.paramMap.get('protocolo');

    if (param) {
      this.acompanhando.set(true);
      if (param !== 'acompanhar') {
        if (!UUID.test(param)) { this.carregado.set(true); return; }
        gravarProtocolo(param);
        this.location.replaceState('/solicitar-acesso/acompanhar');
      }
      this.protocolo = lerProtocolo();
      await this.atualizar();
      this.carregado.set(true);
      this.timer = setInterval(() => void this.atualizar(), 8000);
      return;
    }

    if (lerProtocolo()) this.router.navigate(['/solicitar-acesso', 'acompanhar'], { replaceUrl: true });
  }

  ngOnDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async atualizar() {
    if (!this.protocolo || !UUID.test(this.protocolo)) return;
    const s = await this.admin.consultarSolicitacao(this.protocolo);
    if (!s) { limparProtocolo(); this.status.set(null); return; }
    this.status.set(s);
    if ((s.status === 'Recusada' || s.conta_criada) && this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  novoPedido() {
    limparProtocolo();
    this.router.navigate(['/solicitar-acesso']);
  }

  irParaLogin() {
    limparProtocolo();
  }


  limpar(campo: string) {
    if (!this.erros()[campo]) return;
    const { [campo]: _, ...resto } = this.erros();
    this.erros.set(resto);
  }

  conferirEmail() {
    const msg = erroEmail(this.email);
    const { email: _, ...resto } = this.erros();
    this.erros.set(msg ? { ...resto, email: msg } : resto);
  }

  onCpf(e: Event) {
    const el = e.target as HTMLInputElement;
    this.cpf = formatCpf(el.value);
    el.value = this.cpf;
    this.limpar('cpf');
  }

  onTelefone(e: Event) {
    const el = e.target as HTMLInputElement;
    this.telefone = formatTelefone(el.value);
    el.value = this.telefone;
    this.limpar('telefone');
  }

  async escolher(e: Event, qual: Documento) {
    const input = e.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    input.value = '';
    if (!arquivo) return;
    if (!TIPOS.includes(arquivo.type)) { this.toast.show('Use JPG, PNG, WEBP ou PDF.'); return; }

    const pronto = arquivo.type.startsWith('image/') ? await reduzirImagem(arquivo, 1800, 0.85) : arquivo;
    if (pronto.size > 5 * 1024 * 1024) { this.toast.show('O arquivo passa de 5 MB.'); return; }
    (qual === 'identidade' ? this.identidade : this.comprovante).set(pronto);
    this.limpar(qual);
  }

  remover(qual: Documento) {
    (qual === 'identidade' ? this.identidade : this.comprovante).set(null);
  }

  private validar(): boolean {
    const e: Record<string, string> = {};
    if (this.nome.trim().length < 3) e['nome'] = 'Informe o nome completo.';
    if (this.cpf.length < 14) e['cpf'] = 'CPF incompleto. Use 000.000.000-00.';
    const em = erroEmail(this.email);
    if (em) e['email'] = em;
    if (!this.telefone) e['telefone'] = 'Informe o telefone.';
    else if (!telefoneCompleto(this.telefone)) e['telefone'] = 'Telefone incompleto. Use (11) 91234-5678.';
    if (this.condominio.trim().length < 3) e['condominio'] = 'Informe o nome do condomínio.';
    if (this.endereco.trim().length < 5) e['endereco'] = 'Informe o endereço do condomínio.';
    if (!this.identidade()) e['identidade'] = 'Anexe o documento de identidade.';
    if (!this.comprovante()) e['comprovante'] = 'Anexe o comprovante de síndico.';
    if (!this.aceite) e['aceite'] = 'É preciso concordar para continuar.';
    this.erros.set(e);
    return Object.keys(e).length === 0;
  }

    async enviar() {
    if (!this.validar()) {
      const n = Object.keys(this.erros()).length;
      this.toast.show(n === 1 ? 'Corrija o campo destacado.' : `Corrija os ${n} campos destacados.`);
      setTimeout(() => document.querySelector('.field.error, .erro-aceite')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0);
      return;
    }
    const id = this.identidade()!;
    const comp = this.comprovante()!;
    const email = this.email.trim().toLowerCase();

    this.enviando.set(true);

    const conflito = await this.admin.verificarPedido(this.cpf, email);
    if (conflito) {
      this.enviando.set(false);
      this.erros.set({ [conflito.includes('CPF') ? 'cpf' : 'email']: conflito });
      this.toast.show(conflito);
      return;
    }

    const protocolo = crypto.randomUUID();
    const docI = await this.admin.enviarDocumento(protocolo, id, 'identidade');
    const docC = docI ? await this.admin.enviarDocumento(protocolo, comp, 'comprovante') : null;
    if (!docI || !docC) {
      await this.admin.removerDocumentos([docI, docC]);
      this.enviando.set(false);
      this.toast.show('Não foi possível enviar os documentos. Tente de novo.');
      return;
    }

    const { error } = await this.admin.solicitarAcesso({
      protocolo, nome: this.nome.trim(), cpf: this.cpf, email,
      telefone: this.telefone, condominio: this.condominio.trim(), endereco: this.endereco.trim(),
      docIdentidade: docI, docComprovante: docC,
    });
    if (error) {
      await this.admin.removerDocumentos([docI, docC]);
      this.enviando.set(false);
      this.toast.show(error.message);
      return;
    }
    this.enviando.set(false);

    gravarProtocolo(protocolo);
    this.router.navigate(['/solicitar-acesso', 'acompanhar']);
  }
}