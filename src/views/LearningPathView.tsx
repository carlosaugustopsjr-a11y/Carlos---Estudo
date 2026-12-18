import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Calendar,
  CheckCircle2,
  Clock,
  Cloud,
  Download,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  Trash2,
  Unlock,
  WifiOff,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import type { LessonNodeStatus } from '../types/study';
import { LessonReader } from '../components/LessonReader';
import { LessonQuestionsDrawer } from '../components/LessonQuestionsDrawer';
import { formatDatePtBr, formatHoursHuman } from '../utils/dateTime';

const STATUS_META: Record<
  LessonNodeStatus,
  { label: string; dotClass: string; surfaceClass: string }
> = {
  concluida: {
    label: 'Concluída',
    dotClass: 'bg-[#3C9A6E] text-white',
    surfaceClass: 'bg-[#D9F2E5]/45 dark:bg-[#183029]/60 border-[#B2E1CA] dark:border-[#2A5344]',
  },
  disponivel: {
    label: 'Disponível',
    dotClass: 'bg-[#9674C4] text-white',
    surfaceClass: 'bg-white dark:bg-[#1A1C28] border-[#9674C4]/60',
  },
  revisao: {
    label: 'Revisão necessária',
    dotClass: 'bg-[#C89B2D] text-white',
    surfaceClass: 'bg-[#F5E8BB]/50 dark:bg-[#332B19]/70 border-[#E4D191] dark:border-[#574828]',
  },
  pendente: {
    label: 'Conteúdo pendente',
    dotClass: 'bg-[#8E96AD] text-white',
    surfaceClass: 'bg-[#F8F9FC] dark:bg-[#161824] border-[#E5E7F0] dark:border-[#2C3044]',
  },
  bloqueada: {
    label: 'Bloqueada',
    dotClass: 'bg-[#C9CEDC] dark:bg-[#363B52] text-[#697386] dark:text-[#A1A8BD]',
    surfaceClass: 'bg-[#F3F4F9]/70 dark:bg-[#151722] border-[#E5E7F0] dark:border-[#2C3044] opacity-80',
  },
};

export const LearningPathView: React.FC = () => {
  const {
    state,
    subjectMasteryMap,
    subjectCoverageMap,
    scheduleFeasibility,
    lessonScheduleMap,
    getLessonStatus,
    moveSubjectPriority,
    openLesson,
    isLessonReaderOpen,
    closeLessonReader,
    offlineSubjectPacks,
    downloadingSubjectId,
    downloadProgressLabel,
    downloadSubjectOffline,
    removeSubjectOffline,
    updateSettings,
  } = useStudy();

  const sortedSubjects = [...state.subjects].sort((a, b) => a.priority - b.priority);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    sortedSubjects[0]?.id ?? 'regimento-interno'
  );
  const [originFilter, setOriginFilter] = useState<'todas' | 'reais' | 'demonstracao'>('todas');

  const currentReadingLesson = isLessonReaderOpen
    ? state.lessons.find((l) => l.id === state.activeLessonId)
    : null;

  if (currentReadingLesson) {
    return (
      <>
        <LessonReader
          lesson={currentReadingLesson}
          onBackToPath={closeLessonReader}
        />
        <LessonQuestionsDrawer lesson={currentReadingLesson} />
      </>
    );
  }

  const selectedSubject =
    sortedSubjects.find((s) => s.id === selectedSubjectId) ?? sortedSubjects[0];
  const selectedFeasibility = scheduleFeasibility.allSubjects.find(
    (s) => s.subjectId === selectedSubject.id
  );
  const subjectLessons = state.lessons
    .filter((l) => l.subjectId === selectedSubject.id)
    .filter((l) => {
      if (originFilter === 'reais') return l.origin !== 'demonstracao';
      if (originFilter === 'demonstracao') return l.origin === 'demonstracao';
      return true;
    })
    .sort((a, b) => {
      const realA = a.origin !== 'demonstracao' ? 0 : 1;
      const realB = b.origin !== 'demonstracao' ? 0 : 1;
      if (realA !== realB) return realA - realB;
      return a.order - b.order;
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Trilha de estudos</h1>
          <p className="text-sm text-[#697386] dark:text-[#A1A8BD] mt-1">
            Sequência recalculada a partir de 18 dez 2026 até 10 jan 2027 · Reordene prioridades para recalcular automaticamente o cronograma.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              updateSettings({
                freeLessonAccess: state.settings.freeLessonAccess === false ? true : false,
              })
            }
            title="Alternar entre todas as aulas liberadas ou bloqueio sequencial por pré-requisito"
            className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              state.settings.freeLessonAccess !== false
                ? 'bg-[#D9F2E5]/75 dark:bg-[#193328] border-[#9AD8B9] dark:border-[#2E664E] text-[#1D5E41] dark:text-[#A5E2C4]'
                : 'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044] text-[#697386] dark:text-[#A1A8BD]'
            }`}
          >
            {state.settings.freeLessonAccess !== false ? (
              <>
                <Unlock className="w-3.5 h-3.5" />
                <span>Aulas liberadas</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span>Trava sequencial</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => openLesson('lesson-ri-01', 'panorama')}
            className="px-4 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Abrir Aula 01 Demonstrativa</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 12 Disciplines Priority List (5 cols) */}
        <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-1.5">
          <div className="px-2 py-1.5 text-xs font-medium text-[#697386] dark:text-[#A1A8BD] flex items-center justify-between">
            <span>Disciplinas por prioridade</span>
            <span>Domínio oficial</span>
          </div>

          {sortedSubjects.map((subject, idx) => {
            const selected = subject.id === selectedSubject.id;
            const mastery = subjectMasteryMap[subject.id] ?? 0;
            const coverage = subjectCoverageMap[subject.id] ?? 0;
            const feas = scheduleFeasibility.allSubjects.find(
              (f) => f.subjectId === subject.id
            );
            const countLessons = state.lessons.filter(
              (l) => l.subjectId === subject.id
            ).length;
            const offlinePack = offlineSubjectPacks[subject.id];
            const isDownloadingThis = downloadingSubjectId === subject.id;

            return (
              <div
                key={subject.id}
                className={`rounded-xl border p-3 transition-colors flex items-center gap-2.5 ${
                  selected
                    ? 'bg-[#E9DFF8]/60 dark:bg-[#2D2340] border-[#9674C4]/50'
                    : 'bg-transparent border-transparent hover:bg-[#F8F9FC] dark:hover:bg-[#222536]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedSubjectId(subject.id)}
                  className="flex-1 min-w-0 text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium truncate">
                      <span className="font-mono text-xs text-[#7B58AD] dark:text-[#C5AEED] mr-1.5 tabular-nums">
                        {subject.code}.
                      </span>
                      {subject.name}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-[#697386] dark:text-[#A1A8BD] shrink-0">
                      {mastery}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#ECEEF5] dark:bg-[#25283B] overflow-hidden">
                    <div
                      className="h-full bg-[#9674C4]"
                      style={{ width: `${mastery}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                    {countLessons} aula(s) · Edital: {coverage}% · Meta: {subject.targetHours}h
                    {offlinePack ? ' · Disponível offline' : ''}
                  </p>
                  {feas?.status === 'excede_cronograma' && (
                    <p className="mt-0.5 text-[11px] font-medium text-[#9E3254] dark:text-[#F09EB6] inline-flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span>
                        Excede janela até 10 jan (+{formatHoursHuman(feas.deficitHours)})
                      </span>
                    </p>
                  )}
                </button>

                {/* Per-subject Offline Download Quick Button */}
                <button
                  type="button"
                  disabled={Boolean(downloadingSubjectId)}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (offlinePack) {
                      void removeSubjectOffline(subject.id);
                    } else {
                      void downloadSubjectOffline(subject.id);
                    }
                  }}
                  title={
                    offlinePack
                      ? `Disponível offline (${(offlinePack.totalBytes / (1024 * 1024)).toFixed(1)} MB) · Clique para remover do PC`
                      : `Baixar aulas e PDFs de ${subject.shortName} para estudar offline`
                  }
                  aria-label={
                    offlinePack
                      ? `Remover download offline de ${subject.name}`
                      : `Baixar ${subject.name} para estudar offline`
                  }
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-colors disabled:opacity-40 ${
                    offlinePack
                      ? 'bg-[#D9F2E5] dark:bg-[#183029] border-[#B2E1CA] dark:border-[#2A5344] text-[#1D5C3E] dark:text-[#98E2BD]'
                      : 'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044] text-[#697386] dark:text-[#A1A8BD] hover:border-[#9674C4] hover:text-[#7B58AD]'
                  }`}
                >
                  {isDownloadingThis ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : offlinePack ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                </button>

                {/* Priority Reorder Controls */}
                <div className="flex flex-col gap-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveSubjectPriority(subject.id, 'up')}
                    aria-label={`Subir prioridade de ${subject.name}`}
                    className="w-6 h-6 rounded flex items-center justify-center text-[#697386] hover:bg-white dark:hover:bg-[#1A1C28] disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sortedSubjects.length - 1}
                    onClick={() => moveSubjectPriority(subject.id, 'down')}
                    aria-label={`Descer prioridade de ${subject.name}`}
                    className="w-6 h-6 rounded flex items-center justify-center text-[#697386] hover:bg-white dark:hover:bg-[#1A1C28] disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </section>

        {/* Right: Connected Visual Lesson Nodes for Selected Subject (7 cols) */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-6">
          <div className="pb-4 border-b border-[#E5E7F0] dark:border-[#2C3044] space-y-1.5">
            <div className="text-xs text-[#697386] dark:text-[#A1A8BD]">
              Prioridade {selectedSubject.code} · Domínio oficial:{' '}
              <span className="font-mono tabular-nums font-medium text-[#252638] dark:text-[#F1F2F8]">
                {subjectMasteryMap[selectedSubject.id] ?? 0}%
              </span>{' '}
              · Cobertura auditada:{' '}
              <span className="font-mono tabular-nums font-medium text-[#252638] dark:text-[#F1F2F8]">
                {subjectCoverageMap[selectedSubject.id] ?? 0}%
              </span>
            </div>
            <h2 className="text-xl font-semibold">{selectedSubject.name}</h2>
            <p className="text-sm text-[#697386] dark:text-[#A1A8BD]">
              {selectedSubject.description}
            </p>

            {selectedFeasibility?.status === 'excede_cronograma' && (
              <div className="rounded-xl bg-[#F5E8BB]/55 dark:bg-[#332B19]/70 border border-[#E4D191] dark:border-[#574828] px-3.5 py-2.5 text-xs text-[#5B4716] dark:text-[#EED89A] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Carga estimada ({formatHoursHuman(selectedFeasibility.remainingRequiredHours)}) supera as{' '}
                  {formatHoursHuman(selectedFeasibility.allocatedHours)} alocadas até 10 jan (+
                  {formatHoursHuman(selectedFeasibility.deficitHours)}). Suba a prioridade desta matéria ou priorize tópicos de maior incidência Cebraspe.
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                Fonte de referência: {selectedSubject.sourceReference}
              </p>
              <div className="inline-flex p-0.5 rounded-lg bg-[#ECEEF5] dark:bg-[#222536] text-[11px]">
                {(
                  [
                    { id: 'todas', label: 'Todas' },
                    { id: 'reais', label: 'Aulas reais' },
                    { id: 'demonstracao', label: 'Demonstração' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setOriginFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-md font-medium ${
                      originFilter === tab.id
                        ? 'bg-white dark:bg-[#1A1C28] text-[#252638] dark:text-[#F1F2F8]'
                        : 'text-[#697386] dark:text-[#A1A8BD]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Per-Subject Offline Download Control Bar */}
            {(() => {
              const pack = offlineSubjectPacks[selectedSubject.id];
              const isDownloading = downloadingSubjectId === selectedSubject.id;
              const subjectDocsCount = state.libraryDocuments.filter(
                (d) =>
                  d.subjectId === selectedSubject.id &&
                  (d.sourceType === 'google_drive' || d.sourceType === 'upload_local')
              ).length;
              return (
                <div className="mt-3 rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0 text-xs">
                    {pack ? (
                      <WifiOff className="w-4 h-4 text-[#2E855E] dark:text-[#7AD3A8] shrink-0 mt-0.5" />
                    ) : (
                      <Cloud className="w-4 h-4 text-[#9674C4] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-[#252638] dark:text-[#F1F2F8]">
                        {isDownloading
                          ? downloadProgressLabel ?? 'Baixando aulas para estudo offline...'
                          : pack
                          ? `Disponível offline · ${pack.lessonIds.length} aula(s) e ${pack.documentIds.length} PDF(s) (${(
                              pack.totalBytes /
                              (1024 * 1024)
                            ).toFixed(1)} MB)`
                          : `Armazenada na nuvem (Google Drive) · 0 MB no computador`}
                      </p>
                      <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                        {pack
                          ? 'Você pode estudar todas as aulas e PDFs desta disciplina sem internet.'
                          : `Baixe sob demanda para incluir ${subjectLessons.length} aula(s) e ${subjectDocsCount} PDF(s) desta disciplina no seu aparelho.`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={Boolean(downloadingSubjectId)}
                      onClick={() => void downloadSubjectOffline(selectedSubject.id)}
                      className="px-3.5 py-2 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      {isDownloading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span>{pack ? 'Atualizar offline' : 'Baixar aulas offline'}</span>
                    </button>

                    {pack && (
                      <button
                        type="button"
                        disabled={Boolean(downloadingSubjectId)}
                        onClick={() => void removeSubjectOffline(selectedSubject.id)}
                        className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#B54768] text-[#697386] dark:text-[#A1A8BD] hover:text-[#9E3254] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remover do PC</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Visually Connected Path Nodes */}
          <div className="relative pl-6 space-y-5">
            {/* Vertical Connector Line */}
            <div
              aria-hidden="true"
              className="absolute left-[15px] top-4 bottom-4 w-0.5 bg-[#E5E7F0] dark:bg-[#2C3044]"
            />

            {subjectLessons.map((lesson) => {
              const status = getLessonStatus(lesson);
              const meta = STATUS_META[status];
              const prog = state.lessonProgress[lesson.id];
              const stagesDone = prog?.completedStages.length ?? 0;
              const sched = lessonScheduleMap[lesson.id];

              return (
                <div key={lesson.id} className="relative">
                  {/* Connected Node Marker */}
                  <div
                    className={`absolute -left-6 top-5 w-8 h-8 rounded-full flex items-center justify-center ring-4 ring-white dark:ring-[#1A1C28] ${meta.dotClass}`}
                  >
                    {status === 'concluida' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : status === 'bloqueada' ? (
                      <Lock className="w-3.5 h-3.5" />
                    ) : status === 'revisao' ? (
                      <RotateCcw className="w-3.5 h-3.5" />
                    ) : status === 'pendente' ? (
                      <Clock className="w-3.5 h-3.5" />
                    ) : (
                      <span className="font-mono text-xs font-semibold">{lesson.order}</span>
                    )}
                  </div>

                  {/* Node Content Card */}
                  <div className={`ml-5 rounded-2xl border p-5 space-y-3 ${meta.surfaceClass}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#697386] dark:text-[#A1A8BD]">
                      <span>
                        {lesson.moduleTitle} · {meta.label}
                        {lesson.origin === 'demonstracao'
                          ? ' · Demonstração (fora das métricas oficiais)'
                          : lesson.origin === 'ia_aguardando_auditoria'
                          ? ' · Gerado por IA (Aguardando auditoria)'
                          : ''}
                      </span>
                      <span className="font-mono tabular-nums">
                        {stagesDone}/7 estágios
                      </span>
                    </div>

                    {lesson.needsReaudit && (
                      <div className="rounded-xl bg-[#F8DFE7]/70 dark:bg-[#36202A] border border-[#EABCCB] dark:border-[#5D3345] px-3 py-2 text-xs text-[#7D2440] dark:text-[#F3B0C4]">
                        Fonte modificada/removida no Google Drive — nova auditoria recomendada (seu progresso foi preservado).
                      </div>
                    )}

                    {sched && !sched.fitsBeforeTheoryCutoff && lesson.origin !== 'demonstracao' && (
                      <div className="rounded-xl bg-[#F5E8BB]/60 dark:bg-[#332B19] border border-[#E4D191] dark:border-[#574828] px-3 py-2 text-xs text-[#5B4716] dark:text-[#EED89A] inline-flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Ultrapassa a janela teórica de 10 jan ({formatDatePtBr(sched.scheduledDateKey)}) — reordene prioridades ou ajuste o tempo diário.
                        </span>
                      </div>
                    )}

                    <div>
                      <h3 className="text-base font-semibold">{lesson.title}</h3>
                      <p className="text-xs sm:text-sm text-[#697386] dark:text-[#A1A8BD] mt-1">
                        {lesson.subtitle}
                      </p>
                      {lesson.sourceFileName && (
                        <p className="text-[11px] font-mono text-[#7B58AD] dark:text-[#C5AEED] mt-1">
                          Fonte rastreável: {lesson.sourceFileName}
                          {lesson.sourcePageRange ? ` (${lesson.sourcePageRange})` : ''}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <span className="text-xs text-[#697386] dark:text-[#A1A8BD] inline-flex flex-wrap items-center gap-2">
                        <span>
                          {lesson.questionIds.length} questão(ões) · {lesson.flashcardIds.length}{' '}
                          flashcard(s) · {lesson.estimatedMinutes} min
                        </span>
                        {sched && (
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#7B58AD] dark:text-[#C5AEED]">
                            <Calendar className="w-3 h-3" />
                            Meta: {formatDatePtBr(sched.scheduledDateKey)}
                          </span>
                        )}
                      </span>

                      {status === 'bloqueada' ? (
                        <span className="text-xs font-medium text-[#697386] dark:text-[#A1A8BD]">
                          Conclua a aula anterior com ≥ {state.settings.masteryThreshold}% para desbloquear
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openLesson(lesson.id, 'panorama')}
                          className="px-4 py-2 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-medium transition-colors"
                        >
                          {status === 'concluida'
                            ? 'Revisar aula'
                            : status === 'pendente'
                            ? 'Ver detalhes / Vincular PDF'
                            : status === 'revisao'
                            ? 'Retomar recuperação'
                            : 'Estudar aula'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};

