import { Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Notificacao, StoreService } from '../../services/store';
import { NotificacoesService } from '../../services/notificacoes';
import { dataHoraBR } from '../../utils/format';
import { BottomNavSindico } from '../../components/bottom-nav-sindico/bottom-nav-sindico';

@Component({
  selector: 'app-sindico-notificacoes',
  imports: [RouterLink, BottomNavSindico],
  templateUrl: './sindico-notificacoes.html',
  styleUrl: './sindico-notificacoes.css',
})
export class SindicoNotificacoes implements OnInit {
  private store = inject(StoreService);
  private notif = inject(NotificacoesService);
  private router = inject(Router);

  itens = signal<Notificacao[]>([]);
  novas = signal<Set<string>>(new Set());
  carregado = signal(false);
  data = dataHoraBR;

  async ngOnInit() {
    const p = await this.store.requireProfile('sindico');
    if (!p) { this.router.navigate(['/']); return; }

    const lista = await this.store.getNotificacoes();
    this.itens.set(lista);
    this.novas.set(new Set(lista.filter(n => !n.lida).map(n => n.id)));
    this.carregado.set(true);

    if (this.novas().size > 0) await this.notif.marcarTodasLidas();
  }
}