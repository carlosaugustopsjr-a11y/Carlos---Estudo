import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type {
  ComparativeTable,
  ExpandableExample,
  GlossaryTerm,
  MindMapBranch,
  PedagogicalBlock,
  PedagogicalBlockType,
  SourceReference,
} from '../types/study';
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

export const RichParagraph: React.FC<{
  text: string;
  glossary: GlossaryTerm[];
}> = ({ text, glossary }) => {
  const [openTerm, setOpenTerm] = useState<string | null>(null);

  // Split by **bold** highlights first
  const parts = text.split(/(\*\*[^*]+\*\*)/g);

  return (
    <p className="font-reading text-[16.5px] leading-[1.78] text-[#252638] dark:text-[#ECEEF6]">
      {parts.map((part, idx) => {
        const isBold = part.startsWith('**') && part.endsWith('**');
        const clean = isBold ? part.slice(2, -2) : part;

        // Check if this segment matches a glossary term
        const match = glossary.find(
          (g) => g.term.toLowerCase() === clean.toLowerCase()
        );

        if (match) {
          const isOpen = openTerm === match.term;
          return (
            <span key={idx} className="relative inline-block">
              <button
                type="button"
                onClick={() => setOpenTerm(isOpen ? null : match.term)}
                className="font-semibold underline decoration-dotted decoration-[#9674C4] underline-offset-4 hover:bg-[#E9DFF8]/60 dark:hover:bg-[#2D2340] rounded px-0.5 transition-colors"
              >
                {clean}
              </button>
              {isOpen && (
                <span
                  role="tooltip"
                  className="block sm:inline-block sm:absolute sm:left-0 sm:top-full sm:mt-1.5 z-20 w-full sm:w-72 rounded-xl bg-white dark:bg-[#1A1C28] border border-[#9674C4]/50 shadow-lg p-3 text-left font-sans text-xs leading-relaxed text-[#252638] dark:text-[#F1F2F8] my-1.5 sm:my-0"
                >
                  <strong className="block text-[#7B58AD] dark:text-[#C5AEED] mb-1">
                    Glossário · {match.term}
                  </strong>
                  {match.definition}
                </span>
              )}
            </span>
          );
        }

        if (isBold) {
          return (
            <strong
              key={idx}
              className="font-semibold text-[#252638] dark:text-white bg-[#E9DFF8]/45 dark:bg-[#2D2340]/80 px-1 rounded"
            >
              {clean}
            </strong>
          );
        }

        return <React.Fragment key={idx}>{clean}</React.Fragment>;
      })}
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
  sourceContext?: BlockSourceContext;
  highlighted?: boolean;
}> = ({ table, sourceContext, highlighted = false }) => (
  <div
    id={sourceContext?.returnAnchorId}
    className={`rounded-2xl border border-[#E5E7F0] dark:border-[#2C3044] overflow-hidden bg-white dark:bg-[#1A1C28] transition-all ${
      highlighted ? 'ring-2 ring-[#9674C4]' : ''
    }`}
  >
    <div className="px-4 py-3 bg-[#F3F4F9] dark:bg-[#222536] border-b border-[#E5E7F0] dark:border-[#2C3044]">
      <h4 className="text-xs font-semibold">{table.title}</h4>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse text-xs sm:text-sm">
        <thead>
          <tr className="border-b border-[#E5E7F0] dark:border-[#2C3044] text-[#697386] dark:text-[#A1A8BD]">
            {table.headers.map((h, i) => (
              <th key={i} className="px-4 py-2.5 font-semibold whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E5E7F0] dark:divide-[#2C3044]">
          {table.rows.map((row, rIdx) => (
            <tr key={rIdx} className="hover:bg-[#F8F9FC] dark:hover:bg-[#222536]/50">
              {row.map((cell, cIdx) => (
                <td
                  key={cIdx}
                  className={`px-4 py-3 align-top ${
                    cIdx === 0 ? 'font-medium text-[#252638] dark:text-[#F1F2F8]' : 'text-[#4A5268] dark:text-[#C8CEE0]'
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
