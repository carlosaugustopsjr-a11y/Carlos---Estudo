import type {
  Achievement,
  Flashcard,
  Lesson,
  LibraryDocument,
  MistakeEntry,
  Question,
  StudyAppState,
  Subject,
  SyllabusAuditItem,
  UserSettings,
  WeeklyChallenge,
  WritingPrompt,
} from '../types/study';
import { getSaoPauloDateKey, PREP_DAY_DATE, STUDY_START_DATE } from '../utils/dateTime';
import {
  createInitialCommitmentState,
  createInitialInauguralLessonState,
} from '../utils/commitment';
import {
  PREPARED_BASE_FLASHCARDS,
  PREPARED_BASE_LESSONS,
  PREPARED_BASE_QUESTIONS,
} from './preparedLessonsCatalog';

export const DRIVE_REFERENCE_URL =
  'https://drive.google.com/drive/folders/1OuZHlc8TJZDfvOKoo6CecmzR6IIkbEKI';

export const MOTIVATIONAL_MESSAGES_PT = [
  'Excelente ritmo, Carlos Augusto. Cada bloco concluído consolida sua base para 17 de janeiro.',
  'Consistência vence intensidade isolada. Ótimo avanço na sua trilha!',
  'Mais um passo seguro rumo à Câmara dos Deputados. Continue firme.',
  'Domínio construído com método e atenção aos detalhes do Cebraspe.',
  'Excelente trabalho de recuperação ativa — é assim que a memória de longo prazo se firma.',
  'Ritmo sólido e estratégico. Respire fundo e siga para a próxima etapa quando estiver pronto.',
];

export const INITIAL_SUBJECTS: Subject[] = [
  {
    id: 'regimento-interno',
    code: '01',
    name: 'Regimento Interno',
    shortName: 'RICD',
    priority: 1,
    accentToken: 'lavender',
    description:
      'Organização interna da Câmara dos Deputados, Mesa Diretora, Comissões, Sessões e ritos de tramitação.',
    targetHours: 36,
    sourceReference: 'Pasta Drive (RICD) — aguardando importação autorizada',
  },
  {
    id: 'comunicacao-jornalismo',
    code: '02',
    name: 'Comunicação Social e Jornalismo',
    shortName: 'Jornalismo',
    priority: 2,
    accentToken: 'blue',
    description:
      'Teorias da comunicação, jornalismo legislativo, ética profissional, apuração, assessoria de imprensa e comunicação pública.',
    targetHours: 34,
    sourceReference: 'Pasta Drive (Comunicação e Jornalismo) — aguardando importação',
  },
  {
    id: 'processo-legislativo',
    code: '03',
    name: 'Processo Legislativo Constitucional',
    shortName: 'Proc. Legislativo',
    priority: 3,
    accentToken: 'mint',
    description:
      'Espécies normativas, iniciativa, tramitação bicameral, emendas, sanção, veto e promulgação na CF/88.',
    targetHours: 28,
    sourceReference: 'Pasta Drive (Processo Legislativo) — aguardando importação',
  },
  {
    id: 'discursiva',
    code: '04',
    name: 'Prova discursiva',
    shortName: 'Discursiva',
    priority: 4,
    accentToken: 'pink',
    description:
      'Prática diária de texto técnico-jornalístico e dissertativo com clareza, precisão factual e estrutura padrão Cebraspe.',
    targetHours: 20,
    sourceReference: 'Caderno de Prática Discursiva — critérios provisórios até auditoria do edital',
  },
  {
    id: 'direito-constitucional',
    code: '05',
    name: 'Direito Constitucional',
    shortName: 'Constitucional',
    priority: 5,
    accentToken: 'lavender',
    description:
      'Princípios fundamentais, direitos e garantias, organização dos Poderes e disciplina constitucional da comunicação social.',
    targetHours: 24,
    sourceReference: 'Pasta Drive (Direito Constitucional) — aguardando importação',
  },
  {
    id: 'regimento-comum',
    code: '06',
    name: 'Regimento Comum',
    shortName: 'RCCN',
    priority: 6,
    accentToken: 'gold',
    description:
      'Sessões conjuntas do Congresso Nacional, apreciação de vetos, medidas provisórias e comissões mistas.',
    targetHours: 16,
    sourceReference: 'Pasta Drive (Regimento Comum) — aguardando importação',
  },
  {
    id: 'lingua-portuguesa',
    code: '07',
    name: 'Língua Portuguesa',
    shortName: 'Português',
    priority: 7,
    accentToken: 'blue',
    description:
      'Compreensão e interpretação de textos, reescrita, coesão, coerência, sintaxe e redação oficial no estilo Cebraspe.',
    targetHours: 20,
    sourceReference: 'Pasta Drive (Língua Portuguesa) — aguardando importação',
  },
  {
    id: 'direito-administrativo',
    code: '08',
    name: 'Direito Administrativo',
    shortName: 'Administrativo',
    priority: 8,
    accentToken: 'mint',
    description:
      'Regime jurídico administrativo, atos, poderes, agentes públicos, licitações e acesso à informação.',
    targetHours: 16,
    sourceReference: 'Pasta Drive (Direito Administrativo) — aguardando importação',
  },
  {
    id: 'administracao-publica',
    code: '09',
    name: 'Administração Pública',
    shortName: 'Adm. Pública',
    priority: 9,
    accentToken: 'gold',
    description:
      'Governança pública, transparência, planejamento estratégico, gestão por resultados e comunicação institucional.',
    targetHours: 14,
    sourceReference: 'Pasta Drive (Administração Pública) — aguardando importação',
  },
  {
    id: 'ciencia-politica',
    code: '10',
    name: 'Ciência Política',
    shortName: 'Ciência Política',
    priority: 10,
    accentToken: 'pink',
    description:
      'Sistemas políticos, representação parlamentar, partidos, opinião pública, mídia e democracia contemporânea.',
    targetHours: 14,
    sourceReference: 'Pasta Drive (Ciência Política) — aguardando importação',
  },
  {
    id: 'ti-dados',
    code: '11',
    name: 'Tecnologia da Informação e Dados',
    shortName: 'TI e Dados',
    priority: 11,
    accentToken: 'blue',
    description:
      'Jornalismo de dados, dados abertos legislativos, segurança da informação, IA no ecossistema informativo e métricas digitais.',
    targetHours: 14,
    sourceReference: 'Pasta Drive (TI e Dados) — aguardando importação',
  },
  {
    id: 'lingua-inglesa',
    code: '12',
    name: 'Língua Inglesa',
    shortName: 'Inglês',
    priority: 12,
    accentToken: 'mint',
    description:
      'Leitura e interpretação de textos jornalísticos, políticos e institucionais em língua inglesa no padrão Cebraspe.',
    targetHours: 12,
    sourceReference: 'Pasta Drive (Língua Inglesa) — aguardando importação',
  },
];

export const INITIAL_QUESTIONS: Question[] = [
  // 5 questions linked to the full 7-stage Demo Lesson (lesson-ri-01)
  {
    id: 'q-demo-ri-01',
    subjectId: 'regimento-interno',
    lessonId: 'lesson-ri-01',
    statement:
      '[Demonstração] Na dinâmica interna da Câmara dos Deputados, a Mesa Diretora exerce exclusivamente funções de representação cerimonial, não lhe cabendo atribuições administrativas ou de direção dos trabalhos legislativos.',
    correctAnswer: 'ERRADO',
    explanation:
      'Item demonstrativo: a Mesa Diretora acumula a direção dos trabalhos legislativos e dos serviços administrativos da Câmara dos Deputados, não se limitando a papel meramente cerimonial. Confirme os artigos específicos no PDF oficial do RICD após importação.',
    legalBasis: 'Referência demonstrativa — conferir texto consolidado do RICD na Biblioteca',
    topic: 'Órgãos de Direção da Câmara',
    difficulty: 'basico',
    origin: 'demonstracao',
  },
  {
    id: 'q-demo-ri-02',
    subjectId: 'regimento-interno',
    lessonId: 'lesson-ri-01',
    statement:
      '[Demonstração] As comissões permanentes da Câmara dos Deputados subsistem através das legislaturas, ao passo que as comissões temporárias são constituídas com finalidade específica e extinguem-se ao término da legislatura ou quando alcançado o fim a que se destinam.',
    correctAnswer: 'CERTO',
    explanation:
      'Item demonstrativo: essa é uma distinção clássica cobrada pela banca — comissões permanentes integram a estrutura estável da Casa, enquanto temporárias possuem caráter transitório vinculado ao objeto ou prazo.',
    legalBasis: 'Referência demonstrativa — conferir capítulo de Comissões no RICD',
    topic: 'Comissões Permanentes e Temporárias',
    difficulty: 'basico',
    origin: 'demonstracao',
  },
  {
    id: 'q-demo-ri-03',
    subjectId: 'regimento-interno',
    lessonId: 'lesson-ri-01',
    statement:
      '[Demonstração] Em regra, no modelo de apreciação conclusiva pelas comissões, a matéria aprovada dispensa a deliberação do Plenário, salvo se houver recurso nos termos regimentais.',
    correctAnswer: 'CERTO',
    explanation:
      'Item demonstrativo: o poder conclusivo das comissões agiliza a tramitação legislativa, mas preserva o controle do Plenário mediante recurso interposto no prazo e quórum previstos no Regimento Interno.',
    legalBasis: 'Referência demonstrativa — conferir rito conclusivo no RICD',
    topic: 'Poder Conclusivo das Comissões',
    difficulty: 'intermediario',
    origin: 'demonstracao',
  },
  {
    id: 'q-demo-ri-04',
    subjectId: 'regimento-interno',
    lessonId: 'lesson-ri-01',
    statement:
      '[Demonstração] O Colégio de Líderes possui competência para substituir formalmente a votação nominal em Plenário quando houver urgência regimental, tornando dispensável a presença dos deputados.',
    correctAnswer: 'ERRADO',
    explanation:
      'Item demonstrativo: embora o Colégio de Líderes exerça papel central na organização da pauta e articulação política, ele não substitui a deliberação constitucional do Plenário nem dispensa os ritos de votação.',
    legalBasis: 'Referência demonstrativa — conferir atribuições do Colégio de Líderes no RICD',
    topic: 'Colégio de Líderes e Pauta',
    difficulty: 'intermediario',
    origin: 'demonstracao',
  },
  {
    id: 'q-demo-ri-05',
    subjectId: 'regimento-interno',
    lessonId: 'lesson-ri-01',
    statement:
      '[Demonstração] Na leitura atenta de itens do Cebraspe sobre tramitação, expressões absolutas como "sempre", "em qualquer hipótese" ou "vedado em todos os casos" frequentemente sinalizam a supressão indevida de uma exceção regimental.',
    correctAnswer: 'CERTO',
    explanation:
      'Item demonstrativo de estratégia Cebraspe: o Regimento Interno trabalha com regras gerais acompanhadas de exceções (como regimes de urgência, recursos ao Plenário e quóruns qualificados). Desconfie de absolutismos sem respaldo literal.',
    legalBasis: 'Nota metodológica demonstrativa — padrão Cebraspe',
    topic: 'Estratégia de Leitura Regimental',
    difficulty: 'basico',
    origin: 'demonstracao',
  },

  // Multi-subject demonstration items to test Cebraspe exam engine & mistake notebook
  {
    id: 'q-demo-jor-01',
    subjectId: 'comunicacao-jornalismo',
    statement:
      '[Demonstração] Na comunicação pública legislativa, o compromisso central é com o interesse público, a transparência e o direito à informação do cidadão, distinguindo-se da promoção pessoal de agentes políticos.',
    correctAnswer: 'CERTO',
    explanation:
      'Item demonstrativo: a comunicação pública no Legislativo deve assegurar acesso plural e transparente às atividades parlamentares, observando impessoalidade e interesse público.',
    legalBasis: 'Conceito demonstrativo — validar com bibliografia da Biblioteca',
    topic: 'Comunicação Pública e Jornalismo Legislativo',
    difficulty: 'basico',
    origin: 'demonstracao',
  },
  {
    id: 'q-demo-jor-02',
    subjectId: 'comunicacao-jornalismo',
    statement:
      '[Demonstração] Na técnica da pirâmide invertida aplicada à apuração jornalística, as informações de maior relevância noticiosa devem ser reservadas exclusivamente para o parágrafo final, a fim de manter o suspense narrativo.',
    correctAnswer: 'ERRADO',
    explanation:
      'Item demonstrativo: a pirâmide invertida organiza a notícia em ordem decrescente de relevância, concentrando o essencial no lide (abertura) para facilitar leitura rápida e edição.',
    legalBasis: 'Conceito demonstrativo de redação jornalística',
    topic: 'Técnicas de Redação e Lide',
    difficulty: 'basico',
    origin: 'demonstracao',
  },
  {
    id: 'q-demo-pl-01',
    subjectId: 'processo-legislativo',
    statement:
      '[Demonstração] No processo legislativo bicameral brasileiro, o projeto de lei aprovado por uma Casa é revisto pela outra; caso a Casa revisora aprove emendas, estas retornam à Casa iniciadora para apreciação.',
    correctAnswer: 'CERTO',
    explanation:
      'Item demonstrativo: a Casa iniciadora detém a palavra final sobre emendas apresentadas pela Casa revisora no procedimento legislativo ordinário.',
    legalBasis: 'Referência demonstrativa — conferir texto constitucional na Biblioteca',
    topic: 'Tramitação Bicameral e Emendas',
    difficulty: 'intermediario',
    origin: 'demonstracao',
  },
  {
    id: 'q-demo-pl-02',
    subjectId: 'processo-legislativo',
    statement:
      '[Demonstração] O veto presidencial a projeto de lei só pode ser rejeitado em sessão exclusiva da Câmara dos Deputados, sem participação do Senado Federal.',
    correctAnswer: 'ERRADO',
    explanation:
      'Item demonstrativo: a apreciação de veto presidencial ocorre em sessão conjunta do Congresso Nacional (Câmara e Senado), observando o quórum constitucional.',
    legalBasis: 'Referência demonstrativa — conferir processo legislativo constitucional',
    topic: 'Sanção e Veto Presidencial',
    difficulty: 'basico',
    origin: 'demonstracao',
  },
  {
    id: 'q-demo-const-01',
    subjectId: 'direito-constitucional',
    statement:
      '[Demonstração] A vedação à censura de natureza política, ideológica e artística integra os princípios constitucionais aplicáveis à comunicação social no Brasil.',
    correctAnswer: 'CERTO',
    explanation:
      'Item demonstrativo: a liberdade de expressão e de informação, com vedação à censura prévia de caráter político, ideológico ou artístico, é pilar constitucional diretamente relevante ao cargo de Jornalismo.',
    legalBasis: 'Referência demonstrativa — conferir capítulo da Comunicação Social na CF/88',
    topic: 'Comunicação Social na Constituição',
    difficulty: 'basico',
    origin: 'demonstracao',
  },
  {
    id: 'q-demo-port-01',
    subjectId: 'lingua-portuguesa',
    statement:
      '[Demonstração] Em questões de reescrita do Cebraspe, a manutenção da correção gramatical é suficiente para tornar o item certo, mesmo quando houver alteração do sentido original do texto-base.',
    correctAnswer: 'ERRADO',
    explanation:
      'Item demonstrativo: o Cebraspe costuma exigir cumulativamente a preservação da correção gramatical E do sentido original do texto. Se um dos requisitos falhar, o item está errado.',
    legalBasis: 'Estratégia demonstrativa — Língua Portuguesa Cebraspe',
    topic: 'Reescrita e Preservação de Sentido',
    difficulty: 'basico',
    origin: 'demonstracao',
  },
  {
    id: 'q-demo-adm-01',
    subjectId: 'direito-administrativo',
    statement:
      '[Demonstração] No regime jurídico da Lei de Acesso à Informação, a publicidade constitui o preceito geral e o sigilo figura como exceção devidamente justificada.',
    correctAnswer: 'CERTO',
    explanation:
      'Item demonstrativo: a transparência ativa e passiva orienta a atuação estatal, restringindo o sigilo às hipóteses legais estritas.',
    legalBasis: 'Conceito demonstrativo — conferir LAI na Biblioteca',
    topic: 'Transparência e Acesso à Informação',
    difficulty: 'basico',
    origin: 'demonstracao',
  },
  ...PREPARED_BASE_QUESTIONS,
];

export const INITIAL_LESSONS: Lesson[] = [
  {
    id: 'lesson-ri-01',
    subjectId: 'regimento-interno',
    moduleTitle: 'Módulo 01 · Estrutura e Dinâmica Parlamentar',
    order: 1,
    title: 'Órgãos da Câmara, Comissões e Rito Básico de Tramitação',
    subtitle:
      'Aula demonstrativa completa em 7 estágios para validar leitura pedagógica, recuperação ativa e desbloqueio por domínio (80%).',
    origin: 'demonstracao',
    hasContent: true,
    sourceReference: 'Material Demonstrativo · Aguardando vinculação ao PDF oficial do RICD',
    estimatedMinutes: 45,
    panorama: {
      summary:
        'Esta aula demonstrativa apresenta a arquitetura funcional da Câmara dos Deputados: quem dirige os trabalhos, como as comissões filtram e decidem proposições e qual é o papel estratégico do Plenário e do Colégio de Líderes.',
      objectives: [
        'Diferenciar atribuições da Mesa Diretora, do Colégio de Líderes, das Comissões e do Plenário.',
        'Reconhecer a diferença entre comissões permanentes e temporárias sem cair em trocas conceituais.',
        'Entender a lógica do poder conclusivo das comissões e o mecanismo de recurso ao Plenário.',
        'Identificar palavras-armadilha típicas de itens Certo/Errado do Cebraspe em normas regimentais.',
      ],
      examStrategy:
        'Em normas regimentais, o Cebraspe explora trocas de competência entre órgãos ("Mesa" no lugar de "Plenário", "Líderes" no lugar de "Comissão") e supressão de exceções. Leia cada verbo de competência com atenção cirúrgica.',
      keyTopics: [
        'Mesa Diretora e direção administrativo-legislativa',
        'Comissões Permanentes vs. Temporárias',
        'Poder Conclusivo e Recurso ao Plenário',
        'Colégio de Líderes e organização da pauta',
      ],
    },
    glossary: [
      {
        term: 'Poder Conclusivo',
        definition:
          'Mecanismo pelo qual comissões temáticas aprovam determinadas proposições dispensando a votação em Plenário, salvo apresentação de recurso regimental.',
      },
      {
        term: 'Legislatura',
        definition:
          'Período de quatro anos correspondente à duração do mandato dos deputados federais, dividido em sessões legislativas anuais.',
      },
      {
        term: 'Proposição',
        definition:
          'Toda matéria sujeita à deliberação da Câmara dos Deputados (projetos de lei, emendas, requerimentos, indicações, entre outras).',
      },
      {
        term: 'Quórum',
        definition:
          'Número mínimo de parlamentares exigido para abrir sessão, iniciar ordem do dia ou aprovar determinada deliberação.',
      },
    ],
    mindMap: {
      centralTopic: 'Arquitetura da Câmara (Demonstração)',
      branches: [
        {
          id: 'b1',
          label: 'Mesa Diretora',
          children: [
            'Direção dos trabalhos legislativos',
            'Gestão dos serviços administrativos',
            'Presidência, Vice-Presidências e Secretarias',
          ],
        },
        {
          id: 'b2',
          label: 'Comissões',
          children: [
            'Permanentes: estrutura contínua por área temática',
            'Temporárias: finalidade específica e prazo definido',
            'Poder conclusivo (com possibilidade de recurso)',
          ],
        },
        {
          id: 'b3',
          label: 'Plenário',
          children: [
            'Órgão máximo de deliberação política da Casa',
            'Aprecia recursos contra decisão conclusiva',
            'Delibera matérias reservadas e urgências',
          ],
        },
        {
          id: 'b4',
          label: 'Colégio de Líderes',
          children: [
            'Articulação de bancadas e blocos',
            'Apoio na organização da pauta',
            'Não substitui a votação do Plenário',
          ],
        },
      ],
    },
    chapters: [
      {
        id: 'ch-ri-01-1',
        number: 'Capítulo 1',
        title: 'Mesa Diretora, Plenário e Colégio de Líderes: quem comanda cada etapa',
        estimatedMinutes: 15,
        paragraphs: [
          'Para compreender o funcionamento da Câmara dos Deputados — tanto para acertar itens objetivos quanto para escrever com precisão jornalística na prova discursiva — é indispensável separar **quem administra e conduz os ritos** de **quem decide politicamente o mérito das proposições**.',
          'A **Mesa Diretora** é o órgão colegiado responsável pela direção dos trabalhos legislativos e dos serviços administrativos da Casa. Já o **Plenário** representa a instância soberana de deliberação, onde se manifestam as maiorias políticas em matérias reservadas ou quando acionado por recurso regimental.',
          'Ao lado desses dois pilares atua o **Colégio de Líderes**, instância fundamental de coordenação partidária na definição de prioridades da pauta. Contudo, sua atuação articuladora jamais substitui o rito formal de deliberação constitucional e regimental do Plenário.',
        ],
        paragraphReferences: {
          1: [
            {
              id: 'ref-demo-ricd-mesa',
              fileName: 'Regimento Interno da Câmara dos Deputados (Resolução nº 17/1989)',
              documentId: 'ext-ricd-oficial',
              pdfPageNumber: null,
              chapterOrSection: 'Título II — Dos Órgãos da Câmara · Capítulo I (Da Mesa)',
              legalCitation: 'RICD, art. 14 e art. 15',
              sourceKind: 'fonte_oficial_externa',
              externalUrl: 'https://www2.camara.leg.br/atividade-legislativa/legislacao/regimento-interno-da-camara-dos-deputados',
              note: 'Referência normativa oficial externa. Ao importar o PDF do RICD na Biblioteca, as páginas exatas do arquivo serão vinculadas automaticamente.',
            },
          ],
          2: [
            {
              id: 'ref-demo-ricd-lideres',
              fileName: 'Regimento Interno da Câmara dos Deputados (Resolução nº 17/1989)',
              documentId: 'ext-ricd-oficial',
              pdfPageNumber: null,
              chapterOrSection: 'Título II — Dos Órgãos da Câmara · Capítulo II (Das Lideranças)',
              legalCitation: 'RICD, art. 20 (Colégio de Líderes)',
              sourceKind: 'fonte_oficial_externa',
              externalUrl: 'https://www2.camara.leg.br/atividade-legislativa/legislacao/regimento-interno-da-camara-dos-deputados',
            },
          ],
        },
        strategicHighlights: [
          'Mesa Diretora acumula direção legislativa e administrativa.',
          'Colégio de Líderes coordena a pauta, mas não substitui votação em Plenário.',
          'Plenário é o órgão soberano de deliberação da Casa.',
        ],
        pedagogicalBlocks: [
          {
            id: 'pb-1',
            type: 'memorize',
            title: 'Tríade essencial da direção interna',
            content:
              'Mesa Diretora conduz trabalhos e administração; Comissões instruem e filtram tecnicamente; Plenário detém a deliberação máxima da Câmara.',
            sourceReferences: [
              {
                id: 'ref-demo-pb1',
                fileName: 'Regimento Interno da Câmara dos Deputados (Resolução nº 17/1989)',
                documentId: 'ext-ricd-oficial',
                pdfPageNumber: null,
                chapterOrSection: 'Título II — Dos Órgãos da Câmara',
                legalCitation: 'RICD, arts. 14, 22 e 24',
                sourceKind: 'fonte_oficial_externa',
                externalUrl: 'https://www2.camara.leg.br/atividade-legislativa/legislacao/regimento-interno-da-camara-dos-deputados',
              },
            ],
          },
          {
            id: 'pb-2',
            type: 'quem_faz',
            title: 'Divisão prática de papéis na Casa',
            content:
              'Organização dos trabalhos e serviços administrativos → Mesa Diretora. Coordenação de bancadas na agenda → Colégio de Líderes. Decisão soberana final → Plenário.',
          },
          {
            id: 'pb-3',
            type: 'o_que_troca',
            title: 'Troca clássica de órgãos',
            content:
              'A banca costuma atribuir ao Colégio de Líderes poder para dispensar votação do Plenário ou restringir a Mesa Diretora a funções puramente cerimoniais. Ambas as formulações tornam o item ERRADO.',
          },
          {
            id: 'pb-4',
            type: 'fundamento_legal',
            title: 'Rastreabilidade normativa (Demonstração)',
            content:
              'Os dispositivos exatos do Regimento Interno da Câmara dos Deputados serão vinculados página a página após o upload/importação do PDF oficial na seção Biblioteca.',
            reference: 'Status: Fonte oficial externa (aguardando vínculo de página com PDF do curso)',
            sourceReferences: [
              {
                id: 'ref-demo-pb4',
                fileName: 'Constituição Federal de 1988',
                documentId: 'ext-cf88',
                pdfPageNumber: null,
                chapterOrSection: 'Título IV — Da Organização dos Poderes · Do Poder Legislativo',
                legalCitation: 'CF/88, arts. 51 e 58',
                sourceKind: 'fonte_oficial_externa',
                externalUrl: 'https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm',
              },
            ],
          },
        ],
        comparativeTable: {
          title: 'Comparativo Demonstrativo · Órgãos da Câmara dos Deputados',
          headers: ['Órgão', 'Natureza Principal', 'Papel na Tramitação', 'Pegadinha Comum'],
          rows: [
            [
              'Mesa Diretora',
              'Direção legislativa e administrativa',
              'Conduz sessões, distribui serviços e gere a Casa',
              'Dizer que atua apenas em cerimônias',
            ],
            [
              'Colégio de Líderes',
              'Articulação político-partidária',
              'Colabora na definição da pauta e acordos de procedimento',
              'Afirmar que substitui voto do Plenário',
            ],
            [
              'Plenário',
              'Deliberação soberana',
              'Decide matérias reservadas e recursos de comissões',
              'Ignorar hipóteses de poder conclusivo',
            ],
          ],
          sourceReferences: [
            {
              id: 'ref-demo-tbl1',
              fileName: 'Regimento Interno da Câmara dos Deputados (Resolução nº 17/1989)',
              documentId: 'ext-ricd-oficial',
              pdfPageNumber: null,
              chapterOrSection: 'Título II — Dos Órgãos da Câmara',
              legalCitation: 'RICD, arts. 14, 20 e 24',
              sourceKind: 'fonte_oficial_externa',
              externalUrl: 'https://www2.camara.leg.br/atividade-legislativa/legislacao/regimento-interno-da-camara-dos-deputados',
            },
          ],
        },
      },
      {
        id: 'ch-ri-01-2',
        number: 'Capítulo 2',
        title: 'Comissões Permanentes, Temporárias e o Poder Conclusivo',
        estimatedMinutes: 15,
        paragraphs: [
          'As **comissões** constituem o núcleo técnico do trabalho parlamentar. Sem elas, o Plenário ficaria congestionado por milhares de **Proposições** simultâneas. Por isso, o Regimento divide-as em **permanentes** — que integram a estrutura estável da Casa ao longo das **Legislaturas** — e **temporárias**, criadas para um fim determinado e extintas quando concluem seu trabalho ou ao final da legislatura.',
          'Um dos institutos mais cobrados em provas da Câmara é o **Poder Conclusivo** das comissões. Nele, determinados projetos passam diretamente pela análise de mérito e admissibilidade nas comissões designadas e seguem adiante sem necessidade de passar pelo Plenário — salvo se houver recurso regimental que leve a matéria à deliberação plenária.',
        ],
        paragraphReferences: {
          0: [
            {
              id: 'ref-demo-ricd-comissoes',
              fileName: 'Regimento Interno da Câmara dos Deputados (Resolução nº 17/1989)',
              documentId: 'ext-ricd-oficial',
              pdfPageNumber: null,
              chapterOrSection: 'Título II — Capítulo IV (Das Comissões)',
              legalCitation: 'RICD, art. 22 (Permanentes e Temporárias)',
              sourceKind: 'fonte_oficial_externa',
              externalUrl: 'https://www2.camara.leg.br/atividade-legislativa/legislacao/regimento-interno-da-camara-dos-deputados',
            },
          ],
          1: [
            {
              id: 'ref-demo-cf-conclusivo',
              fileName: 'Constituição Federal de 1988 & RICD',
              documentId: 'ext-cf88',
              pdfPageNumber: null,
              chapterOrSection: 'Das Comissões · Poder Conclusivo',
              legalCitation: 'CF/88, art. 58, § 2º, I; RICD, art. 24, II e art. 58',
              sourceKind: 'fonte_oficial_externa',
              externalUrl: 'https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm',
            },
          ],
        },
        diagramReferences: [
          {
            id: 'ref-demo-diag-tramitacao',
            fileName: 'Regimento Interno da Câmara dos Deputados (Resolução nº 17/1989)',
            documentId: 'ext-ricd-oficial',
            pdfPageNumber: null,
            chapterOrSection: 'Título V — Da Apreciação das Proposições',
            legalCitation: 'RICD, arts. 24, 58 e 139',
            sourceKind: 'fonte_oficial_externa',
            externalUrl: 'https://www2.camara.leg.br/atividade-legislativa/legislacao/regimento-interno-da-camara-dos-deputados',
          },
        ],
        strategicHighlights: [
          'Comissões permanentes subsistem através das legislaturas.',
          'Comissões temporárias têm objeto específico e duração finita.',
          'Poder conclusivo dispensa o Plenário, salvo recurso regimental.',
        ],
        includeInteractiveDiagram: true,
        pedagogicalBlocks: [
          {
            id: 'pb-5',
            type: 'nao_confunda',
            title: 'Permanentes × Temporárias',
            content:
              'Comissões permanentes não se extinguem com o fim da legislatura — apenas têm sua composição renovada. Já as temporárias encerram-se ao atingir a finalidade, expirar o prazo ou terminar a legislatura.',
            sourceReferences: [
              {
                id: 'ref-demo-pb5',
                fileName: 'Regimento Interno da Câmara dos Deputados (Resolução nº 17/1989)',
                documentId: 'ext-ricd-oficial',
                pdfPageNumber: null,
                chapterOrSection: 'Capítulo IV — Das Comissões',
                legalCitation: 'RICD, art. 22, I e II',
                sourceKind: 'fonte_oficial_externa',
                externalUrl: 'https://www2.camara.leg.br/atividade-legislativa/legislacao/regimento-interno-da-camara-dos-deputados',
              },
            ],
          },
          {
            id: 'pb-6',
            type: 'excecao',
            title: 'A válvula de segurança do Poder Conclusivo',
            content:
              'Nunca aceite a afirmação de que o poder conclusivo retira definitivamente a matéria do alcance do Plenário. A regra convive com a exceção expressa do recurso regimental.',
            sourceReferences: [
              {
                id: 'ref-demo-pb6',
                fileName: 'Constituição Federal de 1988',
                documentId: 'ext-cf88',
                pdfPageNumber: null,
                chapterOrSection: 'Das Comissões',
                legalCitation: 'CF/88, art. 58, § 2º, I (recurso de 1/10 dos membros)',
                sourceKind: 'fonte_oficial_externa',
                externalUrl: 'https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm',
              },
            ],
          },
          {
            id: 'pb-7',
            type: 'macete',
            title: 'Mnemônico P-T-C',
            content:
              'Permanente = Permanece entre legislaturas | Temporária = Tem termo final | Conclusiva = Conclui na comissão, salvo recurso ao Plenário.',
          },
          {
            id: 'pb-8',
            type: 'na_pratica',
            title: 'Como isso aparece na rotina do Jornalista Legislativo',
            content:
              'Ao cobrir a aprovação de um projeto na Comissão de Comunicação ou na CCJC, o repórter da Agência Câmara precisa verificar imediatamente se o texto tramita em caráter conclusivo para informar corretamente ao cidadão se ele segue direto ao Senado ou ainda irá ao Plenário.',
          },
        ],
        expandableExamples: [
          {
            id: 'ex-1',
            title: 'Exemplo prático: notícia sobre aprovação conclusiva em comissão',
            scenario:
              'Um projeto de lei ordinária sobre transparência de dados públicos recebe parecer favorável na comissão temática e na comissão de constitucionalidade, sob rito conclusivo.',
            analysis:
              'Caso não seja protocolado recurso ao Plenário dentro do prazo regimental, a matéria encerra sua tramitação na Câmara sem votação em Plenário. Na cobertura jornalística, dizer "agora vai obrigatoriamente ao Plenário" seria um erro técnico grave.',
            sourceReferences: [
              {
                id: 'ref-demo-ex1',
                fileName: 'Regimento Interno da Câmara dos Deputados (Resolução nº 17/1989)',
                documentId: 'ext-ricd-oficial',
                pdfPageNumber: null,
                chapterOrSection: 'Do Recurso contra Decisão Conclusiva',
                legalCitation: 'RICD, art. 58, §§ 1º a 3º',
                sourceKind: 'fonte_oficial_externa',
                externalUrl: 'https://www2.camara.leg.br/atividade-legislativa/legislacao/regimento-interno-da-camara-dos-deputados',
              },
            ],
          },
        ],
      },
      {
        id: 'ch-ri-01-3',
        number: 'Capítulo 3',
        title: 'Leitura Cirúrgica no Padrão Cebraspe e Conexões Interdisciplinares',
        estimatedMinutes: 15,
        paragraphs: [
          'Na prova objetiva do Cebraspe, cada item errado anula um item certo (`+1 / -1 / 0`). Portanto, dominar o conteúdo caminha junto com **gestão de risco** e leitura analítica de qualificadores: palavras como *sempre*, *apenas*, *exclusivamente* e *em qualquer caso* exigem verificação imediata de exceções.',
          'Além disso, o Regimento Interno dialoga diretamente com o **Processo Legislativo Constitucional** e com o **Jornalismo Legislativo**: entender o rito parlamentar qualifica simultaneamente sua pontuação em provas objetivas e a precisão técnica da sua prova discursiva.',
        ],
        strategicHighlights: [
          'No Cebraspe, deixar em branco (0) protege sua nota líquida quando há dúvida genuína sem base.',
          'Termos absolutos frequentemente ocultam exceções regimentais.',
          'Conectar RICD + Processo Legislativo + Jornalismo multiplica retenção.',
        ],
        pedagogicalBlocks: [
          {
            id: 'pb-9',
            type: 'como_cai',
            title: 'Formato típico da assertiva Cebraspe',
            content:
              'A banca apresenta uma premissa verdadeira na primeira metade da frase e insere uma restrição indevida ("exclusivamente", "vedada em qualquer hipótese") na cláusula final.',
          },
          {
            id: 'pb-10',
            type: 'o_que_focar',
            title: 'Prioridade máxima nesta fase',
            content:
              'Foque em competências de órgãos, prazos, quóruns e exceções de tramitação. Evite decorar detalhes acessórios antes de consolidar a espinha dorsal dos ritos.',
          },
          {
            id: 'pb-11',
            type: 'erro_fatal',
            title: 'Chutar por impulso em norma regimental',
            content:
              'Responder sem lastro em item de exceção regimental converte um 0 seguro em −1. Use a opção EM BRANCO de forma estratégica nos simulados e registre qualquer erro real no Caderno de Erros.',
          },
          {
            id: 'pb-12',
            type: 'conexao',
            title: 'Ponte com Processo Legislativo e Comunicação Pública',
            content:
              'O rito conclusivo das comissões na Câmara decorre diretamente da matriz constitucional do processo legislativo e define pautas diárias de cobertura institucional da TV, Rádio e Agência Câmara.',
          },
        ],
        legalReferences: [
          'Regimento Interno da Câmara dos Deputados (Resolução nº 17/1989) — conferir redação atualizada no material oficial importado.',
          'Constituição Federal de 1988 — Seção do Processo Legislativo (validação documental pendente na Biblioteca).',
        ],
      },
    ],
    activeRecall: [
      {
        id: 'ar-ri-01-1',
        prompt:
          'Sem consultar a teoria, explique com suas palavras a diferença entre as atribuições da Mesa Diretora e do Colégio de Líderes.',
        expectedKeyPoints: [
          'Mesa Diretora dirige trabalhos legislativos e serviços administrativos da Casa.',
          'Colégio de Líderes articula bancadas e contribui para a pauta, sem substituir votação em Plenário.',
        ],
      },
      {
        id: 'ar-ri-01-2',
        prompt:
          'O que caracteriza o Poder Conclusivo das comissões e qual mecanismo garante o controle pelo Plenário?',
        expectedKeyPoints: [
          'Permite aprovação da proposição pelas comissões dispensando votação em Plenário.',
          'O controle do Plenário é preservado por meio de recurso regimental.',
        ],
      },
      {
        id: 'ar-ri-01-3',
        prompt:
          'Por que uma comissão permanente difere de uma comissão temporária ao final da legislatura?',
        expectedKeyPoints: [
          'A permanente subsiste através das legislaturas (integrando a estrutura contínua da Casa).',
          'A temporária tem finalidade específica e se extingue ao cumprir o objetivo, vencer o prazo ou encerrar a legislatura.',
        ],
      },
    ],
    turboReview: [
      'Mesa Diretora = direção legislativa + direção administrativa (nunca apenas cerimonial).',
      'Colégio de Líderes = articulação de pauta; jamais substitui votação em Plenário.',
      'Comissões Permanentes subsistem entre legislaturas; Temporárias têm fim específico e duração limitada.',
      'Poder Conclusivo dispensa o Plenário como regra do rito, mas sempre admite recurso nos termos regimentais.',
      'No Cebraspe (+1 / −1 / 0), desconfie de absolutismos ("sempre", "exclusivamente") sem checar exceções.',
    ],
    questionIds: [
      'q-demo-ri-01',
      'q-demo-ri-02',
      'q-demo-ri-03',
      'q-demo-ri-04',
      'q-demo-ri-05',
    ],
    flashcardIds: ['fc-demo-01', 'fc-demo-02', 'fc-demo-03', 'fc-demo-04'],
  },
  ...PREPARED_BASE_LESSONS,
];

export function buildInitialFlashcards(todayKey: string): Flashcard[] {
  return [
    {
      id: 'fc-demo-01',
      subjectId: 'regimento-interno',
      lessonId: 'lesson-ri-01',
      type: 'certo_errado',
      front:
        '[Demonstração · Certo ou Errado] A Mesa Diretora da Câmara dos Deputados acumula a direção dos trabalhos legislativos e dos serviços administrativos da Casa.',
      back: 'CERTO. A Mesa Diretora não é apenas cerimonial: conduz os trabalhos legislativos e dirige a administração interna da Câmara.',
      tags: ['RICD', 'Mesa_Diretora', 'Demonstracao'],
      origin: 'demonstracao',
      intervalStep: 0,
      nextReviewDate: todayKey,
      easeFactor: 2.5,
      reviewHistory: [],
    },
    {
      id: 'fc-demo-02',
      subjectId: 'regimento-interno',
      lessonId: 'lesson-ri-01',
      type: 'lacuna',
      front:
        '[Demonstração · Lacuna] As comissões {{permanentes}} subsistem através das legislaturas, enquanto as comissões {{temporárias}} extinguem-se ao atingir sua finalidade ou ao término da legislatura.',
      back: 'permanentes · temporárias',
      hint: 'Lembre-se do macete P-T-C.',
      tags: ['RICD', 'Comissoes', 'Demonstracao'],
      origin: 'demonstracao',
      intervalStep: 0,
      nextReviewDate: todayKey,
      easeFactor: 2.5,
      reviewHistory: [],
    },
    {
      id: 'fc-demo-03',
      subjectId: 'regimento-interno',
      lessonId: 'lesson-ri-01',
      type: 'aberta',
      front:
        '[Demonstração · Recuperação Ativa] Qual mecanismo preserva o controle do Plenário sobre projetos aprovados em caráter conclusivo pelas comissões?',
      back: 'O recurso regimental ao Plenário, interposto dentro do prazo e quórum previstos no Regimento Interno.',
      tags: ['RICD', 'Poder_Conclusivo', 'Demonstracao'],
      origin: 'demonstracao',
      intervalStep: 0,
      nextReviewDate: todayKey,
      easeFactor: 2.5,
      reviewHistory: [],
    },
    {
      id: 'fc-demo-04',
      subjectId: 'regimento-interno',
      lessonId: 'lesson-ri-01',
      type: 'certo_errado',
      front:
        '[Demonstração · Certo ou Errado] O Colégio de Líderes pode substituir a votação formal do Plenário em casos de urgência.',
      back: 'ERRADO. O Colégio de Líderes articula bancadas e apoia a organização da pauta, mas nunca substitui a deliberação do Plenário.',
      tags: ['RICD', 'Lideres', 'Demonstracao'],
      origin: 'demonstracao',
      intervalStep: 0,
      nextReviewDate: todayKey,
      easeFactor: 2.5,
      reviewHistory: [],
    },
    {
      id: 'fc-demo-05',
      subjectId: 'comunicacao-jornalismo',
      lessonId: 'lesson-jor-01',
      type: 'aberta',
      front:
        '[Demonstração · Recuperação Ativa] O que diferencia a Comunicação Pública Legislativa da comunicação promocional de agentes políticos?',
      back: 'A comunicação pública orienta-se pelo interesse público, pela impessoalidade, pela transparência e pelo direito do cidadão à informação plural sobre o Parlamento.',
      tags: ['Jornalismo', 'Comunicacao_Publica', 'Demonstracao'],
      origin: 'demonstracao',
      intervalStep: 0,
      nextReviewDate: todayKey,
      easeFactor: 2.5,
      reviewHistory: [],
    },
    {
      id: 'fc-demo-06',
      subjectId: 'comunicacao-jornalismo',
      lessonId: 'lesson-jor-01',
      type: 'lacuna',
      front:
        '[Demonstração · Lacuna] Na técnica da {{pirâmide invertida}}, as informações mais relevantes são concentradas no {{lide}} (abertura do texto jornalístico).',
      back: 'pirâmide invertida · lide',
      tags: ['Jornalismo', 'Redacao', 'Demonstracao'],
      origin: 'demonstracao',
      intervalStep: 1,
      nextReviewDate: todayKey,
      easeFactor: 2.5,
      reviewHistory: [],
    },
    {
      id: 'fc-demo-07',
      subjectId: 'processo-legislativo',
      lessonId: 'lesson-pl-01',
      type: 'certo_errado',
      front:
        '[Demonstração · Certo ou Errado] Se a Casa revisora aprova emendas a um projeto de lei ordinária, o texto emendado retorna à Casa iniciadora.',
      back: 'CERTO. A Casa iniciadora analisa as emendas da Casa revisora no rito legislativo bicameral.',
      tags: ['Processo_Legislativo', 'Bicameralismo', 'Demonstracao'],
      origin: 'demonstracao',
      intervalStep: 0,
      nextReviewDate: todayKey,
      easeFactor: 2.5,
      reviewHistory: [],
    },
    {
      id: 'fc-demo-08',
      subjectId: 'direito-constitucional',
      lessonId: 'lesson-const-01',
      type: 'lacuna',
      front:
        '[Demonstração · Lacuna] No regime constitucional da comunicação social, é vedada toda e qualquer {{censura}} de natureza política, ideológica e artística.',
      back: 'censura',
      tags: ['Constitucional', 'Comunicacao_Social', 'Demonstracao'],
      origin: 'demonstracao',
      intervalStep: 0,
      nextReviewDate: todayKey,
      easeFactor: 2.5,
      reviewHistory: [],
    },
    {
      id: 'fc-demo-09',
      subjectId: 'lingua-portuguesa',
      lessonId: 'lesson-port-01',
      type: 'aberta',
      front:
        '[Demonstração · Recuperação Ativa] Quais dois requisitos costumam ser exigidos simultaneamente nas questões de reescrita do Cebraspe?',
      back: '1) Manutenção da correção gramatical e 2) Preservação do sentido original do texto-base.',
      tags: ['Portugues', 'Cebraspe', 'Demonstracao'],
      origin: 'demonstracao',
      intervalStep: 0,
      nextReviewDate: todayKey,
      easeFactor: 2.5,
      reviewHistory: [],
    },
    ...PREPARED_BASE_FLASHCARDS.map((fc) => ({
      ...fc,
      nextReviewDate: todayKey,
    })),
  ];
}

export const INITIAL_WRITING_PROMPTS: WritingPrompt[] = [
  {
    id: 'wp-demo-01',
    subjectId: 'discursiva',
    title: 'Transparência legislativa e combate à desinformação na cobertura da Câmara',
    context:
      '[Proposta de Demonstração] A ampliação do acesso digital aos trabalhos parlamentares aproxima o cidadão das decisões legislativas, mas impõe ao jornalismo institucional o desafio de traduzir ritos complexos sem perda de precisão técnica ou impessoalidade.',
    command:
      'Redija um texto dissertativo-expositivo abordando: (1) o papel da comunicação pública no fortalecimento da transparência legislativa; (2) os cuidados técnicos na tradução de ritos regimentais para o público amplo; e (3) estratégias jornalísticas de checagem e contextualização frente à desinformação.',
    minWords: 180,
    maxWords: 380,
    suggestedMinutes: 35,
    origin: 'demonstracao',
    criteria: [
      {
        id: 'crit-conteudo',
        label: 'Atendimento integral aos 3 tópicos do comando',
        maxScore: 10,
        isOfficialVerified: false,
        description:
          'Critério provisório de prática: verifica abordagem objetiva e fundamentada de cada aspecto solicitado.',
      },
      {
        id: 'crit-precisao',
        label: 'Precisão conceitual (Jornalismo Público e Legislativo)',
        maxScore: 8,
        isOfficialVerified: false,
        description:
          'Critério provisório de prática: uso rigoroso de conceitos sem imprecisões regimentais ou promocionais.',
      },
      {
        id: 'crit-estrutura',
        label: 'Macroestrutura, coesão e progressão textual',
        maxScore: 6,
        isOfficialVerified: false,
        description:
          'Critério provisório de prática: paragrafação clara, conectivos precisos e encadeamento lógico.',
      },
      {
        id: 'crit-norma',
        label: 'Domínio da norma culta e clareza jornalística',
        maxScore: 6,
        isOfficialVerified: false,
        description:
          'Critério provisório de prática: concisão, pontuação, concordância e ausência de ambiguidades.',
      },
    ],
  },
  {
    id: 'wp-demo-02',
    subjectId: 'comunicacao-jornalismo',
    title: 'Nota técnica e cobertura imparcial de tramitação conclusiva em comissão',
    context:
      '[Proposta de Demonstração] Uma comissão permanente aprova projeto de interesse social sob rito conclusivo, gerando debate intenso nas redes sociais sobre se a matéria já virou lei.',
    command:
      'Produza uma matéria informativa concisa (com título, lide e desenvolvimento) esclarecendo ao cidadão o estágio real da tramitação, o que significa a aprovação conclusiva e quais etapas ainda são necessárias até eventual sanção.',
    minWords: 150,
    maxWords: 320,
    suggestedMinutes: 30,
    origin: 'demonstracao',
    criteria: [
      {
        id: 'crit-lide',
        label: 'Qualidade do título e do lide (pirâmide invertida)',
        maxScore: 10,
        isOfficialVerified: false,
        description: 'Critério provisório de prática: resposta clara ao núcleo informativo logo na abertura.',
      },
      {
        id: 'crit-exatidao',
        label: 'Exatidão sobre rito conclusivo e próximas etapas',
        maxScore: 10,
        isOfficialVerified: false,
        description: 'Critério provisório de prática: explica recurso ao Plenário, revisão e sanção sem erros.',
      },
      {
        id: 'crit-impessoalidade',
        label: 'Impessoalidade, equilíbrio e clareza pública',
        maxScore: 10,
        isOfficialVerified: false,
        description: 'Critério provisório de prática: linguagem acessível sem adjetivação opinativa.',
      },
    ],
  },
];

export const INITIAL_LIBRARY_DOCUMENTS: LibraryDocument[] = [
  {
    id: 'doc-drive-ref-01',
    title: 'Pasta de Origem — Materiais do Concurso (Google Drive)',
    fileName: 'Pasta Google Drive · 1OuZHlc8TJZDfvOKoo6CecmzR6IIkbEKI',
    subjectId: 'regimento-interno',
    sourceType: 'google_drive_referencia',
    importStatus: 'aguardando_autorizacao_drive',
    processingStatus: 'nao_importado',
    pageReference: 'Não indexado (requer autorização explícita)',
    uploadedAt: PREP_DAY_DATE,
    notes:
      'Nenhum arquivo desta pasta foi importado ainda. Use o dia de preparação (17 dez) ou qualquer momento para conectar o Google Drive ou enviar PDFs localmente.',
    hasLocalBlob: false,
    origin: 'demonstracao',
  },
];

export const INITIAL_AUDIT_ITEMS: SyllabusAuditItem[] = [
  {
    id: 'aud-01',
    syllabusCode: 'RICD-01 (Demo)',
    syllabusItem: 'Órgãos da Câmara dos Deputados: Mesa, Comissões, Plenário e Colégio de Líderes',
    subjectId: 'regimento-interno',
    sourceDocumentName: 'Aguardando PDF oficial do RICD',
    sourcePageRange: 'Pendente de mapeamento',
    lessonId: 'lesson-ri-01',
    lessonLabel: 'Aula 01 (Demonstração)',
    relatedQuestionCount: 5,
    reviewStatus: 'Revisado (Demonstração)',
    coverageStatus: 'Cobertura parcial',
    origin: 'demonstracao',
    notes: 'Conteúdo demonstrativo estruturado para teste da trilha; requer confrontação com o PDF oficial.',
  },
  {
    id: 'aud-02',
    syllabusCode: 'RICD-02 (Demo)',
    syllabusItem: 'Sessões da Câmara, Ordem do Dia e Regimes de Tramitação',
    subjectId: 'regimento-interno',
    sourceDocumentName: 'Pasta Drive (não importado)',
    sourcePageRange: '—',
    lessonId: 'lesson-ri-02',
    lessonLabel: 'Aula 02 (Pendente)',
    relatedQuestionCount: 0,
    reviewStatus: 'Não revisado',
    coverageStatus: 'Material identificado',
    origin: 'demonstracao',
    notes: 'Tópico mapeado na trilha; aguardando envio do PDF para processamento incremental.',
  },
  {
    id: 'aud-03',
    syllabusCode: 'JOR-01 (Demo)',
    syllabusItem: 'Comunicação Pública, Jornalismo Legislativo e Ética Profissional',
    subjectId: 'comunicacao-jornalismo',
    sourceDocumentName: 'Aguardando PDF de Comunicação Social',
    sourcePageRange: '—',
    lessonId: 'lesson-jor-01',
    lessonLabel: 'Aula 01 (Pendente)',
    relatedQuestionCount: 2,
    reviewStatus: 'Não revisado',
    coverageStatus: 'Pendente',
    origin: 'demonstracao',
    notes: 'Possui 2 questões demonstrativas iniciais; capítulos teóricos aguardam material-fonte.',
  },
  {
    id: 'aud-04',
    syllabusCode: 'PL-01 (Demo)',
    syllabusItem: 'Processo Legislativo Constitucional: iniciativa, emendas, sanção e veto',
    subjectId: 'processo-legislativo',
    sourceDocumentName: 'Aguardando PDF de Processo Legislativo',
    sourcePageRange: '—',
    lessonId: 'lesson-pl-01',
    lessonLabel: 'Aula 01 (Pendente)',
    relatedQuestionCount: 2,
    reviewStatus: 'Em revisão',
    coverageStatus: 'Em processamento',
    origin: 'demonstracao',
    notes: 'Estrutura inicial definida; aguardando extração controlada por intervalo de páginas.',
  },
  {
    id: 'aud-05',
    syllabusCode: 'DISC-01 (Demo)',
    syllabusItem: 'Critérios oficiais da Prova Discursiva — Analista Legislativo (Jornalismo)',
    subjectId: 'discursiva',
    sourceDocumentName: 'Edital Oficial (aguardando upload)',
    sourcePageRange: '—',
    lessonId: 'lesson-disc-01',
    lessonLabel: 'Oficina Discursiva',
    relatedQuestionCount: 0,
    reviewStatus: 'Não revisado',
    coverageStatus: 'Aguardando auditoria',
    origin: 'demonstracao',
    notes: 'Atualmente utiliza critérios provisórios de prática claramente sinalizados.',
  },
];

export const INITIAL_ACHIEVEMENTS: Achievement[] = [
  {
    id: 'ach-jornada-comecou',
    title: 'Minha jornada começou',
    description:
      'Conclua a Aula 00 — Conhecendo minha futura carreira e finalize o primeiro desafio inaugural.',
    category: 'consistencia',
    requirementLabel: 'Aula 00 concluída (bônus inaugural único)',
    xpReward: 100,
  },
  {
    id: 'ach-inicio-oficial',
    title: 'Largada Oficial (18 dez)',
    description: 'Registre sua primeira atividade oficial no ciclo intensivo iniciado em 18 de dezembro.',
    category: 'consistencia',
    requirementLabel: '1º dia oficial (a partir de 18 dez)',
    xpReward: 50,
  },
  {
    id: 'ach-primeiro-capitulo',
    title: 'Primeiro Capítulo Dominado',
    description: 'Conclua seu primeiro capítulo oficial de teoria na trilha de estudos.',
    category: 'dominio',
    requirementLabel: '1 capítulo oficial concluído',
    xpReward: 40,
  },
  {
    id: 'ach-primeira-aula',
    title: 'Rito Completo (7 Estágios)',
    description: 'Finalize todos os 7 estágios de uma aula oficial com domínio ≥ 80%.',
    category: 'dominio',
    requirementLabel: '1 aula oficial completa',
    xpReward: 100,
  },
  {
    id: 'ach-foco-pomodoro',
    title: 'Mente em Foco',
    description: 'Complete seu primeiro ciclo de foco no Pomodoro durante a jornada oficial.',
    category: 'foco',
    requirementLabel: '1 ciclo Pomodoro oficial',
    xpReward: 30,
  },
  {
    id: 'ach-cebraspe-positivo',
    title: 'Saldo Líquido Positivo',
    description: 'Conclua um simulado oficial Cebraspe com pontuação líquida acima de zero.',
    category: 'questoes',
    requirementLabel: '1 simulado oficial positivo',
    xpReward: 50,
  },
  {
    id: 'ach-erro-recuperado',
    title: 'Fênix do Caderno de Erros',
    description: 'Recupere um erro oficial com 4 acertos consecutivos em tentativas separadas.',
    category: 'questoes',
    requirementLabel: '1 erro oficial recuperado (4/4)',
    xpReward: 80,
  },
  {
    id: 'ach-discursiva-ativa',
    title: 'Caneta Afiada',
    description: 'Conclua e salve uma prática discursiva completa com autoavaliação.',
    category: 'escrita',
    requirementLabel: '1 discursiva oficial concluída',
    xpReward: 60,
  },
  {
    id: 'ach-sequencia-3',
    title: 'Ritmo Constante',
    description: 'Mantenha 3 dias oficiais de estudo registrados a partir de 18 de dezembro.',
    category: 'consistencia',
    requirementLabel: '3 dias oficiais ativos',
    xpReward: 75,
  },
  {
    id: 'ach-flashcards-10',
    title: 'Memória de Longo Prazo',
    description: 'Realize 10 revisões oficiais de flashcards no sistema de repetição espaçada.',
    category: 'dominio',
    requirementLabel: '10 revisões oficiais',
    xpReward: 50,
  },
  {
    id: 'ach-semana-simulados',
    title: 'Reta Final de Simulados',
    description: 'Complete um simulado geral integrado no período de 11 a 15 de janeiro de 2027.',
    category: 'questoes',
    requirementLabel: 'Simulado entre 11 e 15 jan',
    xpReward: 120,
  },
];

export const INITIAL_WEEKLY_CHALLENGES: WeeklyChallenge[] = [
  {
    id: 'wc-01',
    title: 'Consistência de Simulados',
    description: 'Complete 3 baterias de questões Cebraspe nesta semana.',
    target: 3,
    progress: 0,
    xpBonus: 120,
    completed: false,
  },
  {
    id: 'wc-02',
    title: 'Disciplina de Flashcards',
    description: 'Realize 15 revisões de repetição espaçada na semana.',
    target: 15,
    progress: 0,
    xpBonus: 90,
    completed: false,
  },
  {
    id: 'wc-03',
    title: 'Prática Discursiva Regular',
    description: 'Conclua 2 exercícios discursivos com revisão estruturada.',
    target: 2,
    progress: 0,
    xpBonus: 110,
    completed: false,
  },
];

export function createInitialStudyState(): StudyAppState {
  const todayKey = getSaoPauloDateKey();
  const initialReviewAnchor =
    todayKey < STUDY_START_DATE ? STUDY_START_DATE : todayKey;

  const initialMistakes: Record<string, MistakeEntry> = {
    'q-demo-ri-04': {
      questionId: 'q-demo-ri-04',
      subjectId: 'regimento-interno',
      category: 'Confusão conceitual',
      notes:
        '[Exemplo demonstrativo] Confundi articulação de pauta pelo Colégio de Líderes com poder decisório de Plenário.',
      consecutiveCorrect: 1,
      recovered: false,
      createdAt: PREP_DAY_DATE,
      lastAttemptAt: PREP_DAY_DATE,
      isDemo: true,
      attempts: [
        { date: PREP_DAY_DATE, answer: 'CERTO', correct: false, responseTimeSec: 42 },
        { date: PREP_DAY_DATE, answer: 'ERRADO', correct: true, responseTimeSec: 28 },
      ],
    },
    'q-demo-pl-02': {
      questionId: 'q-demo-pl-02',
      subjectId: 'processo-legislativo',
      category: 'Desatenção',
      notes:
        '[Exemplo demonstrativo] Não notei a palavra "exclusiva" restringindo a apreciação de veto apenas à Câmara.',
      consecutiveCorrect: 2,
      recovered: false,
      createdAt: PREP_DAY_DATE,
      lastAttemptAt: PREP_DAY_DATE,
      isDemo: true,
      attempts: [
        { date: PREP_DAY_DATE, answer: 'CERTO', correct: false, responseTimeSec: 51 },
        { date: PREP_DAY_DATE, answer: 'ERRADO', correct: true, responseTimeSec: 31 },
        { date: PREP_DAY_DATE, answer: 'ERRADO', correct: true, responseTimeSec: 24 },
      ],
    },
  };

  const settings: UserSettings = {
    studentName: 'Carlos Augusto',
    theme: 'light',
    fontScale: 'md',
    reducedMotion: false,
    soundEffects: true,
    celebrationsEnabled: true,
    masteryThreshold: 80,
    questionTimerSec: 90,
    introDayMinutes: 0, // 17 dez é dia de preparação e configuração sem carga obrigatória
    intensiveDayMinutes: 480, // 8h/dia desde 18 dez 2026
    theoryShareMinutes: 270,
    questionsShareMinutes: 135,
    flashcardsShareMinutes: 35,
    aiEnabled: true,
    aiDailyRequestLimit: 20,
    aiRequestsUsedToday: 0,
    aiLastUsageDate: todayKey,
    driveFolderUrl: DRIVE_REFERENCE_URL,
    driveAuthorized: false,
    driveAutoSyncOnOpen: true,
    driveCloudCacheEnabled: true,
    offlineMode: false,
    freeLessonAccess: true,
  };

  return {
    version: 4,
    settings,
    subjects: INITIAL_SUBJECTS,
    lessons: INITIAL_LESSONS,
    lessonProgress: {
      'lesson-ri-01': {
        lessonId: 'lesson-ri-01',
        completedStages: [],
        completedChapterIds: [],
        completedRecallIds: [],
        practiceAccuracy: 0,
        practiceAttempts: 0,
        missedQuestionIds: [],
        needsRecovery: false,
        needsReview: false,
      },
    },
    questions: INITIAL_QUESTIONS,
    mistakes: initialMistakes,
    examSessions: [],
    flashcards: buildInitialFlashcards(initialReviewAnchor),
    writingPrompts: INITIAL_WRITING_PROMPTS,
    essays: {},
    libraryDocuments: INITIAL_LIBRARY_DOCUMENTS,
    auditItems: INITIAL_AUDIT_ITEMS,
    rewardEvents: [],
    xp: 0,
    streakDays: 0, // Sequência oficial inicia em 18 de dezembro de 2026
    longestStreak: 0,
    lastActiveDate: '',
    dailyLogs: {
      [todayKey]: {
        dateKey: todayKey,
        studyMinutes: 0,
        demoStudyMinutes: 0,
        completedLessons: [],
        correctAnswers: 0,
        wrongAnswers: 0,
        blankAnswers: 0,
        netScore: 0,
        xpEarned: 0,
        flashcardsReviewed: 0,
        writtenExercisesCompleted: 0,
        pomodorosCompleted: 0,
        missionsCompletedCount: 0,
        totalMissionsCount: todayKey < STUDY_START_DATE ? 0 : 5,
      },
    },
    achievements: INITIAL_ACHIEVEMENTS,
    weeklyChallenges: INITIAL_WEEKLY_CHALLENGES,
    activeLessonId: 'lesson-ri-01',
    pomodoro: {
      phase: 'foco',
      focusMinutes: 25,
      breakMinutes: 5,
      remainingSec: 25 * 60,
      isRunning: false,
      isEmergencyPaused: false,
      completedCyclesToday: 0,
      fullscreenOpen: false,
      distractionFree: false,
    },
    scheduleOverrides: {},
    pdfAnnotations: [],
    pdfBookmarks: [],
    commitment: createInitialCommitmentState(),
    inauguralLesson: createInitialInauguralLessonState(),
    offlineSubjectPacks: {},
  };
}
