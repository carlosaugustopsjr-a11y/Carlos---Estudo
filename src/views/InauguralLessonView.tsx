import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  FileCheck2,
  GraduationCap,
  Landmark,
  Layers,
  Scale,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { SourceReferenceBar } from '../components/SourceReferenceBar';
import { useStudy } from '../context/StudyContext';
import {
  AULA00_OFFICIAL_SOURCES,
  INAUGURAL_CEBRASPE_EXAMPLES,
  INAUGURAL_CHALLENGE_QUESTIONS,
  INAUGURAL_MINI_FLASHCARDS,
  INAUGURAL_PLATFORM_TOUR,
  INAUGURAL_SUBJECT_CARDS,
} from '../data/inauguralLessonData';
import type { CebraspeAnswer } from '../types/study';

interface ChapterTab {
  id: string;
  number: string;
  shortTitle: string;
  fullTitle: string;
}

const CHAPTERS: ChapterTab[] = [
  {
    id: 'aula00-cap-1',
    number: '1',
    shortTitle: 'A Câmara',
    fullTitle: 'Capítulo 1 — Conhecendo a Câmara dos Deputados',
  },
  {
    id: 'aula00-cap-2',
    number: '2',
    shortTitle: 'Minha carreira',
    fullTitle: 'Capítulo 2 — Minha futura carreira',
  },
  {
    id: 'aula00-cap-3',
    number: '3',
    shortTitle: 'O concurso',
    fullTitle: 'Capítulo 3 — Entendendo o concurso',
  },
  {
    id: 'aula00-cap-4',
    number: '4',
    shortTitle: '12 disciplinas',
    fullTitle: 'Capítulo 4 — Minha jornada pelas disciplinas',
  },
  {
    id: 'aula00-cap-5',
    number: '5',
    shortTitle: 'Cebraspe',
    fullTitle: 'Capítulo 5 — Conhecendo a Cebraspe',
  },
  {
    id: 'aula00-cap-6',
    number: '6',
    shortTitle: 'Câmara Quest',
    fullTitle: 'Capítulo 6 — Como estudar com o Câmara Quest',
  },
  {
    id: 'aula00-cap-7',
    number: '7',
    shortTitle: 'Primeiro desafio',
    fullTitle: 'Capítulo 7 — Meu primeiro desafio',
  },
];

const INSTITUTIONAL_PILLARS = [
  {
    id: 'bicameral',
    label: 'Congresso Nacional (Bicameral)',
    detail:
      'O Poder Legislativo da União é exercido pelo Congresso Nacional, composto pela Câmara dos Deputados (representantes do povo, sistema proporcional, mandato de 4 anos) e pelo Senado Federal (representantes dos Estados e do DF, sistema majoritário, mandato de 8 anos) — CF/88, arts. 44 a 46.',
  },
  {
    id: 'legislar',
    label: 'Função Legislativa',
    detail:
      'Elaborar, discutir, emendar e votar leis complementares, leis ordinárias, emendas à Constituição, decretos legislativos e resoluções, com participação das Comissões permanentes, temporárias e do Plenário.',
  },
  {
    id: 'fiscalizar',
    label: 'Função Fiscalizadora',
    detail:
      'Fiscalizar e controlar os atos do Poder Executivo, acompanhar a execução orçamentária com auxílio do Tribunal de Contas da União (TCU), convocar ministros e instaurar Comissões Parlamentares de Inquérito (CPIs).',
  },
  {
    id: 'representar',
    label: 'Função Representativa',
    detail:
      'Refletir a diversidade social, regional e política do país, recebendo demandas dos cidadãos por meio de audiências públicas, projetos de iniciativa popular e canais participativos.',
  },
  {
    id: 'comunicacao',
    label: 'Comunicação Pública (Secom)',
    detail:
      'A Secretaria de Comunicação Social da Câmara opera TV Câmara, Rádio Câmara, Agência Câmara de Notícias, Portal institucional, redes oficiais e o portal e-Democracia — levando transparência e jornalismo público de interesse coletivo a todo o Brasil.',
  },
];

export const InauguralLessonView: React.FC = () => {
  const {
    state,
    inauguralLesson,
    saveInauguralVisit,
    saveInauguralChallengeDraft,
    markInauguralChapterDone,
    recordInauguralFlashcardReview,
    submitInauguralChallenge,
    setActiveSection,
    openLesson,
    setPomodoroFullscreen,
    askFluctuateFromSelection,
  } = useStudy();

  const [activeChapterId, setActiveChapterId] = useState<string>(
    inauguralLesson.lastVisitedChapterId || CHAPTERS[0].id
  );
  const userNavigatedRef = useRef(false);
  const [selectedPillarId, setSelectedPillarId] = useState<string>(INSTITUTIONAL_PILLARS[0].id);
  const [expandedSubjectIds, setExpandedSubjectIds] = useState<string[]>(['regimento-interno']);
  const [expandedSyllabusIds, setExpandedSyllabusIds] = useState<string[]>([]);

  // Chapter 5: Interactive Cebraspe mini-simulator
  const [cebraspeChoices, setCebraspeChoices] = useState<Record<string, CebraspeAnswer>>({});

  // Chapter 7: 10-question First Challenge + 6 mini flashcards
  const [challengeAnswers, setChallengeAnswers] = useState<Record<string, string>>(
    inauguralLesson.challengeAnswers ?? {}
  );
  const [challengeSubmitted, setChallengeSubmitted] = useState<boolean>(
    Boolean(inauguralLesson.challengeCompletedAt)
  );
  const [miniCardIdx, setMiniCardIdx] = useState<number>(0);
  const [miniCardFlipped, setMiniCardFlipped] = useState<boolean>(false);

  // Hydrate cleanly if Google Drive cloud state arrives after initial mount
  useEffect(() => {
    if (
      !userNavigatedRef.current &&
      inauguralLesson.lastVisitedChapterId &&
      inauguralLesson.lastVisitedChapterId !== activeChapterId
    ) {
      setActiveChapterId(inauguralLesson.lastVisitedChapterId);
    }
  }, [inauguralLesson.lastVisitedChapterId, activeChapterId]);

  useEffect(() => {
    if (inauguralLesson.challengeAnswers && Object.keys(inauguralLesson.challengeAnswers).length > 0) {
      setChallengeAnswers((prev) => ({
        ...inauguralLesson.challengeAnswers,
        ...prev,
      }));
    }
  }, [inauguralLesson.challengeAnswers]);

  useEffect(() => {
    if (inauguralLesson.challengeCompletedAt) {
      setChallengeSubmitted(true);
    }
  }, [inauguralLesson.challengeCompletedAt]);

  const completedCount = inauguralLesson.completedChapterIds.length;
  const progressPct = Math.round((completedCount / CHAPTERS.length) * 100);
  const activeIdx = CHAPTERS.findIndex((c) => c.id === activeChapterId);
  const currentPillar =
    INSTITUTIONAL_PILLARS.find((p) => p.id === selectedPillarId) ?? INSTITUTIONAL_PILLARS[0];

  const handleGoToChapter = (chapterId: string, markPreviousDone = false) => {
    userNavigatedRef.current = true;
    if (markPreviousDone) {
      markInauguralChapterDone(activeChapterId);
    }
    saveInauguralVisit(chapterId);
    setActiveChapterId(chapterId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleSubjectCard = (id: string) => {
    setExpandedSubjectIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSyllabusWording = (id: string) => {
    setExpandedSyllabusIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Compute live Cebraspe mini-simulator net score
  const cebraspeLiveStats = INAUGURAL_CEBRASPE_EXAMPLES.reduce(
    (acc, item) => {
      const choice = cebraspeChoices[item.id];
      if (!choice) return acc;
      if (choice === 'EM_BRANCO') {
        acc.blank += 1;
      } else if (choice === item.correctAnswer) {
        acc.correct += 1;
        acc.net += 1;
      } else {
        acc.wrong += 1;
        acc.net -= 1;
      }
      return acc;
    },
    { correct: 0, wrong: 0, blank: 0, net: 0 }
  );

  const answeredChallengeCount = Object.keys(challengeAnswers).length;
  const challengeScore = INAUGURAL_CHALLENGE_QUESTIONS.reduce(
    (acc, q) => (challengeAnswers[q.id] === q.correctOptionId ? acc + 1 : acc),
    0
  );

  const handleFinishChallenge = () => {
    setChallengeSubmitted(true);
    submitInauguralChallenge(
      challengeAnswers,
      challengeScore,
      INAUGURAL_CHALLENGE_QUESTIONS.length
    );
  };

  const activeMiniCard = INAUGURAL_MINI_FLASHCARDS[miniCardIdx];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="rounded-3xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#7B58AD] dark:text-[#C5AEED] font-medium">
              <GraduationCap className="w-4 h-4" />
              <span>Aula Inaugural Especial</span>
              <span aria-hidden="true">·</span>
              <span>35–45 min</span>
              <span aria-hidden="true">·</span>
              <span>Disponível imediatamente (sem penalidade de frequência)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-balance">
              Aula 00 — Conhecendo minha futura carreira
            </h1>
            <p className="text-base text-[#4A5268] dark:text-[#C8CEE0]">
              Seu caminho até a Câmara dos Deputados · Analista Legislativo — Comunicação Social (Jornalismo)
            </p>
          </div>

          <div className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] px-4 py-3 min-w-[200px] space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#697386] dark:text-[#A1A8BD]">Progresso na Aula 00</span>
              <span className="font-mono font-semibold tabular-nums">
                {completedCount}/{CHAPTERS.length}
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#ECEEF5] dark:bg-[#222536] overflow-hidden">
              <div
                className="h-full bg-[#9674C4] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
              {inauguralLesson.achievementUnlockedAt
                ? 'Conquista "Minha jornada começou" desbloqueada (+100 XP)'
                : 'Conclua o Capítulo 7 para desbloquear +100 XP'}
            </p>
          </div>
        </div>

        <p className="text-xs text-[#697386] dark:text-[#A1A8BD] leading-relaxed border-t border-[#E5E7F0] dark:border-[#2C3044] pt-3">
          Esta aula inaugural foi desenhada para acolher você hoje, {state.settings.studentName}, com fatos oficiais verificados e um guia prático completo antes do início oficial da carga intensiva em 18 de dezembro de 2026. Os resultados do desafio inaugural nunca distorcem suas métricas oficiais de prontidão para a prova.
        </p>
      </section>

      {/* 7-Chapter Navigation Stepper */}
      <nav aria-label="Capítulos da Aula 00" className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CHAPTERS.map((ch) => {
          const active = ch.id === activeChapterId;
          const done = inauguralLesson.completedChapterIds.includes(ch.id);
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => handleGoToChapter(ch.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 flex items-center gap-1.5 border transition-colors ${
                active
                  ? 'bg-[#9674C4] text-white border-[#9674C4]'
                  : done
                  ? 'bg-[#D9F2E5]/70 dark:bg-[#183029] text-[#1D5E41] dark:text-[#A5E2C4] border-[#B2E1CA] dark:border-[#2A5344]'
                  : 'bg-white dark:bg-[#1A1C28] text-[#697386] dark:text-[#A1A8BD] border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4]'
              }`}
            >
              {done && !active && <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>
                {ch.number}. {ch.shortTitle}
              </span>
            </button>
          );
        })}
      </nav>

      {/* =================================================================== */}
      {/* CHAPTER 1: CONHECENDO A CÂMARA DOS DEPUTADOS                         */}
      {/* =================================================================== */}
      {activeChapterId === 'aula00-cap-1' && (
        <article className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED]">
              Capítulo 1 de 7 · Papel constitucional e democracia
            </p>
            <h2 className="text-xl font-semibold">Conhecendo a Câmara dos Deputados</h2>
          </div>

          <div className="space-y-4 max-w-[70ch] font-reading text-[16.5px] leading-[1.78]">
            <p>
              A <strong>Câmara dos Deputados</strong> é a Casa do povo brasileiro no Congresso Nacional. Prevista nos artigos 44 e 45 da Constituição Federal de 1988, compõe o Poder Legislativo federal bicameral ao lado do Senado Federal e reúne deputados federais eleitos pelo sistema proporcional em cada Estado, Território e no Distrito Federal, para mandatos de quatro anos.
            </p>
            <SourceReferenceBar references={[AULA00_OFFICIAL_SOURCES.cf88_legislativo]} compact />

            <p>
              No cotidiano da República, a Câmara exerce três funções essenciais: <strong>legislar</strong> (discutir, emendar e aprovar leis federais e emendas constitucionais), <strong>fiscalizar</strong> (controlar atos e contas do Executivo, acompanhar o orçamento público com auxílio do TCU e instaurar CPIs) e <strong>representar</strong> a pluralidade de vozes da sociedade brasileira.
            </p>

            <p>
              Para que a população acompanhe e participe dessas decisões com transparência, a Câmara mantém uma estrutura robusta de <strong>comunicação pública institucional</strong> — incluindo TV Câmara, Rádio Câmara, Agência Câmara de Notícias, portal oficial e a plataforma participativa e-Democracia. É nesse ecossistema que o trabalho do jornalista legislativo ganha impacto direto na vida democrática do país.
            </p>
            <SourceReferenceBar references={[AULA00_OFFICIAL_SOURCES.camara_institucional]} compact />
          </div>

          {/* Interactive Institutional Architecture Diagram */}
          <div className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Landmark className="w-4 h-4 text-[#7B58AD] dark:text-[#C5AEED]" />
                <span>Diagrama Interativo · Como a Câmara atua na República</span>
              </h3>
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD] mt-0.5">
                Clique em cada pilar institucional para explorar suas bases constitucionais e sua relação com o jornalismo público.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {INSTITUTIONAL_PILLARS.map((pillar) => {
                const active = pillar.id === selectedPillarId;
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    onClick={() => setSelectedPillarId(pillar.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-[#9674C4] text-white border-[#9674C4]'
                        : 'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4]'
                    }`}
                  >
                    {pillar.label}
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-1.5">
              <p className="text-sm font-semibold text-[#7B58AD] dark:text-[#C5AEED]">
                {currentPillar.label}
              </p>
              <p className="text-sm leading-relaxed text-[#252638] dark:text-[#E8EAF2]">
                {currentPillar.detail}
              </p>
            </div>
            <SourceReferenceBar
              references={[
                AULA00_OFFICIAL_SOURCES.cf88_legislativo,
                AULA00_OFFICIAL_SOURCES.ricd_oficial,
              ]}
              compact
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => handleGoToChapter('aula00-cap-2', true)}
              className="px-5 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium inline-flex items-center gap-2"
            >
              <span>Concluir Capítulo 1 e ir para Minha futura carreira</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </article>
      )}

      {/* =================================================================== */}
      {/* CHAPTER 2: MINHA FUTURA CARREIRA                                     */}
      {/* =================================================================== */}
      {activeChapterId === 'aula00-cap-2' && (
        <article className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED]">
              Capítulo 2 de 7 · Cargo, requisitos, carreira e impacto público
            </p>
            <h2 className="text-xl font-semibold">
              Minha futura carreira: Analista Legislativo — Comunicação Social (Jornalismo)
            </h2>
          </div>

          {/* Verified Official Facts Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-[#E9DFF8]/45 dark:bg-[#2D2340]/70 border border-[#D5C3F0] dark:border-[#49376B] p-4 space-y-1">
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">Remuneração inicial verificada</p>
              <p className="text-xl font-semibold font-mono tabular-nums text-[#252638] dark:text-[#F1F2F8]">
                R$ 32.070,88
              </p>
              <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                Carreira de nível superior federal
              </p>
            </div>
            <div className="rounded-2xl bg-[#DCEBFA]/55 dark:bg-[#1D2B3D]/70 border border-[#BDD9F4] dark:border-[#2B405A] p-4 space-y-1">
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">Jornada e lotação</p>
              <p className="text-xl font-semibold text-[#252638] dark:text-[#F1F2F8]">
                40h semanais
              </p>
              <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                Brasília / DF (Congresso Nacional)
              </p>
            </div>
            <div className="rounded-2xl bg-[#D9F2E5]/55 dark:bg-[#183029]/70 border border-[#B5E2CC] dark:border-[#2A5344] p-4 space-y-1">
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">Requisito de formação</p>
              <p className="text-sm font-semibold text-[#252638] dark:text-[#F1F2F8] pt-1">
                Graduação em Comunicação Social / Jornalismo
              </p>
              <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                Diploma reconhecido pelo MEC (+ registro profissional quando exigido em edital)
              </p>
            </div>
            <div className="rounded-2xl bg-[#F5E8BB]/55 dark:bg-[#332B19]/70 border border-[#E4D191] dark:border-[#574828] p-4 space-y-1">
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">Evolução na carreira</p>
              <p className="text-sm font-semibold text-[#252638] dark:text-[#F1F2F8] pt-1">
                Classes, padrões e qualificações
              </p>
              <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                Composição remuneratória com vencimento básico, gratificações (GR/GAL), Adicional de Qualificação e benefícios como auxílio-alimentação e Pró-Saúde
              </p>
            </div>
          </div>

          <SourceReferenceBar references={[AULA00_OFFICIAL_SOURCES.carreira_camara]} compact />

          {/* Strict separation: Verified Official Duties vs Illustrative Daily Scenarios */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#246648] dark:text-[#9CE0BE]">
                <FileCheck2 className="w-4 h-4" />
                <span>Atribuições oficiais verificadas da especialidade</span>
              </div>
              <ul className="space-y-2 text-sm text-[#252638] dark:text-[#E8EAF2] leading-relaxed">
                <li>
                  • Realizar cobertura jornalística das atividades do Plenário, das Comissões permanentes e temporárias e dos órgãos institucionais da Câmara.
                </li>
                <li>
                  • Apurar, redigir, editar e revisar notícias, reportagens, entrevistas e notas institucionais para Agência Câmara, TV Câmara, Rádio Câmara, portal e redes oficiais.
                </li>
                <li>
                  • Planejar e executar ações de comunicação pública, assessoria de imprensa e transparência do processo legislativo.
                </li>
                <li>
                  • Zelar pela impessoalidade, precisão factual, pluralidade de fontes e acessibilidade da informação dirigida ao cidadão.
                </li>
              </ul>
            </div>

            <div className="rounded-2xl bg-[#E9DFF8]/25 dark:bg-[#231B33] border border-[#D9C8F2] dark:border-[#443561] p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#7B58AD] dark:text-[#C5AEED]">
                <Building2 className="w-4 h-4" />
                <span>Cenários ilustrativos da rotina (exemplos práticos, não rol taxativo)</span>
              </div>
              <ul className="space-y-2 text-sm text-[#252638] dark:text-[#E8EAF2] leading-relaxed">
                <li>
                  • <strong>Manhã nas Comissões:</strong> acompanhar votação conclusiva de um projeto de lei na CCJC, ouvir relator e parlamentares de posições distintas e publicar síntese clara explicando se o texto segue direto ao Senado ou admite recurso ao Plenário.
                </li>
                <li>
                  • <strong>Tarde no Plenário:</strong> traduzir em tempo real o impacto de destaques, emendas aglutinativas ou apreciação de veto em sessão conjunta para o portal e boletins de rádio/TV.
                </li>
                <li>
                  • <strong>Produção especial:</strong> estruturar explicadores em linguagem cidadã usando dados abertos da Câmara para combater desinformação sobre o orçamento ou tramitação legislativa.
                </li>
              </ul>
              <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                Nota de transparência: os cenários acima ilustram a aplicação prática do cargo; a lotação interna exata depende da alocação definida pela Administração da Câmara após a posse.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleGoToChapter('aula00-cap-1')}
              className="px-4 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] text-xs font-medium"
            >
              ← Capítulo anterior
            </button>
            <button
              type="button"
              onClick={() => handleGoToChapter('aula00-cap-3', true)}
              className="px-5 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium inline-flex items-center gap-2"
            >
              <span>Concluir Capítulo 2 e Entender o concurso</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </article>
      )}

      {/* =================================================================== */}
      {/* CHAPTER 3: ENTENDENDO O CONCURSO                                     */}
      {/* =================================================================== */}
      {activeChapterId === 'aula00-cap-3' && (
        <article className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED]">
              Capítulo 3 de 7 · Regras verificadas do certame e estratégia até 17 jan 2027
            </p>
            <h2 className="text-xl font-semibold">Entendendo o concurso — Banca Cebraspe</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-1.5">
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">Data da prova e banca</p>
              <p className="text-lg font-semibold">17 de janeiro de 2027</p>
              <p className="text-xs text-[#4A5268] dark:text-[#C8CEE0]">
                Organização: <strong>Cebraspe</strong> (método Certo ou Errado com correção líquida).
              </p>
            </div>

            <div className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-1.5">
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">Provas Objetivas (180 itens)</p>
              <p className="text-lg font-semibold font-mono tabular-nums">
                90 P1 + 90 P2
              </p>
              <p className="text-xs text-[#4A5268] dark:text-[#C8CEE0]">
                P1: Conhecimentos Básicos · P2: Conhecimentos Específicos · +1 acerto, −1 erro, 0 em branco.
              </p>
            </div>

            <div className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-1.5">
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">Mínimos eliminatórios (objetiva)</p>
              <p className="text-lg font-semibold font-mono tabular-nums">
                18 P1 · 27 P2 · 54 Total
              </p>
              <p className="text-xs text-[#4A5268] dark:text-[#C8CEE0]">
                Abaixo de qualquer um desses pisos líquidos há eliminação automática antes da correção da discursiva.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E7F0] dark:border-[#2C3044] overflow-hidden">
            <div className="px-4 py-3 bg-[#F3F4F9] dark:bg-[#222536] border-b border-[#E5E7F0] dark:border-[#2C3044] text-xs font-semibold">
              Etapas do certame e estratégia do seu plano de 30 dias
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E7F0] dark:border-[#2C3044] text-[#697386] dark:text-[#A1A8BD]">
                    <th className="px-4 py-2.5 font-semibold">Etapa</th>
                    <th className="px-4 py-2.5 font-semibold">Caráter</th>
                    <th className="px-4 py-2.5 font-semibold">Estrutura verificada</th>
                    <th className="px-4 py-2.5 font-semibold">Como o Câmara Quest prepara você</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7F0] dark:divide-[#2C3044]">
                  <tr>
                    <td className="px-4 py-3 font-medium">Prova Objetiva P1</td>
                    <td className="px-4 py-3">Eliminatório e classificatório</td>
                    <td className="px-4 py-3">90 itens (Conhecimentos Básicos) · mínimo 18,0 pts</td>
                    <td className="px-4 py-3">Baterias diárias + Caderno de Erros 4/4 + Revisão espaçada</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">Prova Objetiva P2</td>
                    <td className="px-4 py-3">Eliminatório e classificatório</td>
                    <td className="px-4 py-3">90 itens (Conhecimentos Específicos) · mínimo 27,0 pts</td>
                    <td className="px-4 py-3">Prioridade máxima a RICD, Jornalismo e Processo Legislativo</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">Prova Discursiva</td>
                    <td className="px-4 py-3">Eliminatório e classificatório</td>
                    <td className="px-4 py-3">Corrigida para os habilitados dentro do corte das objetivas</td>
                    <td className="px-4 py-3">Prática diária cronometrada na seção Discursiva com versionamento</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F5E8BB]/45 dark:bg-[#332B19]/70 border border-[#E4D191] dark:border-[#574828] p-4 text-xs leading-relaxed text-[#252638] dark:text-[#F1F2F8] space-y-1.5">
            <p className="font-semibold">Conferência documental permanente</p>
            <p>
              Acompanhe sempre eventuais retificações do edital diretamente no portal oficial do Cebraspe e importe o PDF oficial do edital na seção <strong>Biblioteca</strong> para concluir a <strong>Auditoria do edital</strong> item por item.
            </p>
            <SourceReferenceBar references={[AULA00_OFFICIAL_SOURCES.estrutura_cebraspe]} compact />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleGoToChapter('aula00-cap-2')}
              className="px-4 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] text-xs font-medium"
            >
              ← Capítulo anterior
            </button>
            <button
              type="button"
              onClick={() => handleGoToChapter('aula00-cap-4', true)}
              className="px-5 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium inline-flex items-center gap-2"
            >
              <span>Concluir Capítulo 3 e Explorar as 12 disciplinas</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </article>
      )}

      {/* =================================================================== */}
      {/* CHAPTER 4: MINHA JORNADA PELAS DISCIPLINAS (12 INTERACTIVE CARDS)    */}
      {/* =================================================================== */}
      {activeChapterId === 'aula00-cap-4' && (
        <article className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED]">
                Capítulo 4 de 7 · Mapa completo das 12 disciplinas oficiais
              </p>
              <h2 className="text-xl font-semibold">Minha jornada pelas disciplinas</h2>
              <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                Clique em qualquer disciplina para ver o que ela estuda, sua importância na prova e na carreira, conexões entre matérias e referência do edital.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setExpandedSubjectIds(
                  expandedSubjectIds.length === INAUGURAL_SUBJECT_CARDS.length
                    ? []
                    : INAUGURAL_SUBJECT_CARDS.map((s) => s.subjectId)
                )
              }
              className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline whitespace-nowrap"
            >
              {expandedSubjectIds.length === INAUGURAL_SUBJECT_CARDS.length
                ? 'Recolher todas'
                : 'Expandir todas as 12'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {INAUGURAL_SUBJECT_CARDS.map((sub) => {
              const isOpen = expandedSubjectIds.includes(sub.subjectId);
              const syllabusOpen = expandedSyllabusIds.includes(sub.subjectId);
              return (
                <div
                  key={sub.subjectId}
                  className={`rounded-2xl border transition-colors overflow-hidden ${sub.bgTintClass}`}
                >
                  <button
                    type="button"
                    onClick={() => toggleSubjectCard(sub.subjectId)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-8 h-8 rounded-xl text-white font-mono text-xs font-semibold flex items-center justify-center shrink-0"
                        style={{ backgroundColor: sub.colorHex }}
                      >
                        {sub.code}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-semibold truncate">
                          {sub.name}
                        </h3>
                        <p className="text-xs text-[#4A5268] dark:text-[#C8CEE0] truncate">
                          Prioridade preliminar #{sub.priority} · Dificuldade: {sub.provisionalDifficulty}
                        </p>
                      </div>
                    </div>
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 shrink-0 text-[#4A5268] dark:text-[#C8CEE0]" />
                    ) : (
                      <ChevronRight className="w-4 h-4 shrink-0 text-[#4A5268] dark:text-[#C8CEE0]" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-2 border-t border-black/5 dark:border-white/10 bg-white/80 dark:bg-[#1A1C28]/85 space-y-4 text-sm">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs sm:text-sm">
                        <div className="space-y-1">
                          <p className="text-xs font-semibold text-[#7B58AD] dark:text-[#C5AEED]">
                            O que estuda
                          </p>
                          <p className="leading-relaxed text-[#252638] dark:text-[#E8EAF2]">
                            {sub.whatItStudies}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs font-semibold text-[#7B58AD] dark:text-[#C5AEED]">
                            Importância na prova
                          </p>
                          <p className="leading-relaxed text-[#252638] dark:text-[#E8EAF2]">
                            {sub.examImportance}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs font-semibold text-[#7B58AD] dark:text-[#C5AEED]">
                            Importância na carreira
                          </p>
                          <p className="leading-relaxed text-[#252638] dark:text-[#E8EAF2]">
                            {sub.careerImportance}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
                        <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-3.5 space-y-1.5">
                          <p className="font-semibold text-[#252638] dark:text-[#F1F2F8]">
                            Conceitos centrais e visão rápida
                          </p>
                          <p className="text-[#4A5268] dark:text-[#C8CEE0]">
                            {sub.mainConcepts.join(' · ')}
                          </p>
                          <ul className="space-y-1 pt-1 text-[#4A5268] dark:text-[#C8CEE0]">
                            {sub.quickOverview.map((line, i) => (
                              <li key={i}>• {line}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-3.5 space-y-2">
                          <p className="font-semibold text-[#252638] dark:text-[#F1F2F8]">
                            Conexões com outras disciplinas
                          </p>
                          <p className="text-[#4A5268] dark:text-[#C8CEE0]">
                            {sub.interSubjectLinks.join(' · ')}
                          </p>
                          <button
                            type="button"
                            onClick={() => toggleSyllabusWording(sub.subjectId)}
                            className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:underline inline-flex items-center gap-1"
                          >
                            {syllabusOpen ? 'Ocultar referência do edital' : 'Ver referência do conteúdo programático'}
                          </button>
                          {syllabusOpen && (
                            <p className="text-[11.5px] leading-relaxed text-[#525B70] dark:text-[#AEB5CA] pt-1 border-t border-[#E5E7F0] dark:border-[#2C3044]">
                              {sub.syllabusWordingReference}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleGoToChapter('aula00-cap-3')}
              className="px-4 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] text-xs font-medium"
            >
              ← Capítulo anterior
            </button>
            <button
              type="button"
              onClick={() => handleGoToChapter('aula00-cap-5', true)}
              className="px-5 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium inline-flex items-center gap-2"
            >
              <span>Concluir Capítulo 4 e Conhecer a Cebraspe</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </article>
      )}

      {/* =================================================================== */}
      {/* CHAPTER 5: CONHECENDO A CEBRASPE (INTERACTIVE MINI-SIMULATOR)        */}
      {/* =================================================================== */}
      {activeChapterId === 'aula00-cap-5' && (
        <article className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED]">
              Capítulo 5 de 7 · Mecânica +1 / −1 / 0, pegadinhas e gestão de risco
            </p>
            <h2 className="text-xl font-semibold">Conhecendo a Cebraspe na prática</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs sm:text-sm">
            <div className="rounded-2xl bg-[#D9F2E5]/55 dark:bg-[#183029]/75 border border-[#B5E2CC] dark:border-[#2A5344] p-4 space-y-1">
              <p className="font-semibold">Acerto: +1 ponto</p>
              <p className="text-[#4A5268] dark:text-[#C8CEE0]">
                Marque quando tiver base normativa, conceitual ou textual sólida.
              </p>
            </div>
            <div className="rounded-2xl bg-[#F8DFE7]/55 dark:bg-[#36202A]/75 border border-[#EABCCB] dark:border-[#5D3345] p-4 space-y-1">
              <p className="font-semibold">Erro: −1 ponto</p>
              <p className="text-[#4A5268] dark:text-[#C8CEE0]">
                Anula um acerto anterior. Chutar por impulso sem base é o erro mais caro da prova.
              </p>
            </div>
            <div className="rounded-2xl bg-[#DCEBFA]/55 dark:bg-[#1D2B3D]/75 border border-[#BDD9F4] dark:border-[#2B405A] p-4 space-y-1">
              <p className="font-semibold">Em branco: 0 pontos</p>
              <p className="text-[#4A5268] dark:text-[#C8CEE0]">
                Decisão madura quando a dúvida é real — preserva sua pontuação líquida acumulada.
              </p>
            </div>
          </div>

          {/* Interactive Try-It-Now Mini Simulator */}
          <div className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <Scale className="w-4 h-4 text-[#7B58AD] dark:text-[#C5AEED]" />
                  <span>Experimente agora · Mini-simulador Cebraspe (3 itens inaugurais)</span>
                </h3>
                <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                  Clique em Certo, Errado ou Em Branco para ver sua nota líquida ao vivo e a anatomia da pegadinha.
                </p>
              </div>
              <div className="font-mono text-xs tabular-nums px-3 py-1.5 rounded-xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044]">
                Saldo líquido: <strong>{cebraspeLiveStats.net >= 0 ? `+${cebraspeLiveStats.net}` : cebraspeLiveStats.net}</strong> ·{' '}
                {cebraspeLiveStats.correct}C / {cebraspeLiveStats.wrong}E / {cebraspeLiveStats.blank}B
              </div>
            </div>

            <div className="space-y-3">
              {INAUGURAL_CEBRASPE_EXAMPLES.map((item, idx) => {
                const choice = cebraspeChoices[item.id];
                const isCorrect = choice && choice !== 'EM_BRANCO' && choice === item.correctAnswer;
                const isWrong = choice && choice !== 'EM_BRANCO' && choice !== item.correctAnswer;
                return (
                  <div
                    key={item.id}
                    className="rounded-xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-4 space-y-3"
                  >
                    <div className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED]">
                      Exemplo 0{idx + 1} · {item.topic}
                    </div>
                    <p className="font-reading text-sm sm:text-base leading-relaxed">
                      {item.statement}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(['CERTO', 'ERRADO', 'EM_BRANCO'] as CebraspeAnswer[]).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setCebraspeChoices((prev) => ({ ...prev, [item.id]: opt }))
                          }
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                            choice === opt
                              ? 'bg-[#9674C4] text-white border-[#9674C4]'
                              : 'border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4]'
                          }`}
                        >
                          {opt === 'CERTO'
                            ? 'Certo'
                            : opt === 'ERRADO'
                            ? 'Errado'
                            : 'Deixar em branco (0)'}
                        </button>
                      ))}
                    </div>

                    {choice && (
                      <div
                        className={`rounded-xl p-3.5 text-xs leading-relaxed border space-y-1 ${
                          choice === 'EM_BRANCO'
                            ? 'bg-[#DCEBFA]/50 dark:bg-[#1D2B3D]/70 border-[#BDD9F4] dark:border-[#2B405A]'
                            : isCorrect
                            ? 'bg-[#D9F2E5]/55 dark:bg-[#183029]/75 border-[#B5E2CC] dark:border-[#2A5344]'
                            : 'bg-[#F8DFE7]/55 dark:bg-[#36202A]/75 border-[#EABCCB] dark:border-[#5D3345]'
                        }`}
                      >
                        <p className="font-semibold">
                          {choice === 'EM_BRANCO'
                            ? `Você optou por proteger a nota (0 pts) · Gabarito: ${item.correctAnswer}`
                            : isCorrect
                            ? `Acerto (+1 pt) · Gabarito: ${item.correctAnswer}`
                            : `Erro (−1 pt) · Gabarito: ${item.correctAnswer}`}
                        </p>
                        <p className="text-[#4A5268] dark:text-[#D5D9E6]">
                          <strong>Padrão da banca:</strong> {item.trapType}
                        </p>
                        <p>{item.explanation}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-5 space-y-2 text-xs sm:text-sm">
            <h3 className="font-semibold text-sm">Checklist de ouro para provas Cebraspe</h3>
            <ul className="space-y-1.5 text-[#4A5268] dark:text-[#C8CEE0]">
              <li>• <strong>Leitura precisa:</strong> sublinhe mentalmente verbos, prazos, quóruns e palavras absolutas (<em>sempre, nunca, somente, exclusivamente</em>).</li>
              <li>• <strong>Gestão do tempo:</strong> evite travar mais de 90 segundos em um item; marque para revisão e avance.</li>
              <li>• <strong>Aprender com os erros:</strong> no Câmara Quest, cada item errado vai ao Caderno de Erros para análise de causa-raiz e 4 acertos consecutivos.</li>
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleGoToChapter('aula00-cap-4')}
              className="px-4 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] text-xs font-medium"
            >
              ← Capítulo anterior
            </button>
            <button
              type="button"
              onClick={() => handleGoToChapter('aula00-cap-6', true)}
              className="px-5 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium inline-flex items-center gap-2"
            >
              <span>Concluir Capítulo 5 e Conhecer o Câmara Quest</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </article>
      )}

      {/* =================================================================== */}
      {/* CHAPTER 6: COMO ESTUDAR COM O CÂMARA QUEST (15-FEATURE TOUR)         */}
      {/* =================================================================== */}
      {activeChapterId === 'aula00-cap-6' && (
        <article className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED]">
              Capítulo 6 de 7 · Tutorial interativo dos 15 recursos da plataforma
            </p>
            <h2 className="text-xl font-semibold">Como estudar com o Câmara Quest</h2>
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
              Clique em qualquer botão abaixo para testar o recurso real agora mesmo e volte para a Aula 00 pelo menu lateral sempre que quiser.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {INAUGURAL_PLATFORM_TOUR.map((feat) => (
              <div
                key={feat.id}
                className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <h3 className="text-sm font-semibold">{feat.title}</h3>
                  <p className="text-xs leading-relaxed text-[#4A5268] dark:text-[#C8CEE0]">
                    {feat.summary}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (feat.openDemoLesson) {
                      openLesson('lesson-ri-01', 'teoria');
                    } else if (feat.openPomodoro) {
                      setPomodoroFullscreen(true);
                    } else if (feat.openFluctuateSample) {
                      askFluctuateFromSelection(
                        feat.openFluctuateSample,
                        'Aula 00 · Tutorial do Fluctuate'
                      );
                    } else if (feat.targetSection) {
                      setActiveSection(feat.targetSection);
                    }
                  }}
                  className="self-start px-3 py-1.5 rounded-xl bg-white dark:bg-[#1A1C28] border border-[#D5C3F0] dark:border-[#49376B] text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED] hover:bg-[#E9DFF8]/45 inline-flex items-center gap-1.5"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>{feat.actionLabel}</span>
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleGoToChapter('aula00-cap-5')}
              className="px-4 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] text-xs font-medium"
            >
              ← Capítulo anterior
            </button>
            <button
              type="button"
              onClick={() => handleGoToChapter('aula00-cap-7', true)}
              className="px-5 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-sm font-medium inline-flex items-center gap-2"
            >
              <span>Concluir Capítulo 6 e Ir para Meu primeiro desafio</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </article>
      )}

      {/* =================================================================== */}
      {/* CHAPTER 7: MEU PRIMEIRO DESAFIO (10-Q QUIZ + MINI DECK + +100 XP)    */}
      {/* =================================================================== */}
      {activeChapterId === 'aula00-cap-7' && (
        <div className="space-y-6">
          {/* Mini Flashcard Warm-up */}
          <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#7B58AD] dark:text-[#C5AEED]" />
                  <span>Mini-baralho inaugural ({miniCardIdx + 1}/{INAUGURAL_MINI_FLASHCARDS.length})</span>
                </h2>
                <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                  Revise rapidamente os 6 marcos essenciais da Aula 00 antes de responder ao desafio.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#697386] dark:text-[#A1A8BD]">
                {inauguralLesson.flashcardsReviewedIds.length}/{INAUGURAL_MINI_FLASHCARDS.length} revisados
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setMiniCardFlipped((f) => !f);
                recordInauguralFlashcardReview(activeMiniCard.id);
              }}
              className="w-full text-left rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-6 min-h-[130px] flex flex-col justify-between gap-3 hover:border-[#9674C4] transition-colors"
            >
              <span className="text-[11px] font-medium text-[#7B58AD] dark:text-[#C5AEED]">
                {miniCardFlipped ? 'Verso · Resposta verificada' : 'Frente · Clique para virar'}
              </span>
              <p className="font-reading text-base leading-relaxed">
                {miniCardFlipped ? activeMiniCard.back : activeMiniCard.front}
              </p>
            </button>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setMiniCardFlipped(false);
                  setMiniCardIdx((i) =>
                    i === 0 ? INAUGURAL_MINI_FLASHCARDS.length - 1 : i - 1
                  );
                }}
                className="px-3 py-1.5 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] text-xs font-medium"
              >
                ← Cartão anterior
              </button>
              <button
                type="button"
                onClick={() => {
                  setMiniCardFlipped(false);
                  setMiniCardIdx((i) => (i + 1) % INAUGURAL_MINI_FLASHCARDS.length);
                }}
                className="px-3 py-1.5 rounded-xl bg-[#E9DFF8] dark:bg-[#2D2340] text-xs font-medium text-[#4C3575] dark:text-[#D5C3F5]"
              >
                Próximo cartão →
              </button>
            </div>
          </section>

          {/* 10-Question First Challenge */}
          <section className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#7B58AD] dark:text-[#C5AEED]">
                  Capítulo 7 de 7 · Desafio inaugural (excluído das estatísticas oficiais de prontidão)
                </p>
                <h2 className="text-xl font-semibold">Meu primeiro desafio (10 questões)</h2>
              </div>
              <span className="font-mono text-xs tabular-nums px-3 py-1.5 rounded-xl bg-[#F3F4F9] dark:bg-[#222536]">
                Respondidas: {answeredChallengeCount}/{INAUGURAL_CHALLENGE_QUESTIONS.length}
              </span>
            </div>

            {inauguralLesson.achievementUnlockedAt && (
              <div className="rounded-2xl bg-[#D9F2E5]/70 dark:bg-[#183029] border border-[#B2E1CA] dark:border-[#2A5344] p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#2E855E] text-white flex items-center justify-center shrink-0">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#184E35] dark:text-[#B9F0D3]">
                      Conquista desbloqueada: Minha jornada começou · +100 XP
                    </p>
                    <p className="text-xs text-[#246648] dark:text-[#9CE0BE]">
                      Excelente início, {state.settings.studentName}! Você concluiu a Aula 00 e já conhece sua carreira, o concurso e toda a sua plataforma.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('jornada')}
                  className="px-4 py-2 rounded-xl bg-[#2E855E] text-white text-xs font-medium whitespace-nowrap"
                >
                  Ir para Minha jornada →
                </button>
              </div>
            )}

            <div className="space-y-4">
              {INAUGURAL_CHALLENGE_QUESTIONS.map((q) => {
                const selected = challengeAnswers[q.id];
                const isCorrect = selected === q.correctOptionId;
                return (
                  <div
                    key={q.id}
                    className="rounded-2xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-4 sm:p-5 space-y-3"
                  >
                    <p className="text-sm font-semibold leading-snug">{q.question}</p>
                    <div className="space-y-2">
                      {q.options.map((opt) => {
                        const chosen = selected === opt.id;
                        const showState = Boolean(selected);
                        const isRightOpt = opt.id === q.correctOptionId;
                        let style =
                          'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4]';
                        if (showState && isRightOpt) {
                          style =
                            'bg-[#D9F2E5]/70 dark:bg-[#183029] border-[#6BC49B] dark:border-[#2E7A58] text-[#174A32] dark:text-[#C5F4DC]';
                        } else if (showState && chosen && !isRightOpt) {
                          style =
                            'bg-[#F8DFE7]/70 dark:bg-[#36202A] border-[#E08AA5] dark:border-[#7B354D] text-[#7D2440] dark:text-[#F6B8CA]';
                        }
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              const next = { ...challengeAnswers, [q.id]: opt.id };
                              setChallengeAnswers(next);
                              saveInauguralChallengeDraft(next);
                            }}
                            className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors ${style}`}
                          >
                            <span className="font-mono font-semibold mr-2 uppercase">
                              {opt.id})
                            </span>
                            {opt.text}
                          </button>
                        );
                      })}
                    </div>

                    {selected && (
                      <p
                        className={`text-xs leading-relaxed pt-1 ${
                          isCorrect
                            ? 'text-[#1E6A47] dark:text-[#98DFBC]'
                            : 'text-[#8B2C4A] dark:text-[#F4B1C4]'
                        }`}
                      >
                        <strong>{isCorrect ? 'Correto! ' : 'Atenção: '}</strong>
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#E5E7F0] dark:border-[#2C3044] flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                {challengeSubmitted ? (
                  <span>
                    Resultado inaugural: <strong>{challengeScore}/{INAUGURAL_CHALLENGE_QUESTIONS.length}</strong> acertos · Separado das estatísticas oficiais do concurso.
                  </span>
                ) : (
                  <span>
                    Responda às 10 questões para finalizar a Aula 00 e receber a conquista <strong>Minha jornada começou (+100 XP)</strong>.
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={answeredChallengeCount < INAUGURAL_CHALLENGE_QUESTIONS.length}
                onClick={handleFinishChallenge}
                className="px-5 py-2.5 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] disabled:opacity-45 text-white text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Award className="w-4 h-4" />
                <span>
                  {inauguralLesson.achievementUnlockedAt
                    ? 'Atualizar resultado inaugural'
                    : 'Concluir Aula 00 e receber +100 XP'}
                </span>
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
