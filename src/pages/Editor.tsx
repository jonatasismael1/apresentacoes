import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useStorage } from '../hooks/useStorage';
import { useToast } from '../components/toastContext';
import type { ApprovalStatus, ClientProfile, Presentation, Script } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { 
  ArrowLeft, Save, Plus, Trash2, 
  Copy, Layout, Eye, Settings, GripVertical, FileText, ChevronDown, ChevronRight,
  CheckCircle, AlertTriangle, BookOpen, UserPlus, History, Building2, ChevronsUpDown
} from 'lucide-react';
import LogoUpload from '../components/LogoUpload';
import PresentationPreview from '../components/PresentationPreview';
import BulkImportModal from '../components/BulkImportModal';
import ClientsModal from '../components/ClientsModal';
import { motion, AnimatePresence } from 'framer-motion';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import type { DropResult } from '@hello-pangea/dnd';
import { SCRIPT_TEMPLATES } from '../constants/scriptTemplates';
import { PRESENTATION_STATUSES } from '../constants/presentationStatus';
import { FORMAT_OPTIONS, RESPONSIBLE_OPTIONS, THEME_OPTIONS, TONE_OPTIONS } from '../constants/scriptOptions';

const Editor: React.FC = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    presentations,
    clientProfiles,
    getPresentation,
    savePresentation,
    savePresentationDraft,
    saveClientProfile,
    deleteClientProfile,
    createClientProfileFromPresentation,
  } = useStorage();
  const { showToast } = useToast();
  const hasLoaded = useRef(false);
  const autoSaveTimerRef = useRef<number | null>(null);
  const saveStateTimerRef = useRef<number | null>(null);
  const lastSavedFingerprintRef = useRef('');
  const latestFormDataRef = useRef<Presentation | null>(null);
  const scriptRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [isLoading, setIsLoading] = useState(!!id);
  const [formData, setFormData] = useState<Presentation>({
    id: uuidv4(),
    clientName: '',
    clientSegment: '',
    title: '',
    objective: '',
    format: 'Reels',
    responsible: '',
    date: new Date().toLocaleDateString('pt-BR'),
    primaryColor: '#0090D0',
    scripts: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    approvalStatus: 'sent',
    comments: [],
    history: [],
  });

  const [activeTab, setActiveTab] = useState<'dados' | 'roteiros'>('dados');
  const [showPreview, setShowPreview] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [showClientsModal, setShowClientsModal] = useState(false);
  const [showClientDetails, setShowClientDetails] = useState(true);
  const [customFormatMode, setCustomFormatMode] = useState(false);

  const [saveState, setSaveState] = useState<'idle' | 'local' | 'syncing' | 'synced'>('idle');
  const [collapsedScripts, setCollapsedScripts] = useState<Set<string>>(new Set());
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [showScriptNav, setShowScriptNav] = useState(false);

  const segmentSuggestions = useMemo(() => (
    Array.from(new Set([
      ...clientProfiles.map(c => c.segment),
      ...presentations.map(p => p.clientSegment),
    ].filter(Boolean))).sort()
  ), [clientProfiles, presentations]);

  const selectedProfile = useMemo(
    () => clientProfiles.find(c => c.id === formData.clientProfileId),
    [clientProfiles, formData.clientProfileId],
  );

  useEffect(() => {
    if (id && !hasLoaded.current) {
      const existing = getPresentation(id);
      if (existing) {
        const loadTimer = window.setTimeout(() => {
          setFormData(existing);
          setCustomFormatMode(
            Boolean(existing.format) && !(FORMAT_OPTIONS as readonly string[]).includes(existing.format)
          );
          if (existing.clientProfileId) setShowClientDetails(false);
          lastSavedFingerprintRef.current = getDraftFingerprint(existing);
          hasLoaded.current = true;
          setIsLoading(false);
        }, 0);
        return () => window.clearTimeout(loadTimer);
      } else if (presentations.length > 0) {
        const stopTimer = window.setTimeout(() => setIsLoading(false), 0);
        return () => window.clearTimeout(stopTimer);
      }
    } else if (!id && !hasLoaded.current) {
      const clientIdParam = searchParams.get('clientId');
      const preselected = clientIdParam ? clientProfiles.find(c => c.id === clientIdParam) : undefined;
      const newTimer = window.setTimeout(() => {
        if (preselected) {
          setFormData(prev => ({
            ...prev,
            clientProfileId: preselected.id,
            clientName: preselected.name,
            clientSegment: preselected.segment,
            clientLogo: preselected.logo || prev.clientLogo,
            primaryColor: preselected.primaryColor || prev.primaryColor,
            secondaryColor: preselected.secondaryColor || prev.secondaryColor,
            format: preselected.defaultFormat || prev.format || 'Reels',
            responsible: preselected.defaultResponsible || prev.responsible,
          }));
          setShowClientDetails(false);
        }
        setIsLoading(false);
        hasLoaded.current = true;
      }, 0);
      return () => window.clearTimeout(newTimer);
    }
  }, [id, getPresentation, presentations.length, searchParams, clientProfiles]);

  const validation = {
    clientName: !formData.clientName.trim(),
    title: !formData.title.trim(),
  };
  const missingFields = [
    validation.clientName ? 'cliente' : '',
    validation.title ? 'título' : '',
    !formData.objective.trim() ? 'objetivo' : '',
    formData.scripts.length === 0 ? 'roteiros' : '',
  ].filter(Boolean);
  const completedItems = 4 - missingFields.length;

  useEffect(() => {
    latestFormDataRef.current = formData;
  }, [formData]);

  const persistDraft = useCallback((data: Presentation) => {
    if (!hasLoaded.current || isLoading || !hasMeaningfulContent(data)) return;

    const fingerprint = getDraftFingerprint(data);
    if (fingerprint === lastSavedFingerprintRef.current) return;

    savePresentationDraft(data);
    lastSavedFingerprintRef.current = fingerprint;
    setSaveState('syncing');

    if (saveStateTimerRef.current) {
      window.clearTimeout(saveStateTimerRef.current);
    }
    saveStateTimerRef.current = window.setTimeout(() => setSaveState('synced'), 900);
  }, [isLoading, savePresentationDraft]);

  useEffect(() => {
    if (!hasLoaded.current || isLoading || !hasMeaningfulContent(formData)) return;

    setSaveState('local');
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = window.setTimeout(() => {
      persistDraft(formData);
    }, 1200);

    return () => {
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [formData, isLoading, persistDraft]);

  useEffect(() => {
    const flushDraft = () => {
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
      if (latestFormDataRef.current) {
        persistDraft(latestFormDataRef.current);
      }
    };

    window.addEventListener('pagehide', flushDraft);
    return () => {
      flushDraft();
      window.removeEventListener('pagehide', flushDraft);
      if (saveStateTimerRef.current) {
        window.clearTimeout(saveStateTimerRef.current);
      }
    };
  }, [persistDraft]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-dbe-darker">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-dbe-blue"></div>
      </div>
    );
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleStatusChange = (approvalStatus: ApprovalStatus) => {
    setFormData(prev => {
      const next = { ...prev, approvalStatus };
      if (approvalStatus === 'finalized') {
        return { ...next, archivedAt: prev.archivedAt || new Date().toISOString() };
      }

      const { archivedAt: _archivedAt, ...activePresentation } = next;
      void _archivedAt;
      return activePresentation;
    });
  };

  const handleSave = () => {
    if (!formData.clientName || !formData.title) {
      showToast('Nome do cliente e título são obrigatórios', 'error');
      return;
    }
    setSaveState('syncing');
    const saved = savePresentation(formData);
    lastSavedFingerprintRef.current = getDraftFingerprint(saved);
    setFormData(saved);
    setTimeout(() => setSaveState('synced'), 1000);
    showToast('Salvo localmente. Sincronização enviada!', 'success');
    if (!id) navigate(`/editar/${formData.id}`);
  };

  const handleExit = () => {
    persistDraft(formData);
    navigate('/');
  };

  const addScript = () => {
    const newScript: Script = {
      id: uuidv4(),
      title: '',
      theme: '',
      audience: selectedProfile?.defaultAudience || '',
      tone: selectedProfile?.tone || '',
      hook: '',
      development: '',
      cta: '',
      notes: '',
      referenceLink: '',
    };
    setFormData(prev => ({
      ...prev,
      scripts: [...prev.scripts, newScript]
    }));
    setActiveTab('roteiros');
    showToast('Roteiro adicionado', 'info');
  };

  const addScriptFromTemplate = () => {
    const template = SCRIPT_TEMPLATES.find(item => item.id === selectedTemplateId);
    if (!template) return;
    const newScript: Script = { ...template.script, id: uuidv4() };
    setFormData(prev => ({ ...prev, scripts: [...prev.scripts, newScript] }));
    setSelectedTemplateId('');
    setActiveTab('roteiros');
    showToast(`Template "${template.name}" adicionado`, 'success');
  };

  const updateScript = (scriptId: string, updates: Partial<Script>) => {
    setFormData(prev => ({
      ...prev,
      scripts: prev.scripts.map(s => s.id === scriptId ? { ...s, ...updates } : s)
    }));
  };

  const deleteScript = (scriptId: string) => {
    setFormData(prev => ({
      ...prev,
      scripts: prev.scripts.filter(s => s.id !== scriptId)
    }));
    showToast('Roteiro removido', 'info');
  };

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const sourceIndex = result.source.index;
    const destinationIndex = result.destination.index;

    if (sourceIndex === destinationIndex) return;

    setFormData(prev => {
      const newScripts = Array.from(prev.scripts);
      const [movedScript] = newScripts.splice(sourceIndex, 1);
      newScripts.splice(destinationIndex, 0, movedScript);
      return { ...prev, scripts: newScripts };
    });
  };

  const duplicateScript = (script: Script) => {
    const duplicated: Script = { ...script, id: uuidv4(), title: `${script.title} (Cópia)` };
    setFormData(prev => ({ ...prev, scripts: [...prev.scripts, duplicated] }));
    showToast('Roteiro duplicado', 'info');
  };

  const toggleScriptCollapsed = (scriptId: string) => {
    setCollapsedScripts(prev => {
      const next = new Set(prev);
      if (next.has(scriptId)) next.delete(scriptId);
      else next.add(scriptId);
      return next;
    });
  };

  const scrollToScript = (scriptId: string) => {
    setCollapsedScripts(prev => {
      if (!prev.has(scriptId)) return prev;
      const next = new Set(prev);
      next.delete(scriptId);
      return next;
    });
    window.setTimeout(() => {
      scriptRefs.current[scriptId]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const toggleAllScripts = () => {
    if (collapsedScripts.size === formData.scripts.length) {
      setCollapsedScripts(new Set());
    } else {
      setCollapsedScripts(new Set(formData.scripts.map(s => s.id)));
    }
  };

  const applyClientProfileObject = (profile: ClientProfile) => {
    setFormData(prev => ({
      ...prev,
      clientProfileId: profile.id,
      clientName: profile.name,
      clientSegment: profile.segment,
      clientLogo: profile.logo || prev.clientLogo,
      primaryColor: profile.primaryColor || prev.primaryColor,
      secondaryColor: profile.secondaryColor || prev.secondaryColor,
      format: profile.defaultFormat || prev.format || 'Reels',
      responsible: profile.defaultResponsible || prev.responsible,
    }));
    setCustomFormatMode(
      Boolean(profile.defaultFormat) && !(FORMAT_OPTIONS as readonly string[]).includes(profile.defaultFormat || '')
    );
    setShowClientDetails(false);
  };

  const applyClientProfile = (profileId: string) => {
    if (!profileId) {
      setFormData(prev => ({ ...prev, clientProfileId: undefined }));
      setShowClientDetails(true);
      return;
    }
    const profile = clientProfiles.find(item => item.id === profileId);
    if (!profile) return;
    applyClientProfileObject(profile);
  };

  const saveClientProfileFromEditor = () => {
    if (!formData.clientName.trim()) {
      showToast('Informe o nome do cliente antes de salvar o perfil.', 'error');
      return;
    }
    const profile = createClientProfileFromPresentation(formData);
    setFormData(prev => ({ ...prev, clientProfileId: profile.id }));
    setShowClientDetails(false);
    showToast('Perfil de cliente salvo e sincronizado.', 'success');
  };

  const handleBulkImport = (newScripts: Script[]) => {
    const nextFormData = {
      ...formData,
      scripts: [...formData.scripts, ...newScripts],
    };
    latestFormDataRef.current = nextFormData;
    setFormData(nextFormData);
    persistDraft(nextFormData);
    showToast(`${newScripts.length} roteiros importados com sucesso!`, 'success');
  };

  return (
    <div className="flex flex-col min-h-[100dvh] lg:h-[100dvh] bg-dbe-darker">
      {/* Header */}
      <header className="min-h-16 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-2 px-3 py-2 md:px-6 bg-dbe-dark shrink-0">
        <div className="flex min-w-0 items-center gap-2 md:gap-4">
          <button onClick={handleExit} className="btn-ghost px-2 md:px-4" title="Voltar">
            <ArrowLeft size={20} />
          </button>
          <h1 className="font-bold hidden md:block">
            {id ? 'Editar Apresentação' : 'Nova Apresentação'}
          </h1>
          {saveState !== 'idle' && (
            <span className="text-[11px] md:text-xs font-bold text-dbe-blue bg-dbe-blue/10 px-2 py-1 rounded flex items-center gap-1 whitespace-nowrap">
              {saveState === 'synced' ? <CheckCircle size={12} /> : <RefreshDot />}
              {saveState === 'local' && 'Salvo localmente'}
              {saveState === 'syncing' && 'Sincronizando'}
              {saveState === 'synced' && 'Sincronizado'}
            </span>
          )}
        </div>
        
        <div className="flex flex-1 items-center justify-end gap-2 md:gap-3">
          <select
            value={formData.approvalStatus || 'sent'}
            onChange={event => handleStatusChange(event.target.value as ApprovalStatus)}
            className="input-field h-10 max-w-[145px] px-2 py-1 text-xs md:max-w-[180px]"
            aria-label="Status da apresentacao"
          >
            {PRESENTATION_STATUSES.map(status => (
              <option key={status.value} value={status.value}>{status.label}</option>
            ))}
          </select>
          <button onClick={() => setShowBulkImport(true)} className="btn-secondary px-3" title="Importar roteiros">
            <FileText size={18} />
            <span className="hidden sm:inline">Importar</span>
          </button>
          <button 
            onClick={() => setShowPreview(prev => !prev)} 
            className={`btn-secondary px-3 ${showPreview ? 'bg-dbe-blue/20 text-dbe-blue' : ''}`}
            title={showPreview ? 'Ocultar preview' : 'Ver preview'}
          >
            {showPreview ? <Settings size={18} className="lg:hidden" /> : <Eye size={18} className="lg:hidden" />}
            <Eye size={18} className="hidden lg:block" />
            <span className="hidden sm:inline">{showPreview ? 'Preview' : 'Preview'}</span>
          </button>
          <button onClick={() => navigate(`/visualizar/${formData.id}`)} className="btn-secondary hidden sm:flex" disabled={!id}>
            <Layout size={18} />
            Visualizar
          </button>
          <button onClick={handleSave} className="btn-primary px-3 md:px-4">
            <Save size={18} />
            Salvar
          </button>
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden">
        {/* Sidebar / Form */}
        <div className={`flex flex-col w-full lg:w-[450px] border-r border-zinc-800 bg-dbe-dark shrink-0 ${showPreview ? 'hidden lg:flex' : 'flex'}`}>
          <div className="p-3 border-b border-zinc-800/80 bg-[#0D0D11]">
            <div className="grid grid-cols-2 p-1 rounded-xl bg-zinc-900 border border-zinc-800/80">
              <button 
                onClick={() => setActiveTab('dados')}
                className={`py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${activeTab === 'dados' ? 'bg-dbe-blue text-white' : 'text-zinc-400 hover:text-white'}`}
              >
                Dados Gerais
              </button>
              <button 
                onClick={() => setActiveTab('roteiros')}
                className={`py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${activeTab === 'roteiros' ? 'bg-dbe-blue text-white' : 'text-zinc-400 hover:text-white'}`}
              >
                Roteiros ({formData.scripts.length})
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6 pb-[calc(2rem+env(safe-area-inset-bottom))] custom-scrollbar">
            {activeTab === 'dados' ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg border border-zinc-800 bg-zinc-950">
                  <span className="flex items-center gap-2 text-zinc-400">
                    {missingFields.length === 0 ? <CheckCircle size={14} className="text-dbe-green" /> : <AlertTriangle size={14} className="text-yellow-400" />}
                    {missingFields.length === 0 ? 'Apresentação pronta' : `Faltando: ${missingFields.join(', ')}`}
                  </span>
                  <span className="font-bold text-zinc-500">{completedItems}/4</span>
                </div>

                {/* Bloco 1: Cliente e Identidade */}
                <section className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">1. Cliente e Identidade</h2>
                    <button
                      type="button"
                      onClick={() => setShowClientsModal(true)}
                      className="text-xs font-bold text-dbe-blue hover:text-white flex items-center gap-1"
                    >
                      <Building2 size={13} />
                      Organizar clientes
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <select
                      value={formData.clientProfileId || ''}
                      onChange={event => applyClientProfile(event.target.value)}
                      className="input-field flex-1 text-sm"
                    >
                      <option value="">Selecionar cliente salvo...</option>
                      {clientProfiles.map(profile => (
                        <option key={profile.id} value={profile.id}>{profile.name}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={saveClientProfileFromEditor}
                      className="btn-secondary px-3"
                      title="Salvar dados atuais como perfil de cliente"
                    >
                      <UserPlus size={16} />
                    </button>
                  </div>

                  {formData.clientProfileId && !showClientDetails ? (
                    <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-zinc-900 border border-zinc-800">
                      <div className="flex items-center gap-3 min-w-0">
                        {formData.clientLogo ? (
                          <img src={formData.clientLogo} alt={formData.clientName} className="w-9 h-9 rounded object-contain bg-black p-0.5 shrink-0" />
                        ) : (
                          <div className="w-9 h-9 rounded flex items-center justify-center font-bold text-xs text-white shrink-0" style={{ backgroundColor: formData.primaryColor || '#0090D0' }}>
                            {(formData.clientName || 'CL').slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white truncate">{formData.clientName || 'Cliente'}</p>
                          <p className="text-xs text-zinc-500 truncate">{formData.clientSegment || 'Sem segmento'}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowClientDetails(true)}
                        className="text-xs text-dbe-blue hover:text-white shrink-0 font-medium"
                      >
                        Editar dados
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {formData.clientProfileId && (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => setShowClientDetails(false)}
                            className="text-xs text-zinc-500 hover:text-white"
                          >
                            Recolher dados do cliente
                          </button>
                        </div>
                      )}
                      <div>
                        <label className="label">Logo do Cliente (Opcional)</label>
                        <LogoUpload 
                          label="Subir Logo Cliente" 
                          value={formData.clientLogo || ''} 
                          onChange={(val) => setFormData(p => ({ ...p, clientLogo: val }))} 
                        />
                      </div>
                      <div className="group">
                        <label className="label">Nome do Cliente</label>
                        <input 
                          name="clientName"
                          value={formData.clientName}
                          onChange={handleInputChange}
                          className={`input-field ${validation.clientName ? 'border-red-500/50' : ''}`}
                          placeholder="Ex: Coca-Cola"
                        />
                        {validation.clientName && <p className="text-xs text-red-400 mt-1">Nome do cliente é obrigatório.</p>}
                      </div>
                      <div className="group">
                        <label className="label">Segmento</label>
                        <input 
                          name="clientSegment"
                          list="dbe-segment-suggestions"
                          value={formData.clientSegment}
                          onChange={handleInputChange}
                          className="input-field"
                          placeholder="Ex: Bebidas / Varejo"
                        />
                        <datalist id="dbe-segment-suggestions">
                          {segmentSuggestions.map(seg => <option key={seg} value={seg} />)}
                        </datalist>
                      </div>
                      <div className="group">
                        <label className="label">Cor do Cliente (Primária)</label>
                        <div className="flex gap-3">
                          <input 
                            type="color"
                            name="primaryColor"
                            value={formData.primaryColor || '#0090D0'}
                            onChange={handleInputChange}
                            className="h-10 w-20 bg-transparent border-none cursor-pointer"
                          />
                          <input 
                            type="text"
                            name="primaryColor"
                            value={formData.primaryColor || '#0090D0'}
                            onChange={handleInputChange}
                            className="input-field flex-1"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </section>

                {/* Bloco 2: Campanha e Formato */}
                <section className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4 space-y-4">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">2. Campanha e Formato</h2>

                  <div className="group">
                    <label className="label">Título da Apresentação</label>
                    <input 
                      name="title"
                      value={formData.title}
                      onChange={handleInputChange}
                      className={`input-field ${validation.title ? 'border-red-500/50' : ''}`}
                      placeholder="Ex: Campanha Verão 2026"
                    />
                    {validation.title && <p className="text-xs text-red-400 mt-1">Título é obrigatório.</p>}
                  </div>

                  <div className="group">
                    <label className="label">Objetivo da Campanha</label>
                    <textarea 
                      name="objective"
                      value={formData.objective}
                      onChange={handleInputChange}
                      className="input-field min-h-[90px]"
                      placeholder="Qual o objetivo principal?"
                    />
                  </div>

                  <div className="group">
                    <label className="label">Formato</label>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {FORMAT_OPTIONS.map(fmt => {
                        const isSelected = !customFormatMode && formData.format === fmt;
                        return (
                          <button
                            type="button"
                            key={fmt}
                            onClick={() => {
                              setCustomFormatMode(false);
                              setFormData(p => ({ ...p, format: fmt }));
                            }}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                              isSelected
                                ? 'border-dbe-blue bg-dbe-blue/15 text-dbe-blue'
                                : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white'
                            }`}
                          >
                            {fmt}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => setCustomFormatMode(true)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                          customFormatMode
                            ? 'border-dbe-blue bg-dbe-blue/15 text-dbe-blue'
                            : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white'
                        }`}
                      >
                        Outro
                      </button>
                    </div>
                    {customFormatMode && (
                      <input 
                        name="format"
                        value={formData.format}
                        onChange={handleInputChange}
                        className="input-field text-sm"
                        placeholder="Digite o formato personalizado"
                      />
                    )}
                  </div>

                  <div className="space-y-4">
                    <div className="group">
                      <label className="label">Responsável DBE</label>
                      <div className="flex flex-wrap gap-1.5">
                        {RESPONSIBLE_OPTIONS.map(resp => (
                          <button
                            type="button"
                            key={resp}
                            onClick={() => setFormData(p => ({ ...p, responsible: resp }))}
                            className={`px-3 py-2 rounded-lg text-xs font-bold border transition-all min-h-[38px] ${
                              formData.responsible === resp
                                ? 'border-dbe-blue bg-dbe-blue/15 text-dbe-blue'
                                : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white'
                            }`}
                          >
                            {resp}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="group">
                      <label className="label">Data</label>
                      <input 
                        name="date"
                        value={formData.date}
                        onChange={handleInputChange}
                        className="input-field"
                      />
                    </div>
                  </div>
                </section>

                {formData.history && formData.history.length > 0 && (
                  <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
                    <div className="flex items-center gap-2 text-sm font-bold mb-3">
                      <History size={16} className="text-dbe-blue" />
                      Histórico de versões
                    </div>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {formData.history.slice(0, 6).map(version => (
                        <div key={version.id} className="flex items-center justify-between text-xs border border-zinc-800 rounded-lg p-2">
                          <span className="text-zinc-300">{version.label}</span>
                          <span className="text-zinc-500">{new Date(version.createdAt).toLocaleString('pt-BR')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <BookOpen size={16} className="text-dbe-blue" />
                    Tipo de conteudo
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={selectedTemplateId}
                      onChange={event => setSelectedTemplateId(event.target.value)}
                      className="input-field flex-1"
                    >
                      <option value="">Escolher tipo...</option>
                      {SCRIPT_TEMPLATES.map(template => (
                        <option key={template.id} value={template.id}>{template.name}</option>
                      ))}
                    </select>
                    <button onClick={addScriptFromTemplate} disabled={!selectedTemplateId} className="btn-secondary px-3">
                      <Plus size={16} />
                    </button>
                  </div>
                </div>

                {formData.scripts.length > 0 && (
                  <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">Navegação dos roteiros</p>
                      <button
                        type="button"
                        onClick={toggleAllScripts}
                        className="text-[11px] font-bold text-dbe-blue hover:text-white flex items-center gap-1"
                      >
                        <ChevronsUpDown size={13} />
                        {collapsedScripts.size === formData.scripts.length ? 'Expandir todos' : 'Recolher todos'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowScriptNav(prev => !prev)}
                      className="mb-2 w-full flex items-center justify-between rounded-lg border border-zinc-800 px-3 py-2 text-left text-xs font-bold uppercase tracking-wider text-zinc-400"
                    >
                      <span>{showScriptNav ? 'Ocultar lista' : 'Ir para roteiro'}</span>
                      {showScriptNav ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </button>
                    {showScriptNav && (
                    <div className="space-y-1 max-h-44 overflow-y-auto">
                      {formData.scripts.map((script, index) => (
                        <button
                          key={script.id}
                          onClick={() => scrollToScript(script.id)}
                          className="w-full text-left px-3 py-2 rounded-lg hover:bg-zinc-900 text-xs text-zinc-300 flex items-center justify-between"
                        >
                          <span className="truncate">{index + 1}. {script.title || 'Sem título'}</span>
                          <ChevronRight size={14} className="text-zinc-500 shrink-0" />
                        </button>
                      ))}
                    </div>
                    )}
                  </div>
                )}

                <button onClick={addScript} className="btn-secondary w-full py-3 border-dashed border-2 border-zinc-800 bg-transparent hover:bg-zinc-900">
                  <Plus size={18} />
                  Adicionar Roteiro
                </button>

                <DragDropContext onDragEnd={onDragEnd}>
                  <Droppable droppableId="scripts-list">
                    {(provided) => (
                      <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-4">
                        <AnimatePresence>
                          {formData.scripts.map((script, index) => (
                            <Draggable key={script.id} draggableId={script.id} index={index}>
                              {(provided, snapshot) => (
                                <motion.div 
                                  ref={el => {
                                    provided.innerRef(el);
                                    scriptRefs.current[script.id] = el;
                                  }}
                                  {...provided.draggableProps}
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  className={`card p-4 border-zinc-700 space-y-4 ${snapshot.isDragging ? 'shadow-2xl border-dbe-blue/50 ring-2 ring-dbe-blue/20 bg-zinc-900/90 backdrop-blur-xl' : ''}`}
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <div 
                                        {...provided.dragHandleProps}
                                        className="cursor-grab active:cursor-grabbing p-1.5 hover:bg-zinc-800 rounded text-zinc-500"
                                      >
                                        <GripVertical size={16} />
                                      </div>
                                      <span className="text-xs font-bold bg-zinc-800 px-2 py-1 rounded text-zinc-300">#{index + 1}</span>
                                      {(() => {
                                        const words = [script.hook, script.development, script.cta]
                                          .join(' ')
                                          .trim()
                                          .split(/\s+/)
                                          .filter(Boolean).length;
                                        const seconds = Math.round((words / 150) * 60);
                                        return words > 0 ? (
                                          <span className="text-[10px] font-bold text-zinc-500 bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded-full">
                                            {words} pal · ~{seconds}s
                                          </span>
                                        ) : null;
                                      })()}
                                    </div>
                                    <div className="flex gap-1">
                                      <button onClick={() => toggleScriptCollapsed(script.id)} className="btn-ghost p-1">
                                        {collapsedScripts.has(script.id) ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                                      </button>
                                      <button onClick={() => duplicateScript(script)} className="btn-ghost p-1"><Copy size={14} /></button>
                                      <button onClick={() => deleteScript(script.id)} className="btn-ghost p-1 hover:text-red-500"><Trash2 size={14} /></button>
                                    </div>
                                  </div>

                                  {!collapsedScripts.has(script.id) && <div className="space-y-3">
                                    <input 
                                      placeholder="Título do roteiro" 
                                      className="input-field py-1 px-2 text-sm font-bold"
                                      value={script.title}
                                      onChange={(e) => updateScript(script.id, { title: e.target.value })}
                                    />
                                    <div className="grid grid-cols-2 gap-2">
                                      <input 
                                        placeholder="Tema" 
                                        list="dbe-theme-options"
                                        className="input-field py-1 px-2 text-xs"
                                        value={script.theme}
                                        onChange={(e) => updateScript(script.id, { theme: e.target.value })}
                                      />
                                      <input 
                                        placeholder="Tonalidade" 
                                        list="dbe-tone-options"
                                        className="input-field py-1 px-2 text-xs"
                                        value={script.tone}
                                        onChange={(e) => updateScript(script.id, { tone: e.target.value })}
                                      />
                                    </div>
                                    <input 
                                      placeholder="Público / Canal (Opcional)" 
                                      className="input-field py-1 px-2 text-xs"
                                      value={script.audience}
                                      onChange={(e) => updateScript(script.id, { audience: e.target.value })}
                                    />
                                    <div className="border-l-2 border-dbe-blue pl-2.5">
                                      <span className="block text-[10px] font-bold uppercase tracking-wider text-dbe-blue mb-1">Gancho (Hook)</span>
                                      <textarea 
                                        placeholder="Frase inicial para prender atenção" 
                                        className="input-field text-xs min-h-[60px]"
                                        value={script.hook}
                                        onChange={(e) => updateScript(script.id, { hook: e.target.value })}
                                      />
                                    </div>
                                    <div className="border-l-2 border-zinc-700 pl-2.5">
                                      <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">Desenvolvimento</span>
                                      <textarea 
                                        placeholder="Corpo do roteiro" 
                                        className="input-field text-xs min-h-[80px]"
                                        value={script.development}
                                        onChange={(e) => updateScript(script.id, { development: e.target.value })}
                                      />
                                    </div>
                                    <div className="border-l-2 border-dbe-green pl-2.5">
                                      <span className="block text-[10px] font-bold uppercase tracking-wider text-dbe-green mb-1">CTA</span>
                                      <input 
                                        placeholder="Chamada para ação" 
                                        className="input-field py-1.5 px-2 text-xs font-bold"
                                        value={script.cta}
                                        onChange={(e) => updateScript(script.id, { cta: e.target.value })}
                                      />
                                    </div>
                                    <textarea 
                                      placeholder="Observações de gravação" 
                                      className="input-field text-xs min-h-[40px] italic"
                                      value={script.notes}
                                      onChange={(e) => updateScript(script.id, { notes: e.target.value })}
                                    />
                                    <input 
                                      placeholder="Link de Referência (Opcional)" 
                                      className="input-field py-1 px-2 text-xs"
                                      value={script.referenceLink || ''}
                                      onChange={(e) => updateScript(script.id, { referenceLink: e.target.value })}
                                    />
                                  </div>}
                                </motion.div>
                              )}
                            </Draggable>
                          ))}
                        </AnimatePresence>
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </DragDropContext>
                
                {formData.scripts.length > 0 && (
                  <button onClick={addScript} className="btn-secondary w-full py-3">
                    <Plus size={18} />
                    Adicionar Outro Roteiro
                  </button>
                )}
                {formData.scripts.length === 0 && (
                  <div className="flex justify-end">
                     <button onClick={() => setShowBulkImport(true)} className="btn-ghost flex items-center gap-2 text-dbe-blue text-xs uppercase tracking-wider">
                      <FileText size={14} /> Importar em massa
                    </button>
                  </div>
                )}
                <datalist id="dbe-theme-options">
                  {THEME_OPTIONS.map(opt => <option key={opt} value={opt} />)}
                </datalist>
                <datalist id="dbe-tone-options">
                  {TONE_OPTIONS.map(opt => <option key={opt} value={opt} />)}
                </datalist>
              </div>
            )}
          </div>
        </div>

        {/* Preview Area */}
        <div className={`flex-1 bg-zinc-900 overflow-y-auto relative ${showPreview ? 'block' : 'hidden lg:block'}`}>
          <div className="sticky top-4 right-4 z-10 flex justify-end p-4 pointer-events-none">
            <div className="bg-dbe-blue/90 text-white px-3 py-1 rounded-full text-xs font-bold backdrop-blur-sm pointer-events-auto">
              MODO PREVIEW REAL-TIME
            </div>
          </div>
          <PresentationPreview data={formData} />
          
          <button 
            onClick={() => setShowPreview(false)}
            className="lg:hidden fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] right-4 z-30 h-12 min-w-28 px-4 bg-dbe-blue rounded-full shadow-2xl flex items-center justify-center gap-2 text-white font-bold"
            title="Editar roteiros"
          >
            <Settings size={20} />
            <span>Editar</span>
          </button>
        </div>
      </main>

      <BulkImportModal 
        isOpen={showBulkImport} 
        onClose={() => setShowBulkImport(false)} 
        onImport={handleBulkImport} 
        templates={SCRIPT_TEMPLATES}
      />

      <ClientsModal
        isOpen={showClientsModal}
        onClose={() => setShowClientsModal(false)}
        clients={clientProfiles}
        onSaveClient={saveClientProfile}
        onDeleteClient={deleteClientProfile}
        onSelectClient={applyClientProfileObject}
      />
    </div>
  );
};

function hasMeaningfulContent(data: Presentation) {
  const hasPresentationFields = [
    data.clientName,
    data.clientSegment,
    data.title,
    data.objective,
    data.format,
    data.responsible,
    data.clientLogo,
  ].some(value => Boolean(value?.trim()));

  return hasPresentationFields || data.scripts.some(script => (
    [
      script.title,
      script.theme,
      script.audience,
      script.tone,
      script.hook,
      script.development,
      script.cta,
      script.notes,
      script.referenceLink,
    ].some(value => Boolean(value?.trim()))
  ));
}

function getDraftFingerprint(data: Presentation) {
  const { updatedAt: _updatedAt, history: _history, ...draft } = data;
  void _updatedAt;
  void _history;
  return JSON.stringify(draft);
}

function RefreshDot() {
  return <span className="w-2 h-2 rounded-full bg-dbe-blue animate-pulse" />;
}

export default Editor;
