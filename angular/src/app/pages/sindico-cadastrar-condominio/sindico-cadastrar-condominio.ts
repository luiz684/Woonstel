import { Component, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CondominioCompleto, Profile, StoreService } from '../../services/store';
import { ToastService } from '../../services/toast';
import { CONTATO_EQUIPE } from '../../utils/pedido-sindico';

@Component({
  selector: 'app-sindico-cadastrar-condominio',
  imports: [FormsModule, RouterLink],
  templateUrl: './sindico-cadastrar-condominio.html',
  styleUrl: './sindico-cadastrar-condominio.css',
})
export class SindicoCadastrarCondominio implements OnInit {
  private store = inject(StoreService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);

  private perfil: Profile | null = null;
  private existente: CondominioCompleto | null = null;

  contato = CONTATO_EQUIPE;
  onboarding = this.route.snapshot.queryParamMap.get('onboarding') === '1';
  nomeTravado = signal(false);
  enderecoTravado = signal(false);
  completando = signal(false);
  salvando = signal(false);

  nome = '';
  endereco = '';
  unidades: number | null = null;
  blocos: number | null = null;

  async ngOnInit() {
    this.perfil = await this.store.requireProfile('sindico');
    if (!this.perfil) { this.router.navigate(['/']); return; }

    this.existente = await this.store.getCondominioDoSindico(this.perfil.id);
    const c = this.existente;
    if (c) {
      this.nome = c.nome;
      this.endereco = c.endereco ?? '';
      this.unidades = c.unidades;
      this.blocos = c.blocos;
      this.nomeTravado.set(true);
      this.enderecoTravado.set(!!c.endereco);
      this.completando.set(!c.unidades || !c.blocos);
    }
  }

  async salvar() {
    if (!this.perfil) return;
    if (!this.nome.trim() || !this.endereco.trim()) {
      this.toast.show('Informe o nome e o endereço do condomínio.');
      return;
    }
    if (!this.unidades || this.unidades < 1) {
      this.toast.show('Informe o número de unidades.');
      return;
    }
    if (!this.blocos || this.blocos < 1) {
      this.toast.show('Informe o número de blocos ou torres.');
      return;
    }

    this.salvando.set(true);
    const dados = {
      nome: this.nome.trim(),
      endereco: this.endereco.trim(),
      unidades: Number(this.unidades),
      blocos: Number(this.blocos),
    };

    const { error } = this.existente
      ? await this.store.atualizarCondominio(this.existente.id, dados)
      : await this.store.criarCondominio({ ...dados, sindicoId: this.perfil.id });
    this.salvando.set(false);

    if (error) {
      this.toast.show('Erro ao salvar: ' + error.message);
      return;
    }
    this.toast.show('Condomínio salvo com sucesso!');
    setTimeout(() => this.router.navigate(['/sindico/inicio']), 900);
  }
}