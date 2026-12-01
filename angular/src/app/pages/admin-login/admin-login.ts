import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AdminService } from '../../services/admin';
import { StoreService } from '../../services/store';
import { ToastService } from '../../services/toast';
import { formatCpf } from '../../utils/cpf';

@Component({
  selector: 'app-admin-login',
  imports: [FormsModule],
  templateUrl: './admin-login.html',
  styleUrl: './admin-login.css',
})
export class AdminLogin implements OnInit {
  private admin = inject(AdminService);
  private store = inject(StoreService);
  private router = inject(Router);
  private toast = inject(ToastService);

  cpf = '';
  senha = '';
  mostrarSenha = signal(false);
  entrando = signal(false);

  async ngOnInit() {
    if (await this.admin.requireAdmin()) this.router.navigate(['/admin']);
  }

  onCpf(e: Event) {
    const el = e.target as HTMLInputElement;
    this.cpf = formatCpf(el.value);
    el.value = this.cpf;
  }

  async entrar() {
    if (this.cpf.length < 14 || !this.senha) {
      this.toast.show('Informe o CPF e a senha.');
      return;
    }
    this.entrando.set(true);
    const user = await this.store.signIn(this.cpf, 'admin', this.senha);
    this.entrando.set(false);
    if (!user || (user.tipo as string) !== 'admin') {
      this.toast.show('CPF ou senha incorretos.');
      return;
    }
    this.router.navigate(['/admin']);
  }
}