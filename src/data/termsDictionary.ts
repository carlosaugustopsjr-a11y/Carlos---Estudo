import type { GlossaryTerm, Lesson } from '../types/study';

export interface DictionaryEntry {
  id: string;
  subjectId: string;
  term: string;
  definition: string;
  legalBasis?: string;
  cebraspeTip?: string;
  source?: 'base' | 'aula';
}

export const CURATED_TERMS_DICTIONARY: DictionaryEntry[] = [
  // =========================================================================
  // 01. REGIMENTO INTERNO DA CÂMARA DOS DEPUTADOS (RICD)
  // =========================================================================
  {
    id: 'ri-aparte',
    subjectId: 'regimento-interno',
    term: 'Aparte',
    definition: 'Interrupção breve e oportuna do orador para indagação ou esclarecimento relativo à matéria em debate, mediante prévia permissão do orador.',
    legalBasis: 'Art. 176 do RICD',
    cebraspeTip: 'Não é permitido aparte ao Presidente, no encaminhamento de votação, em questão de ordem ou quando o orador declarar não admiti-lo.',
  },
  {
    id: 'ri-avulso',
    subjectId: 'regimento-interno',
    term: 'Avulso',
    definition: 'Publicação oficial (impressa ou eletrônica) distribuída aos Deputados contendo o texto integral das proposições, pareceres, emendas e demais documentos legislativos.',
    legalBasis: 'Art. 137 do RICD',
  },
  {
    id: 'ri-bloco-parlamentar',
    subjectId: 'regimento-interno',
    term: 'Bloco Parlamentar',
    definition: 'Aliança formada por representações de dois ou mais partidos políticos, sob liderança comum, que atua como uma única bancada para efeito de proporcionalidade nas comissões.',
    legalBasis: 'Art. 12 do RICD',
    cebraspeTip: 'O bloco exige mínimo de 3 centésimos dos membros da Câmara; partido integrante não pode fazer parte de outro bloco simultaneamente.',
  },
  {
    id: 'ri-colegio-lideres',
    subjectId: 'regimento-interno',
    term: 'Colégio de Líderes',
    definition: 'Órgão consultivo e de articulação composto pelos Líderes da Maioria, da Minoria, dos Partidos, dos Blocos Parlamentares e do Governo, que auxilia a Presidência na definição da pauta.',
    legalBasis: 'Art. 20 do RICD',
    cebraspeTip: 'As decisões do Colégio de Líderes são tomadas, preferencialmente, por consenso; não havendo consenso, prevalece o critério da maioria absoluta ponderada pelas bancadas.',
  },
  {
    id: 'ri-comissao-especial',
    subjectId: 'regimento-interno',
    term: 'Comissão Especial',
    definition: 'Comissão temporária criada para dar parecer sobre proposta de emenda à Constituição (PEC), projeto de código ou proposição que verse sobre matéria de competência de mais de quatro comissões de mérito.',
    legalBasis: 'Art. 34 do RICD',
  },
  {
    id: 'ri-destaque',
    subjectId: 'regimento-interno',
    term: 'Destaque',
    definition: 'Requerimento destinado a separar parte de uma proposição, emenda ou substitutivo para votação em separado no Plenário ou em Comissão.',
    legalBasis: 'Art. 161 do RICD',
    cebraspeTip: 'DVS (Destaque para Votação em Separado) e destaque de bancada têm limites proporcionais ao tamanho da bancada.',
  },
  {
    id: 'ri-emenda-aglutinativa',
    subjectId: 'regimento-interno',
    term: 'Emenda Aglutinativa',
    definition: 'Emenda resultante da fusão de outras emendas, ou destas com o texto da proposição principal, por transação tendente à aproximação dos respectivos objetos.',
    legalBasis: 'Art. 118, § 3º do RICD',
    cebraspeTip: 'Pode ser apresentada em Plenário até o início da votação, por autores de emendas objeto da fusão ou por Líderes representando 1/10 dos membros.',
  },
  {
    id: 'ri-grande-expediente',
    subjectId: 'regimento-interno',
    term: 'Grande Expediente',
    definition: 'Fase da sessão ordinária dedicada a pronunciamentos de deputados previamente inscritos sobre assuntos de livre escolha ou relevantes.',
    legalBasis: 'Art. 66 e Art. 86 do RICD',
  },
  {
    id: 'ri-mesa-diretora',
    subjectId: 'regimento-interno',
    term: 'Mesa Diretora',
    definition: 'Órgão colegiado responsável pela direção dos trabalhos legislativos e dos serviços administrativos da Câmara, composto por Presidente, 2 Vice-Presidentes e 4 Secretários (além de 4 suplentes).',
    legalBasis: 'Art. 14 e 15 do RICD',
    cebraspeTip: 'Mandato de 2 anos, vedada a recondução para o mesmo cargo na eleição imediatamente subsequente dentro da mesma legislatura.',
  },
  {
    id: 'ri-obstrucao',
    subjectId: 'regimento-interno',
    term: 'Obstrução Parlamentar',
    definition: 'Estratégia regimental legítima utilizada por bancadas ou líderes (em especial da oposição) para retardar ou impedir a votação de uma matéria mediante pedidos de verificação, requerimentos e retirada de quórum.',
    legalBasis: 'Art. 185 e Art. 186 do RICD',
  },
  {
    id: 'ri-ordem-do-dia',
    subjectId: 'regimento-interno',
    term: 'Ordem do Dia',
    definition: 'Período da sessão plenária destinado à discussão e votação das proposições previamente incluídas na pauta pelo Presidente.',
    legalBasis: 'Art. 82 e 83 do RICD',
  },
  {
    id: 'ri-poder-conclusivo',
    subjectId: 'regimento-interno',
    term: 'Poder Conclusivo das Comissões',
    definition: 'Competência das Comissões Permanentes para discutir e votar projetos de lei dispensada a competência do Plenário, salvo recurso de 1/10 dos membros da Casa.',
    legalBasis: 'Art. 24, II do RICD e Art. 58, § 2º, I da CF/88',
    cebraspeTip: 'Não se aplica a PEC, projeto de lei complementar, projeto de código, projeto de iniciativa popular, projeto de comissão ou matéria em urgência.',
  },
  {
    id: 'ri-questao-ordem',
    subjectId: 'regimento-interno',
    term: 'Questão de Ordem',
    definition: 'Toda dúvida sobre a interpretação do Regimento Interno, na sua prática exclusiva ou relacionada com a Constituição Federal.',
    legalBasis: 'Art. 95 do RICD',
    cebraspeTip: 'Da decisão do Presidente em questão de ordem cabe recurso ao Plenário, ouvida a CCJC, sem efeito suspensivo.',
  },
  {
    id: 'ri-urgencia-urgentissima',
    subjectId: 'regimento-interno',
    term: 'Urgência Urgentíssima (Art. 155)',
    definition: 'Regime excepcional que permite incluir imediatamente na Ordem do Dia proposição que verse sobre matéria de relevante e inadiável interesse nacional, mediante requerimento da maioria absoluta dos Deputados ou Líderes que a representem.',
    legalBasis: 'Art. 155 do RICD',
  },

  // =========================================================================
  // 02. COMUNICAÇÃO SOCIAL E JORNALISMO
  // =========================================================================
  {
    id: 'cj-agendamento',
    subjectId: 'comunicacao-jornalismo',
    term: 'Agenda-Setting (Teoria do Agendamento)',
    definition: 'Hipótese formulada por Maxwell McCombs e Donald Shaw segundo a qual a mídia não determina o que as pessoas devem pensar, mas tem enorme capacidade de definir sobre quais temas o público vai pensar e conversar.',
    cebraspeTip: 'Não confundir com Espiral do Silêncio (Noelle-Neumann) nem com Teoria Hipodérmica (estímulo-resposta imediato).',
  },
  {
    id: 'cj-assessoria-imprensa',
    subjectId: 'comunicacao-jornalismo',
    term: 'Assessoria de Imprensa',
    definition: 'Serviço especializado que faz a intermediação profissional entre uma instituição ou pessoa pública e os veículos de comunicação, produzindo releases, notas oficiais, media training e gerenciamento de crises.',
  },
  {
    id: 'cj-briefing',
    subjectId: 'comunicacao-jornalismo',
    term: 'Briefing',
    definition: 'Documento ou reunião síntese que reúne objetivos, público-alvo, dados essenciais, restrições e prazos para orientar a criação de uma campanha, reportagem ou plano de comunicação.',
  },
  {
    id: 'cj-clipping',
    subjectId: 'comunicacao-jornalismo',
    term: 'Clipping',
    definition: 'Monitoramento, seleção e arquivamento sistemático de menções a uma instituição, tema ou personalidade na imprensa impressa, rádio, TV e mídias digitais, geralmente acompanhado de análise qualitativa (centimetragem/valoração).',
  },
  {
    id: 'cj-comunicacao-publica',
    subjectId: 'comunicacao-jornalismo',
    term: 'Comunicação Pública',
    definition: 'Comunicação voltada ao interesse público e à cidadania, pautada pela transparência, impessoalidade, direito à informação e diálogo social — jamais voltada à promoção pessoal de autoridades.',
    legalBasis: 'Art. 37, § 1º da CF/88',
    cebraspeTip: 'O Cebraspe adora diferenciar Comunicação Pública (interesse do cidadão/Estado) de Comunicação Governamental (ações de um governo específico) e Propaganda Política.',
  },
  {
    id: 'cj-espiral-silencio',
    subjectId: 'comunicacao-jornalismo',
    term: 'Espiral do Silêncio',
    definition: 'Teoria de Elisabeth Noelle-Neumann que explica como indivíduos tendem a silenciar opiniões que percebem como minoritárias por medo do isolamento social, amplificando a visão percebida como dominante na mídia.',
  },
  {
    id: 'cj-fact-checking',
    subjectId: 'comunicacao-jornalismo',
    term: 'Fact-Checking (Checagem de Fatos)',
    definition: 'Método jornalístico sistemático de verificação de declarações públicas, dados estatísticos e conteúdos virais com base em fontes primárias, documentos oficiais e transparência metodológica.',
  },
  {
    id: 'cj-gatekeeper',
    subjectId: 'comunicacao-jornalismo',
    term: 'Gatekeeper (Guardião do Portão)',
    definition: 'Conceito aplicado ao jornalismo por David Manning White (a partir de Kurt Lewin) para descrever o papel do editor/jornalista como filtro que decide quais acontecimentos atravessam o "portão" e se tornam notícia.',
  },
  {
    id: 'cj-lide',
    subjectId: 'comunicacao-jornalismo',
    term: 'Lide (Lead)',
    definition: 'Primeiro parágrafo da notícia clássica, estruturado na técnica da pirâmide invertida para responder de imediato às perguntas essenciais: O quê? Quem? Quando? Onde? Como? Por quê?',
  },
  {
    id: 'cj-media-training',
    subjectId: 'comunicacao-jornalismo',
    term: 'Media Training',
    definition: 'Treinamento prático oferecido a porta-vozes e dirigentes públicos para aprimorar postura, clareza, domínio de mensagens-chave e condução segura de entrevistas em situações rotineiras ou de crise.',
  },
  {
    id: 'cj-newsmaking',
    subjectId: 'comunicacao-jornalismo',
    term: 'Newsmaking',
    definition: 'Abordagem teórica que analisa a notícia como construção social decorrente das rotinas produtivas das redações, constrangimentos organizacionais, prazos (deadlines) e critérios de noticiabilidade.',
  },
  {
    id: 'cj-piramide-invertida',
    subjectId: 'comunicacao-jornalismo',
    term: 'Pirâmide Invertida',
    definition: 'Técnica redacional jornalística que organiza as informações em ordem decrescente de relevância, colocando o fato principal no topo (lide) e os detalhes secundários ao final.',
  },
  {
    id: 'cj-release',
    subjectId: 'comunicacao-jornalismo',
    term: 'Press Release',
    definition: 'Texto jornalístico informativo enviado por uma assessoria de imprensa às redações para sugerir pautas, divulgar eventos, dados oficiais ou posicionamentos institucionais.',
  },
  {
    id: 'cj-valor-noticia',
    subjectId: 'comunicacao-jornalismo',
    term: 'Valores-Notícia',
    definition: 'Critérios profissionais (como relevância, atualidade, proximidade, impacto, conflito, notoriedade e ineditismo) usados nas redações para avaliar a noticiabilidade de um acontecimento.',
  },

  // =========================================================================
  // 03. PROCESSO LEGISLATIVO CONSTITUCIONAL
  // =========================================================================
  {
    id: 'pl-bicameralismo',
    subjectId: 'processo-legislativo',
    term: 'Bicameralismo Federativo',
    definition: 'Sistema legislativo composto por duas Casas — Câmara dos Deputados (representantes do povo) e Senado Federal (representantes dos Estados e do DF) — em que uma atua como Casa Iniciadora e a outra como Casa Revisora.',
    legalBasis: 'Art. 44 e Art. 65 da CF/88',
  },
  {
    id: 'pl-casa-iniciadora',
    subjectId: 'processo-legislativo',
    term: 'Casa Iniciadora e Casa Revisora',
    definition: 'No processo legislativo ordinário, a Casa onde o projeto começa é a Iniciadora (em regra a Câmara, nos projetos do Presidente, STF, Tribunais Superiores, PGR e iniciativa popular) e a outra é a Revisora.',
    legalBasis: 'Art. 64 e Art. 65 da CF/88',
    cebraspeTip: 'Emenda feita pela Casa Revisora retorna à Casa Iniciadora, que tem a palavra final sobre acolhê-la ou rejeitá-la.',
  },
  {
    id: 'pl-clausula-petrea',
    subjectId: 'processo-legislativo',
    term: 'Cláusulas Pétreas',
    definition: 'Limites materiais ao poder constituinte derivado reformador: não será objeto de deliberação PEC tendente a abolir a forma federativa, o voto direto/secreto/universal/periódico, a separação dos Poderes e os direitos e garantias individuais.',
    legalBasis: 'Art. 60, § 4º da CF/88',
  },
  {
    id: 'pl-decreto-legislativo',
    subjectId: 'processo-legislativo',
    term: 'Decreto Legislativo',
    definition: 'Espécie normativa de competência exclusiva do Congresso Nacional, dispensada a sanção ou veto do Presidente da República, utilizada por exemplo para aprovar tratados internacionais ou sustar atos normativos exorbitantes do Executivo.',
    legalBasis: 'Art. 49 e Art. 59, VI da CF/88',
  },
  {
    id: 'pl-iniciativa-popular',
    subjectId: 'processo-legislativo',
    term: 'Iniciativa Popular',
    definition: 'Apresentação à Câmara dos Deputados de projeto de lei subscrito por, no mínimo, 1% do eleitorado nacional, distribuído por pelo menos 5 Estados, com não menos de 0,3% dos eleitores de cada um deles.',
    legalBasis: 'Art. 61, § 2º da CF/88',
  },
  {
    id: 'pl-lei-complementar',
    subjectId: 'processo-legislativo',
    term: 'Lei Complementar',
    definition: 'Espécie normativa reservada às matérias expressamente indicadas pela Constituição Federal e aprovada por quórum qualificado de maioria absoluta dos membros de cada Casa.',
    legalBasis: 'Art. 69 da CF/88',
    cebraspeTip: 'Segundo o STF, não há hierarquia entre Lei Complementar e Lei Ordinária, mas sim divisão material de campos de atuação.',
  },
  {
    id: 'pl-lei-delegada',
    subjectId: 'processo-legislativo',
    term: 'Lei Delegada',
    definition: 'Ato normativo elaborado pelo Presidente da República mediante delegação expressa do Congresso Nacional por meio de resolução, vedada em matérias reservadas à lei complementar, atos exclusivos do Congresso, organização do Judiciário/MP, nacionalidade, cidadania e orçamento.',
    legalBasis: 'Art. 68 da CF/88',
  },
  {
    id: 'pl-medida-provisoria',
    subjectId: 'processo-legislativo',
    term: 'Medida Provisória (MP)',
    definition: 'Ato normativo com força de lei editado pelo Presidente da República em caso de relevância e urgência, com vigência de 60 dias prorrogável uma única vez por igual período, sob pena de perder eficácia desde a edição.',
    legalBasis: 'Art. 62 da CF/88',
    cebraspeTip: 'A votação de MP começa SEMPRE na Câmara dos Deputados, após exame por Comissão Mista; tranca a pauta a partir do 45º dia (apenas para projetos de lei ordinária em matérias passíveis de MP).',
  },
  {
    id: 'pl-pec',
    subjectId: 'processo-legislativo',
    term: 'Proposta de Emenda à Constituição (PEC)',
    definition: 'Proposição que visa alterar o texto constitucional; exige aprovação em dois turnos em cada Casa por 3/5 dos respectivos membros e é promulgada pelas Mesas da Câmara e do Senado, sem sanção ou veto presidencial.',
    legalBasis: 'Art. 60 da CF/88',
  },
  {
    id: 'pl-sancao-tacita',
    subjectId: 'processo-legislativo',
    term: 'Sanção Tácita',
    definition: 'Aprovação presumida do projeto de lei pelo Presidente da República quando transcorre o prazo de 15 dias úteis sem manifestação expressa de sanção ou veto.',
    legalBasis: 'Art. 66, § 3º da CF/88',
  },
  {
    id: 'pl-veto',
    subjectId: 'processo-legislativo',
    term: 'Veto Presidencial',
    definition: 'Discordância expressa, motivada e formal do Presidente da República a projeto de lei (total ou parcial, este apenas abrangendo texto integral de artigo, parágrafo, inciso ou alínea), por inconstitucionalidade (veto jurídico) ou contrariedade ao interesse público (veto político).',
    legalBasis: 'Art. 66, §§ 1º a 6º da CF/88',
    cebraspeTip: 'O veto é apreciado em sessão conjunta do Congresso Nacional no prazo de 30 dias e só pode ser derrubado por maioria absoluta dos Deputados e Senadores.',
  },

  // =========================================================================
  // 04. PROVA DISCURSIVA
  // =========================================================================
  {
    id: 'disc-coesao',
    subjectId: 'discursiva',
    term: 'Coesão Textual',
    definition: 'Articulação gramatical e lexical entre frases e parágrafos por meio de conectivos, pronomes, elipses e substituições, garantindo fluidez e continuidade ao texto discursivo.',
  },
  {
    id: 'disc-coerencia',
    subjectId: 'discursiva',
    term: 'Coerência Textual',
    definition: 'Unidade lógica e semântica do texto, assegurando que argumentos, dados e conclusões não se contradigam e respondam exatamente ao comando da banca.',
  },
  {
    id: 'disc-estudo-caso',
    subjectId: 'discursiva',
    term: 'Estudo de Caso / Questão Técnica',
    definition: 'Formato recorrente no Cebraspe em que o candidato deve resolver uma situação-problema concreta (ex.: crise de imagem legislativa ou tramitação de proposição) respondendo objetivamente a cada quesito do espelho.',
  },
  {
    id: 'disc-espelho',
    subjectId: 'discursiva',
    term: 'Espelho de Correção',
    definition: 'Grade oficial de critérios e quesitos usada pelos examinadores do Cebraspe para pontuar o conteúdo (NC) e descontar eventuais erros gramaticais (NE / TL).',
    cebraspeTip: 'No Cebraspe, a fórmula clássica é NPD = NC − 2 × (NE / TL) ou fator definido no edital: cada quesito do comando deve ter parágrafo próprio claro e rastreável.',
  },
  {
    id: 'disc-macroestrutura',
    subjectId: 'discursiva',
    term: 'Macroestrutura Textual',
    definition: 'Avaliação da adequação ao tema, progressão textual, desenvolvimento completo de cada aspecto solicitado no enunciado e clareza argumentativa.',
  },
  {
    id: 'disc-microestrutura',
    subjectId: 'discursiva',
    term: 'Microestrutura Textual',
    definition: 'Avaliação dos aspectos formais da língua portuguesa na redação: grafia, acentuação, pontuação, concordância, regência, crase e propriedade vocabular.',
  },
  {
    id: 'disc-nota-oficial',
    subjectId: 'discursiva',
    term: 'Nota Oficial / Nota de Esclarecimento',
    definition: 'Gênero institucional de comunicação pública utilizado para posicionar um órgão diante de fatos relevantes ou crises, exigindo impessoalidade, objetividade, transparência e dados verificáveis.',
  },
  {
    id: 'disc-topico-frasal',
    subjectId: 'discursiva',
    term: 'Tópico Frasal',
    definition: 'Frase inicial do parágrafo que sintetiza a ideia central a ser desenvolvida, facilitando a leitura rápida do corretor na busca pelos itens do espelho.',
  },

  // =========================================================================
  // 05. DIREITO CONSTITUCIONAL
  // =========================================================================
  {
    id: 'dc-acao-popular',
    subjectId: 'direito-constitucional',
    term: 'Ação Popular',
    definition: 'Remédio constitucional que permite a qualquer cidadão (eleitor em pleno gozo dos direitos políticos) pleitear a anulação de ato lesivo ao patrimônio público, à moralidade administrativa, ao meio ambiente e ao patrimônio histórico e cultural.',
    legalBasis: 'Art. 5º, LXXIII da CF/88',
  },
  {
    id: 'dc-controle-concentrado',
    subjectId: 'direito-constitucional',
    term: 'Controle Concentrado de Constitucionalidade',
    definition: 'Fiscalização abstrata de leis e atos normativos realizada diretamente pelo STF por meio de ADI, ADC, ADPF e ADO, em regra com efeitos erga omnes e vinculantes.',
    legalBasis: 'Art. 102, I, "a" e § 2º da CF/88',
  },
  {
    id: 'dc-cpi',
    subjectId: 'direito-constitucional',
    term: 'Comissão Parlamentar de Inquérito (CPI)',
    definition: 'Comissão temporária com poderes de investigação próprios das autoridades judiciais (salvo reserva de jurisdição, como busca domiciliar, interceptação telefônica e prisão cautelar), criada mediante requerimento de 1/3 dos membros da Casa para apurar fato determinado por prazo certo.',
    legalBasis: 'Art. 58, § 3º da CF/88',
    cebraspeTip: 'CPI pode quebrar sigilo bancário, fiscal e telefônico (registros de ligações), mas NÃO pode decretar interceptação telefônica (grampo) nem busca e apreensão domiciliar.',
  },
  {
    id: 'dc-direito-resposta',
    subjectId: 'direito-constitucional',
    term: 'Direito de Resposta',
    definition: 'Garantia fundamental assegurada proporcionalmente ao agravo, além da indenização por dano material, moral ou à imagem.',
    legalBasis: 'Art. 5º, V da CF/88',
  },
  {
    id: 'dc-habeas-data',
    subjectId: 'direito-constitucional',
    term: 'Habeas Data',
    definition: 'Ação constitucional gratuita destinada a assegurar o conhecimento de informações relativas à pessoa do impetrante constantes de registros ou bancos de dados governamentais ou de caráter público, ou para retificação de dados.',
    legalBasis: 'Art. 5º, LXXII da CF/88',
    cebraspeTip: 'Não serve para pedir acesso a informações de interesse coletivo ou de terceiros (para isso cabe Mandado de Segurança + LAI).',
  },
  {
    id: 'dc-imunidade-parlamentar',
    subjectId: 'direito-constitucional',
    term: 'Imunidade Parlamentar (Material e Formal)',
    definition: 'A imunidade material (inviolabilidade) protege opiniões, palavras e votos no exercício do mandato; a formal refere-se à prisão (só em flagrante de crime inafiançável) e ao processo (possibilidade de sustação por partido na Casa).',
    legalBasis: 'Art. 53 da CF/88',
  },
  {
    id: 'dc-liberdade-imprensa',
    subjectId: 'direito-constitucional',
    term: 'Liberdade de Expressão e Sigilo da Fonte',
    definition: 'É livre a manifestação do pensamento (vedado o anonimato) e assegurado o acesso à informação, resguardado o sigilo da fonte quando necessário ao exercício profissional jornalístico.',
    legalBasis: 'Art. 5º, IV, IX e XIV; Art. 220 da CF/88',
  },
  {
    id: 'dc-mandado-seguranca',
    subjectId: 'direito-constitucional',
    term: 'Mandado de Segurança',
    definition: 'Remédio constitucional para proteger direito líquido e certo (comprovado de plano por prova pré-constituída), não amparado por habeas corpus ou habeas data, contra ilegalidade ou abuso de poder de autoridade pública.',
    legalBasis: 'Art. 5º, LXIX e LXX da CF/88',
  },
  {
    id: 'dc-reserva-jurisdicao',
    subjectId: 'direito-constitucional',
    term: 'Reserva de Jurisdição',
    definition: 'Princípio segundo o qual certas restrições a direitos fundamentais — como interceptação telefônica, busca domiciliar e prisão (salvo flagrante) — só podem ser determinadas por ordem judicial fundamentada.',
  },
  {
    id: 'dc-sigilo-fonte',
    subjectId: 'direito-constitucional',
    term: 'Sigilo da Fonte',
    definition: 'Prerrogativa constitucional do jornalista de não revelar a identidade de quem lhe forneceu informação de interesse público, não se confundindo com anonimato.',
    legalBasis: 'Art. 5º, XIV da CF/88',
  },

  // =========================================================================
  // 06. REGIMENTO COMUM DO CONGRESSO NACIONAL (RCCN)
  // =========================================================================
  {
    id: 'rc-cmo',
    subjectId: 'regimento-comum',
    term: 'Comissão Mista de Planos, Orçamentos Públicos e Fiscalização (CMO)',
    definition: 'Comissão permanente mista do Congresso Nacional encarregada de examinar e emitir parecer sobre o PPA, a LDO, a LOA, créditos adicionais e as contas anuais do Presidente da República.',
    legalBasis: 'Art. 166, § 1º da CF/88 e Resolução nº 1/2006-CN',
  },
  {
    id: 'rc-cpmi',
    subjectId: 'regimento-comum',
    term: 'CPMI (Comissão Parlamentar Mista de Inquérito)',
    definition: 'Comissão de inquérito composta por número igual de Deputados e Senadores, criada por requerimento conjunto de 1/3 dos membros da Câmara e 1/3 dos membros do Senado.',
    legalBasis: 'Art. 21 do RCCN e Art. 58, § 3º da CF/88',
  },
  {
    id: 'rc-mesa-congresso',
    subjectId: 'regimento-comum',
    term: 'Mesa do Congresso Nacional',
    definition: 'Órgão de direção das sessões conjuntas, presidido pelo Presidente do Senado Federal, com os demais cargos exercidos alternadamente pelos ocupantes de cargos equivalentes na Câmara e no Senado.',
    legalBasis: 'Art. 57, § 5º da CF/88',
    cebraspeTip: 'Atenção clássica: quem preside o Congresso Nacional é o Presidente do Senado Federal (e o 1º Vice-Presidente do Congresso é o 1º Vice-Presidente da Câmara).',
  },
  {
    id: 'rc-quorum-sessao-conjunta',
    subjectId: 'regimento-comum',
    term: 'Quórum de Abertura da Sessão Conjunta',
    definition: 'A sessão conjunta somente será aberta com a presença mínima de 1/6 (um sexto) da composição de cada Casa do Congresso Nacional.',
    legalBasis: 'Art. 28 do RCCN',
  },
  {
    id: 'rc-sessao-conjunta',
    subjectId: 'regimento-comum',
    term: 'Sessão Conjunta do Congresso Nacional',
    definition: 'Reunião simultânea de Deputados Federais e Senadores para deliberar sobre matérias previstas na Constituição, como apreciação de vetos, leis orçamentárias, inauguração da sessão legislativa e elaboração do Regimento Comum.',
    legalBasis: 'Art. 57, § 3º da CF/88',
  },
  {
    id: 'rc-sessao-legislativa',
    subjectId: 'regimento-comum',
    term: 'Sessão Legislativa Ordinária',
    definition: 'Período anual de funcionamento do Congresso Nacional, de 2 de fevereiro a 17 de julho e de 1º de agosto a 22 de dezembro (não se interrompe em julho sem aprovação da LDO).',
    legalBasis: 'Art. 57 da CF/88',
    cebraspeTip: 'Não confundir Legislatura (4 anos) com Sessão Legislativa (1 ano) ou Período Legislativo (semestre).',
  },
  {
    id: 'rc-veto-apreciacao',
    subjectId: 'regimento-comum',
    term: 'Votação de Veto em Sessão Conjunta',
    definition: 'Os votos de Deputados e Senadores são computados separadamente; para rejeitar o veto, é exigida maioria absoluta em ambas as Casas (257 Deputados e 41 Senadores).',
    legalBasis: 'Art. 66, § 4º da CF/88 e Art. 43 do RCCN',
  },

  // =========================================================================
  // 07. LÍNGUA PORTUGUESA
  // =========================================================================
  {
    id: 'lp-anafora',
    subjectId: 'lingua-portuguesa',
    term: 'Anáfora e Catáfora',
    definition: 'Mecanismos de coesão referencial: anáfora retoma termo já citado anteriormente no texto ("esse/isso"); catáfora antecipa termo que ainda será mencionado ("este/isto").',
  },
  {
    id: 'lp-aposto',
    subjectId: 'lingua-portuguesa',
    term: 'Aposto Explicativo e Restritivo',
    definition: 'Termo acessório que explica ou especifica outro substantivo: o explicativo vem isolado por vírgulas, travessões ou parênteses; o restritivo (especificativo) liga-se diretamente sem vírgula.',
    cebraspeTip: 'O Cebraspe frequentemente pergunta se a retirada das vírgulas de um aposto explicativo altera o sentido ou mantém a correção gramatical.',
  },
  {
    id: 'lp-concordancia-verbal',
    subjectId: 'lingua-portuguesa',
    term: 'Concordância com Partícula "SE"',
    definition: 'Com verbo transitivo direto (VTD) + "se" (pronome apassivador), o verbo concorda com o sujeito paciente ("Alugam-se casas"). Com VTI/VI + "se" (índice de indeterminação), o verbo fica obrigatoriamente na 3ª pessoa do singular ("Precisa-se de técnicos").',
  },
  {
    id: 'lp-crase',
    subjectId: 'lingua-portuguesa',
    term: 'Crase (Sinal Indicativo)',
    definition: 'Fusão da preposição "a" com o artigo definido feminino "a(s)" ou com o "a" inicial dos pronomes demonstrativos aquele(s), aquela(s), aquilo. É facultativa antes de pronome possessivo feminino singular, nome próprio feminino e após "até".',
    cebraspeTip: 'Nunca ocorre crase antes de verbo, palavra masculina (salvo "à moda de" implícita) ou "a" no singular seguido de palavra feminina no plural.',
  },
  {
    id: 'lp-inferencia',
    subjectId: 'lingua-portuguesa',
    term: 'Inferência vs. Extrapolação',
    definition: 'Inferir é deduzir informação implícita respaldada por pistas concretas do texto; extrapolar é ir além do que o texto autoriza (erro clássico em itens de interpretação do Cebraspe).',
  },
  {
    id: 'lp-oracao-adjetiva',
    subjectId: 'lingua-portuguesa',
    term: 'Oração Subordinada Adjetiva (Restritiva x Explicativa)',
    definition: 'A restritiva (sem vírgula) delimita uma parte do conjunto; a explicativa (com vírgula) atribui característica a todo o conjunto. Inserir ou retirar vírgulas altera o sentido original do período!',
  },
  {
    id: 'lp-proclise',
    subjectId: 'lingua-portuguesa',
    term: 'Próclise, Ênclise e Mesóclise',
    definition: 'Regras de colocação pronominal: palavras atrativas (negação, advérbios sem pausa, pronomes relativos/indefinidos, conjunções subordinativas) exigem próclise; não se inicia período com pronome oblíquo átono.',
  },
  {
    id: 'lp-reescritura',
    subjectId: 'lingua-portuguesa',
    term: 'Reescritura de Frases',
    definition: 'Questão típica do Cebraspe que avalia dois critérios cumulativos: (1) manutenção da correção gramatical e (2) preservação do sentido original do texto.',
  },
  {
    id: 'lp-regencia',
    subjectId: 'lingua-portuguesa',
    term: 'Regência Verbal',
    definition: 'Relação de dependência entre o verbo e seus complementos: ex. "assistir" no sentido de ver/presenciar exige preposição "a" (VTI), enquanto no sentido de ajudar é VTD; "visar" (objetivar) exige preposição "a".',
  },

  // =========================================================================
  // 08. DIREITO ADMINISTRATIVO
  // =========================================================================
  {
    id: 'da-anulacao-revogacao',
    subjectId: 'direito-administrativo',
    term: 'Anulação vs. Revogação do Ato Administrativo',
    definition: 'Anulação decorre de ilegalidade (efeitos ex tunc, pode ser feita pela Administração ou Judiciário); revogação decorre de conveniência e oportunidade sobre ato válido e discricionário (efeitos ex nunc, exclusiva da Administração).',
    legalBasis: 'Súmula 473 do STF e Art. 53 da Lei nº 9.784/1999',
  },
  {
    id: 'da-atributos-ato',
    subjectId: 'direito-administrativo',
    term: 'Atributos do Ato Administrativo (PATI)',
    definition: 'Presunção de legitimidade/veracidade, Autoexecutoriedade, Tipicidade e Imperatividade. Nem todo ato possui imperatividade ou autoexecutoriedade (ex.: certidões e autorizações).',
  },
  {
    id: 'da-autotutela',
    subjectId: 'direito-administrativo',
    term: 'Autotutela Administrativa',
    definition: 'Poder-dever da Administração Pública de rever seus próprios atos, anulando os ilegais e revogando os inconvenientes ou inoportunos, respeitados os direitos adquiridos.',
    legalBasis: 'Súmulas 346 e 473 do STF',
  },
  {
    id: 'da-desconcentracao',
    subjectId: 'direito-administrativo',
    term: 'Desconcentração vs. Descentralização',
    definition: 'Desconcentração é a distribuição interna de competências dentro da mesma pessoa jurídica (cria órgãos, com hierarquia). Descentralização transfere atribuições a outra pessoa jurídica (autarquias, fundações, EP, SEM ou concessionárias, com vinculação/controle finalístico, sem hierarquia).',
    cebraspeTip: 'Macete clássico: desCOncentração cria Órgãos; desCEEntralização cria Entidades.',
  },
  {
    id: 'da-improbidade',
    subjectId: 'direito-administrativo',
    term: 'Improbidade Administrativa (Lei 8.429/1992)',
    definition: 'Ato ilícito praticado por agente público ou terceiro que importa enriquecimento ilícito, prejuízo ao erário ou violação aos princípios da Administração; após a Lei nº 14.230/2021, exige comprovação de DOLO específico.',
    legalBasis: 'Lei nº 8.429/1992 (redação da Lei nº 14.230/2021)',
    cebraspeTip: 'Não existe mais improbidade administrativa na modalidade culposa!',
  },
  {
    id: 'da-lai',
    subjectId: 'direito-administrativo',
    term: 'Lei de Acesso à Informação (LAI)',
    definition: 'Lei nº 12.527/2011 que estabelece a publicidade como preceito geral e o sigilo como exceção, prevendo transparência ativa, transparência passiva (prazo de 20 dias + 10) e prazos máximos de sigilo (Ultrassecreta 25 anos, Secreta 15 anos, Reservada 5 anos).',
    legalBasis: 'Lei nº 12.527/2011',
  },
  {
    id: 'da-limpe',
    subjectId: 'direito-administrativo',
    term: 'Princípios Expressos (LIMPE)',
    definition: 'Legalidade, Impessoalidade, Moralidade, Publicidade e Eficiência — princípios constitucionais expressos que regem toda a Administração Pública direta e indireta.',
    legalBasis: 'Art. 37, caput da CF/88',
  },
  {
    id: 'da-pad',
    subjectId: 'direito-administrativo',
    term: 'Processo Administrativo Disciplinar (PAD)',
    definition: 'Instrumento previsto na Lei nº 8.112/1990 para apurar responsabilidade de servidor por infração praticada no exercício de suas atribuições, observados o contraditório e a ampla defesa (fases: instauração, inquérito administrativo e julgamento).',
    legalBasis: 'Art. 143 a 182 da Lei nº 8.112/1990',
  },
  {
    id: 'da-poder-policia',
    subjectId: 'direito-administrativo',
    term: 'Poder de Polícia',
    definition: 'Atividade da Administração Pública que limita ou disciplina direito, interesse ou liberdade em razão do interesse público (atributos: discricionariedade, autoexecutoriedade e coercibilidade).',
    legalBasis: 'Art. 78 do CTN',
  },
  {
    id: 'da-responsabilidade-objetiva',
    subjectId: 'direito-administrativo',
    term: 'Responsabilidade Civil Objetiva do Estado',
    definition: 'As pessoas jurídicas de direito público e as de direito privado prestadoras de serviços públicos respondem pelos danos que seus agentes causarem a terceiros (teoria do risco administrativo), assegurado o direito de regresso em caso de dolo ou culpa.',
    legalBasis: 'Art. 37, § 6º da CF/88',
  },

  // =========================================================================
  // 09. ADMINISTRAÇÃO PÚBLICA
  // =========================================================================
  {
    id: 'ap-accountability',
    subjectId: 'administracao-publica',
    term: 'Accountability (Vertical, Horizontal e Societal)',
    definition: 'Dever dos governantes e gestores públicos de prestar contas e responsabilizar-se por seus atos. Vertical ocorre via eleições; horizontal ocorre por controles entre Poderes/órgãos (TCU, MP, Legislativo); societal ocorre via imprensa e sociedade civil.',
  },
  {
    id: 'ap-bsc',
    subjectId: 'administracao-publica',
    term: 'Balanced Scorecard (BSC)',
    definition: 'Metodologia de gestão estratégica criada por Kaplan e Norton que traduz a estratégia em objetivos e indicadores equilibrados sob quatro perspectivas: Financeira (ou Orçamentária), Clientes/Cidadãos, Processos Internos e Aprendizado e Crescimento.',
  },
  {
    id: 'ap-burocracia',
    subjectId: 'administracao-publica',
    term: 'Administração Burocrática',
    definition: 'Modelo concebido por Max Weber e implantado no Brasil nos anos 1930 (DASP) para combater o patrimonialismo, baseado em formalismo, impessoalidade, hierarquia, meritocracia e controle a priori de procedimentos.',
  },
  {
    id: 'ap-eficacia-eficiencia',
    subjectId: 'administracao-publica',
    term: 'Eficiência, Eficácia e Efetividade',
    definition: 'Eficiência foca nos meios/recursos (fazer certo com menor custo); Eficácia foca nos resultados/metas (alcançar o objetivo planejado); Efetividade foca no impacto real e duradouro gerado na sociedade.',
    cebraspeTip: 'Trio recordista de cobrança: Eficiência = processo/custo; Eficácia = meta cumprida; Efetividade = transformação social.',
  },
  {
    id: 'ap-gerencialismo',
    subjectId: 'administracao-publica',
    term: 'Administração Gerencial (PDRAE/1995)',
    definition: 'Modelo orientado ao cidadão-usuário e ao controle a posteriori de resultados, com descentralização, flexibilização administrativa e foco em eficiência (Reforma Bresser-Pereira / EC nº 19/1998).',
  },
  {
    id: 'ap-governanca',
    subjectId: 'administracao-publica',
    term: 'Governança vs. Governabilidade',
    definition: 'Governabilidade refere-se às condições políticas e de legitimidade para governar (apoio popular e parlamentar); Governança refere-se à capacidade técnica, financeira e gerencial do Estado de implementar políticas públicas.',
  },
  {
    id: 'ap-ldo-loa-ppa',
    subjectId: 'administracao-publica',
    term: 'PPA, LDO e LOA (Ciclo Orçamentário)',
    definition: 'PPA define diretrizes, objetivos e metas para 4 anos; LDO estabelece metas e prioridades anuais e orienta a LOA; LOA estima receitas e fixa despesas para o exercício financeiro de 1 ano.',
    legalBasis: 'Art. 165 da CF/88',
  },
  {
    id: 'ap-pdca',
    subjectId: 'administracao-publica',
    term: 'Ciclo PDCA',
    definition: 'Ferramenta de melhoria contínua composta por quatro etapas cíclicas: Plan (Planejar), Do (Executar), Check (Verificar) e Act (Agir corretivamente/padronizar).',
  },
  {
    id: 'ap-swot',
    subjectId: 'administracao-publica',
    term: 'Matriz SWOT (FOFA)',
    definition: 'Ferramenta de diagnóstico estratégico que analisa o ambiente interno (Forças e Fraquezas — controláveis) e o ambiente externo (Oportunidades e Ameaças — incontroláveis).',
  },

  // =========================================================================
  // 10. CIÊNCIA POLÍTICA
  // =========================================================================
  {
    id: 'cp-checks-balances',
    subjectId: 'ciencia-politica',
    term: 'Freios e Contrapesos (Checks and Balances)',
    definition: 'Mecanismo institucional de controle recíproco entre Executivo, Legislativo e Judiciário destinado a evitar a concentração tirânica de poder (Montesquieu / O Federalista).',
  },
  {
    id: 'cp-coalizao',
    subjectId: 'ciencia-politica',
    term: 'Presidencialismo de Coalizão',
    definition: 'Conceito cunhado por Sérgio Abranches para descrever o funcionamento do sistema político brasileiro, que combina presidencialismo forte, federalismo, sistema eleitoral proporcional de lista aberta e multipartidarismo fragmentado, exigindo coalizões legislativas para governar.',
  },
  {
    id: 'cp-democracia-deliberativa',
    subjectId: 'ciencia-politica',
    term: 'Democracia Deliberativa',
    definition: 'Concepção teórica (associada a Jürgen Habermas) em que a legitimidade das decisões políticas decorre do debate público racional, inclusivo e transparente na esfera pública, para além do mero voto.',
  },
  {
    id: 'cp-esfera-publica',
    subjectId: 'ciencia-politica',
    term: 'Esfera Pública',
    definition: 'Espaço social intermediário entre o Estado e a sociedade civil onde cidadãos debatem livremente assuntos de interesse coletivo e formam a opinião pública (Habermas).',
  },
  {
    id: 'cp-parlamentarismo',
    subjectId: 'ciencia-politica',
    term: 'Parlamentarismo vs. Presidencialismo',
    definition: 'No parlamentarismo há separação entre Chefe de Estado e Chefe de Governo (Primeiro-Ministro), dependente da confiança da maioria parlamentar; no presidencialismo, o Presidente acumula ambas as chefias com mandato fixo.',
  },
  {
    id: 'cp-poliarquia',
    subjectId: 'ciencia-politica',
    term: 'Poliarquia',
    definition: 'Conceito formulado por Robert Dahl para designar as democracias reais contemporâneas caracterizadas por alto grau de contestação pública (competição política) e alta inclusão/participação eleitoral.',
  },
  {
    id: 'cp-sistema-proporcional',
    subjectId: 'ciencia-politica',
    term: 'Sistema Eleitoral Proporcional',
    definition: 'Sistema adotado no Brasil para Deputados Federais, Estaduais, Distritais e Vereadores, no qual as cadeiras são distribuídas conforme o quociente eleitoral e partidário (garantindo representação às minorias).',
    cebraspeTip: 'Senadores, Presidente, Governadores e Prefeitos são eleitos pelo sistema MAJORITÁRIO.',
  },

  // =========================================================================
  // 11. TECNOLOGIA DA INFORMAÇÃO E ANÁLISE DE DADOS
  // =========================================================================
  {
    id: 'ti-api',
    subjectId: 'ti-dados',
    term: 'API (Application Programming Interface)',
    definition: 'Conjunto de protocolos e padrões que permite a comunicação e troca estruturada de dados entre diferentes sistemas (como a API de Dados Abertos da Câmara dos Deputados em JSON/XML).',
  },
  {
    id: 'ti-big-data',
    subjectId: 'ti-dados',
    term: 'Big Data (5 Vs)',
    definition: 'Processamento de grandes massas de dados caracterizadas por Volume, Velocidade, Variedade, Veracidade e Valor, permitindo análises descritivas, preditivas e prescritivas.',
  },
  {
    id: 'ti-bi',
    subjectId: 'ti-dados',
    term: 'Business Intelligence (BI)',
    definition: 'Conjunto de processos, arquiteturas e ferramentas (como ETL, Data Warehouse e painéis analíticos) que transformam dados brutos em informações acionáveis para tomada de decisão.',
  },
  {
    id: 'ti-dados-abertos',
    subjectId: 'ti-dados',
    term: 'Dados Abertos Governamentais',
    definition: 'Dados públicos disponibilizados em formatos legíveis por máquina, não proprietários (CSV, JSON, XML), gratuitos e sem restrições de reutilização, fortalecendo transparência e jornalismo de dados.',
  },
  {
    id: 'ti-etl',
    subjectId: 'ti-dados',
    term: 'ETL (Extract, Transform, Load)',
    definition: 'Fluxo de integração de dados que extrai informações de múltiplas fontes, limpa/padroniza/transforma os registros e os carrega em um repositório analítico (Data Warehouse).',
  },
  {
    id: 'ti-lgpd',
    subjectId: 'ti-dados',
    term: 'LGPD (Lei Geral de Proteção de Dados)',
    definition: 'Lei nº 13.709/2018 que regula o tratamento de dados pessoais por pessoas físicas, jurídicas e poder público, estabelecendo bases legais, direitos do titular e proteção reforçada a dados pessoais sensíveis.',
    legalBasis: 'Lei nº 13.709/2018',
    cebraspeTip: 'Atenção: a LGPD NÃO se aplica ao tratamento de dados realizado para fins exclusivamente jornalísticos e artísticos (Art. 4º, II, "a").',
  },
  {
    id: 'ti-phishing',
    subjectId: 'ti-dados',
    term: 'Phishing e Engenharia Social',
    definition: 'Técnicas de fraude digital baseadas na manipulação psicológica do usuário (e-mails, mensagens ou sites falsos) para obter credenciais, dados bancários ou acesso indevido a sistemas.',
  },
  {
    id: 'ti-seguranca-cid',
    subjectId: 'ti-dados',
    term: 'Tríade da Segurança da Informação (CID)',
    definition: 'Confidencialidade (acesso apenas a autorizados), Integridade (dados intactos e não alterados indevidamente) e Disponibilidade (acesso garantido quando necessário), complementados por Autenticidade e Não Repúdio.',
  },
  {
    id: 'ti-seo',
    subjectId: 'ti-dados',
    term: 'SEO (Search Engine Optimization)',
    definition: 'Conjunto de técnicas editoriais e técnicas aplicadas a portais e matérias jornalísticas digitais para melhorar o ranqueamento orgânico em mecanismos de busca.',
  },

  // =========================================================================
  // 12. LÍNGUA INGLESA
  // =========================================================================
  {
    id: 'en-cognates',
    subjectId: 'lingua-inglesa',
    term: 'False Cognates (Falsos Cognatos)',
    definition: 'Palavras em inglês parecidas com o português, mas com significado diferente: ex. "actually" (na verdade), "pretend" (fingir), "push" (empurrar), "eventually" (finalmente), "policy" (política pública/diretriz).',
    cebraspeTip: 'Clássico do Cebraspe: "policy" (política pública/norma) x "politics" (atividade política); "bill" (projeto de lei) x "act" (lei promulgada).',
  },
  {
    id: 'en-discourse-markers',
    subjectId: 'lingua-inglesa',
    term: 'Linking Words (Conectivos)',
    definition: 'Marcadores discursivos cruciais na interpretação: contraste ("however", "although", "whereas", "despite", "yet"), conclusão ("therefore", "thus", "hence"), adição ("moreover", "furthermore") e causa ("since", "due to").',
  },
  {
    id: 'en-bill-law',
    subjectId: 'lingua-inglesa',
    term: 'Bill / Act / Lawmakers (Vocabulário Legislativo)',
    definition: 'Termos recorrentes em provas legislativas: "bill" (projeto de lei), "act/statute" (lei sancionada), "lawmakers/MPs" (parlamentares), "lower house" (Câmara), "upper house" (Senado), "amendment" (emenda).',
  },
  {
    id: 'en-modal-verbs',
    subjectId: 'lingua-inglesa',
    term: 'Modal Verbs (Must, Should, May, Might)',
    definition: 'Verbos auxiliares que expressam grau de obrigação, possibilidade ou permissão. "Must" indica obrigação forte ou dedução lógica; "should" conselho/recomendação; "may/might" possibilidade.',
    cebraspeTip: 'O Cebraspe adora testar se "must" ou "should" pode ser substituído por "may" — quase sempre ERRADO, pois altera o grau de obrigatoriedade!',
  },
  {
    id: 'en-phrasal-verbs',
    subjectId: 'lingua-inglesa',
    term: 'Phrasal Verbs',
    definition: 'Verbos combinados com preposição ou advérbio cujo sentido muda: ex. "carry out" (executar/realizar), "put off" (adiar), "bring about" (provocar/causar), "call off" (cancelar), "turn down" (recusar).',
  },
  {
    id: 'en-skimming',
    subjectId: 'lingua-inglesa',
    term: 'Skimming e Scanning',
    definition: 'Estratégias de leitura instrumental: skimming é a leitura rápida para captar a ideia geral do texto; scanning é a varredura direcionada para localizar um dado, data, nome ou termo específico.',
  },
];

export const PT_ALPHABET = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
] as const;

export function normalizeTextForSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function getInitialLetter(term: string): string {
  const normalized = term
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
  const match = normalized.match(/[A-Z]/);
  return match ? match[0] : '#';
}

/**
 * Merges curated Cebraspe glossary terms with any terms extracted inside lessons,
 * deduplicating by normalized term per subject and sorting strictly A–Z (pt-BR).
 */
export function buildMergedDictionaryForSubject(
  subjectId: string,
  lessons: Lesson[]
): DictionaryEntry[] {
  const map = new Map<string, DictionaryEntry>();

  for (const entry of CURATED_TERMS_DICTIONARY) {
    if (entry.subjectId !== subjectId) continue;
    const key = normalizeTextForSearch(entry.term);
    map.set(key, { ...entry, source: 'base' });
  }

  for (const lesson of lessons) {
    if (lesson.subjectId !== subjectId || !lesson.glossary?.length) continue;
    for (const g of lesson.glossary as GlossaryTerm[]) {
      if (!g.term?.trim() || !g.definition?.trim()) continue;
      const key = normalizeTextForSearch(g.term);
      if (!map.has(key)) {
        map.set(key, {
          id: `lesson-term-${lesson.id}-${key.slice(0, 24)}`,
          subjectId,
          term: g.term.trim(),
          definition: g.definition.trim(),
          source: 'aula',
        });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    a.term.localeCompare(b.term, 'pt-BR', { sensitivity: 'base' })
  );
}

export function getDictionaryCountBySubject(lessons: Lesson[]): Record<string, number> {
  const counts: Record<string, number> = {};
  const seenPerSubject: Record<string, Set<string>> = {};

  for (const entry of CURATED_TERMS_DICTIONARY) {
    if (!seenPerSubject[entry.subjectId]) {
      seenPerSubject[entry.subjectId] = new Set();
    }
    seenPerSubject[entry.subjectId].add(normalizeTextForSearch(entry.term));
  }

  for (const lesson of lessons) {
    if (!lesson.glossary?.length) continue;
    if (!seenPerSubject[lesson.subjectId]) {
      seenPerSubject[lesson.subjectId] = new Set();
    }
    for (const g of lesson.glossary) {
      if (g.term?.trim()) {
        seenPerSubject[lesson.subjectId].add(normalizeTextForSearch(g.term));
      }
    }
  }

  for (const [subjectId, set] of Object.entries(seenPerSubject)) {
    counts[subjectId] = set.size;
  }
  return counts;
}
