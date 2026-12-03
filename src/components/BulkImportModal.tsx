import React, { useMemo, useState } from 'react';
import { X, Check, FileText, AlertTriangle, ChevronDown, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { v4 as uuidv4 } from 'uuid';
import type { Script, ScriptTemplate } from '../types';

interface BulkImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (scripts: Script[]) => void;
  templates?: ScriptTemplate[];
}

interface ParsedScriptPreview {
  script: Script;
  warnings: string[];
}

type ScriptFieldKey =
  | 'title'
  | 'theme'
  | 'audience'
  | 'tone'
  | 'hook'
  | 'development'
  | 'cta'
  | 'notes'
  | 'referenceLink';

const EXAMPLES = [
  {
    label: 'Com rótulos (IA/Doc)',
    text: `Roteiro 1 - Dor principal do cliente
Tema: Dor do cliente
Tonalidade: Direto e provocativo

Gancho:
Seu cliente não ignora sua oferta por falta de interesse. Ele ignora quando não entende o valor rápido o suficiente.

Desenvolvimento:
Mostre o problema, a consequência e a solução em frases simples. Depois prove com um exemplo real.

CTA:
Se quer transformar essa ideia em conteúdo, chama a DBE.

Observações:
Gravar com ritmo rápido e cortes secos.`,
  },
  {
    label: 'Texto corrido (múltiplos)',
    text: `Roteiro 1
Título: Autoridade

Quem decide rápido precisa entender rápido.

Conteúdos de autoridade não são sobre falar difícil. São sobre tornar uma decisão mais clara.

Salve esse roteiro para revisar antes da gravação.

---

Roteiro 2
Título: Oferta direta

Se o seu conteúdo explica muito e vende pouco, talvez o problema esteja no CTA.

O público precisa saber qual é o próximo passo, por que ele importa e o que acontece depois do clique.

Clique no link da bio e fale com a DBE.`,
  },
];

const PRIMARY_HEADER_REGEX = /^(?:#{1,4}\s*)?(?:\*{1,2})?(?:Roteiro|Epis[oó]dio|Ep\.?)\s+(\d+)(?:\s*[:\-–—]\s*(.+?))?(?:\*{1,2})?\s*$/i;
const SECONDARY_HEADER_REGEX = /^(?:#{1,4}\s*)?(?:\*{1,2})?(?:Cena|V[ií]deo|Post|Conte[uú]do)\s+(\d+)(?:\s*[:\-–—]\s*(.+?))?(?:\*{1,2})?\s*$/i;
const MARKDOWN_HEADING_REGEX = /^#{1,4}\s+(.+)$/;
const DIVIDER_REGEX = /^(?:---+|===+)\s*$/;

const SINGLE_LINE_KEYS = new Set<ScriptFieldKey>(['title', 'theme', 'audience', 'tone', 'referenceLink']);
const PRESERVE_LABEL_FOR_NOTES = /^(?:elenco|dura[cç][aã]o|dire[cç][aã]o(?:\s+e\s+edi[cç][aã]o)?|edi[cç][aã]o|material\s+necess[aá]rio)/i;

const LABEL_PATTERNS: Array<{ key: ScriptFieldKey; regex: RegExp; keepPrefixInNotes?: boolean }> = [
  { key: 'title', regex: /^(?:[-•]\s*)?(?:#{1,4}\s*)?(?:\*{1,2})?(?:t[ií]tulo|assunto|nome)(?:\s*\([^)]*\)|\s*\[[^\]]*\])?(?:\*{1,2})?\s*:\s*(.*)$/i },
  { key: 'theme', regex: /^(?:[-•]\s*)?(?:\*{1,2})?(?:tema|pilar|objetivo)(?:\s*\([^)]*\)|\s*\[[^\]]*\])?(?:\*{1,2})?\s*:\s*(.*)$/i },
  { key: 'audience', regex: /^(?:[-•]\s*)?(?:\*{1,2})?(?:p[uú]blico(?:-alvo)?|audi[eê]ncia)(?:\s*\([^)]*\)|\s*\[[^\]]*\])?(?:\*{1,2})?\s*:\s*(.*)$/i },
  { key: 'tone', regex: /^(?:[-•]\s*)?(?:\*{1,2})?(?:tom|tonalidade|tom de voz)(?:\s*\([^)]*\)|\s*\[[^\]]*\])?(?:\*{1,2})?\s*:\s*(.*)$/i },
  { key: 'hook', regex: /^(?:[-•]\s*)?(?:#{1,4}\s*)?(?:\*{1,2})?(?:gancho|hook|abertura|chamada inicial|texto na tela)(?:\s*\([^)]*\)|\s*\[[^\]]*\])?(?:\*{1,2})?\s*(?::\s*(.*)|$)/i },
  { key: 'development', regex: /^(?:[-•]\s*)?(?:#{1,4}\s*)?(?:\*{1,2})?(?:desenvolvimento|corpo|roteiro|conte[uú]do|meio)(?:\s*\([^)]*\)|\s*\[[^\]]*\])?(?:\*{1,2})?\s*(?::\s*(.*)|$)/i },
  { key: 'cta', regex: /^(?:[-•]\s*)?(?:#{1,4}\s*)?(?:\*{1,2})?(?:cta|chamada para a[cç][aã]o|fechamento|conclus[aã]o)(?:\s*\([^)]*\)|\s*\[[^\]]*\])?(?:\*{1,2})?\s*(?::\s*(.*)|$)/i },
  { key: 'notes', regex: /^(?:[-•]\s*)?(?:#{1,4}\s*)?(?:\*{1,2})?(?:observa[cç][oõ]es|obs|notas|visual|dire[cç][aã]o(?:\s+e\s+edi[cç][aã]o)?|edi[cç][aã]o|elenco|dura[cç][aã]o|material\s+necess[aá]rio)(?:\s*\([^)]*\)|\s*\[[^\]]*\])?(?:\*{1,2})?\s*(?::\s*(.*)|$)/i, keepPrefixInNotes: true },
  { key: 'referenceLink', regex: /^(?:[-•]\s*)?(?:\*{1,2})?(?:refer[eê]ncia|link(?: de refer[eê]ncia)?)(?:\s*\([^)]*\)|\s*\[[^\]]*\])?(?:\*{1,2})?\s*:\s*(.*)$/i },
];

function cleanMarkdown(text: string): string {
  return text
    .replace(/&#x20;|&nbsp;/gi, ' ')
    .replace(/\*{1,2}([^*]+?)\*{1,2}/g, '$1')
    .replace(/^#{1,4}\s+/gm, '')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function splitScriptBlocks(rawText: string): Array<{ number: number; headerTitle: string; lines: string[] }> {
  const allLines = rawText.replace(/\r\n/g, '\n').replace(/&#x20;|&nbsp;/gi, ' ').split('\n');
  const startIndices: Array<{ lineIndex: number; number: number; headerTitle: string }> = [];

  // 1. Prioriza Roteiro X / Episódio X (não quebra por "CENA 1" dentro de um episódio)
  allLines.forEach((line, index) => {
    const match = line.trim().match(PRIMARY_HEADER_REGEX);
    if (match) {
      const num = parseInt(match[1], 10);
      let headerTitle = cleanMarkdown(match[2] || '');

      // Se for "Episódio X" e houver um heading "## Série" logo acima, combina no título
      if (/epis[oó]dio|ep\.?/i.test(line)) {
        for (let back = index - 1; back >= Math.max(0, index - 3); back -= 1) {
          const prev = allLines[back].trim();
          if (!prev) continue;
          const headingMatch = prev.match(MARKDOWN_HEADING_REGEX);
          if (headingMatch) {
            const seriesTitle = cleanMarkdown(headingMatch[1]);
            headerTitle = headerTitle
              ? `${seriesTitle} — Ep. ${match[1].padStart(2, '0')}: ${headerTitle}`
              : `${seriesTitle} — Ep. ${match[1].padStart(2, '0')}`;
          }
          break;
        }
      }

      startIndices.push({
        lineIndex: index,
        number: num,
        headerTitle,
      });
    }
  });

  // 2. Se não encontrou Roteiro/Episódio, tenta Cena/Vídeo/Post/Conteúdo
  if (startIndices.length === 0) {
    allLines.forEach((line, index) => {
      const match = line.trim().match(SECONDARY_HEADER_REGEX);
      if (match) {
        startIndices.push({
          lineIndex: index,
          number: parseInt(match[1], 10),
          headerTitle: cleanMarkdown(match[2] || ''),
        });
      }
    });
  }

  if (startIndices.length > 0) {
    return startIndices.map(({ lineIndex, number, headerTitle }, index) => {
      const endIndex = index + 1 < startIndices.length ? startIndices[index + 1].lineIndex : allLines.length;
      const lines = allLines
        .slice(lineIndex + 1, endIndex)
        .filter(line => !DIVIDER_REGEX.test(line.trim()))
        // Remove heading "## Série" pertencente ao próximo episódio no final do bloco atual
        .filter((line, offset, arr) => {
          if (index + 1 >= startIndices.length) return true;
          const isNearEnd = offset >= arr.length - 3;
          return !(isNearEnd && MARKDOWN_HEADING_REGEX.test(line.trim()));
        });
      return { number, headerTitle, lines };
    });
  }

  // 3. Sem cabeçalho explícito: separa por divisores "---" ou "==="
  const blocks: string[][] = [[]];
  allLines.forEach(line => {
    if (DIVIDER_REGEX.test(line.trim())) {
      if (blocks[blocks.length - 1].some(l => l.trim() !== '')) {
        blocks.push([]);
      }
    } else {
      blocks[blocks.length - 1].push(line);
    }
  });

  return blocks
    .filter(lines => lines.some(l => l.trim() !== ''))
    .map((lines, idx) => ({ number: idx + 1, headerTitle: '', lines }));
}

function parseRawText(rawText: string): ParsedScriptPreview[] {
  const blocks = splitScriptBlocks(rawText);

  return blocks.map(({ number, headerTitle, lines }) => {
    const extracted: Partial<Record<ScriptFieldKey, string[]>> = {};
    const unlabeledLines: string[] = [];
    let currentKey: ScriptFieldKey | null = null;
    let hasExplicitStructureLabels = false;
    let enteredTrailingNotes = false;

    for (let i = 0; i < lines.length; i += 1) {
      const rawLine = lines[i];
      const trimmed = rawLine.trim();

      // Linha estilo "Campanha de Natal | 30 a 40 segundos" logo no início do roteiro
      if (i <= 2 && !currentKey && trimmed.includes('|') && !trimmed.includes(':') && trimmed.length <= 80) {
        const [left, right] = trimmed.split('|').map(part => cleanMarkdown(part));
        if (left) {
          if (!extracted.theme) extracted.theme = [];
          extracted.theme.push(left);
        }
        if (right) {
          if (!extracted.notes) extracted.notes = [];
          extracted.notes.push(`Duração: ${right}`);
        }
        continue;
      }

      let matchedLabel = false;
      for (const { key, regex, keepPrefixInNotes } of LABEL_PATTERNS) {
        const match = trimmed.match(regex);
        if (match) {
          if (key === 'hook' || key === 'development' || key === 'cta') {
            hasExplicitStructureLabels = true;
          }
          if (!extracted[key]) extracted[key] = [];
          const inlineValue = cleanMarkdown(match[1] || '');

          if (key === 'notes' && keepPrefixInNotes && PRESERVE_LABEL_FOR_NOTES.test(cleanMarkdown(trimmed))) {
            extracted.notes = extracted.notes || [];
            extracted.notes.push(cleanMarkdown(trimmed));
            // Direção/Edição/Material geralmente ficam no fim do roteiro; parágrafos extras seguintes ficam em notas
            if (/dire[cç][aã]o|edi[cç][aã]o|material/i.test(trimmed)) {
              enteredTrailingNotes = true;
            }
            // Elenco e Duração são metadados de 1 linha no topo: não engolem o roteiro
            currentKey = /^(?:elenco|dura[cç][aã]o)/i.test(cleanMarkdown(trimmed)) ? null : 'notes';
          } else {
            if (inlineValue) extracted[key]!.push(inlineValue);
            currentKey = SINGLE_LINE_KEYS.has(key) && inlineValue ? null : key;
          }

          matchedLabel = true;
          break;
        }
      }

      if (matchedLabel) continue;

      if (trimmed === '' && currentKey && (SINGLE_LINE_KEYS.has(currentKey) || currentKey === 'hook')) {
        currentKey = null;
        continue;
      }

      if (enteredTrailingNotes && trimmed !== '') {
        if (!extracted.notes) extracted.notes = [];
        extracted.notes.push(cleanMarkdown(trimmed));
        continue;
      }

      if (currentKey) {
        extracted[currentKey]!.push(cleanMarkdown(trimmed));
        if (SINGLE_LINE_KEYS.has(currentKey) && trimmed !== '') {
          currentKey = null;
        }
      } else {
        unlabeledLines.push(rawLine);
      }
    }

    const joinField = (key: ScriptFieldKey) =>
      (extracted[key] || [])
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

    let title = joinField('title') || headerTitle;
    let hook = joinField('hook');
    let development = joinField('development');
    let cta = joinField('cta');
    const theme = joinField('theme');
    const audience = joinField('audience');
    const tone = joinField('tone');
    const notes = joinField('notes');
    const referenceLink = joinField('referenceLink');

    // Quando o texto veio só com o rótulo "Desenvolvimento" (sem "Gancho:" e sem "CTA:"),
    // promove o 1º parágrafo para Gancho e o último para CTA.
    if (!hook && !cta && development) {
      const devParagraphs = development
        .split(/\n\s*\n/)
        .map(p => p.trim())
        .filter(Boolean);

      if (devParagraphs.length >= 3) {
        hook = devParagraphs[0];
        cta = devParagraphs[devParagraphs.length - 1];
        development = devParagraphs.slice(1, -1).join('\n\n');
      } else if (devParagraphs.length === 2) {
        hook = devParagraphs[0];
        cta = devParagraphs[1];
        development = '';
      }
    }

    // Fallback posicional para o conteúdo que não veio com rótulos explícitos (ex: esquetes e séries)
    if (unlabeledLines.some(l => l.trim() !== '')) {
      const paragraphs: string[] = [];
      let currentParagraph: string[] = [];

      unlabeledLines.forEach(line => {
        const t = cleanMarkdown(line);
        if (t === '') {
          if (currentParagraph.length > 0) {
            paragraphs.push(currentParagraph.join('\n'));
            currentParagraph = [];
          }
        } else {
          currentParagraph.push(t);
        }
      });
      if (currentParagraph.length > 0) paragraphs.push(currentParagraph.join('\n'));

      if (paragraphs.length === 1 && paragraphs[0].includes('\n')) {
        const splitLines = paragraphs[0].split('\n').map(l => l.trim()).filter(Boolean);
        if (splitLines.length >= 3) {
          paragraphs.splice(0, 1, ...splitLines);
        }
      }

      if (paragraphs.length > 0) {
        if (!title && paragraphs.length >= 3 && !paragraphs[0].includes('\n') && paragraphs[0].length <= 80) {
          title = paragraphs.shift()!;
        }

        if (hasExplicitStructureLabels && !development && paragraphs.length > 0) {
          // Ex: já pegou "Texto na tela:" como Gancho, e o resto são falas/cenas do roteiro
          development = paragraphs.join('\n\n');
        } else if (!hasExplicitStructureLabels) {
          if (!hook) hook = paragraphs[0] || '';
          if (paragraphs.length === 2) {
            if (paragraphs[1].length > 140 && !development) {
              development = paragraphs[1];
            } else if (!cta) {
              cta = paragraphs[1];
            }
          } else if (paragraphs.length > 2) {
            if (!development) development = paragraphs.slice(1, -1).join('\n\n');
            if (!cta) cta = paragraphs[paragraphs.length - 1];
          }
        }
      }
    }

    const finalTitle = title || `Roteiro ${number}`;
    const warnings: string[] = [];
    if (!title) warnings.push('Título não encontrado');
    if (!hook) warnings.push('Gancho não identificado');
    if (!development) warnings.push('Desenvolvimento vazio');
    if (!cta) warnings.push('CTA não identificado');

    return {
      script: {
        id: uuidv4(),
        title: finalTitle,
        theme,
        audience,
        tone,
        hook,
        development,
        cta,
        notes,
        referenceLink,
      },
      warnings,
    };
  });
}

const BulkImportModal: React.FC<BulkImportModalProps> = ({ isOpen, onClose, onImport, templates = [] }) => {
  const defaultTemplateId = useMemo(() => (
    templates.some(template => template.id === 'template-reels') ? 'template-reels' : ''
  ), [templates]);
  const [rawText, setRawText] = useState('');
  const [previews, setPreviews] = useState<ParsedScriptPreview[]>([]);
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedTemplateId, setSelectedTemplateId] = useState(defaultTemplateId);
  const [expandedDetails, setExpandedDetails] = useState<Set<string>>(new Set());

  if (!isOpen) return null;

  const totalWarnings = previews.reduce((acc, preview) => acc + preview.warnings.length, 0);

  const handleParse = () => {
    if (!rawText.trim()) return;
    setPreviews(parseRawText(rawText));
    setStep(2);
  };

  const updatePreviewScript = (index: number, updates: Partial<Script>) => {
    setPreviews(prev => prev.map((item, itemIndex) => (
      itemIndex === index ? { ...item, script: { ...item.script, ...updates } } : item
    )));
  };

  const toggleDetails = (scriptId: string) => {
    setExpandedDetails(prev => {
      const next = new Set(prev);
      if (next.has(scriptId)) next.delete(scriptId);
      else next.add(scriptId);
      return next;
    });
  };

  const handleImport = () => {
    const template = templates.find(item => item.id === selectedTemplateId);
    const scripts = previews.map(preview => ({
      ...(template?.script || {}),
      ...preview.script,
      theme: preview.script.theme || template?.script.theme || '',
      audience: preview.script.audience || template?.script.audience || '',
      tone: preview.script.tone || template?.script.tone || '',
    }));
    onImport(scripts);
    setRawText('');
    setPreviews([]);
    setExpandedDetails(new Set());
    setStep(1);
    setSelectedTemplateId(defaultTemplateId);
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
        >
          <div className="flex items-center justify-between p-6 border-b border-zinc-800">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <FileText className="text-dbe-blue" />
              Importação em massa
            </h2>
            <button onClick={onClose} className="btn-ghost p-2 rounded-full">
              <X size={20} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {step === 1 ? (
              <div className="space-y-4">
                <p className="text-zinc-400 text-sm">
                  Cole um ou vários roteiros (inclusive séries com <code className="bg-zinc-800 px-1 rounded text-zinc-200">Episódio X</code>, esquetes com elenco/falas ou roteiros com <code className="bg-zinc-800 px-1 rounded text-zinc-200">Gancho:</code>, <code className="bg-zinc-800 px-1 rounded text-zinc-200">Desenvolvimento</code> e <code className="bg-zinc-800 px-1 rounded text-zinc-200">CTA:</code>).
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Exemplos</label>
                    <div className="flex flex-wrap gap-2">
                      {EXAMPLES.map(example => (
                        <button key={example.label} onClick={() => setRawText(example.text)} className="btn-secondary text-xs">
                          {example.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="label">Template base (preenche campos vazios)</label>
                    <select value={selectedTemplateId} onChange={event => setSelectedTemplateId(event.target.value)} className="input-field">
                      <option value="">Sem template</option>
                      {templates.map(template => (
                        <option key={template.id} value={template.id}>{template.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <textarea
                  className="input-field min-h-[380px] font-mono text-sm leading-relaxed"
                  placeholder={EXAMPLES[0].text}
                  value={rawText}
                  onChange={event => setRawText(event.target.value)}
                />
              </div>
            ) : (
              <div className="space-y-6">
                <div className="bg-dbe-blue/10 border border-dbe-blue/30 text-dbe-blue p-4 rounded-lg flex items-center gap-3">
                  <Check size={20} />
                  <strong>{previews.length} roteiro(s) identificado(s).</strong>
                  Revise e edite antes de importar.
                </div>

                {totalWarnings > 0 && (
                  <div className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 p-4 rounded-lg flex items-start gap-3">
                    <AlertTriangle size={20} className="mt-0.5 shrink-0" />
                    <span className="text-sm">Alguns campos não foram identificados automaticamente e podem ser ajustados abaixo.</span>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {previews.map(({ script, warnings }, index) => {
                    const isDetailsOpen = expandedDetails.has(script.id);
                    return (
                      <div key={script.id} className={`bg-zinc-950 border rounded-xl p-4 space-y-3 ${warnings.length > 0 ? 'border-yellow-700/50' : 'border-zinc-800'}`}>
                        <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
                          <span className="font-bold text-sm">#{index + 1}</span>
                          {warnings.length > 0 && (
                            <span className="text-xs text-yellow-400" title={warnings.join(' • ')}>
                              {warnings.length} aviso(s)
                            </span>
                          )}
                        </div>

                        <Field label="Título" value={script.title} onChange={value => updatePreviewScript(index, { title: value })} />
                        <Area label="Gancho" value={script.hook} onChange={value => updatePreviewScript(index, { hook: value })} />
                        <Area label="Desenvolvimento" value={script.development} onChange={value => updatePreviewScript(index, { development: value })} minHeight="min-h-24" />
                        <Area label="CTA" value={script.cta} onChange={value => updatePreviewScript(index, { cta: value })} />

                        <button
                          type="button"
                          onClick={() => toggleDetails(script.id)}
                          className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white pt-1"
                        >
                          {isDetailsOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          Metadados e observações (Tema, Tom, Público, Obs)
                        </button>

                        {isDetailsOpen && (
                          <div className="space-y-2 pt-2 border-t border-zinc-800/80">
                            <div className="grid grid-cols-2 gap-2">
                              <Field label="Tema" value={script.theme} onChange={value => updatePreviewScript(index, { theme: value })} />
                              <Field label="Tonalidade" value={script.tone} onChange={value => updatePreviewScript(index, { tone: value })} />
                            </div>
                            <Field label="Público" value={script.audience} onChange={value => updatePreviewScript(index, { audience: value })} />
                            <Area label="Observações" value={script.notes} onChange={value => updatePreviewScript(index, { notes: value })} minHeight="min-h-14" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="p-6 border-t border-zinc-800 flex justify-between bg-zinc-950/50">
            {step === 1 ? (
              <>
                <button onClick={onClose} className="btn-ghost">Cancelar</button>
                <button onClick={handleParse} disabled={!rawText.trim()} className="btn-primary">Identificar roteiros</button>
              </>
            ) : (
              <>
                <button onClick={() => setStep(1)} className="btn-ghost">Voltar e editar</button>
                <button onClick={handleImport} className="btn-primary">Importar {previews.length} roteiro(s)</button>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase font-bold text-zinc-500">{label}</span>
      <input value={value} onChange={event => onChange(event.target.value)} className="input-field py-1 px-2 text-xs mt-1" />
    </label>
  );
}

function Area({ label, value, onChange, minHeight = 'min-h-16' }: { label: string; value: string; onChange: (value: string) => void; minHeight?: string }) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase font-bold text-zinc-500">{label}</span>
      <textarea value={value} onChange={event => onChange(event.target.value)} className={`input-field text-xs mt-1 ${minHeight}`} />
    </label>
  );
}

export default BulkImportModal;
