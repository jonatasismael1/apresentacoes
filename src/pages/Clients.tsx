import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Check, Edit2, FilePlus2, Plus, Search, Trash2, X } from 'lucide-react';
import AppShell from '../components/AppShell';
import LogoUpload from '../components/LogoUpload';
import { useStorage } from '../hooks/useStorage';
import { useToast } from '../components/toastContext';
import type { ClientProfile } from '../types';
import { FORMAT_OPTIONS, RESPONSIBLE_OPTIONS, TONE_OPTIONS } from '../constants/scriptOptions';

const emptyDraft = (): Partial<ClientProfile> & { name: string } => ({
  name: '',
  segment: '',
  logo: '',
  primaryColor: '#0090D0',
  tone: '',
  defaultFormat: 'Reels',
  defaultAudience: '',
  defaultResponsible: '',
  notes: '',
});

const Clients: React.FC = () => {
  const navigate = useNavigate();
  const { clientProfiles, presentations, saveClientProfile, deleteClientProfile } = useStorage();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<(Partial<ClientProfile> & { name: string }) | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const presentationCountByClient = useMemo(() => {
    const counts = new Map<string, number>();
    presentations.forEach(p => {
      if (p.archivedAt) return;
      const key = p.clientProfileId || p.clientName;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return counts;
  }, [presentations]);

  const filteredClients = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return clientProfiles;
    return clientProfiles.filter(c =>
      [c.name, c.segment, c.defaultFormat, c.tone, c.defaultResponsible]
        .join(' ')
        .toLowerCase()
        .includes(term)
    );
  }, [clientProfiles, search]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    saveClientProfile({
      ...editing,
      name: editing.name.trim(),
    });
    showToast(editing.id ? 'Cliente atualizado.' : 'Cliente cadastrado.', 'success');
    setEditing(null);
  };

  return (
    <AppShell
      title="Clientes"
      subtitle="Organize logos, cores e padrões para criar apresentações em 1 clique."
      headerAction={
        !editing && (
          <button onClick={() => setEditing(emptyDraft())} className="btn-primary px-3.5">
            <Plus size={18} />
            <span className="hidden sm:inline">Novo cliente</span>
            <span className="sm:hidden">Novo</span>
          </button>
        )
      }
    >
      {editing ? (
        <form onSubmit={handleSave} className="card p-4 sm:p-6 max-w-2xl mx-auto space-y-5">
          <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
            <h2 className="font-display font-bold text-base sm:text-lg text-white">
              {editing.id ? `Editar: ${editing.name}` : 'Novo cliente'}
            </h2>
            <button type="button" onClick={() => setEditing(null)} className="btn-ghost">
              <X size={18} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Nome do Cliente *</label>
              <input
                required
                value={editing.name}
                onChange={e => setEditing({ ...editing, name: e.target.value })}
                className="input-field"
                placeholder="Ex: Clínica Exemplo"
              />
            </div>
            <div>
              <label className="label">Segmento</label>
              <input
                value={editing.segment || ''}
                onChange={e => setEditing({ ...editing, segment: e.target.value })}
                className="input-field"
                placeholder="Ex: Saúde / Odontologia"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <div>
              <label className="label">Logo do Cliente</label>
              <LogoUpload
                label="Subir Logo"
                value={editing.logo || ''}
                onChange={val => setEditing({ ...editing, logo: val })}
              />
            </div>
            <div className="space-y-4">
              <div>
                <label className="label">Cor Primária</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={editing.primaryColor || '#0090D0'}
                    onChange={e => setEditing({ ...editing, primaryColor: e.target.value })}
                    className="h-[42px] w-14 bg-transparent border-none cursor-pointer rounded-lg"
                  />
                  <input
                    type="text"
                    value={editing.primaryColor || '#0090D0'}
                    onChange={e => setEditing({ ...editing, primaryColor: e.target.value })}
                    className="input-field flex-1 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="label">Responsável Padrão</label>
                <select
                  value={editing.defaultResponsible || ''}
                  onChange={e => setEditing({ ...editing, defaultResponsible: e.target.value })}
                  className="input-field"
                >
                  <option value="">Selecionar responsável...</option>
                  {RESPONSIBLE_OPTIONS.map(resp => (
                    <option key={resp} value={resp}>{resp}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="label">Formato Padrão</label>
            <div className="flex flex-wrap gap-2">
              {FORMAT_OPTIONS.map(fmt => (
                <button
                  type="button"
                  key={fmt}
                  onClick={() => setEditing({ ...editing, defaultFormat: fmt })}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all min-h-[38px] ${
                    editing.defaultFormat === fmt
                      ? 'border-dbe-blue bg-dbe-blue/15 text-dbe-blue'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Tonalidade Padrão</label>
              <select
                value={editing.tone || ''}
                onChange={e => setEditing({ ...editing, tone: e.target.value })}
                className="input-field"
              >
                <option value="">Selecionar tonalidade...</option>
                {TONE_OPTIONS.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Público-alvo Padrão</label>
              <input
                value={editing.defaultAudience || ''}
                onChange={e => setEditing({ ...editing, defaultAudience: e.target.value })}
                className="input-field"
                placeholder="Ex: Instagram / Mulheres 25-45"
              />
            </div>
          </div>

          <div>
            <label className="label">Notas sobre o cliente</label>
            <textarea
              value={editing.notes || ''}
              onChange={e => setEditing({ ...editing, notes: e.target.value })}
              className="input-field min-h-[84px]"
              placeholder="Restrições, palavras proibidas, estilo de gravação..."
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-3 border-t border-zinc-800/80">
            <button type="button" onClick={() => setEditing(null)} className="btn-secondary">Cancelar</button>
            <button type="submit" className="btn-primary">
              <Check size={16} />
              Salvar cliente
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" size={18} />
            <input
              type="text"
              placeholder="Buscar cliente por nome, segmento ou formato..."
              className="input-field pl-10"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          {filteredClients.length === 0 ? (
            <div className="card p-10 text-center space-y-3">
              <Building2 size={40} className="mx-auto text-zinc-700" />
              <p className="font-display font-bold text-zinc-200">
                {clientProfiles.length === 0 ? 'Nenhum cliente cadastrado' : 'Nenhum cliente encontrado'}
              </p>
              <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                Cadastre seus clientes com logo, cor e padrões para agilizar a criação de novos roteiros.
              </p>
              {clientProfiles.length === 0 && (
                <button onClick={() => setEditing(emptyDraft())} className="btn-primary mx-auto">
                  <Plus size={16} />
                  Cadastrar primeiro cliente
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              {filteredClients.map(client => {
                const count = presentationCountByClient.get(client.id) || presentationCountByClient.get(client.name) || 0;
                const accent = client.primaryColor || '#0090D0';

                return (
                  <div key={client.id} className="card flex flex-col justify-between">
                    <div className="h-1 w-full" style={{ backgroundColor: accent }} />
                    <div className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {client.logo ? (
                            <img
                              src={client.logo}
                              alt={client.name}
                              className="w-12 h-12 rounded-xl object-contain bg-zinc-950 border border-zinc-800 p-1 shrink-0"
                            />
                          ) : (
                            <div
                              className="w-12 h-12 rounded-xl flex items-center justify-center font-display font-bold text-sm text-white shrink-0"
                              style={{ backgroundColor: accent }}
                            >
                              {client.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <h3 className="font-display font-bold text-base text-white truncate">{client.name}</h3>
                            <p className="text-xs text-zinc-500 truncate">{client.segment || 'Sem segmento'}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => setEditing(client)}
                            className="btn-ghost p-2"
                            title="Editar cliente"
                          >
                            <Edit2 size={15} />
                          </button>
                          {confirmDeleteId === client.id ? (
                            <button
                              onClick={() => {
                                deleteClientProfile(client.id);
                                setConfirmDeleteId(null);
                                showToast('Cliente removido.', 'info');
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-red-500 text-white text-xs font-bold"
                            >
                              Confirmar
                            </button>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteId(client.id)}
                              className="btn-ghost p-2 hover:text-red-400"
                              title="Excluir cliente"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {client.defaultFormat && (
                          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-dbe-blue/10 text-dbe-blue font-semibold">
                            {client.defaultFormat}
                          </span>
                        )}
                        {client.defaultResponsible && (
                          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300">
                            {client.defaultResponsible}
                          </span>
                        )}
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 font-mono">
                          {count} {count === 1 ? 'ativa' : 'ativas'}
                        </span>
                      </div>

                      <button
                        onClick={() => navigate(`/novo?clientId=${client.id}`)}
                        className="btn-secondary w-full text-xs"
                      >
                        <FilePlus2 size={15} />
                        Nova apresentação para este cliente
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
};

export default Clients;
