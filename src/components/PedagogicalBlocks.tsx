import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Eye,
  GraduationCap,
  Table2,
  XCircle,
} from 'lucide-react';
import type {
  AnnotationColor,
  CebraspeAnswer,
  ComparativeTable,
  ExpandableExample,
  GlossaryTerm,
  MindMapBranch,
  PdfAnnotation,
  PedagogicalBlock,
  PedagogicalBlockType,
  SourceReference,
} from '../types/study';
import type { WorkedCebraspeExample } from '../data/lessonPedagogyEnrichment';
import { applySmartDidacticBolding } from '../utils/lessonTextFormatter';
import { SourceReferenceBar } from './SourceReferenceBar';

export interface BlockSourceContext {
  subjectId?: string;
  lessonId?: string;
  chapterId?: string;
  chapterLabel?: string;
  returnAnchorId?: string;
}

const BLOCK_CONFIG: Record<
  PedagogicalBlockType,
  { emoji: string; label: string; surfaceClass: string }
> = {
  memorize: {
    emoji: '🧠',
    label: 'Memorize',
    surfaceClass:
      'bg-[#E9DFF8]/55 dark:bg-[#2D2340]/70 border-[#D5C3F0] dark:border-[#49376B]',
  },
  nao_confunda: {
    emoji: '⚠️',
    label: 'Não confunda',
    surfaceClass:
      'bg-[#F5E8BB]/60 dark:bg-[#332B19]/75 border-[#E4D191] dark:border-[#574828]',
  },
  como_cai: {
    emoji: '🎯',
    label: 'Como pode cair',
    surfaceClass:
      'bg-[#DCEBFA]/60 dark:bg-[#1D2B3D]/75 border-[#BDD9F4] dark:border-[#2B405A]',
  },
  na_pratica: {
    emoji: '💡',
    label: 'Na prática',
    surfaceClass:
      'bg-[#D9F2E5]/60 dark:bg-[#183029]/75 border-[#B5E2CC] dark:border-[#2A5344]',
  },
  macete: {
    emoji: '✍️',
    label: 'Macete para memorizar',
    surfaceClass:
      'bg-[#E9DFF8]/45 dark:bg-[#292138]/70 border-[#D9CBF0] dark:border-[#443662]',
  },
  excecao: {
    emoji: '🔎',
    label: 'Atenção à exceção',
    surfaceClass:
      'bg-[#F8DFE7]/55 dark:bg-[#36202A]/75 border-[#EABCCB] dark:border-[#5D3345]',
  },
  o_que_focar: {
    emoji: '📌',
    label: 'O que focar',
    surfaceClass:
      'bg-[#DCEBFA]/50 dark:bg-[#1A2636]/75 border-[#C4DCF4] dark:border-[#2C415C]',
  },
  quem_faz: {
    emoji: '🏛️',
    label: 'Quem faz o quê?',
    surfaceClass:
      'bg-[#F3F4F9] dark:bg-[#222536] border-[#DDE0EC] dark:border-[#343952]',
  },
  o_que_troca: {
    emoji: '🔄',
    label: 'O que a banca pode trocar?',
    surfaceClass:
      'bg-[#F5E8BB]/50 dark:bg-[#302817]/75 border-[#E2CF95] dark:border-[#534424]',
  },
  erro_fatal: {
    emoji: '🚨',
    label: 'Erro que não posso cometer',
    surfaceClass:
      'bg-[#F8DFE7]/65 dark:bg-[#3A202B]/80 border-[#E5B0C2] dark:border-[#633347]',
  },
  fundamento_legal: {
    emoji: '📖',
    label: 'Fundamento legal',
    surfaceClass:
      'bg-[#FFFFFF] dark:bg-[#1A1C28] border-[#D8DBE8] dark:border-[#353A52]',
  },
  conexao: {
    emoji: '🧩',
    label: 'Conexão com outras disciplinas',
    surfaceClass:
      'bg-[#D9F2E5]/45 dark:bg-[#162B24]/75 border-[#BDE3D1] dark:border-[#294D3F]',
  },
};

export const PedagogicalCalloutCard: React.FC<{
  block: PedagogicalBlock;
  sourceContext?: BlockSourceContext;
  highlighted?: boolean;
}> = ({ block, sourceContext, highlighted = false }) => {
  const cfg = BLOCK_CONFIG[block.type];
  return (
    <div
      id={sourceContext?.returnAnchorId}
      className={`rounded-2xl border p-4 sm:p-5 transition-all ${cfg.surfaceClass} ${
        highlighted ? 'ring-2 ring-[#9674C4]' : ''
      }`}
    >
      <div className="flex items-center gap-2 text-xs font-semibold text-[#252638] dark:text-[#F1F2F8] mb-1.5">
        <span aria-hidden="true">{cfg.emoji}</span>
        <span>{cfg.label}</span>
        <span className="text-[#697386] dark:text-[#A1A8BD]" aria-hidden="true">
          ·
        </span>
        <span className="font-medium text-[#4A5268] dark:text-[#C8CEE0]">{block.title}</span>
      </div>
      <p className="text-sm leading-relaxed text-[#252638] dark:text-[#E8EAF2]">
        {block.content}
      </p>
      {block.reference && (
        <p className="mt-2 text-xs text-[#697386] dark:text-[#A1A8BD]">
          {block.reference}
        </p>
      )}
      <SourceReferenceBar
        references={block.sourceReferences}
        context={sourceContext}
        compact
      />
    </div>
  );
};

const HIGHLIGHT_MARK_CLASSES: Record<AnnotationColor, { bg: string; underline: string }> = {
  amarelo: {
    bg: 'bg-[#FBE78B]/85 dark:bg-[#6E5A14]/80 text-[#252638] dark:text-[#FFF8DC]',
    underline: 'decoration-[#D9A700] dark:decoration-[#F5D359]',
  },
  lavanda: {
    bg: 'bg-[#DFC9FA]/85 dark:bg-[#493275]/80 text-[#252638] dark:text-[#F4ECFF]',
    underline: 'decoration-[#9674C4] dark:decoration-[#C5AEED]',
  },
  azul: {
    bg: 'bg-[#C3E1FA]/85 dark:bg-[#1E456B]/80 text-[#252638] dark:text-[#E8F4FF]',
    underline: 'decoration-[#4C8EDB] dark:decoration-[#8CC4FA]',
  },
  verde: {
    bg: 'bg-[#BBEAD2]/85 dark:bg-[#1B523B]/80 text-[#252638] dark:text-[#E4FFF1]',
    underline: 'decoration-[#2E855E] dark:decoration-[#7AD3A8]',
  },
  rosa: {
    bg: 'bg-[#F8C9D8]/85 dark:bg-[#6B273F]/80 text-[#252638] dark:text-[#FFEAF1]',
    underline: 'decoration-[#D65C82] dark:decoration-[#F49CB8]',
  },
};

function findQuoteRange(plain: string, quote: string): { start: number; end: number } | null {
  const cleanQuote = quote.replace(/\s+/g, ' ').trim();
  if (cleanQuote.length < 2) return null;

  const exactIdx = plain.indexOf(cleanQuote);
  if (exactIdx !== -1) {
    return { start: exactIdx, end: exactIdx + cleanQuote.length };
  }

  const lowerIdx = plain.toLowerCase().indexOf(cleanQuote.toLowerCase());
  if (lowerIdx !== -1) {
    return { start: lowerIdx, end: lowerIdx + cleanQuote.length };
  }

  return null;
}

export const RichParagraph: React.FC<{
  text: string;
  glossary: GlossaryTerm[];
  smartBolding?: boolean;
  annotations?: PdfAnnotation[];
  onClickAnnotation?: (annotation: PdfAnnotation, anchorRect: DOMRect) => void;
  as?: 'p' | 'span';
}> = ({
  text,
  glossary,
  smartBolding = true,
  annotations = [],
  onClickAnnotation,
  as = 'p',
}) => {
  const [openTerm, setOpenTerm] = useState<string | null>(null);

  const enrichedText = applySmartDidacticBolding(text, smartBolding);
  const rawParts = enrichedText.split(/(\*\*[^*]+\*\*)/g);

  // Build plain visible text + per-character metadata so highlights can safely span across bold words!
  let plainText = '';
  const charBold: boolean[] = [];
  const charGlossary: Array<GlossaryTerm | null> = [];

  for (const part of rawParts) {
    if (!part) continue;
    const isBold = part.startsWith('**') && part.endsWith('**');
    const clean = isBold ? part.slice(2, -2) : part;
    const matchedTerm =
      glossary.find((g) => g.term.toLowerCase() === clean.toLowerCase()) ?? null;

    for (let i = 0; i < clean.length; i++) {
      plainText += clean[i];
      charBold.push(isBold);
      charGlossary.push(matchedTerm);
    }
  }

  const charAnnotation: Array<PdfAnnotation | null> = new Array(plainText.length).fill(null);
  for (const ann of annotations) {
    if (!ann?.quoteText) continue;
    const range = findQuoteRange(plainText, ann.quoteText);
    if (range) {
      for (let i = range.start; i < range.end && i < plainText.length; i++) {
        charAnnotation[i] = ann;
      }
    }
  }

  // Coalesce contiguous runs with identical styling/metadata
  interface Run {
    text: string;
    isBold: boolean;
    glossary: GlossaryTerm | null;
    annotation: PdfAnnotation | null;
  }
  const runs: Run[] = [];
  for (let i = 0; i < plainText.length; i++) {
    const prev = runs[runs.length - 1];
    if (
      prev &&
      prev.isBold === charBold[i] &&
      prev.glossary === charGlossary[i] &&
      prev.annotation?.id === charAnnotation[i]?.id
    ) {
      prev.text += plainText[i];
    } else {
      runs.push({
        text: plainText[i],
        isBold: charBold[i],
        glossary: charGlossary[i],
        annotation: charAnnotation[i],
      });
    }
  }

  const content = runs.map((run, idx) => {
    let inner: React.ReactNode = run.text;

    if (run.glossary) {
      const termObj = run.glossary;
      const isOpen = openTerm === termObj.term;
      inner = (
        <span className="relative inline-block">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpenTerm(isOpen ? null : termObj.term);
            }}
            className="font-semibold underline decoration-dotted decoration-[#9674C4] underline-offset-4 hover:bg-[#E9DFF8]/60 dark:hover:bg-[#2D2340] rounded px-0.5 transition-colors"
          >
            {run.text}
          </button>
          {isOpen && (
            <span
              role="tooltip"
              className="block sm:inline-block sm:absolute sm:left-0 sm:top-full sm:mt-1.5 z-20 w-full sm:w-72 rounded-xl bg-white dark:bg-[#1A1C28] border border-[#9674C4]/50 shadow-lg p-3 text-left font-sans text-xs leading-relaxed text-[#252638] dark:text-[#F1F2F8] my-1.5 sm:my-0"
            >
              <strong className="block text-[#7B58AD] dark:text-[#C5AEED] mb-1">
                Glossário · {termObj.term}
              </strong>
              {termObj.definition}
            </span>
          )}
        </span>
      );
    } else if (run.isBold) {
      inner = (
        <strong
          className={
            run.annotation
              ? 'font-semibold'
              : 'font-semibold text-[#1E1F30] dark:text-white bg-[#E9DFF8]/45 dark:bg-[#2D2340]/80 px-1 rounded'
          }
        >
          {run.text}
        </strong>
      );
    }

    if (run.annotation) {
      const ann = run.annotation;
      const palette = HIGHLIGHT_MARK_CLASSES[ann.color] ?? HIGHLIGHT_MARK_CLASSES.amarelo;
      const styleClass =
        ann.style === 'underline'
          ? `bg-transparent underline decoration-2 underline-offset-4 ${palette.underline}`
          : `${palette.bg} px-0.5 rounded-[4px]`;

      return (
        <mark
          key={idx}
          title={
            ann.noteText
              ? `Nota: ${ann.noteText} (clique para editar ou remover)`
              : 'Trecho marcado (clique para mudar cor, anotar ou remover)'
          }
          onClick={(e) => {
            if (window.getSelection()?.toString().trim()) return;
            e.stopPropagation();
            onClickAnnotation?.(ann, e.currentTarget.getBoundingClientRect());
          }}
          className={`cursor-pointer transition-opacity hover:opacity-90 ${styleClass}`}
        >
          {inner}
        </mark>
      );
    }

    return <React.Fragment key={idx}>{inner}</React.Fragment>;
  });

  if (as === 'span') {
    return (
      <span className="font-reading text-[16.5px] leading-[1.78] text-[#252638] dark:text-[#ECEEF6]">
        {content}
      </span>
    );
  }

  return (
    <p className="font-reading text-[16.5px] leading-[1.82] text-[#252638] dark:text-[#ECEEF6]">
      {content}
    </p>
  );
};

export const InteractiveLegislativeDiagram: React.FC<{
  references?: SourceReference[];
  sourceContext?: BlockSourceContext;
  highlighted?: boolean;
}> = ({ references, sourceContext, highlighted = false }) => {
  const steps = [
    {
      id: 'apresentacao',
      short: '1. Proposição',
      title: 'Apresentação e Protocolo',
      detail:
        'A proposição ingressa na Câmara (iniciativa parlamentar, presidencial, popular ou de outros legitimados) e é numerada para distribuição.',
    },
    {
      id: 'mesa',
      short: '2. Despacho da Mesa',
      title: 'Distribuição às Comissões',
      detail:
        'A Presidência / Mesa Diretora define o regime de tramitação e distribui a matéria às comissões temáticas de mérito e admissibilidade.',
    },
    {
      id: 'comissoes',
      short: '3. Comissões',
      title: 'Análise Técnica e Parecer',
      detail:
        'Comissões permanentes ou temporárias debatem o projeto, recebem emendas, realizam audiências públicas e votam o parecer do relator.',
    },
    {
      id: 'conclusivo',
      short: '4. Conclusivo × Recurso',
      title: 'Bifurcação: Rito Conclusivo ou Plenário',
      detail:
        'Se tramitar sob poder conclusivo e não houver recurso regimental, dispensa-se o Plenário. Havendo recurso ou matéria reservada, sobe ao Plenário.',
    },
    {
      id: 'plenario',
      short: '5. Plenário / Revisão',
      title: 'Deliberação Final na Casa',
      detail:
        'O Plenário delibera soberanamente quando acionado. Aprovado na Câmara (Casa iniciadora), o projeto segue para a Casa revisora (Senado).',
    },
  ];

  const [selectedId, setSelectedId] = useState(steps[0].id);
  const current = steps.find((s) => s.id === selectedId) ?? steps[0];

  return (
    <div className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-5 space-y-4">
      <div>
        <h4 className="text-sm font-semibold">
          Diagrama Interativo · Fluxo Demonstrativo de Tramitação na Câmara
        </h4>
        <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-0.5">
          Clique em cada etapa do fluxo para inspecionar quem atua e o ponto de atenção para a prova.
        </p>
      </div>

      {/* Connected Interactive Nodes */}
      <div className="flex flex-wrap items-center gap-2">
        {steps.map((step, index) => {
          const active = step.id === selectedId;
          return (
            <React.Fragment key={step.id}>
              <button
                type="button"
                onClick={() => setSelectedId(step.id)}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-[#9674C4] text-white border-[#9674C4]'
                    : 'bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8] border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4]'
                }`}
              >
                {step.short}
              </button>
              {index < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="text-[#9674C4] font-mono text-xs select-none"
                >
                  →
                </span>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Active Node Detail */}
      <div
        id={sourceContext?.returnAnchorId}
        className={`rounded-xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-4 transition-all ${
          highlighted ? 'ring-2 ring-[#9674C4]' : ''
        }`}
      >
        <p className="text-sm font-semibold text-[#7B58AD] dark:text-[#C5AEED]">
          {current.title}
        </p>
        <p className="text-sm leading-relaxed mt-1 text-[#252638] dark:text-[#E5E7F0]">
          {current.detail}
        </p>
      </div>
      <SourceReferenceBar references={references} context={sourceContext} compact />
    </div>
  );
};

export const InteractiveMindMap: React.FC<{
  centralTopic: string;
  branches: MindMapBranch[];
}> = ({ centralTopic, branches }) => {
  const [expandedIds, setExpandedIds] = useState<string[]>([branches[0]?.id ?? '']);

  const toggle = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold">Mapa Mental Interativo</h4>
          <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
            Núcleo central: {centralTopic}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setExpandedIds(
              expandedIds.length === branches.length ? [] : branches.map((b) => b.id)
            )
          }
          className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
        >
          {expandedIds.length === branches.length ? 'Recolher ramos' : 'Expandir todos'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {branches.map((branch) => {
          const isOpen = expandedIds.includes(branch.id);
          return (
            <div
              key={branch.id}
              className="rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => toggle(branch.id)}
                className="w-full px-4 py-3 flex items-center justify-between text-left text-sm font-semibold hover:bg-[#E9DFF8]/40 dark:hover:bg-[#2D2340]/60 transition-colors"
              >
                <span>{branch.label}</span>
                {isOpen ? (
                  <ChevronDown className="w-4 h-4 text-[#7B58AD]" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-[#697386]" />
                )}
              </button>
              {isOpen && (
                <ul className="px-4 pb-3.5 pt-1 space-y-1.5 text-xs text-[#4A5268] dark:text-[#C8CEE0]">
                  {branch.children.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-[#9674C4] mt-0.5">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ComparativeTableView: React.FC<{
  table: ComparativeTable;
  cebraspeTrap?: string;
  sourceContext?: BlockSourceContext;
  highlighted?: boolean;
}> = ({ table, cebraspeTrap, sourceContext, highlighted = false }) => (
  <div
    id={sourceContext?.returnAnchorId}
    className={`rounded-2xl border border-[#D4C4EC] dark:border-[#3D3158] overflow-hidden bg-white dark:bg-[#1A1C28] transition-all ${
      highlighted ? 'ring-2 ring-[#9674C4]' : ''
    }`}
  >
    <div className="px-4 py-3 bg-[#E9DFF8]/65 dark:bg-[#2A223C] border-b border-[#D4C4EC] dark:border-[#3D3158] flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <Table2 className="w-4 h-4 text-[#7B58AD] dark:text-[#C5AEED] shrink-0" />
        <h4 className="text-xs sm:text-sm font-semibold text-[#252638] dark:text-[#F1F2F8]">
          {table.title}
        </h4>
      </div>
      <span className="text-[10px] font-semibold uppercase tracking-wide text-[#7B58AD] dark:text-[#C5AEED] shrink-0">
        Para não confundir
      </span>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs sm:text-sm">
        <thead>
          <tr className="border-b border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#151722] text-[#5B4584] dark:text-[#C5AEED]">
            {table.headers.map((h, i) => (
              <th key={i} className="px-4 py-2.5 font-semibold whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E5E7F0] dark:divide-[#2C3044]">
          {table.rows.map((row, rIdx) => (
            <tr
              key={rIdx}
              className="odd:bg-white even:bg-[#FAFBFD] dark:odd:bg-[#1A1C28] dark:even:bg-[#161824] hover:bg-[#F3EEFB]/40 dark:hover:bg-[#222536]/60"
            >
              {row.map((cell, cIdx) => (
                <td
                  key={cIdx}
                  className={`px-4 py-3 align-top leading-relaxed ${
                    cIdx === 0
                      ? 'font-semibold text-[#252638] dark:text-[#F1F2F8]'
                      : 'text-[#4A5268] dark:text-[#C8CEE0]'
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {cebraspeTrap && (
      <div className="px-4 py-3 bg-[#FEF9C3]/65 dark:bg-[#332B19] border-t border-[#FDE047]/70 dark:border-[#5D4D28] text-xs text-[#5B4716] dark:text-[#F5E09B] flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 text-[#B45309] dark:text-[#FACC15] shrink-0 mt-0.5" />
        <span>
          <strong>Pegadinha Cebraspe: </strong>
          {cebraspeTrap}
        </span>
      </div>
    )}
    {table.sourceReferences && table.sourceReferences.length > 0 && (
      <div className="px-4 pb-3 pt-1 border-t border-[#E5E7F0] dark:border-[#2C3044]">
        <SourceReferenceBar
          references={table.sourceReferences}
          context={sourceContext}
          compact
        />
      </div>
    )}
  </div>
);

export const WorkedCebraspeExampleCard: React.FC<{
  example: WorkedCebraspeExample;
}> = ({ example }) => {
  const [userChoice, setUserChoice] = useState<CebraspeAnswer | null>(null);
  const [revealed, setRevealed] = useState(false);

  const isCorrect = userChoice !== null && userChoice === example.answer;

  return (
    <div className="rounded-2xl border border-[#C5DCF6] dark:border-[#2B405A] bg-[#F4F9FF] dark:bg-[#152030] overflow-hidden">
      <div className="px-4 sm:px-5 py-3 bg-[#DCEBFA]/80 dark:bg-[#1D2D42] border-b border-[#C5DCF6] dark:border-[#2B405A] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <GraduationCap className="w-4 h-4 text-[#235487] dark:text-[#9AC7F5] shrink-0" />
          <span className="text-xs font-bold text-[#1E446B] dark:text-[#CBE3FA]">
            Exemplo Resolvido · Formato da Prova Cebraspe (Certo / Errado)
          </span>
        </div>
        <span className="text-[11px] font-medium text-[#3B5B80] dark:text-[#9AC7F5]">
          {example.topicLabel}
        </span>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        <p className="font-reading text-[15px] leading-relaxed text-[#1F2436] dark:text-[#EDF1F8] bg-white dark:bg-[#1A1C28] rounded-xl border border-[#DCE6F5] dark:border-[#2C3A50] p-4">
          “{example.statement}”
        </p>

        {/* Interactive Self-Test or Instant Reveal */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setUserChoice('CERTO');
              setRevealed(true);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
              userChoice === 'CERTO'
                ? example.answer === 'CERTO'
                  ? 'bg-[#2A7B55] text-white border-[#2A7B55]'
                  : 'bg-[#B54768] text-white border-[#B54768]'
                : 'bg-white dark:bg-[#1A1C28] border-[#C5DCF6] dark:border-[#2C3A50] hover:border-[#9674C4]'
            }`}
          >
            Testar: CERTO
          </button>

          <button
            type="button"
            onClick={() => {
              setUserChoice('ERRADO');
              setRevealed(true);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
              userChoice === 'ERRADO'
                ? example.answer === 'ERRADO'
                  ? 'bg-[#2A7B55] text-white border-[#2A7B55]'
                  : 'bg-[#B54768] text-white border-[#B54768]'
                : 'bg-white dark:bg-[#1A1C28] border-[#C5DCF6] dark:border-[#2C3A50] hover:border-[#9674C4]'
            }`}
          >
            Testar: ERRADO
          </button>

          <button
            type="button"
            onClick={() => setRevealed((r) => !r)}
            className="ml-auto px-3 py-2 rounded-xl text-xs font-semibold text-[#1E446B] dark:text-[#9AC7F5] hover:bg-[#DCEBFA]/70 dark:hover:bg-[#22364F] inline-flex items-center gap-1.5 transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{revealed ? 'Ocultar resolução' : 'Ver gabarito e resolução passo a passo'}</span>
          </button>
        </div>

        {/* Step-by-Step Worked Solution */}
        {revealed && (
          <div className="rounded-xl bg-white dark:bg-[#1A1C28] border border-[#DCE6F5] dark:border-[#2C3A50] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                    example.answer === 'CERTO'
                      ? 'bg-[#D9F2E5] dark:bg-[#183029] text-[#1D5C3E] dark:text-[#98E2BD]'
                      : 'bg-[#F8DFE7] dark:bg-[#36202A] text-[#8E2647] dark:text-[#F5B4C7]'
                  }`}
                >
                  Gabarito Oficial: {example.answer}
                </span>
                {userChoice && (
                  <span
                    className={`text-xs font-semibold inline-flex items-center gap-1 ${
                      isCorrect
                        ? 'text-[#2A7B55] dark:text-[#8BE0B5]'
                        : 'text-[#B54768] dark:text-[#F3B0C4]'
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Você acertou!</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Você marcou {userChoice} — veja o porquê abaixo:</span>
                      </>
                    )}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-1.5 text-xs leading-relaxed text-[#252638] dark:text-[#ECEEF6]">
              {example.stepByStep.map((step, i) => (
                <p key={i}>{step}</p>
              ))}
            </div>

            <div className="rounded-lg bg-[#FEF9C3]/65 dark:bg-[#332B19] border border-[#FDE047]/65 dark:border-[#5D4D28] px-3 py-2 text-xs text-[#5B4716] dark:text-[#F5E09B]">
              <strong>Ponto de atenção na prova: </strong>
              {example.trapAlert}
            </div>

            <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
              <strong>Fundamento: </strong>
              {example.legalBasis}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export const ExpandableExampleCard: React.FC<{
  example: ExpandableExample;
  sourceContext?: BlockSourceContext;
  highlighted?: boolean;
}> = ({ example, sourceContext, highlighted = false }) => {
  const [open, setOpen] = useState(false);
  return (
    <div
      id={sourceContext?.returnAnchorId}
      className={`rounded-2xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] overflow-hidden transition-all ${
        highlighted ? 'ring-2 ring-[#9674C4]' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F8F9FC] dark:hover:bg-[#222536]/60 transition-colors"
      >
        <div>
          <span className="text-xs text-[#697386] dark:text-[#A1A8BD] block">
            Exemplo expansível
          </span>
          <span className="text-sm font-semibold">{example.title}</span>
        </div>
        {open ? <ChevronDown className="w-4 h-4 shrink-0" /> : <ChevronRight className="w-4 h-4 shrink-0" />}
      </button>
      {open && (
        <div className="px-5 pb-4 pt-1 border-t border-[#E5E7F0] dark:border-[#2C3044] space-y-2.5 text-sm">
          <p className="text-[#4A5268] dark:text-[#C8CEE0]">
            <strong className="text-[#252638] dark:text-[#F1F2F8]">Cenário: </strong>
            {example.scenario}
          </p>
          <p className="text-[#252638] dark:text-[#E8EAF2]">
            <strong className="text-[#7B58AD] dark:text-[#C5AEED]">Análise: </strong>
            {example.analysis}
          </p>
          <SourceReferenceBar
            references={example.sourceReferences}
            context={sourceContext}
            compact
          />
        </div>
      )}
    </div>
  );
};
