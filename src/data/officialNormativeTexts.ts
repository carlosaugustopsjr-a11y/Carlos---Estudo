export interface OfficialNormativeSection {
  id: string;
  heading: string;
  citationTag?: string;
  paragraphs: string[];
}

export interface OfficialNormativeDocument {
  id: string;
  keywords: string[];
  title: string;
  subtitle: string;
  officialUrl: string;
  officialSiteLabel: string;
  sections: OfficialNormativeSection[];
}

export const OFFICIAL_NORMATIVE_DOCUMENTS: OfficialNormativeDocument[] = [
  // =========================================================================
  // 1. CONSTITUIÇÃO FEDERAL DE 1988
  // =========================================================================
  {
    id: 'ext-cf88',
    keywords: ['constituicao', 'constituição', 'cf/88', 'cf88', 'planalto', 'art. 5', 'art. 44', 'art. 51', 'art. 58', 'art. 60', 'art. 220'],
    title: 'Constituição da República Federativa do Brasil de 1988',
    subtitle: 'Dispositivos essenciais para Câmara dos Deputados, Processo Legislativo e Comunicação Social',
    officialUrl: 'https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm',
    officialSiteLabel: 'Abrir texto integral no Planalto',
    sections: [
      {
        id: 'cf-art5',
        heading: 'Título II — Direitos e Garantias Fundamentais (Art. 5º)',
        citationTag: 'Art. 5º, IV, V, IX, XIV, XXXIII, LXIX, LXXII e LXXIII',
        paragraphs: [
          'Art. 5º Todos são iguais perante a lei, sem distinção de qualquer natureza, garantindo-se aos brasileiros e aos estrangeiros residentes no País a inviolabilidade do direito à vida, à liberdade, à igualdade, à segurança e à propriedade:',
          'IV — é livre a manifestação do pensamento, sendo vedado o anonimato;',
          'V — é assegurado o direito de resposta, proporcional ao agravo, além da indenização por dano material, moral ou à imagem;',
          'IX — é livre a expressão da atividade intelectual, artística, científica e de comunicação, independentemente de censura ou licença;',
          'XIV — é assegurado a todos o acesso à informação e resguardado o sigilo da fonte, quando necessário ao exercício profissional;',
          'XXXIII — todos têm direito a receber dos órgãos públicos informações de seu interesse particular, ou de interesse coletivo ou geral, que serão prestadas no prazo da lei, sob pena de responsabilidade, ressalvadas aquelas cujo sigilo seja imprescindível à segurança da sociedade e do Estado;',
          'LXIX — conceder-se-á mandado de segurança para proteger direito líquido e certo, não amparado por habeas corpus ou habeas data, quando o responsável pela ilegalidade ou abuso de poder for autoridade pública ou agente de pessoa jurídica no exercício de atribuições do Poder Público;',
          'LXXII — conceder-se-á habeas data: a) para assegurar o conhecimento de informações relativas à pessoa do impetrante, constantes de registros ou bancos de dados de entidades governamentais ou de caráter público; b) para a retificação de dados;',
          'LXXIII — qualquer cidadão é parte legítima para propor ação popular que vise a anular ato lesivo ao patrimônio público ou de entidade de que o Estado participe, à moralidade administrativa, ao meio ambiente e ao patrimônio histórico e cultural, ficando o autor, salvo comprovada má-fé, isento de custas judiciais e do ônus da sucumbência.',
        ],
      },
      {
        id: 'cf-art37',
        heading: 'Administração Pública e Comunicação Pública (Art. 37)',
        citationTag: 'Art. 37, caput, § 1º e § 6º',
        paragraphs: [
          'Art. 37. A administração pública direta e indireta de qualquer dos Poderes da União, dos Estados, do Distrito Federal e dos Municípios obedecerá aos princípios de legalidade, impessoalidade, moralidade, publicidade e eficiência (LIMPE).',
          '§ 1º A publicidade dos atos, programas, obras, serviços e campanhas dos órgãos públicos deverá ter caráter educativo, informativo ou de orientação social, dela não podendo constar nomes, símbolos ou imagens que caracterizem promoção pessoal de autoridades ou servidores públicos.',
          '§ 6º As pessoas jurídicas de direito público e as de direito privado prestadoras de serviços públicos responderão pelos danos que seus agentes, nessa qualidade, causarem a terceiros, assegurado o direito de regresso contra o responsável nos casos de dolo ou culpa.',
        ],
      },
      {
        id: 'cf-art44-53',
        heading: 'Do Poder Legislativo — Congresso Nacional e Câmara dos Deputados (Arts. 44 a 53)',
        citationTag: 'Arts. 44, 45, 48, 49, 51 e 53',
        paragraphs: [
          'Art. 44. O Poder Legislativo é exercido pelo Congresso Nacional, que se compõe da Câmara dos Deputados e do Senado Federal. Parágrafo único. Cada legislatura terá a duração de quatro anos.',
          'Art. 45. A Câmara dos Deputados compõe-se de representantes do povo, eleitos, pelo sistema proporcional, em cada Estado, em cada Território e no Distrito Federal (§ 1º: nenhum Estado terá menos de 8 nem mais de 70 Deputados; cada Território elegerá 4 Deputados).',
          'Art. 49. É da competência exclusiva do Congresso Nacional (exercida via Decreto Legislativo, sem sanção presidencial): resolver definitivamente sobre tratados internacionais que acarretem encargos ao patrimônio nacional; autorizar o Presidente a declarar guerra/paz; sustar atos normativos do Executivo que exorbitem do poder regulamentar; julgar anualmente as contas prestadas pelo Presidente; fiscalizar e controlar atos do Poder Executivo.',
          'Art. 51. Compete privativamente à Câmara dos Deputados: I — autorizar, por dois terços de seus membros, a instauração de processo contra o Presidente e o Vice-Presidente da República e os Ministros de Estado; II — proceder à tomada de contas do Presidente da República, quando não apresentadas ao Congresso Nacional dentro de sessenta dias após a abertura da sessão legislativa; III — elaborar seu regimento interno; IV — dispor sobre sua organização, funcionamento, polícia, criação, transformação ou extinção dos cargos, empregos e funções de seus serviços; V — eleger membros do Conselho da República.',
          'Art. 53. Os Deputados e Senadores são invioláveis, civil e penalmente, por quaisquer de suas opiniões, palavras e votos (imunidade material). § 2º Desde a expedição do diploma, os membros do Congresso Nacional não poderão ser presos, salvo em flagrante de crime inafiançável — remetendo-se os autos em 24 horas à Casa respectiva para resolver sobre a prisão pelo voto da maioria de seus membros.',
        ],
      },
      {
        id: 'cf-art57-58',
        heading: 'Sessões Legislativas, Mesas, Comissões e CPIs (Arts. 57 e 58)',
        citationTag: 'Arts. 57 e 58',
        paragraphs: [
          'Art. 57. O Congresso Nacional reunir-se-á, anualmente, na Capital Federal, de 2 de fevereiro a 17 de julho e de 1º de agosto a 22 de dezembro.',
          '§ 2º A sessão legislativa não será interrompida sem a aprovação do projeto de lei de diretrizes orçamentárias (LDO).',
          '§ 4º Cada uma das Casas reunir-se-á em sessões preparatórias, a partir de 1º de fevereiro, no primeiro ano da legislatura, para a posse de seus membros e eleição das respectivas Mesas, para mandato de 2 anos, vedada a recondução para o mesmo cargo na eleição imediatamente subsequente.',
          '§ 5º A Mesa do Congresso Nacional será presidida pelo Presidente do Senado Federal, e os demais cargos serão exercidos, alternadamente, pelos ocupantes de cargos equivalentes na Câmara dos Deputados e no Senado Federal.',
          'Art. 58. O Congresso Nacional e suas Casas terão comissões permanentes e temporárias, assegurada tanto quanto possível a representação proporcional dos partidos ou dos blocos parlamentares.',
          '§ 2º Às comissões, em razão da matéria de sua competência, cabe: I — discutir e votar projeto de lei que dispensar, na forma do regimento, a competência do Plenário, salvo se houver recurso de um décimo dos membros da Casa (poder conclusivo); II — realizar audiências públicas com entidades da sociedade civil; III — convocar Ministros de Estado.',
          '§ 3º As comissões parlamentares de inquérito (CPIs), que terão poderes de investigação próprios das autoridades judiciais (salvo reserva de jurisdição), serão criadas pela Câmara e pelo Senado, em conjunto ou separadamente, mediante requerimento de um terço de seus membros, para apuração de fato determinado e por prazo certo.',
        ],
      },
      {
        id: 'cf-art59-69',
        heading: 'Do Processo Legislativo Constitucional (Arts. 59 a 69)',
        citationTag: 'Arts. 59, 60, 61, 62, 65, 66, 68 e 69',
        paragraphs: [
          'Art. 59. O processo legislativo compreende a elaboração de: I — emendas à Constituição; II — leis complementares; III — leis ordinárias; IV — leis delegadas; V — medidas provisórias; VI — decretos legislativos; VII — resoluções.',
          'Art. 60. A Constituição poderá ser emendada mediante proposta: I — de um terço, no mínimo, dos membros da Câmara ou do Senado; II — do Presidente da República; III — de mais da metade das Assembleias Legislativas. § 2º A proposta será discutida e votada em cada Casa do Congresso Nacional, em dois turnos, considerando-se aprovada se obtiver, em ambos, três quintos dos votos dos respectivos membros. § 3º A emenda será promulgada pelas Mesas da Câmara e do Senado (sem sanção/veto). § 4º Cláusulas pétreas: forma federativa; voto direto, secreto, universal e periódico; separação dos Poderes; direitos e garantias individuais.',
          'Art. 61, § 2º A iniciativa popular pode ser exercida pela apresentação à Câmara dos Deputados de projeto de lei subscrito por, no mínimo, 1% do eleitorado nacional, distribuído pelo menos por 5 Estados, com não menos de 0,3% dos eleitores de cada um deles.',
          'Art. 62. Em caso de relevância e urgência, o Presidente da República poderá adotar medidas provisórias, com força de lei, submetendo-as de imediato ao Congresso Nacional. Vigência de 60 dias, prorrogável uma única vez por igual período; votação inicia-se na Câmara dos Deputados após exame por Comissão Mista; tranca a pauta a partir do 45º dia.',
          'Art. 65. O projeto de lei aprovado por uma Casa será revisto pela outra, em um só turno de discussão e votação. Parágrafo único. Sendo o projeto emendado, voltará à Casa iniciadora.',
          'Art. 66. Sanção ou veto em 15 dias úteis (silêncio importa sanção tácita). Veto parcial somente abrange texto integral de artigo, parágrafo, inciso ou alínea. O veto será apreciado em sessão conjunta dentro de 30 dias, só podendo ser rejeitado pelo voto da maioria absoluta dos Deputados e Senadores.',
          'Art. 69. As leis complementares serão aprovadas por maioria absoluta.',
        ],
      },
      {
        id: 'cf-art220-224',
        heading: 'Da Comunicação Social (Arts. 220 a 224)',
        citationTag: 'Arts. 220 a 224',
        paragraphs: [
          'Art. 220. A manifestação do pensamento, a criação, a expressão e a informação, sob qualquer forma, processo ou veículo não sofrerão qualquer restrição, observado o disposto nesta Constituição.',
          '§ 1º Nenhuma lei conterá dispositivo que possa constituir embaraço à plena liberdade de informação jornalística em qualquer veículo de comunicação social.',
          '§ 2º É vedada toda e qualquer censura de natureza política, ideológica e artística.',
          '§ 5º Os meios de comunicação social não podem, direta ou indiretamente, ser objeto de monopólio ou oligopólio.',
          'Art. 221. A produção e a programação das emissoras de rádio e televisão atenderão aos seguintes princípios: I — preferência a finalidades educativas, artísticas, culturais e informativas; II — promoção da cultura nacional e regional; III — regionalização da produção cultural, artística e jornalística; IV — respeito aos valores éticos e sociais da pessoa e da família.',
          'Art. 223. Compete ao Poder Executivo outorgar e renovar concessão, permissão e autorização para o serviço de radiodifusão sonora e de sons e imagens, observado o princípio da complementaridade dos sistemas privado, público e estatal. O ato somente produzirá efeitos legais após deliberação do Congresso Nacional (prazo da concessão: 10 anos rádio, 15 anos TV; não renovação depende de aprovação de 2/5 do Congresso em votação nominal).',
        ],
      },
    ],
  },

  // =========================================================================
  // 2. REGIMENTO INTERNO DA CÂMARA DOS DEPUTADOS (RICD)
  // =========================================================================
  {
    id: 'ext-ricd-oficial',
    keywords: ['regimento interno', 'ricd', 'resolucao 17', 'resolução 17', 'resolução cd nº 17', 'mesa diretora', 'poder conclusivo'],
    title: 'Regimento Interno da Câmara dos Deputados (RICD)',
    subtitle: 'Resolução CD nº 17/1989 — Normas essenciais de organização, comissões, sessões e tramitação',
    officialUrl: 'https://www2.camara.leg.br/atividade-legislativa/legislacao/regimento-interno-da-camara-dos-deputados',
    officialSiteLabel: 'Abrir RICD oficial no Portal da Câmara',
    sections: [
      {
        id: 'ricd-sessoes-prep',
        heading: 'Sessões Preparatórias, Posse e Eleição da Mesa (Arts. 1º a 8º)',
        citationTag: 'Arts. 1º a 8º do RICD',
        paragraphs: [
          'Art. 1º A Câmara dos Deputados tem sede na Capital Federal e funciona no Palácio do Congresso Nacional.',
          'Art. 3º e 4º No início de cada legislatura (1º de fevereiro), realizam-se as sessões preparatórias para a posse dos Deputados diplomados e a eleição dos membros da Mesa Diretora.',
          'Art. 5º A eleição dos membros da Mesa far-se-á por escrutínio secreto (em regra pelo sistema eletrônico), exigida maioria absoluta de votos em primeiro escrutínio e maioria simples em segundo escrutínio entre os dois mais votados. O mandato é de 2 anos, vedada a recondução para o mesmo cargo na eleição imediatamente subsequente dentro da mesma legislatura.',
        ],
      },
      {
        id: 'ricd-liderancas-mesa',
        heading: 'Lideranças, Blocos Parlamentares, Mesa e Colégio de Líderes (Arts. 9º a 21)',
        citationTag: 'Arts. 9º a 21 do RICD',
        paragraphs: [
          'Art. 12. As representações de dois ou mais partidos, por deliberação das respectivas bancadas, poderão constituir Bloco Parlamentar, sob liderança comum. Exige-se mínimo de 3 centésimos dos membros da Câmara; partido integrante de um Bloco não pode fazer parte de outro simultaneamente.',
          'Art. 14 e 15. À Mesa Diretora incumbe a direção dos trabalhos legislativos e dos serviços administrativos da Câmara. Compõe-se da Presidência (Presidente, 1º e 2º Vice-Presidentes) e da Secretaria (1º, 2º, 3º e 4º Secretários), além de 4 Suplentes de Secretários.',
          'Art. 17. O Presidente é o representante da Câmara quando ela se pronuncia coletivamente e o supervisor dos seus trabalhos e da sua ordem. Somente vota em escrutínio secreto, quando a matéria exigir quórum qualificado ou para desempatar votação ostensiva.',
          'Art. 20. O Colégio de Líderes reúne os Líderes da Maioria, da Minoria, dos Partidos, dos Blocos Parlamentares e do Governo. Suas decisões são tomadas preferencialmente por consenso; não havendo consenso, prevalece o critério da maioria absoluta ponderada pelo tamanho das bancadas.',
        ],
      },
      {
        id: 'ricd-comissoes',
        heading: 'Comissões Permanentes, Poder Conclusivo e Comissões Temporárias (Arts. 22 a 34)',
        citationTag: 'Arts. 22, 24, II e 34 do RICD',
        paragraphs: [
          'Art. 22. As Comissões da Câmara são Permanentes (caráter técnico-legislativo ou especializado) e Temporárias (Especiais, de Inquérito e Externas).',
          'Art. 24, II (Poder Conclusivo): Às Comissões Permanentes cabe discutir e votar projetos de lei que dispensarem a competência do Plenário, salvo recurso de 1/10 dos membros da Casa no prazo de 5 sessões. NÃO estão sujeitos ao poder conclusivo: projeto de lei complementar, projeto de código, projeto de iniciativa popular, projeto de Comissão, projeto relativo a matéria de competência do Congresso/Plenário, projeto com pareceres divergentes e matérias em regime de urgência.',
          'Art. 34. As Comissões Especiais serão constituídas para dar parecer sobre: I — proposta de emenda à Constituição (PEC) e projeto de código; II — proposições que versarem sobre matéria de competência de mais de quatro Comissões que devam pronunciar-se quanto ao mérito.',
        ],
      },
      {
        id: 'ricd-sessoes-ordem',
        heading: 'Sessões, Ordem do Dia, Questão de Ordem e Apartes (Arts. 65 a 95 e 176)',
        citationTag: 'Arts. 66, 82, 95 e 176 do RICD',
        paragraphs: [
          'Art. 65 e 66. As sessões da Câmara podem ser preparatórias, ordinárias (deliberativas ou não deliberativas), extraordinárias e solenes. A sessão ordinária compreende Pequeno Expediente, Grande Expediente, Ordem do Dia e Comunicações Parlamentares.',
          'Art. 95 (Questão de Ordem): Considera-se questão de ordem toda dúvida sobre a interpretação do Regimento Interno, na sua prática exclusiva ou relacionada com a Constituição Federal. Da decisão do Presidente cabe recurso ao Plenário, ouvida a CCJC, SEM efeito suspensivo (§ 8º).',
          'Art. 176 (Aparte): Interrupção breve e oportuna do orador para indagação ou esclarecimento, mediante permissão prévia. É vedado aparte: à palavra do Presidente, paralelo a discurso, no encaminhamento de votação, em questão de ordem, em explicação pessoal ou quando o orador declarar que não o permite.',
        ],
      },
      {
        id: 'ricd-proposicoes-urgencia',
        heading: 'Proposições, Emendas, Urgência Urgentíssima e Destaques (Arts. 100 a 162)',
        citationTag: 'Arts. 118, 137, 151, 155 e 161 do RICD',
        paragraphs: [
          'Art. 118. Emenda é a proposição acessória apresentada para modificar outra (supressiva, aglutinativa, substitutiva, modificativa ou aditiva). A emenda aglutinativa (§ 3º) resulta da fusão de outras emendas ou destas com o texto principal, por transação tendente à aproximação dos objetos.',
          'Art. 137. Avulso é a publicação oficial distribuída aos Deputados contendo o texto integral da proposição, emendas e pareceres.',
          'Art. 151. Regimes de tramitação: Urgência, Prioridade e Ordinária.',
          'Art. 155 (Urgência Urgentíssima): Poderá ser incluída automaticamente na Ordem do Dia para discussão e votação imediata, ainda que iniciada a sessão, proposição que verse sobre matéria de relevante e inadiável interesse nacional, a requerimento da maioria absoluta dos Deputados ou de Líderes que representem esse número, aprovado pela maioria absoluta.',
          'Art. 161 (Destaque): Requerimento para destacar parte de proposição, emenda ou substitutivo para votação em separado (DVS) ou para constituir projeto autônomo.',
        ],
      },
    ],
  },

  // =========================================================================
  // 3. EDITAL OFICIAL CEBRASPE — CÂMARA DOS DEPUTADOS
  // =========================================================================
  {
    id: 'ext-edital-cebraspe',
    keywords: ['edital', 'cebraspe', 'analista legislativo', 'estrutura das provas', 'criterios minimos', 'remuneracao', 'p1', 'p2'],
    title: 'Edital Cebraspe · Câmara dos Deputados (Analista Legislativo)',
    subtitle: 'Especialidade: Comunicação Social — Jornalismo · Estrutura das provas, notas mínimas e conteúdo programático',
    officialUrl: 'https://www.cebraspe.org.br/concursos/',
    officialSiteLabel: 'Consultar página oficial do Cebraspe',
    sections: [
      {
        id: 'edital-cargo',
        heading: '1. Cargo, Especialidade e Remuneração',
        citationTag: 'Analista Legislativo · Comunicação Social / Jornalismo',
        paragraphs: [
          'Cargo: Analista Legislativo — Área/Especialidade: Comunicação Social (Jornalismo).',
          'Regime de trabalho: 40 horas semanais, com lotação em Brasília/DF (Secretaria de Comunicação Social — SECOM e órgãos vinculados à Câmara dos Deputados).',
          'Remuneração inicial de referência: R$ 32.070,88 (mais auxílios regulamentares da carreira legislativa federal).',
          'Atribuições típicas: planejamento editorial, apuração, redação e edição jornalística multiplataforma (Agência Câmara, TV Câmara, Rádio Câmara, Portal e redes), cobertura de Plenário e Comissões, assessoria de imprensa institucional, comunicação pública e gestão de crises.',
        ],
      },
      {
        id: 'edital-provas',
        heading: '2. Estrutura das Provas Objetivas (P1 e P2) e Critério Cebraspe',
        citationTag: 'P1 (90 itens) + P2 (90 itens) · Certo / Errado',
        paragraphs: [
          'Formato: Itens de julgamento CERTO ou ERRADO (estilo Cebraspe/CESPE), com apuração líquida: cada acerto soma +1,00 ponto, cada erro desconta −1,00 ponto e cada item deixado em branco vale 0,00 ponto.',
          'Prova Objetiva P1 (Conhecimentos Gerais): 90 itens · Nota mínima eliminatória de 18,00 pontos líquidos.',
          'Prova Objetiva P2 (Conhecimentos Específicos): 90 itens · Nota mínima eliminatória de 27,00 pontos líquidos.',
          'Pontuação mínima global nas provas objetivas (P1 + P2): 54,00 pontos líquidos.',
          'Estratégia essencial Cebraspe: evitar chutes aleatórios (cada chute errado anula um acerto legítimo); deixar em branco itens de dúvida absoluta preserva a nota líquida.',
        ],
      },
      {
        id: 'edital-discursiva',
        heading: '3. Prova Discursiva',
        citationTag: 'Macroestrutura (NC) e Microestrutura (NE / TL)',
        paragraphs: [
          'Avaliação de domínio técnico da especialidade (Comunicação Social / Jornalismo e Processo Legislativo) aliado à clareza, impessoalidade e domínio da norma-padrão da Língua Portuguesa.',
          'Fórmula clássica de avaliação Cebraspe: NPD = NC − k × (NE / TL), em que NC é a nota de conteúdo (quesitos do espelho de correção), NE é o número de erros gramaticais e TL é o total de linhas efetivamente escritas.',
          'Recomendação de prova: estruturar parágrafos diretamente alinhados à ordem dos quesitos do enunciado, usando tópicos frasais objetivos e linguagem institucional impessoal.',
        ],
      },
      {
        id: 'edital-disciplinas',
        heading: '4. Grade das 12 Disciplinas Priorizadas na Sua Trilha',
        citationTag: 'Conteúdo Programático · 12 Disciplinas',
        paragraphs: [
          '01. Regimento Interno da Câmara dos Deputados (RICD — Resolução nº 17/1989)',
          '02. Comunicação Social e Jornalismo (Teorias, Jornalismo Público/Legislativo, Redação, Assessoria, Ética e Gestão de Crises)',
          '03. Processo Legislativo Constitucional (CF/88, Arts. 59 a 69)',
          '04. Prova Discursiva (Estudo de Caso, Peça Técnica e Redação Institucional)',
          '05. Direito Constitucional (Direitos Fundamentais, Poder Legislativo, Comunicação Social e Controle)',
          '06. Regimento Comum do Congresso Nacional (RCCN — Resolução CN nº 1/1970)',
          '07. Língua Portuguesa (Interpretação, Reescritura, Pontuação, Concordância, Regência, Crase e Redação Oficial)',
          '08. Direito Administrativo (Princípios, Atos, Poderes, LAI, Improbidade e Lei nº 8.112/1990)',
          '09. Administração Pública (Modelos, Governança, Accountability, Planejamento Estratégico e Orçamento)',
          '10. Ciência Política (Sistemas Políticos, Presidencialismo de Coalizão, Poliarquia e Esfera Pública)',
          '11. Tecnologia da Informação e Análise de Dados (LGPD, Dados Abertos, Segurança da Informação e BI)',
          '12. Língua Inglesa (Compreensão de Textos Legislativos/Jornalísticos, Conectivos e Vocabulário Técnico)',
        ],
      },
    ],
  },

  // =========================================================================
  // 4. PORTAL INSTITUCIONAL DA CÂMARA DOS DEPUTADOS & SECOM
  // =========================================================================
  {
    id: 'ext-camara-portal',
    keywords: ['portal institucional', 'o que e e como funciona', 'secom', 'tv camara', 'radio camara', 'agencia camara', 'camara.leg.br'],
    title: 'Câmara dos Deputados · Papel Institucional e SECOM',
    subtitle: 'Estrutura constitucional, funções da Casa e ecossistema de Comunicação Pública Legislativa',
    officialUrl: 'https://www.camara.leg.br/papel-e-estrutura/o-que-e-e-como-funciona/',
    officialSiteLabel: 'Abrir página oficial da Câmara dos Deputados',
    sections: [
      {
        id: 'camara-papel',
        heading: 'Papel Constitucional da Câmara dos Deputados',
        citationTag: 'Representação, Legislação e Fiscalização',
        paragraphs: [
          'A Câmara dos Deputados é a Casa do Povo no Congresso Nacional bicameral brasileiro, integrada por 513 Deputados Federais eleitos pelo sistema proporcional para mandatos de 4 anos.',
          'Suas três funções primordiais são: (1) Representar a diversidade da população brasileira; (2) Legislar sobre matérias de interesse nacional; e (3) Fiscalizar e controlar os atos do Poder Executivo e a execução orçamentária da União.',
        ],
      },
      {
        id: 'camara-secom',
        heading: 'Secretaria de Comunicação Social (SECOM) e Veículos Públicos',
        citationTag: 'TV Câmara, Rádio Câmara, Agência Câmara e e-Democracia',
        paragraphs: [
          'A SECOM coordena a política de comunicação pública da Câmara dos Deputados, guiada pela transparência, pluralidade, apartidarismo e prestação de serviço ao cidadão (Art. 37, § 1º da CF/88).',
          'Agência Câmara de Notícias: cobertura jornalística em tempo real das sessões plenárias, votações, comissões permanentes, CPIs e tramitação de projetos de lei.',
          'TV Câmara e Rádio Câmara: transmissão ao vivo de sessões, audiências públicas, debates plurais e programas educativos/culturais de interesse cidadão.',
          'Portal da Câmara, Dados Abertos e e-Democracia: disponibilização transparente de proposições, votações nominais, gastos parlamentares e canais interativos de participação cidadã (Audiências Interativas e Wikilegis).',
        ],
      },
    ],
  },

  // =========================================================================
  // 5. REGIMENTO COMUM DO CONGRESSO NACIONAL
  // =========================================================================
  {
    id: 'ext-rcn-oficial',
    keywords: ['regimento comum', 'rcn', 'rccn', 'sessao conjunta', 'sessão conjunta', 'congresso nacional'],
    title: 'Regimento Comum do Congresso Nacional (RCCN)',
    subtitle: 'Resolução CN nº 1/1970 — Sessões conjuntas, vetos, CPMIs e Comissão Mista de Orçamento',
    officialUrl: 'https://www2.congressonacional.leg.br/legislacao-e-publicacoes/regimento-comum',
    officialSiteLabel: 'Abrir RCCN no Portal do Congresso Nacional',
    sections: [
      {
        id: 'rcn-base',
        heading: 'Mesa do Congresso, Sessões Conjuntas e Quórum (Arts. 1º a 43)',
        citationTag: 'CF/88 Art. 57, § 5º e RCCN Arts. 21, 28 e 43',
        paragraphs: [
          'Mesa do Congresso Nacional: presidida pelo Presidente do Senado Federal, com os demais cargos ocupados alternadamente pelos titulares equivalentes da Câmara dos Deputados e do Senado Federal.',
          'Quórum de abertura de Sessão Conjunta (Art. 28 do RCCN): presença mínima de 1/6 (um sexto) da composição de cada Casa do Congresso Nacional.',
          'Apreciação de Veto Presidencial (Art. 66, § 4º CF/88 e Art. 43 RCCN): apreciado em sessão conjunta no prazo de 30 dias; os votos de Deputados e Senadores são computados separadamente, exigindo-se maioria absoluta em ambas as Casas (257 Deputados e 41 Senadores) para a rejeição do veto.',
          'Comissão Parlamentar Mista de Inquérito — CPMI (Art. 21 do RCCN): composta por igual número de Deputados e Senadores, criada por requerimento conjunto de 1/3 da Câmara e 1/3 do Senado.',
        ],
      },
    ],
  },
];

function normalizeForMatch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function findOfficialNormativeDocument(params: {
  documentId?: string;
  fileName?: string;
  chapterOrSection?: string;
  legalCitation?: string;
  externalUrl?: string;
}): OfficialNormativeDocument | null {
  const idMatch = OFFICIAL_NORMATIVE_DOCUMENTS.find((d) => d.id === params.documentId);
  if (idMatch) return idMatch;

  const haystack = normalizeForMatch(
    `${params.documentId ?? ''} ${params.fileName ?? ''} ${params.chapterOrSection ?? ''} ${params.legalCitation ?? ''} ${params.externalUrl ?? ''}`
  );
  if (!haystack) return null;

  for (const doc of OFFICIAL_NORMATIVE_DOCUMENTS) {
    if (doc.keywords.some((kw) => haystack.includes(normalizeForMatch(kw)))) {
      return doc;
    }
  }
  return null;
}
