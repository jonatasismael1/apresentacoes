import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStorage } from '../hooks/useStorage';
import { useToast } from '../components/toastContext';
import {
  Archive,
  ArchiveRestore,
  Copy,
  Edit2,
  Eye,
  FileText,
  List,
  Monitor,
  MoreVertical,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Table2,
  Trash2,
  Undo2,
} from 'lucide-react';
import { motion } from 'framer-motion';
import AppShell from '../components/AppShell';
import type { ApprovalStatus, Presentation, SyncStatus } from '../types';
import { PRESENTATION_STATUSES, PRESENTATION_STATUS_LABELS } from '../constants/presentationStatus';

type ViewMode = 'cards' | 'table';
type DashboardTab = 'active' | 'archived';

const SYNC_LABELS: Record<SyncStatus, string> = {
  local: 'Local',
  syncing: 'Sincronizando',
  synced: 'Sincronizado',
  pending: 'Pendente',
  error: 'Erro',
};

const STATUS_BADGE_CLASSES: Record<ApprovalStatus, string> = {
  sent: 'bg-zinc-800 text-zinc-300 border border-zinc-700',
  approved: 'bg-dbe-green/15 text-dbe-green border border-dbe-green/30',
  revision: 'bg-yellow-500/15 text-yellow-400 border border-yellow-500/30',
  recorded: 'bg-dbe-blue/15 text-dbe-blue border border-dbe-blue/30',
  finalized: 'bg-zinc-900 text-zinc-500 border border-zinc-800',
};

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const {
    presentations,
    archivePresentation,
    restorePresentation,
    deletePresentation,
    duplicatePresentation,
    updateApprovalStatus,
    isLoading,
    syncError,
    syncStatusById,
    refresh,
    manualRefresh,
  } = useStorage();
  const { showToast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [clientFilter, setClientFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ApprovalStatus>('all');
  const [formatFilter, setFormatFilter] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  const [tab, setTab] = useState<DashboardTab>('active');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [pendingArchive, setPendingArchive] = useState<Presentation | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<Presentation | null>(null);

  const clients = useMemo(() => (
    Array.from(new Set(presentations.map(item => item.clientName).filter(Boolean))).sort()
  ), [presentations]);

  const formats = useMemo(() => (
    Array.from(new Set(presentations.map(item => item.format).filter(Boolean))).sort()
  ), [presentations]);

  const activeCounts = useMemo(() => {
    const active = presentations.filter(item => !item.archivedAt);
    return {
      total: active.length,
      sent: active.filter(i => (i.approvalStatus || 'sent') === 'sent').length,
      revision: active.filter(i => i.approvalStatus === 'revision').length,
      approved: active.filter(i => i.approvalStatus === 'approved').length,
      recorded: active.filter(i => i.approvalStatus === 'recorded').length,
    };
  }, [presentations]);

  const activeFilterCount = (clientFilter !== 'all' ? 1 : 0) + (formatFilter !== 'all' ? 1 : 0);

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return presentations
      .filter(item => tab === 'archived' ? Boolean(item.archivedAt) : !item.archivedAt)
      .filter(item => clientFilter === 'all' || item.clientName === clientFilter)
      .filter(item => statusFilter === 'all' || (item.approvalStatus || 'sent') === statusFilter)
      .filter(item => formatFilter === 'all' || item.format === formatFilter)
      .filter(item => {
        if (!term) return true;
        const haystack = [
          item.clientName,
          item.title,
          item.clientSegment,
          item.format,
          item.responsible,
          item.objective,
          ...item.scripts.flatMap(script => [script.title, script.theme, script.tone, script.cta]),
        ].join(' ').toLowerCase();
        return haystack.includes(term);
      })
      .sort((a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime());
  }, [presentations, searchTerm, clientFilter, statusFilter, formatFilter, tab]);

  const handleArchive = (presentation: Presentation) => {
    archivePresentation(presentation.id);
    setPendingArchive(presentation);
    showToast('Apresentação arquivada.', 'info');
  };

  const handleUndoArchive = () => {
    if (!pendingArchive) return;
    restorePresentation(pendingArchive.id);
    setPendingArchive(null);
    showToast('Apresentação restaurada.', 'success');
  };

  const handleDuplicate = (id: string) => {
    const newId = duplicatePresentation(id);
    if (newId) {
      showToast('Apresentação duplicada.', 'success');
    }
  };

  const handleDeletePermanently = () => {
    if (!deleteCandidate) return;
    deletePresentation(deleteCandidate.id);
    showToast('Apresentação excluída definitivamente.', 'success');
    setDeleteCandidate(null);
  };

  return (
    <AppShell
      title="Roteiros"
      subtitle="Gerencie apresentações, clientes e gravações."
      headerAction={
        <div className="flex items-center gap-2">
          <button
            onClick={() => manualRefresh()}
            disabled={isLoading}
            className="btn-ghost p-2"
            title="Sincronizar com a nuvem"
            aria-label="Sincronizar"
          >
            <RefreshCw size={18} className={isLoading ? 'animate-spin text-dbe-blue' : ''} />
          </button>
          <button
            onClick={() => navigate('/novo')}
            className="btn-primary px-3.5 lg:hidden"
          >
            <Plus size={18} />
            <span>Nova</span>
          </button>
        </div>
      }
    >
      {syncError && (
        <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-2xl flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-red-400 uppercase tracking-wider">Erro de sincronização</p>
            <p className="text-xs text-zinc-400 mt-0.5 truncate">{syncError}</p>
          </div>
          <button onClick={() => manualRefresh()} className="btn-secondary text-xs text-red-400 border-red-500/30 shrink-0">
            <RefreshCw size={13} />
            Tentar
          </button>
        </div>
      )}

      {pendingArchive && (
        <div className="mb-4 p-3 bg-dbe-blue/10 border border-dbe-blue/30 rounded-2xl flex items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-zinc-200 truncate">"{pendingArchive.clientName}" foi arquivada.</p>
          <button onClick={handleUndoArchive} className="btn-secondary text-xs shrink-0">
            <Undo2 size={14} />
            Desfazer
          </button>
        </div>
      )}

      {/* Barra de Busca e Filtros */}
      <section className="mb-4 space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" size={18} />
            <input
              type="text"
              placeholder="Buscar cliente, título, tema..."
              className="input-field pl-10"
              value={searchTerm}
              onChange={event => setSearchTerm(event.target.value)}
            />
          </div>
          <button
            onClick={() => setShowFilters(prev => !prev)}
            className={`btn-secondary px-3 relative ${showFilters || activeFilterCount > 0 ? 'border-dbe-blue/50 text-dbe-blue' : ''}`}
            title="Filtros"
          >
            <SlidersHorizontal size={17} />
            <span className="hidden sm:inline">Filtros</span>
            {activeFilterCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-dbe-blue text-white text-[10px] font-bold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
          <div className="hidden sm:flex gap-1.5">
            <button
              onClick={() => setViewMode('cards')}
              className={`btn-secondary px-3 ${viewMode === 'cards' ? 'text-dbe-blue border-dbe-blue/40' : ''}`}
              title="Cards"
            >
              <List size={17} />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`btn-secondary px-3 ${viewMode === 'table' ? 'text-dbe-blue border-dbe-blue/40' : ''}`}
              title="Tabela"
            >
              <Table2 size={17} />
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-2xl bg-dbe-dark border border-zinc-800/80">
            <div>
              <label className="label">Cliente</label>
              <select value={clientFilter} onChange={event => setClientFilter(event.target.value)} className="input-field">
                <option value="all">Todos os clientes</option>
                {clients.map(client => <option key={client} value={client}>{client}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Formato</label>
              <select value={formatFilter} onChange={event => setFormatFilter(event.target.value)} className="input-field">
                <option value="all">Todos os formatos</option>
                {formats.map(fmt => <option key={fmt} value={fmt}>{fmt}</option>)}
              </select>
            </div>
          </div>
        )}
      </section>

      {/* Abas Ativas/Arquivadas + Chips de Status */}
      <div className="mb-5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex p-1 rounded-xl bg-zinc-900 border border-zinc-800/80">
            <button
              onClick={() => setTab('active')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                tab === 'active' ? 'bg-dbe-blue text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Ativas ({presentations.filter(item => !item.archivedAt).length})
            </button>
            <button
              onClick={() => setTab('archived')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                tab === 'archived' ? 'bg-dbe-blue text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Arquivadas ({presentations.filter(item => item.archivedAt).length})
            </button>
          </div>

          {activeFilterCount > 0 && (
            <button
              onClick={() => { setClientFilter('all'); setFormatFilter('all'); setStatusFilter('all'); }}
              className="text-xs font-semibold text-dbe-blue hover:text-white"
            >
              Limpar filtros
            </button>
          )}
        </div>

        {tab === 'active' && (
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {[
              { key: 'all' as const, label: 'Todas', count: activeCounts.total },
              { key: 'sent' as const, label: 'Enviadas', count: activeCounts.sent },
              { key: 'revision' as const, label: 'Revisão', count: activeCounts.revision },
              { key: 'approved' as const, label: 'Aprovadas', count: activeCounts.approved },
              { key: 'recorded' as const, label: 'Gravadas', count: activeCounts.recorded },
            ].map(item => (
              <button
                key={item.key}
                onClick={() => setStatusFilter(prev => prev === item.key ? 'all' : item.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all whitespace-nowrap min-h-[34px] ${
                  statusFilter === item.key
                    ? 'border-dbe-blue bg-dbe-blue/15 text-dbe-blue'
                    : 'border-zinc-800 bg-dbe-dark text-zinc-400 hover:text-white'
                }`}
              >
                {item.label} <span className="font-mono opacity-75 ml-0.5">{item.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Lista / Grid */}
      {isLoading && presentations.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="card p-5 space-y-4 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-zinc-800" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-20 bg-zinc-800 rounded" />
                  <div className="h-4 w-40 bg-zinc-800 rounded" />
                </div>
              </div>
              <div className="h-10 bg-zinc-900 rounded-xl" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title={tab === 'archived' ? 'Nenhuma apresentação arquivada' : 'Nenhuma apresentação encontrada'}
          description={presentations.length === 0 ? 'Crie sua primeira apresentação ou sincronize novamente.' : 'Ajuste os filtros ou a busca.'}
          onRefresh={() => refresh()}
        />
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
          {filtered.map((presentation, index) => (
            <PresentationCard
              key={presentation.id}
              presentation={presentation}
              index={index}
              syncStatus={syncStatusById[presentation.id]}
              onView={() => navigate(`/visualizar/${presentation.id}`)}
              onEdit={() => navigate(`/editar/${presentation.id}`)}
              onTeleprompter={() => navigate(`/teleprompter/${presentation.id}`)}
              onDuplicate={() => handleDuplicate(presentation.id)}
              onStatusChange={status => updateApprovalStatus(presentation.id, status)}
              onArchive={() => handleArchive(presentation)}
              onRestore={() => restorePresentation(presentation.id)}
              onDelete={() => setDeleteCandidate(presentation)}
            />
          ))}
        </div>
      ) : (
        <PresentationTable
          presentations={filtered}
          syncStatusById={syncStatusById}
          onView={presentation => navigate(`/visualizar/${presentation.id}`)}
          onEdit={presentation => navigate(`/editar/${presentation.id}`)}
          onTeleprompter={presentation => navigate(`/teleprompter/${presentation.id}`)}
          onDuplicate={presentation => handleDuplicate(presentation.id)}
          onDelete={presentation => setDeleteCandidate(presentation)}
          onArchive={handleArchive}
          onRestore={presentation => restorePresentation(presentation.id)}
        />
      )}

      {deleteCandidate && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-dbe-dark border border-red-500/30 rounded-2xl p-5 shadow-2xl">
            <h2 className="font-display text-lg font-bold text-white">Excluir definitivamente?</h2>
            <p className="text-sm text-zinc-400 mt-2">
              Esta ação remove "{deleteCandidate.clientName}" da lista local e envia a exclusão para a nuvem.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setDeleteCandidate(null)} className="btn-secondary">Cancelar</button>
              <button onClick={handleDeletePermanently} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2.5 min-h-[42px] rounded-xl text-sm font-semibold transition-all flex items-center gap-2">
                <Trash2 size={16} />
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};

function EmptyState({ title, description, onRefresh }: { title: string; description?: string; onRefresh?: () => void }) {
  return (
    <div className="text-center py-14 px-4 card space-y-3">
      <FileText size={42} className="mx-auto text-zinc-700" />
      <p className="font-display text-zinc-200 text-base font-bold">{title}</p>
      {description && <p className="text-zinc-500 text-xs max-w-sm mx-auto">{description}</p>}
      {onRefresh && (
        <button onClick={onRefresh} className="btn-secondary mx-auto text-xs">
          <RefreshCw size={14} />
          Sincronizar novamente
        </button>
      )}
    </div>
  );
}

interface PresentationCardProps {
  presentation: Presentation;
  index: number;
  syncStatus?: SyncStatus;
  onView: () => void;
  onEdit: () => void;
  onTeleprompter: () => void;
  onDuplicate: () => void;
  onStatusChange: (status: ApprovalStatus) => void;
  onArchive: () => void;
  onRestore: () => void;
  onDelete: () => void;
}

function PresentationCard({
  presentation,
  index,
  syncStatus,
  onView,
  onEdit,
  onTeleprompter,
  onDuplicate,
  onStatusChange,
  onArchive,
  onRestore,
  onDelete,
}: PresentationCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const accentColor = presentation.primaryColor || '#0090D0';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.025, 0.2) }}
      className="card group relative overflow-visible"
    >
      <div className="h-1 w-full rounded-t-2xl" style={{ backgroundColor: accentColor }} />
      <div className="p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-3 min-w-0">
            {presentation.clientLogo ? (
              <img
                src={presentation.clientLogo}
                alt={presentation.clientName}
                className="w-11 h-11 rounded-xl object-contain bg-zinc-950 border border-zinc-800 p-1 shrink-0"
              />
            ) : (
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center font-display font-bold text-xs text-white shrink-0"
                style={{ backgroundColor: accentColor }}
              >
                {(presentation.clientName || 'CL').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-dbe-green block truncate">
                {presentation.clientSegment || 'Geral'}
              </span>
              <h3 className="font-display text-base font-bold text-white leading-tight truncate">
                {presentation.clientName}
              </h3>
              <p className="text-zinc-400 text-xs mt-0.5 line-clamp-1">{presentation.title}</p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <StatusBadges presentation={presentation} syncStatus={syncStatus} />
            <div className="relative">
              <button
                onClick={() => setMenuOpen(prev => !prev)}
                className="btn-ghost p-2"
                title="Mais ações"
                aria-label="Mais ações"
              >
                <MoreVertical size={16} />
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 mt-1 w-44 rounded-xl bg-zinc-900 border border-zinc-800 shadow-2xl py-1 z-20">
                    <button
                      onClick={() => { setMenuOpen(false); onDuplicate(); }}
                      className="w-full px-3.5 py-2.5 text-left text-xs text-zinc-300 hover:bg-zinc-800 flex items-center gap-2"
                    >
                      <Copy size={14} />
                      Duplicar
                    </button>
                    {presentation.archivedAt ? (
                      <button
                        onClick={() => { setMenuOpen(false); onRestore(); }}
                        className="w-full px-3.5 py-2.5 text-left text-xs text-dbe-green hover:bg-zinc-800 flex items-center gap-2"
                      >
                        <ArchiveRestore size={14} />
                        Restaurar
                      </button>
                    ) : (
                      <button
                        onClick={() => { setMenuOpen(false); onArchive(); }}
                        className="w-full px-3.5 py-2.5 text-left text-xs text-zinc-300 hover:bg-zinc-800 flex items-center gap-2"
                      >
                        <Archive size={14} />
                        Arquivar
                      </button>
                    )}
                    <button
                      onClick={() => { setMenuOpen(false); onDelete(); }}
                      className="w-full px-3.5 py-2.5 text-left text-xs text-red-400 hover:bg-red-500/10 flex items-center gap-2"
                    >
                      <Trash2 size={14} />
                      Excluir
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs">
          <Metric label="Roteiros" value={String(presentation.scripts.length)} mono />
          <Metric label="Formato" value={presentation.format || 'Reels'} />
          <Metric label="Editado" value={formatDate(presentation.updatedAt || presentation.createdAt)} mono />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={presentation.approvalStatus || 'sent'}
            onChange={event => onStatusChange(event.target.value as ApprovalStatus)}
            aria-label="Alterar status"
            className="input-field py-2 text-xs flex-1"
          >
            {PRESENTATION_STATUSES.map(status => (
              <option key={status.value} value={status.value}>{status.label}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button onClick={onView} className="btn-secondary py-2 px-2 text-xs">
            <Eye size={14} />
            <span>Ver</span>
          </button>
          <button onClick={onEdit} className="btn-primary py-2 px-2 text-xs">
            <Edit2 size={14} />
            <span>Editar</span>
          </button>
          <button onClick={onTeleprompter} className="btn-secondary py-2 px-2 text-xs" title="Teleprompter">
            <Monitor size={14} />
            <span>Ler</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function PresentationTable({
  presentations,
  syncStatusById,
  onView,
  onEdit,
  onTeleprompter,
  onDuplicate,
  onDelete,
  onArchive,
  onRestore,
}: {
  presentations: Presentation[];
  syncStatusById: Record<string, SyncStatus>;
  onView: (presentation: Presentation) => void;
  onEdit: (presentation: Presentation) => void;
  onTeleprompter: (presentation: Presentation) => void;
  onDuplicate: (presentation: Presentation) => void;
  onDelete: (presentation: Presentation) => void;
  onArchive: (presentation: Presentation) => void;
  onRestore: (presentation: Presentation) => void;
}) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-zinc-950/70 text-zinc-500 uppercase text-xs">
          <tr>
            <th className="text-left p-4">Cliente</th>
            <th className="text-left p-4">Título</th>
            <th className="text-left p-4">Formato</th>
            <th className="text-left p-4">Roteiros</th>
            <th className="text-left p-4">Editado</th>
            <th className="text-left p-4">Status</th>
            <th className="text-right p-4">Ações</th>
          </tr>
        </thead>
        <tbody>
          {presentations.map(presentation => (
            <tr key={presentation.id} className="border-t border-zinc-800/80 hover:bg-zinc-900/50">
              <td className="p-4 font-semibold text-white">{presentation.clientName}</td>
              <td className="p-4 text-zinc-300">{presentation.title}</td>
              <td className="p-4 text-zinc-400 text-xs">{presentation.format || 'Reels'}</td>
              <td className="p-4 text-zinc-400 font-mono">{presentation.scripts.length}</td>
              <td className="p-4 text-zinc-500 font-mono text-xs">{formatDate(presentation.updatedAt || presentation.createdAt)}</td>
              <td className="p-4"><StatusBadges presentation={presentation} syncStatus={syncStatusById[presentation.id]} /></td>
              <td className="p-4">
                <div className="flex justify-end gap-1">
                  <button onClick={() => onView(presentation)} className="btn-ghost p-2" title="Visualizar"><Eye size={14} /></button>
                  <button onClick={() => onEdit(presentation)} className="btn-ghost p-2" title="Editar"><Edit2 size={14} /></button>
                  <button onClick={() => onTeleprompter(presentation)} className="btn-ghost p-2" title="Teleprompter"><Monitor size={14} /></button>
                  <button onClick={() => onDuplicate(presentation)} className="btn-ghost p-2" title="Duplicar"><Copy size={14} /></button>
                  {presentation.archivedAt
                    ? <button onClick={() => onRestore(presentation)} className="btn-ghost p-2 text-dbe-green" title="Restaurar"><ArchiveRestore size={14} /></button>
                    : <button onClick={() => onArchive(presentation)} className="btn-ghost p-2" title="Arquivar"><Archive size={14} /></button>}
                  <button onClick={() => onDelete(presentation)} className="btn-ghost p-2 hover:text-red-400" title="Excluir"><Trash2 size={14} /></button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StatusBadges({ presentation, syncStatus }: { presentation: Presentation; syncStatus?: SyncStatus }) {
  const approval = presentation.approvalStatus || 'sent';
  return (
    <div className="flex flex-col items-end gap-1">
      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${STATUS_BADGE_CLASSES[approval]}`}>
        {PRESENTATION_STATUS_LABELS[approval]}
      </span>
      {syncStatus && syncStatus !== 'synced' && (
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-dbe-blue/10 text-dbe-blue font-bold">
          {SYNC_LABELS[syncStatus]}
        </span>
      )}
    </div>
  );
}

function Metric({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-xl bg-zinc-900/70 border border-zinc-800/70 px-2.5 py-2">
      <p className="text-[10px] uppercase tracking-wider text-zinc-500">{label}</p>
      <p className={`text-zinc-200 font-semibold mt-0.5 truncate ${mono ? 'font-mono text-xs' : 'text-xs'}`}>{value}</p>
    </div>
  );
}

function formatDate(value?: string) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('pt-BR');
}

export default Dashboard;
