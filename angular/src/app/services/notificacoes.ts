import { Injectable, inject, signal } from '@angular/core';
import { RealtimeChannel } from '@supabase/supabase-js';
import { Notificacao, StoreService } from './store';
import { ToastService } from './toast';

@Injectable({ providedIn: 'root' })
export class NotificacoesService {
  private store = inject(StoreService);
  private toast = inject(ToastService);
  private canal: RealtimeChannel | null = null;
  private usuario: string | null = null;

  naoLidas = signal(0);
  ultima = signal<Notificacao | null>(null);

  constructor() {
    this.store.supabase.auth.onAuthStateChange(evento => {
      if (evento === 'SIGNED_OUT') this.parar();
    });
  }

  async iniciar(usuarioId: string) {
    this.naoLidas.set(await this.store.countNotificacoesNaoLidas());
    if (this.usuario === usuarioId && this.canal) return;

    this.parar();
    this.usuario = usuarioId;
    this.canal = this.store.supabase
      .channel('notificacoes-' + usuarioId)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notificacoes', filter: `usuario_id=eq.${usuarioId}` },
        payload => {
          const n = payload.new as Notificacao;
          this.naoLidas.update(v => v + 1);
          this.ultima.set(n);
          this.toast.show(n.titulo);
        })
      .subscribe(estado => console.log('[notificações] canal:', estado));
  }

  async marcarTodasLidas() {
    await this.store.marcarNotificacoesLidas();
    this.naoLidas.set(0);
  }

  parar() {
    if (this.canal) void this.store.supabase.removeChannel(this.canal);
    this.canal = null;
    this.usuario = null;
    this.naoLidas.set(0);
    this.ultima.set(null);
  }
}