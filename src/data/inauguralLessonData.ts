import type { NavSection, SourceReference } from '../types/study';

export const AULA00_OFFICIAL_SOURCES: Record<string, SourceReference> = {
  cf88_legislativo: {
    id: 'a00-ref-cf88-leg',
    fileName: 'Constituição Federal de 1988',
    documentId: 'ext-cf88',
    pdfPageNumber: null,
    chapterOrSection: 'Título IV — Capítulo I (Do Poder Legislativo)',
    legalCitation: 'CF/88, arts. 44, 45, 51 e 58',
    sourceKind: 'fonte_oficial_externa',
    externalUrl: 'https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm',
  },
  camara_institucional: {
    id: 'a00-ref-camara-inst',
    fileName: 'Portal Institucional da Câmara dos Deputados',
    documentId: 'ext-camara-portal',
    pdfPageNumber: null,
    chapterOrSection: 'Papel Institucional e Secretaria de Comunicação Social (Secom)',
    legalCitation: 'TV Câmara, Rádio Câmara, Agência Câmara e e-Democracia',
    sourceKind: 'fonte_oficial_externa',
    externalUrl: 'https://www.camara.leg.br/papel-e-estrutura/o-que-e-e-como-funciona/',
  },
  ricd_oficial: {
    id: 'a00-ref-ricd',
    fileName: 'Regimento Interno da Câmara dos Deputados (Resolução nº 17/1989)',
    documentId: 'ext-ricd-oficial',
    pdfPageNumber: null,
    chapterOrSection: 'Estrutura Interna, Mesa, Comissões e Tramitação',
    legalCitation: 'Resolução CD nº 17/1989',
    sourceKind: 'fonte_oficial_externa',
    externalUrl:
      'https://www2.camara.leg.br/atividade-legislativa/legislacao/regimento-interno-da-camara-dos-deputados',
  },
  carreira_camara: {
    id: 'a00-ref-carreira',
    fileName: 'Edital Oficial Cebraspe · Câmara dos Deputados (Analista Legislativo)',
    documentId: 'ext-edital-cebraspe',
    pdfPageNumber: null,
    chapterOrSection: 'Cargo: Analista Legislativo — Comunicação Social (Jornalismo)',
    legalCitation: 'Remuneração inicial R$ 32.070,88 · 40h · Brasília/DF',
    sourceKind: 'fonte_oficial_externa',
    externalUrl: 'https://www.cebraspe.org.br/concursos/',
  },
  estrutura_cebraspe: {
    id: 'a00-ref-cebraspe-prova',
    fileName: 'Edital Cebraspe — Estrutura das Provas Objetivas e Discursiva',
    documentId: 'ext-edital-cebraspe',
    pdfPageNumber: null,
    chapterOrSection: 'Provas Objetivas P1 (90 itens) + P2 (90 itens) e Discursiva',
    legalCitation: 'Critérios mínimos: 18 pts (P1), 27 pts (P2) e 54 pts (total)',
    sourceKind: 'fonte_oficial_externa',
    externalUrl: 'https://www.cebraspe.org.br/concursos/',
  },
};

export interface InauguralSubjectGuide {
  subjectId: string;
  code: string;
  name: string;
  priority: number;
  provisionalDifficulty: 'Acessível (provisória)' | 'Média (provisória)' | 'Alta (provisória)';
  colorHex: string;
  bgTintClass: string;
  whatItStudies: string;
  examImportance: string;
  careerImportance: string;
  mainConcepts: string[];
  interSubjectLinks: string[];
  quickOverview: string[];
  syllabusWordingReference: string;
}

export const INAUGURAL_SUBJECT_CARDS: InauguralSubjectGuide[] = [
  {
    subjectId: 'regimento-interno',
    code: '01',
    name: 'Regimento Interno (RICD)',
    priority: 1,
    provisionalDifficulty: 'Alta (provisória)',
    colorHex: '#9674C4',
    bgTintClass: 'bg-[#E9DFF8]/55 dark:bg-[#2D2340]/70 border-[#D5C3F0] dark:border-[#49376B]',
    whatItStudies:
      'Regras internas de funcionamento da Câmara dos Deputados: Mesa Diretora, Comissões, Sessões, Ordem do Dia, votações, recursos e urgências.',
    examImportance:
      'Disciplina diferenciadora da Casa: exige atenção literal a prazos, quóruns e exceções frequentemente explorados em itens Certo/Errado.',
    careerImportance:
      'Essencial para o jornalista legislativo traduzir com precisão o estágio real de projetos, destaques, requerimentos e votações no Plenário e nas Comissões.',
    mainConcepts: ['Mesa Diretora', 'Comissões Permanentes e Temporárias', 'Poder Conclusivo', 'Regimes de Tramitação', 'Destaques e Questões de Ordem'],
    interSubjectLinks: ['Processo Legislativo Constitucional', 'Regimento Comum', 'Comunicação Social e Jornalismo'],
    quickOverview: [
      'Prioridade nº 1 pelo alto peso específico em concursos da Câmara.',
      'Combine leitura normativa com fluxogramas visuais e flashcards de exceções.',
    ],
    syllabusWordingReference:
      'Conteúdo programático oficial sujeito à conferência direta no PDF do Edital importado na Biblioteca (Resolução CD nº 17/1989 e alterações vigentes).',
  },
  {
    subjectId: 'comunicacao-jornalismo',
    code: '02',
    name: 'Comunicação Social e Jornalismo',
    priority: 2,
    provisionalDifficulty: 'Média (provisória)',
    colorHex: '#4F89C9',
    bgTintClass: 'bg-[#DCEBFA]/60 dark:bg-[#1D2B3D]/75 border-[#BDD9F4] dark:border-[#2B405A]',
    whatItStudies:
      'Teorias da comunicação, jornalismo público e legislativo, técnicas de apuração, redação multiplataforma, assessoria de imprensa, ética e combate à desinformação.',
    examImportance:
      'Núcleo da especialidade de Jornalismo tanto na prova objetiva (P2) quanto na fundamentação técnica da Prova Discursiva.',
    careerImportance:
      'É o ofício diário do Analista Legislativo na Secom (Agência Câmara, TV Câmara, Rádio Câmara, Portal e assessoria institucional).',
    mainConcepts: ['Comunicação Pública', 'Jornalismo Legislativo', 'Pirâmide Invertida e Apuração', 'Código de Ética dos Jornalistas', 'Cobertura Multiplataforma'],
    interSubjectLinks: ['Prova Discursiva', 'Direito Constitucional (Art. 220)', 'TI e Dados (Jornalismo de Dados)'],
    quickOverview: [
      'Prioridade nº 2: conecta diretamente sua formação profissional com o padrão teórico da banca.',
      'Atenção especial à diferença entre comunicação pública, comunicação governamental e publicidade.',
    ],
    syllabusWordingReference:
      'Referência programática da especialidade Jornalismo: teorias da comunicação, jornalismo público, redação jornalística, telejornalismo, radiojornalismo, webjornalismo, assessoria de comunicação e ética (validar texto integral no Edital na Biblioteca).',
  },
  {
    subjectId: 'processo-legislativo',
    code: '03',
    name: 'Processo Legislativo Constitucional',
    priority: 3,
    provisionalDifficulty: 'Alta (provisória)',
    colorHex: '#3B9B74',
    bgTintClass: 'bg-[#D9F2E5]/60 dark:bg-[#183029]/75 border-[#B5E2CC] dark:border-[#2A5344]',
    whatItStudies:
      'Espécies normativas da CF/88 (art. 59 a 69): PEC, Lei Complementar, Lei Ordinária, Medida Provisória, Decreto Legislativo, Resolução, sanção, veto e promulgação.',
    examImportance:
      'Base estrutural que sustenta tanto Direito Constitucional quanto Regimento Interno e Regimento Comum.',
    careerImportance:
      'Garante que nenhuma notícia confunda quórum de PEC com lei complementar, prazos de Medida Provisória ou rito de derrubada de veto.',
    mainConcepts: ['Iniciativa Privativa e Concorrente', 'Casa Iniciadora e Casa Revisora', 'Sanção e Veto', 'Medidas Provisórias', 'Quóruns Constitucionais'],
    interSubjectLinks: ['Regimento Interno', 'Regimento Comum', 'Direito Constitucional'],
    quickOverview: [
      'Estudar cedo multiplica o entendimento de RICD e RCCN.',
      'Domine prazos (ex.: 15 dias úteis para sanção/veto, 60+60 dias para MP) e vedações materiais.',
    ],
    syllabusWordingReference:
      'Fundamentado na Constituição Federal de 1988, Título IV, Capítulo I, Seção VIII (arts. 59 a 69). Conferir detalhamento específico no Edital oficial.',
  },
  {
    subjectId: 'discursiva',
    code: '04',
    name: 'Prova Discursiva',
    priority: 4,
    provisionalDifficulty: 'Alta (provisória)',
    colorHex: '#C9638B',
    bgTintClass: 'bg-[#F8DFE7]/60 dark:bg-[#36202A]/75 border-[#EABCCB] dark:border-[#5D3345]',
    whatItStudies:
      'Produção de textos dissertativos-expositivos e/ou peças técnicas jornalísticas com rigor conceitual, atendimento integral ao comando e correção gramatical.',
    examImportance:
      'Etapa eliminatória e classificatória com alto impacto na classificação final — exige treino frequente sob cronômetro.',
    careerImportance:
      'Simula a redação institucional real: síntese clara, impessoalidade, exatidão normativa e responsabilidade pública.',
    mainConcepts: ['Atendimento Integral aos Tópicos', 'Macroestrutura e Coesão', 'Clareza Jornalística', 'Precisão Regimental', 'Gestão de Tempo e Linhas'],
    interSubjectLinks: ['Comunicação Social e Jornalismo', 'Língua Portuguesa', 'Regimento Interno'],
    quickOverview: [
      'Treino diário de escrita ativa no Câmara Quest com rascunhos versionados e autoavaliação.',
      'Os critérios oficiais definitivos do espelho devem ser auditados assim que o Edital completo estiver na Biblioteca.',
    ],
    syllabusWordingReference:
      'Prova Discursiva de caráter eliminatório e classificatório conforme Edital Cebraspe (conferir formatos de texto e pontuação exata no Edital oficial).',
  },
  {
    subjectId: 'direito-constitucional',
    code: '05',
    name: 'Direito Constitucional',
    priority: 5,
    provisionalDifficulty: 'Média (provisória)',
    colorHex: '#9674C4',
    bgTintClass: 'bg-[#E9DFF8]/45 dark:bg-[#292138]/70 border-[#D9CBF0] dark:border-[#443662]',
    whatItStudies:
      'Princípios fundamentais, direitos e garantias individuais (liberdade de expressão e informação), organização do Estado e dos Poderes, e Capítulo da Comunicação Social (arts. 220–224).',
    examImportance:
      'Presença recorrente em Conhecimentos Básicos e interface direta com a especialidade Comunicação Social.',
    careerImportance:
      'Sustenta o equilíbrio constitucional entre liberdade de imprensa, direito à informação, privacidade e publicidade estatal.',
    mainConcepts: ['Direitos Fundamentais (Art. 5º)', 'Organização do Poder Legislativo', 'Comunicação Social (Arts. 220–224)', 'Princípios da Administração (Art. 37)', 'Controle de Constitucionalidade'],
    interSubjectLinks: ['Processo Legislativo', 'Direito Administrativo', 'Comunicação Social'],
    quickOverview: [
      'Priorize texto constitucional literal e jurisprudência consolidada citada no seu curso.',
      'Arts. 220 a 224 (vedação à censura, concessões de radiodifusão) são leitura obrigatória para Jornalismo.',
    ],
    syllabusWordingReference:
      'Constituição Federal de 1988 — tópicos selecionados conforme conteúdo programático oficial do Edital Cebraspe.',
  },
  {
    subjectId: 'regimento-comum',
    code: '06',
    name: 'Regimento Comum (RCCN)',
    priority: 6,
    provisionalDifficulty: 'Média (provisória)',
    colorHex: '#C59A34',
    bgTintClass: 'bg-[#F5E8BB]/55 dark:bg-[#332B19]/75 border-[#E4D191] dark:border-[#574828]',
    whatItStudies:
      'Regras das sessões conjuntas do Congresso Nacional (Câmara + Senado), Mesa do Congresso, apreciação de vetos presidenciais, comissões mistas e orçamento.',
    examImportance:
      'Tópico enxuto com excelente retorno sobre o tempo investido — banca costuma contrastar regras do RICD com as do RCCN.',
    careerImportance:
      'Indispensável na cobertura de sessões do Congresso Nacional, derrubada de vetos e tramitação de Medidas Provisórias.',
    mainConcepts: ['Mesa do Congresso Nacional', 'Sessões Conjuntas', 'Apreciação de Vetos', 'Comissões Mistas', 'Resolução CN nº 1/1970'],
    interSubjectLinks: ['Regimento Interno', 'Processo Legislativo Constitucional'],
    quickOverview: [
      'Estude sempre em tabela comparativa com o RICD para evitar troca de competências.',
      'Atenção à composição da Mesa do Congresso (presidida pelo Presidente do Senado).',
    ],
    syllabusWordingReference:
      'Resolução do Congresso Nacional nº 1/1970 (Regimento Comum) e normas correlatas de comissões mistas — conferir delimitação no Edital.',
  },
  {
    subjectId: 'lingua-portuguesa',
    code: '07',
    name: 'Língua Portuguesa',
    priority: 7,
    provisionalDifficulty: 'Média (provisória)',
    colorHex: '#4F89C9',
    bgTintClass: 'bg-[#DCEBFA]/50 dark:bg-[#1A2636]/75 border-[#C4DCF4] dark:border-[#2C415C]',
    whatItStudies:
      'Compreensão e interpretação de textos, coesão, coerência, reescrita com preservação de sentido, sintaxe, pontuação, crase e Manual de Redação da Presidência.',
    examImportance:
      'Bloco clássico de alto peso em Conhecimentos Básicos do Cebraspe e pilar direto da nota na Discursiva.',
    careerImportance:
      'Excelência linguística é pré-requisito contínuo na edição e revisão de matérias oficiais.',
    mainConcepts: ['Interpretação e Inferência', 'Reescrita (Gramática + Sentido)', 'Coesão Referencial e Sequencial', 'Pontuação e Crase', 'Redação Oficial'],
    interSubjectLinks: ['Prova Discursiva', 'Comunicação Social e Jornalismo'],
    quickOverview: [
      'No Cebraspe, reescrita exige SIMULTANEAMENTE correção gramatical E manutenção do sentido original.',
      'Pratique com baterias cronometradas para calibrar leitura atenta sem estourar o tempo.',
    ],
    syllabusWordingReference:
      'Conteúdo programático de Língua Portuguesa de Conhecimentos Básicos conforme Edital Cebraspe.',
  },
  {
    subjectId: 'direito-administrativo',
    code: '08',
    name: 'Direito Administrativo',
    priority: 8,
    provisionalDifficulty: 'Média (provisória)',
    colorHex: '#3B9B74',
    bgTintClass: 'bg-[#D9F2E5]/50 dark:bg-[#162B24]/75 border-[#BDE3D1] dark:border-[#294D3F]',
    whatItStudies:
      'Regime jurídico administrativo (LIMPE), atos administrativos, poderes, agentes públicos (Lei nº 8.112/1990), improbidade e Lei de Acesso à Informação (LAI).',
    examImportance:
      'Disciplina frequente em Conhecimentos Básicos para cargos de nível superior do Legislativo federal.',
    careerImportance:
      'Define deveres funcionais do servidor federal e o arcabouço legal de transparência ativa e passiva (LAI).',
    mainConcepts: ['Princípios Administrativos', 'Atos e Poderes', 'Lei nº 8.112/1990', 'Lei de Acesso à Informação (Lei 12.527/2011)', 'Responsabilidade Civil do Estado'],
    interSubjectLinks: ['Direito Constitucional', 'Administração Pública', 'TI e Dados (LGPD/LAI)'],
    quickOverview: [
      'A Lei de Acesso à Informação (LAI) conecta diretamente Direito Administrativo e Comunicação Pública.',
      'Foco em classificações, prazos da LAI e regras estatutárias da Lei 8.112/1990.',
    ],
    syllabusWordingReference:
      'Noções de Direito Administrativo e legislação aplicável aos servidores públicos federais conforme Edital.',
  },
  {
    subjectId: 'administracao-publica',
    code: '09',
    name: 'Administração Pública',
    priority: 9,
    provisionalDifficulty: 'Acessível (provisória)',
    colorHex: '#C59A34',
    bgTintClass: 'bg-[#F5E8BB]/45 dark:bg-[#302817]/75 border-[#E2CF95] dark:border-[#534424]',
    whatItStudies:
      'Governança pública, accountability, planejamento estratégico, gestão por resultados, políticas públicas, transparência e comunicação institucional.',
    examImportance:
      'Complementa Conhecimentos Básicos e oferece repertório sólido para argumentos na Prova Discursiva.',
    careerImportance:
      'Permite alinhar produtos jornalísticos e campanhas institucionais aos objetivos estratégicos da Câmara.',
    mainConcepts: ['Governança e Accountability', 'Transparência e Controle Social', 'Planejamento Estratégico', 'Gestão por Processos e Resultados', 'Ética no Serviço Público'],
    interSubjectLinks: ['Direito Administrativo', 'Ciência Política', 'Comunicação Social'],
    quickOverview: [
      'Conceitos intuitivos, mas o Cebraspe cobra distinções precisas (ex.: eficiência × eficácia × efetividade).',
      'Excelente disciplina para revisar por flashcards de definições curtas.',
    ],
    syllabusWordingReference:
      'Tópicos de Administração Pública e Governança previstos no Edital oficial.',
  },
  {
    subjectId: 'ciencia-politica',
    code: '10',
    name: 'Ciência Política',
    priority: 10,
    provisionalDifficulty: 'Média (provisória)',
    colorHex: '#C9638B',
    bgTintClass: 'bg-[#F8DFE7]/45 dark:bg-[#321E28]/75 border-[#E5B0C2] dark:border-[#5C3044]',
    whatItStudies:
      'Sistemas de governo, representação parlamentar, sistemas eleitorais e partidários, opinião pública, esfera pública, mídia e democracia contemporânea.',
    examImportance:
      'Aprofunda o repertório analítico exigido para um Analista Legislativo na área de Jornalismo.',
    careerImportance:
      'Ajuda a contextualizar debates partidários, coalizões e impactos democráticos com isenção e profundidade.',
    mainConcepts: ['Democracia Representativa e Participativa', 'Sistemas Eleitorais e Partidários', 'Esfera Pública e Opinião Pública', 'Presidencialismo de Coalizão', 'Mídia e Política'],
    interSubjectLinks: ['Comunicação Social', 'Direito Constitucional', 'Administração Pública'],
    quickOverview: [
      'Conecta diretamente teoria política à realidade do Congresso Nacional brasileiro.',
      'Atenção à distinção entre sistema de governo, forma de governo e forma de Estado.',
    ],
    syllabusWordingReference:
      'Tópicos de Ciência Política e Instituições Democráticas previstos no Edital oficial.',
  },
  {
    subjectId: 'ti-dados',
    code: '11',
    name: 'Tecnologia da Informação e Dados',
    priority: 11,
    provisionalDifficulty: 'Média (provisória)',
    colorHex: '#4F89C9',
    bgTintClass: 'bg-[#DCEBFA]/45 dark:bg-[#192536]/75 border-[#C4DCF4] dark:border-[#2C415C]',
    whatItStudies:
      'Dados abertos legislativos, jornalismo de dados, segurança da informação, proteção de dados (LGPD), métricas digitais e uso ético de IA na produção informativa.',
    examImportance:
      'Presença crescente nas provas recentes do Cebraspe, unindo noções digitais, LGPD e análise de dados.',
    careerImportance:
      'A Câmara mantém um dos maiores portais de Dados Abertos do país — saber consultar, validar e visualizar dados eleva a qualidade jornalística.',
    mainConcepts: ['Dados Abertos Legislativos', 'Jornalismo de Dados', 'Segurança da Informação (CID)', 'LGPD (Lei 13.709/2018)', 'Métricas e Verificação Digital'],
    interSubjectLinks: ['Comunicação Social', 'Direito Administrativo (LAI)', 'Administração Pública'],
    quickOverview: [
      'Domine tríade de segurança (Confidencialidade, Integridade, Disponibilidade) e bases da LGPD.',
      'Ligue conceitos técnicos a aplicações concretas de transparência legislativa.',
    ],
    syllabusWordingReference:
      'Noções de Tecnologia da Informação, Segurança, Dados Abertos e Ciência de Dados conforme Edital.',
  },
  {
    subjectId: 'lingua-inglesa',
    code: '12',
    name: 'Língua Inglesa',
    priority: 12,
    provisionalDifficulty: 'Acessível (provisória)',
    colorHex: '#3B9B74',
    bgTintClass: 'bg-[#D9F2E5]/45 dark:bg-[#152822]/75 border-[#BDE3D1] dark:border-[#294D3F]',
    whatItStudies:
      'Leitura instrumental e interpretação de textos jornalísticos, políticos, tecnológicos e institucionais em inglês no formato Certo ou Errado.',
    examImportance:
      'Garante pontos estratégicos em Conhecimentos Básicos sem exigir memorização extensa de regras gramaticais isoladas.',
    careerImportance:
      'Apoia a consulta a fontes internacionais, relatórios parlamentares estrangeiros e cobertura de delegações.',
    mainConcepts: ['Skimming e Scanning', 'Falsos Cognatos', 'Conectivos Lógicos (However, Although, Despite)', 'Inferência Contextual', 'Vocabulário Jornalístico e Político'],
    interSubjectLinks: ['Língua Portuguesa', 'Comunicação Social', 'TI e Dados'],
    quickOverview: [
      'No Cebraspe, atenção máxima a extrapolações e inversões de causa/consequência no texto em inglês.',
      'Prática curta e frequente mantém o vocabulário ativo até o dia da prova.',
    ],
    syllabusWordingReference:
      'Compreensão de textos em Língua Inglesa (Conhecimentos Básicos) conforme Edital Cebraspe.',
  },
];

export interface CebraspeInteractiveExample {
  id: string;
  topic: string;
  statement: string;
  correctAnswer: 'CERTO' | 'ERRADO';
  trapType: string;
  explanation: string;
}

export const INAUGURAL_CEBRASPE_EXAMPLES: CebraspeInteractiveExample[] = [
  {
    id: 'ceb-ex-1',
    topic: 'Armadilha da restrição absoluta',
    statement:
      'A Câmara dos Deputados exerce exclusivamente a função de elaborar leis federais, não lhe cabendo atribuições de fiscalização contábil, financeira ou orçamentária da União.',
    correctAnswer: 'ERRADO',
    trapType: 'Palavra restritiva ("exclusivamente") + negação de competência constitucional',
    explanation:
      'ERRADO. Pela CF/88 (arts. 49, 51 e 70), o Poder Legislativo acumula as funções típica legislativa e fiscalizadora (além da representativa). Sempre desconfie de termos absolutos como "exclusivamente", "apenas" ou "em qualquer hipótese".',
  },
  {
    id: 'ceb-ex-2',
    topic: 'Precisão literal e regra + exceção',
    statement:
      'Na prova objetiva no padrão Cebraspe (+1 / −1 / 0), deixar um item em branco quando há dúvida sem lastro evita a perda de um ponto já conquistado em outra assertiva correta.',
    correctAnswer: 'CERTO',
    trapType: 'Assertiva direta fiel à regra matemática da banca',
    explanation:
      'CERTO. No sistema de fator de correção do Cebraspe, um chute errado gera −1 (anula um acerto, gerando diferença de 2 pontos em relação ao acerto e de 1 ponto em relação ao branco). Deixar em branco (0) é estratégia consciente de proteção de nota.',
  },
  {
    id: 'ceb-ex-3',
    topic: 'Troca sutil de órgão ou conceito',
    statement:
      'Os deputados federais são representantes dos Estados e do Distrito Federal, eleitos segundo o sistema majoritário para mandato de oito anos.',
    correctAnswer: 'ERRADO',
    trapType: 'Troca clássica entre Câmara dos Deputados e Senado Federal',
    explanation:
      'ERRADO. A assertiva descreveu o Senado Federal (CF/88, art. 46)! Pela CF/88 (art. 45), a Câmara dos Deputados compõe-se de representantes do **povo**, eleitos pelo sistema **proporcional**, para mandato de **quatro anos**.',
  },
];

export interface PlatformFeatureTourItem {
  id: string;
  title: string;
  summary: string;
  actionLabel: string;
  targetSection?: NavSection;
  openDemoLesson?: boolean;
  openPomodoro?: boolean;
  openFluctuateSample?: string;
}

export const INAUGURAL_PLATFORM_TOUR: PlatformFeatureTourItem[] = [
  {
    id: 'tour-1',
    title: '1. Agenda diária e planejamento adaptativo',
    summary: 'Painel inicial com contagem regressiva até 17 jan 2027, blocos do dia e missões diárias.',
    actionLabel: 'Abrir Minha jornada',
    targetSection: 'jornada',
  },
  {
    id: 'tour-2',
    title: '2. Edição de cronograma e horas disponíveis',
    summary: 'Ajuste seu orçamento diário por data no Calendário para o motor redistribuir até 3 disciplinas/dia.',
    actionLabel: 'Abrir Calendário',
    targetSection: 'calendario',
  },
  {
    id: 'tour-3',
    title: '3. Trilha em 7 estágios com desbloqueio por domínio',
    summary: 'Panorama, Teoria, Recuperação Ativa, Exercícios (≥80%), Flashcards, Revisão Turbo e Simulado.',
    actionLabel: 'Abrir Trilha',
    targetSection: 'trilha',
  },
  {
    id: 'tour-4',
    title: '4. Leitor de aulas confortável',
    summary: 'Tipografia Source Serif 4, leitura em voz alta (pt-BR), modo sem distrações, glossário e diagramas.',
    actionLabel: 'Testar na Aula 01',
    openDemoLesson: true,
  },
  {
    id: 'tour-5',
    title: '5. Referências clicáveis para o PDF original',
    summary: 'Cada explicação traz fonte rastreável abaixo do texto que abre o PDF exatamente na página citada.',
    actionLabel: 'Ver na Aula 01',
    openDemoLesson: true,
  },
  {
    id: 'tour-6',
    title: '6. Destaques em 5 cores, sublinhado e marcadores no PDF',
    summary: 'Grife trechos em Amarelo, Lavanda, Azul, Verde ou Rosa sem alterar os arquivos no Google Drive.',
    actionLabel: 'Abrir Biblioteca',
    targetSection: 'biblioteca',
  },
  {
    id: 'tour-7',
    title: '7. Caderno pessoal "Minhas anotações"',
    summary: 'Filtre marcações e páginas marcadas por disciplina, aula, PDF, cor ou tag e volte direto à página.',
    actionLabel: 'Abrir Minhas anotações',
    targetSection: 'anotacoes',
  },
  {
    id: 'tour-8',
    title: '8. Tutor Fluctuate por seleção de texto',
    summary: 'Selecione qualquer trecho na aula ou no PDF para pedir explicação simples, exemplo ou pegadinha.',
    actionLabel: 'Testar Fluctuate',
    openFluctuateSample:
      'Poder conclusivo das comissões da Câmara dos Deputados e recurso regimental ao Plenário.',
  },
  {
    id: 'tour-9',
    title: '9. Timer Pomodoro persistente com Modo Foco',
    summary: 'Sessões configuráveis, tela cheia e pausa de emergência sem punição.',
    actionLabel: 'Abrir Modo Foco',
    openPomodoro: true,
  },
  {
    id: 'tour-10',
    title: '10. Simulados no padrão real Cebraspe',
    summary: 'Pontuação líquida (+1 / −1 / 0), cronômetro por item e opção consciente de deixar em branco.',
    actionLabel: 'Abrir Simulados',
    targetSection: 'simulados',
  },
  {
    id: 'tour-11',
    title: '11. Flashcards interativos + exportação Anki',
    summary: 'Cartões Certo/Errado, Lacuna e Pergunta Aberta, inclusive criados direto de trechos do PDF.',
    actionLabel: 'Abrir Flashcards',
    targetSection: 'flashcards',
  },
  {
    id: 'tour-12',
    title: '12. Sistema de repetição espaçada (SRS)',
    summary: 'Agenda automática de revisões (1, 3, 7 e 14 dias) sincronizada com o calendário até 15 jan.',
    actionLabel: 'Abrir Revisões',
    targetSection: 'revisoes',
  },
  {
    id: 'tour-13',
    title: '13. Caderno de Erros com recuperação 4/4',
    summary: 'Todo erro exige diagnóstico de causa e 4 acertos consecutivos em tentativas separadas.',
    actionLabel: 'Abrir Caderno de erros',
    targetSection: 'erros',
  },
  {
    id: 'tour-14',
    title: '14. XP, níveis, conquistas e Modo compromisso',
    summary: 'Motivação contínua com proteção anti-farming e Modo compromisso configurável a partir de 18 dez.',
    actionLabel: 'Abrir Conquistas',
    targetSection: 'conquistas',
  },
  {
    id: 'tour-15',
    title: '15. Auditoria de cobertura do edital e fontes',
    summary: 'Rastreamento transparente ligando cada tópico do edital ao documento-fonte, páginas e aula.',
    actionLabel: 'Abrir Auditoria',
    targetSection: 'auditoria',
  },
];

export interface InauguralQuizQuestion {
  id: string;
  question: string;
  options: Array<{ id: string; text: string }>;
  correctOptionId: string;
  explanation: string;
}

export const INAUGURAL_CHALLENGE_QUESTIONS: InauguralQuizQuestion[] = [
  {
    id: 'a00-q1',
    question: '1. Segundo a Constituição Federal de 1988 (art. 45), quem a Câmara dos Deputados representa e qual é o sistema eleitoral adotado?',
    options: [
      { id: 'a', text: 'Representantes dos Estados e do DF, eleitos pelo sistema majoritário.' },
      { id: 'b', text: 'Representantes do povo, eleitos pelo sistema proporcional em cada Estado, Território e DF.' },
      { id: 'c', text: 'Representantes dos Municípios, eleitos em turno único distrital.' },
    ],
    correctOptionId: 'b',
    explanation:
      'Correto! Conforme a CF/88, art. 45, a Câmara dos Deputados compõe-se de representantes do povo, eleitos pelo sistema proporcional, para mandato de 4 anos (enquanto o Senado representa os Estados e o DF).',
  },
  {
    id: 'a00-q2',
    question: '2. Além da função legislativa, quais outras funções constitucionais integram o papel central da Câmara dos Deputados?',
    options: [
      { id: 'a', text: 'Fiscalização dos atos do Poder Executivo e representação política da sociedade.' },
      { id: 'b', text: 'Julgamento definitivo de recursos trabalhistas e emissão de moeda.' },
      { id: 'c', text: 'Execução exclusiva de políticas municipais de saúde.' },
    ],
    correctOptionId: 'a',
    explanation:
      'A Câmara atua em três grandes eixos democráticos: legislar, fiscalizar (orçamento, atos do Executivo e CPIs) e representar a pluralidade do povo brasileiro.',
  },
  {
    id: 'a00-q3',
    question: '3. Qual é a remuneração inicial verificada e a jornada semanal do cargo de Analista Legislativo – Comunicação Social (Jornalismo) na Câmara dos Deputados?',
    options: [
      { id: 'a', text: 'R$ 32.070,88 iniciais, jornada de 40 horas semanais e lotação em Brasília/DF.' },
      { id: 'b', text: 'R$ 14.500,00 iniciais, jornada de 20 horas semanais e lotação estadual.' },
      { id: 'c', text: 'Remuneração variável por matéria publicada, sem jornada definida.' },
    ],
    correctOptionId: 'a',
    explanation:
      'Dado verificado no edital da Câmara dos Deputados: remuneração inicial de R$ 32.070,88 para jornada de 40h semanais com lotação em Brasília/DF, além de progressão na carreira e benefícios institucionais.',
  },
  {
    id: 'a00-q4',
    question: '4. Qual é o compromisso central da comunicação pública produzida pela Secretaria de Comunicação Social (Secom) da Câmara?',
    options: [
      { id: 'a', text: 'Promover a imagem pessoal de lideranças políticas específicas.' },
      { id: 'b', text: 'Garantir transparência, impessoalidade, pluralidade e acesso do cidadão ao processo legislativo.' },
      { id: 'c', text: 'Substituir a imprensa privada restringindo o acesso às sessões.' },
    ],
    correctOptionId: 'b',
    explanation:
      'A comunicação pública legislativa (TV Câmara, Rádio Câmara, Agência Câmara, Portal e e-Democracia) existe para informar o cidadão com impessoalidade, precisão técnica e interesse público.',
  },
  {
    id: 'a00-q5',
    question: '5. Como é estruturada a pontuação dos itens objetivos no padrão Cebraspe adotado neste concurso?',
    options: [
      { id: 'a', text: 'Múltipla escolha de 5 alternativas sem penalidade por erro.' },
      { id: 'b', text: '180 itens Certo/Errado (90 P1 + 90 P2), valendo +1 por acerto, −1 por erro e 0 em branco.' },
      { id: 'c', text: '100 itens Certo/Errado valendo +2 por acerto e −0,5 por erro.' },
    ],
    correctOptionId: 'b',
    explanation:
      'A estrutura verificada soma 180 itens objetivos (90 de Conhecimentos Básicos P1 + 90 de Conhecimentos Específicos P2) no sistema +1 / −1 / 0, além da Prova Discursiva.',
  },
  {
    id: 'a00-q6',
    question: '6. Quais são os mínimos eliminatórios verificados na prova objetiva Cebraspe (P1, P2 e conjunto)?',
    options: [
      { id: 'a', text: 'Mínimo de 18 pontos em P1, 27 pontos em P2 e 54 pontos no conjunto (P1 + P2).' },
      { id: 'b', text: 'Mínimo de 50 pontos em P1 e 50 pontos em P2.' },
      { id: 'c', text: 'Não existem mínimos por prova, apenas média geral acima de zero.' },
    ],
    correctOptionId: 'a',
    explanation:
      'Exato! Os critérios mínimos objetivos verificados são: pelo menos 18,0 pontos em P1 (Básicos), 27,0 pontos em P2 (Específicos) e 54,0 pontos na soma total, sempre conferindo eventuais retificações oficiais no site do Cebraspe.',
  },
  {
    id: 'a00-q7',
    question: '7. Em uma assertiva do Cebraspe sobre Regimento Interno que contém termos absolutos ("sempre", "em qualquer hipótese", "exclusivamente"), qual é a atitude mais segura?',
    options: [
      { id: 'a', text: 'Marcar CERTO rapidamente para economizar tempo.' },
      { id: 'b', text: 'Checar se existe exceção normativa (como recurso ao Plenário ou regime especial); em dúvida genuína sem base, deixar em branco.' },
      { id: 'c', text: 'Chutar ERRADO em todas as questões da prova sem ler o restante da frase.' },
    ],
    correctOptionId: 'b',
    explanation:
      'Leitura cirúrgica e gestão de risco! Termos absolutos frequentemente escondem exceções regimentais, mas exigem conferência do enunciado — e o branco (0) protege sua nota quando não há base segura.',
  },
  {
    id: 'a00-q8',
    question: '8. Quando começa oficialmente seu ciclo intensivo de estudos (até 8h/dia) e qual é o papel do dia 16 de janeiro de 2027?',
    options: [
      { id: 'a', text: 'Começa em 18 de dezembro de 2026; 16 de janeiro de 2027 é o dia obrigatório de descanso antes da prova em 17 de janeiro.' },
      { id: 'b', text: 'Começa em 17 de dezembro com penalidade imediata; 16 de janeiro exige 10 horas de simulado.' },
      { id: 'c', text: 'Começa em janeiro de 2027 sem fase específica de simulados.' },
    ],
    correctOptionId: 'a',
    explanation:
      'Perfeito! 17 dez é preparação sem penalidade; 18 dez a 10 jan é o bloco intensivo; 11 a 15 jan é a semana de simulados e revisão estratégica; 16 jan é descanso obrigatório; 17 jan é a prova!',
  },
  {
    id: 'a00-q9',
    question: '9. Ao clicar em uma referência de fonte abaixo de uma explicação nas aulas do Câmara Quest, o que acontece?',
    options: [
      { id: 'a', text: 'O PDF original é modificado diretamente dentro do Google Drive.' },
      { id: 'b', text: 'O leitor integrado abre o PDF diretamente na página citada, permitindo destacar em 5 cores e salvar anotações separadamente.' },
      { id: 'c', text: 'O aplicativo inventa uma página aproximada caso o arquivo não esteja disponível.' },
    ],
    correctOptionId: 'b',
    explanation:
      'O leitor integrado abre o PDF original na página exata, mantém seus arquivos no Google Drive intactos e salva suas marcações em Minhas anotações — nunca inventando páginas ou simulando arquivos indisponíveis.',
  },
  {
    id: 'a00-q10',
    question: '10. No Modo compromisso do Câmara Quest (ativo a partir de 18 de dezembro), o que conta como dia de estudo cumprido?',
    options: [
      { id: 'a', text: 'Apenas abrir o aplicativo por alguns segundos.' },
      { id: 'b', text: 'Concluir atividade real de aprendizagem (capítulos, questões, flashcards, discursiva ou Pomodoro registrado) — com proteção garantida para emergências, descanso programado e falhas técnicas.' },
      { id: 'c', text: 'Apenas assistir a aulas inaugurais repetidamente.' },
    ],
    correctOptionId: 'b',
    explanation:
      'Exatamente! Apenas estudo real conta, e imprevistos genuínos, doenças, reagendamentos aprovados, falhas técnicas e o descanso obrigatório de 16 jan são sempre protegidos sem punição.',
  },
];

export interface InauguralMiniFlashcard {
  id: string;
  front: string;
  back: string;
}

export const INAUGURAL_MINI_FLASHCARDS: InauguralMiniFlashcard[] = [
  {
    id: 'a00-fc-1',
    front: 'Quem a Câmara dos Deputados representa e qual seu sistema eleitoral (CF/88, art. 45)?',
    back: 'Representa o POVO brasileiro, eleita pelo sistema PROPORCIONAL para mandato de 4 anos.',
  },
  {
    id: 'a00-fc-2',
    front: 'Quais são as 3 grandes funções constitucionais da Câmara dos Deputados?',
    back: '1) Legislar (elaborar leis), 2) Fiscalizar (atos do Executivo e orçamento) e 3) Representar a sociedade.',
  },
  {
    id: 'a00-fc-3',
    front: 'Qual a remuneração inicial verificada e a carga horária do cargo Analista Legislativo – Jornalismo?',
    back: 'R$ 32.070,88 iniciais · 40 horas semanais · Lotação em Brasília/DF.',
  },
  {
    id: 'a00-fc-4',
    front: 'Qual a pontuação e os mínimos eliminatórios verificados na prova objetiva Cebraspe?',
    back: '180 itens (90 P1 + 90 P2) · +1 acerto, −1 erro, 0 em branco · Mínimos: 18 pts P1, 27 pts P2 e 54 pts no conjunto.',
  },
  {
    id: 'a00-fc-5',
    front: 'Quais são os 4 períodos do seu cronograma até 17 de janeiro de 2027?',
    back: '17 dez (Preparação) · 18 dez–10 jan (Intensivo até 8h/dia) · 11–15 jan (Simulados e revisão) · 16 jan (Descanso obrigatório) · 17 jan (Prova).',
  },
  {
    id: 'a00-fc-6',
    front: 'Quantos acertos consecutivos em tentativas separadas eliminam um item do Caderno de Erros?',
    back: '4 acertos consecutivos (recuperação 4/4) — garantindo que o erro foi realmente superado.',
  },
];
