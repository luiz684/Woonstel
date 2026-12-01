import { Injectable, inject } from '@angular/core';
import { Profile, StoreService } from './store';

export interface SolicitacaoSindico {
  id: string;
  nome: string;
  cpf: string;
  email: string;
  telefone: string | null;
  condominio_nome: string;
  endereco: string | null;
  doc_identidade: string;
  doc_comprovante: string;
  status: 'Pendente' | 'Aprovada' | 'Recusada';
  motivo_recusa: string | null;
  analisado_em: string | null;
  created_at: string;
}

export interface StatusSolicitacao {
  status: 'Pendente' | 'Aprovada' | 'Recusada';
  motivo_recusa: string | null;
  token: string | null;
  nome: string;
  conta_criada: boolean;
}

export interface AdminDashboard {
  solicitacoes_pendentes: number;
  solicitacoes_aprovadas: number;
  solicitacoes_recusadas: number;
  sindicos: number;
  sindicos_bloqueados: number;
  condominios: number;
  moradores: number;
  unidades: number;
  solicitacoes_abertas: number;
  reservas_futuras: number;
}

export interface AdminCondominio {
  id: string;
  nome: string;
  endereco: string | null;
  unidades: number | null;
  blocos: number | null;
  sindico_nome: string | null;
  sindico_email: string | null;
  sindico_ativo: boolean | null;
  moradores: number;
  solicitacoes_abertas: number;
  reservas_futuras: number;
  created_at: string;
}

export interface AdminSindico {
  id: string;
  nome: string;
  cpf_mascarado: string;
  email: string;
  ativo: boolean;
  condominio: string | null;
  created_at: string;
}

export interface DadosSolicitacao {
  protocolo: string;
  nome: string;
  cpf: string;
  email: string;
  telefone: string;
  condominio: string;
  endereco: string;
  docIdentidade: string;
  docComprovante: string;
}

const EXTENSAO: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf',
};

@Injectable({ providedIn: 'root' })
export class AdminService {
  private store = inject(StoreService);
  private get db() { return this.store.supabase; }


  async requireAdmin(): Promise<Profile | null> {
    const p = await this.store.getCurrentProfile();
    return p && (p.tipo as string) === 'admin' ? p : null;
  }


  async enviarDocumento(protocolo: string, file: File, nome: string): Promise<string | null> {
    const ext = EXTENSAO[file.type];
    if (!ext) return null;
    const path = `pendentes/${protocolo}/${nome}.${ext}`;
    const { error } = await this.db.storage.from('documentos-sindico').upload(path, file, { contentType: file.type });
    if (error) { console.error('Erro ao enviar documento:', error.message); return null; }
    return path;
  }

  async solicitarAcesso(d: DadosSolicitacao) {
    return this.db.rpc('solicitar_acesso_sindico', {
      p_protocolo: d.protocolo, p_nome: d.nome, p_cpf: d.cpf, p_email: d.email, p_telefone: d.telefone,
      p_condominio: d.condominio, p_endereco: d.endereco,
      p_doc_identidade: d.docIdentidade, p_doc_comprovante: d.docComprovante,
    });
  }

  async consultarSolicitacao(protocolo: string): Promise<StatusSolicitacao | null> {
    const { data } = await this.db.rpc('consultar_solicitacao_sindico', { p_protocolo: protocolo });
    return ((data as StatusSolicitacao[]) ?? [])[0] ?? null;
  }


  async getSolicitacoes(): Promise<SolicitacaoSindico[]> {
    const { data } = await this.db.from('solicitacoes_sindico').select('*').order('created_at', { ascending: false });
    return (data as SolicitacaoSindico[]) ?? [];
  }

  async getDocumentoUrl(path: string): Promise<string | null> {
    const { data, error } = await this.db.storage.from('documentos-sindico').createSignedUrl(path, 600);
    if (error) { console.error(error.message); return null; }
    return data?.signedUrl ?? null;
  }

  async aprovar(id: string) { return this.db.rpc('aprovar_solicitacao_sindico', { p_id: id }); }
  async recusar(id: string, motivo: string) {
    return this.db.rpc('recusar_solicitacao_sindico', { p_id: id, p_motivo: motivo });
  }

  async getDashboard(): Promise<AdminDashboard | null> {
    const { data, error } = await this.db.rpc('admin_dashboard');
    if (error) { console.error(error.message); return null; }
    return data as AdminDashboard;
  }

  async getCondominios(): Promise<AdminCondominio[]> {
    const { data } = await this.db.rpc('admin_condominios');
    return (data as AdminCondominio[]) ?? [];
  }

  async getSindicos(): Promise<AdminSindico[]> {
    const { data } = await this.db.rpc('admin_sindicos');
    return (data as AdminSindico[]) ?? [];
  }

  async definirAcessoSindico(id: string, ativo: boolean) {
    return this.db.rpc('admin_definir_acesso_sindico', { p_id: id, p_ativo: ativo });
  }

  async verificarPedido(cpf: string, email: string): Promise<string | null> {
    const { data, error } = await this.db.rpc('verificar_pedido_sindico', { p_cpf: cpf, p_email: email });
    if (error) { console.error(error.message); return null; }
    return (data as string | null) ?? null;
  }
  async removerDocumentos(paths: (string | null)[]) {
    const lista = paths.filter((p): p is string => !!p);
    if (lista.length > 0) await this.db.storage.from('documentos-sindico').remove(lista);
  }
}