import React, { useState } from 'react';
import { X, Plus, Edit2, Trash2, Building2, FilePlus2, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ClientProfile } from '../types';
import LogoUpload from './LogoUpload';
import { FORMAT_OPTIONS, RESPONSIBLE_OPTIONS, TONE_OPTIONS } from '../constants/scriptOptions';

interface ClientsModalProps {
  isOpen: boolean;
  onClose: () => void;
  clients: ClientProfile[];
  onSaveClient: (profile: Partial<ClientProfile> & { name: string }) => ClientProfile;
  onDeleteClient: (id: string) => void;
  onCreatePresentation?: (client: ClientProfile) => void;
  onSelectClient?: (client: ClientProfile) => void;
}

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

const ClientsModal: React.FC<ClientsModalProps> = ({
  isOpen,
  onClose,
  clients,
  onSaveClient,
  onDeleteClient,
  onCreatePresentation,
  onSelectClient,
}) => {
  const [editing, setEditing] = useState<(Partial<ClientProfile> & { name: string }) | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    const saved = onSaveClient({
      ...editing,
      name: editing.name.trim(),
    });
    setEditing(null);
    if (onSelectClient && !editing.id) {
      onSelectClient(saved);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
        >
          <div className="flex items-center justify-between p-5 border-b border-zinc-800">
            <div className="flex items-center gap-2.5">
              <Building2 className="text-dbe-blue" size={20} />
              <div>
                <h2 className="text-lg font-bold text-white">Organizar Clientes</h2>
                <p className="text-xs text-zinc-500">Salve logo, cor e padrões para agilizar novas apresentações.</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {!editing && (
                <button onClick={() => setEditing(emptyDraft())} className="btn-primary text-xs py-2 px-3">
                  <Plus size={16} />
                  Novo cliente
                </button>
              )}
              <button onClick={onClose} className="btn-ghost p-2 rounded-full">
                <X size={20} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {editing ? (
              <form onSubmit={handleSave} className="space-y-5">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <h3 className="font-bold text-sm text-zinc-200">
                    {editing.id ? `Editar cliente: ${editing.name}` : 'Novo cliente'}
                  </h3>
                  <button type="button" onClick={() => setEditing(null)} className="text-xs text-zinc-400 hover:text-white">
                    Voltar à lista
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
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
                          className="h-10 w-16 bg-transparent border-none cursor-pointer"
                        />
                        <input
                          type="text"
                          value={editing.primaryColor || '#0090D0'}
                          onChange={e => setEditing({ ...editing, primaryColor: e.target.value })}
                          className="input-field flex-1"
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
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                          editing.defaultFormat === fmt
                            ? 'border-dbe-blue bg-dbe-blue/15 text-dbe-blue'
                            : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  <label className="label">Notas sobre o cliente (Opcional)</label>
                  <textarea
                    value={editing.notes || ''}
                    onChange={e => setEditing({ ...editing, notes: e.target.value })}
                    className="input-field min-h-[70px] text-sm"
                    placeholder="Restrições, palavras proibidas, estilo de gravação..."
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
                  <button type="button" onClick={() => setEditing(null)} className="btn-secondary">Cancelar</button>
                  <button type="submit" className="btn-primary">
                    <Check size={16} />
                    Salvar cliente
                  </button>
                </div>
              </form>
            ) : clients.length === 0 ? (
              <div className="text-center py-14 space-y-3">
                <Building2 size={42} className="mx-auto text-zinc-700" />
                <p className="text-zinc-300 font-semibold">Nenhum cliente organizado ainda</p>
                <p className="text-xs text-zinc-500 max-w-md mx-auto">
                  Cadastre seus clientes com logo, cor e formato padrão para preencher novas apresentações em 1 clique.
                </p>
                <button onClick={() => setEditing(emptyDraft())} className="btn-primary mx-auto text-sm">
                  <Plus size={16} />
                  Cadastrar primeiro cliente
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {clients.map(client => (
                  <div key={client.id} className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 flex flex-col justify-between gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {client.logo ? (
                          <img src={client.logo} alt={client.name} className="w-12 h-12 rounded-lg object-contain bg-zinc-900 border border-zinc-800 p-1 shrink-0" />
                        ) : (
                          <div
                            className="w-12 h-12 rounded-lg flex items-center justify-center font-black text-white shrink-0"
                            style={{ backgroundColor: client.primaryColor || '#0090D0' }}
                          >
                            {client.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="font-bold text-white truncate">{client.name}</h3>
                          <p className="text-xs text-zinc-500 truncate">{client.segment || 'Sem segmento'}</p>
                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                            {client.defaultFormat && (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-dbe-blue/10 text-dbe-blue font-bold uppercase">
                                {client.defaultFormat}
                              </span>
                            )}
                            {client.tone && (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-900 text-zinc-400 border border-zinc-800">
                                {client.tone}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => setEditing(client)}
                          className="btn-ghost p-1.5"
                          title="Editar cliente"
                        >
                          <Edit2 size={14} />
                        </button>
                        {confirmDeleteId === client.id ? (
                          <button
                            onClick={() => {
                              onDeleteClient(client.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-1 rounded bg-red-500 text-white text-[10px] font-bold"
                          >
                            Confirmar
                          </button>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteId(client.id)}
                            className="btn-ghost p-1.5 hover:text-red-400"
                            title="Excluir cliente"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2 pt-2 border-t border-zinc-900">
                      {onSelectClient && (
                        <button
                          onClick={() => {
                            onSelectClient(client);
                            onClose();
                          }}
                          className="btn-primary flex-1 py-1.5 text-xs"
                        >
                          <Check size={14} />
                          Usar nesta apresentação
                        </button>
                      )}
                      {onCreatePresentation && (
                        <button
                          onClick={() => {
                            onCreatePresentation(client);
                            onClose();
                          }}
                          className="btn-secondary flex-1 py-1.5 text-xs"
                        >
                          <FilePlus2 size={14} />
                          Nova apresentação
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default ClientsModal;
