import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  History,
  Plus,
  RotateCw,
  X,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import type { FlashcardRating, FlashcardType } from '../types/study';
import { formatDatePtBr } from '../utils/dateTime';
import { exportFlashcardsAnkiTsv } from '../utils/storage';

const TYPE_LABELS: Record<FlashcardType, string> = {
  certo_errado: 'Certo ou Errado',
  lacuna: 'Lacuna (Cloze)',
  aberta: 'Pergunta aberta',
};

function renderClozeFront(text: string): string {
  return text.replace(/\{\{([^}]+)\}\}/g, '[ _____ ]');
}

function renderClozeBack(text: string): React.ReactNode {
  const parts = text.split(/(\{\{[^}]+\}\})/g);
  return parts.map((p, idx) => {
    if (p.startsWith('{{') && p.endsWith('}}')) {
      return (
        <strong
          key={idx}
          className="px-1.5 py-0.5 rounded bg-[#D9F2E5] dark:bg-[#183029] text-[#225C41] dark:text-[#9FD8BD]"
        >
          {p.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{p}</React.Fragment>;
  });
}

export const FlashcardsView: React.FC = () => {
  const { state, dueFlashcards, reviewFlashcard, addFlashcard, pushToast } =
    useStudy();

  const [viewMode, setViewMode] = useState<'fila' | 'todos'>('fila');
  const [subjectFilter, setSubjectFilter] = useState<string>('todas');
  const [typeFilter, setTypeFilter] = useState<string>('todos');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  // Create form fields
  const [newSubject, setNewSubject] = useState(state.subjects[0]?.id ?? 'regimento-interno');
  const [newType, setNewType] = useState<FlashcardType>('aberta');
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newHint, setNewHint] = useState('');
  const [newTags, setNewTags] = useState('');

  const deck = useMemo(() => {
    const base = viewMode === 'fila' ? dueFlashcards : state.flashcards;
    return base.filter((c) => {
      if (subjectFilter !== 'todas' && c.subjectId !== subjectFilter) return false;
      if (typeFilter !== 'todos' && c.type !== typeFilter) return false;
      return true;
    });
  }, [viewMode, dueFlashcards, state.flashcards, subjectFilter, typeFilter]);

  const activeCard = deck[currentIndex] ?? deck[0];

  const handleRate = (rating: FlashcardRating) => {
    if (!activeCard) return;
    reviewFlashcard(activeCard.id, rating);
    setFlipped(false);
    if (viewMode === 'todos') {
      setCurrentIndex((i) => (i + 1 < deck.length ? i + 1 : 0));
    } else {
      setCurrentIndex(0);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;
    addFlashcard({
      subjectId: newSubject,
      type: newType,
      front: newFront.trim(),
      back: newBack.trim(),
      hint: newHint.trim() || undefined,
      tags: newTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    });
    setNewFront('');
    setNewBack('');
    setNewHint('');
    setNewTags('');
    setShowCreateForm(false);
  };

  const handleExportAnki = () => {
    const exportList = state.flashcards.map((fc) => {
      const subj = state.subjects.find((s) => s.id === fc.subjectId);
      return {
        front: fc.type === 'lacuna' ? renderClozeFront(fc.front) : fc.front,
        back: fc.type === 'lacuna' ? `${fc.front.replace(/\{\{([^}]+)\}\}/g, '<b>$1</b>')}\nResposta: ${fc.back}` : fc.back,
        tags: fc.tags,
        type: TYPE_LABELS[fc.type],
        subjectName: subj?.name ?? fc.subjectId,
      };
    });
    exportFlashcardsAnkiTsv(exportList);
    pushToast({
      title: 'Arquivo TSV compatível com Anki exportado',
      description: `${exportList.length} cartões com formatação HTML e acentuação UTF-8 preservada.`,
      tone: 'mint',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Flashcards</h1>
          <p className="text-sm text-[#697386] dark:text-[#A1A8BD] mt-1">
            Repetição espaçada a partir de 18 dez (1 · 3 · 7 · 14 dias, limitada até 15 jan para preservar o descanso de 16 jan) · Certo/Errado, Lacunas e Perguntas abertas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportAnki}
            className="px-3.5 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#9674C4]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar Anki (.tsv)</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="px-4 py-2 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Novo flashcard</span>
          </button>
        </div>
      </div>

      {/* Create Flashcard Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#9674C4]/50 p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Criar novo flashcard</h2>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="text-[#697386] hover:text-[#252638] dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#697386] dark:text-[#A1A8BD] mb-1">
                Disciplina
              </label>
              <select
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
              >
                {state.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code}. {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#697386] dark:text-[#A1A8BD] mb-1">
                Formato do cartão
              </label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as FlashcardType)}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
              >
                <option value="aberta">Pergunta aberta (Recuperação ativa)</option>
                <option value="certo_errado">Afirmativa Certo ou Errado</option>
                <option value="lacuna">Lacuna (use {'{{palavra}}'} na frente)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#697386] dark:text-[#A1A8BD] mb-1">
              Frente do cartão {newType === 'lacuna' ? '(use {{termo}} para ocultar)' : ''}
            </label>
            <textarea
              rows={2}
              required
              value={newFront}
              onChange={(e) => setNewFront(e.target.value)}
              placeholder={
                newType === 'lacuna'
                  ? 'Ex.: As comissões {{permanentes}} subsistem através das legislaturas.'
                  : 'Digite a pergunta ou assertiva...'
              }
              className="w-full px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#697386] dark:text-[#A1A8BD] mb-1">
              Verso / Resposta
            </label>
            <textarea
              rows={2}
              required
              value={newBack}
              onChange={(e) => setNewBack(e.target.value)}
              placeholder="Resposta clara e objetiva..."
              className="w-full px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              value={newHint}
              onChange={(e) => setNewHint(e.target.value)}
              placeholder="Dica opcional (macete ou referência)"
              className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
            />
            <input
              type="text"
              value={newTags}
              onChange={(e) => setNewTags(e.target.value)}
              placeholder="Tags separadas por vírgula (ex.: RICD, Comissões)"
              className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] text-xs font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-medium"
            >
              Salvar flashcard
            </button>
          </div>
        </form>
      )}

      {/* Filters Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-[#ECEEF5] dark:bg-[#222536]">
          <button
            type="button"
            onClick={() => {
              setViewMode('fila');
              setCurrentIndex(0);
              setFlipped(false);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium ${
              viewMode === 'fila'
                ? 'bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8] shadow-xs'
                : 'text-[#697386] dark:text-[#A1A8BD]'
            }`}
          >
            Para revisar hoje ({dueFlashcards.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMode('todos');
              setCurrentIndex(0);
              setFlipped(false);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium ${
              viewMode === 'todos'
                ? 'bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8] shadow-xs'
                : 'text-[#697386] dark:text-[#A1A8BD]'
            }`}
          >
            Baralho completo ({state.flashcards.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filtrar flashcards por disciplina"
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value);
              setCurrentIndex(0);
              setFlipped(false);
            }}
            className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] text-xs"
          >
            <option value="todas">Todas as disciplinas</option>
            {state.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shortName}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar flashcards por tipo"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setCurrentIndex(0);
              setFlipped(false);
            }}
            className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] text-xs"
          >
            <option value="todos">Todos os formatos</option>
            <option value="certo_errado">Certo ou Errado</option>
            <option value="lacuna">Lacuna (Cloze)</option>
            <option value="aberta">Pergunta aberta</option>
          </select>
        </div>
      </div>

      {/* Interactive Flip Card Area */}
      {!activeCard ? (
        <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-10 text-center space-y-3">
          <CheckCircle2 className="w-9 h-9 text-[#3C9A6E] mx-auto" />
          <h2 className="text-lg font-semibold">Todas as revisões agendadas foram concluídas</h2>
          <p className="text-sm text-[#697386] dark:text-[#A1A8BD] max-w-md mx-auto">
            Os cartões já foram reagendados nos intervalos de 1, 3, 7 ou 14 dias. Você pode explorar o baralho completo ou criar novos cartões.
          </p>
          <button
            type="button"
            onClick={() => setViewMode('todos')}
            className="px-4 py-2 rounded-xl bg-[#9674C4] text-white text-xs font-medium"
          >
            Ver baralho completo
          </button>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto space-y-5">
          <div className="flex items-center justify-between text-xs text-[#697386] dark:text-[#A1A8BD]">
            <span className="tabular-nums">
              Cartão {Math.min(currentIndex + 1, deck.length)} de {deck.length} ·{' '}
              {state.subjects.find((s) => s.id === activeCard.subjectId)?.name} ·{' '}
              {TYPE_LABELS[activeCard.type]}
            </span>
            <button
              type="button"
              onClick={() => setShowHistory((h) => !h)}
              className="inline-flex items-center gap-1 text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
            >
              <History className="w-3.5 h-3.5" />
              <span>Histórico ({activeCard.reviewHistory.length})</span>
            </button>
          </div>

          {/* 3D Flip Container */}
          <div className="perspective-1000">
            <div
              onClick={() => setFlipped((f) => !f)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setFlipped((f) => !f);
                }
              }}
              className={`relative min-h-[260px] w-full cursor-pointer transition-transform duration-300 preserve-3d ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front */}
              <div className="absolute inset-0 backface-hidden rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-7 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-[#697386] dark:text-[#A1A8BD]">
                  <span>
                    Frente · {TYPE_LABELS[activeCard.type]}
                    {activeCard.origin === 'demonstracao'
                      ? ' · Demonstração'
                      : ''}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <RotateCw className="w-3.5 h-3.5" />
                    Clique para virar
                  </span>
                </div>

                <div className="my-auto py-4">
                  <p className="font-reading text-lg leading-relaxed text-center">
                    {activeCard.type === 'lacuna'
                      ? renderClozeFront(activeCard.front)
                      : activeCard.front}
                  </p>
                  {activeCard.hint && (
                    <p className="text-xs text-center text-[#697386] dark:text-[#A1A8BD] mt-3">
                      Dica: {activeCard.hint}
                    </p>
                  )}
                </div>

                <div className="text-center text-xs text-[#697386] dark:text-[#A1A8BD]">
                  Próxima revisão prevista: {formatDatePtBr(activeCard.nextReviewDate)}
                </div>
              </div>

              {/* Back */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl bg-[#E9DFF8]/45 dark:bg-[#241E34] border border-[#9674C4]/50 p-7 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-[#7B58AD] dark:text-[#C5AEED]">
                  <span className="font-semibold">Verso · Resposta</span>
                  <span>Avalie sua lembrança abaixo</span>
                </div>

                <div className="my-auto py-4 space-y-3 text-center">
                  {activeCard.type === 'lacuna' && (
                    <p className="font-reading text-base leading-relaxed">
                      {renderClozeBack(activeCard.front)}
                    </p>
                  )}
                  <p className="font-reading text-lg leading-relaxed font-medium">
                    {activeCard.back}
                  </p>
                </div>

                <div className="text-center text-xs text-[#697386] dark:text-[#A1A8BD]">
                  Tags: {activeCard.tags.join(' · ')}
                </div>
              </div>
            </div>
          </div>

          {/* Difficulty Rating Buttons */}
          {flipped ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(
                [
                  {
                    id: 'errei',
                    label: 'Errei',
                    sub: 'Rever em 1 dia',
                    cls: 'bg-[#F8DFE7] dark:bg-[#36202A] border-[#EABCCB] dark:border-[#5D3345]',
                  },
                  {
                    id: 'dificil',
                    label: 'Difícil',
                    sub: 'Manter intervalo',
                    cls: 'bg-[#F5E8BB] dark:bg-[#332B19] border-[#E4D191] dark:border-[#574828]',
                  },
                  {
                    id: 'bom',
                    label: 'Bom',
                    sub: 'Avançar (+5 XP)',
                    cls: 'bg-[#DCEBFA] dark:bg-[#1D2B3D] border-[#C2DCF6] dark:border-[#2B405A]',
                  },
                  {
                    id: 'facil',
                    label: 'Fácil',
                    sub: 'Saltar intervalo',
                    cls: 'bg-[#D9F2E5] dark:bg-[#183029] border-[#B2E1CA] dark:border-[#2A5344]',
                  },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleRate(r.id)}
                  className={`py-3 px-3 rounded-xl border text-center transition-transform active:scale-95 ${r.cls}`}
                >
                  <span className="block text-sm font-semibold">{r.label}</span>
                  <span className="block text-[11px] opacity-80">{r.sub}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setFlipped(true)}
                className="px-6 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium"
              >
                Mostrar resposta
              </button>
            </div>
          )}

          {/* Review History Box */}
          {showHistory && (
            <div className="rounded-xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-2 text-xs">
              <p className="font-semibold">Histórico de revisões deste cartão</p>
              {activeCard.reviewHistory.length === 0 ? (
                <p className="text-[#697386] dark:text-[#A1A8BD]">
                  Primeira revisão pendente (agendado para{' '}
                  {formatDatePtBr(activeCard.nextReviewDate)}).
                </p>
              ) : (
                <ul className="space-y-1 text-[#4A5268] dark:text-[#C8CEE0] font-mono tabular-nums">
                  {activeCard.reviewHistory.map((h, i) => (
                    <li key={i}>
                      {h.date} · Avaliação: {h.rating} · Próximo intervalo: {h.intervalDays}d
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
