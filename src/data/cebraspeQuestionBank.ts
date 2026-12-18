import type { Lesson, Question } from '../types/study';

export interface CebraspePracticeItem {
  id: string;
  subjectId: string;
  lessonId?: string;
  topic: string;
  statement: string;
  correctAnswer: 'CERTO' | 'ERRADO';
  explanation: string;
  legalBasis?: string;
  difficulty: 'basico' | 'intermediario' | 'avancado';
  sourceLabel: string;
}

export const CEBRASPE_CURATED_BANK: CebraspePracticeItem[] = [
  // =========================================================================
  // 01. REGIMENTO INTERNO DA CÂMARA DOS DEPUTADOS (RICD)
  // =========================================================================
  {
    id: 'cb-ri-01',
    subjectId: 'regimento-interno',
    topic: 'Mesa Diretora e Eleição',
    statement:
      'É vedada a recondução para o mesmo cargo na eleição imediatamente subsequente da Mesa Diretora da Câmara dos Deputados dentro da mesma legislatura.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Conforme o Art. 57, § 4º da CF/88 e o Art. 5º do RICD, o mandato da Mesa é de 2 anos, vedada a recondução para o mesmo cargo na eleição imediatamente subsequente dentro da mesma legislatura.',
    legalBasis: 'Art. 57, § 4º da CF/88 e Art. 5º do RICD',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · RICD',
  },
  {
    id: 'cb-ri-02',
    subjectId: 'regimento-interno',
    topic: 'Poder Conclusivo das Comissões',
    statement:
      'As comissões permanentes da Câmara dos Deputados possuem competência conclusiva para aprovar projetos de lei complementar, dispensada a deliberação do Plenário, salvo recurso de um décimo dos membros da Casa.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. O poder conclusivo das comissões (Art. 24, II do RICD) NÃO abrange projetos de lei complementar, PECs, projetos de código, projetos de iniciativa popular, projetos de comissão nem matérias em regime de urgência.',
    legalBasis: 'Art. 24, II, alíneas "a" a "h" do RICD',
    difficulty: 'intermediario',
    sourceLabel: 'Banco Cebraspe · RICD',
  },
  {
    id: 'cb-ri-03',
    subjectId: 'regimento-interno',
    topic: 'Questão de Ordem',
    statement:
      'Da decisão proferida pelo Presidente da Câmara dos Deputados em questão de ordem cabe recurso ao Plenário, ouvida a Comissão de Constituição e Justiça e de Cidadania, com efeito suspensivo automático.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. O recurso contra decisão da Presidência em questão de ordem é recebido SEM efeito suspensivo (Art. 95, § 8º do RICD). Pegadinha clássica do Cebraspe!',
    legalBasis: 'Art. 95, § 8º do RICD',
    difficulty: 'intermediario',
    sourceLabel: 'Banco Cebraspe · RICD',
  },
  {
    id: 'cb-ri-04',
    subjectId: 'regimento-interno',
    topic: 'Colégio de Líderes',
    statement:
      'Não havendo consenso nas reuniões do Colégio de Líderes, prevalece o critério da maioria absoluta, considerando-se o número de votos proporcional ao tamanho das respectivas bancadas.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Pelo Art. 20, § 2º do RICD, as deliberações do Colégio de Líderes são tomadas preferencialmente por consenso; não alcançado, prevalece o critério da maioria absoluta ponderada pelas bancadas.',
    legalBasis: 'Art. 20, § 2º do RICD',
    difficulty: 'intermediario',
    sourceLabel: 'Banco Cebraspe · RICD',
  },
  {
    id: 'cb-ri-05',
    subjectId: 'regimento-interno',
    topic: 'Aparte e Debates',
    statement:
      'Durante o encaminhamento de votação no Plenário da Câmara dos Deputados, admite-se a concessão de apartes breves, desde que previamente autorizados pelo orador.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. O Art. 176, § 2º do RICD proíbe expressamente apartes à palavra do Presidente, no encaminhamento de votação, em questão de ordem, em explicação pessoal ou quando o orador declarar não admiti-lo.',
    legalBasis: 'Art. 176, § 2º do RICD',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · RICD',
  },
  {
    id: 'cb-ri-06',
    subjectId: 'regimento-interno',
    topic: 'Urgência Urgentíssima',
    statement:
      'Proposição que verse sobre matéria de relevante e inadiável interesse nacional pode ser incluída automaticamente na Ordem do Dia para discussão e votação imediata, mediante requerimento da maioria absoluta dos Deputados ou de Líderes que representem esse número.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. É a literalidade da chamada urgência urgentíssima prevista no Art. 155 do RICD.',
    legalBasis: 'Art. 155 do RICD',
    difficulty: 'intermediario',
    sourceLabel: 'Banco Cebraspe · RICD',
  },
  {
    id: 'cb-ri-07',
    subjectId: 'regimento-interno',
    topic: 'Comissão Especial',
    statement:
      'Será constituída Comissão Especial para emitir parecer sobre proposição que verse sobre matéria de competência de mais de quatro Comissões que devam pronunciar-se quanto ao mérito.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Conforme o Art. 34, II do RICD, constitui-se Comissão Especial quando o mérito envolver mais de quatro Comissões Permanentes (além de PEC e projeto de código).',
    legalBasis: 'Art. 34, II do RICD',
    difficulty: 'avancado',
    sourceLabel: 'Banco Cebraspe · RICD',
  },
  {
    id: 'cb-ri-08',
    subjectId: 'regimento-interno',
    topic: 'Blocos Parlamentares',
    statement:
      'Um partido político pode integrar simultaneamente dois blocos parlamentares distintos na Câmara dos Deputados, desde que respeitada a proporcionalidade partidária nas comissões.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. O Art. 12, § 3º do RICD veda expressamente que agremiação integrante de Bloco Parlamentar faça parte de outro concomitantemente.',
    legalBasis: 'Art. 12, § 3º do RICD',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · RICD',
  },

  // =========================================================================
  // 02. COMUNICAÇÃO SOCIAL E JORNALISMO
  // =========================================================================
  {
    id: 'cb-cj-01',
    subjectId: 'comunicacao-jornalismo',
    topic: 'Teorias da Comunicação — Agenda-Setting',
    statement:
      'Segundo a hipótese do agenda-setting, os meios de comunicação determinam diretamente a opinião que o público deve adotar sobre cada tema político, produzindo efeito imediato de persuasão.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. No agenda-setting (McCombs e Shaw), a mídia não determina O QUE pensar, mas sim SOBRE O QUÊ pensar (a pauta de temas salientes). Efeito imediato de persuasão é característica da Teoria Hipodérmica.',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Comunicação',
  },
  {
    id: 'cb-cj-02',
    subjectId: 'comunicacao-jornalismo',
    topic: 'Comunicação Pública',
    statement:
      'A publicidade dos atos, programas e campanhas dos órgãos públicos deverá ter caráter educativo, informativo ou de orientação social, dela não podendo constar nomes, símbolos ou imagens que caracterizem promoção pessoal de autoridades.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Reproduz o núcleo constitucional da comunicação pública previsto no Art. 37, § 1º da CF/88, expressão direta do princípio da impessoalidade.',
    legalBasis: 'Art. 37, § 1º da CF/88',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Comunicação',
  },
  {
    id: 'cb-cj-03',
    subjectId: 'comunicacao-jornalismo',
    topic: 'Teoria do Jornalismo — Gatekeeper e Newsmaking',
    statement:
      'Enquanto a teoria do gatekeeper enfatiza a decisão individual do jornalista/editor ao filtrar eventos, a abordagem do newsmaking desloca o foco para as rotinas produtivas, constrangimentos organizacionais e valores-notícia das redações.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Essa distinção entre o filtro individual (gatekeeper, White) e a construção industrial/organizacional da notícia (newsmaking, Tuchman/Wolf) é clássica em provas de Jornalismo do Cebraspe.',
    difficulty: 'intermediario',
    sourceLabel: 'Banco Cebraspe · Comunicação',
  },
  {
    id: 'cb-cj-04',
    subjectId: 'comunicacao-jornalismo',
    topic: 'Espiral do Silêncio',
    statement:
      'Na teoria da espiral do silêncio, indivíduos que percebem sua opinião como minoritária tendem a omiti-la publicamente por receio de isolamento social, reforçando a visibilidade da opinião percebida como majoritária.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Formulação exata de Elisabeth Noelle-Neumann sobre o mecanismo psicossocial de formação da opinião pública.',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Comunicação',
  },
  {
    id: 'cb-cj-05',
    subjectId: 'comunicacao-jornalismo',
    topic: 'Assessoria de Imprensa e Gestão de Crises',
    statement:
      'Em situações de crise institucional grave, a melhor prática de comunicação pública recomenda evitar pronunciamentos oficiais até que todos os procedimentos judiciais sejam definitivamente encerrados.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. O silêncio institucional alimenta boatos e agrava crises. A boa prática exige resposta ágil, transparente, baseada em fatos apurados, com porta-voz alinhado e atualização contínua.',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Comunicação',
  },
  {
    id: 'cb-cj-06',
    subjectId: 'comunicacao-jornalismo',
    topic: 'Redação Jornalística e Pirâmide Invertida',
    statement:
      'Na técnica da pirâmide invertida, as informações são ordenadas de modo cronológico crescente, reservando-se o fato mais relevante para o parágrafo conclusivo da notícia.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. Na pirâmide invertida, a ordem é DECRESCENTE de importância: o fato principal abre o texto no lide (primeiro parágrafo) e os detalhes secundários vêm na sequência.',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Comunicação',
  },
  {
    id: 'cb-cj-07',
    subjectId: 'comunicacao-jornalismo',
    topic: 'Ética Jornalística e Sigilo da Fonte',
    statement:
      'O sigilo da fonte assegurado constitucionalmente ao jornalista equipara-se juridicamente ao anonimato, dispensando o profissional de responsabilidade civil em caso de publicação sabidamente caluniosa.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. O sigilo da fonte (Art. 5º, XIV da CF/88) protege a identidade do informante, mas o jornalista/veículo permanece plenamente identificável e responsável por eventuais abusos ou danos; o anonimato continua vedado (Art. 5º, IV).',
    legalBasis: 'Art. 5º, IV e XIV da CF/88',
    difficulty: 'intermediario',
    sourceLabel: 'Banco Cebraspe · Comunicação',
  },

  // =========================================================================
  // 03. PROCESSO LEGISLATIVO CONSTITUCIONAL
  // =========================================================================
  {
    id: 'cb-pl-01',
    subjectId: 'processo-legislativo',
    topic: 'Proposta de Emenda à Constituição (PEC)',
    statement:
      'A proposta de emenda à Constituição será discutida e votada em cada Casa do Congresso Nacional, em dois turnos, considerando-se aprovada se obtiver, em ambos, três quintos dos votos dos respectivos membros, devendo ser submetida à sanção presidencial.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado na parte final! A PEC NÃO passa por sanção ou veto do Presidente da República — é promulgada diretamente pelas Mesas da Câmara dos Deputados e do Senado Federal (Art. 60, § 3º da CF/88).',
    legalBasis: 'Art. 60, §§ 2º e 3º da CF/88',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Processo Legislativo',
  },
  {
    id: 'cb-pl-02',
    subjectId: 'processo-legislativo',
    topic: 'Medidas Provisórias',
    statement:
      'A votação das medidas provisórias terá início na Câmara dos Deputados, após exame prévio obrigatório por comissão mista de Deputados e Senadores.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Conforme o Art. 62, §§ 8º e 9º da CF/88 (e entendimento vinculante do STF na ADI 4029), a tramitação exige parecer prévio de comissão mista e votação inicial na Câmara dos Deputados.',
    legalBasis: 'Art. 62, §§ 8º e 9º da CF/88',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Processo Legislativo',
  },
  {
    id: 'cb-pl-03',
    subjectId: 'processo-legislativo',
    topic: 'Veto Presidencial',
    statement:
      'O Presidente da República pode vetar parcialmente um projeto de lei, suprimindo apenas expressões ou palavras isoladas dentro de um inciso que considere inconstitucionais.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. Pelo Art. 66, § 2º da CF/88, o veto parcial somente abrangerá texto INTEGRAL de artigo, de parágrafo, de inciso ou de alínea — é vedado vetar palavras soltas.',
    legalBasis: 'Art. 66, § 2º da CF/88',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Processo Legislativo',
  },
  {
    id: 'cb-pl-04',
    subjectId: 'processo-legislativo',
    topic: 'Lei Complementar vs. Lei Ordinária',
    statement:
      'Por exigir quórum de maioria absoluta para aprovação, a lei complementar ocupa posição hierárquica superior à lei ordinária, de modo que dispositivo de lei complementar jamais pode ser revogado por lei ordinária.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. Segundo jurisprudência pacífica do STF, não há hierarquia entre LC e LO, mas divisão de campos materiais. Se uma LC tratar de matéria não reservada pela CF a lei complementar (formalmente complementar, materialmente ordinária), poderá ser alterada por lei ordinária.',
    legalBasis: 'Art. 69 da CF/88 · Jurisprudência do STF',
    difficulty: 'avancado',
    sourceLabel: 'Banco Cebraspe · Processo Legislativo',
  },
  {
    id: 'cb-pl-05',
    subjectId: 'processo-legislativo',
    topic: 'Iniciativa Popular',
    statement:
      'A iniciativa popular pode ser exercida pela apresentação à Câmara dos Deputados de projeto de lei subscrito por, no mínimo, um por cento do eleitorado nacional, distribuído pelo menos por cinco Estados, com não menos de três décimos por cento dos eleitores de cada um deles.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Literalidade exata do Art. 61, § 2º da CF/88 (1% nacional, mínimo de 5 Estados, pelo menos 0,3% em cada um deles).',
    legalBasis: 'Art. 61, § 2º da CF/88',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Processo Legislativo',
  },
  {
    id: 'cb-pl-06',
    subjectId: 'processo-legislativo',
    topic: 'Bicameralismo e Emendas da Casa Revisora',
    statement:
      'Se um projeto de lei aprovado na Câmara dos Deputados sofrer emendas no Senado Federal, o texto emendado retornará à Câmara, que terá a palavra final sobre acolher ou rejeitar as modificações.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. No bicameralismo constitucional brasileiro (Art. 65, parágrafo único da CF/88), emendado o projeto pela Casa Revisora, ele volta à Casa Iniciadora, que decide definitivamente sobre as emendas.',
    legalBasis: 'Art. 65, parágrafo único da CF/88',
    difficulty: 'intermediario',
    sourceLabel: 'Banco Cebraspe · Processo Legislativo',
  },

  // =========================================================================
  // 04. PROVA DISCURSIVA
  // =========================================================================
  {
    id: 'cb-disc-01',
    subjectId: 'discursiva',
    topic: 'Estrutura e Espelho Cebraspe',
    statement:
      'Em questões discursivas do Cebraspe, organizar o texto dedicando parágrafos identificáveis para cada quesito do comando facilita o rastreamento dos conceitos exigidos no espelho de correção.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. A correção do Cebraspe é objetiva por quesitos (NC): responder na ordem exata do comando, com tópico frasal claro, maximiza a pontuação de conteúdo.',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Discursiva',
  },
  {
    id: 'cb-disc-02',
    subjectId: 'discursiva',
    topic: 'Microestrutura e Penalização',
    statement:
      'Na fórmula de correção discursiva adotada pelo Cebraspe, o número de linhas efetivamente escritas não influencia o desconto por erros gramaticais.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. Na fórmula clássica NPD = NC − k × (NE / TL), o total de linhas escritas (TL) está no denominador: quanto mais linhas bem aproveitadas você escreve dentro do limite, menor o peso unitário de cada erro gramatical (NE).',
    difficulty: 'intermediario',
    sourceLabel: 'Banco Cebraspe · Discursiva',
  },
  {
    id: 'cb-disc-03',
    subjectId: 'discursiva',
    topic: 'Nota Oficial e Redação Institucional',
    statement:
      'Em uma nota oficial de esclarecimento produzida por analista legislativo de comunicação social, deve-se empregar linguagem impessoal, objetiva e institucional, evitando adjetivações emotivas ou promoção pessoal.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Atende simultaneamente ao Manual de Redação da Presidência/Câmara e ao Art. 37, § 1º da CF/88.',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Discursiva',
  },
  {
    id: 'cb-disc-04',
    subjectId: 'discursiva',
    topic: 'Coesão e Coerência',
    statement:
      'Um texto com uso impeccável de conectivos gramaticais é necessariamente coerente, ainda que apresente argumentos contraditórios entre introdução e conclusão.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. Coesão (ligação formal/gramatical) não garante coerência (sentido lógico global). Um texto pode ser coeso na superfície e incoerente na argumentação.',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Discursiva',
  },

  // =========================================================================
  // 05. DIREITO CONSTITUCIONAL
  // =========================================================================
  {
    id: 'cb-dc-01',
    subjectId: 'direito-constitucional',
    topic: 'CPI e Reserva de Jurisdição',
    statement:
      'Por deter poderes de investigação próprios das autoridades judiciais, a Comissão Parlamentar de Inquérito pode decretar diretamente a interceptação telefônica e a busca e apreensão domiciliar de investigados.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. Interceptação telefônica (grampo), busca e apreensão domiciliar e prisão cautelar estão sujeitas à cláusula de reserva de jurisdição — somente juiz pode decretá-las. CPI pode quebrar sigilo bancário, fiscal e de dados telefônicos (registros).',
    legalBasis: 'Art. 58, § 3º da CF/88 · Jurisprudência STF',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Constitucional',
  },
  {
    id: 'cb-dc-02',
    subjectId: 'direito-constitucional',
    topic: 'Remédios Constitucionais — Habeas Data',
    statement:
      'O habeas data é o instrumento constitucional adequado para que um jornalista obtenha acesso a contratos públicos celebrados pela Câmara dos Deputados com empresas terceirizadas.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. O habeas data serve exclusivamente para informações relativas à PRÓPRIA PESSOA do impetrante (Art. 5º, LXXII). Para informações de interesse coletivo ou de terceiros recusadas ilegalmente, utiliza-se Mandado de Segurança.',
    legalBasis: 'Art. 5º, LXXII da CF/88',
    difficulty: 'intermediario',
    sourceLabel: 'Banco Cebraspe · Constitucional',
  },
  {
    id: 'cb-dc-03',
    subjectId: 'direito-constitucional',
    topic: 'Imunidades Parlamentares',
    statement:
      'Desde a expedição do diploma, os membros do Congresso Nacional não poderão ser presos, salvo em flagrante de crime inafiançável, hipótese em que os autos serão remetidos dentro de 24 horas à Casa respectiva para que resolva sobre a prisão.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Literalidade do Art. 53, § 2º da CF/88 (deliberação pelo voto da maioria de seus membros).',
    legalBasis: 'Art. 53, § 2º da CF/88',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Constitucional',
  },
  {
    id: 'cb-dc-04',
    subjectId: 'direito-constitucional',
    topic: 'Comunicação Social na Constituição',
    statement:
      'A Constituição Federal admite a censura prévia de natureza política em situações de relevante perturbação da ordem pública, desde que autorizada por lei ordinária.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. O Art. 220, § 2º da CF/88 veda expressamente toda e qualquer censura de natureza política, ideológica e artística.',
    legalBasis: 'Art. 220, § 2º da CF/88',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Constitucional',
  },
  {
    id: 'cb-dc-05',
    subjectId: 'direito-constitucional',
    topic: 'Direito de Resposta e Indenização',
    statement:
      'A concessão do direito de resposta proporcional ao agravo exclui a possibilidade de o ofendido pleitear indenização por dano moral ou à imagem.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. O Art. 5º, V da CF/88 assegura o direito de resposta proporcional ao agravo, ALÉM da indenização por dano material, moral ou à imagem (cumuláveis).',
    legalBasis: 'Art. 5º, V da CF/88',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Constitucional',
  },
  {
    id: 'cb-dc-06',
    subjectId: 'direito-constitucional',
    topic: 'Ação Popular',
    statement:
      'Qualquer cidadão é parte legítima para propor ação popular visando anular ato lesivo ao patrimônio público, ficando o autor, salvo comprovada má-fé, isento de custas judiciais e do ônus da sucumbência.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Literalidade do Art. 5º, LXXIII da CF/88.',
    legalBasis: 'Art. 5º, LXXIII da CF/88',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Constitucional',
  },

  // =========================================================================
  // 06. REGIMENTO COMUM DO CONGRESSO NACIONAL (RCCN)
  // =========================================================================
  {
    id: 'cb-rc-01',
    subjectId: 'regimento-comum',
    topic: 'Mesa do Congresso Nacional',
    statement:
      'A Mesa do Congresso Nacional é presidida pelo Presidente da Câmara dos Deputados, alternando-se os demais cargos entre representantes da Câmara e do Senado Federal.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado! Clássica inversão do Cebraspe: a Mesa do Congresso Nacional é presidida pelo Presidente do SENADO FEDERAL (Art. 57, § 5º da CF/88).',
    legalBasis: 'Art. 57, § 5º da CF/88',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · RCCN',
  },
  {
    id: 'cb-rc-02',
    subjectId: 'regimento-comum',
    topic: 'Sessão Legislativa e LDO',
    statement:
      'A sessão legislativa ordinária não será interrompida no mês de julho sem a aprovação do projeto de lei de diretrizes orçamentárias (LDO).',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Previsão expressa do Art. 57, § 2º da CF/88.',
    legalBasis: 'Art. 57, § 2º da CF/88',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · RCCN',
  },
  {
    id: 'cb-rc-03',
    subjectId: 'regimento-comum',
    topic: 'Quórum de Abertura de Sessão Conjunta',
    statement:
      'As sessões conjuntas do Congresso Nacional somente podem ser abertas com a presença de, no mínimo, um sexto da composição de cada Casa.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Conforme o Art. 28 do Regimento Comum do Congresso Nacional, exige-se presença mínima de 1/6 de Deputados e 1/6 de Senadores.',
    legalBasis: 'Art. 28 do RCCN',
    difficulty: 'intermediario',
    sourceLabel: 'Banco Cebraspe · RCCN',
  },
  {
    id: 'cb-rc-04',
    subjectId: 'regimento-comum',
    topic: 'Apreciação de Vetos',
    statement:
      'Na sessão conjunta destinada à apreciação de veto presidencial, os votos de Deputados e Senadores são somados em urna única, rejeitando-se o veto pela maioria simples dos presentes.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. Os votos das duas Casas são computados separadamente e a rejeição do veto exige MAIORIA ABSOLUTA de Deputados (257) e de Senadores (41) — Art. 66, § 4º da CF/88 e Art. 43 do RCCN.',
    legalBasis: 'Art. 66, § 4º da CF/88 e Art. 43 do RCCN',
    difficulty: 'intermediario',
    sourceLabel: 'Banco Cebraspe · RCCN',
  },
  {
    id: 'cb-rc-05',
    subjectId: 'regimento-comum',
    topic: 'CPMI',
    statement:
      'A criação de Comissão Parlamentar Mista de Inquérito exige requerimento subscrito por um terço dos membros da Câmara dos Deputados e um terço dos membros do Senado Federal.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. A exigência de 1/3 de cada Casa separadamente está no Art. 21 do RCCN e Art. 58, § 3º da CF/88.',
    legalBasis: 'Art. 21 do RCCN',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · RCCN',
  },

  // =========================================================================
  // 07. LÍNGUA PORTUGUESA
  // =========================================================================
  {
    id: 'cb-lp-01',
    subjectId: 'lingua-portuguesa',
    topic: 'Pontuação — Orações Adjetivas',
    statement:
      'Na frase "Os parlamentares, que participaram da audiência, assinaram o relatório", a supressão das vírgulas manteria a correção gramatical do período, mas alteraria seu sentido original.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto! Com vírgulas, a oração adjetiva é explicativa (todos os parlamentares participaram). Sem vírgulas, torna-se restritiva (apenas parte dos parlamentares participou) — correção mantida, sentido alterado.',
    difficulty: 'intermediario',
    sourceLabel: 'Banco Cebraspe · Português',
  },
  {
    id: 'cb-lp-02',
    subjectId: 'lingua-portuguesa',
    topic: 'Concordância Verbal com "SE"',
    statement:
      'A frase "Necessitam-se de comunicadores especializados em processo legislativo" está gramaticalmente correta porque o verbo concorda com o termo no plural.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. "Necessitar de" é verbo transitivo indireto (VTI). Com VTI + "se" (índice de indeterminação do sujeito), o verbo deve ficar obrigatoriamente na 3ª pessoa do singular: "Necessita-se de comunicadores...".',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Português',
  },
  {
    id: 'cb-lp-03',
    subjectId: 'lingua-portuguesa',
    topic: 'Emprego da Crase',
    statement:
      'Na oração "O projeto foi encaminhado à comissões temáticas da Casa", o emprego do acento indicativo de crase está correto.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. "a" no singular antes de palavra feminina no plural ("comissões") indica que há apenas preposição (sem artigo): não ocorre crase! Seria correto "a comissões" ou "às comissões".',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Português',
  },
  {
    id: 'cb-lp-04',
    subjectId: 'lingua-portuguesa',
    topic: 'Colocação Pronominal',
    statement:
      'Em "Não divulgou-se a nota antes da votação", a colocação do pronome oblíquo após o verbo respeita a norma-padrão da língua portuguesa.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. O advérbio de negação "Não" é palavra atrativa obrigatória de próclise: o correto é "Não se divulgou a nota antes da votação".',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Português',
  },
  {
    id: 'cb-lp-05',
    subjectId: 'lingua-portuguesa',
    topic: 'Regência Verbal',
    statement:
      'No período "A campanha visa a ampliar a transparência legislativa", a preposição "a" pode ser suprimida sem prejuízo à correção gramatical, por ser facultativa antes de verbo no infinitivo.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Embora "visar" no sentido de objetivar seja VTI (exigindo "a"), a gramática normativa aceita a omissão da preposição "a" quando o complemento é uma oração reduzida de infinitivo ("visa ampliar" / "visa a ampliar").',
    difficulty: 'avancado',
    sourceLabel: 'Banco Cebraspe · Português',
  },
  {
    id: 'cb-lp-06',
    subjectId: 'lingua-portuguesa',
    topic: 'Coesão — Uso de "Onde"',
    statement:
      'Na redação oficial, o pronome relativo "onde" deve ser empregado exclusivamente para retomar referentes que indiquem lugar físico ou espaço virtual delimitado, sendo inadequado para retomar noções temporais ou situações abstratas.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. "Onde" equivale a "em que lugar"; para situações, épocas ou ideias, deve-se empregar "em que" ou "no qual".',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Português',
  },

  // =========================================================================
  // 08. DIREITO ADMINISTRATIVO
  // =========================================================================
  {
    id: 'cb-da-01',
    subjectId: 'direito-administrativo',
    topic: 'Anulação e Revogação de Atos',
    statement:
      'O Poder Judiciário pode revogar ato administrativo válido praticado pelo Poder Executivo quando considerá-lo inoportuno ou inconveniente ao interesse público.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. A revogação (mérito: conveniência e oportunidade) é privativa da Administração Pública que praticou o ato. O Judiciário só pode ANULAR atos ilegais (controle de legalidade).',
    legalBasis: 'Súmula 473 do STF',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Administrativo',
  },
  {
    id: 'cb-da-02',
    subjectId: 'direito-administrativo',
    topic: 'Improbidade Administrativa (Lei 14.230/2021)',
    statement:
      'A configuração de ato de improbidade administrativa que cause prejuízo ao erário admite tanto a modalidade dolosa quanto a culposa grave.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado! Após a reforma da Lei nº 14.230/2021, TODAS as modalidades de improbidade administrativa (inclusive prejuízo ao erário) exigem comprovação de DOLO específico (vontade livre e consciente de alcançar o resultado ilícito).',
    legalBasis: 'Art. 1º, §§ 1º e 2º da Lei nº 8.429/1992',
    difficulty: 'intermediario',
    sourceLabel: 'Banco Cebraspe · Administrativo',
  },
  {
    id: 'cb-da-03',
    subjectId: 'direito-administrativo',
    topic: 'Lei de Acesso à Informação (LAI)',
    statement:
      'De acordo com a Lei nº 12.527/2011, o prazo máximo de restrição de acesso à informação classificada como ultrassecreta é de 25 anos, secreta de 15 anos e reservada de 5 anos.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Prazos exatos do Art. 24, § 1º da LAI (25 / 15 / 5 anos).',
    legalBasis: 'Art. 24, § 1º da Lei nº 12.527/2011',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Administrativo',
  },
  {
    id: 'cb-da-04',
    subjectId: 'direito-administrativo',
    topic: 'Organização Administrativa',
    statement:
      'A criação de um departamento interno de comunicação dentro da estrutura da Câmara dos Deputados caracteriza descentralização administrativa por outorga.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. Criar órgão/departamento dentro da mesma pessoa jurídica é DESCONCENTRAÇÃO (há hierarquia). Descentralização pressupõe transferência a outra pessoa jurídica distinta.',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Administrativo',
  },
  {
    id: 'cb-da-05',
    subjectId: 'direito-administrativo',
    topic: 'Responsabilidade Civil do Estado',
    statement:
      'As pessoas jurídicas de direito público respondem objetivamente pelos danos que seus agentes, nessa qualidade, causarem a terceiros, assegurado o direito de regresso contra o responsável nos casos de dolo ou culpa.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Literalidade do Art. 37, § 6º da CF/88 (responsabilidade objetiva do Estado e subjetiva no regresso contra o agente).',
    legalBasis: 'Art. 37, § 6º da CF/88',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Administrativo',
  },

  // =========================================================================
  // 09. ADMINISTRAÇÃO PÚBLICA
  // =========================================================================
  {
    id: 'cb-ap-01',
    subjectId: 'administracao-publica',
    topic: 'Eficiência, Eficácia e Efetividade',
    statement:
      'Um programa público que cumpre integralmente a meta de distribuir cartilhas previstas no plano, mas não gera mudança perceptível no comportamento da população-alvo, demonstrou eficácia, porém baixa efetividade.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto! Eficácia diz respeito ao alcance da meta planejada (output); efetividade diz respeito ao impacto real e transformação produzida na sociedade (outcome).',
    difficulty: 'intermediario',
    sourceLabel: 'Banco Cebraspe · Adm. Pública',
  },
  {
    id: 'cb-ap-02',
    subjectId: 'administracao-publica',
    topic: 'Modelos de Administração Pública',
    statement:
      'A administração pública gerencial substituiu integralmente todos os princípios da administração burocrática, eliminando o concurso público e o controle de legalidade.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. O modelo gerencial (PDRAE/1995) NÃO abandona conquistas essenciais da burocracia (como concurso público, impessoalidade e legalidade); ele busca superar a rigidez excessiva e focar em resultados para o cidadão.',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Adm. Pública',
  },
  {
    id: 'cb-ap-03',
    subjectId: 'administracao-publica',
    topic: 'Governança vs. Governabilidade',
    statement:
      'Governabilidade refere-se às condições políticas e de legitimidade para o exercício do poder, ao passo que governança diz respeito à capacidade técnica, financeira e gerencial do Estado de implementar políticas públicas.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Definição clássica cobrada repetidamente pelo Cebraspe.',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Adm. Pública',
  },
  {
    id: 'cb-ap-04',
    subjectId: 'administracao-publica',
    topic: 'Accountability',
    statement:
      'A fiscalização exercida pelo Tribunal de Contas da União e pelo Poder Legislativo sobre atos do Poder Executivo constitui exemplo típico de accountability vertical.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. O controle entre Poderes e agências estatais equivalentes (TCU, MP, Legislativo) é accountability HORIZONTAL. Accountability vertical ocorre via voto/eleições (cidadãos → governantes).',
    difficulty: 'intermediario',
    sourceLabel: 'Banco Cebraspe · Adm. Pública',
  },
  {
    id: 'cb-ap-05',
    subjectId: 'administracao-publica',
    topic: 'Matriz SWOT',
    statement:
      'Na análise SWOT, oportunidades e ameaças compõem o ambiente interno da organização e, por isso, estão sob controle direto de seus gestores.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. Oportunidades e ameaças pertencem ao ambiente EXTERNO (incontrolável diretamente). O ambiente interno é formado por Forças e Fraquezas.',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Adm. Pública',
  },

  // =========================================================================
  // 10. CIÊNCIA POLÍTICA
  // =========================================================================
  {
    id: 'cb-cp-01',
    subjectId: 'ciencia-politica',
    topic: 'Presidencialismo de Coalizão',
    statement:
      'O conceito de presidencialismo de coalizão, cunhado por Sérgio Abranches, explica como a combinação de presidencialismo, federalismo e multipartidarismo proporcional exige a formação de coalizões parlamentares para assegurar governabilidade no Brasil.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Síntese fiel da obra seminal de Sérgio Abranches (1988).',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Ciência Política',
  },
  {
    id: 'cb-cp-02',
    subjectId: 'ciencia-politica',
    topic: 'Sistemas Eleitorais',
    statement:
      'No Brasil, tanto os Deputados Federais quanto os Senadores da República são eleitos pelo sistema proporcional de lista aberta.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. Deputados Federais são eleitos pelo sistema proporcional, mas Senadores são eleitos pelo sistema MAJORITÁRIO simples (Art. 45 e Art. 46 da CF/88).',
    legalBasis: 'Art. 45 e Art. 46 da CF/88',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Ciência Política',
  },
  {
    id: 'cb-cp-03',
    subjectId: 'ciencia-politica',
    topic: 'Poliarquia (Robert Dahl)',
    statement:
      'Para Robert Dahl, a poliarquia se define a partir de duas dimensões centrais: a contestação pública (competição política aberta) e a inclusão/participação política dos cidadãos.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. São exatamente os dois eixos clássicos de Robert Dahl em "Poliarquia: Participação e Oposição".',
    difficulty: 'intermediario',
    sourceLabel: 'Banco Cebraspe · Ciência Política',
  },
  {
    id: 'cb-cp-04',
    subjectId: 'ciencia-politica',
    topic: 'Esfera Pública e Democracia Deliberativa',
    statement:
      'Na teoria da democracia deliberativa de Jürgen Habermas, a legitimidade democrática esgota-se na contagem numérica dos votos nas eleições periódicas, prescindindo do debate racional na esfera pública.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. Justamente o oposto: para Habermas, o processo deliberativo público, argumentativo e inclusivo na esfera pública é essencial para conferir legitimidade às decisões políticas.',
    difficulty: 'intermediario',
    sourceLabel: 'Banco Cebraspe · Ciência Política',
  },

  // =========================================================================
  // 11. TECNOLOGIA DA INFORMAÇÃO E ANÁLISE DE DADOS
  // =========================================================================
  {
    id: 'cb-ti-01',
    subjectId: 'ti-dados',
    topic: 'LGPD e Atividade Jornalística',
    statement:
      'A Lei Geral de Proteção de Dados (Lei nº 13.709/2018) não se aplica ao tratamento de dados pessoais realizado para fins exclusivamente jornalísticos e artísticos.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto! Exceção expressa no Art. 4º, II, "a" da LGPD — tema queridinho para concursos de Jornalismo/Comunicação!',
    legalBasis: 'Art. 4º, II, "a" da Lei nº 13.709/2018',
    difficulty: 'intermediario',
    sourceLabel: 'Banco Cebraspe · TI e Dados',
  },
  {
    id: 'cb-ti-02',
    subjectId: 'ti-dados',
    topic: 'Dados Abertos Governamentais',
    statement:
      'A publicação de relatórios governamentais exclusivamente em imagens escaneadas de PDF sem camada de texto atende plenamente ao princípio de dados abertos legíveis por máquina.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. Dados abertos exigem formatos estruturados, não proprietários e legíveis por máquina (como CSV, JSON ou XML) que permitam processamento automatizado.',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · TI e Dados',
  },
  {
    id: 'cb-ti-03',
    subjectId: 'ti-dados',
    topic: 'Segurança da Informação (CID)',
    statement:
      'Na segurança da informação, o princípio da integridade garante que os dados não foram alterados, corrompidos ou destruídos de maneira não autorizada durante o armazenamento ou transmissão.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Integridade = fidedignidade e ausência de alteração indevida; Confidencialidade = sigilo/acesso restrito; Disponibilidade = acesso contínuo quando necessário.',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · TI e Dados',
  },
  {
    id: 'cb-ti-04',
    subjectId: 'ti-dados',
    topic: 'Business Intelligence e ETL',
    statement:
      'No processo de ETL (Extract, Transform, Load), os dados são primeiramente carregados em estado bruto no painel final de BI e somente depois extraídos das bases transacionais.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. A ordem é Extração (Extract) das fontes → Transformação/limpeza (Transform) → Carga (Load) no Data Warehouse/repositório analítico.',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · TI e Dados',
  },

  // =========================================================================
  // 12. LÍNGUA INGLESA
  // =========================================================================
  {
    id: 'cb-en-01',
    subjectId: 'lingua-inglesa',
    topic: 'Vocabulário Legislativo e Falsos Cognatos',
    statement:
      'Em textos em inglês sobre atuação parlamentar, o vocábulo "bill" equivale a projeto de lei em tramitação, enquanto "policy" refere-se a política pública ou diretriz institucional.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. Distinção clássica: "bill" = projeto de lei; "act/law" = lei sancionada; "policy" = política pública/diretriz; "politics" = atividade político-partidária.',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Inglês',
  },
  {
    id: 'cb-en-02',
    subjectId: 'lingua-inglesa',
    topic: 'Modal Verbs',
    statement:
      'Na sentença "Public institutions must ensure transparency in legislative debates", o verbo modal "must" pode ser substituído por "might" sem alteração do sentido original.',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado. "Must" expressa obrigação forte/dever; "might" expressa possibilidade remota/hipotética — a troca altera radicalmente o sentido.',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Inglês',
  },
  {
    id: 'cb-en-03',
    subjectId: 'lingua-inglesa',
    topic: 'Linking Words (Conectivos)',
    statement:
      'Em "Although the committee approved the draft, the floor rejected the amendment", o termo "Although" introduz uma relação lógico-semântica de concessão/contraste.',
    correctAnswer: 'CERTO',
    explanation:
      'Correto. "Although" equivale a "embora / ainda que", introduzindo ideia concessiva.',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Inglês',
  },
  {
    id: 'cb-en-04',
    subjectId: 'lingua-inglesa',
    topic: 'False Cognates',
    statement:
      'Na frase "The spokesperson actually confirmed the new schedule", o advérbio "actually" traduz-se adequadamente como "atualmente".',
    correctAnswer: 'ERRADO',
    explanation:
      'Errado! Falso cognato clássico: "actually" significa "na verdade / de fato". "Atualmente" em inglês é "currently" ou "nowadays".',
    difficulty: 'basico',
    sourceLabel: 'Banco Cebraspe · Inglês',
  },
];

function cleanSentence(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * Generates extra Cebraspe-style Certo/Errado assertions directly from a lesson's
 * chapters, highlights, turbo review, and glossary so the student can practice
 * unlimited items ("à vontade") for ANY extracted PDF or demo lesson.
 */
export function buildDynamicLessonQuestions(lesson: Lesson): CebraspePracticeItem[] {
  const generated: CebraspePracticeItem[] = [];

  // 1. From strategic highlights & turbo review (true statements grounded in the lesson)
  const highlights: Array<{ topic: string; text: string }> = [];
  for (const ch of lesson.chapters ?? []) {
    for (const h of ch.strategicHighlights ?? []) {
      const cleaned = cleanSentence(h);
      if (cleaned.length >= 35 && cleaned.length <= 280) {
        highlights.push({ topic: ch.title || lesson.title, text: cleaned });
      }
    }
  }
  for (const tr of lesson.turboReview ?? []) {
    const cleaned = cleanSentence(tr);
    if (cleaned.length >= 35 && cleaned.length <= 280) {
      highlights.push({ topic: `Revisão · ${lesson.title}`, text: cleaned });
    }
  }

  highlights.slice(0, 12).forEach((item, idx) => {
    const endsWithDot = /[.!?]$/.test(item.text);
    const baseText = endsWithDot ? item.text : `${item.text}.`;

    // Alternate between faithful CERTO assertions and Cebraspe-style "nunca / exclusivamente" ERRADO inversions
    if (idx % 3 === 1) {
      const loweredFirst = baseText.charAt(0).toLowerCase() + baseText.slice(1);
      generated.push({
        id: `dyn-${lesson.id}-hl-${idx}`,
        subjectId: lesson.subjectId,
        lessonId: lesson.id,
        topic: item.topic,
        statement: `Considerando o conteúdo desta aula, é incorreto afirmar que ${loweredFirst}`,
        correctAnswer: 'ERRADO',
        explanation: `Errado! A afirmação é, na verdade, CORRETA segundo a própria aula ("${baseText}"). Atenção ao comando negativo "é incorreto afirmar" — inversão típica de prova Cebraspe.`,
        difficulty: 'intermediario',
        sourceLabel: `Gerada da aula · ${lesson.title}`,
      });
    } else {
      generated.push({
        id: `dyn-${lesson.id}-hl-${idx}`,
        subjectId: lesson.subjectId,
        lessonId: lesson.id,
        topic: item.topic,
        statement: `À luz do material estudado na aula, julgue o item: ${baseText}`,
        correctAnswer: 'CERTO',
        explanation: `Correto. Ponto-chave extraído diretamente da aula "${lesson.title}" (${item.topic}).`,
        difficulty: 'basico',
        sourceLabel: `Gerada da aula · ${lesson.title}`,
      });
    }
  });

  // 2. From lesson glossary (true definitions + deliberate term-swap ERRADO items)
  const glossary = (lesson.glossary ?? []).filter(
    (g) => g.term?.trim() && g.definition?.trim().length >= 20
  );
  glossary.slice(0, 8).forEach((g, idx) => {
    const def = cleanSentence(g.definition);
    const term = cleanSentence(g.term);
    if (idx % 2 === 1 && glossary.length >= 2) {
      const other = glossary[(idx + 1) % glossary.length];
      generated.push({
        id: `dyn-${lesson.id}-gl-${idx}`,
        subjectId: lesson.subjectId,
        lessonId: lesson.id,
        topic: `Conceitos · ${term}`,
        statement: `Denomina-se "${cleanSentence(other.term)}" o conceito definido como: ${def}`,
        correctAnswer: 'ERRADO',
        explanation: `Errado! A definição apresentada corresponde a "${term}", e não a "${cleanSentence(other.term)}". Troca conceitual clássica da banca Cebraspe.`,
        difficulty: 'intermediario',
        sourceLabel: `Conceitos da aula · ${lesson.title}`,
      });
    } else {
      generated.push({
        id: `dyn-${lesson.id}-gl-${idx}`,
        subjectId: lesson.subjectId,
        lessonId: lesson.id,
        topic: `Conceitos · ${term}`,
        statement: `No contexto da disciplina, o termo "${term}" pode ser corretamente compreendido como: ${def}`,
        correctAnswer: 'CERTO',
        explanation: `Correto. Definição fiel ao glossário da aula "${lesson.title}".`,
        difficulty: 'basico',
        sourceLabel: `Conceitos da aula · ${lesson.title}`,
      });
    }
  });

  return generated;
}

/**
 * Builds the complete ordered practice pool for a given lesson:
 * 1) Existing questions linked directly to this lesson
 * 2) Existing questions from state for the same subject
 * 3) Curated Cebraspe bank items for the same subject
 * 4) Dynamically constructed Cebraspe items from this lesson's chapters & glossary
 */
export function buildPracticePoolForLesson(
  lesson: Lesson,
  stateQuestions: Question[]
): CebraspePracticeItem[] {
  const pool: CebraspePracticeItem[] = [];
  const seenStatements = new Set<string>();

  const pushUnique = (item: CebraspePracticeItem) => {
    const key = cleanSentence(item.statement).toLowerCase().slice(0, 120);
    if (seenStatements.has(key)) return;
    seenStatements.add(key);
    pool.push(item);
  };

  // 1. Direct lesson questions from state
  for (const q of stateQuestions) {
    if (q.lessonId === lesson.id || lesson.questionIds.includes(q.id)) {
      pushUnique({
        id: q.id,
        subjectId: q.subjectId,
        lessonId: lesson.id,
        topic: q.topic || lesson.title,
        statement: q.statement,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        legalBasis: q.legalBasis,
        difficulty: q.difficulty,
        sourceLabel: 'Questão da aula',
      });
    }
  }

  // 2. Curated Cebraspe bank for this subject
  for (const item of CEBRASPE_CURATED_BANK) {
    if (item.subjectId === lesson.subjectId) {
      pushUnique({ ...item, lessonId: lesson.id });
    }
  }

  // 3. Other questions in state from the same subject
  for (const q of stateQuestions) {
    if (q.subjectId === lesson.subjectId) {
      pushUnique({
        id: q.id,
        subjectId: q.subjectId,
        lessonId: q.lessonId ?? lesson.id,
        topic: q.topic || lesson.title,
        statement: q.statement,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        legalBasis: q.legalBasis,
        difficulty: q.difficulty,
        sourceLabel: 'Banco da disciplina',
      });
    }
  }

  // 4. Dynamic items derived directly from this lesson's content
  for (const dyn of buildDynamicLessonQuestions(lesson)) {
    pushUnique(dyn);
  }

  return pool;
}
