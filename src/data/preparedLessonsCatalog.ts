import type {
  Flashcard,
  Lesson,
  LessonChapter,
  Question,
  StudyAppState,
} from '../types/study';

interface CompactChapterSpec {
  id: string;
  number: string;
  title: string;
  estimatedMinutes: number;
  summaryLead: string;
  paragraphs: string[];
  strategicHighlights: string[];
  takeaways: string[];
  watchout: string;
  memorize: { title: string; content: string };
  naoConfunda: { title: string; content: string };
  comoCai: { title: string; content: string };
  example: { title: string; scenario: string; analysis: string };
  table?: { title: string; headers: string[]; rows: string[][] };
  legalReferences?: string[];
}

interface CompactLessonSpec {
  id: string;
  subjectId: string;
  moduleTitle: string;
  order: number;
  title: string;
  subtitle: string;
  prerequisiteLessonId?: string;
  sourceReference: string;
  estimatedMinutes: number;
  summary: string;
  objectives: string[];
  examStrategy: string;
  keyTopics: string[];
  glossary: Array<{ term: string; definition: string }>;
  mindMapCentral: string;
  mindMapBranches: Array<{ label: string; children: string[] }>;
  chapters: CompactChapterSpec[];
  activeRecall: Array<{ prompt: string; expectedKeyPoints: string[] }>;
  turboReview: string[];
  questions: Array<{
    statement: string;
    correctAnswer: 'CERTO' | 'ERRADO';
    explanation: string;
    legalBasis: string;
    topic: string;
    difficulty: 'basico' | 'intermediario' | 'avancado';
  }>;
  flashcards: Array<{
    front: string;
    back: string;
    hint?: string;
    tags: string[];
  }>;
}

function buildPreparedChapter(spec: CompactChapterSpec): LessonChapter {
  return {
    id: spec.id,
    number: spec.number,
    title: spec.title,
    estimatedMinutes: spec.estimatedMinutes,
    didacticRewriteVersion: 2,
    didacticSummaryLead: spec.summaryLead,
    didacticTakeaways: spec.takeaways,
    didacticWatchout: spec.watchout,
    paragraphs: spec.paragraphs,
    strategicHighlights: spec.strategicHighlights,
    pedagogicalBlocks: [
      {
        id: `${spec.id}-mem`,
        type: 'memorize',
        title: spec.memorize.title,
        content: spec.memorize.content,
      },
      {
        id: `${spec.id}-nc`,
        type: 'nao_confunda',
        title: spec.naoConfunda.title,
        content: spec.naoConfunda.content,
      },
      {
        id: `${spec.id}-cc`,
        type: 'como_cai',
        title: spec.comoCai.title,
        content: spec.comoCai.content,
      },
    ],
    comparativeTable: spec.table,
    expandableExamples: [
      {
        id: `${spec.id}-ex`,
        title: spec.example.title,
        scenario: spec.example.scenario,
        analysis: spec.example.analysis,
      },
    ],
    legalReferences: spec.legalReferences,
  };
}

const PREPARED_LESSON_SPECS: CompactLessonSpec[] = [
  // 1. 01. Regimento Interno — Aula 02
  {
    id: 'lesson-ri-02',
    subjectId: 'regimento-interno',
    moduleTitle: 'Módulo 01 · Estrutura e Dinâmica Parlamentar',
    order: 2,
    title: 'Sessões da Câmara, Ordem do Dia e Regimes de Tramitação',
    subtitle:
      'Entenda sem enrolação os tipos de sessão plenária, os quóruns de abertura e votação e como funcionam os regimes de urgência no RICD.',
    prerequisiteLessonId: 'lesson-ri-01',
    sourceReference: 'RICD (Resolução nº 17/1989) · Prof. Caio Mendes',
    estimatedMinutes: 45,
    summary:
      'Aqui você vai dominar a rotina real do Plenário da Câmara: quais sessões existem, quando se pode votar, quantos deputados precisam estar presentes e qual a diferença entre tramitação ordinária, prioridade e urgência.',
    objectives: [
      'Diferenciar sessões deliberativas, não deliberativas (debates) e solenes.',
      'Cravar o quórum de abertura da sessão versus o quórum de deliberação na Ordem do Dia.',
      'Separar tramitação ordinária, prioridade e urgência (inclusive urgência urgentíssima do art. 155).',
    ],
    examStrategy:
      'O Cebraspe adora misturar quórum de abertura (1/10 = 52 deputados) com quórum de votação na Ordem do Dia (maioria absoluta = 257 deputados). Guarde essa dupla como ouro.',
    keyTopics: [
      'Tipos de Sessões da Câmara',
      'Quórum de Abertura × Quórum de Votação',
      'Fases da Sessão (Pequeno/Grande Expediente e Ordem do Dia)',
      'Regimes de Tramitação: Ordinária, Prioridade e Urgência',
    ],
    glossary: [
      {
        term: 'Ordem do Dia',
        definition:
          'Parte central da sessão deliberativa reservada à discussão e votação das proposições incluídas na pauta.',
      },
      {
        term: 'Quórum de Abertura',
        definition:
          'Número mínimo de 1/10 dos deputados (52 parlamentares) exigido para abrir uma sessão plenária.',
      },
      {
        term: 'Urgência Urgentíssima (Art. 155)',
        definition:
          'Requerimento apoiado por maioria absoluta dos deputados (ou líderes que a representem) para levar um projeto direto ao Plenário, dispensando prazos e pareceres prévios escritos.',
      },
    ],
    mindMapCentral: 'Sessões e Tramitação no RICD',
    mindMapBranches: [
      {
        label: 'Tipos de Sessão',
        children: [
          'Deliberativas (ordinárias e extraordinárias): há votação',
          'Não deliberativas (debates): discursos sem votação',
          'Solenes: homenagens e comemorações',
        ],
      },
      {
        label: 'Quóruns-Chave',
        children: [
          'Abrir sessão: 1/10 (52 deputados)',
          'Votar na Ordem do Dia: maioria absoluta (257)',
          'Aprovação regra geral: maioria simples dos presentes',
        ],
      },
      {
        label: 'Regimes de Tramitação',
        children: [
          'Ordinária: fila padrão nas comissões',
          'Prioridade: preferência sobre ordinária',
          'Urgência: dispensa interstícios e agiliza pauta',
        ],
      },
    ],
    chapters: [
      {
        id: 'ch-ri-02-1',
        number: 'Capítulo 1',
        title: 'Tipos de Sessão e o Mapa de Quóruns da Câmara',
        estimatedMinutes: 15,
        summaryLead:
          'Pense no Plenário como um teatro com três tipos de programação: dia de decisão (deliberativa), dia de microfone aberto (não deliberativa) e dia de festa/homenagem (solene).',
        paragraphs: [
          'Vamos direto ao ponto: no **Regimento Interno da Câmara (RICD)**, nem toda sessão serve para votar projeto de lei. As **sessões deliberativas** (ordinárias ou extraordinárias) são aquelas com **Ordem do Dia**, ou seja, feitas para discutir e votar proposições.',
          'Já as **sessões não deliberativas** (também chamadas de sessões de debates) existem para pronunciamentos, comunicações de lideranças e debates temáticos — nelas **não há votação de projetos**. Por fim, as **sessões solenes** servem para grandes homenagens e datas comemorativas, podendo ser abertas com qualquer número de presentes.',
          'Agora anote o número que derruba metade dos candidatos: para **abrir** uma sessão deliberativa ou de debates, basta a presença de **1/10 dos membros da Câmara** (52 deputados). Porém, para **votar** qualquer matéria na Ordem do Dia, a Constituição e o RICD exigem a presença da **maioria absoluta** (257 deputados).',
        ],
        strategicHighlights: [
          'Abrir sessão = 1/10 dos deputados (52).',
          'Votar na Ordem do Dia = maioria absoluta presente (257).',
          'Sessão solene = abre com qualquer número de parlamentares.',
        ],
        takeaways: [
          'Deliberativa vota; Não deliberativa debate; Solene homenageia.',
          'Abrir (1/10) é diferente de votar (maioria absoluta presente).',
          'Com 257 presentes, a aprovação ordinária ocorre por maioria simples (maioria dos presentes).',
        ],
        watchout:
          'O Cebraspe afirma que "basta 1/10 dos deputados presentes para iniciar a votação na Ordem do Dia". ERRADO! 1/10 só abre a sessão; votação exige maioria absoluta presente.',
        memorize: {
          title: 'Regra 52 × 257',
          content:
            '52 deputados (1/10) abrem a porta do Plenário. 257 deputados (maioria absoluta) ligam o painel de votação na Ordem do Dia.',
        },
        naoConfunda: {
          title: 'Quórum de Presença × Quórum de Aprovação',
          content:
            'Para lei ordinária, exige-se maioria absoluta de PRESENÇA (257), mas a APROVAÇÃO é por maioria simples (mais da metade dos presentes). Já lei complementar exige maioria absoluta de VOTOS favoráveis (257 "Sim").',
        },
        comoCai: {
          title: 'Troca de sessão solene com extraordinária',
          content:
            'A banca diz que sessões solenes exigem quórum de 1/10 para abertura. Falso: sessão solene abre com qualquer número e não tem votação.',
        },
        example: {
          title: 'Exemplo prático de painel no Plenário',
          scenario:
            'Às 14h, há 70 deputados no Plenário. O Presidente abre a sessão deliberativa e tenta colocar um Projeto de Lei Ordinária em votação imediata.',
          analysis:
            'A abertura da sessão é válida (70 >= 52). Porém, a votação NÃO pode acontecer porque faltam deputados para atingir o quórum constitucional de presença (257).',
        },
        table: {
          title: 'Resumo Relâmpago · Sessões da Câmara',
          headers: ['Tipo de Sessão', 'Quórum de Abertura', 'Tem Votação?', 'Finalidade'],
          rows: [
            ['Deliberativa (Ord./Extra)', '1/10 (52)', 'Sim (com 257 presentes)', 'Discutir e votar proposições'],
            ['Não Deliberativa', '1/10 (52)', 'Não', 'Discursos, debates e comunicações'],
            ['Solene', 'Qualquer número', 'Não', 'Homenagens e comemorações'],
          ],
        },
        legalReferences: ['RICD, arts. 65 a 79', 'CF/88, art. 47'],
      },
      {
        id: 'ch-ri-02-2',
        number: 'Capítulo 2',
        title: 'Regimes de Tramitação: Ordinária, Prioridade e Urgência',
        estimatedMinutes: 15,
        summaryLead:
          'Imagine o aeroporto da Câmara: tramitação ordinária é a fila comum, prioridade é o embarque preferencial e urgência é o corredor expresso direto para o Plenário.',
        paragraphs: [
          'Todo projeto que entra na Câmara recebe uma "velocidade" de tramitação. Na **tramitação ordinária**, a proposição segue o ritmo padrão pelas comissões temáticas e cumpre todos os prazos regimentais normais.',
          'A **tramitação em prioridade** coloca o projeto à frente dos projetos ordinários na pauta — é o caso, por exemplo, de projetos de iniciativa do Poder Executivo, do Judiciário ou do Ministério Público (quando não estiverem em urgência).',
          'Já o **regime de urgência** dispensa exigências, interstícios e formalidades regimentais para acelerar a votação em Plenário. Mas atenção: mesmo na urgência, **jamais** se dispensam a publicação/distribuição em avulsos, os pareceres das comissões (que podem ser dados oralmente em Plenário) e o quórum legal de votação!',
        ],
        strategicHighlights: [
          'Urgência dispensa prazos e interstícios, mas NUNCA dispensa quórum, parecer ou publicação.',
          'Na urgência, o relator pode ler o parecer oralmente em Plenário.',
          'Art. 155 (urgência urgentíssima): exige maioria absoluta ou líderes que a representem.',
        ],
        takeaways: [
          'Escala de velocidade: Ordinária < Prioridade < Urgência.',
          'Proibições na urgência: não dispensa quórum, parecer nem publicação.',
          'Projetos de código e emendas constitucionais têm ritos próprios e não entram na urgência comum.',
        ],
        watchout:
          'Se o Cebraspe afirmar que "o regime de urgência dispensa o parecer das comissões e reduz o quórum de aprovação", marque ERRADO sem pensar duas vezes!',
        memorize: {
          title: 'Os 3 Intocáveis da Urgência (P-P-Q)',
          content:
            'Mesmo na urgência máxima, a Câmara NUNCA dispensa: Publicação/avulsos, Parecer (ainda que oral em Plenário) e Quórum legal.',
        },
        naoConfunda: {
          title: 'Urgência Constitucional (Art. 64 CF) × Urgência Regimental (RICD)',
          content:
            'A urgência constitucional é pedida pelo Presidente da República em projetos de sua iniciativa (45 dias na Câmara + 45 no Senado, trancando a pauta se vencer). A urgência regimental é aprovada pelo próprio Plenário da Câmara por requerimento.',
        },
        comoCai: {
          title: 'Pegadinha do parecer dispensado',
          content:
            'A banca escreve: "Aprovada a urgência, dispensa-se o parecer das comissões". Errado! O parecer continua obrigatório, só que pode ser proferido em Plenário.',
        },
        example: {
          title: 'Cobertura jornalística de urgência no art. 155',
          scenario:
            'Líderes que representam 310 deputados assinam requerimento do art. 155 para votar hoje um projeto sobre transparência digital.',
          analysis:
            'Atingiu maioria absoluta (310 >= 257). Se aprovado pelo Plenário, o projeto entra imediatamente na Ordem do Dia, mas ainda precisará de relator designado em Plenário para dar o parecer antes dos votos.',
        },
        legalReferences: ['RICD, arts. 151 a 158', 'CF/88, art. 64, §§ 1º e 2º'],
      },
      {
        id: 'ch-ri-02-3',
        number: 'Capítulo 3',
        title: 'Ordem do Dia, Interstício e Pauta na Prática Jornalística',
        estimatedMinutes: 15,
        summaryLead:
          'Entenda a sequência dentro da Ordem do Dia — quem passa na frente na hora de votar e por que a pauta às vezes "tranca".',
        paragraphs: [
          'Dentro da **Ordem do Dia**, as matérias não são votadas em ordem aleatória. Primeiro vêm as proposições em **regime de urgência** (começando pelas que trancam a pauta, como Medidas Provisórias com prazo vencido), depois as em **prioridade** e, por último, as de **tramitação ordinária**.',
          'Outro conceito querido pelo Cebraspe é o **interstício**: o intervalo mínimo de tempo entre a distribuição dos avulsos (publicação oficial do texto e parecer) e a inclusão da matéria na Ordem do Dia, justamente para que os deputados e a imprensa conheçam o texto antes de votar.',
          'Para você, futuro **Jornalista Legislativo**, dominar essa fila explica imediatamente por que uma MP com mais de 45 dias paralisa as votações ordinárias e como o Presidente da Câmara organiza a pauta ouvindo o Colégio de Líderes.',
        ],
        strategicHighlights: [
          'Fila da Ordem do Dia: Urgência → Prioridade → Ordinária.',
          'Interstício = prazo mínimo entre publicação em avulsos e votação.',
          'MPs vencidas (>45 dias) sobrestam (trancam) as deliberações ordinárias.',
        ],
        takeaways: [
          'A Ordem do Dia obedece estritamente à hierarquia dos regimes.',
          'Interstício garante transparência e tempo de leitura prévia (pode ser dispensado em urgência).',
          'O Presidente da Câmara organiza a pauta, ouvido o Colégio de Líderes.',
        ],
        watchout:
          'Atenção: o sobrestamento (trancamento) por Medida Provisória atinge projetos de lei ordinária, mas NÃO impede a votação de PECs nem de leis complementares (entendimento consolidado do STF adotado na Câmara).',
        memorize: {
          title: 'Hierarquia da Pauta',
          content:
            '1º Urgência (MPs/urgência constitucional/regimental) → 2º Prioridade → 3º Ordinária.',
        },
        naoConfunda: {
          title: 'Avulso × Diário da Câmara',
          content:
            'Avulso é o documento eletrônico/impresso específico da proposição com seus pareceres e emendas distribuído aos deputados antes da votação.',
        },
        comoCai: {
          title: 'Quem organiza a Ordem do Dia?',
          content:
            'A organização da Ordem do Dia compete ao Presidente da Câmara (ouvido o Colégio de Líderes), e não exclusivamente à CCJC ou ao Senado.',
        },
        example: {
          title: 'Trancamento de pauta por MP',
          scenario:
            'Uma Medida Provisória completa 46 dias sem votação na Câmara, mas há uma PEC agendada para o mesmo dia.',
          analysis:
            'A MP tranca projetos de lei ordinária sobre matérias passíveis de MP, mas a PEC pode ser votada normalmente.',
        },
        legalReferences: ['RICD, arts. 83, 150 e 159', 'CF/88, art. 62, § 6º'],
      },
    ],
    activeRecall: [
      {
        prompt:
          'Qual é a diferença prática entre o quórum de abertura de uma sessão deliberativa e o quórum necessário para votar na Ordem do Dia?',
        expectedKeyPoints: [
          'Abertura exige 1/10 dos deputados (52).',
          'Votação na Ordem do Dia exige presença da maioria absoluta (257).',
        ],
      },
      {
        prompt:
          'Quais são os três elementos que o regime de urgência NUNCA pode dispensar na Câmara?',
        expectedKeyPoints: [
          'Publicação/distribuição em avulsos.',
          'Parecer das comissões (ainda que oral em Plenário).',
          'Quórum legal de votação.',
        ],
      },
    ],
    turboReview: [
      'Sessões: Deliberativa (vota), Não deliberativa (debate), Solene (homenagem, abre com qualquer número).',
      'Quóruns: 1/10 (52) abre a sessão; maioria absoluta (257) vota na Ordem do Dia.',
      'Urgência dispensa interstícios/prazos, mas JAMAIS dispensa publicação, parecer ou quórum.',
      'Ordem da fila: Urgência → Prioridade → Ordinária.',
    ],
    questions: [
      {
        statement:
          'Na Câmara dos Deputados, o quórum de um décimo dos membros é suficiente tanto para a abertura da sessão deliberativa quanto para o início das votações na Ordem do Dia.',
        correctAnswer: 'ERRADO',
        explanation:
          'Um décimo (52 deputados) basta apenas para abrir a sessão. Para iniciar deliberações/votações na Ordem do Dia exige-se a presença da maioria absoluta (257 deputados).',
        legalBasis: 'RICD, art. 79 e CF/88, art. 47',
        topic: 'Quóruns de Sessão',
        difficulty: 'basico',
      },
      {
        statement:
          'A aprovação do regime de urgência no Regimento Interno da Câmara dispensa interstícios e formalidades regimentais, mas não dispensa o parecer das comissões nem o quórum legal de deliberação.',
        correctAnswer: 'CERTO',
        explanation:
          'Exatamente! O regime de urgência acelera a tramitação (permitindo até parecer oral em Plenário), mas nunca dispensa publicação, parecer ou quórum legal.',
        legalBasis: 'RICD, art. 152',
        topic: 'Regime de Urgência',
        difficulty: 'intermediario',
      },
      {
        statement:
          'As sessões solenes da Câmara dos Deputados destinam-se a grandes comemorações ou homenagens especiais e podem ser abertas com qualquer número de parlamentares.',
        correctAnswer: 'CERTO',
        explanation:
          'Sessões solenes não possuem Ordem do Dia deliberativa e podem ser instaladas independentemente do quórum de 1/10.',
        legalBasis: 'RICD, arts. 65 e 68',
        topic: 'Tipos de Sessão',
        difficulty: 'basico',
      },
    ],
    flashcards: [
      {
        front: 'Qual o quórum para ABRIR sessão deliberativa e qual o quórum para VOTAR na Ordem do Dia?',
        back: 'Abrir: 1/10 (52 deputados). Votar: maioria absoluta presente (257 deputados).',
        tags: ['RICD', 'Quorum'],
      },
      {
        front: 'O que o regime de urgência NUNCA pode dispensar (macete P-P-Q)?',
        back: 'Publicação/avulsos, Parecer das comissões (pode ser oral em Plenário) e Quórum legal.',
        tags: ['RICD', 'Urgencia'],
      },
      {
        front: 'Qual é o quórum exigido para requerimento de urgência urgentíssima do art. 155 do RICD?',
        back: 'Maioria absoluta dos membros da Câmara (257 deputados) ou líderes que representem esse número.',
        tags: ['RICD', 'Art155'],
      },
    ],
  },

  // 2. 01. Regimento Interno — Aula 03
  {
    id: 'lesson-ri-03',
    subjectId: 'regimento-interno',
    moduleTitle: 'Módulo 02 · Deliberações e Votações',
    order: 3,
    title: 'Processos de Votação, Destaques e Questões de Ordem',
    subtitle:
      'Domine votação simbólica, nominal e secreta, os tipos de destaque no Plenário e quando cabe Questão de Ordem.',
    prerequisiteLessonId: 'lesson-ri-02',
    sourceReference: 'RICD (Resolução nº 17/1989) · Prof. Caio Mendes',
    estimatedMinutes: 45,
    summary:
      'Você vai aprender como a Câmara vota na prática (simbólica, nominal e secreta), como funcionam os destaques que fatiaram um projeto em Plenário e para que serve uma Questão de Ordem.',
    objectives: [
      'Identificar quando a votação é simbólica (regra geral), nominal ou secreta.',
      'Diferenciar Destaque para Votação em Separado (DVS) de Destaque de Emenda ou Supressivo.',
      'Compreender o conceito e o prazo da Questão de Ordem (3 minutos) e seu recurso.',
    ],
    examStrategy:
      'Memorize que a votação simbólica é a REGRA GERAL e que a verificação de votação exige pedido de líder ou de 6% dos deputados (31 deputados) — o Cebraspe ama testar esse percentual.',
    keyTopics: [
      'Processos de Votação: Simbólico, Nominal e Secreto',
      'Verificação de Votação (6% ou líder)',
      'Destaques em Plenário (DVS e Bancadas)',
      'Questão de Ordem e Recurso ao Plenário',
    ],
    glossary: [
      {
        term: 'Votação Simbólica',
        definition:
          'Processo padrão pelo qual o Presidente convida os deputados favoráveis a permanecerem como estão; só se conta voto nominal se houver pedido de verificação.',
      },
      {
        term: 'Destaque (DVS)',
        definition:
          'Requerimento que separa parte de um texto ou uma emenda específica para votação isolada após a aprovação do texto-base.',
      },
      {
        term: 'Questão de Ordem',
        definition:
          'Dúvida levantada em Plenário exclusivamente sobre a interpretação ou aplicação do Regimento Interno (ou da Constituição no rito).',
      },
    ],
    mindMapCentral: 'Votações, Destaques e Ordem',
    mindMapBranches: [
      {
        label: 'Processos de Votação',
        children: [
          'Ostensivos: Simbólica (regra) e Nominal (painel eletrônico)',
          'Sigiloso: Secreto (apenas hipóteses expressas)',
          'Verificação: 6% dos deputados ou líder',
        ],
      },
      {
        label: 'Destaques',
        children: [
          'Primeiro vota-se o texto-base (ressalvados os destaques)',
          'Depois votam-se os destaques (DVS / emendas)',
          'Cotas de destaques de bancada dependem do tamanho do partido',
        ],
      },
      {
        label: 'Questão de Ordem',
        children: [
          'Sobre interpretação do RICD (não sobre mérito político)',
          'Prazo de 3 minutos para formular',
          'Decidida pelo Presidente; cabe recurso ao Plenário (ouvida a CCJC)',
        ],
      },
    ],
    chapters: [
      {
        id: 'ch-ri-03-1',
        number: 'Capítulo 1',
        title: 'Votação Simbólica, Nominal e Secreta (Sem Pegadinha)',
        estimatedMinutes: 15,
        summaryLead:
          'Na Câmara, a regra é votar de forma rápida e aberta (simbólica). Só vai para o painel nominal quando a lei exige quórum qualificado ou quando alguém pede verificação.',
        paragraphs: [
          'Os processos de votação na Câmara dividem-se em **ostensivos** (abertos) e **secreto**. Nos ostensivos, temos a **votação simbólica** — que é a **regra geral** — e a **votação nominal**, registrada no painel eletrônico com o nome e o voto de cada deputado.',
          'Quando a votação nominal é obrigatória? Sempre que a matéria exigir **quórum qualificado** (como PEC — 3/5 — ou Lei Complementar — maioria absoluta), ou quando houver **pedido de verificação de votação** logo após uma votação simbólica, apoiado por **6% dos membros da Casa** ou por líder que represente esse número.',
          'E a **votação secreta**? Hoje é raríssima! Só ocorre nos casos expressamente previstos na Constituição e no Regimento (como eleição da Mesa Diretora). Para cassação de mandato e apreciação de veto presidencial, a Constituição determinou **voto aberto**.',
        ],
        strategicHighlights: [
          'Regra geral na Câmara = votação ostensiva simbólica.',
          'Verificação de votação simbólica exige 6% dos deputados (ou líderes).',
          'Cassação de mandato e apreciação de veto hoje têm voto ABERTO.',
        ],
        takeaways: [
          'Ostensivo = Simbólica (padrão) ou Nominal (painel).',
          'PEC e Lei Complementar exigem votação nominal obrigatória.',
          'Voto secreto é exceção estrita (ex.: eleição da Mesa).',
        ],
        watchout:
          'Pegadinha clássica: o Cebraspe ainda cobra se a perda de mandato de deputado por quebra de decoro ocorre por voto secreto. ERRADO! Desde a EC 76/2013, o voto é ABERTO e por maioria absoluta.',
        memorize: {
          title: 'Escada da Transparência',
          content:
            'Simbólica (regra geral) → Nominal (PEC, LC ou pedido de 6%) → Secreta (só exceção expressa, como eleição da Mesa).',
        },
        naoConfunda: {
          title: 'Votação Simbólica × Votação Secreta',
          content:
            'Na simbólica, o voto NÃO é secreto — ele é ostensivo (público), apenas não é registrado individualmente no painel porque há consenso ou maioria visual evidente.',
        },
        comoCai: {
          title: 'Percentual para verificação de votação',
          content:
            'Cuidado: para abrir sessão é 1/10 (10%); para pedir verificação de votação simbólica é 6% dos membros da Câmara (ou líder que represente 6%).',
        },
        example: {
          title: 'Pedido de verificação no Plenário',
          scenario:
            'O Presidente declara aprovado simbolicamente um projeto de lei. Um deputado isolado grita pedindo verificação nominal.',
          analysis:
            'Um único deputado sem apoio de 6% (ou sem liderança que alcance 6%) não consegue forçar a verificação nominal; o requerimento só prospera com o apoiamento regimental.',
        },
        legalReferences: ['RICD, arts. 184 a 188', 'CF/88, art. 55, § 2º (EC 76/2013)'],
      },
      {
        id: 'ch-ri-03-2',
        number: 'Capítulo 2',
        title: 'Destaques: Como o Plenário Altera Pedaços de um Projeto',
        estimatedMinutes: 15,
        summaryLead:
          'Pense no texto-base como um contrato pronto e nos destaques como as cláusulas específicas que os partidos separam para tentar riscar ou trocar.',
        paragraphs: [
          'Quando você acompanha uma votação importante na TV Câmara, ouve sempre: *"Aprovado o texto-base, ressalvados os destaques"*. Isso significa que o Plenário aprovou o corpo principal do projeto, mas deixou separados alguns trechos ou emendas polêmicas para votar um por um.',
          'O **Destaque para Votação em Separado (DVS)** permite destacar um artigo, inciso ou expressão do texto principal para ver se ele permanece ou cai. Também existem destaques para aprovar uma **emenda rejeitada** ou dar preferência a um **substitutivo**.',
          'Para evitar obstrução infinita, o Regimento limita o número de **destaques de bancada** de acordo com o tamanho de cada partido ou bloco parlamentar. Conhecer esse mecanismo evita um erro jornalístico clássico: noticiar que "a lei foi definitivamente aprovada" antes de concluída a votação dos destaques!',
        ],
        strategicHighlights: [
          'Aprovar o texto-base NÃO encerra a votação se ainda houver destaques pendentes.',
          'Destaques de bancada têm cota proporcional ao tamanho do partido/bloco.',
          'DVS separa dispositivo específico para votação isolada.',
        ],
        takeaways: [
          'Fluxo real: Votação do texto-base → Votação dos destaques → Redação final.',
          'Destaque pode suprimir trecho do texto-base ou resgatar emenda.',
          'Jornalista só crava "aprovado na Câmara" após encerrados todos os destaques e a redação final.',
        ],
        watchout:
          'Se um destaque for aprovado para retirar um artigo central, o projeto muda completamente de sentido — nunca trate o texto-base como versão definitiva antes dos destaques.',
        memorize: {
          title: 'Três Etapas da Decisão em Plenário',
          content:
            '1) Texto-base (ressalvados destaques) → 2) Destaques (ajustes cirúrgicos) → 3) Redação Final.',
        },
        naoConfunda: {
          title: 'Destaque × Emenda de Plenário',
          content:
            'Emenda cria ou modifica texto durante a discussão. Destaque não inventa texto novo: ele apenas escolhe um trecho já existente ou uma emenda já apresentada para votação isolada.',
        },
        comoCai: {
          title: 'Ordem de votação',
          content:
            'A regra é votar o substitutivo ou texto-base primeiro (ressalvados os destaques) e, somente depois, apreciar cada destaque deferido.',
        },
        example: {
          title: 'Erro clássico de manchete na Câmara',
          scenario:
            'O Plenário aprova o texto-base da reforma tributária às 20h, mas ainda restam 8 destaques de bancada para votar.',
          analysis:
            'A manchete tecnicamente exata é "Câmara aprova texto-base; deputados ainda analisam destaques". Somente após votados os destaques o texto segue ao Senado.',
        },
        legalReferences: ['RICD, arts. 161 e 162'],
      },
      {
        id: 'ch-ri-03-3',
        number: 'Capítulo 3',
        title: 'Questão de Ordem: O VAR do Regimento Interno',
        estimatedMinutes: 15,
        summaryLead:
          'Questão de Ordem é o "VAR" da sessão: o deputado levanta a mão para apontar uma dúvida sobre as regras do jogo — nunca para fazer discurso político.',
        paragraphs: [
          'Toda dúvida sobre a **interpretação do Regimento Interno** (na sua prática ou relacionada com a Constituição) constitui **Questão de Ordem**. O deputado tem até **3 minutos** para formulá-la de forma objetiva, citando o artigo regimental pertinente.',
          'Quem decide a Questão de Ordem? O **Presidente da Câmara** (ou o Presidente da Comissão, se levantada lá). A decisão dele vale de imediato para não travar a sessão.',
          'E se o parlamentar não concordar com a decisão do Presidente? Ele pode apresentar **recurso ao Plenário**, que será submetido à **Comissão de Constituição e Justiça e de Cidadania (CCJC)** para parecer — e, em regra, o recurso **não tem efeito suspensivo** (a sessão continua seguindo a decisão do Presidente até o Plenário julgar).',
        ],
        strategicHighlights: [
          'Questão de Ordem trata EXCLUSIVAMENTE de dúvida sobre o Regimento/rito.',
          'Prazo para formular: até 3 minutos.',
          'Recurso contra decisão do Presidente vai ao Plenário (ouvida a CCJC) e em regra NÃO suspende a decisão.',
        ],
        takeaways: [
          'Decide de imediato: o Presidente da sessão.',
          'Recurso: para o Plenário, com parecer prévio da CCJC.',
          'Sem efeito suspensivo como regra geral (para não paralisar a Casa).',
        ],
        watchout:
          'O Cebraspe adora dizer que o recurso contra decisão de Questão de Ordem "suspende imediatamente a votação até o julgamento pela CCJC". ERRADO! Regra geral: sem efeito suspensivo.',
        memorize: {
          title: 'Fórmula da Questão de Ordem',
          content:
            'Dúvida de rito (3 min) → Presidente decide na hora → Recurso ao Plenário (ouvida a CCJC) SEM efeito suspensivo.',
        },
        naoConfunda: {
          title: 'Questão de Ordem × Reclamação',
          content:
            'Questão de Ordem discute dúvida de interpretação do Regimento. Reclamação cobra observância de norma expressa do Regimento ou funcionamento dos serviços da Casa.',
        },
        comoCai: {
          title: 'Quem dá parecer no recurso?',
          content:
            'Nos recursos sobre Questão de Ordem ao Plenário, o órgão ouvido previamente é a CCJC (Comissão de Constituição e Justiça e de Cidadania).',
        },
        example: {
          title: 'Questão de Ordem durante votação',
          scenario:
            'Um deputado levanta Questão de Ordem alegando que o projeto precisa de quórum de lei complementar. O Presidente indefere e mantém votação ordinária.',
          analysis:
            'O deputado pode recorrer ao Plenário (com parecer da CCJC), mas a decisão do Presidente prevalece imediatamente durante a sessão.',
        },
        legalReferences: ['RICD, arts. 95 e 96'],
      },
    ],
    activeRecall: [
      {
        prompt:
          'Qual é o processo de votação adotado como regra geral na Câmara e qual o requisito para pedir verificação de votação?',
        expectedKeyPoints: [
          'Regra geral: votação ostensiva simbólica.',
          'Verificação exige pedido de 6% dos deputados ou líder que represente esse percentual.',
        ],
      },
      {
        prompt:
          'O recurso contra a decisão do Presidente em Questão de Ordem tem efeito suspensivo? Qual comissão opina?',
        expectedKeyPoints: [
          'Em regra, NÃO tem efeito suspensivo.',
          'A CCJC é ouvida antes da deliberação do Plenário.',
        ],
      },
    ],
    turboReview: [
      'Votação padrão = ostensiva simbólica; verificação nominal exige 6% dos deputados ou líder.',
      'Cassação de mandato e veto presidencial = voto ABERTO.',
      'Destaque não cria texto novo; separa trecho/emenda para votação isolada após o texto-base.',
      'Questão de Ordem = dúvida sobre o RICD (3 min), decidida pelo Presidente; recurso ao Plenário (ouvida a CCJC) sem efeito suspensivo.',
    ],
    questions: [
      {
        statement:
          'Na Câmara dos Deputados, a votação simbólica possui natureza sigilosa, razão pela qual se dispensa a identificação dos parlamentares presentes em Plenário.',
        correctAnswer: 'ERRADO',
        explanation:
          'A votação simbólica tem natureza OSTENSIVA (pública), não sigilosa. Ela é a regra geral para deliberações comuns.',
        legalBasis: 'RICD, art. 184',
        topic: 'Processos de Votação',
        difficulty: 'basico',
      },
      {
        statement:
          'Da decisão do Presidente da Câmara em Questão de Ordem cabe recurso ao Plenário, ouvida a Comissão de Constituição e Justiça e de Cidadania, sem efeito suspensivo como regra.',
        correctAnswer: 'CERTO',
        explanation:
          'Correto! A decisão do Presidente vigora de imediato para não travar a sessão, cabendo recurso ao Plenário com oitiva da CCJC.',
        legalBasis: 'RICD, art. 95, § 8º',
        topic: 'Questão de Ordem',
        difficulty: 'intermediario',
      },
    ],
    flashcards: [
      {
        front: 'Qual o percentual mínimo para pedir verificação de votação simbólica no Plenário da Câmara?',
        back: '6% dos membros da Câmara (ou líder que represente esse percentual).',
        tags: ['RICD', 'Votacao'],
      },
      {
        front: 'Em Questão de Ordem, quem decide de imediato e quem dá parecer em caso de recurso ao Plenário?',
        back: 'O Presidente decide de imediato; no recurso ao Plenário, ouve-se a CCJC (sem efeito suspensivo em regra).',
        tags: ['RICD', 'QuestaoDeOrdem'],
      },
    ],
  },

  // 3. 02. Comunicação Social e Jornalismo — Aula 01
  {
    id: 'lesson-jor-01',
    subjectId: 'comunicacao-jornalismo',
    moduleTitle: 'Módulo 01 · Jornalismo Legislativo e Comunicação Pública',
    order: 1,
    title: 'Fundamentos da Comunicação Pública e Interesse Público',
    subtitle:
      'Domine o conceito de comunicação pública, jornalismo legislativo, teorias da notícia e ética profissional no padrão Cebraspe.',
    sourceReference: 'Teorias da Comunicação & Comunicação Pública · Prof. Caio Mendes',
    estimatedMinutes: 45,
    summary:
      'Esta é a base de toda a prova específica de Jornalismo da Câmara: separar comunicação pública de propaganda governamental, entender critérios de noticiabilidade e aplicar as teorias clássicas do jornalismo com precisão cirúrgica.',
    objectives: [
      'Distinguir comunicação pública, comunicação governamental e comunicação política.',
      'Aplicar os conceitos de gatekeeping, agendamento (agenda-setting), enquadramento (framing) e espiral do silêncio.',
      'Dominar critérios de noticiabilidade (valores-notícia) e deveres éticos do Código de Ética dos Jornalistas.',
    ],
    examStrategy:
      'O Cebraspe adora confundir comunicação pública com marketing de governo e misturar agenda-setting (O QUE pensar) com framing (COMO pensar). Separe esses pares e garanta pontos fáceis!',
    keyTopics: [
      'Comunicação Pública × Governamental × Política',
      'Princípio da Impessoalidade (CF/88, art. 37, § 1º)',
      'Teorias do Jornalismo: Gatekeeper, Agenda-Setting, Newsmaking e Framing',
      'Ética Jornalística, Sigilo da Fonte e Interesse Público',
    ],
    glossary: [
      {
        term: 'Comunicação Pública',
        definition:
          'Processo comunicativo voltado ao interesse público, à transparência, ao diálogo com a sociedade e ao exercício da cidadania — nunca à promoção pessoal de autoridades.',
      },
      {
        term: 'Agenda-Setting (Agendamento)',
        definition:
          'Teoria segundo a qual a mídia não diz necessariamente O QUE pensar, mas tem grande poder em definir SOBRE O QUE o público vai pensar e debater.',
      },
      {
        term: 'Newsmaking',
        definition:
          'Estudo das rotinas produtivas das redações e dos valores-notícia que definem como um fato vira notícia dentro das restrições de tempo e espaço.',
      },
    ],
    mindMapCentral: 'Jornalismo & Comunicação Pública',
    mindMapBranches: [
      {
        label: 'Comunicação Pública',
        children: [
          'Foco no cidadão e interesse público',
          'Pluralidade de vozes (governo + oposição)',
          'Vedada promoção pessoal (art. 37, § 1º, CF)',
        ],
      },
      {
        label: 'Teorias da Notícia',
        children: [
          'Gatekeeper: filtro individual/editorial',
          'Newsmaking: rotinas e valores-notícia',
          'Agenda-setting: sobre o que pensar',
          'Framing: ângulo/enquadramento do tema',
        ],
      },
      {
        label: 'Ética Profissional',
        children: [
          'Sigilo da fonte protegido pela CF/88',
          'Direito de resposta e contraditório',
          'Interesse público ≠ curiosidade pública',
        ],
      },
    ],
    chapters: [
      {
        id: 'ch-jor-01-1',
        number: 'Capítulo 1',
        title: 'Comunicação Pública × Governamental × Política (Sem Misturar!)',
        estimatedMinutes: 15,
        summaryLead:
          'A diferença está no dono da mensagem: na comunicação pública, o centro é o CIDADÃO; na governamental, é a gestão; na política, é a disputa por votos.',
        paragraphs: [
          'Para acertar qualquer questão da Câmara dos Deputados sobre comunicação institucional, grave uma frase de ouro: **comunicação pública não é sinônimo de assessoria para elogiar parlamentares**. Ela existe para garantir o **direito à informação**, a **transparência** e o **debate plural**.',
          'Na **Constituição Federal (art. 37, § 1º)**, a publicidade dos atos públicos deve ter caráter **educativo, informativo ou de orientação social**, sendo **expressamente proibidos nomes, símbolos ou imagens que caracterizem promoção pessoal** de autoridades ou servidores.',
          'No jornalismo da Câmara (Agência, TV e Rádio Câmara), isso exige **equilíbrio e pluralidade**: ao noticiar um projeto polêmico, o repórter ouve o relator, a base do governo e a oposição, traduzindo o juridiquês legislativo para uma linguagem clara que impacta a vida do cidadão.',
        ],
        strategicHighlights: [
          'Comunicação pública = interesse público, cidadania, diálogo e pluralidade.',
          'Art. 37, § 1º da CF/88: caráter educativo, informativo ou de orientação social; ZERO promoção pessoal.',
          'Jornalismo legislativo público dá voz à situação e à oposição com isenção.',
        ],
        takeaways: [
          'Comunicação Pública é de Estado/sociedade — ultrapassa mandatos.',
          'Comunicação Governamental presta contas das ações de um governo específico.',
          'Interesse público (relevância social) é diferente de interesse do público (curiosidade/entretenimento).',
        ],
        watchout:
          'O Cebraspe adora afirmar que "a comunicação pública restringe-se aos órgãos estatais". FALSO! Na literatura clássica (Brandão, Duarte, Matos), a comunicação pública envolve Estado, sociedade civil e terceiro setor em diálogo.',
        memorize: {
          title: 'Tríade do Art. 37, § 1º (E-I-O)',
          content:
            'A publicidade oficial só pode ter caráter Educativo, Informativo ou de Orientação social — jamais promoção pessoal.',
        },
        naoConfunda: {
          title: 'Interesse Público × Interesse do Público',
          content:
            'Interesse público é aquilo que afeta direitos, orçamento e democracia (ex.: tramitação da LDO). Interesse do público é fofoca ou entretenimento que dá clique, mas não tem relevância cívica.',
        },
        comoCai: {
          title: 'Veículos da Câmara como "assessoria da Mesa"',
          content:
            'Se o item disser que a TV e a Agência Câmara devem noticiar apenas a posição da maioria ou da Mesa Diretora, marque ERRADO: a marca do jornalismo legislativo é a pluralidade.',
        },
        example: {
          title: 'Pauta real na Agência Câmara',
          scenario:
            'A Comissão de Educação aprova projeto alterando regras do ensino médio após debate acirrado.',
          analysis:
            'A matéria pública informa o que muda na prática para estudantes, explica o próximo passo regimental e traz as falas do relator e de um parlamentar contrário.',
        },
        table: {
          title: 'Comparativo Direto · Tipos de Comunicação',
          headers: ['Tipo', 'Foco Principal', 'Duração', 'Regra de Ouro'],
          rows: [
            ['Comunicação Pública', 'Cidadão e debate democrático', 'Permanente (Estado/sociedade)', 'Pluralidade e transparência'],
            ['Comunicação Governamental', 'Prestar contas da gestão atual', 'Mandato do governo', 'Sem promoção pessoal (art. 37)'],
            ['Comunicação Política', 'Conquista de apoio e votos', 'Ciclo eleitoral/partidário', 'Persuasão legítima no debate'],
          ],
        },
        legalReferences: ['CF/88, art. 37, § 1º', 'Lei nº 12.527/2011 (LAI)'],
      },
      {
        id: 'ch-jor-01-2',
        number: 'Capítulo 2',
        title: 'Teorias do Jornalismo que Despencam no Cebraspe',
        estimatedMinutes: 15,
        summaryLead:
          'Chega de decorar nomes alemães e americanos sem entender: associe cada teoria a UMA imagem mental instantânea.',
        paragraphs: [
          'Comecemos pelas teorias do emissor: no **Gatekeeping** (David Manning White), o editor é o **"porteiro"** que decide o que entra e o que fica fora do jornal, focado em decisões individuais. Já no **Newsmaking** (Mauro Wolf / Tuchman), o foco sai do indivíduo e vai para a **fábrica da notícia**: rotinas produtivas, fechamento e **valores-notícia** (noticiabilidade).',
          'Agora, teorias dos efeitos de longo prazo: na hipótese do **Agenda-Setting (Agendamento)** (McCombs e Shaw), a mídia não determina *como* você vai pensar, mas define **sobre o quê** você vai conversar no almoço. Já no **Framing (Enquadramento)**, o jornal escolhe o **ângulo/moldura** que destaca certos aspectos do fato e apaga outros.',
          'Por fim, lembre-se da **Espiral do Silêncio** (Elisabeth Noelle-Neumann): por medo do isolamento social, pessoas que acham que sua opinião é minoritária tendem a se calar, fazendo a opinião dominante na mídia parecer ainda maior.',
        ],
        strategicHighlights: [
          'Gatekeeper = porteiro (decisão subjetiva); Newsmaking = fábrica/rotinas e valores-notícia.',
          'Agenda-setting = SOBRE O QUÊ pensar; Framing = COMO enquadrar o assunto.',
          'Espiral do silêncio = medo de isolamento cala quem se percebe minoria.',
        ],
        takeaways: [
          'Teoria do Espelho (notícia = reflexo neutro da realidade) é superada pela visão construcionista.',
          'Valores-notícia (Galtung e Ruge / Wolf): proximidade, impacto, proeminência, conflito, atualidade, raridade.',
          'Agenda-setting é efeito cognitivo de médio/longo prazo, não manipulação instantânea (diferente da Agulha Hipodérmica).',
        ],
        watchout:
          'Pegadinha clássica: atribuir à Teoria da Agulha Hipodérmica (bala mágica) uma audiência ativa e crítica. ERRADO! Na Agulha Hipodérmica a massa é passiva; audiência ativa aparece em Usos e Gratificações e nos Estudos Culturais (Stuart Hall).',
        memorize: {
          title: 'Dicionário de 1 Linha das Teorias',
          content:
            'Hipodérmica = massa passiva | Gatekeeper = porteiro | Newsmaking = rotina industrial | Agenda = pauta do dia | Framing = ângulo | Espiral = medo de ficar isolado.',
        },
        naoConfunda: {
          title: 'Agenda-Setting × Framing',
          content:
            'Colocar a reforma administrativa na capa toda semana = Agenda-Setting. Tratar a reforma sob o ângulo de "corte de privilégios" ou de "precarização de serviços" = Framing.',
        },
        comoCai: {
          title: 'Newsmaking e a Teoria do Espelho',
          content:
            'O Cebraspe afirma que o Newsmaking concebe a notícia como reflexo fiel e espontâneo da realidade. ERRADO! Isso é Teoria do Espelho; o Newsmaking vê a notícia como construção industrial moldada por rotinas.',
        },
        example: {
          title: 'Identificando a teoria na questão',
          scenario:
            'Pesquisa mostra que, após duas semanas de cobertura intensa sobre segurança hídrica, eleitores passam a citar a água como principal problema do país.',
          analysis:
            'Transferência de saliência da agenda midiática para a agenda pública = Agenda-Setting clássico.',
        },
      },
      {
        id: 'ch-jor-01-3',
        number: 'Capítulo 3',
        title: 'Redação Jornalística, Pirâmide Invertida e Ética',
        estimatedMinutes: 15,
        summaryLead:
          'Lide direto, apuração checada em duas fontes e proteção constitucional ao sigilo da fonte: o tripé que o Cebraspe ama cobrar.',
        paragraphs: [
          'Na **pirâmide invertida**, o essencial abre o texto (**lide**: quem, o quê, quando, onde, como e por quê) e os detalhes complementares descem em ordem decrescente de importância. Isso agiliza a leitura do cidadão e permite cortes de baixo para cima na edição sem perder o fato principal.',
          'Em matéria de ética e Constituição, o **art. 5º, XIV da CF/88** assegura o acesso à informação e **resguarda o sigilo da fonte, quando necessário ao exercício profissional**. Atenção máxima: o sigilo da fonte **não** se confunde com o anonimato (que é vedado na manifestação do pensamento)! O jornalista assina a matéria e responde por ela, preservando a identidade de quem forneceu o dado.',
          'Por fim, o **Código de Ética dos Jornalistas Brasileiros** proíbe a divulgação de informações obtidas de forma ilícita sem relevância pública, exige o **contraditório** (ouvir o outro lado) e impõe a **retificação espontânea** em caso de erro factual.',
        ],
        strategicHighlights: [
          'Pirâmide invertida = mais importante no topo (lide), detalhes no final.',
          'Sigilo da fonte (CF/88, art. 5º, XIV) ≠ vedação ao anonimato (art. 5º, IV).',
          'Contraditório e checagem rigorosa são pilares inegociáveis da apuração.',
        ],
        takeaways: [
          'Lide clássico responde às 6 perguntas básicas já no primeiro parágrafo.',
          'O jornalista não pode ser obrigado por juiz ou CPI a revelar sua fonte.',
          'Se errar um dado factual, a retificação deve ter destaque proporcional.',
        ],
        watchout:
          'Pegadinha frequente: "O sigilo da fonte autoriza a publicação de matérias anônimas sem identificação de responsabilidade". ERRADO! A CF/88 proíbe o anonimato; o sigilo protege a FONTE, não o autor da publicação.',
        memorize: {
          title: 'Sigilo da Fonte ≠ Anonimato',
          content:
            'Autor identificado (sem anonimato) + Fonte protegida (sigilo profissional garantido pela CF/88).',
        },
        naoConfunda: {
          title: 'Off the Record × Background',
          content:
            'Em "off", a informação pode ser usada (após checagem) sem identificar a fonte. Em "deep background" / embargo, há acordo específico sobre contexto ou horário de publicação.',
        },
        comoCai: {
          title: 'CPI pode quebrar sigilo da fonte?',
          content:
            'NÃO! Nem CPI nem juiz podem obrigar jornalista a revelar a identidade de sua fonte confidencial.',
        },
        example: {
          title: 'Aplicação prática na redação legislativa',
          scenario:
            'Um servidor entrega ao repórter um relatório público com irregularidade em contrato, pedindo sigilo de nome. A comissão convoca o jornalista para dizer quem vazou.',
          analysis:
            'O repórter tem amparo constitucional (art. 5º, XIV) para recusar-se a revelar a identidade da fonte, mantendo o dever ético de checar o documento e ouvir o órgão citado.',
        },
        legalReferences: ['CF/88, art. 5º, IV, IX e XIV', 'Código de Ética dos Jornalistas Brasileiros'],
      },
    ],
    activeRecall: [
      {
        prompt:
          'Diferencie Agenda-Setting de Framing dando um exemplo curto ligado à cobertura legislativa.',
        expectedKeyPoints: [
          'Agenda-Setting define SOBRE O QUÊ o público pensa (saliência do tema).',
          'Framing define o ÂNGULO/enquadramento interpretativo dado ao tema.',
        ],
      },
      {
        prompt:
          'Por que o sigilo da fonte jornalística não viola a vedação constitucional ao anonimato?',
        expectedKeyPoints: [
          'O veículo e o jornalista são identificados e assumem responsabilidade editorial.',
          'O sigilo protege apenas a identidade da fonte quando necessário ao exercício profissional (CF/88, art. 5º, XIV).',
        ],
      },
    ],
    turboReview: [
      'Comunicação Pública = cidadão no centro, pluralidade, transparência e ZERO promoção pessoal (CF art. 37, § 1º).',
      'Gatekeeper (porteiro) × Newsmaking (rotina industrial e valores-notícia).',
      'Agenda-Setting (sobre o quê pensar) × Framing (ângulo/enquadramento).',
      'Sigilo da fonte é garantia constitucional absoluta frente a CPIs e juízes; não se confunde com anonimato.',
    ],
    questions: [
      {
        statement:
          'Na hipótese do agenda-setting, os meios de comunicação determinam diretamente a opinião favorável ou contrária do público sobre cada tema, eliminando a capacidade crítica da audiência.',
        correctAnswer: 'ERRADO',
        explanation:
          'O agenda-setting propõe que a mídia tem sucesso em definir SOBRE O QUÊ pensar (a pauta de temas relevantes), e não em impor mecanicamente o que pensar.',
        legalBasis: 'McCombs & Shaw (Teoria do Agendamento)',
        topic: 'Teorias do Jornalismo',
        difficulty: 'basico',
      },
      {
        statement:
          'A garantia constitucional do sigilo da fonte jornalística impede que uma Comissão Parlamentar de Inquérito obrigue o repórter a revelar quem lhe forneceu informação de interesse público.',
        correctAnswer: 'CERTO',
        explanation:
          'O art. 5º, XIV da CF/88 assegura o sigilo da fonte quando necessário ao exercício profissional, vinculando inclusive CPIs e autoridades judiciais.',
        legalBasis: 'CF/88, art. 5º, XIV',
        topic: 'Ética e Direito à Informação',
        difficulty: 'intermediario',
      },
    ],
    flashcards: [
      {
        front: 'Qual a diferença central entre Gatekeeping e Newsmaking?',
        back: 'Gatekeeping foca na seleção/filtro individual do editor ("porteiro"); Newsmaking analisa a rotina industrial da redação e os valores-notícia.',
        tags: ['Jornalismo', 'Teorias'],
      },
      {
        front: 'Quais são os 3 caracteres permitidos à publicidade oficial pelo art. 37, § 1º da CF/88?',
        back: 'Caráter educativo, informativo ou de orientação social (vedada promoção pessoal).',
        tags: ['ComunicacaoPublica', 'CF88'],
      },
    ],
  },

  // 4. 03. Processo Legislativo Constitucional — Aula 01
  {
    id: 'lesson-pl-01',
    subjectId: 'processo-legislativo',
    moduleTitle: 'Módulo 01 · Espécies Normativas e Tramitação Bicameral',
    order: 1,
    title: 'Iniciativa, Casa Iniciadora, Casa Revisora e Veto',
    subtitle:
      'Domine o ciclo completo da criação das leis na CF/88: espécies normativas, iniciativa privativa, emendas bicamerais, sanção e veto.',
    sourceReference: 'CF/88, arts. 59 a 69 · Prof. Caio Mendes',
    estimatedMinutes: 50,
    summary:
      'Você vai dominar os arts. 59 a 69 da Constituição sem decoreba cega: quem pode propor cada lei, o vai-e-vem entre Câmara e Senado, como o veto presidencial funciona e as regras de ouro de PEC e Medida Provisória.',
    objectives: [
      'Memorizar as 7 espécies normativas do art. 59 da CF/88 e os quóruns de PEC, LC e LO.',
      'Resolver sem erro questões sobre Casa Iniciadora, Casa Revisora e emendas.',
      'Cravar todos os prazos de sanção, veto (15 dias úteis) e apreciação do veto pelo Congresso (30 dias).',
    ],
    examStrategy:
      'O Cebraspe adora trocar "15 dias úteis" por "15 dias corridos" no veto presidencial e dizer que "a sanção do Presidente convalida vício de iniciativa". Cuidado extremo com essas duas armadilhas!',
    keyTopics: [
      'Espécies Normativas (CF/88, art. 59)',
      'Iniciativa Geral, Privativa e Popular',
      'Tramitação Bicameral e Palavra Final da Casa Iniciadora',
      'Sanção, Veto (15 dias úteis) e Derrubada do Veto (Maioria Absoluta)',
    ],
    glossary: [
      {
        term: 'Casa Iniciadora',
        definition:
          'Casa do Congresso onde o projeto começa a tramitar (em regra, a Câmara dos Deputados para projetos do Presidente, STF, Tribunais Superiores, PGR e iniciativa popular).',
      },
      {
        term: 'Veto Jurídico × Veto Político',
        definition:
          'Veto jurídico fundamenta-se em inconstitucionalidade; veto político fundamenta-se em contrariedade ao interesse público.',
      },
      {
        term: 'Irrepetibilidade',
        definition:
          'Projeto rejeitado só pode ser reapresentado na mesma sessão legislativa mediante proposta da maioria absoluta de qualquer das Casas (PEC e MP rejeitadas NÃO podem voltar na mesma sessão legislativa!).',
      },
    ],
    mindMapCentral: 'Processo Legislativo (CF/88)',
    mindMapBranches: [
      {
        label: 'Quóruns Essenciais',
        children: [
          'PEC: 2 turnos em cada Casa, 3/5 dos membros',
          'Lei Complementar: maioria absoluta (257 / 41)',
          'Lei Ordinária: maioria simples (presente maioria absoluta)',
        ],
      },
      {
        label: 'Bicameralismo',
        children: [
          'Iniciativa do Presidente/STF/Popular começa na CÂMARA',
          'Emenda da Casa Revisora volta à Casa Iniciadora',
          'Substitutivo integral também volta à Iniciadora',
        ],
      },
      {
        label: 'Sanção e Veto',
        children: [
          'Prazo do Presidente: 15 dias ÚTEIS',
          'Silêncio = sanção tácita',
          'Congresso aprecia veto em 30 dias (voto aberto, maioria absoluta)',
        ],
      },
    ],
    chapters: [
      {
        id: 'ch-pl-01-1',
        number: 'Capítulo 1',
        title: 'Espécies Normativas, Quóruns e Iniciativa das Leis',
        estimatedMinutes: 17,
        summaryLead:
          'Guarde os três quóruns-chave (3/5, maioria absoluta, maioria simples) e nunca mais caia na pegadinha da sanção que "conserta" vício de iniciativa.',
        paragraphs: [
          'O **art. 59 da CF/88** lista **7 espécies normativas**: Emendas à Constituição (PECs), Leis Complementares, Leis Ordinárias, Leis Delegadas, Medidas Provisórias, Decretos Legislativos e Resoluções. Atenção: entre Lei Complementar e Lei Ordinária **não há hierarquia**, mas sim **campos materiais distintos** e quórum diferente.',
          'Quem inicia um projeto? A **iniciativa geral** cabe a qualquer deputado, senador, comissão, Presidente da República, STF, Tribunais Superiores, PGR e cidadãos (**iniciativa popular**: 1% do eleitorado nacional, distribuído por pelo menos 5 estados, com mínimo de 0,3% em cada).',
          'Já a **iniciativa privativa do Presidente da República** (art. 61, § 1º) abrange criação de cargos no Executivo, servidores públicos da União e Forças Armadas. Regra sagrada do STF: **a sanção presidencial NÃO sana (não conserta) vício de iniciativa**!',
        ],
        strategicHighlights: [
          'Não existe hierarquia entre Lei Complementar e Lei Ordinária.',
          'Sanção do Presidente JAMAIS convalida vício de iniciativa parlamentar.',
          'Projetos do Presidente, STF, Tribunais Superiores e iniciativa popular começam SEMPRE na Câmara dos Deputados.',
        ],
        takeaways: [
          'PEC = 2 turnos em cada Casa, 3/5 (308 deputados / 49 senadores); SEM sanção ou veto do Presidente.',
          'LC = maioria absoluta (257 / 41); LO = maioria simples.',
          'Iniciativa popular = 1% eleitorado / ≥ 5 estados / ≥ 0,3% em cada estado.',
        ],
        watchout:
          'O Cebraspe adora dizer que "a sanção presidencial convalida eventual usurpação de iniciativa privativa do Executivo". ERRADO! A Súmula 5 do STF foi superada há décadas: vício de iniciativa gera inconstitucionalidade formal insanável.',
        memorize: {
          title: 'Onde Começa o Projeto? (Regra da Câmara)',
          content:
            'Presidente, STF, Tribunais Superiores, PGR e Iniciativa Popular → TODOS começam na CÂMARA DOS DEPUTADOS. Só projeto de Senador ou Comissão do Senado começa no Senado!',
        },
        naoConfunda: {
          title: 'Irrepetibilidade: Projeto de Lei × PEC / MP',
          content:
            'Projeto de Lei rejeitado PODE voltar na mesma sessão legislativa com apoio da maioria absoluta de qualquer Casa. PEC ou MP rejeitada NUNCA pode ser reapresentada na mesma sessão legislativa!',
        },
        comoCai: {
          title: 'PEC passa por sanção presidencial?',
          content:
            'NUNCA! A Emenda Constitucional é promulgada pelas Mesas da Câmara e do Senado, sem sanção nem veto do Presidente da República.',
        },
        example: {
          title: 'Deputado propõe aumento salarial para ministério',
          scenario:
            'Um deputado apresenta projeto criando cargos no Ministério da Cultura. O Congresso aprova e o Presidente sanciona.',
          analysis:
            'A lei é formalmente INCONSTITUCIONAL por vício de iniciativa privativa do Executivo (art. 61, § 1º). A sanção do Presidente não cura o vício.',
        },
        table: {
          title: 'Quadro Ouro · Quóruns e Ritos Constitucionais',
          headers: ['Espécie', 'Quórum de Aprovação', 'Turnos', 'Tem Sanção/Veto?'],
          rows: [
            ['Emenda Constitucional (PEC)', '3/5 (308 Dep / 49 Sen)', '2 em cada Casa', 'Não (promulgada pelas Mesas)'],
            ['Lei Complementar', 'Maioria absoluta (257 / 41)', '1 em cada Casa', 'Sim'],
            ['Lei Ordinária', 'Maioria simples', '1 em cada Casa', 'Sim'],
          ],
        },
        legalReferences: ['CF/88, arts. 59, 60, 61 e 69'],
      },
      {
        id: 'ch-pl-01-2',
        number: 'Capítulo 2',
        title: 'Tramitação Bicameral: Quem Dá a Palavra Final?',
        estimatedMinutes: 16,
        summaryLead:
          'Pense num pingue-pongue com regra clara: se a Casa Revisora mexer no texto, a bola SEMPRE volta para a Casa Iniciadora dar a palavra final.',
        paragraphs: [
          'No processo legislativo bicameral, o projeto aprovado na **Casa Iniciadora** segue para a **Casa Revisora**. A partir daí existem apenas três caminhos possíveis:',
          '1) A Casa Revisora **aprova sem emendas** → o texto vai direto à sanção presidencial. 2) A Casa Revisora **rejeita integralmente** → o projeto é **arquivado** na hora (não volta para a Iniciadora!). 3) A Casa Revisora **aprova com emendas** → **somente as emendas** retornam à Casa Iniciadora, que decide se as aceita ou rejeita (palavra final).',
          'Atenção à exceção da **Emenda Constitucional (PEC)**: numa PEC, **não existe predomínio da Casa Iniciadora**! As duas Casas precisam aprovar o **mesmo texto exato** em 2 turnos cada; se o Senado mudar uma vírgula de conteúdo, aquela parte volta à Câmara, e só vira PEC o que for aprovado por ambas.',
        ],
        strategicHighlights: [
          'Casa Revisora rejeitou tudo → ARQUIVA (não volta à Iniciadora).',
          'Casa Revisora emendou → volta à Casa Iniciadora (palavra final).',
          'Na PEC, não há palavra final de uma Casa: ambas precisam aprovar texto idêntico.',
        ],
        takeaways: [
          'A Casa Iniciadora só pode aceitar ou rejeitar as emendas da Revisora — não pode inventar texto novo nessa volta.',
          'Emenda meramente de redação (sem mudar sentido) não exige retorno à Casa Iniciadora.',
          'Substitutivo da Revisora equivale a um conjunto de emendas e retorna à Iniciadora.',
        ],
        watchout:
          'Cuidado! Se a Câmara aprova um PL e o Senado o rejeita totalmente, o projeto NÃO volta à Câmara para "desempate": ele morre arquivado ali mesmo!',
        memorize: {
          title: 'Os 3 Destinos na Casa Revisora',
          content:
            'Aprovou igual → Presidente | Rejeitou → Arquivo | Emendou → Volta à Iniciadora.',
        },
        naoConfunda: {
          title: 'Volta de PL × Volta de PEC',
          content:
            'Em PL, a Casa Iniciadora dá a última palavra sobre emendas da Revisora. Em PEC, há paridade absoluta entre Câmara e Senado — ambas têm que aprovar o mesmo texto.',
        },
        comoCai: {
          title: 'Emenda de redação exige retorno?',
          content:
            'Segundo o STF, correção puramente gramatical/redacional que NÃO altera o sentido jurídico da norma dispensa o retorno à Casa Iniciadora.',
        },
        example: {
          title: 'Substitutivo aprovado no Senado',
          scenario:
            'Projeto de iniciativa do Presidente começa na Câmara, é aprovado e vai ao Senado, que aprova um substitutivo alterando 4 artigos.',
          analysis:
            'O projeto retorna obrigatoriamente à Câmara (Casa Iniciadora), que decidirá se mantém seu texto original ou adota as alterações do Senado.',
        },
        legalReferences: ['CF/88, arts. 65 e 60, § 2º'],
      },
      {
        id: 'ch-pl-01-3',
        number: 'Capítulo 3',
        title: 'Sanção, Veto Presidencial e Promulgação',
        estimatedMinutes: 17,
        summaryLead:
          'Guarde dois números mágicos: 15 dias ÚTEIS para o Presidente decidir e 30 dias para o Congresso derrubar (ou manter) o veto em sessão conjunta.',
        paragraphs: [
          'Aprovado o projeto pelo Congresso, o Presidente da República tem **15 dias úteis** (atenção: **úteis**, nunca corridos!) para sancionar ou vetar. Se ele ficar em silêncio após os 15 dias úteis, ocorre a **sanção tácita**.',
          'O **veto** pode ser **total ou parcial**, mas o veto parcial **só pode atingir texto integral de artigo, parágrafo, inciso ou alínea** — o Presidente **nunca pode vetar uma palavra isolada** para inverter o sentido da lei (ex.: riscar a palavra "não"). Além disso, o veto é sempre **expresso, motivado e irretratável** (e tem 48h para comunicar os motivos ao Presidente do Senado).',
          'Recebido o veto, o **Congresso Nacional** (Câmara e Senado juntos em **sessão conjunta**) tem **30 dias** para apreciá-lo. A derrubada do veto exige **maioria absoluta dos Deputados (257) E dos Senadores (41)**, em **votação aberta**. Se o prazo de 30 dias vencer sem análise, o veto passa a sobrestar (trancar) a pauta do Congresso.',
        ],
        strategicHighlights: [
          'Prazo do Presidente: 15 dias ÚTEIS (silêncio = sanção tácita).',
          'Veto parcial: só texto integral de artigo, parágrafo, inciso ou alínea (nunca palavra solta).',
          'Derrubada do veto: sessão conjunta, 30 dias, maioria absoluta de Deputados e Senadores, voto ABERTO.',
        ],
        takeaways: [
          'Não existe veto tácito — o silêncio do Presidente sempre sanciona.',
          'Após 48h da sanção ou derrubada do veto sem promulgação pelo Presidente, promulga o Presidente do Senado (e, em mais 48h, o Vice-Presidente do Senado).',
          'O Presidente tem 48h para comunicar os motivos do veto ao Presidente do Senado.',
        ],
        watchout:
          'Duas armadilhas clássicas do Cebraspe: (1) dizer que o prazo de veto é de "15 dias corridos" (ERRADO: são 15 dias ÚTEIS); (2) dizer que o veto é derrubado por "voto secreto" (ERRADO: voto ABERTO desde a EC 76/2013).',
        memorize: {
          title: 'Relógio do Veto: 15 úteis → 48h → 30 dias → 48h',
          content:
            '15 dias úteis (vetar) → 48h (comunicar motivos ao Pres. do Senado) → 30 dias (Congresso apreciar) → 48h (promulgar se derrubado).',
        },
        naoConfunda: {
          title: 'Veto Tácito (NÃO EXISTE) × Sanção Tácita (EXISTE)',
          content:
            'O silêncio do Presidente por 15 dias úteis produz SANÇÃO tácita. Veto só existe se for expresso e motivado.',
        },
        comoCai: {
          title: 'Veto de uma única palavra',
          content:
            'A banca pergunta se o Presidente pode vetar apenas o advérbio "não" de um inciso. ERRADO! Veto parcial só abrange texto integral de artigo, parágrafo, inciso ou alínea.',
        },
        example: {
          title: 'Veto derrubado e recusa de promulgação',
          scenario:
            'O Congresso derruba um veto por 310 deputados e 50 senadores em voto aberto. O Presidente da República deixa passar 48 horas sem promulgar a lei.',
          analysis:
            'A competência passa automaticamente ao Presidente do Senado Federal (em 48h); se este também não o fizer, caberá ao Vice-Presidente do Senado em igual prazo.',
        },
        legalReferences: ['CF/88, art. 66, §§ 1º a 7º'],
      },
    ],
    activeRecall: [
      {
        prompt:
          'Qual é o prazo para o Presidente vetar um projeto e qual é o limite material do veto parcial?',
        expectedKeyPoints: [
          'Prazo de 15 dias úteis; silêncio gera sanção tácita.',
          'Veto parcial só pode abranger texto integral de artigo, parágrafo, inciso ou alínea.',
        ],
      },
      {
        prompt:
          'O que acontece se a Casa Revisora (Senado) aprovar emendas a um PL vindo da Câmara, versus se rejeitar o PL integralmente?',
        expectedKeyPoints: [
          'Se emendar, as emendas retornam à Câmara (Casa Iniciadora) para palavra final.',
          'Se rejeitar integralmente, o projeto é arquivado.',
        ],
      },
    ],
    turboReview: [
      'Sanção do Presidente NUNCA convalida vício de iniciativa privativa.',
      'Projetos do Executivo, STF, Tribunais Superiores, PGR e Iniciativa Popular começam sempre na Câmara.',
      'Casa Revisora rejeitou → arquiva; emendou → volta à Iniciadora.',
      'Veto = 15 dias úteis, expresso, motivado, parcial só em artigo/parágrafo/inciso/alínea; derrubado pelo Congresso em 30 dias por maioria absoluta e voto aberto.',
    ],
    questions: [
      {
        statement:
          'O Presidente da República dispõe do prazo de quinze dias úteis para sancionar ou vetar projeto de lei aprovado pelo Congresso Nacional, importando o seu silêncio em sanção tácita.',
        correctAnswer: 'CERTO',
        explanation:
          'Exatamente o que dispõe o art. 66, §§ 1º e 3º da CF/88: 15 dias úteis e silêncio gera sanção tácita.',
        legalBasis: 'CF/88, art. 66, §§ 1º e 3º',
        topic: 'Sanção e Veto',
        difficulty: 'basico',
      },
      {
        statement:
          'O veto parcial do Presidente da República pode recair sobre expressões isoladas dentro de um inciso, desde que devidamente motivado por contrariedade ao interesse público.',
        correctAnswer: 'ERRADO',
        explanation:
          'O art. 66, § 2º da CF/88 proíbe vetar palavra ou expressão solta: o veto parcial só pode abranger texto integral de artigo, parágrafo, inciso ou alínea.',
        legalBasis: 'CF/88, art. 66, § 2º',
        topic: 'Veto Parcial',
        difficulty: 'basico',
      },
      {
        statement:
          'A sanção do Presidente da República a projeto de lei de iniciativa parlamentar que trate de criação de cargos no Poder Executivo convalida o vício formal de iniciativa.',
        correctAnswer: 'ERRADO',
        explanation:
          'Jurisprudência pacífica do STF: a sanção presidencial não convalida vício formal de iniciativa.',
        legalBasis: 'CF/88, art. 61, § 1º (STF)',
        topic: 'Vício de Iniciativa',
        difficulty: 'intermediario',
      },
    ],
    flashcards: [
      {
        front: 'Qual o prazo do Presidente para vetar e qual o quórum/voto para o Congresso derrubar o veto?',
        back: '15 dias úteis para vetar. Derrubada: sessão conjunta em 30 dias, maioria absoluta de Deputados e Senadores, voto ABERTO.',
        tags: ['ProcessoLegislativo', 'Veto'],
      },
      {
        front: 'A sanção presidencial convalida vício de iniciativa parlamentar?',
        back: 'NÃO! Vício de iniciativa gera inconstitucionalidade formal insanável (entendimento consolidado do STF).',
        tags: ['ProcessoLegislativo', 'Iniciativa'],
      },
    ],
  },

  // 5. 04. Prova discursiva — Aula 01 (THE EXACT LESSON FROM CARLOS'S SCREENSHOT!)
  {
    id: 'lesson-disc-01',
    subjectId: 'discursiva',
    moduleTitle: 'Módulo 01 · Técnica Discursiva Cebraspe',
    order: 1,
    title: 'Estrutura Argumentativa, Clareza Jornalística e Macroestrutura',
    subtitle:
      'O método direto ao ponto para gabaritar a prova discursiva do Cebraspe em Jornalismo Legislativo: espelho de correção, parágrafo-padrão e zero enrolação.',
    sourceReference: 'Padrão Discursivo Cebraspe · Prof. Caio Mendes',
    estimatedMinutes: 40,
    summary:
      'A prova discursiva do Cebraspe não é concurso de poesia — é engenharia de pontos! Aqui você aprende a ler o comando da banca, mapear o espelho de correção, montar 4 parágrafos cirúrgicos e blindar sua nota contra descontos de microestrutura.',
    objectives: [
      'Entender exatamente como a fórmula do Cebraspe calcula sua nota (NC − 2×NE/TL).',
      'Montar uma macroestrutura em 4 parágrafos respondendo a cada tópico do comando na ordem exata.',
      'Aplicar clareza jornalística, coesão e precisão técnica legislativa para cravar nota máxima de conteúdo.',
    ],
    examStrategy:
      'No Cebraspe, cada aspecto pedido no enunciado vale pontos diretos no espelho de correção. Nunca invente rodeios: transforme cada tópico do comando em UM parágrafo objetivo com tópico frasal + fundamento + aplicação prática.',
    keyTopics: [
      'A Fórmula da Nota Discursiva do Cebraspe (Macro × Microestrutura)',
      'Engenharia do Parágrafo-Padrão (Tópico Frasal + Explicação + Exemplo)',
      'Clareza Jornalística, Precisão Técnica e Linguagem Oficial',
      'Checklist Anti-Zero e Gestão de Tempo (30 linhas em 45 minutos)',
    ],
    glossary: [
      {
        term: 'Macroestrutura',
        definition:
          'Apresentação, legibilidade, respeito às margens, estruturação em parágrafos e desenvolvimento completo de cada aspecto temático pedido no comando (Nota de Conteúdo — NC).',
      },
      {
        term: 'Microestrutura',
        definition:
          'Erros gramaticais de ortografia, acentuação, pontuação, concordância, regência e propriedade vocabular (NE), penalizados proporcionalmente ao número de linhas (TL).',
      },
      {
        term: 'Tópico Frasal',
        definition:
          'Primeira frase de cada parágrafo de desenvolvimento que anuncia de forma direta qual aspecto do comando será respondido ali.',
      },
    ],
    mindMapCentral: 'Discursiva Nota Máxima (Cebraspe)',
    mindMapBranches: [
      {
        label: 'Fórmula Cebraspe',
        children: [
          'Nota Final = NC − (k × NE / TL)',
          'Escrever mais linhas (27–30) dilui o desconto de erros',
          'Responder TODOS os tópicos garante NC alta',
        ],
      },
      {
        label: 'Esqueleto de 4 Parágrafos',
        children: [
          'P1 (4–5 linhas): Introdução + roteiro dos aspectos',
          'P2 (7–8 linhas): Aspecto 1 do comando',
          'P3 (7–8 linhas): Aspecto 2 do comando',
          'P4 (7–8 linhas): Aspecto 3 + fecho objetivo',
        ],
      },
      {
        label: 'Estilo Jornalístico Técnico',
        children: [
          'Frases curtas (ordem direta: Sujeito + Verbo + Complemento)',
          'Zero clichês ("desde os primórdios", "hodiernamente")',
          'Vocabulário preciso da Câmara e da CF/88',
        ],
      },
    ],
    chapters: [
      {
        id: 'ch-disc-01-1',
        number: 'Capítulo 1',
        title: 'Como o Cebraspe Corrige Sua Redação (O Segredo do Espelho)',
        estimatedMinutes: 14,
        summaryLead:
          'Esqueça redação escolar de "encher linguiça". No Cebraspe, o corretor lê seu texto com um checklist na mão procurando respostas exatas para cada tópico do comando.',
        paragraphs: [
          'Vamos abrir a caixa-preta do **Cebraspe**. Sua nota na prova discursiva nasce de duas frentes: **Macroestrutura (NC)** — que vale praticamente todo o jogo — e **Microestrutura (NE)**, que desconta décimos a cada erro gramatical dividido pelo **Total de Linhas (TL)** que você escreveu.',
          'Olha a matemática prática disso: quem escreve **28 a 30 linhas** não só tem espaço para aprofundar todos os itens do espelho, como **reduz o peso de cada erro gramatical** na fórmula `NC − (k × NE / TL)`. Quem escreve só 15 linhas sofre o dobro de desconto por cada vírgula errada!',
          'E o segredo mais importante: o corretor do Cebraspe corrige dezenas de provas por hora. Facilite a vida dele! **Responda aos tópicos exatamente na ordem em que o enunciado pediu**, usando palavras-chave do próprio comando no início de cada parágrafo para o olho dele bater na resposta na hora.',
        ],
        strategicHighlights: [
          'Cebraspe corrige por espelho objetivo: cada tópico do enunciado = um bloco de pontos.',
          'Escrever entre 27 e 30 linhas dilui a penalidade gramatical (NE / TL).',
          'Siga SEMPRE a ordem exata dos aspectos pedidos no comando.',
        ],
        takeaways: [
          'Conteúdo completo (NC) pesa muito mais que floreio estilístico.',
          'Nunca deixe um subitem do comando sem resposta — isso zera aquele critério no espelho.',
          'Sinalize visualmente cada resposta com conectivos claros ("Em primeiro lugar...", "No que tange a...", "Por fim...").',
        ],
        watchout:
          'Erro fatal na discursiva: escrever uma introdução gigante de 10 linhas falando de filosofia e deixar só 4 linhas correndo para o último tópico do comando. O espelho não dá ponto para enrolação!',
        memorize: {
          title: 'Lei de Ouro do Cebraspe Discursivo',
          content:
            'Ordem do comando = Ordem dos parágrafos. 27 a 30 linhas cheias. Zero clichê, 100% conteúdo objetivo.',
        },
        naoConfunda: {
          title: 'Texto Dissertativo Técnico × Crônica/Opinião',
          content:
            'No concurso da Câmara, mesmo para Jornalismo, o padrão dissertativo pede impessoalidade (3ª pessoa), fundamentação normativa/técnica e precisão conceitual — nunca 1ª pessoa ("eu acho").',
        },
        comoCai: {
          title: 'Comando típico em 3 aspectos (Cebraspe)',
          content:
            'O enunciado traz um texto motivador e manda abordar: (1) conceito/fundamento; (2) desafios práticos na Câmara/comunicação pública; (3) soluções ou limites constitucionais.',
        },
        example: {
          title: 'Mapeando um comando real em 30 segundos',
          scenario:
            'Tema: Comunicação Pública no Legislativo. Tópicos: 1) distinção face à publicidade pessoal; 2) papel da LAI; 3) combate à desinformação.',
          analysis:
            'P1 (4 linhas): contextualiza o tema. P2 (8 linhas): art. 37, § 1º da CF e impessoalidade. P3 (8 linhas): Lei 12.527/2011 (transparência ativa e passiva). P4 (8 linhas): checagem, dados abertos e conclusão breve.',
        },
        table: {
          title: 'Distribuição Cirúrgica de 30 Linhas (3 Tópicos)',
          headers: ['Parágrafo', 'Linhas', 'Função no Espelho'],
          rows: [
            ['1º (Introdução)', '4 a 5 linhas', 'Contextualiza o tema e antecipa os 3 eixos sem gastar espaço'],
            ['2º (Desenv. 1)', '7 a 8 linhas', 'Responde integralmente ao Tópico 1 + fundamento'],
            ['3º (Desenv. 2)', '7 a 8 linhas', 'Responde integralmente ao Tópico 2 + aplicação prática'],
            ['4º (Desenv. 3 + Fecho)', '8 a 9 linhas', 'Responde ao Tópico 3 e fecha em 1–2 frases conclusivas'],
          ],
        },
      },
      {
        id: 'ch-disc-01-2',
        number: 'Capítulo 2',
        title: 'Anatomia do Parágrafo Perfeito com Clareza Jornalística',
        estimatedMinutes: 13,
        summaryLead:
          'Um parágrafo nota 10 no Cebraspe tem 3 engrenagens simples: Frase-chave direta + Fundamentação técnica + Exemplo concreto.',
        paragraphs: [
          'Como jornalista, você já tem uma arma poderosa nas mãos: **saber cortar excesso**. No Cebraspe, períodos longos demais (com 5 linhas sem ponto final) são fábrica de erro de concordância e vírgula. Prefira **frases de 2 a 3 linhas na ordem direta** (Sujeito + Verbo + Complemento).',
          'Monte cada parágrafo de desenvolvimento com a estrutura **T-F-A**: **(1) Tópico frasal** respondendo de cara ao subitem do comando; **(2) Fundamentação** citando a regra constitucional, regimental ou teórica (ex.: CF/88, art. 37, § 1º; LAI; agenda-setting); **(3) Aplicação prática** mostrando como isso funciona no dia a dia da Câmara dos Deputados.',
          'Conecte os parágrafos com **coesão limpa**: *"Inicialmente..."*, *"Além disso, no que se refere a..."*, *"Sob outra perspectiva..."*, *"Por fim, quanto a..."*. Evite palavras vazias ou rebuscadas (*"outrossim"*, *"mister se faz"*, *"hodiernamente"*) que só aumentam risco de erro sem dar meio ponto a mais.',
        ],
        strategicHighlights: [
          'Fórmula do parágrafo: Tópico Frasal + Fundamentação Técnica + Aplicação na Câmara.',
          'Frases curtas (2 a 3 linhas) na ordem direta derrubam quase a zero os erros gramaticais.',
          'Clareza jornalística vence vocabulário rebuscado em todas as correções.',
        ],
        takeaways: [
          'Cada parágrafo deve ter pelo menos 2 a 3 períodos bem pontuados.',
          'Nunca comece um período com gerúndio solto nem deixe frase sem verbo principal.',
          'Troque palavras que você tem dúvida de grafia por sinônimos seguros na hora da prova.',
        ],
        watchout:
          'Cuidado com "parágrafo-frase" (um bloco de 8 linhas com um único ponto final no fim)! Isso quase sempre gera erro de pontuação e perda de coesão.',
        memorize: {
          title: 'Fórmula T-F-A do Parágrafo',
          content:
            'Tópico frasal (responde direto) + Fundamento (lei/teoria) + Aplicação (exemplo concreto na Câmara).',
        },
        naoConfunda: {
          title: 'Simplicidade × Pobreza Vocabular',
          content:
            'Escrever claro e direto não é escrever pobre: é usar termos técnicos exatos (impessoalidade, bicameralismo, accountability, transparência ativa) dentro de frases limpas e fáceis de ler.',
        },
        comoCai: {
          title: 'Questão discursiva em formato de estudo de caso ou parecer',
          content:
            'Se a banca propuser um caso prático de assessoria/redação na Câmara, mantenha a mesma clareza: diagnostique o problema, aponte a norma aplicável e apresente a conduta correta passo a passo.',
        },
        example: {
          title: 'Antes × Depois (Clareza Jornalística)',
          scenario:
            'Frase confusa: "Destarte, hodiernamente observa-se que no âmbito da comunicação do Parlamento a transparência é mister para que todos saibam das leis."',
          analysis:
            'Frase nota 10: "A transparência ativa na Câmara dos Deputados assegura ao cidadão acompanhar proposições, votos e gastos em tempo real, concretizando o art. 37 da Constituição e a Lei de Acesso à Informação."',
        },
      },
      {
        id: 'ch-disc-01-3',
        number: 'Capítulo 3',
        title: 'Gestão de Tempo, Revisão Cirúrgica e Checklist Anti-Erro',
        estimatedMinutes: 13,
        summaryLead:
          'Os últimos 7 minutos de revisão salvam até 15% da sua nota: veja exatamente o que checar antes de entregar a folha definitiva.',
        paragraphs: [
          'Planeje sua discursiva em **45 minutos cravados**: **5 minutos** para ler o comando e fazer um esqueleto em tópicos; **25 minutos** para redigir o rascunho já contando linhas; **10 minutos** para passar a limpo com letra legível e margens alinhadas; e **5 minutos** de revisão cirúrgica.',
          'Na revisão final, não releia no piloto automático. Faça **três passadas rápidas**: (1) confira se **todos os tópicos do comando** foram respondidos; (2) cace os 4 campeões de desconto do Cebraspe (**crase**, **vírgula entre sujeito e verbo**, **concordância verbal** e **acentuação**); (3) confira se não ultrapassou as margens nem deixou rasura feia.',
          'E se errar uma palavra na folha definitiva? Sem pânico! Passe **um único traço horizontal limpo** sobre a palavra errada (nunca rabisque nem use parênteses!) e escreva a palavra correta logo ao lado. O Cebraspe não penaliza traço simples limpo.',
        ],
        strategicHighlights: [
          'Divisão ideal: 5 min plano + 25 min escrita + 10 min folha limpa + 5 min revisão.',
          'Erro na folha definitiva = UM traço horizontal limpo (jamais parênteses ou borrão).',
          'Campeões de desconto na microestrutura: crase, vírgula separando sujeito/verbo e concordância.',
        ],
        takeaways: [
          'Nunca pule o esqueleto inicial de 5 minutos — ele evita fugir do tema.',
          'Se não há pedido de título no comando, NÃO coloque título (poupa 1 linha preciosa).',
          'Treine escrever no bloco de Discursiva aqui do app cronometrando seus 45 minutos.',
        ],
        watchout:
          'Nunca separe sujeito e verbo com uma única vírgula (ex.: "A comunicação pública da Câmara, garante transparência" — ERRADO!). Essa é a infração #1 nas provas do Cebraspe.',
        memorize: {
          title: 'Checklist dos 4 Fantásticos na Revisão',
          content:
            '1) Todos os tópicos respondidos? 2) Alguma vírgula entre sujeito e verbo? 3) Crases revisadas? 4) Concordância e acentos ok?',
        },
        naoConfunda: {
          title: 'Rasura Limpa × Uso de Parênteses',
          content:
            'Parênteses NÃO anulam uma palavra errada! Para anular erro na folha oficial, faça um único risco horizontal discreto sobre o termo e siga adiante.',
        },
        comoCai: {
          title: 'Respeito rigoroso ao limite de linhas',
          content:
            'Tudo que passar da linha 30 é ignorado pela banca; texto muito curto reduz seu divisor TL e amplia o desconto por erro gramatical.',
        },
        example: {
          title: 'Correção de erro na folha definitiva',
          scenario:
            'Você escreveu "acessível à todos" na linha 18 da folha definitiva e percebeu o erro de crase na revisão.',
          analysis:
            'Faça um traço simples em "à" e escreva "a" ao lado (ou, se couber, risque "à todos" e escreva "a todos"). Limpo, legível e zero desconto de erro gramatical!',
        },
      },
    ],
    activeRecall: [
      {
        prompt:
          'Por que escrever entre 27 e 30 linhas ajuda matematicamente sua nota na fórmula do Cebraspe?',
        expectedKeyPoints: [
          'A penalidade gramatical divide o número de erros (NE) pelo total de linhas (TL).',
          'Quanto maior o TL (até 30), menor o desconto de cada erro e maior o espaço para cobrir o espelho de conteúdo.',
        ],
      },
      {
        prompt:
          'Qual é a estrutura T-F-A de um parágrafo de desenvolvimento nota máxima?',
        expectedKeyPoints: [
          'Tópico Frasal respondendo diretamente ao aspecto do comando.',
          'Fundamentação técnica/legal + Aplicação prática na Câmara.',
        ],
      },
    ],
    turboReview: [
      'Cebraspe corrige por espelho objetivo: responda aos tópicos NA ORDEM EXATA do enunciado.',
      'Mire em 27–30 linhas para diluir a penalidade de microestrutura (NE / TL).',
      'Parágrafo nota 10 = Tópico Frasal + Fundamento (lei/teoria) + Aplicação prática.',
      'Frases curtas (2–3 linhas), sem clichês, zero vírgula entre sujeito e verbo; erro na folha = 1 traço limpo.',
    ],
    questions: [
      {
        statement:
          'Na correção discursiva padrão do Cebraspe, o total de linhas efetivamente escritas (TL) atua como divisor da penalidade por erros de microestrutura, de modo que textos muito curtos ampliam o desconto de cada erro gramatical.',
        correctAnswer: 'CERTO',
        explanation:
          'Na fórmula NC − (k × NE / TL), quanto maior o número de linhas escritas (até o limite de 30), menor o impacto percentual de cada erro isolado.',
        legalBasis: 'Critério de avaliação discursiva Cebraspe',
        topic: 'Fórmula da Discursiva',
        difficulty: 'basico',
      },
      {
        statement:
          'Ao cometer um equívoco lexical na folha de texto definitivo da prova discursiva, o candidato deve colocar a palavra errada entre parênteses para indicar ao examinador que ela deve ser desconsiderada.',
        correctAnswer: 'ERRADO',
        explanation:
          'Parênteses são sinal de pontuação, não de anulação. A forma correta de anular palavra errada é um único traço horizontal simples sobre o termo.',
        legalBasis: 'Boas práticas de redação em concursos Cebraspe',
        topic: 'Apresentação e Rasura',
        difficulty: 'basico',
      },
    ],
    flashcards: [
      {
        front: 'Como funciona a fórmula da nota discursiva no Cebraspe?',
        back: 'Nota = NC (conteúdo/macroestrutura) − k × (NE erros gramaticais / TL total de linhas).',
        tags: ['Discursiva', 'Cebraspe'],
      },
      {
        front: 'Qual a fórmula T-F-A para estruturar cada parágrafo de desenvolvimento?',
        back: 'Tópico Frasal direto ao comando + Fundamentação técnica/normativa + Aplicação prática.',
        tags: ['Discursiva', 'Macroestrutura'],
      },
    ],
  },

  // 6. 05. Direito Constitucional — Aula 01
  {
    id: 'lesson-const-01',
    subjectId: 'direito-constitucional',
    moduleTitle: 'Módulo 01 · Poder Legislativo e Comunicação Social na CF/88',
    order: 1,
    title: 'Organização do Congresso Nacional e Princípios da Comunicação Social',
    subtitle:
      'Poder Legislativo, imunidades parlamentares, CPIs e o Capítulo da Comunicação Social (arts. 220 a 224 da CF/88) na ponta da língua.',
    sourceReference: 'CF/88, arts. 44 a 58 e 220 a 224 · Prof. Caio Mendes',
    estimatedMinutes: 45,
    summary:
      'Aqui estão os dois assuntos mais cobrados de Constitucional para Jornalista da Câmara: a estrutura/imunidades do Poder Legislativo e o regime constitucional da Comunicação Social (arts. 220 a 224).',
    objectives: [
      'Diferenciar competências privativas da Câmara (art. 51), do Senado (art. 52) e exclusivas do Congresso (art. 49).',
      'Dominar imunidade material × formal e o que uma CPI pode e NÃO pode fazer.',
      'Cravar as regras dos arts. 220 a 224 sobre censura, concessão de rádio/TV e propriedade de empresas jornalísticas.',
    ],
    examStrategy:
      'Para o cargo de Jornalismo, os arts. 220 a 224 da CF/88 são presença quase certa! Memorize os prazos de concessão de rádio (10 anos) e TV (15 anos) e a regra dos 70% do capital votante para brasileiros.',
    keyTopics: [
      'Câmara × Senado × Congresso Nacional',
      'Imunidades Parlamentares e Poderes de CPI',
      'Comunicação Social na CF/88 (Arts. 220 a 224)',
      'Concessão de Rádio (10 anos) e TV (15 anos) e Propriedade de Empresas de Mídia',
    ],
    glossary: [
      {
        term: 'Imunidade Material (Inviolabilidade)',
        definition:
          'Proteção civil e penal do parlamentar por suas opiniões, palavras e votos proferidos em razão do mandato.',
      },
      {
        term: 'Reserva de Jurisdição',
        definition:
          'Atos que somente um juiz pode determinar (como prisão fora do flagrante, interceptação telefônica e busca domiciliar) — vedados às CPIs.',
      },
      {
        term: 'Conselho de Comunicação Social',
        definition:
          'Órgão auxiliar do Congresso Nacional previsto no art. 224 da CF/88.',
      },
    ],
    mindMapCentral: 'Constitucional para a Câmara',
    mindMapBranches: [
      {
        label: 'Poder Legislativo',
        children: [
          'Câmara: representantes do povo (proporcional, 8 a 70)',
          'Senado: representantes dos Estados/DF (3 por ente, 8 anos)',
          'CPI: 1/3 dos membros, fato determinado, prazo certo',
        ],
      },
      {
        label: 'Art. 220 a 224 (Mídia)',
        children: [
          'Vedada censura política, ideológica e artística',
          'Empresa jornalística: ≥ 70% capital votante brasileiro',
          'Rádio: 10 anos | TV: 15 anos (renovação: Congresso)',
        ],
      },
    ],
    chapters: [
      {
        id: 'ch-const-01-1',
        number: 'Capítulo 1',
        title: 'Congresso, Imunidades Parlamentares e Limites das CPIs',
        estimatedMinutes: 15,
        summaryLead:
          'CPI tem poderes de investigação de juiz, mas NÃO tem poderes de reserva jurisdicional. Separe o que ela PODE do que ela NÃO PODE e gabarite.',
        paragraphs: [
          'O Poder Legislativo federal é **bicameral**: a **Câmara dos Deputados** representa o **povo** (sistema proporcional, mandato de 4 anos, mínimo de 8 e máximo de 70 deputados por estado/DF) e o **Senado Federal** representa os **Estados e o DF** (sistema majoritário, 3 senadores por ente, mandato de 8 anos, renovado de 4 em 4 anos alternadamente por 1/3 e 2/3).',
          'As **imunidades parlamentares** dividem-se em: **material** (inviolabilidade civil e penal por opiniões, palavras e votos com nexo com o mandato) e **formal** (relativa à prisão — só em flagrante de crime inafiançável — e ao processo).',
          'Já a **CPI** exige 3 requisitos cumulativos: **1/3 dos membros** da Casa, **fato determinado** e **prazo certo**. Ela **PODE** quebrar sigilo bancário, fiscal e de dados telefônicos (extrato de ligações), mas **NÃO PODE** decretar prisão (salvo flagrante), interceptação telefônica (escuta), busca domiciliar nem indisponibilidade de bens!',
        ],
        strategicHighlights: [
          'CPI = 1/3 dos membros + fato determinado + prazo certo.',
          'CPI PODE quebrar sigilo bancário, fiscal e registros telefônicos.',
          'CPI NÃO PODE: interceptação telefônica, busca domiciliar, prisão preventiva ou bloqueio de bens.',
        ],
        takeaways: [
          'Câmara (art. 51) autoriza instauração de processo contra Presidente (2/3); Senado (art. 52) processa e julga (impeachment).',
          'Imunidade material exige nexo funcional quando o parlamentar fala fora do Congresso.',
          'CPI não julga nem aplica pena: encaminha conclusões ao Ministério Público.',
        ],
        watchout:
          'Armadilha clássica: confundir "quebra de sigilo de DADOS telefônicos" (extrato de quem ligou para quem → CPI PODE) com "INTERCEPTAÇÃO telefônica" (escuta em tempo real → SÓ JUIZ PODE).',
        memorize: {
          title: 'Regra dos 3 Ps Proibidos à CPI',
          content:
            'CPI não dá: Prisão (fora flagrante), Pesquisa/busca domiciliar e Provas de escuta telefônica (interceptação).',
        },
        naoConfunda: {
          title: 'Competência da Câmara (Art. 51) × Senado (Art. 52)',
          content:
            'No impeachment presidencial: a Câmara AUTORIZA (2/3) e o Senado JULGA (2/3, presidido pelo Presidente do STF).',
        },
        comoCai: {
          title: 'Minoria pode instalar CPI?',
          content:
            'SIM! Preenchidos 1/3 + fato determinado + prazo certo, a instalação é direito público subjetivo das minorias parlamentares — a maioria não pode bloquear.',
        },
        example: {
          title: 'CPI ordena escuta telefônica',
          scenario:
            'Uma CPI da Câmara aprova requerimento determinando interceptação telefônica de investigado e quebra de seu sigilo bancário.',
          analysis:
            'A quebra do sigilo bancário é VÁLIDA (decisão fundamentada do colegiado). A interceptação telefônica é INCONSTITUCIONAL (reserva de jurisdição, art. 5º, XII).',
        },
        legalReferences: ['CF/88, arts. 44 a 58'],
      },
      {
        id: 'ch-const-01-2',
        number: 'Capítulo 2',
        title: 'Comunicação Social na CF/88 (Arts. 220 a 224) — Ouro Puro!',
        estimatedMinutes: 15,
        summaryLead:
          'Este é o capítulo da Constituição escrito sob medida para o seu cargo. Memorize os números: 70%, 10 anos, 15 anos e 2/5!',
        paragraphs: [
          'O **art. 220 da CF/88** blinda a liberdade de expressão e de informação jornalística: **é vedada toda e qualquer censura de natureza política, ideológica e artística**, e os meios de comunicação social **não podem, direta ou indiretamente, ser objeto de monopólio ou oligopólio**.',
          'No **art. 222**, a propriedade de empresa jornalística e de radiodifusão é privativa de **brasileiros natos ou naturalizados há mais de 10 anos**, ou de pessoas jurídicas constituídas sob as leis brasileiras com sede no país — sendo que pelo menos **70% do capital total e do capital votante** devem pertencer a brasileiros natos ou naturalizados há mais de 10 anos (permitindo até **30% de capital estrangeiro**!).',
          'No **art. 223**, a outorga e renovação de concessão de radiodifusão competem ao **Poder Executivo**, mas o ato só produz efeitos legais após **deliberação do Congresso Nacional**. Os prazos são **10 anos para rádio** e **15 anos para televisão**, e a **não renovação** exige aprovação de, no mínimo, **2/5 do Congresso Nacional, em votação nominal**!',
        ],
        strategicHighlights: [
          'Empresa jornalística/radiodifusão: mínimo de 70% brasileiro (nato ou naturalizado >10 anos); até 30% estrangeiro.',
          'Prazo da concessão: 10 anos (RÁDIO) e 15 anos (TV).',
          'Não renovação da concessão: mínimo de 2/5 do Congresso em votação NOMINAL.',
        ],
        takeaways: [
          'Publicação de veículo impresso independe de licença de autoridade (art. 220, § 6º).',
          'Cancelamento de concessão antes do prazo só por decisão JUDICIAL.',
          'O Conselho de Comunicação Social (art. 224) é órgão auxiliar do Congresso Nacional.',
        ],
        watchout:
          'Pegadinha cruel do Cebraspe: dizer que "estrangeiros são proibidos de participar do capital de empresas jornalísticas brasileiras". ERRADO! Desde a EC 36/2002, capital estrangeiro pode deter até 30%!',
        memorize: {
          title: 'Tabela Numérica do Art. 222 e 223',
          content:
            'Naturalizado: >10 anos | Capital brasileiro: ≥70% | Rádio: 10 anos | TV: 15 anos | Não renovar: 2/5 nominal.',
        },
        naoConfunda: {
          title: 'Não Renovação × Cancelamento Antes do Prazo',
          content:
            'Não renovar no fim do prazo = Congresso (2/5 em votação nominal). Cancelar ANTES do vencimento = somente por DECISÃO JUDICIAL!',
        },
        comoCai: {
          title: 'Licença para abrir jornal impresso',
          content:
            'Qualquer item dizendo que jornal ou revista precisa de autorização prévia do governo está ERRADO (art. 220, § 6º).',
        },
        example: {
          title: 'Fusão com grupo estrangeiro',
          scenario:
            'Um fundo estrangeiro compra 25% do capital votante de uma rede de TV brasileira, enquanto 75% seguem com brasileiros natos.',
          analysis:
            'Perfeitamente CONSTITUCIONAL (art. 222, § 1º), pois respeitou o piso de 70% em mãos brasileiras e a gestão editorial permanece privativa de brasileiros.',
        },
        table: {
          title: 'Números Sagrados da Comunicação Social na CF/88',
          headers: ['Regra Constitucional', 'Número / Exigência', 'Artigo'],
          rows: [
            ['Naturalizado proprietário', 'Mais de 10 anos de naturalização', 'Art. 222, caput'],
            ['Capital total e votante brasileiro', 'Pelo menos 70% (estrangeiro até 30%)', 'Art. 222, § 1º'],
            ['Prazo concessão de Rádio', '10 anos', 'Art. 223, § 5º'],
            ['Prazo concessão de TV', '15 anos', 'Art. 223, § 5º'],
            ['Não renovação da concessão', '2/5 do Congresso em votação nominal', 'Art. 223, § 2º'],
          ],
        },
        legalReferences: ['CF/88, arts. 220 a 224'],
      },
      {
        id: 'ch-const-01-3',
        number: 'Capítulo 3',
        title: 'Princípios da Programação e Classificação Indicativa',
        estimatedMinutes: 15,
        summaryLead:
          'Entenda os 4 princípios do art. 221 da CF/88 e a diferença entre censura prévia (proibida) e classificação indicativa (informativa).',
        paragraphs: [
          'O **art. 221 da CF/88** exige que a programação das emissoras de rádio e TV atenda a 4 princípios: preferência a finalidades educativas/artísticas/culturais/informativas; promoção da cultura nacional e regional; regionalização da produção cultural/jornalística; e respeito aos valores éticos e sociais da pessoa e da família.',
          'Outro tema quente do STF no Cebraspe: a **classificação indicativa** de diversões e programas de TV (art. 220, § 3º) tem caráter **exclusivamente indicativo (informativo)** para as famílias. O STF declarou inconstitucional punir emissoras por exibirem programa fora do horário recomendado — a União informa a faixa etária, não impõe censura de horário!',
          'Da mesma forma, o STF derrubou a obrigatoriedade de diploma para exercício do jornalismo (RE 511.961) e a antiga Lei de Imprensa (ADPF 130), reafirmando a **liberdade de imprensa plena** com responsabilização posterior em caso de abuso.',
        ],
        strategicHighlights: [
          'Classificação indicativa é meramente INFORMATIVA (STF, ADI 2404) — não permite punição por horário.',
          'Lei de Imprensa de 1967 não foi recepcionada pela CF/88 (ADPF 130).',
          'Liberdade de imprensa não admite censura prévia, mas admite direito de resposta e indenização posterior.',
        ],
        takeaways: [
          'ADPF 130: liberdade plena de imprensa, sem censura prévia.',
          'ADI 2404: classificação etária orienta os pais, não vincula coercitivamente a grade.',
          'Art. 223 consagra a complementaridade entre sistemas privado, público e estatal de radiodifusão.',
        ],
        watchout:
          'Atenção à pegadinha do art. 223: os sistemas de radiodifusão no Brasil são **TRÊS** (privado, público e estatal), atuando de forma complementar — não apenas dois!',
        memorize: {
          title: '3 Sistemas de Radiodifusão (P-P-E)',
          content:
            'Privado + Público + Estatal em regime de complementaridade (CF/88, art. 223, caput).',
        },
        naoConfunda: {
          title: 'Sistema Público × Sistema Estatal',
          content:
            'Estatal vincula-se à comunicação institucional dos Poderes/governo; Público é autônomo em relação ao governo e ao mercado, focado no interesse social.',
        },
        comoCai: {
          title: 'Jurisprudência do STF sobre classificação indicativa',
          content:
            'Se o item afirmar que o Estado pode multar emissora por exibir programa fora da faixa horária da classificação indicativa, marque ERRADO (ADI 2404/STF).',
        },
        example: {
          title: 'Decisão judicial proibindo reportagem antes de ir ao ar',
          scenario:
            'Um político pede liminar para proibir jornal de publicar reportagem investigativa sobre licitação.',
          analysis:
            'O STF rejeita censura prévia judicial: a regra é publicar livremente e, se houver calúnia ou dano ilícito, responsabilizar depois com direito de resposta e indenização.',
        },
        legalReferences: ['CF/88, arts. 220, 221 e 223', 'STF: ADPF 130 e ADI 2404'],
      },
    ],
    activeRecall: [
      {
        prompt:
          'Quais são os prazos de concessão de rádio e TV na CF/88 e qual o quórum para a NÃO renovação?',
        expectedKeyPoints: [
          'Rádio: 10 anos; Televisão: 15 anos.',
          'Não renovação exige 2/5 do Congresso Nacional em votação nominal.',
        ],
      },
      {
        prompt:
          'Cite dois poderes que uma CPI POSSUI e dois atos que ela NÃO PODE praticar.',
        expectedKeyPoints: [
          'Pode: quebrar sigilo bancário, fiscal e de dados telefônicos.',
          'Não pode: decretar prisão preventiva, interceptação telefônica ou busca domiciliar.',
        ],
      },
    ],
    turboReview: [
      'CPI = 1/3 + fato determinado + prazo certo; quebra sigilo bancário/fiscal, mas NUNCA interceptação telefônica ou busca domiciliar.',
      'Empresa jornalística: ≥70% capital votante brasileiro (nato ou naturalizado >10 anos); até 30% estrangeiro.',
      'Concessão: 10 anos Rádio / 15 anos TV; não renovação = 2/5 nominal no Congresso; cancelamento antecipado = só decisão judicial.',
      'Classificação indicativa é informativa (STF ADI 2404); 3 sistemas complementares (privado, público, estatal).',
    ],
    questions: [
      {
        statement:
          'A não renovação de concessão ou permissão de serviço de radiodifusão sonora e de sons e imagens depende da aprovação de, no mínimo, dois quintos do Congresso Nacional, em votação nominal.',
        correctAnswer: 'CERTO',
        explanation:
          'Literalidade pura do art. 223, § 2º da Constituição Federal.',
        legalBasis: 'CF/88, art. 223, § 2º',
        topic: 'Comunicação Social na CF/88',
        difficulty: 'intermediario',
      },
      {
        statement:
          'Em razão de seus poderes de investigação próprios das autoridades judiciais, uma Comissão Parlamentar de Inquérito pode determinar diretamente a interceptação telefônica de investigados.',
        correctAnswer: 'ERRADO',
        explanation:
          'Interceptação telefônica está sob reserva de jurisdição (art. 5º, XII): só juiz pode autorizar. CPI só pode quebrar sigilo de DADOS telefônicos (registros/extratos).',
        legalBasis: 'CF/88, art. 5º, XII e art. 58, § 3º',
        topic: 'Poderes da CPI',
        difficulty: 'basico',
      },
    ],
    flashcards: [
      {
        front: 'Qual o percentual mínimo de capital brasileiro exigido em empresas jornalísticas e de radiodifusão (art. 222 CF)?',
        back: 'Pelo menos 70% do capital total e votante deve pertencer a brasileiros natos ou naturalizados há mais de 10 anos (até 30% estrangeiro).',
        tags: ['Constitucional', 'ComunicacaoSocial'],
      },
      {
        front: 'Quais os prazos de concessão para Rádio e para TV segundo a CF/88?',
        back: 'Rádio: 10 anos. Televisão: 15 anos.',
        tags: ['Constitucional', 'Radiodifusao'],
      },
    ],
  },

  // 7. 06. Regimento Comum — Aula 01
  {
    id: 'lesson-rc-01',
    subjectId: 'regimento-comum',
    moduleTitle: 'Módulo 01 · Sessões Conjuntas do Congresso',
    order: 1,
    title: 'Mesa do Congresso, Vetos e Comissões Mistas',
    subtitle:
      'Tudo que realmente cai do Regimento Comum do Congresso Nacional (RCCN): quem preside a Mesa, como se vota em sessão conjunta e como funcionam as Comissões Mistas.',
    sourceReference: 'Regimento Comum do Congresso Nacional (Resolução nº 1/1970-CN) · Prof. Caio Mendes',
    estimatedMinutes: 40,
    summary:
      'Regimento Comum é matéria curta e de altíssimo retorno: quem compõe a Mesa do Congresso Nacional, quando Câmara e Senado se reúnem juntos, como os votos são apurados separadamente nas sessões conjuntas e o papel das Comissões Mistas.',
    objectives: [
      'Memorizar a composição da Mesa do Congresso Nacional (art. 57, § 5º, CF/88).',
      'Entender a regra da votação por Casa separada nas sessões conjuntas (começando pela Câmara!).',
      'Dominar o funcionamento das Comissões Mistas (orçamento — CMO — e Medidas Provisórias).',
    ],
    examStrategy:
      'A pegadinha #1 do RCCN é achar que na sessão conjunta os 513 deputados e 81 senadores votam num "bolão único". ERRADO! Os votos são apurados SEPARADAMENTE em cada Casa, começando pela Câmara!',
    keyTopics: [
      'Composição da Mesa do Congresso Nacional',
      'Hipóteses de Sessão Conjunta (CF/88, art. 57, § 3º)',
      'Votação Separada na Sessão Conjunta (Câmara primeiro, depois Senado)',
      'Comissões Mistas: CMO e Comissões de MPs',
    ],
    glossary: [
      {
        term: 'Sessão Conjunta',
        definition:
          'Reunião simultânea de deputados e senadores no plenário da Câmara para deliberar sobre vetos, leis orçamentárias, inauguração da sessão legislativa e elaboração do RCCN.',
      },
      {
        term: 'Mesa do Congresso Nacional',
        definition:
          'Órgão de direção das sessões conjuntas presidido pelo Presidente do Senado Federal, com os demais cargos exercidos alternadamente pelos ocupantes equivalentes da Câmara e do Senado.',
      },
    ],
    mindMapCentral: 'Regimento Comum (RCCN)',
    mindMapBranches: [
      {
        label: 'Mesa do Congresso',
        children: [
          'Presidente: Presidente do SENADO',
          '1º Vice: 1º Vice da CÂMARA',
          '2º Vice: 2º Vice do SENADO',
          '1º Secretário: 1º Secretário da CÂMARA',
        ],
      },
      {
        label: 'Sessão Conjunta',
        children: [
          'Quórum de abertura: 1/6 de CADA Casa',
          'Votos apurados SEPARADAMENTE (Câmara → Senado)',
          'Se Câmara rejeita, nem precisa votar no Senado',
        ],
      },
      {
        label: 'Comissões Mistas',
        children: [
          'Composição paritária (salvo CMO)',
          'Examinam MPs (Res. 1/2002-CN) e Orçamento (PPA, LDO, LOA)',
        ],
      },
    ],
    chapters: [
      {
        id: 'ch-rc-01-1',
        number: 'Capítulo 1',
        title: 'Mesa do Congresso Nacional: Quem Senta em Cada Cadeira',
        estimatedMinutes: 14,
        summaryLead:
          'Macete definitivo: o Presidente do Senado manda no Congresso, e a partir daí os cargos vão alternando (Senado → Câmara → Senado → Câmara)!',
        paragraphs: [
          'Pelo **art. 57, § 5º da CF/88**, a **Mesa do Congresso Nacional** é presidida pelo **Presidente do Senado Federal**, e os demais cargos são exercidos, **alternadamente**, pelos ocupantes de cargos equivalentes na Câmara dos Deputados e no Senado Federal.',
          'Olha como fica fácil memorizar o zigue-zague: **Presidente** = Presidente do **Senado**; **1º Vice-Presidente** = 1º Vice da **Câmara**; **2º Vice-Presidente** = 2º Vice do **Senado**; **1º Secretário** = 1º Secretário da **Câmara**; **2º Secretário** = 2º Secretário do **Senado**; **3º Secretário** = 3º Secretário da **Câmara**; **4º Secretário** = 4º Secretário do **Senado**.',
          'Quando o Congresso se reúne em **sessão conjunta**? Nos casos do art. 57, § 3º: inaugurar a sessão legislativa, elaborar o Regimento Comum, receber o compromisso do Presidente da República, **conhecer do veto** e sobre ele deliberar, além de votar o **Orçamento (PPA, LDO, LOA)**.',
        ],
        strategicHighlights: [
          'Presidente do Congresso Nacional = Presidente do SENADO Federal.',
          'Cargos ímpares (1º Vice, 1º Sec., 3º Sec.) = CÂMARA; cargos pares (2º Vice, 2º Sec., 4º Sec.) = SENADO.',
          'Sessão conjunta NÃO julga impeachment (isso é privativo do Senado!).',
        ],
        takeaways: [
          'Macete dos números: ÍMPAR é Câmara, PAR é Senado (exceto o Presidente, que é do Senado!).',
          'As sessões conjuntas acontecem, em regra, no Plenário da Câmara dos Deputados (que é maior).',
          'Os casos de sessão conjunta são taxativos na Constituição e no RCCN.',
        ],
        watchout:
          'Pegadinha clássica: afirmar que "o Presidente da Câmara dos Deputados preside a Mesa do Congresso Nacional". ERRADO! Quem preside o Congresso é sempre o Presidente do SENADO!',
        memorize: {
          title: 'Macete Ímpar/Par da Mesa do Congresso',
          content:
            'Presidente = Senado. Depois: ÍMPAR = Câmara (1º Vice, 1º Sec, 3º Sec) | PAR = Senado (2º Vice, 2º Sec, 4º Sec).',
        },
        naoConfunda: {
          title: 'Local da Sessão × Quem Preside',
          content:
            'A sessão conjunta acontece no plenário da CÂMARA (porque cabem todos), mas quem senta na cadeira de Presidente é o Presidente do SENADO.',
        },
        comoCai: {
          title: 'Substituição do Presidente do Congresso',
          content:
            'Na ausência do Presidente do Senado, assume o 1º Vice-Presidente da Mesa do Congresso — que é o 1º Vice-Presidente da CÂMARA.',
        },
        example: {
          title: 'Abertura da Sessão Legislativa em 2 de fevereiro',
          scenario:
            'Deputados e senadores reúnem-se no Plenário da Câmara para receber a mensagem do Presidente da República.',
          analysis:
            'Sessão conjunta solene presidida pelo Presidente do Senado Federal (Presidente da Mesa do Congresso Nacional).',
        },
        legalReferences: ['CF/88, art. 57, §§ 3º e 5º', 'RCCN, arts. 1º a 5º'],
      },
      {
        id: 'ch-rc-01-2',
        number: 'Capítulo 2',
        title: 'Quórum de Abertura e Votação Separada na Sessão Conjunta',
        estimatedMinutes: 13,
        summaryLead:
          'Mesmo sentados na mesma sala, Câmara e Senado NUNCA somam seus votos num saco só: cada Casa tem que atingir seu próprio quórum!',
        paragraphs: [
          'Atenção ao número exclusivo do Regimento Comum: para **abrir** uma sessão conjunta do Congresso Nacional, exige-se a presença mínima de **1/6 da composição de CADA Casa** (diferente do 1/10 do Regimento Interno da Câmara!).',
          'Na hora de **votar**, os votos da Câmara e do Senado são **sempre tomados separadamente**, começando pela **Câmara dos Deputados** (salvo na votação de matérias originárias do Senado ou regras específicas). Se a proposta ou a derrubada do veto **não atingir o quórum na Câmara**, ela já é encerrada e nem precisa ser votada pelos senadores!',
          'Por quê? Porque no Congresso bicameral, uma Casa tem 513 membros e a outra tem 81. Se somassem os votos juntos, o Senado jamais teria peso federativo — por isso a apuração é rigorosamente separada.',
        ],
        strategicHighlights: [
          'Quórum de abertura de sessão conjunta = 1/6 de cada Casa (86 deputados e 14 senadores).',
          'Votos são apurados SEPARADAMENTE: primeiro Câmara, depois Senado.',
          'Para derrubar veto: exige maioria absoluta na Câmara (257) E no Senado (41).',
        ],
        takeaways: [
          'Abertura na Câmara (RICD) = 1/10. Abertura no Congresso (RCCN) = 1/6 de cada Casa!',
          'Se a Câmara mantiver o veto (menos de 257 votos pelo "Não"), o veto já está mantido sem precisar da contagem do Senado.',
          'Em sessão conjunta, o quórum de deliberação continua sendo a maioria absoluta de CADA Casa.',
        ],
        watchout:
          'O Cebraspe adora trocar o quórum de abertura da sessão conjunta (1/6 de cada Casa) pelo da Câmara (1/10) ou dizer que os votos dos 594 parlamentares são somados em bloco único.',
        memorize: {
          title: '1/10 (Câmara) × 1/6 de cada Casa (Congresso)',
          content:
            'Sozinha, a Câmara abre com 1/10. Juntos no Congresso, exige-se 1/6 dos Deputados + 1/6 dos Senadores.',
        },
        naoConfunda: {
          title: 'Manter Veto × Derrubar Veto',
          content:
            'Para DERRUBAR veto: precisa de 257 deputados E 41 senadores votando contra o veto. Para MANTER o veto: basta que UMA das Casas não alcance a maioria absoluta para derrubá-lo.',
        },
        comoCai: {
          title: 'Ordem de votação na sessão conjunta',
          content:
            'Regra do RCCN: primeiro vota a Câmara dos Deputados; alcançado o resultado, passa-se à votação do Senado Federal.',
        },
        example: {
          title: 'Votação de veto em sessão conjunta',
          scenario:
            'Na votação de um veto presidencial, 240 deputados votam para derrubar o veto e 60 senadores também votam para derrubá-lo.',
          analysis:
            'O veto é MANTIDO! Mesmo somando 300 votos totais, faltaram votos na Câmara dos Deputados (mínimo de 257).',
        },
        legalReferences: ['RCCN, arts. 28 e 43', 'CF/88, art. 66, § 4º'],
      },
      {
        id: 'ch-rc-01-3',
        number: 'Capítulo 3',
        title: 'Comissões Mistas: Orçamento (CMO) e Medidas Provisórias',
        estimatedMinutes: 13,
        summaryLead:
          'Antes de o Plenário votar Orçamento ou Medida Provisória, o texto passa obrigatoriamente por uma Comissão Mista formada por deputados e senadores.',
        paragraphs: [
          'As **Comissões Mistas** reúnem deputados e senadores para analisar matérias de interesse comum das duas Casas. No Regimento Comum, a regra geral das comissões mistas temporárias é a **composição paritária** (mesmo número de deputados e senadores, ex.: 12 deputados e 12 senadores nas MPs, mais 1 vaga em rodízio).',
          'Atenção à grande exceção permanente: a **Comissão Mista de Planos, Orçamentos Públicos e Fiscalização (CMO)**, prevista no art. 166 da CF/88, analisa o PPA, a LDO e a LOA e **não** é paritária (possui proporção de 3 deputados para cada senador: 30 deputados e 10 senadores).',
          'Sobre **Medidas Provisórias** (Resolução nº 1/2002-CN): o exame prévio por **Comissão Mista** é **obrigatório** segundo o STF (ADI 4029) — o Plenário da Câmara não pode simplesmente pular a Comissão Mista! E a presidência e a relatoria alternam-se entre as Casas (se o Presidente é Senador, o Relator é Deputado, e vice-versa).',
        ],
        strategicHighlights: [
          'Comissão Mista de MP tem parecer prévio OBRIGATÓRIO (STF, ADI 4029).',
          'Presidente e Relator em Comissão Mista são sempre de Casas diferentes.',
          'CMO (Orçamento) é permanente e tem 3 deputados para cada senador.',
        ],
        takeaways: [
          'MP inicia votação em Plenário SEMPRE pela Câmara dos Deputados (art. 62, § 8º, CF).',
          'Prazo da MP: 60 dias prorrogáveis uma vez por igual período (60 + 60).',
          'Na Comissão Mista de MP, o relator e o presidente não podem pertencer à mesma Casa.',
        ],
        watchout:
          'Pegadinha: "A votação de Medida Provisória começa no Senado quando o relator da Comissão Mista for senador". ERRADO! Pelo art. 62, § 8º da CF/88, a votação de MP começa SEMPRE na Câmara dos Deputados.',
        memorize: {
          title: 'Regras de Ouro das Comissões Mistas',
          content:
            'MP: Comissão Mista obrigatória → Plenário da CÂMARA → Plenário do SENADO. Presidente e Relator sempre de Casas opostas.',
        },
        naoConfunda: {
          title: 'Votação de MP × Votação de Veto',
          content:
            'Veto é votado em SESSÃO CONJUNTA do Congresso. Medida Provisória é votada SEPARADAMENTE, primeiro no Plenário da Câmara e depois no Plenário do Senado!',
        },
        comoCai: {
          title: 'Substituição do parecer da Comissão Mista de MP',
          content:
            'O STF decidiu que a Constituição exige efetiva emissão de parecer pela Comissão Mista antes de a MP ir ao Plenário da Câmara.',
        },
        example: {
          title: 'Tramitação de Medida Provisória na prática',
          scenario:
            'O Presidente edita uma MP sobre fomento audiovisual. A Comissão Mista é presidida por um deputado.',
          analysis:
            'O relator obrigatoriamente será um senador. Após o parecer na Comissão Mista, a MP segue primeiro ao Plenário da Câmara dos Deputados e, se aprovada, ao Plenário do Senado.',
        },
        legalReferences: ['CF/88, art. 62, §§ 8º e 9º; art. 166', 'Resolução nº 1/2002-CN'],
      },
    ],
    activeRecall: [
      {
        prompt:
          'Quem preside a Mesa do Congresso Nacional e qual o quórum para abrir uma sessão conjunta?',
        expectedKeyPoints: [
          'Presidente do Senado Federal preside a Mesa do Congresso.',
          'Quórum de abertura: 1/6 de cada Casa.',
        ],
      },
      {
        prompt:
          'Como são apurados os votos em sessão conjunta (ex.: apreciação de veto)?',
        expectedKeyPoints: [
          'Votos são apurados separadamente por Casa (primeiro Câmara, depois Senado).',
          'Não se somam votos de deputados e senadores em bloco único.',
        ],
      },
    ],
    turboReview: [
      'Mesa do Congresso: Presidente = Senado; cargos ímpares = Câmara; cargos pares = Senado.',
      'Sessão conjunta abre com 1/6 de CADA Casa e vota separadamente (Câmara → Senado).',
      'Comissão Mista de MP é obrigatória (STF) e tem Presidente e Relator de Casas diferentes.',
      'MP é votada primeiro no Plenário da Câmara e depois no do Senado (não em sessão conjunta!).',
    ],
    questions: [
      {
        statement:
          'Nas sessões conjuntas do Congresso Nacional destinadas à apreciação de veto presidencial, os votos de deputados e senadores são apurados de forma unificada, bastando a maioria absoluta do total de 594 parlamentares para rejeitar o veto.',
        correctAnswer: 'ERRADO',
        explanation:
          'Os votos são apurados SEPARADAMENTE em cada Casa (exige-se maioria absoluta dos Deputados E maioria absoluta dos Senadores).',
        legalBasis: 'RCCN, art. 43 e CF/88, art. 66, § 4º',
        topic: 'Votação em Sessão Conjunta',
        difficulty: 'basico',
      },
      {
        statement:
          'A Mesa do Congresso Nacional é presidida pelo Presidente do Senado Federal, exercendo os demais cargos alternadamente os ocupantes de cargos equivalentes na Câmara dos Deputados e no Senado Federal.',
        correctAnswer: 'CERTO',
        explanation:
          'Texto literal do art. 57, § 5º da Constituição Federal.',
        legalBasis: 'CF/88, art. 57, § 5º',
        topic: 'Mesa do Congresso Nacional',
        difficulty: 'basico',
      },
    ],
    flashcards: [
      {
        front: 'Qual o quórum de abertura de uma sessão conjunta no Regimento Comum?',
        back: '1/6 da composição de CADA Casa (Câmara e Senado).',
        tags: ['RCCN', 'Quorum'],
      },
      {
        front: 'Em uma Comissão Mista de Medida Provisória, o Presidente e o Relator podem ser da mesma Casa?',
        back: 'NÃO! Pertencem sempre a Casas diferentes (se o Presidente é deputado, o Relator é senador, e vice-versa).',
        tags: ['RCCN', 'ComissaoMista'],
      },
    ],
  },

  // 8. 07. Língua Portuguesa — Aula 01
  {
    id: 'lesson-port-01',
    subjectId: 'lingua-portuguesa',
    moduleTitle: 'Módulo 01 · Interpretação e Reescrita Cebraspe',
    order: 1,
    title: 'Coesão Referencial, Pontuação e Preservação de Sentido',
    subtitle:
      'As 4 regras de ouro do Português do Cebraspe: reescrita, sentido × correção gramatical, pontuação de orações adjetivas e conectivos.',
    sourceReference: 'Português Padrão Cebraspe · Prof. Caio Mendes',
    estimatedMinutes: 40,
    summary:
      'No Cebraspe, Português é ciência exata: você não precisa decorar toda a gramática histórica, mas precisa dominar reescrita (sentido + gramática), vírgula nas orações explicativas/restritivas, pronomes referenciais e valores dos conectivos.',
    objectives: [
      'Aplicar o teste duplo de reescrita (correção gramatical E preservação de sentido).',
      'Diferenciar oração adjetiva restritiva (sem vírgula) de explicativa (com vírgula) — a questão mais repetida da banca.',
      'Dominar substituições de conectivos (concessivos, causais, conclusivos) e regência/crase.',
    ],
    examStrategy:
      'Sempre leia o comando de reescrita duas vezes: o Cebraspe pergunta se "mantém a correção gramatical" (só gramática!) ou se "mantém a correção gramatical E o sentido original" (ambos!).',
    keyTopics: [
      'Teste Duplo da Reescrita (Gramática × Sentido)',
      'Vírgula em Orações Adjetivas (Restritiva × Explicativa)',
      'Conectivos Concessivos, Causais e Adversativos',
      'Crase e Coesão Referencial (onde / cujo / este / esse)',
    ],
    glossary: [
      {
        term: 'Oração Adjetiva Explicativa',
        definition:
          'Vem isolada por vírgulas e generaliza a característica para TODO o conjunto (ex.: "Os deputados, que estudaram o projeto, votaram" = todos estudaram).',
      },
      {
        term: 'Oração Adjetiva Restritiva',
        definition:
          'Sem vírgulas; delimita apenas uma PARTE do conjunto (ex.: "Os deputados que estudaram o projeto votaram" = apenas os que estudaram).',
      },
    ],
    mindMapCentral: 'Português Cebraspe Cirúrgico',
    mindMapBranches: [
      {
        label: 'Pontuação Clássica',
        children: [
          'Adjetiva com vírgula = explicativa (TODOS)',
          'Adjetiva sem vírgula = restritiva (ALGUNS)',
          'NUNCA vírgula entre sujeito e verbo',
        ],
      },
      {
        label: 'Conectivos Campeões',
        children: [
          'Concessão: embora, conquanto, malgrado, posto que (+ subjuntivo)',
          'Causa: visto que, uma vez que, porquanto, já que',
          'Conclusão: logo, portanto, destarte, por conseguinte',
        ],
      },
      {
        label: 'Reescrita',
        children: [
          'Só "correção"? Pode mudar sentido!',
          '"Correção E sentido"? Mudou 1 detalhe = ERRADO!',
        ],
      },
    ],
    chapters: [
      {
        id: 'ch-port-01-1',
        number: 'Capítulo 1',
        title: 'A Vírgula que Muda Tudo: Adjetiva Restritiva × Explicativa',
        estimatedMinutes: 14,
        summaryLead:
          'Se cair uma questão sobre tirar ou colocar vírgula antes de "que", 90% das vezes a banca quer saber se isso muda o SENTIDO (restritivo ↔ explicativo)!',
        paragraphs: [
          'Olhe estas duas frases e veja como uma vírgula muda completamente o mundo: **(A) "Os jornalistas que checaram a fonte publicaram a matéria"** (sem vírgula = **restritiva**: só uma parte dos jornalistas checou). **(B) "Os jornalistas, que checaram a fonte, publicaram a matéria"** (com vírgulas = **explicativa**: TODOS os jornalistas checaram!).',
          'No Cebraspe, essa troca é **gramaticalmente correta** (as duas frases obedecem à gramática!), mas **ALTERA O SENTIDO ORIGINAL**! Por isso, se a banca perguntar: *"A supressão da vírgula antes de ‘que’ manteria a correção gramatical, mas alteraria o sentido do texto"* → **CERTO**!',
          'Já a **vírgula entre sujeito e verbo** (ou entre verbo e objeto direto) é **erro gramatical grave** em qualquer hipótese — salvo quando há um termo intercalado isolado por **DUAS vírgulas** (uma abrindo e outra fechando o aposto ou adjunto adverbial).',
        ],
        strategicHighlights: [
          'Tirar/pôr vírgula em oração adjetiva: mantém a gramática, mas ALTERA o sentido.',
          'Restritiva (sem vírgula) = parte do conjunto; Explicativa (com vírgula) = todo o conjunto.',
          'Termo intercalado entre sujeito e verbo exige DUAS vírgulas (nunca apenas uma).',
        ],
        takeaways: [
          'Leia o comando com lupa: "mantém correção" ≠ "mantém correção e sentido".',
          'Adjunto adverbial deslocado curto (ex.: "Hoje") tem vírgula facultativa; longo (3+ palavras), obrigatória.',
          'Antes de "pois" explicativo ou conclusivo, a vírgula é obrigatória.',
        ],
        watchout:
          'Armadilha clássica: a banca coloca "prejudicaria a correção gramatical" quando na verdade a troca de restritiva para explicativa prejudica apenas o SENTIDO original!',
        memorize: {
          title: 'Regra do "Que" com Vírgula',
          content:
            'Com vírgula = Explicativa (TODA a turma). Sem vírgula = Restritiva (SÓ UM GRUPO). Trocar uma pela outra = gramática OK, sentido ALTERADO.',
        },
        naoConfunda: {
          title: 'Prejudica a Correção × Altera o Sentido',
          content:
            'Se a nova frase continua certa em português mas diz outra coisa, ela MANTÉM a correção gramatical e ALTERA o sentido.',
        },
        comoCai: {
          title: 'Supressão de apenas UMA das duas vírgulas',
          content:
            'Se há um aposto ou adjunto intercalado entre duas vírgulas, retirar SÓ UMA delas SEMPRE gera erro gramatical!',
        },
        example: {
          title: 'Questão estilo Cebraspe',
          scenario:
            'Texto: "Os projetos, que tramitam em urgência, serão votados hoje." Item: "A retirada das vírgulas manteria a correção gramatical, mas alteraria o sentido."',
          analysis:
            'CERTO! Sem as vírgulas, a frase continua gramaticalmente correta, mas passa a restringir a votação apenas aos projetos em urgência (e não a todos).',
        },
      },
      {
        id: 'ch-port-01-2',
        number: 'Capítulo 2',
        title: 'Conectivos Concessivos, Causais e o Perigo do "Posto Que"',
        estimatedMinutes: 13,
        summaryLead:
          'Trocar um conectivo por outro só dá certo se ambos forem da MESMA família lógica E respeitarem o modo verbal (indicativo × subjuntivo).',
        paragraphs: [
          'Os **conectivos concessivos** (ideia de ressalva/contraste que não impede o fato) são os queridinhos do Cebraspe: **embora, ainda que, mesmo que, conquanto, posto que, malgrado, não obstante**. Atenção máxima ao **"posto que"** e ao **"conquanto"**: no padrão culto cobrado pela banca, ambos são **concessivos** (equivalem a *embora*), e **NÃO causais**!',
          'Já os **conectivos adversativos** (**mas, porém, contudo, todavia, entretanto, no entanto**) também indicam oposição, mas ligam orações coordenadas (usando verbo no **indicativo**). Por isso, trocar *"mas"* por *"embora"* normalmente exige **mudar o verbo para o subjuntivo** — se a banca trocar só a conjunção sem ajustar o verbo, o item fica ERRADO!',
          'Nos **causais** temos **porque, já que, visto que, uma vez que, porquanto, como (no início da frase)**. E nos **conclusivos**, **logo, portanto, por conseguinte, assim, destarte, pois (posposto ao verbo)**.',
        ],
        strategicHighlights: [
          'Conquanto e Posto que = CONCESSIVOS (= embora) no Cebraspe.',
          'Porquanto = CAUSAL/EXPLICATIVO (= porque).',
          'Trocar "mas" por "embora" exige ajustar o verbo para o subjuntivo!',
        ],
        takeaways: [
          'Conquanto ≠ Porquanto! (Conquanto = embora; Porquanto = porque).',
          '"Pois" ANTES do verbo = explicativo; "Pois" DEPOIS do verbo (entre vírgulas) = conclusivo (= portanto).',
          '"Visto que" e "uma vez que" são intercambiáveis (ambos causais).',
        ],
        watchout:
          'Cuidado com "Conquanto" e "Porquanto"! Uma letra muda tudo: CONquanto = CONcessão (embora); PORquanto = PORque (causa).',
        memorize: {
          title: 'Dupla Mortal: CONquanto × PORquanto',
          content:
            'CONquanto → CONcessão (= embora) | PORquanto → PORque (= causa/explicação).',
        },
        naoConfunda: {
          title: '"Pois" Explicativo × "Pois" Conclusivo',
          content:
            'Antes do verbo: "Estude, pois a prova vem aí" (= porque). Depois do verbo, entre vírgulas: "Estudou muito; passará, pois" (= portanto).',
        },
        comoCai: {
          title: 'Substituição de "embora" por "todavia"',
          content:
            'Além de mudar a posição do argumento, "embora" pede subjuntivo ("embora chova") e "todavia" pede indicativo ("chove, todavia..."). Troca direta sem ajustar verbo = ERRADO.',
        },
        example: {
          title: 'Teste rápido de conectivo',
          scenario:
            'Frase: "O projeto avançou, conquanto houvesse resistência." Item: "A substituição de \'conquanto\' por \'embora\' mantém sentido e correção."',
          analysis:
            'CERTO! Ambos são concessivos e ambos combinam perfeitamente com o verbo no subjuntivo ("houvesse").',
        },
      },
      {
        id: 'ch-port-01-3',
        number: 'Capítulo 3',
        title: 'Coesão Referencial (Onde, Cujo, Este/Esse) e Crase Sem Medo',
        estimatedMinutes: 13,
        summaryLead:
          'Três macetes rápidos que resolvem 90% das questões de pronomes e crase do Cebraspe em 10 segundos.',
        paragraphs: [
          'Regra #1 de coesão: o pronome **"onde"** só pode retomar **LUGAR FÍSICO** (estático). Se o texto se referir a tempo, situação, lei ou processo, usar "onde" é erro — use **"em que"** ou **"no qual"**. Já **"cujo"** indica **posse**, concorda com o termo *seguinte* e **jamais aceita artigo depois dele** (*"cujo o"* é erro fatal!).',
          'Regra #2 de pronomes demonstrativos: na coesão textual, **"este/esta"** aponta para o que **ainda vai ser dito** (catáfora) ou para o elemento mais próximo; **"esse/essa"** retoma o que **já foi mencionado** (anáfora).',
          'Regra #3 da **crase**: ela é a fusão de preposição `a` + artigo `a`. Teste relâmpago: **troque a palavra feminina por uma masculina** — se virar **"ao"**, tem crase! E lembre das proibições absolutas: **nunca** antes de verbo, palavra masculina, pronomes pessoais/indefinidos e `a` no singular antes de palavra no plural (*"a pessoas"* sem crase; *"às pessoas"* com crase).',
        ],
        strategicHighlights: [
          '"Onde" = apenas lugar físico; para demais casos use "em que".',
          '"Cujo" = posse, NUNCA seguido de artigo ("cujo o" = ERRADO).',
          'Crase proibida: antes de verbo, masculino e "a" singular + plural.',
        ],
        takeaways: [
          'Crase facultativa (macete P-A-N): Pronome possessivo feminino singular ("a/à minha"), Até ("até a/à"), Nome próprio feminino ("a/à Maria").',
          '"Haver" no sentido de existir é impessoal (fica sempre no singular: "houve debates").',
          'Na voz passiva sintética ("Votam-se projetos"), o verbo concorda com o sujeito paciente ("projetos").',
        ],
        watchout:
          'Atenção à crase facultativa: quando a crase é facultativa (ex.: "referiu-se à sua pauta"), retirar o acento mantém a correção gramatical E o sentido!',
        memorize: {
          title: 'Macete da Crase Facultativa (P-A-N)',
          content:
            'Possessivo feminino singular (minha/sua) + Até + Nome próprio feminino → crase facultativa.',
        },
        naoConfunda: {
          title: '"A" + Plural × "Às" + Plural',
          content:
            '"Referiu-se a normas" (sem crase — só preposição) está CERTO! "Referiu-se às normas" (com crase — preposição + artigo) também está CERTO. "Referiu-se à normas" está SEMPRE ERRADO.',
        },
        comoCai: {
          title: 'Substituição de "onde" por "em que"',
          content:
            'Quando "onde" retoma lugar físico ("a Câmara onde trabalha"), trocar por "em que" ou "na qual" mantém correção e sentido!',
        },
        example: {
          title: 'Análise de crase em 5 segundos',
          scenario:
            'Frase: "O relator apresentou emendas à medidas provisórias."',
          analysis:
            'ERRADO! "a" no singular antes de substantivo feminino no plural ("medidas") nunca leva crase. Correto: "a medidas provisórias" ou "às medidas provisórias".',
        },
      },
    ],
    activeRecall: [
      {
        prompt:
          'O que muda ao retirar as vírgulas de uma oração adjetiva explicativa no Cebraspe?',
        expectedKeyPoints: [
          'A frase continua gramaticalmente correta.',
          'O sentido é alterado (passa de explicativo/todo o grupo para restritivo/parte do grupo).',
        ],
      },
      {
        prompt:
          'Diferencie "conquanto" de "porquanto".',
        expectedKeyPoints: [
          'Conquanto = concessão (equivale a "embora").',
          'Porquanto = causa/explicação (equivale a "porque").',
        ],
      },
    ],
    turboReview: [
      'Adjetiva com vírgula (explicativa/todos) × sem vírgula (restritiva/alguns): trocar mantém gramática, muda sentido.',
      'CONquanto = embora (concessão); PORquanto = porque (causa).',
      '"Onde" só para lugar físico; "cujo" nunca aceita artigo depois.',
      'Crase proibida antes de verbo, masculino e "a" singular antes de plural; facultativa no P-A-N.',
    ],
    questions: [
      {
        statement:
          'No período "Os relatórios, que foram auditados pela comissão, serão publicados hoje", a supressão das vírgulas prejudicaria a correção gramatical do texto.',
        correctAnswer: 'ERRADO',
        explanation:
          'A retirada das vírgulas NÃO prejudica a correção gramatical; ela altera apenas o sentido (transformando a oração adjetiva explicativa em restritiva).',
        legalBasis: 'Pontuação de orações subordinadas adjetivas',
        topic: 'Pontuação e Sentido',
        difficulty: 'basico',
      },
      {
        statement:
          'Na frase "O texto foi aprovado, conquanto houvesse divergências", a substituição de "conquanto" por "embora" preserva a correção gramatical e o sentido original.',
        correctAnswer: 'CERTO',
        explanation:
          'Tanto "conquanto" quanto "embora" são conjunções concessivas compatíveis com o subjuntivo ("houvesse").',
        legalBasis: 'Conjunções subordinativas concessivas',
        topic: 'Conectivos e Reescrita',
        difficulty: 'intermediario',
      },
    ],
    flashcards: [
      {
        front: 'Qual a diferença entre "conquanto" e "porquanto"?',
        back: 'Conquanto = embora (concessão). Porquanto = porque (causa/explicação).',
        tags: ['Portugues', 'Conectivos'],
      },
      {
        front: 'Quais são os 3 casos de crase facultativa (macete P-A-N)?',
        back: 'Antes de Pronome possessivo feminino singular, após Até, e antes de Nome próprio feminino.',
        tags: ['Portugues', 'Crase'],
      },
    ],
  },

  // 9. 08. Direito Administrativo — Aula 01
  {
    id: 'lesson-adm-01',
    subjectId: 'direito-administrativo',
    moduleTitle: 'Módulo 01 · Princípios e Transparência',
    order: 1,
    title: 'Regime Jurídico Administrativo e Lei de Acesso à Informação',
    subtitle:
      'Princípios do LIMPE, atos administrativos e a Lei de Acesso à Informação (Lei nº 12.527/2011) com todos os prazos que caem na Câmara.',
    sourceReference: 'CF/88 art. 37 & Lei nº 12.527/2011 (LAI) · Prof. Caio Mendes',
    estimatedMinutes: 40,
    summary:
      'Para o cargo de Jornalista Legislativo, a Lei de Acesso à Informação (LAI) e o princípio da publicidade/impessoalidade são o coração do Direito Administrativo. Aqui você fecha o LIMPE, atos administrativos e todos os prazos da LAI.',
    objectives: [
      'Aplicar os 5 princípios expressos do art. 37 (LIMPE) e a supremacia/indisponibilidade do interesse público.',
      'Diferenciar anulação (ilegalidade) de revogação (conveniência/oportunidade) nos atos administrativos.',
      'Cravar os prazos da LAI: resposta em 20 + 10 dias, recursos em 10 dias e sigilo (5, 15 e 25 anos).',
    ],
    examStrategy:
      'Memorize os prazos da LAI! 20 dias (+10 prorrogáveis) para resposta; sigilo Reservado (5 anos), Secreto (15 anos), Ultrassecreto (25 anos); informação pessoal protegida por até 100 anos.',
    keyTopics: [
      'Princípios Expressos (LIMPE) e Pedras de Toque',
      'Atos Administrativos: Atributos (PATI), Anulação × Revogação',
      'Lei de Acesso à Informação (LAI): Transparência Ativa × Passiva',
      'Prazos da LAI e Classificação de Sigilo (5 / 15 / 25 / 100 anos)',
    ],
    glossary: [
      {
        term: 'Transparência Ativa',
        definition:
          'Divulgação espontânea de informações de interesse coletivo na internet pelo órgão público, independentemente de pedido do cidadão.',
      },
      {
        term: 'Transparência Passiva',
        definition:
          'Fornecimento de informação pública mediante requerimento do interessado (sem exigência de motivação do pedido!).',
      },
      {
        term: 'Autotutela',
        definition:
          'Poder-dever de a Administração anular seus atos ilegais e revogar os inconvenientes/inoportunos (Súmula 473 STF).',
      },
    ],
    mindMapCentral: 'Administrativo & LAI',
    mindMapBranches: [
      {
        label: 'Princípios (LIMPE)',
        children: [
          'Legalidade, Impessoalidade, Moralidade, Publicidade, Eficiência',
          'Supremacia + Indisponibilidade do interesse público',
        ],
      },
      {
        label: 'LAI — Prazos de Ouro',
        children: [
          'Resposta: imediata ou até 20 dias (+10 prorrogáveis)',
          'Recurso contra negativa: 10 dias',
          'Sigilo: Reservado (5) | Secreto (15) | Ultrassecreto (25)',
          'Informação pessoal: até 100 anos',
        ],
      },
    ],
    chapters: [
      {
        id: 'ch-adm-01-1',
        number: 'Capítulo 1',
        title: 'LIMPE, Atos Administrativos e Súmula 473 do STF',
        estimatedMinutes: 14,
        summaryLead:
          'Entenda a diferença entre o particular (faz tudo que a lei não proíbe) e o servidor público (só faz o que a lei autoriza), além de Anulação × Revogação.',
        paragraphs: [
          'O **art. 37 da CF/88** traz os 5 princípios expressos da Administração Pública (**LIMPE**): **Legalidade** (o gestor só age conforme a lei), **Impessoalidade** (finalidade pública e proibição de promoção pessoal), **Moralidade** (boa-fé e probidade), **Publicidade** (regra da transparência) e **Eficiência** (entregar resultado com qualidade).',
          'Sobre **Atos Administrativos**, grave os 4 atributos clássicos (**PATI**): **Presunção de legitimidade** (vale até prova em contrário — presente em TODOS os atos), **Autoexecutoriedade** (executa sem precisar de juiz — só quando a lei prevê ou há urgência), **Tipicidade** e **Imperatividade** (impõe-se independentemente da vontade do particular).',
          'Para fechar: pela **Súmula 473 do STF (Autotutela)**, a Administração **ANULA** atos **ilegais** (efeito retroativo `ex tunc` — pode ser feita pela Administração ou pelo Judiciário) e **REVOGA** atos **legais porém inconvenientes/inoportunos** (efeito para frente `ex nunc` — **SÓ a própria Administração** revoga, nunca o Judiciário!).',
        ],
        strategicHighlights: [
          'LIMPE = Legalidade, Impessoalidade, Moralidade, Publicidade e Eficiência.',
          'Anulação = ilegalidade (ex tunc — Administração ou Judiciário).',
          'Revogação = mérito/conveniência (ex nunc — EXCLUSIVA da Administração).',
        ],
        takeaways: [
          'Judiciário NÃO revoga ato administrativo do Executivo/Legislativo — só anula ilegalidade.',
          'Presunção de legitimidade é relativa (admite prova em contrário).',
          'Autoexecutoriedade NÃO está presente em todos os atos (ex.: cobrar multa exige processo judicial).',
        ],
        watchout:
          'Pegadinha clássica: "O Poder Judiciário pode revogar ato administrativo inconveniente". ERRADO! Revogação é juízo de mérito exclusivo da própria Administração.',
        memorize: {
          title: 'Anular × Revogar em 1 Segundo',
          content:
            'ANular = Ato Ilegal (retroage — Adm + Juiz) | REvogar = REvisão de mérito em ato legal (não retroage — SÓ a Adm).',
        },
        naoConfunda: {
          title: 'Legalidade Pública × Legalidade Privada',
          content:
            'Particular: pode fazer tudo que a lei não proíbe. Administração Pública: só pode fazer o que a lei determina ou autoriza.',
        },
        comoCai: {
          title: 'Todos os atos têm autoexecutoriedade?',
          content:
            'NÃO! Somente presunção de legitimidade e tipicidade são atribuídas à generalidade dos atos; autoexecutoriedade depende de lei ou urgência.',
        },
        example: {
          title: 'Multa administrativa × Interdição de risco iminente',
          scenario:
            'Um órgão interdita restaurante com comida estragada na hora (autoexecutoriedade por urgência), mas precisa ir à Justiça para executar judicialmente a multa não paga.',
          analysis:
            'Perfeito retrato de como a autoexecutoriedade existe em medidas urgentes, mas não na cobrança forçada de multas pecuniárias.',
        },
        legalReferences: ['CF/88, art. 37', 'Súmula 473 do STF'],
      },
      {
        id: 'ch-adm-01-2',
        number: 'Capítulo 2',
        title: 'Lei de Acesso à Informação (LAI): Regra da Publicidade e Prazos',
        estimatedMinutes: 14,
        summaryLead:
          'Na LAI, a publicidade é a regra e o sigilo é a exceção. O cidadão NÃO precisa dizer por que quer a informação!',
        paragraphs: [
          'A **Lei nº 12.527/2011 (LAI)** aplica-se a todos os Poderes (Executivo, **Legislativo**, Judiciário), Tribunais de Contas, Ministério Público e entidades privadas que recebem recursos públicos. Sua diretriz #1 é cristalina: **publicidade como preceito geral e sigilo como exceção**.',
          'Qualquer pessoa pode pedir acesso a informações públicas (**transparência passiva**) e **é expressamente vedada qualquer exigência relativa aos motivos determinantes da solicitação**! O acesso é gratuito (só se cobra custo de reprodução física, se houver).',
          'Grave o calendário da resposta: se a informação estiver disponível, o acesso é **imediato**. Não sendo possível, o órgão tem **até 20 dias**, prorrogáveis por **mais 10 dias** mediante justificativa expressa (total máximo: **30 dias**). Se o pedido for negado, o cidadão tem **10 dias** para recorrer à autoridade hierarquicamente superior.',
        ],
        strategicHighlights: [
          'É PROIBIDO exigir que o cidadão justifique por que quer a informação pública!',
          'Prazo de resposta: imediato ou até 20 dias (+10 prorrogáveis com justificativa).',
          'Prazo de recurso do cidadão contra negativa: 10 dias.',
        ],
        takeaways: [
          'Transparência ativa = portal de dados abertos sem precisar pedir.',
          'A LAI obriga divulgação em formatos abertos e legíveis por máquina (dados abertos!).',
          'Municípios com até 10.000 habitantes têm dispensa de divulgação obrigatória na internet, mas ainda devem cumprir a transparência fiscal e passiva.',
        ],
        watchout:
          'O Cebraspe adora dizer que "o requerente deve demonstrar interesse jurídico pessoal e motivar seu pedido na LAI". ERRADO! É vedado exigir os motivos do pedido de informação de interesse público.',
        memorize: {
          title: 'Relógio da LAI: 20 + 10 → 10',
          content:
            '20 dias para responder (+10 prorrogáveis) | 10 dias para recorrer.',
        },
        naoConfunda: {
          title: 'Transparência Ativa × Passiva',
          content:
            'Ativa = o órgão publica espontaneamente no site. Passiva = o órgão responde quando alguém pede via e-SIC/Fala.BR.',
        },
        comoCai: {
          title: 'Informação gratuita vs. reprodução',
          content:
            'O serviço de busca e fornecimento é gratuito; o órgão só pode cobrar ressarcimento do custo de cópias físicas, isentando quem declarar hipossuficiência.',
        },
        example: {
          title: 'Jornalista pede planilha de diárias na Câmara',
          scenario:
            'Um repórter solicita via LAI dados de diárias pagas no último trimestre sem explicar qual reportagem está fazendo.',
          analysis:
            'Pedido 100% válido! O órgão não pode exigir explicação da pauta e deve responder imediatamente ou em até 20 dias (+10 se justificado).',
        },
        legalReferences: ['Lei nº 12.527/2011, arts. 3º, 10, 11, 12 e 15'],
      },
      {
        id: 'ch-adm-01-3',
        number: 'Capítulo 3',
        title: 'Classificação de Sigilo na LAI (5, 15, 25 e 100 Anos)',
        estimatedMinutes: 12,
        summaryLead:
          'Quatro números que valem ponto certo: Reservado (5), Secreto (15), Ultrassecreto (25) e Dados Pessoais (100 anos)!',
        paragraphs: [
          'Quando uma informação coloca em risco a segurança da sociedade ou do Estado, a LAI permite classificá-la em três graus de sigilo com prazos máximos rígidos: **Reservada: 5 anos**; **Secreta: 15 anos**; **Ultrassecreta: 25 anos** (observação: a ultrassecreta admite prorrogação única pela Comissão Mista de Reavaliação de Informações em casos específicos de soberania/integridade).',
          'Atenção à regra de ouro sobre **direitos humanos**: **NUNCA** podem ser objeto de restrição de acesso informações necessárias à tutela judicial ou administrativa de direitos fundamentais, nem informações sobre **condutas que impliquem violação de direitos humanos** praticada por agentes públicos!',
          'Por fim, **informações pessoais** relativas à intimidade, vida privada, honra e imagem têm acesso restrito independentemente de classificação pelo prazo máximo de **100 anos** a contar da data de produção.',
        ],
        strategicHighlights: [
          'Sigilo de Estado: Reservada (5 anos) | Secreta (15 anos) | Ultrassecreta (25 anos).',
          'Informação pessoal (intimidade/privacidade): restrição de até 100 anos (independe de classificação).',
          'Violação de direitos humanos por agente público NUNCA pode ficar sob sigilo.',
        ],
        takeaways: [
          'A classificação deve escolher sempre o critério MENOS restritivo possível.',
          'Informação pessoal pode ser liberada antes de 100 anos com consentimento expresso da pessoa ou em hipóteses legais (ex.: defesa de direitos humanos, ordem judicial).',
          'Transcorrido o prazo de sigilo, a informação torna-se automaticamente pública.',
        ],
        watchout:
          'Pegadinha clássica: dizer que "informação pessoal precisa ser formalmente classificada como ultrassecreta para ter sigilo de 100 anos". ERRADO! Ela tem acesso restrito por até 100 anos INDEPENDENTEMENTE de classificação!',
        memorize: {
          title: 'Escada R-S-U-P (5 · 15 · 25 · 100)',
          content:
            'Reservada = 5 | Secreta = 15 | Ultrassecreta = 25 | Pessoal = até 100 anos.',
        },
        naoConfunda: {
          title: 'Informação Sigilosa × Informação Pessoal',
          content:
            'Sigilosa protege segurança do Estado/sociedade (5, 15, 25 anos e exige ato formal de classificação). Pessoal protege intimidade do indivíduo (até 100 anos, sem ato de classificação).',
        },
        comoCai: {
          title: 'Sigilo sobre violação de direitos humanos',
          content:
            'Qualquer item dizendo que documentos sobre violação de direitos humanos por agentes públicos podem ser classificados como ultrassecretos está ERRADO (art. 21, parágrafo único).',
        },
        example: {
          title: 'Pedido de acesso a prontuário médico de servidor',
          scenario:
            'Um cidadão solicita cópia do prontuário médico de um servidor público alegando a regra da publicidade.',
          analysis:
            'Acesso negado com amparo no art. 31 da LAI: dado de saúde diz respeito à intimidade/vida privada (informação pessoal restrita por até 100 anos).',
        },
        table: {
          title: 'Prazos Máximos de Restrição na LAI',
          headers: ['Categoria', 'Prazo Máximo', 'Exige Classificação Formal?'],
          rows: [
            ['Reservada', '5 anos', 'Sim'],
            ['Secreta', '15 anos', 'Sim'],
            ['Ultrassecreta', '25 anos', 'Sim'],
            ['Informação Pessoal', 'Até 100 anos', 'Não (independe de classificação)'],
          ],
        },
        legalReferences: ['Lei nº 12.527/2011, arts. 21, 24 e 31'],
      },
    ],
    activeRecall: [
      {
        prompt:
          'Quais são os prazos máximos da LAI para resposta ao pedido de acesso e para os graus de sigilo Reservado, Secreto e Ultrassecreto?',
        expectedKeyPoints: [
          'Resposta: imediata ou até 20 dias (+10 prorrogáveis com justificativa).',
          'Sigilo: Reservado 5 anos, Secreto 15 anos, Ultrassecreto 25 anos (e pessoal até 100 anos).',
        ],
      },
      {
        prompt:
          'O órgão público pode exigir que o jornalista explique o motivo do seu pedido de informação na LAI?',
        expectedKeyPoints: [
          'Não — o art. 10, § 3º da LAI veda expressamente qualquer exigência sobre os motivos do pedido de informação de interesse público.',
        ],
      },
    ],
    turboReview: [
      'Anulação = ato ilegal (ex tunc — Adm/Juiz); Revogação = ato legal inconveniente (ex nunc — SÓ Adm).',
      'LAI: publicidade é regra, sigilo é exceção; PROIBIDO exigir motivação do requerente.',
      'Prazos LAI: resposta 20 dias (+10); recurso 10 dias; sigilo 5 / 15 / 25 anos; pessoal até 100 anos.',
      'Violação de direitos humanos por agente público NUNCA pode ser posta sob sigilo.',
    ],
    questions: [
      {
        statement:
          'Nos termos da Lei de Acesso à Informação, são vedadas quaisquer exigências relativas aos motivos determinantes da solicitação de informações de interesse público.',
        correctAnswer: 'CERTO',
        explanation:
          'Literalidade do art. 10, § 3º da Lei nº 12.527/2011.',
        legalBasis: 'Lei nº 12.527/2011, art. 10, § 3º',
        topic: 'Lei de Acesso à Informação',
        difficulty: 'basico',
      },
      {
        statement:
          'As informações pessoais relativas à intimidade e à vida privada somente podem ter acesso restrito pelo prazo de até 100 anos caso sejam formalmente classificadas no grau ultrassecreto.',
        correctAnswer: 'ERRADO',
        explanation:
          'Pelo art. 31, § 1º, I da LAI, informações pessoais têm acesso restrito por até 100 anos INDEPENDENTEMENTE de classificação de sigilo.',
        legalBasis: 'Lei nº 12.527/2011, art. 31, § 1º, I',
        topic: 'Informação Pessoal na LAI',
        difficulty: 'intermediario',
      },
    ],
    flashcards: [
      {
        front: 'Qual o prazo de resposta na LAI quando a informação não está disponível imediatamente?',
        back: 'Até 20 dias, prorrogável por mais 10 dias mediante justificativa expressa (máximo 30 dias).',
        tags: ['Administrativo', 'LAI'],
      },
      {
        front: 'Quais os prazos máximos dos graus Reservado, Secreto, Ultrassecreto e Informação Pessoal na LAI?',
        back: 'Reservado: 5 anos | Secreto: 15 anos | Ultrassecreto: 25 anos | Pessoal: até 100 anos (sem precisar classificar).',
        tags: ['Administrativo', 'LAI'],
      },
    ],
  },

  // 10. 09. Administração Pública — Aula 01
  {
    id: 'lesson-admpub-01',
    subjectId: 'administracao-publica',
    moduleTitle: 'Módulo 01 · Governança e Transparência',
    order: 1,
    title: 'Governança Pública, Accountability e Gestão Estratégica',
    subtitle:
      'Modelos de administração (patrimonialista, burocrática, gerencial), governança (Liderança, Estratégia e Controle) e os 3 tipos de accountability.',
    sourceReference: 'Administração Pública & Governança (TCU) · Prof. Caio Mendes',
    estimatedMinutes: 35,
    summary:
      'Direto ao que o Cebraspe cobra em Administração Pública: os três modelos históricos de Estado, a diferença entre governança e gestão, os 3 tipos de accountability e a diferença entre eficiência, eficácia e efetividade (os 3 Es).',
    objectives: [
      'Diferenciar administração patrimonialista, burocrática e gerencial sem confusão.',
      'Separar governança (direção/monitoramento) de gestão (execução cotidiana) no padrão TCU.',
      'Dominar accountability horizontal, vertical e societal, além dos 3 Es (eficiência, eficácia, efetividade).',
    ],
    examStrategy:
      'O Cebraspe adora misturar os 3 Es (Eficiência = meio/custo; Eficácia = meta cumprida; Efetividade = impacto real na sociedade) e dizer que o modelo gerencial "eliminou" a burocracia (ERRADO: ele preservou princípios burocráticos como o concurso público!).',
    keyTopics: [
      'Patrimonialismo × Burocracia × Gerencialismo',
      'Governança Pública × Gestão (Mecanismos: Liderança, Estratégia e Controle)',
      'Accountability Vertical, Horizontal e Societal',
      'Os 3 Es: Eficiência, Eficácia e Efetividade',
    ],
    glossary: [
      {
        term: 'Accountability',
        definition:
          'Obrigação dos agentes públicos de prestar contas de forma transparente e responsabilizar-se pelos resultados e atos praticados.',
      },
      {
        term: 'Governança Pública',
        definition:
          'Conjunto de mecanismos de liderança, estratégia e controle postos em prática para avaliar, direcionar e monitorar a gestão pública.',
      },
    ],
    mindMapCentral: 'Administração Pública Moderna',
    mindMapBranches: [
      {
        label: 'Modelos de Estado',
        children: [
          'Patrimonialista: confunde público e privado (nepotismo)',
          'Burocrática: foco em normas, processos e impessoalidade',
          'Gerencial: foco em resultados e cidadão-usuário',
        ],
      },
      {
        label: 'Accountability',
        children: [
          'Vertical: voto / cidadão → governante',
          'Horizontal: freios e contrapesos (TCU, MP, Legislativo)',
          'Societal: imprensa, ONGs e controle social',
        ],
      },
      {
        label: 'Os 3 Es',
        children: [
          'Eficiência: fazer CERTO (menor custo/tempo)',
          'Eficácia: atingir a META',
          'Efetividade: transformar a REALIDADE social',
        ],
      },
    ],
    chapters: [
      {
        id: 'ch-admpub-01-1',
        number: 'Capítulo 1',
        title: 'Do Patrimonialismo ao Gerencialismo (Sem Rompimento Total!)',
        estimatedMinutes: 12,
        summaryLead:
          'Cada modelo surgiu para corrigir o defeito do anterior — mas o modelo gerencial NÃO destruiu a burocracia, ele construiu sobre ela!',
        paragraphs: [
          'A evolução da Administração Pública brasileira passa por 3 grandes modelos: o **Patrimonialista** (confusão entre o bem público e o bolso do governante — nepotismo e corrupção), o **Burocrático** (Max Weber / DASP na Era Vargas — criou concurso público, impessoalidade e regras escritas, mas gerou excesso de papelada e foco nos *meios*) e o **Gerencial** (Reforma de 1995 / Bresser-Pereira — deslocou o foco para **resultados**, qualidade e **cidadão**).',
          'Pegadinha clássica do Cebraspe: o modelo gerencial **não rompe integralmente** com a administração burocrática! Ele mantém pilares burocráticos essenciais (como meritocracia, concurso público e carreiras estruturadas), mas substitui o controle rígido a priori de processos pelo **controle a posteriori de resultados**.',
        ],
        strategicHighlights: [
          'Patrimonialismo = confusão público/privado; Burocracia = foco em processos; Gerencial = foco em resultados.',
          'O gerencialismo NÃO elimina a burocracia — preserva concurso, mérito e impessoalidade.',
          'Os 3 modelos convivem parcialmente na prática brasileira (não houve substituição estanque).',
        ],
        takeaways: [
          'Burocracia combate o patrimonialismo; Gerencialismo corrige as disfunções (lentidão/rigidez) da burocracia.',
          'No gerencialismo, o controle deixa de ser só burocrático (meios) e foca em metas e resultados.',
          'Nova Governança Pública (NGP) enfatiza redes, coprodução com a sociedade e transparência.',
        ],
        watchout:
          'Se o item afirmar que "a administração gerencial rompeu totalmente com os princípios da administração burocrática", marque ERRADO!',
        memorize: {
          title: 'Foco de Cada Modelo',
          content:
            'Patrimonialista = governante | Burocrático = normas/meios | Gerencial = resultados/cidadão.',
        },
        naoConfunda: {
          title: 'Disfunção da Burocracia × Conceito de Burocracia',
          content:
            'Burocracia no sentido técnico (Weber) é positiva: impessoalidade, regras claras e profissionalismo. Lentidão e excesso de carimbos são DISFUNÇÕES da burocracia.',
        },
        comoCai: {
          title: 'Coexistência dos modelos',
          content:
            'O Cebraspe considera CERTO afirmar que traços patrimonialistas, burocráticos e gerenciais ainda coexistem na administração brasileira.',
        },
        example: {
          title: 'Concurso público + metas de entrega',
          scenario:
            'A Câmara seleciona analistas por concurso público impessoal e avalia a diretoria de comunicação por metas de alcance e transparência.',
          analysis:
            'Combinação perfeita: núcleo burocrático (concurso/mérito) aliado a gestão gerencial (foco em resultados para o cidadão).',
        },
      },
      {
        id: 'ch-admpub-01-2',
        number: 'Capítulo 2',
        title: 'Governança Pública × Gestão e os 3 Tipos de Accountability',
        estimatedMinutes: 12,
        summaryLead:
          'Governança define o RUMO (avaliar, direcionar e monitorar); Gestão toca o BARCO no dia a dia (planejar, executar e controlar).',
        paragraphs: [
          'No referencial do **TCU** e do Decreto nº 9.203/2017, **governança pública** não se confunde com gestão. A **governança** exerce 3 funções superiores — **avaliar, direcionar e monitorar** — por meio de 3 mecanismos: **Liderança, Estratégia e Controle** (macete **LEC**). Já a **gestão** planeja, executa e controla as rotinas para entregar o que a governança direcionou.',
          'Outro tema com altíssima conexão com o jornalismo é a **accountability** (prestação de contas + responsabilização), que tem 3 dimensões clássicas: **Vertical** (cidadãos controlando governantes pelo voto e plebiscitos), **Horizontal** (órgãos estatais de mesmo nível fiscalizando uns aos outros — Congresso, TCU, Ministério Público, Judiciário) e **Societal** (imprensa livre, ONGs, conselhos e sociedade civil cobrando transparência de forma contínua!).',
        ],
        strategicHighlights: [
          'Governança (ADM): Avaliar, Direcionar e Monitorar — mecanismos LEC (Liderança, Estratégia, Controle).',
          'Accountability Vertical = voto; Horizontal = freios e contrapesos (TCU/MP/Congresso); Societal = IMPRENSA e sociedade civil.',
        ],
        takeaways: [
          'O jornalismo investigativo e legislativo é o motor da accountability societal!',
          'Governança ≠ Governabilidade (governabilidade = apoio político/legitimidade para governar; governança = capacidade técnica/institucional de implementar políticas).',
        ],
        watchout:
          'Pegadinha eterna do Cebraspe: trocar Governança (capacidade técnica/administrativa e arranjos de direção) por Governabilidade (apoio político e legitimidade do governo).',
        memorize: {
          title: 'Funções da Governança (ADM) e Mecanismos (LEC)',
          content:
            'Funções: Avaliar, Direcionar, Monitorar. Mecanismos: Liderança, Estratégia, Controle.',
        },
        naoConfunda: {
          title: 'Governabilidade × Governança',
          content:
            'Governabilidade = POLÍTICA (apoio no Congresso e legitimidade popular). Governança = TÉCNICA/INSTITUCIONAL (capacidade de formular, direcionar e entregar políticas).',
        },
        comoCai: {
          title: 'Papel da imprensa na accountability',
          content:
            'A atuação da mídia independente e de organizações civis expondo irregularidades caracteriza a accountability SOCIETAL (não vertical nem horizontal).',
        },
        example: {
          title: 'Os 3 tipos de accountability no mesmo caso',
          scenario:
            'Uma reportagem revela sobrepreço em contrato; o TCU abre auditoria e aplica multa; nas eleições seguintes, o eleitor não reelege o responsável.',
          analysis:
            'Reportagem = Societal | TCU = Horizontal | Voto do eleitor = Vertical.',
        },
      },
      {
        id: 'ch-admpub-01-3',
        number: 'Capítulo 3',
        title: 'Os 3 Es da Gestão Pública: Eficiência, Eficácia e Efetividade',
        estimatedMinutes: 11,
        summaryLead:
          'Guarde com um exemplo de vacinação e nunca mais erre uma questão de indicadores de desempenho na sua vida!',
        paragraphs: [
          'Imagine uma campanha de vacinação: **Eficiência** olha para os **MEIOS** (comprar a vacina pelo menor custo, sem desperdício de seringas ou tempo). **Eficácia** olha para as **METAS** (vacinar 100% da meta de 1 milhão de doses previstas no plano). **Efetividade** olha para o **IMPACTO REAL NA SOCIEDADE** (reduzir de verdade as internações e mortes pela doença!).',
          'É totalmente possível ser **eficiente e eficaz**, mas **não efetivo** — por exemplo, a Câmara lança um portal barato (eficiente) dentro do prazo previsto (eficaz), mas com linguagem tão complicada que nenhum cidadão consegue usar para acompanhar projetos (zero efetividade!).',
        ],
        strategicHighlights: [
          'Eficiência = fazer certo (custos, meios, recursos).',
          'Eficácia = cumprir a meta/resultado previsto.',
          'Efetividade = gerar impacto real e transformação na vida do cidadão.',
        ],
        takeaways: [
          'Eficiência (meios) → Eficácia (metas/saídas) → Efetividade (impacto social).',
          'Economicidade = minimizar custos dos insumos mantendo qualidade (ligada à eficiência).',
        ],
        watchout:
          'O Cebraspe troca "eficácia" por "efetividade": lembre que cumprir a meta do projeto é EFICÁCIA; transformar a realidade do cidadão é EFETIVIDADE.',
        memorize: {
          title: 'Escada dos 3 Es',
          content:
            'Eficiência = Meios/Custo | Eficácia = Meta Cumprida | Efetividade = Impacto no Cidadão.',
        },
        naoConfunda: {
          title: 'Eficácia × Efetividade',
          content:
            'Publicar 500 reportagens no ano (meta batida) = Eficácia. Aumentar a compreensão e participação cidadã no Legislativo = Efetividade.',
        },
        comoCai: {
          title: 'Indicador de impacto',
          content:
            'Sempre que o enunciado mencionar "impacto social", "mudança na realidade da população" ou "valor público gerado", a resposta é EFETIVIDADE.',
        },
        example: {
          title: 'Campanha de transparência na Câmara',
          scenario:
            'A equipe gastou 20% abaixo do orçamento (Eficiência), publicou todos os 12 painéis previstos no cronograma (Eficácia) e dobrou a participação popular nas audiências (Efetividade).',
          analysis:
            'Os três indicadores atuam em camadas complementares: recursos → entregas → impacto.',
        },
      },
    ],
    activeRecall: [
      {
        prompt:
          'Diferencie Accountability Vertical, Horizontal e Societal em uma frase cada.',
        expectedKeyPoints: [
          'Vertical: cidadão controla governante pelo voto/eleições.',
          'Horizontal: órgãos estatais fiscalizam uns aos outros (TCU, MP, Legislativo).',
          'Societal: imprensa, ONGs e sociedade civil cobram contas de forma contínua.',
        ],
      },
      {
        prompt:
          'Qual a diferença entre Governança e Governabilidade?',
        expectedKeyPoints: [
          'Governabilidade refere-se à dimensão política (apoio/legitimidade).',
          'Governança refere-se à capacidade institucional/técnica (liderança, estratégia e controle).',
        ],
      },
    ],
    turboReview: [
      'Gerencialismo NÃO rompeu totalmente com a burocracia — preservou concurso público e meritocracia.',
      'Governança = Avaliar, Direcionar, Monitorar (LEC: Liderança, Estratégia, Controle); Governabilidade = apoio político.',
      'Accountability: Vertical (voto) | Horizontal (TCU/MP/Congresso) | Societal (imprensa e sociedade civil).',
      '3 Es: Eficiência (meios/custo) | Eficácia (meta) | Efetividade (impacto real na sociedade).',
    ],
    questions: [
      {
        statement:
          'A fiscalização exercida continuamente pela imprensa independente e por organizações da sociedade civil sobre os atos dos gestores públicos caracteriza a dimensão societal da accountability.',
        correctAnswer: 'CERTO',
        explanation:
          'Perfeito! A accountability societal ocorre fora das eleições (vertical) e fora dos órgãos estatais (horizontal), envolvendo mídia, ONGs e movimentos sociais.',
        legalBasis: 'Teoria da Accountability (Smulovitz & Peruzzotti)',
        topic: 'Accountability',
        difficulty: 'basico',
      },
      {
        statement:
          'A administração pública gerencial promoveu ruptura absoluta com o modelo burocrático, eliminando critérios impessoais como o concurso público e as carreiras estruturadas.',
        correctAnswer: 'ERRADO',
        explanation:
          'O modelo gerencial apoia-se em princípios burocráticos essenciais (meritocracia, impessoalidade, concurso) enquanto flexibiliza processos para focar em resultados.',
        legalBasis: 'PDRAE (1995) e Teoria da Administração Pública',
        topic: 'Modelos de Administração Pública',
        difficulty: 'basico',
      },
    ],
    flashcards: [
      {
        front: 'Quais são os 3 mecanismos da Governança Pública (macete LEC)?',
        back: 'Liderança, Estratégia e Controle (com funções de Avaliar, Direcionar e Monitorar).',
        tags: ['AdmPublica', 'Governanca'],
      },
      {
        front: 'Qual a diferença entre Eficiência, Eficácia e Efetividade?',
        back: 'Eficiência = fazer com menos custo/meios. Eficácia = atingir a meta prevista. Efetividade = gerar impacto real na sociedade.',
        tags: ['AdmPublica', 'Indicadores'],
      },
    ],
  },

  // 11. 10. Ciência Política — Aula 01
  {
    id: 'lesson-cp-01',
    subjectId: 'ciencia-politica',
    moduleTitle: 'Módulo 01 · Democracia e Opinião Pública',
    order: 1,
    title: 'Representação Parlamentar, Partidos e Esfera Pública',
    subtitle:
      'Sistemas eleitorais (proporcional × majoritário), presidencialismo de coalizão, esfera pública (Habermas) e poliarquia (Robert Dahl).',
    sourceReference: 'Ciência Política & Democracia · Prof. Caio Mendes',
    estimatedMinutes: 35,
    summary:
      'Os conceitos-chave que unem Ciência Política, Congresso Nacional e Jornalismo: como elegemos deputados e senadores, o que é presidencialismo de coalizão, esfera pública de Habermas e democracia poliárquica de Robert Dahl.',
    objectives: [
      'Diferenciar sistema eleitoral proporcional (Câmara) e majoritário (Senado e Executivo).',
      'Compreender o presidencialismo de coalizão brasileiro e a dinâmica entre Executivo e Legislativo.',
      'Aplicar os conceitos de Esfera Pública (Habermas) e Poliarquia (Dahl) à comunicação política.',
    ],
    examStrategy:
      'Ligue Ciência Política ao funcionamento real do Brasil: Câmara usa sistema proporcional de lista aberta; Senado usa majoritário simples; Poliarquia de Dahl exige 2 pilares (contestação pública + participação/inclusividade).',
    keyTopics: [
      'Sistemas Eleitorais: Proporcional × Majoritário',
      'Presidencialismo de Coalizão e Multipartidarismo',
      'Esfera Pública (Jürgen Habermas) e Opinião Pública',
      'Poliarquia (Robert Dahl) e Democracia Contemporânea',
    ],
    glossary: [
      {
        term: 'Poliarquia (Robert Dahl)',
        definition:
          'Conceito empírico de democracia real caracterizado por dois eixos: ampla contestação pública (oposição livre) e inclusividade (direito amplo ao voto e participação).',
      },
      {
        term: 'Esfera Pública (Habermas)',
        definition:
          'Espaço simbólico mediador entre a sociedade civil e o Estado onde cidadãos debatem racionalmente assuntos de interesse coletivo.',
      },
    ],
    mindMapCentral: 'Ciência Política & Parlamento',
    mindMapBranches: [
      {
        label: 'Sistemas Eleitorais no Brasil',
        children: [
          'Proporcional (lista aberta): Deputados e Vereadores',
          'Majoritário simples (1 turno): Senadores e prefeitos ≤200 mil',
          'Majoritário absoluto (2 turnos): Presidente, Governadores, prefeitos >200 mil',
        ],
      },
      {
        label: 'Autores Clássicos',
        children: [
          'Habermas: Esfera Pública e razão comunicativa',
          'Robert Dahl: Poliarquia (contestação + participação)',
          'Sérgio Abranches: Presidencialismo de Coalizão',
        ],
      },
    ],
    chapters: [
      {
        id: 'ch-cp-01-1',
        number: 'Capítulo 1',
        title: 'Sistemas Eleitorais e o Presidencialismo de Coalizão',
        estimatedMinutes: 12,
        summaryLead:
          'Por que existem tantos partidos na Câmara e o Presidente precisa negociar alianças? A resposta está na combinação entre presidencialismo + sistema proporcional!',
        paragraphs: [
          'No Brasil, usamos dois sistemas eleitorais distintos: o **sistema majoritário** (vence quem tem mais votos — **absoluto** com 2º turno para Presidente, Governadores e prefeitos de cidades com >200 mil eleitores; **simples/relativo** em turno único para **Senadores**) e o **sistema proporcional de lista aberta** para **Deputados Federais**, Estaduais/Distritais e Vereadores.',
          'O sistema proporcional busca garantir que **minorias ideológicas e sociais** tenham assento na Câmara proporcionalmente aos votos de cada partido/federação (usando o quociente eleitoral e partidário). Como efeito colateral, ele gera um **multipartidarismo fragmentado**.',
          'Daí nasce o conceito famoso de Sérgio Abranches: o **Presidencialismo de Coalizão**. Como o partido do Presidente raramente tem maioria sozinho na Câmara e no Senado, governar exige montar **coalizões multipartidárias** no Congresso para aprovar leis e o Orçamento.',
        ],
        strategicHighlights: [
          'Deputados = sistema proporcional (lista aberta); Senadores = majoritário simples (1 turno).',
          'Presidencialismo de coalizão = Presidente + multipartidarismo exige alianças parlamentares.',
          'Cláusula de desempenho (EC 97/2017) reduz a fragmentação restringindo fundo partidário e tempo de TV.',
        ],
        takeaways: [
          'No sistema proporcional, o voto conta primeiro para o partido/federação (quociente eleitoral).',
          'Presidencialismo separa chefia de Estado e Governo? NÃO! No presidencialismo o Presidente acumula ambas; quem separa é o PARLAMENTARISMO.',
        ],
        watchout:
          'Cuidado! No Senado Federal, a eleição é pelo sistema **majoritário SIMPLES** (não existe 2º turno para senador!).',
        memorize: {
          title: 'Mapa Eleitoral do Congresso',
          content:
            'Câmara = Proporcional (lista aberta, 4 anos) | Senado = Majoritário simples (1 turno, 8 anos).',
        },
        naoConfunda: {
          title: 'Presidencialismo × Parlamentarismo',
          content:
            'Presidencialismo: Presidente acumula Chefia de Estado e de Governo (mandato fixo). Parlamentarismo: Chefe de Estado (Presidente/Rei) separado do Chefe de Governo (Primeiro-Ministro, que depende da confiança do Parlamento).',
        },
        comoCai: {
          title: 'Efeito do sistema proporcional',
          content:
            'O sistema proporcional privilegia a representatividade das minorias e a diversidade partidária, enquanto o majoritário favorece a formação de maiorias mais concentradas.',
        },
        example: {
          title: 'Federações partidárias na Câmara',
          scenario:
            'Dois partidos formam federação partidária para disputar a eleição da Câmara dos Deputados.',
          analysis:
            'Eles atuam como um único partido por no mínimo 4 anos em todo o país, somando votos para atingir a cláusula de desempenho e o quociente eleitoral.',
        },
      },
      {
        id: 'ch-cp-01-2',
        number: 'Capítulo 2',
        title: 'Esfera Pública (Habermas), Poliarquia (Dahl) e Mídia',
        estimatedMinutes: 12,
        summaryLead:
          'Democracia não é só apertar botão na urna de 4 em 4 anos: exige imprensa livre, oposição garantida e debate público qualificado.',
        paragraphs: [
          'Para **Jürgen Habermas**, a **Esfera Pública** é o espaço social entre a vida privada e o Estado no qual cidadãos livres debatem questões coletivas buscando entendimento racional, formando a **opinião pública**. Numa democracia midiática e digital, os veículos públicos e o jornalismo qualificado são essenciais para evitar a colonização desse espaço apenas por interesses comerciais ou desinformação.',
          'Já **Robert Dahl** criou o conceito de **Poliarquia** para medir democracias reais a partir de **duas dimensões**: (1) **Contestação Pública** (liberdade de expressão, imprensa independente, oposição legal e eleições limpas) e (2) **Participação / Inclusividade** (sufrágio universal — quem tem direito de votar e ser votado).',
          'Repare na conexão direta com seu concurso: para Dahl, **fontes alternativas de informação** (imprensa plural e independente de controle estatal exclusivo) são um dos 8 requisitos institucionais indispensáveis para existir uma democracia!',
        ],
        strategicHighlights: [
          'Poliarquia (Dahl) = Contestação Pública (oposição/liberdade) + Inclusividade (participação ampla).',
          'Fontes alternativas de informação são requisito institucional obrigatório da Poliarquia.',
          'Esfera Pública (Habermas) = arena de debate racional entre sociedade civil e Estado.',
        ],
        takeaways: [
          'Sem imprensa plural e liberdade de expressão, eleições isoladas não configuram poliarquia.',
          'Democracia deliberativa (Habermas) valoriza o argumento público e a transparência decisória, além do voto.',
        ],
        watchout:
          'Pegadinha: dizer que "para Robert Dahl, basta a existência de eleições periódicas para caracterizar uma poliarquia". ERRADO! Exige também liberdade de expressão, fontes alternativas de informação, direito de oposição e sufrágio inclusivo.',
        memorize: {
          title: 'Dois Eixos da Poliarquia (Dahl)',
          content:
            'Contestação Pública (liberdade de discordar/informar) + Participação/Inclusividade (todos podem votar).',
        },
        naoConfunda: {
          title: 'Esfera Pública × Esfera Estatal',
          content:
            'A esfera pública de Habermas NÃO se confunde com o governo/Estado: ela é o espaço da sociedade civil que critica, fiscaliza e orienta o poder estatal.',
        },
        comoCai: {
          title: 'Opinião pública e redes digitais',
          content:
            'Na ciência política contemporânea, câmaras de eco e bolhas algorítmicas fragmentam a esfera pública e desafiam o jornalismo público a reconstruir bases factuais comuns.',
        },
        example: {
          title: 'Audiências públicas interativas na Câmara',
          scenario:
            'A Câmara transmite audiências pela TV/YouTube e abre o portal e-Democracia para cidadãos enviarem perguntas ao vivo aos parlamentares.',
          analysis:
            'Exemplo prático de fortalecimento da democracia deliberativa e ampliação da esfera pública legislativa.',
        },
      },
      {
        id: 'ch-cp-01-3',
        number: 'Capítulo 3',
        title: 'Democracia Representativa, Participativa e Grupos de Pressão',
        estimatedMinutes: 11,
        summaryLead:
          'Entenda a democracia semidireta da CF/88 (plebiscito, referendo e iniciativa popular) e o papel legítimo dos grupos de pressão no Legislativo.',
        paragraphs: [
          'O Brasil adota a **democracia semidireta (ou participativa)**: exercemos o poder por representantes eleitos (democracia representativa) **e diretamente** (art. 14 da CF/88) por meio de **plebiscito** (consulta **ANTES** da lei/ato), **referendo** (consulta **DEPOIS** da lei, para ratificar ou rejeitar) e **iniciativa popular**.',
          'No dia a dia do Congresso Nacional atuam também os **grupos de interesse / grupos de pressão (lobby)** — sindicatos, entidades empresariais, movimentos sociais e ONGs que buscam influenciar decisões legislativas sem disputar eleições diretamente (diferente dos partidos políticos, cujo objetivo central é conquistar o poder estatal pelo voto!).',
        ],
        strategicHighlights: [
          'Plebiscito = consulta PRÉVIA (antes do ato); Referendo = consulta POSTERIOR (ratifica/rejeita).',
          'Partidos disputam o poder eleitoral; grupos de pressão (lobby) influenciam decisões sem disputar cargos.',
        ],
        takeaways: [
          'Plebiscito e referendo nacionais são autorizados com exclusividade pelo Congresso Nacional (art. 49, XV, CF).',
          'Lobby transparente e regulado não é sinônimo de corrupção: é representação legítima de interesses.',
        ],
        watchout:
          'O Cebraspe adora inverter Plebiscito com Referendo! Macete: **PRÉ**biscito = **PRÉ**vio (antes); **RE**ferendo = **RE**visa depois.',
        memorize: {
          title: 'PRÉbiscito × REferendo',
          content:
            'Plebiscito = ANTES da lei (prévio). Referendo = DEPOIS da lei (ratifica ou rejeita).',
        },
        naoConfunda: {
          title: 'Partido Político × Grupo de Pressão',
          content:
            'Partido quer conquistar cargos no governo/Parlamento via eleição. Grupo de pressão quer influenciar leis/políticas públicas sem concorrer às urnas.',
        },
        comoCai: {
          title: 'Quem convoca plebiscito nacional?',
          content:
            'Competência EXCLUSIVA do Congresso Nacional (Decreto Legislativo — sem sanção presidencial): autorizar referendo e convocar plebiscito.',
        },
        example: {
          title: 'Diferença na prática brasileira',
          scenario:
            'Em 1993 houve consulta prévia sobre forma e sistema de governo (Plebiscito); em 2005 votou-se a manutenção ou rejeição do art. 35 do Estatuto do Desarmamento já aprovado (Referendo).',
          analysis:
            'Exemplo histórico clássico que fixa a diferença entre consulta prévia e posterior.',
        },
      },
    ],
    activeRecall: [
      {
        prompt:
          'Qual a diferença entre Plebiscito e Referendo, e qual órgão tem competência exclusiva para convocá-los/autorizá-los?',
        expectedKeyPoints: [
          'Plebiscito é consulta prévia (antes da lei); Referendo é posterior (ratifica ou rejeita).',
          'Competência exclusiva do Congresso Nacional (CF/88, art. 49, XV).',
        ],
      },
      {
        prompt:
          'Quais são os dois eixos da Poliarquia de Robert Dahl?',
        expectedKeyPoints: [
          'Contestação pública (liberdade política, oposição e fontes alternativas de informação).',
          'Inclusividade / participação ampla (sufrágio universal).',
        ],
      },
    ],
    turboReview: [
      'Câmara = proporcional de lista aberta; Senado = majoritário simples (sem 2º turno).',
      'Presidencialismo de coalizão = Presidente precisa compor maioria multipartidária no Congresso.',
      'Poliarquia (Dahl) = Contestação pública + Participação inclusiva (inclui imprensa livre).',
      'PRÉbiscito (antes) × REferendo (depois) — competência exclusiva do Congresso Nacional.',
    ],
    questions: [
      {
        statement:
          'No sistema político brasileiro, a eleição para o Senado Federal adota o sistema majoritário simples, ao passo que a eleição para a Câmara dos Deputados adota o sistema proporcional.',
        correctAnswer: 'CERTO',
        explanation:
          'Correto! Senadores vencem em turno único por maioria simples dos votos válidos; deputados federais são eleitos pelo sistema proporcional.',
        legalBasis: 'CF/88, arts. 45 e 46',
        topic: 'Sistemas Eleitorais',
        difficulty: 'basico',
      },
      {
        statement:
          'Na democracia semidireta brasileira, o referendo consiste em consulta popular prévia à edição do ato legislativo, enquanto o plebiscito ocorre posteriormente para ratificá-lo.',
        correctAnswer: 'ERRADO',
        explanation:
          'Invertido! Plebiscito é a consulta PRÉVIA; Referendo é a consulta POSTERIOR.',
        legalBasis: 'CF/88, art. 14 e Lei nº 9.709/1998',
        topic: 'Democracia Participativa',
        difficulty: 'basico',
      },
    ],
    flashcards: [
      {
        front: 'Qual a diferença entre Plebiscito e Referendo?',
        back: 'Plebiscito é consulta PRÉVIA (antes da lei). Referendo é consulta POSTERIOR (para ratificar ou rejeitar lei já aprovada).',
        tags: ['CienciaPolitica', 'Democracia'],
      },
      {
        front: 'Quais os 2 eixos da Poliarquia segundo Robert Dahl?',
        back: 'Contestação pública (oposição, imprensa livre) e Inclusividade/participação ampla.',
        tags: ['CienciaPolitica', 'Dahl'],
      },
    ],
  },

  // 12. 11. Tecnologia da Informação e Dados — Aula 01
  {
    id: 'lesson-ti-01',
    subjectId: 'ti-dados',
    moduleTitle: 'Módulo 01 · Dados Abertos e Jornalismo de Dados',
    order: 1,
    title: 'Ecossistema de Dados Abertos Legislativos e Segurança da Informação',
    subtitle:
      'Dados Abertos (formatos CSV/JSON/XML), Jornalismo de Dados, Segurança da Informação (CID), LGPD e IA aplicada à redação.',
    sourceReference: 'Dados Abertos, Segurança da Informação & LGPD · Prof. Caio Mendes',
    estimatedMinutes: 35,
    summary:
      'TI e Dados para Jornalismo na Câmara não é virar programador — é dominar os 3 pilares que o Cebraspe cobra: Dados Abertos (e Jornalismo de Dados), Segurança da Informação (tríade CID + ataques) e LGPD/IA na comunicação.',
    objectives: [
      'Reconhecer os formatos de dados abertos legíveis por máquina (CSV, JSON, XML) versus formatos fechados/imagem (PDF escaneado).',
      'Memorizar os pilares da Segurança da Informação (CID: Confidencialidade, Integridade e Disponibilidade) e os principais malwares/ataques.',
      'Aplicar a LGPD ao jornalismo (exceção do art. 4º, II, "a") e boas práticas de IA generativa na redação.',
    ],
    examStrategy:
      'Dois acertos garantidos: (1) PDF escaneado NÃO é dado aberto legível por máquina (dados abertos = CSV, JSON, XML, APIs REST); (2) a LGPD NÃO se aplica ao tratamento de dados para fins exclusivamente JORNALÍSTICOS (art. 4º, II, "a")!',
    keyTopics: [
      'Dados Abertos Governamentais e API da Câmara dos Deputados',
      'Tríade da Segurança da Informação (CID) e Ataques (Phishing, Ransomware, DDoS)',
      'LGPD (Lei nº 13.709/2018) e a Exceção Jornalística',
      'IA Generativa no Jornalismo: Alucinações, Viés e Supervisão Editorial',
    ],
    glossary: [
      {
        term: 'Dados Abertos',
        definition:
          'Dados públicos disponíveis em formato estruturado, não proprietário, legível por máquina (ex.: CSV, JSON, XML) e sob licença livre para reutilização.',
      },
      {
        term: 'Tríade CID',
        definition:
          'Pilares clássicos da segurança da informação: Confidencialidade (só autorizados veem), Integridade (dado não alterado indevidamente) e Disponibilidade (acessível quando necessário).',
      },
      {
        term: 'Ransomware',
        definition:
          'Malware que sequestra/criptografa arquivos da vítima e exige resgate financeiro para devolução do acesso.',
      },
    ],
    mindMapCentral: 'TI, Dados Abertos & Segurança',
    mindMapBranches: [
      {
        label: 'Dados Abertos',
        children: [
          'Legíveis por máquina: CSV, JSON, XML, APIs',
          'PDF escaneado = NÃO estruturado (baixa abertura)',
          'API Dados Abertos da Câmara: proposições, votos, despesas',
        ],
      },
      {
        label: 'Segurança (CID)',
        children: [
          'Confidencialidade (sigilo/criptografia)',
          'Integridade (hash/assinatura digital)',
          'Disponibilidade (backup/redundância/anti-DDoS)',
        ],
      },
      {
        label: 'LGPD & IA',
        children: [
          'LGPD: exceção para fins exclusivamente jornalísticos',
          'IA na redação: exige checagem humana (risco de alucinação)',
        ],
      },
    ],
    chapters: [
      {
        id: 'ch-ti-01-1',
        number: 'Capítulo 1',
        title: 'Dados Abertos Legislativos e Jornalismo Guiado por Dados',
        estimatedMinutes: 12,
        summaryLead:
          'Publicar um PDF escaneado no site NÃO é transparência de verdade. Dado aberto de qualidade é estruturado, gratuito e legível por máquina (CSV, JSON, XML).',
        paragraphs: [
          'Os **Dados Abertos Governamentais** seguem princípios internacionais (e a LAI brasileira): devem ser **completos, primários, atualizados, acessíveis, processáveis por máquina, não discriminatórios, não proprietários e livres de licença restritiva**.',
          'Na escala de **5 estrelas de Tim Berners-Lee**, colocar um PDF escaneado na web vale apenas 1 estrela; disponibilizar em **CSV** (formato aberto estruturado) sobe para 3 estrelas; e oferecer via **API REST em JSON/XML** com URIs padronizadas (como o portal **Dados Abertos da Câmara dos Deputados**) permite que jornalistas cruzem votações, emendas e cota parlamentar em minutos!',
          'No **Jornalismo de Dados**, o fluxo segue 4 passos: **coleta** (API/LAI/scraping ético) → **limpeza** (padronizar datas, remover duplicatas) → **análise** (planilhas, SQL, estatística básica) → **visualização e narrativa** (gráficos honestos sem distorcer eixos!).',
        ],
        strategicHighlights: [
          'Formatos abertos legíveis por máquina: CSV, JSON, XML (NÃO PDF imagem nem .xlsx proprietário).',
          'Dados primários = coletados na fonte, no maior nível de granularidade (não apenas resumos agregados).',
          'Portal Dados Abertos da Câmara fornece API REST pública com proposições, deputados e despesas.',
        ],
        takeaways: [
          'CSV = texto plano separado por vírgula/ponto e vírgula (aberto e universal).',
          'JSON = padrão leve de chaves/valores amplamente usado em APIs web.',
          'Visualização ética nunca corta eixo Y de gráfico de barras para exagerar diferença pequena.',
        ],
        watchout:
          'Pegadinha clássica: afirmar que "disponibilizar planilhas exclusivamente em arquivo PDF digitalizado cumpre o requisito de dados processáveis por máquina". ERRADO!',
        memorize: {
          title: 'Trio dos Formatos Abertos',
          content:
            'CSV (tabelas) + JSON (APIs modernas) + XML (intercâmbio estruturado) = legíveis por máquina e não proprietários.',
        },
        naoConfunda: {
          title: 'Dado Primário × Dado Agregado',
          content:
            'Dado primário traz o registro detalhado item por item (ex.: cada nota da cota parlamentar). Dado agregado traz apenas o total anual — menos útil para apuração jornalística.',
        },
        comoCai: {
          title: 'API REST na Câmara',
          content:
            'APIs REST permitem consulta automatizada via HTTP (GET) retornando dados estruturados em JSON ou XML.',
        },
        example: {
          title: 'Apuração de dados na Agência Câmara',
          scenario:
            'Um repórter precisa levantar quais temas tiveram mais projetos aprovados nas comissões em 2026.',
          analysis:
            'Em vez de contar manualmente PDFs, ele consulta a API de Dados Abertos da Câmara em JSON/CSV, limpa os registros e gera um gráfico interativo auditável.',
        },
      },
      {
        id: 'ch-ti-01-2',
        number: 'Capítulo 2',
        title: 'Segurança da Informação (CID) e Ataques Mais Cobrados',
        estimatedMinutes: 12,
        summaryLead:
          'Guarde a sigla CID + Autenticidade e associe cada ataque (Phishing, Ransomware, DDoS) ao seu golpe típico.',
        paragraphs: [
          'Toda questão de Segurança da Informação gira em torno da **tríade CID**: **Confidencialidade** (só quem tem autorização lê — garantida por **criptografia**), **Integridade** (garante que o dado não foi adulterado no caminho — garantida por **hash** e assinatura digital) e **Disponibilidade** (o sistema está no ar quando você precisa — garantida por **backups e redundância**). Soma-se ainda a **Autenticidade** (quem assinou é mesmo quem diz ser, impedindo **repúdio**).',
          'Conheça os 4 ataques favoritos do Cebraspe: **Phishing** (engenharia social por e-mail/mensagem falsa para roubar senhas), **Ransomware** (criptografa os dados da vítima e pede resgate — afeta a **disponibilidade**), **DDoS** (ataque distribuído de negação de serviço que derruba um site sobrecarregando o servidor — afeta a **disponibilidade**) e **Spyware/Keylogger** (espiona digitação e rouba dados — afeta a **confidencialidade**).',
        ],
        strategicHighlights: [
          'Criptografia protege Confidencialidade; Hash protege Integridade; Backup protege Disponibilidade.',
          'Assinatura digital garante Autenticidade, Integridade e Não Repúdio (mas NÃO garante sigilo sozinha!).',
          'Phishing = enganar o humano (engenharia social); DDoS = derrubar disponibilidade; Ransomware = sequestro de dados.',
        ],
        takeaways: [
          'Assinatura digital usa a chave PRIVADA do remetente para assinar e a chave PÚBLICA dele para verificar.',
          'Criptografia assimétrica para sigilo usa a chave PÚBLICA do destinatário para cifrar e a PRIVADA dele para decifrar.',
          'Autenticação em dois fatores (2FA) combina algo que você sabe (senha) + algo que você tem (token/celular) ou é (biometria).',
        ],
        watchout:
          'Pegadinha clássica: dizer que "a assinatura digital garante a confidencialidade (sigilo) da mensagem". ERRADO! Assinatura digital garante Autenticidade, Integridade e Não Repúdio — para sigilo é preciso CRIPTOGRAFAR o conteúdo!',
        memorize: {
          title: 'Assinatura Digital = A-I-N (Sem C!)',
          content:
            'Autenticidade + Integridade + Não repúdio. Ela NÃO oculta o texto (não dá Confidencialidade).',
        },
        naoConfunda: {
          title: 'Backup × Criptografia',
          content:
            'Backup salva contra perda/ransomware (Disponibilidade). Criptografia impede leitura por terceiros (Confidencialidade).',
        },
        comoCai: {
          title: 'Qual pilar o ataque DDoS atinge?',
          content:
            'DDoS (negação de serviço distribuída) atinge diretamente a DISPONIBILIDADE do portal ou sistema.',
        },
        example: {
          title: 'Ataque ao portal de notícias',
          scenario:
            'Milhares de máquinas zumbis (botnet) enviam requisições simultâneas ao site da Câmara, tirando o portal do ar por 2 horas.',
          analysis:
            'Ataque clássico de DDoS (Distributed Denial of Service), comprometendo o pilar da DISPONIBILIDADE.',
        },
      },
      {
        id: 'ch-ti-01-3',
        number: 'Capítulo 3',
        title: 'LGPD no Jornalismo e IA Generativa na Redação',
        estimatedMinutes: 11,
        summaryLead:
          'A LGPD protege dados pessoais, mas abre uma exceção expressa para o jornalismo — e a IA na redação é copiloto, nunca substituta da apuração humana.',
        paragraphs: [
          'A **Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD)** regula o tratamento de dados pessoais (qualquer informação que identifique uma pessoa natural) e cria proteção reforçada para **dados pessoais sensíveis** (origem racial, convicção religiosa, opinião política, saúde, vida sexual, biometria).',
          'Mas anote o artigo que salva sua prova de Jornalismo: pelo **art. 4º, II, "a" da LGPD**, a lei **NÃO se aplica** ao tratamento de dados pessoais realizado para **fins exclusivamente jornalísticos e artísticos**! Isso protege a liberdade de imprensa contra tentativas de usar a LGPD para censurar reportagens — embora o jornalista continue sujeito à CF/88 e à responsabilidade civil em caso de abuso.',
          'Por fim, sobre **Inteligência Artificial Generativa** no ecossistema informativo: modelos de linguagem auxiliam em transcrição, resumo e análise de grandes volumes de documentos, mas sofrem com **alucinações** (invenção plausível de fatos/citações inexistentes) e **vieses algorítmicos**. Por isso, a regra editorial de ouro é **supervisão humana obrigatória, checagem primária e transparência ao leitor**.',
        ],
        strategicHighlights: [
          'LGPD NÃO se aplica a fins exclusivamente jornalísticos e artísticos (art. 4º, II, "a").',
          'Dados sensíveis: opinião política, religião, saúde, raça, biometria, filiação sindical.',
          'IA generativa na redação exige checagem humana rigorosa contra alucinações e vieses.',
        ],
        takeaways: [
          'Controlador = quem decide sobre o tratamento dos dados; Operador = quem executa em nome do controlador; Encarregado (DPO) = canal de comunicação.',
          'Anonimização irreversível retira o dado do alcance da LGPD.',
          'Deepfakes e desinformação sintética exigem verificação de metadados e checagem multi-fonte.',
        ],
        watchout:
          'Pegadinha: "A LGPD exige consentimento prévio de autoridades públicas antes que jornalistas publiquem reportagens com seus nomes". ERRADO! Exceção expressa do art. 4º, II, "a".',
        memorize: {
          title: 'Art. 4º da LGPD (Exceção Jornalística)',
          content:
            'Fins exclusivamente JORNALÍSTICOS e ARTÍSTICOS ficam fora da LGPD (garantia da liberdade de imprensa).',
        },
        naoConfunda: {
          title: 'Dado Pessoal × Dado Sensível',
          content:
            'Nome, CPF e e-mail = dado pessoal comum. Opinião política, saúde, religião e biometria = dado pessoal SENSÍVEL.',
        },
        comoCai: {
          title: 'Alucinação em IA generativa',
          content:
            'Alucinação ocorre quando o modelo gera afirmações, números ou artigos de lei falsos com aparência convincente — tornando indispensável a conferência na fonte oficial.',
        },
        example: {
          title: 'Uso responsável de IA na redação da Câmara',
          scenario:
            'A redação usa IA para transcrever uma audiência de 4 horas e sugerir tópicos-chave.',
          analysis:
            'Uso legítimo de apoio operacional, desde que o jornalista confira cada aspa no áudio original antes da publicação.',
        },
        legalReferences: ['Lei nº 13.709/2018 (LGPD), arts. 4º e 5º'],
      },
    ],
    activeRecall: [
      {
        prompt:
          'Por que a assinatura digital NÃO garante confidencialidade? Quais 3 propriedades ela realmente garante?',
        expectedKeyPoints: [
          'Ela garante Autenticidade, Integridade e Não Repúdio.',
          'Não oculta o conteúdo da mensagem (confidencialidade exige criptografia do texto).',
        ],
      },
      {
        prompt:
          'A LGPD se aplica ao tratamento de dados feito para fins exclusivamente jornalísticos?',
        expectedKeyPoints: [
          'Não — o art. 4º, II, "a" da Lei nº 13.709/2018 exclui expressamente fins exclusivamente jornalísticos e artísticos.',
        ],
      },
    ],
    turboReview: [
      'Dados abertos = estruturados, não proprietários e legíveis por máquina (CSV, JSON, XML — NÃO PDF escaneado).',
      'Tríade CID: Confidencialidade (criptografia) | Integridade (hash) | Disponibilidade (backup/anti-DDoS).',
      'Assinatura digital garante Autenticidade, Integridade e Não Repúdio (NÃO garante sigilo).',
      'LGPD não se aplica a fins exclusivamente jornalísticos (art. 4º, II, "a").',
    ],
    questions: [
      {
        statement:
          'A assinatura digital assegura a autenticidade, a integridade e o não repúdio de um documento eletrônico, mas não garante, por si só, a confidencialidade do seu conteúdo.',
        correctAnswer: 'CERTO',
        explanation:
          'Exato! Para manter o conteúdo sigiloso (confidencialidade), é necessário criptografar a mensagem; a assinatura apenas comprova autoria e integridade.',
        legalBasis: 'Fundamentos de Segurança da Informação e Criptografia',
        topic: 'Assinatura Digital',
        difficulty: 'intermediario',
      },
      {
        statement:
          'A Lei Geral de Proteção de Dados Pessoais (LGPD) não se aplica ao tratamento de dados pessoais realizado para fins exclusivamente jornalísticos e artísticos.',
        correctAnswer: 'CERTO',
        explanation:
          'Disposição expressa do art. 4º, II, "a" da Lei nº 13.709/2018.',
        legalBasis: 'Lei nº 13.709/2018, art. 4º, II, "a"',
        topic: 'LGPD e Jornalismo',
        difficulty: 'basico',
      },
    ],
    flashcards: [
      {
        front: 'Quais propriedades a Assinatura Digital garante (e qual ela NÃO garante)?',
        back: 'Garante Autenticidade, Integridade e Não Repúdio. NÃO garante Confidencialidade sozinha.',
        tags: ['TI', 'Seguranca'],
      },
      {
        front: 'A LGPD aplica-se ao tratamento de dados para fins exclusivamente jornalísticos?',
        back: 'NÃO! O art. 4º, II, "a" exclui expressamente fins exclusivamente jornalísticos e artísticos.',
        tags: ['TI', 'LGPD'],
      },
    ],
  },

  // 13. 12. Língua Inglesa — Aula 01
  {
    id: 'lesson-ing-01',
    subjectId: 'lingua-inglesa',
    moduleTitle: 'Módulo 01 · Leitura Instrumental Cebraspe',
    order: 1,
    title: 'Compreensão de Textos Jornalísticos e Institucionais em Inglês',
    subtitle:
      'Estratégia rápida para gabaritar Inglês no Cebraspe: skimming, scanning, conectivos lógicos, falsos cognatos e vocabulário político-jornalístico.',
    sourceReference: 'Leitura Instrumental em Inglês · Prof. Caio Mendes',
    estimatedMinutes: 30,
    summary:
      'Você não precisa traduzir palavra por palavra para fechar Inglês no Cebraspe! O segredo é leitura instrumental estratégica: ir direto ao parágrafo citado no item, dominar falsos cognatos clássicos e reconhecer conectivos de contraste/consequência.',
    objectives: [
      'Aplicar skimming (ideia geral) e scanning (busca cirúrgica do trecho cobrado no item).',
      'Neutralizar os 15 falsos cognatos mais cobrados em textos jornalísticos e políticos.',
      'Identificar conectivos lógicos em inglês (however, although, despite, whereas, therefore) e modais (must, may, might).',
    ],
    examStrategy:
      'No Cebraspe, 80% das questões de Inglês são de interpretação direta ou sinonímia contextual. Leia o ITEM primeiro, ache a linha correspondente no texto (scanning) e desconfie de palavras que mudam o grau de certeza (ex.: "may" no texto virando "must/always" no item!).',
    keyTopics: [
      'Skimming & Scanning em Artigos Jornalísticos (The Economist, BBC, Reuters)',
      'Falsos Cognatos Campeões (Actually, Policy, Pretend, Resume, Attend)',
      'Conectivos Lógicos e Verbos Modais de Certeza × Possibilidade',
      'Vocabulário Legislativo e Jornalístico (Bill, Lawmaker, Accountability, Bias)',
    ],
    glossary: [
      {
        term: 'Bill / Lawmaker',
        definition:
          'Em inglês parlamentar, "bill" significa Projeto de Lei (ainda não é lei sancionada — "act/law"), e "lawmaker" significa parlamentar/legislador.',
      },
      {
        term: 'Skimming × Scanning',
        definition:
          'Skimming é leitura rápida pelo topo (título, subtítulo, primeiras frases) para captar o tema geral; Scanning é varredura direcionada atrás de um dado ou expressão específica.',
      },
    ],
    mindMapCentral: 'Inglês Instrumental Cebraspe',
    mindMapBranches: [
      {
        label: 'Técnica de Prova',
        children: [
          '1) Leia título + 1º parágrafo (skimming)',
          '2) Leia o item e localize o trecho (scanning)',
          '3) Confira modais: may/might ≠ must/always',
        ],
      },
      {
        label: 'Vocabulário Parlamento/Mídia',
        children: [
          'Bill = projeto de lei | Act = lei aprovada',
          'Policy = política pública | Politics = política',
          'Bias = viés | Misinformation = desinformação',
          'Lawmaker = parlamentar | Oversight = fiscalização',
        ],
      },
      {
        label: 'Falsos Cognatos',
        children: [
          'Actually = na verdade (não atualmente)',
          'Eventually = por fim / finalmente (não eventualmente)',
          'Pretend = fingir | Intend = pretender',
          'Comprehensive = abrangente (não compreensivo)',
        ],
      },
    ],
    chapters: [
      {
        id: 'ch-ing-01-1',
        number: 'Capítulo 1',
        title: 'Skimming, Scanning e a Armadilha dos Verbos Modais',
        estimatedMinutes: 10,
        summaryLead:
          'O truque #1 do Cebraspe em Inglês é pegar um "may" (pode ser) no texto original e transformar em "will / must / always" (vai / sempre) na assertiva!',
        paragraphs: [
          'Em provas do Cebraspe, os textos em inglês costumam vir de veículos jornalísticos internacionais (BBC, The Guardian, Reuters, The Economist) sobre democracia, mídia, IA ou políticas públicas. Comece sempre com **skimming** (título, lead e primeira frase de cada parágrafo em 40 segundos) para entender a tese do autor.',
          'Depois, parta direto para os itens usando **scanning**: ache a palavra-chave ou o número do parágrafo citado e compare frase por frase. Nunca confie só no seu conhecimento prévio de mundo — vale **o que o texto diz**!',
          'Olho vivo nos **verbos modais**: **may / might / could** expressam **possibilidade**; **should / ought to** expressam **recomendação**; **must / have to** expressam **obrigação ou certeza forte**. Quando o texto diz *"AI might reshape newsrooms"* e o item afirma *"According to the text, AI will inevitably replace all journalists"*, é **ERRADO** na hora!',
        ],
        strategicHighlights: [
          'Leia o item e vá direto ao trecho correspondente (scanning) sem perder tempo traduzindo tudo.',
          'May / might / could = possibilidade (NUNCA equivalem a must / always / inevitably).',
          'No Cebraspe, vale o que está no texto — cuidado com extrapolações!',
        ],
        takeaways: [
          'Palavras como "barely", "hardly", "seldom" e "scarcely" têm sentido NEGATIVO ("quase não / raramente").',
          '"Unless" significa "a menos que / salvo se" (= if not).',
          '"Despite" e "In spite of" significam "apesar de" (concessão).',
        ],
        watchout:
          'Atenção a **"hardly"**! Não significa "duramente" — significa **"quase não / dificilmente"** (ex.: "voters hardly trust" = eleitores quase não confiam).',
        memorize: {
          title: 'Escala de Força dos Modais',
          content:
            'Possibilidade (may/might/could) ≠ Conselho (should) ≠ Obrigação/Certeza (must/will). Trocar nível = ERRADO.',
        },
        naoConfunda: {
          title: 'Hard × Hardly',
          content:
            'Work hard = trabalhar duro. Hardly work = quase não trabalhar (sentido negativo!).',
        },
        comoCai: {
          title: 'Sinonímia de "however / nevertheless / nonetheless"',
          content:
            'Todos significam "contudo / entretanto / todavia" (contraste) e costumam ser testados como sinônimos perfeitos entre si.',
        },
        example: {
          title: 'Análise de item estilo Cebraspe',
          scenario:
            'Texto: "Digital platforms may amplify political polarization." Item: "O texto afirma que plataformas digitais inevitavelmente causam polarização política."',
          analysis:
            'ERRADO! "May amplify" indica possibilidade de amplificar — não certeza inevitável nem causalidade exclusiva.',
        },
      },
      {
        id: 'ch-ing-01-2',
        number: 'Capítulo 2',
        title: 'Falsos Cognatos e Conectivos que Decidem a Prova',
        estimatedMinutes: 10,
        summaryLead:
          'Falso cognato é aquela palavra que parece português, mas significa outra coisa — o Cebraspe adora montar pegadinha em cima deles!',
        paragraphs: [
          'Anote os campeões de erro em textos políticos e jornalísticos: **actually** = *na verdade* (e não atualmente, que é *currently*); **eventually** = *finalmente / por fim* (e não eventualmente); **comprehensive** = *abrangente / completo* (e não compreensivo); **pretend** = *fingir* (pretender é *intend*); **attend** = *participar / comparecer* (atender é *assist/serve*); **resume** = *retomar* (resumir é *summarize*).',
          'Agora domine os 4 blocos de conectivos: **Contraste/Concessão** (*although, though, even though, despite, whereas, while, however, yet*); **Causa** (*because, since, as, due to, owing to*); **Consequência** (*therefore, thus, hence, consequently, as a result*); **Adição** (*moreover, furthermore, besides, in addition*).',
        ],
        strategicHighlights: [
          'Actually = na verdade | Currently = atualmente | Eventually = finalmente.',
          'Comprehensive = abrangente | Resume = retomar | Attend = participar.',
          'Whereas / While = enquanto / ao passo que (contraste); Thus / Hence = portanto.',
        ],
        takeaways: [
          '"Since" pode ser temporal ("desde") ou causal ("já que / visto que") — confira pelo contexto!',
          '"While" pode ser temporal ("enquanto") ou contrastivo ("embora / ao passo que").',
          '"Support" = apoiar (e não suportar = endure/bear).',
        ],
        watchout:
          'Cuidado com **"policy"** vs. **"politics"**: *public policy* = política pública (programa/diretriz); *politics* = atividade/disputa política.',
        memorize: {
          title: 'Top 6 Falsos Cognatos do Cebraspe',
          content:
            'Actually (na verdade) · Eventually (por fim) · Comprehensive (abrangente) · Pretend (fingir) · Resume (retomar) · Support (apoiar).',
        },
        naoConfunda: {
          title: 'Besides × Beside',
          content:
            'Beside (sem S) = ao lado de. Besides (com S) = além disso (conectivo de adição!).',
        },
        comoCai: {
          title: 'Troca de "thus" por "therefore"',
          content:
            'Em itens de reescrita/sinonímia, "thus", "hence" e "therefore" são equivalentes (todos conclusivos = portanto).',
        },
        example: {
          title: 'Falso cognato numa frase real',
          scenario:
            'Texto: "Lawmakers will resume talks on a comprehensive media bill next week."',
          analysis:
            'Tradução exata: "Parlamentares vão RETOMAR (não resumir!) as conversas sobre um projeto de lei ABRANGENTE (não compreensivo!) de mídia na próxima semana."',
        },
        table: {
          title: 'Falsos Cognatos Essenciais',
          headers: ['Palavra em Inglês', 'Armadilha (Errado)', 'Significado Real (Certo)'],
          rows: [
            ['Actually', 'Atualmente', 'Na verdade / de fato'],
            ['Eventually', 'Eventualmente', 'Finalmente / por fim'],
            ['Comprehensive', 'Compreensivo', 'Abrangente / completo'],
            ['Resume', 'Resumir', 'Retomar / recomeçar'],
            ['Attend', 'Atender', 'Participar / comparecer'],
            ['Policy', 'Polícia', 'Política pública / diretriz'],
          ],
        },
      },
      {
        id: 'ch-ing-01-3',
        number: 'Capítulo 3',
        title: 'Vocabulário Técnico de Parlamento, Imprensa e Dados',
        estimatedMinutes: 10,
        summaryLead:
          'Com 20 palavras-chave de inglês legislativo e jornalístico na ponta da língua, você lê qualquer artigo internacional sobre a Câmara sem travar.',
        paragraphs: [
          'Em textos sobre Poder Legislativo, lembre deste kit básico: **Lower House / House of Representatives** (Câmara dos Deputados), **Upper House / Senate** (Senado), **bill** (projeto de lei), **amendment** (emenda), **enactment** (promulgação), **oversight** (fiscalização parlamentar), **whistleblower** (denunciante de irregularidade) e **gridlock** (impasse/travamento legislativo).',
          'No bloco de Jornalismo e Mídia: **newsroom** (redação), **outlet** (veículo de comunicação), **coverage** (cobertura), **editorial bias** (viés editorial), **fact-checking** (checagem de fatos), **misinformation** (desinformação sem intenção deliberada) vs. **disinformation** (desinformação intencional para enganar!) e **freedom of the press** (liberdade de imprensa).',
        ],
        strategicHighlights: [
          'Bill = projeto de lei; Oversight = fiscalização; Gridlock = impasse/travamento.',
          'Misinformation = informação falsa (sem dolo); Disinformation = desinformação deliberada.',
          'Whistleblower = denunciante; Outlet = veículo de imprensa.',
        ],
        takeaways: [
          '"Pass a bill" = aprovar um projeto de lei; "veto a bill" = vetar.',
          '"Accountable" = responsável/sujeito a prestação de contas.',
          '"Public scrutiny" = escrutínio/fiscalização pública.',
        ],
        watchout:
          'Não confunda **misinformation** (erro/boato espalhado sem intenção maliciosa) com **disinformation** (desinformação fabricada deliberadamente para enganar)!',
        memorize: {
          title: 'Kit Câmara em Inglês',
          content:
            'Bill (PL) · Lawmaker (parlamentar) · Oversight (fiscalização) · Outlet (veículo) · Bias (viés).',
        },
        naoConfunda: {
          title: 'Bill × Law / Act',
          content:
            'Bill é proposta ainda em tramitação (Projeto de Lei). Depois de sancionada e promulgada, torna-se Law ou Act.',
        },
        comoCai: {
          title: 'Referência pronominal em inglês',
          content:
            'O Cebraspe adora perguntar a que termo se refere "its", "their", "which" ou "the former / the latter" (o primeiro / o segundo mencionado).',
        },
        example: {
          title: 'Decifrando "the former / the latter"',
          scenario:
            'Texto: "Both misinformation and disinformation harm democracy; the latter, however, involves deliberate intent."',
          analysis:
            '"The latter" refere-se ao SEGUNDO termo citado (disinformation), confirmando o elemento de intenção deliberada.',
        },
      },
    ],
    activeRecall: [
      {
        prompt:
          'Qual o significado real em português dos falsos cognatos "actually", "comprehensive" e "resume"?',
        expectedKeyPoints: [
          'Actually = na verdade; Comprehensive = abrangente; Resume = retomar.',
        ],
      },
      {
        prompt:
          'Qual a diferença entre "misinformation" e "disinformation" e entre "bill" e "law"?',
        expectedKeyPoints: [
          'Misinformation é informação falsa sem intenção deliberada; disinformation é deliberada.',
          'Bill é projeto de lei em tramitação; law é lei já aprovada/em vigor.',
        ],
      },
    ],
    turboReview: [
      'Skimming (ideia geral) + Scanning (ir direto ao trecho do item); cuidado com modais (may ≠ must).',
      'Actually = na verdade | Eventually = por fim | Comprehensive = abrangente | Resume = retomar.',
      'Hardly = quase não (sentido negativo); Unless = a menos que; Thus/Hence = portanto.',
      'Bill (PL) · Oversight (fiscalização) · Outlet (veículo) · Disinformation (intencional).',
    ],
    questions: [
      {
        statement:
          'In the sentence "Lawmakers will resume debates on a comprehensive bill", the word "resume" means to summarize and "comprehensive" means understanding or sympathetic.',
        correctAnswer: 'ERRADO',
        explanation:
          'Dois falsos cognatos clássicos! "Resume" significa RETOMAR e "comprehensive" significa ABRANGENTE/COMPLETO.',
        legalBasis: 'Vocabulário e Falsos Cognatos em Inglês Instrumental',
        topic: 'Falsos Cognatos',
        difficulty: 'basico',
      },
      {
        statement:
          'In journalistic and political texts, "thus" and "hence" express a logical relation of conclusion equivalent to "therefore".',
        correctAnswer: 'CERTO',
        explanation:
          'Perfeito! "Thus", "hence" e "therefore" são conectivos conclusivos equivalentes a "portanto / logo".',
        legalBasis: 'Conectivos Lógicos em Língua Inglesa',
        topic: 'Conectivos em Inglês',
        difficulty: 'basico',
      },
    ],
    flashcards: [
      {
        front: 'O que significam "actually", "eventually" e "resume" em textos jornalísticos em inglês?',
        back: 'Actually = na verdade; Eventually = finalmente/por fim; Resume = retomar.',
        tags: ['Ingles', 'FalsosCognatos'],
      },
      {
        front: 'Qual a diferença entre "the former" e "the latter"?',
        back: 'The former = o primeiro mencionado. The latter = o segundo (último) mencionado.',
        tags: ['Ingles', 'Coesao'],
      },
    ],
  },
];

function materializeLesson(spec: CompactLessonSpec): {
  lesson: Lesson;
  questions: Question[];
  flashcards: Flashcard[];
} {
  const questions: Question[] = spec.questions.map((q, idx) => ({
    id: `q-prep-${spec.id}-${idx + 1}`,
    subjectId: spec.subjectId,
    lessonId: spec.id,
    statement: q.statement,
    correctAnswer: q.correctAnswer,
    explanation: q.explanation,
    legalBasis: q.legalBasis,
    topic: q.topic,
    difficulty: q.difficulty,
    origin: 'usuario',
    provenanceType: 'conteudo_curso_original',
  }));

  const flashcards: Flashcard[] = spec.flashcards.map((fc, idx) => ({
    id: `fc-prep-${spec.id}-${idx + 1}`,
    subjectId: spec.subjectId,
    lessonId: spec.id,
    type: 'aberta',
    front: fc.front,
    back: fc.back,
    hint: fc.hint,
    tags: fc.tags,
    origin: 'usuario',
    intervalStep: 0,
    nextReviewDate: '2026-12-20',
    easeFactor: 2.5,
    reviewHistory: [],
    provenanceType: 'conteudo_curso_original',
  }));

  const lesson: Lesson = {
    id: spec.id,
    subjectId: spec.subjectId,
    moduleTitle: spec.moduleTitle,
    order: spec.order,
    title: spec.title,
    subtitle: spec.subtitle,
    origin: 'usuario',
    hasContent: true,
    prerequisiteLessonId: spec.prerequisiteLessonId,
    sourceReference: spec.sourceReference,
    estimatedMinutes: spec.estimatedMinutes,
    textFormatVersion: 3,
    panorama: {
      summary: spec.summary,
      objectives: spec.objectives,
      examStrategy: spec.examStrategy,
      keyTopics: spec.keyTopics,
    },
    chapters: spec.chapters.map(buildPreparedChapter),
    glossary: spec.glossary,
    mindMap: {
      centralTopic: spec.mindMapCentral,
      branches: spec.mindMapBranches.map((b, idx) => ({
        id: `${spec.id}-mm-${idx + 1}`,
        label: b.label,
        children: b.children,
      })),
    },
    activeRecall: spec.activeRecall.map((ar, idx) => ({
      id: `${spec.id}-ar-${idx + 1}`,
      prompt: ar.prompt,
      expectedKeyPoints: ar.expectedKeyPoints,
    })),
    turboReview: spec.turboReview,
    questionIds: questions.map((q) => q.id),
    flashcardIds: flashcards.map((f) => f.id),
  };

  return { lesson, questions, flashcards };
}

const MATERIALIZED = PREPARED_LESSON_SPECS.map(materializeLesson);

export const PREPARED_BASE_LESSONS: Lesson[] = MATERIALIZED.map((m) => m.lesson);
export const PREPARED_BASE_QUESTIONS: Question[] = MATERIALIZED.flatMap((m) => m.questions);
export const PREPARED_BASE_FLASHCARDS: Flashcard[] = MATERIALIZED.flatMap((m) => m.flashcards);

const PREPARED_LESSON_BY_ID = new Map<string, Lesson>(
  PREPARED_BASE_LESSONS.map((l) => [l.id, l])
);

const PREPARED_LESSON_BY_SUBJECT = new Map<string, Lesson>();
for (const l of PREPARED_BASE_LESSONS) {
  if (!PREPARED_LESSON_BY_SUBJECT.has(l.subjectId)) {
    PREPARED_LESSON_BY_SUBJECT.set(l.subjectId, l);
  }
}

/**
 * Guarantees ZERO empty / "Conteúdo pendente" lessons exist anywhere in StudyAppState.
 * Automatically upgrades any legacy saved placeholder lesson (hasContent: false or empty chapters)
 * with its full Professor Caio Mendes prepared lesson, questions, and flashcards.
 */
export function upgradeAllEmptyLessonsInState(state: StudyAppState): StudyAppState {
  let lessonsChanged = false;
  const upgradedLessons: Lesson[] = (state.lessons ?? []).map((lesson) => {
    const isEmpty = !lesson.hasContent || (lesson.chapters?.length ?? 0) === 0;
    if (!isEmpty) return lesson;

    const exactPrepared = PREPARED_LESSON_BY_ID.get(lesson.id);
    if (exactPrepared) {
      lessonsChanged = true;
      return {
        ...exactPrepared,
        // Preserve any extra linked questionIds/flashcardIds already attached
        questionIds: Array.from(
          new Set([...(lesson.questionIds ?? []), ...exactPrepared.questionIds])
        ),
        flashcardIds: Array.from(
          new Set([...(lesson.flashcardIds ?? []), ...exactPrepared.flashcardIds])
        ),
      };
    }

    const subjectPrepared = PREPARED_LESSON_BY_SUBJECT.get(lesson.subjectId);
    if (subjectPrepared) {
      lessonsChanged = true;
      return {
        ...subjectPrepared,
        id: lesson.id,
        title: lesson.title || subjectPrepared.title,
        subtitle: subjectPrepared.subtitle,
        order: lesson.order,
        moduleTitle: lesson.moduleTitle || subjectPrepared.moduleTitle,
        hasContent: true,
      };
    }

    return lesson;
  });

  // Ensure every prepared lesson's questions & flashcards exist in state
  const existingQIds = new Set((state.questions ?? []).map((q) => q.id));
  const missingQuestions = PREPARED_BASE_QUESTIONS.filter((q) => !existingQIds.has(q.id));

  const existingFcIds = new Set((state.flashcards ?? []).map((f) => f.id));
  const missingFlashcards = PREPARED_BASE_FLASHCARDS.filter((f) => !existingFcIds.has(f.id));

  if (!lessonsChanged && missingQuestions.length === 0 && missingFlashcards.length === 0) {
    return state;
  }

  return {
    ...state,
    lessons: upgradedLessons,
    questions:
      missingQuestions.length > 0
        ? [...(state.questions ?? []), ...missingQuestions]
        : state.questions,
    flashcards:
      missingFlashcards.length > 0
        ? [...(state.flashcards ?? []), ...missingFlashcards]
        : state.flashcards,
  };
}
