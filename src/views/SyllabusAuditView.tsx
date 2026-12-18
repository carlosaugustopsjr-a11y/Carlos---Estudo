import React, { useState } from 'react';
import { AlertTriangle, FileCheck2, Info, Plus, X } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import type { AuditStatus } from '../types/study';
import { formatHoursHuman } from '../utils/dateTime';

const AUDIT_STATUSES: AuditStatus[] = [
  'Pendente',
  'Material identificado',
  'Em processamento',
  'Cobertura parcial',
  'Aguardando auditoria',
  'Auditado',
];

export const SyllabusAuditView: React.FC = () => {
  const {
    state,
    syllabusCoveragePct,
    scheduleFeasibility,
    updateAuditItem,
    addAuditItem,
  } = useStudy();

  const [subjectFilter, setSubjectFilter] = useState('todas');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [showAddForm, setShowAddForm] = useState(false);

  // Add item form
  const [code, setCode] = useState('');
  const [syllabusItem, setSyllabusItem] = useState('');
  const [subjectId, setSubjectId] = useState(state.subjects[0]?.id ?? 'regimento-interno');
  const [sourceDoc, setSourceDoc] = useState('');
  const [pageRange, setPageRange] = useState('');

  const filtered = state.auditItems.filter((item) => {
    if (subjectFilter !== 'todas' && item.subjectId !== subjectFilter) return false;
    if (statusFilter !== 'todos' && item.coverageStatus !== statusFilter) return false;
    return true;
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !syllabusItem.trim()) return;
    addAuditItem({
      syllabusCode: code.trim(),
      syllabusItem: syllabusItem.trim(),
      subjectId,
      sourceDocumentName: sourceDoc.trim() || 'Pendente de vinculação',
      sourcePageRange: pageRange.trim() || '—',
      lessonLabel: 'A gerar',
      relatedQuestionCount: 0,
      reviewStatus: 'Não revisado',
      coverageStatus: sourceDoc.trim() ? 'Material identificado' : 'Pendente',
      origin: 'usuario',
      notes: '',
    });
    setCode('');
    setSyllabusItem('');
    setSourceDoc('');
    setPageRange('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Auditoria do edital</h1>
          <p className="text-sm text-[#697386] dark:text-[#A1A8BD] mt-1">
            Rastreabilidade completa entre tópico do edital, documento original, intervalo de páginas, aula e questões.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="px-4 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Adicionar item do edital</span>
        </button>
      </div>

      {/* Transparency Banner */}
      <div className="rounded-2xl bg-[#DCEBFA]/55 dark:bg-[#1D2B3D]/70 border border-[#C2DCF6] dark:border-[#2B405A] px-5 py-3.5 flex items-start gap-3 text-xs">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#3B6A9C] dark:text-[#98C2EC]" />
        <p className="leading-relaxed">
          <strong>Integridade documental:</strong> nenhum item é marcado como <em>Auditado</em> sem conferência real com o PDF original. Itens de <em>Demonstração</em> são excluídos da cobertura oficial ponderada. Cobertura oficial atual:{' '}
          <strong className="font-mono tabular-nums">{syllabusCoveragePct}%</strong>.
        </p>
      </div>

      {/* Schedule Capacity Warning if syllabus exceeds Jan 10 theory cutoff */}
      {!scheduleFeasibility.fitsSchedule && scheduleFeasibility.flaggedSubjects.length > 0 && (
        <div className="rounded-2xl bg-[#F5E8BB]/55 dark:bg-[#332B19]/70 border border-[#E4D191] dark:border-[#574828] px-5 py-3.5 flex items-start gap-3 text-xs text-[#564821] dark:text-[#DFCFA0]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#9B6F12] dark:text-[#E8C56E]" />
          <p className="leading-relaxed">
            <strong>Cobertura excedente até 10 jan 2027 (+{formatHoursHuman(scheduleFeasibility.overflowHours)}):</strong>{' '}
            as disciplinas{' '}
            <strong className="text-[#252638] dark:text-[#F1F2F8]">
              {scheduleFeasibility.flaggedSubjects
                .slice(0, 4)
                .map((s) => `${s.subjectCode}. ${s.subjectName}`)
                .join(', ')}
              {scheduleFeasibility.flaggedSubjects.length > 4
                ? ` e mais ${scheduleFeasibility.flaggedSubjects.length - 4}`
                : ''}
            </strong>{' '}
            não cabem integralmente na janela intensiva atual. Priorize os tópicos de maior incidência Cebraspe ou reordene prioridades na Trilha.
          </p>
        </div>
      )}

      {/* Add Form */}
      {showAddForm && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#9674C4]/50 p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Novo tópico oficial para auditoria</h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-[#697386]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Código (ex.: RICD-03)"
              className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
            />
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
            >
              {state.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code}. {s.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={pageRange}
              onChange={(e) => setPageRange(e.target.value)}
              placeholder="Páginas (ex.: pp. 12–34)"
              className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
            />
          </div>
          <input
            type="text"
            required
            value={syllabusItem}
            onChange={(e) => setSyllabusItem(e.target.value)}
            placeholder="Descrição exata do item do edital..."
            className="w-full px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-sm"
          />
          <input
            type="text"
            value={sourceDoc}
            onChange={(e) => setSourceDoc(e.target.value)}
            placeholder="Documento-fonte na Biblioteca (opcional)"
            className="w-full px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] text-xs font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#9674C4] text-white text-xs font-medium"
            >
              Registrar item
            </button>
          </div>
        </form>
      )}

      {/* Status Distribution Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {AUDIT_STATUSES.map((st) => {
          const count = state.auditItems.filter((i) => i.coverageStatus === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(statusFilter === st ? 'todos' : st)}
              className={`rounded-xl border p-3.5 text-left transition-colors ${
                statusFilter === st
                  ? 'bg-[#E9DFF8]/65 dark:bg-[#2D2340] border-[#9674C4]'
                  : 'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4]'
              }`}
            >
              <span className="block text-[11px] text-[#697386] dark:text-[#A1A8BD] truncate">
                {st}
              </span>
              <span className="block font-mono text-xl font-semibold tabular-nums mt-1">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Filtrar auditoria por disciplina"
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] text-xs"
        >
          <option value="todas">Todas as disciplinas</option>
          {state.subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.code}. {s.name}
            </option>
          ))}
        </select>

        {statusFilter !== 'todos' && (
          <button
            type="button"
            onClick={() => setStatusFilter('todos')}
            className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
          >
            Limpar filtro de status ({statusFilter})
          </button>
        )}
      </div>

      {/* Audit Matrix Table */}
      <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#F3F4F9] dark:bg-[#222536] text-[#697386] dark:text-[#A1A8BD] border-b border-[#E5E7F0] dark:border-[#2C3044]">
              <tr>
                <th className="px-4 py-3 font-semibold">Item do Edital</th>
                <th className="px-4 py-3 font-semibold">Disciplina</th>
                <th className="px-4 py-3 font-semibold">Fonte & Páginas</th>
                <th className="px-4 py-3 font-semibold">Aula / Questões</th>
                <th className="px-4 py-3 font-semibold">Revisão</th>
                <th className="px-4 py-3 font-semibold">Status de Cobertura</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7F0] dark:divide-[#2C3044]">
              {filtered.map((item) => {
                const subj = state.subjects.find((s) => s.id === item.subjectId);
                return (
                  <tr
                    key={item.id}
                    className="hover:bg-[#F8F9FC] dark:hover:bg-[#222536]/50 align-top"
                  >
                    <td className="px-4 py-3.5 max-w-xs">
                      <div className="font-mono text-[11px] text-[#7B58AD] dark:text-[#C5AEED]">
                        {item.syllabusCode}
                      </div>
                      <div className="font-medium text-[#252638] dark:text-[#F1F2F8] mt-0.5">
                        {item.syllabusItem}
                      </div>
                      {item.notes && (
                        <div className="text-[11px] text-[#697386] dark:text-[#A1A8BD] mt-1">
                          {item.notes}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {subj?.shortName ?? item.subjectId}
                    </td>
                    <td className="px-4 py-3.5">
                      <div>{item.sourceDocumentName}</div>
                      <div className="font-mono text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                        {item.sourcePageRange}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div>{item.lessonLabel}</div>
                      <div className="font-mono text-[11px] text-[#697386] dark:text-[#A1A8BD] tabular-nums">
                        {item.relatedQuestionCount} questão(ões)
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-[#697386] dark:text-[#A1A8BD]">
                      {item.reviewStatus}
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`Status de cobertura de ${item.syllabusCode}`}
                        value={item.coverageStatus}
                        onChange={(e) =>
                          updateAuditItem(item.id, {
                            coverageStatus: e.target.value as AuditStatus,
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs font-medium"
                      >
                        {AUDIT_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-[#697386] dark:text-[#A1A8BD]"
                  >
                    <FileCheck2 className="w-6 h-6 mx-auto mb-2 text-[#9674C4]" />
                    Nenhum item encontrado com os filtros selecionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
