import type { ComparativeTable, CebraspeAnswer } from '../types/study';

export interface EnrichedComparativeTable extends ComparativeTable {
  keywords?: string[];
  cebraspeTrap: string;
}

export interface WorkedCebraspeExample {
  id: string;
  subjectId: string;
  topicLabel: string;
  keywords?: string[];
  statement: string;
  answer: CebraspeAnswer;
  stepByStep: string[];
  trapAlert: string;
  legalBasis: string;
}

export const SUBJECT_COMPARATIVE_TABLES: Record<string, EnrichedComparativeTable[]> = {
  'regimento-interno': [
    {
      title: 'Quadro Comparativo · Regimento Interno (RICD) × Regimento Comum (RCCN)',
      keywords: ['regimento', 'comum', 'sessao', 'congresso', 'veto', 'mesa'],
      headers: ['Critério', 'Regimento Interno da Câmara (RICD)', 'Regimento Comum do Congresso (RCCN)'],
      rows: [
        ['Onde se aplica', 'Exclusivamente na Câmara dos Deputados (Resolução nº 17/1989)', 'Sessões conjuntas do Congresso Nacional (Câmara + Senado · Res. nº 1/1970-CN)'],
        ['Presidência da Mesa', 'Presidente da Câmara dos Deputados', 'Presidente do Senado Federal (Art. 57, § 5º, CF/88)'],
        ['Matérias típicas', 'Tramitação interna de PLs, comissões da Câmara, poder conclusivo, requerimentos internos', 'Apreciação de veto presidencial, leis orçamentárias (PPA/LDO/LOA), inauguração de sessão legislativa'],
        ['Votação bicameral', 'Cada Casa vota separadamente; não há sessão conjunta para PL comum', 'Deputados e Senadores reúnem-se juntos, mas votam separadamente (regra do bicameralismo)'],
        ['Subsidiariedade', 'Regimento da Câmara aplica-se à sua rotina própria', 'Nos casos omissos do RCCN, aplicam-se subsidiariamente o RISF e, depois, o RICD'],
      ],
      cebraspeTrap:
        'A banca troca frequentemente quem preside a Mesa do Congresso (é o Presidente do Senado, nunca o da Câmara) e afirma que o RICD rege a apreciação de vetos (errado: veto é em sessão conjunta sob o RCCN).',
    },
    {
      title: 'Quadro Comparativo · Regimes de Tramitação no RICD',
      keywords: ['urgencia', 'prioridade', 'ordinaria', 'tramitacao', 'comissao', 'conclusivo'],
      headers: ['Regime', 'Dispensa exigências regimentais?', 'Prazo nas Comissões', 'Exemplos clássicos'],
      rows: [
        ['Urgência (Art. 151–155)', 'Sim — dispensa interstícios e formalidades (exceto publicação, parecer e quórum)', 'Prazos reduzidos; urgência urgentíssima (Art. 155) pode ir direto ao Plenário', 'Matéria de relevante e inadiável interesse nacional; requerimento de maioria absoluta ou líderes'],
        ['Prioridade (Art. 151, II)', 'Não dispensa exigências; apenas fura a fila sobre o rito ordinário', '10 sessões para parecer (com prorrogação restrita)', 'Projetos do Executivo, Judiciário, MPU, Mesa Diretora ou leis complementares'],
        ['Ordinária (Art. 151, III)', 'Não — segue todas as etapas e prazos normais', '40 sessões (regra geral nas comissões)', 'Projetos de lei ordinária de iniciativa parlamentar sem requerimento especial'],
      ],
      cebraspeTrap:
        'A urgência NUNCA dispensa: (1) publicação e distribuição em avulsos, (2) pareceres das comissões (ainda que orais em Plenário) e (3) quórum constitucional de deliberação!',
    },
  ],
  'regimento-comum': [
    {
      title: 'Quadro Comparativo · Regimento Interno (RICD) × Regimento Comum (RCCN)',
      keywords: ['regimento', 'comum', 'congresso', 'veto', 'sessao'],
      headers: ['Aspecto', 'Regimento Comum (RCCN)', 'Regimento Interno da Câmara (RICD)'],
      rows: [
        ['Ato normativo', 'Resolução nº 1/1970-CN (Congresso Nacional)', 'Resolução nº 17/1989 (Câmara dos Deputados)'],
        ['Quem preside', 'Presidente do Senado Federal', 'Presidente da Câmara dos Deputados'],
        ['Apreciação de veto', 'Sessão conjunta · 30 dias · votação aberta · maioria absoluta', 'Não se vota veto isoladamente apenas na Câmara'],
        ['Abertura da Sessão', 'Exige presença mínima de 1/6 de cada Casa (salvo regras específicas)', 'Regras próprias de quórum de abertura da Câmara (Art. 79 RICD)'],
        ['Ordem de votação', 'Em sessão conjunta, vota primeiro a Câmara; rejeitada na Câmara, não passa ao Senado', 'Deliberação interna exclusiva dos Deputados Federais'],
      ],
      cebraspeTrap:
        'Cuidado clássico: na sessão conjunta do Congresso Nacional, a Câmara dos Deputados vota primeiro; se rejeitar a matéria (ou mantiver o veto por falta de maioria absoluta), encerra-se ali sem necessidade de computar votos do Senado.',
    },
  ],
  'comunicacao-jornalismo': [
    {
      title: 'Quadro Comparativo · Comunicação Pública × Governamental × Propaganda',
      keywords: ['publica', 'governamental', 'propaganda', 'secom', 'institucional', 'etica'],
      headers: ['Critério', 'Comunicação Pública', 'Comunicação Governamental', 'Propaganda Política / Publicidade'],
      rows: [
        ['Foco central', 'O cidadão e o interesse coletivo', 'A agenda e realizações do governo/gestão atual', 'Persuasão, adesão ideológica ou promoção pessoal/partidária'],
        ['Pluralidade de vozes', 'Obrigatória (maioria, oposição, sociedade civil e especialistas)', 'Limitada ao ponto de vista do gestor público', 'Unilateral e persuasiva'],
        ['Base constitucional', 'Art. 37, § 1º (caráter educativo, informativo e orientação social) + Art. 220', 'Deve respeitar o Art. 37, § 1º, mas sofre tensão com a agenda de gestão', 'Vedada promoção pessoal com recursos públicos (improbidade)'],
        ['Exemplo na Câmara', 'TV, Rádio e Agência Câmara cobrindo debates com governo e oposição', 'Campanha de divulgação de programas de um ministério', 'Peça exaltando nome, símbolo ou imagem de autoridade (proibido)'],
      ],
      cebraspeTrap:
        'A banca costuma afirmar que "comunicação pública é sinônimo de comunicação governamental" — ERRADO! A comunicação pública é centrada no cidadão e independe do governo de turno.',
    },
    {
      title: 'Quadro Comparativo · Teorias do Jornalismo (Para Não Trocar na Prova)',
      keywords: ['teoria', 'gatekeeper', 'newsmaking', 'agenda', 'espiral', 'espelho'],
      headers: ['Teoria', 'Ideia Central', 'Palavra-chave de Prova'],
      rows: [
        ['Teoria do Espelho', 'Notícia seria reflexo fiel e objetivo da realidade (visão superada pela pesquisa moderna)', 'Jornalista como mediador neutro / espelho'],
        ['Gatekeeper (Ação Pessoal)', 'Jornalista/editor atua como "porteiro" decidindo subjetivamente o que passa ou fica de fora', 'Filtro individual (David Manning White · Mr. Gates)'],
        ['Newsmaking (Organizacional)', 'Notícia é construção social moldada por rotinas produtivas, prazos e valores-notícia', 'Rotinas industriais + critérios de noticiabilidade'],
        ['Agenda-Setting', 'A mídia não diz O QUE pensar, mas SOBRE O QUE pensar (pauta os temas públicos)', 'Agendamento temático (McCombs e Shaw)'],
        ['Espiral do Silêncio', 'Pessoas omitem opiniões que julgam minoritárias por medo de isolamento social', 'Medo do isolamento (Elisabeth Noelle-Neumann)'],
      ],
      cebraspeTrap:
        'Pegadinha clássica: atribuir à teoria do Gatekeeper o foco nas rotinas industriais da redação (isso é Newsmaking!) ou dizer que Agenda-Setting dita *como* o público deve pensar (errado: dita *sobre o quê* pensar).',
    },
  ],
  'processo-legislativo': [
    {
      title: 'Quadro Comparativo · Lei Complementar × Lei Ordinária × Medida Provisória',
      keywords: ['lei complementar', 'ordinaria', 'medida provisoria', 'quorum', 'emenda'],
      headers: ['Característica', 'Lei Complementar (LC)', 'Lei Ordinária (LO)', 'Medida Provisória (MP)'],
      rows: [
        ['Campo material', 'Apenas matérias expressamente reservadas pela CF/88', 'Campo residual (tudo que a CF não reservar a LC, Decreto ou Resolução)', 'Relevância e urgência; VEDADA em matéria de LC, penal, eleitoral, processual etc. (Art. 62, § 1º)'],
        ['Quórum de aprovação', 'Maioria ABSOLUTA (> 50% de todos os membros: 257 deputados / 41 senadores)', 'Maioria SIMPLES/RELATIVA (presente a maioria absoluta)', 'Maioria simples para conversão em lei, após comissão mista e votação em cada Casa'],
        ['Iniciativa', 'Parlamentares, Presidente, STF/Tribunais, PGR, cidadãos', 'Mesmos legitimados do Art. 61 da CF/88', 'Privativa do Presidente da República'],
        ['Prazo de vigência', 'Indeterminado (após sanção/promulgação)', 'Indeterminado (após sanção/promulgação)', '60 dias + 1 prorrogação de 60 dias (tranca pauta após 45º dia)'],
        ['Hierarquia entre LC e LO', 'NÃO há hierarquia (STF): diferença é de competência material e quórum', 'LO não invade matéria de LC; LC tratando de matéria de LO pode ser revogada por LO', 'Força de lei ordinária desde a edição'],
      ],
      cebraspeTrap:
        'Cebraspe adora afirmar que "a Lei Complementar é hierarquicamente superior à Lei Ordinária" — ERRADO segundo o STF! A distinção é de campo material e quórum, não de hierarquia.',
    },
  ],
  'direito-constitucional': [
    {
      title: 'Quadro Comparativo · O que a CPI PODE × O que NÃO PODE (Reserva de Jurisdição)',
      keywords: ['cpi', 'comissao', 'inquerito', 'jurisdicao', 'sigilo', 'prisao'],
      headers: ['Medida Investigativa', 'CPI pode determinar diretamente?', 'Fundamento / Explicação'],
      rows: [
        ['Quebra de sigilo bancário, fiscal e de DADOS telefônicos (registros de chamadas)', 'SIM (por decisão fundamentada do colegiado)', 'Art. 58, § 3º, CF/88 + jurisprudência pacífica do STF'],
        ['Interceptação telefônica (escuta em tempo real)', 'NÃO — exige ordem judicial', 'Cláusula de Reserva de Jurisdição (Art. 5º, XII, CF/88)'],
        ['Busca e apreensão domiciliar', 'NÃO — exige ordem judicial', 'Inviolabilidade de domicílio (Art. 5º, XI, CF/88)'],
        ['Prisão cautelar (preventiva/temporária)', 'NÃO — CPI só pode efetuar prisão em FLAGRANTE', 'Reserva de jurisdição (Art. 5º, LXI, CF/88)'],
        ['Condução coercitiva de testemunha / convocação de Ministro', 'Testemunha: sim (investigado tem direito ao silêncio)', 'STF distingue testemunha (dever de depor) de investigado (nemo tenetur)'],
      ],
      cebraspeTrap:
        'Pegadinha mais famosa de Constitucional: trocar "quebra de sigilo de DADOS telefônicos" (CPI PODE!) por "interceptação telefônica" (CPI NÃO PODE!).',
    },
    {
      title: 'Quadro Comparativo · Remédios Constitucionais (Para Nunca Confundir)',
      keywords: ['remedio', 'habeas', 'mandado', 'acao popular', 'direito'],
      headers: ['Remédio', 'Objeto Protegido', 'Legitimado Ativo', 'Gratuidade'],
      rows: [
        ['Habeas Corpus', 'Liberdade de locomoção (ir, vir e permanecer)', 'Qualquer pessoa (inclusive estrangeiro, sem advogado)', 'Gratuito'],
        ['Habeas Data', 'Acesso ou retificação de dados PESSOAIS do próprio impetrante em banco público', 'Somente o titular dos dados (exige recusa administrativa prévia)', 'Gratuito'],
        ['Mandado de Segurança', 'Direito líquido e certo (não amparado por HC ou HD) — exige prova pré-constituída', 'Titular do direito (pessoa física ou jurídica)', 'Pago (salvo justiça gratuita)'],
        ['Ação Popular', 'Anular ato lesivo ao patrimônio público, moralidade, meio ambiente ou patrimônio histórico', 'Somente CIDADÃO (eleitor em dia com direitos políticos)', 'Isento de custas (salvo má-fé)'],
      ],
      cebraspeTrap:
        'Se o pedido for de informação pública GERAL (não pessoal do requerente) negada pela Administração, o remédio é Mandado de Segurança — NÃO Habeas Data!',
    },
  ],
  'direito-administrativo': [
    {
      title: 'Quadro Comparativo · Anulação × Revogação × Convalidação de Atos Administrativos',
      keywords: ['ato', 'anulacao', 'revogacao', 'convalidacao', 'ilegalidade'],
      headers: ['Instituto', 'Motivo', 'Quem pode fazer', 'Efeitos no tempo'],
      rows: [
        ['Anulação (Invalidação)', 'Vício de ILEGALIDADE (ato ilegal)', 'Administração Pública (autotutela) OU Poder Judiciário', 'Ex tunc (retroativos à origem, ressalvados terceiros de boa-fé)'],
        ['Revogação', 'Conveniência e oportunidade (mérito de ato VÁLIDO e discricionário)', 'SOMENTE a Administração Pública (Judiciário não revoga mérito de outro Poder)', 'Ex nunc (não retroativos — respeita direitos adquiridos)'],
        ['Convalidação', 'Vício SANÁVEL (competência não exclusiva ou forma não essencial)', 'Administração Pública, se não houver lesão ao interesse público nem prejuízo a terceiros', 'Ex tunc (retroage para validar o ato desde a origem)'],
      ],
      cebraspeTrap:
        'Súmula 473 do STF: o Judiciário pode ANULAR ato ilegal da Administração, mas NUNCA pode REVOGAR ato administrativo de outro Poder por conveniência e oportunidade.',
    },
    {
      title: 'Quadro Comparativo · Desconcentração × Descentralização',
      keywords: ['organizacao', 'desconcentracao', 'descentralizacao', 'autarquia', 'orgao'],
      headers: ['Critério', 'Desconcentração', 'Descentralização'],
      rows: [
        ['Cria nova pessoa jurídica?', 'NÃO — distribui competências internamente em ÓRGÃOS da mesma pessoa', 'SIM — transfere competência a outra pessoa física ou jurídica (ex.: Autarquia, Fundação, Concessionária)'],
        ['Tipo de vínculo', 'Hierarquia / subordinação direta', 'Vinculação / tutela administrativa (NÃO há hierarquia!)'],
        ['Macete de prova', 'DesCOnCentração = Cria Órgãos (CO)', 'DesCEntralização = Cria Entidades (CE)'],
      ],
      cebraspeTrap:
        'Na descentralização (ex.: União e Autarquia) existe controle finalístico/tutela, mas JAMAIS subordinação hierárquica!',
    },
  ],
  'administracao-publica': [
    {
      title: 'Quadro Comparativo · Eficiência × Eficácia × Efetividade (Os 3 Es)',
      keywords: ['eficiencia', 'eficacia', 'efetividade', 'gestao', 'governanca'],
      headers: ['Dimensão', 'Pergunta-chave', 'Foco', 'Exemplo na Câmara dos Deputados'],
      rows: [
        ['Eficiência', 'Como fazer melhor gastando menos recursos?', 'Meios, processos, produtividade e custos', 'Reduzir custo e tempo de transmissão das sessões mantendo qualidade técnica'],
        ['Eficácia', 'Atingimos a meta planejada no prazo?', 'Resultados / cumprimento de objetivos', 'Entregar 100% das sessões plenárias transmitidas com tradução em Libras'],
        ['Efetividade', 'Transformou realmente a vida do cidadão?', 'Impacto social duradouro', 'Aumentar a compreensão cidadã e a participação efetiva da sociedade nas leis'],
      ],
      cebraspeTrap:
        'Um órgão pode ser eficiente (gastar pouco) e eficaz (cumprir a meta de relatórios), mas INEFETIVO se não gerar impacto real para a sociedade.',
    },
  ],
  'ciencia-politica': [
    {
      title: 'Quadro Comparativo · Presidencialismo × Parlamentarismo × Semipresidencialismo',
      keywords: ['presidencialismo', 'parlamentarismo', 'sistema', 'governo', 'partido'],
      headers: ['Aspecto', 'Presidencialismo (Brasil)', 'Parlamentarismo', 'Semipresidencialismo'],
      rows: [
        ['Chefia de Estado e de Governo', 'Unificadas na figura do Presidente', 'Separadas (Monarca/Presidente = Estado; Primeiro-Ministro = Governo)', 'Presidente eleito com poderes relevantes + Primeiro-Ministro apoiado pelo Parlamento'],
        ['Mandato do Chefe de Governo', 'Fixo (só cai em hipóteses excepcionais como impeachment)', 'Flexível — depende da confiança da maioria parlamentar (moção de desconfiança)', 'Primeiro-Ministro depende de confiança parlamentar; Presidente tem mandato fixo'],
        ['Relação Executivo × Legislativo', 'Independência recíproca e freios e contrapesos (checks and balances)', 'Fusão/interdependência — Gabinete nasce do próprio Parlamento', 'Coabitação possível quando Presidente e maioria parlamentar são de campos opostos'],
      ],
      cebraspeTrap:
        'No Brasil, o modelo é frequentemente chamado pela Ciência Política de "Presidencialismo de Coalizão" (Sérgio Abranches): o Presidente tem mandato fixo, mas precisa formar coalizões multipartidárias no Congresso para aprovar sua agenda.',
    },
  ],
  'ti-dados': [
    {
      title: 'Quadro Comparativo · LAI (Lei 12.527/2011) × LGPD (Lei 13.709/2018)',
      keywords: ['lai', 'lgpd', 'dados', 'transparencia', 'sigilo', 'seguranca'],
      headers: ['Critério', 'Lei de Acesso à Informação (LAI)', 'Lei Geral de Proteção de Dados (LGPD)'],
      rows: [
        ['Princípio regente', 'Publicidade é a regra; sigilo é a exceção', 'Autodeterminação informativa, finalidade, adequação e necessidade'],
        ['Objeto', 'Informações produzidas ou custodiadas pelo Poder Público', 'Dados pessoais de pessoa NATURAL (física) — não protege dados de pessoa jurídica'],
        ['Conflito aparente', 'Não se anulam: dados de interesse público são divulgados; dados pessoais excessivos/sensíveis são tarjados ou anonimizados', 'Admite tratamento pelo Poder Público para execução de políticas públicas e cumprimento de obrigação legal sem exigir consentimento'],
        ['Prazos / Órgão', 'Resposta imediata ou até 20 dias (+10 dias prorrogáveis)', 'Fiscalização pela ANPD (Autoridade Nacional de Proteção de Dados)'],
      ],
      cebraspeTrap:
        'Duas pegadinhas favoritas do Cebraspe: (1) dizer que a LGPD protege dados de Pessoas Jurídicas (ERRADO: apenas pessoa natural!); (2) dizer que o Poder Público sempre precisa de consentimento do cidadão para tratar dados (ERRADO: há bases legais próprias no Art. 7º, II e III).',
    },
  ],
  'lingua-portuguesa': [
    {
      title: 'Quadro Comparativo · Colocação Pronominal & Uso da Crase (Top Cobrança Cebraspe)',
      keywords: ['crase', 'pronome', 'proclise', 'regencia', 'concordancia', 'virgula'],
      headers: ['Regra', 'Quando é OBRIGATÓRIO / CORRETO', 'Quando é PROIBIDO (Erro clássico)'],
      rows: [
        ['Próclise (pronome antes do verbo)', 'Com palavras atrativas: negação (não, nunca), relativos (que, onde), conjunções subordinativas (embora, se) e advérbios sem vírgula', 'Iniciar período/oração com pronome oblíquo átono ("Me entregaram..." é errado na norma culta)'],
        ['Crase (à)', 'Fusão da preposição "a" + artigo "a(s)" ou pronome "aquele(s)/aquilo"', 'Antes de verbo ("a partir"), palavra masculina ("a prazo"), pronomes pessoais/indefinidos e "a" singular + palavra no plural'],
        ['Vírgula no sujeito', 'Usada para isolar adjunto adverbial longo deslocado, aposto explicativo ou oração intercalada', 'NUNCA separar sujeito do verbo nem verbo do complemento com 1 única vírgula!'],
      ],
      cebraspeTrap:
        'Em reescrita de frases do Cebraspe, retirar uma vírgula antes de pronome relativo "que" transforma oração adjetiva EXPLICATIVA em RESTRITIVA — mantém a correção gramatical, mas ALTERA O SENTIDO!',
    },
  ],
  'lingua-inglesa': [
    {
      title: 'Quadro Comparativo · False Cognates & Legislative English (Pegadinhas Cebraspe)',
      keywords: ['english', 'ingles', 'cognate', 'reading', 'press', 'bill'],
      headers: ['Termo em Inglês', 'Significado REAL no contexto institucional', 'Falso amigo (NÃO significa isso!)'],
      rows: [
        ['Bill / Act', 'Projeto de lei (Bill) / Lei promulgada (Act)', 'Não é "conta" nem apenas "ato genérico" no contexto legislativo'],
        ['Actually / Currently', 'Na verdade, de fato (Actually) / Atualmente (Currently)', '"Actually" NÃO significa "atualmente"'],
        ['Pretend / Intend', 'Fingir (Pretend) / Pretender, ter intenção (Intend)', '"Pretend" NÃO significa "pretender"'],
        ['Policy / Politics', 'Política pública, diretriz (Policy) / Política partidária/poder (Politics)', 'Banca troca "public policy" por "política partidária"'],
        ['Oversight / Accountability', 'Fiscalização parlamentar (Oversight) / Prestação de contas (Accountability)', '"Oversight" em texto político geralmente é fiscalização, não "descuido"'],
      ],
      cebraspeTrap:
        'No Cebraspe Inglês, atenção máxima a modificadores de grau ("mostly", "hardly", "barely", "despite", "although", "unless"): um único "hardly" inverte o sentido da frase para quase negativo!',
    },
  ],
  discursiva: [
    {
      title: 'Quadro Comparativo · Questão Discursiva (20 linhas) × Peça Técnica (50 linhas)',
      keywords: ['discursiva', 'peca', 'parecer', 'nota', 'linhas', 'cebraspe'],
      headers: ['Critério', 'Questão Discursiva (2 questões na prova)', 'Peça de Natureza Técnica (1 peça na prova)'],
      rows: [
        ['Limite de linhas', 'Até 20 linhas cada', 'Até 50 linhas'],
        ['Valor máximo', '15,00 pontos cada (30,00 pts somadas)', '30,00 pontos'],
        ['Estrutura ideal', '3 parágrafos objetivos (resposta direta logo na 1ª frase + 1 parágrafo por quesito)', 'Cabeçalho curto + Relatório/Diagnóstico + Desenvolvimento por eixos + Conclusão/Encaminhamento'],
        ['Apresentação/Estrutura', 'Até 0,70 ponto', 'Até 1,50 ponto'],
        ['Erro fatal a evitar', 'Perder 5 linhas com introdução filosófica genérica e ficar sem espaço para os quesitos', 'Esquecer um dos quesitos do comando ou usar tom partidário/pessoal'],
      ],
      cebraspeTrap:
        'Na fórmula Cebraspe NPD = NC − k×(NE/TL), escrever muito poucas linhas (ex.: 10 de 20, ou 22 de 50) multiplica o desconto de cada erro gramatical. Mire sempre entre 85% e 98% do limite!',
    },
  ],
};

export const SUBJECT_WORKED_EXAMPLES: Record<string, WorkedCebraspeExample[]> = {
  'regimento-interno': [
    {
      id: 'ex-ricd-1',
      subjectId: 'regimento-interno',
      topicLabel: 'Poder Conclusivo das Comissões (RICD)',
      keywords: ['conclusivo', 'comissao', 'plenario', 'recurso', 'art. 24'],
      statement:
        'No âmbito da Câmara dos Deputados, projeto de lei complementar aprovado por unanimidade nas comissões temáticas competentes pode dispensar a apreciação pelo Plenário, caso não haja recurso interposto por um décimo dos membros da Casa.',
      answer: 'ERRADO',
      stepByStep: [
        '1. O que o item afirma: que um Projeto de Lei Complementar (PLP) poderia tramitar sob poder conclusivo nas comissões, dispensando o Plenário.',
        '2. O que o RICD estabelece: o Art. 24, II, do RICD exclui expressamente da competência conclusiva das comissões os projetos de lei complementar, projetos de código, PECs, projetos de iniciativa popular e matérias com pareceres divergentes.',
        '3. Conclusão: mesmo com aprovação unânime nas comissões e sem recurso de 1/10, Projeto de Lei Complementar SEMPRE depende de deliberação do Plenário (até pelo quórum constitucional de maioria absoluta).',
      ],
      trapAlert:
        'A banca inseriu "aprovado por unanimidade" e citou o quórum correto do recurso (1/10) apenas para distrair do erro central: Projeto de Lei Complementar NUNCA é conclusivo!',
      legalBasis: 'Art. 24, II, alínea "a", do Regimento Interno da Câmara dos Deputados (RICD) e Art. 58, § 2º, I, da CF/88.',
    },
    {
      id: 'ex-ricd-2',
      subjectId: 'regimento-interno',
      topicLabel: 'Regime de Urgência no RICD',
      keywords: ['urgencia', 'tramitacao', 'publicacao', 'parecer', 'quorum'],
      statement:
        'A concessão de regime de urgência a determinada proposição na Câmara dos Deputados dispensa a observância de interstícios regimentais, mas não afasta a exigência de publicação, de parecer das comissões competentes nem de quórum constitucional para deliberação.',
      answer: 'CERTO',
      stepByStep: [
        '1. O que o item afirma: que a urgência dispensa formalidades/interstícios, mas preserva três pilares inegociáveis (publicação, parecer e quórum).',
        '2. O que o RICD estabelece: nos termos do Art. 152 do RICD, a urgência dispensa exigências regimentais, salvo publicação e distribuição em avulsos, pareceres (ainda que orais em Plenário) e quórum para deliberação.',
        '3. Conclusão: todos os elementos do enunciado refletem fielmente o texto regimental.',
      ],
      trapAlert:
        'Fique atento quando o Cebraspe tentar dizer que a urgência urgentíssima (Art. 155) dispensa o parecer: ela permite parecer ORAL em Plenário, mas NÃO dispensa a existência do parecer!',
      legalBasis: 'Art. 152 e Art. 155 do Regimento Interno da Câmara dos Deputados (RICD).',
    },
  ],
  'regimento-comum': [
    {
      id: 'ex-rccn-1',
      subjectId: 'regimento-comum',
      topicLabel: 'Sessão Conjunta e Veto Presidencial (RCCN)',
      keywords: ['veto', 'sessao conjunta', 'congresso', 'presidente', 'quorum'],
      statement:
        'A apreciação de veto presidencial pelo Congresso Nacional ocorre em sessão conjunta presidida pelo Presidente do Senado Federal, exigindo-se, para a rejeição do veto, o voto aberto da maioria absoluta dos Deputados e dos Senadores.',
      answer: 'CERTO',
      stepByStep: [
        '1. Órgão e presidência: o veto é apreciado em sessão conjunta do Congresso Nacional, cuja Mesa é presidida pelo Presidente do Senado Federal (Art. 57, § 5º, CF/88).',
        '2. Modalidade de voto: desde a EC nº 76/2013, a votação de veto presidencial é ABERTA (ostensiva), e não mais secreta.',
        '3. Quórum de rejeição: exige maioria absoluta dos Deputados E maioria absoluta dos Senadores (Art. 66, § 4º, CF/88). Item 100% correto!',
      ],
      trapAlert:
        'Duas pegadinhas recorrentes: dizer que o voto do veto ainda é secreto (mudou em 2013!) ou dizer que basta maioria simples para derrubá-lo.',
      legalBasis: 'Art. 57, § 5º, e Art. 66, § 4º, da CF/88; Regimento Comum do Congresso Nacional (Resolução nº 1/1970-CN).',
    },
  ],
  'comunicacao-jornalismo': [
    {
      id: 'ex-com-1',
      subjectId: 'comunicacao-jornalismo',
      topicLabel: 'Comunicação Pública × Comunicação Governamental',
      keywords: ['publica', 'governamental', 'secom', 'art. 37', 'impessoalidade'],
      statement:
        'A comunicação pública praticada pelos veículos legislativos confunde-se com a comunicação governamental, devendo priorizar a divulgação das realizações da maioria parlamentar para fortalecer a estabilidade institucional.',
      answer: 'ERRADO',
      stepByStep: [
        '1. Erro conceitual 1: comunicação pública NÃO se confunde com comunicação governamental. A primeira foca no cidadão, no interesse público e na pluralidade; a segunda reflete a agenda do governo/gestão.',
        '2. Erro conceitual 2: veículos legislativos (TV, Rádio e Agência Câmara) devem garantir pluralidade de vozes, ouvindo tanto a maioria quanto as minorias parlamentares e a sociedade civil.',
        '3. Fundamento constitucional: o Art. 37, § 1º, da CF/88 impõe caráter educativo, informativo ou de orientação social, vedando promoção pessoal ou favorecimento político.',
      ],
      trapAlert:
        'Sempre desconfie quando o item Cebraspe usar verbos como "confunde-se com", "priorizar a maioria" ou "promover a imagem de gestores" em questões de comunicação pública.',
      legalBasis: 'Art. 37, § 1º, e Art. 220 da CF/88; doutrina da Comunicação Pública (Jorge Duarte / Elizabeth Brandão).',
    },
    {
      id: 'ex-com-2',
      subjectId: 'comunicacao-jornalismo',
      topicLabel: 'Teorias do Jornalismo — Gatekeeper × Newsmaking',
      keywords: ['teoria', 'newsmaking', 'gatekeeper', 'agenda', 'valores-noticia'],
      statement:
        'Diferentemente da abordagem clássica do gatekeeper, centrada nas escolhas individuais do selecionador de notícias, a teoria do newsmaking analisa a produção jornalística como um processo industrial guiado por rotinas produtivas e valores-notícia.',
      answer: 'CERTO',
      stepByStep: [
        '1. Gatekeeper clássico (David Manning White, 1950): focou na decisão individual e subjetiva do editor ("Mr. Gates") como "porteiro" do fluxo informativo.',
        '2. Newsmaking (Mauro Wolf / Gaye Tuchman): desloca o olhar para a cultura profissional, os prazos, as rotinas de redação e os critérios de noticiabilidade (valores-notícia).',
        '3. Conclusão: o contraste apresentado no item está rigorosamente alinhado com a literatura cobrada pelo Cebraspe.',
      ],
      trapAlert:
        'Não confunda Newsmaking (como a redação produz a notícia) com Agenda-Setting (efeito de longo prazo na audiência sobre *quais temas* pensar).',
      legalBasis: 'Teorias do Jornalismo (Mauro Wolf — Teorias da Comunicação de Massa; Nelson Traquina).',
    },
  ],
  'processo-legislativo': [
    {
      id: 'ex-pl-1',
      subjectId: 'processo-legislativo',
      topicLabel: 'Hierarquia entre Lei Complementar e Lei Ordinária',
      keywords: ['lei complementar', 'ordinaria', 'hierarquia', 'stf'],
      statement:
        'Por exigir quórum qualificado de maioria absoluta para sua aprovação, a lei complementar ocupa patamar hierárquico superior ao da lei ordinária no ordenamento jurídico brasileiro, não podendo ser alterada por lei ordinária em nenhuma hipótese.',
      answer: 'ERRADO',
      stepByStep: [
        '1. Quórum é verdadeiro: de fato, a LC exige maioria absoluta (Art. 69, CF/88), enquanto a LO exige maioria simples.',
        '2. Onde está o erro: segundo jurisprudência consolidada do STF, NÃO existe hierarquia entre Lei Complementar e Lei Ordinária — há apenas divisão de campos materiais!',
        '3. Consequência cobrada em prova: se uma Lei Complementar disciplinar matéria que a Constituição NÃO reservou à LC (sendo apenas formalmente complementar), ela pode sim ser revogada ou alterada por Lei Ordinária posterior.',
      ],
      trapAlert:
        'Clássica armadilha de "premissa certa + conclusão errada + palavra absoluta (em nenhuma hipótese)".',
      legalBasis: 'Art. 69 da CF/88 e jurisprudência pacífica do STF (RE 377.457 / ADC 1).',
    },
  ],
  'direito-constitucional': [
    {
      id: 'ex-const-1',
      subjectId: 'direito-constitucional',
      topicLabel: 'Poderes de Investigação das CPIs × Reserva de Jurisdição',
      keywords: ['cpi', 'sigilo', 'interceptacao', 'jurisdicao', 'art. 58'],
      statement:
        'Por possuírem poderes de investigação próprios das autoridades judiciais, as Comissões Parlamentares de Inquérito podem determinar diretamente, por ato fundamentado, tanto a quebra do sigilo bancário quanto a interceptação das comunicações telefônicas de investigados.',
      answer: 'ERRADO',
      stepByStep: [
        '1. Primeira parte (verdadeira): a CPI pode determinar diretamente a quebra de sigilo bancário, fiscal e de DADOS telefônicos, desde que por decisão fundamentada do colegiado.',
        '2. Segunda parte (erro fatal): a INTERCEPTAÇÃO telefônica (escuta em tempo real) está protegida pela cláusula de reserva de jurisdição (Art. 5º, XII, CF/88) e exige ordem judicial exclusiva.',
        '3. Conclusão: no Cebraspe, basta metade do item estar incorreta para o gabarito ser ERRADO.',
      ],
      trapAlert:
        'Memorize o par mortal: CPI PODE quebrar sigilo de DADOS telefônicos (extrato de chamadas); CPI NÃO PODE ordenar INTERCEPTAÇÃO telefônica (escuta)!',
      legalBasis: 'Art. 58, § 3º, e Art. 5º, XII, da Constituição Federal.',
    },
  ],
  'direito-administrativo': [
    {
      id: 'ex-adm-1',
      subjectId: 'direito-administrativo',
      topicLabel: 'Anulação × Revogação (Súmula 473 do STF)',
      keywords: ['anulacao', 'revogacao', 'autotutela', 'judiciario', 'ato'],
      statement:
        'No exercício do controle jurisdicional dos atos administrativos, o Poder Judiciário pode anular atos ilegais praticados pelo Poder Legislativo em função administrativa, bem como revogá-los quando constatar inadequação por conveniência e oportunidade.',
      answer: 'ERRADO',
      stepByStep: [
        '1. Controle de legalidade: o Poder Judiciário pode, sim, ANULAR atos administrativos ilegais de qualquer Poder.',
        '2. Limite do mérito administrativo: a REVOGAÇÃO por conveniência e oportunidade pertence exclusivamente à própria Administração que editou o ato.',
        '3. Conclusão: o Judiciário só revoga seus próprios atos administrativos internos, jamais revoga atos de outros Poderes por mérito.',
      ],
      trapAlert:
        'Sempre que o item der poder de REVOGAÇÃO ao Judiciário sobre ato de outro Poder, marque ERRADO sem hesitar.',
      legalBasis: 'Súmula 473 do STF e Art. 53 da Lei nº 9.784/1999.',
    },
  ],
  'administracao-publica': [
    {
      id: 'ex-ap-1',
      subjectId: 'administracao-publica',
      topicLabel: 'Eficiência, Eficácia e Efetividade na Gestão Pública',
      keywords: ['eficiencia', 'eficacia', 'efetividade', 'indicador'],
      statement:
        'Uma campanha de comunicação pública que atinge exatamente a meta prevista de peças veiculadas no prazo estipulado demonstra eficácia, ainda que não alcance a efetividade esperada caso não produza mudança real na compreensão do público-alvo.',
      answer: 'CERTO',
      stepByStep: [
        '1. Eficácia = atingir a meta/objetivo planejado (entregou todas as peças no prazo).',
        '2. Efetividade = gerar transformação ou impacto social real no público-alvo.',
        '3. Relação correta: é perfeitamente possível ser eficaz na entrega sem alcançar efetividade no impacto final.',
      ],
      trapAlert:
        'Não troque Eficácia (meta cumprida) por Eficiência (uso racional de recursos/custos) nem por Efetividade (impacto social real).',
      legalBasis: 'Gestão Pública por Resultados e Governança Pública (Decreto nº 9.203/2017 / doutrina de Administração Pública).',
    },
  ],
  'ciencia-politica': [
    {
      id: 'ex-cp-1',
      subjectId: 'ciencia-politica',
      topicLabel: 'Presidencialismo × Parlamentarismo',
      keywords: ['presidencialismo', 'parlamentarismo', 'mandato', 'confianca'],
      statement:
        'No sistema parlamentarista de governo, a permanência do chefe de governo no cargo depende da manutenção da confiança política da maioria parlamentar, ao passo que no presidencialismo o mandato presidencial é fixo e independe de voto de desconfiança do Legislativo.',
      answer: 'CERTO',
      stepByStep: [
        '1. Parlamentarismo: o Primeiro-Ministro (Chefe de Governo) governa enquanto tiver apoio da maioria parlamentar, podendo cair por moção de desconfiança.',
        '2. Presidencialismo: o Presidente (Chefe de Estado e de Governo) cumpre mandato fixo, só perdendo o cargo por causas jurídicas/excepcionais (como crime de responsabilidade em impeachment).',
        '3. Conclusão: a distinção clássica está totalmente correta.',
      ],
      trapAlert:
        'Não confunda Impeachment (crime de responsabilidade tipificado) com voto de desconfiança político típico do parlamentarismo.',
      legalBasis: 'Ciência Política Comparada (Arend Lijphart / Giovanni Sartori) e Art. 76–86 da CF/88.',
    },
  ],
  'ti-dados': [
    {
      id: 'ex-ti-1',
      subjectId: 'ti-dados',
      topicLabel: 'LAI × LGPD no Setor Público',
      keywords: ['lai', 'lgpd', 'dados', 'pessoa juridica', 'consentimento'],
      statement:
        'De acordo com a Lei Geral de Proteção de Dados Pessoais (LGPD), os órgãos públicos somente podem realizar o tratamento de dados pessoais para a execução de políticas públicas mediante obtenção prévia do consentimento expresso de cada cidadão titular.',
      answer: 'ERRADO',
      stepByStep: [
        '1. O que o item afirma: que o consentimento expresso seria a única base legal ("somente") para o Poder Público tratar dados em políticas públicas.',
        '2. O que a LGPD estabelece: o Art. 7º, III, e o Art. 23 autorizam o tratamento pela Administração Pública para execução de políticas públicas previstas em leis e regulamentos, INDEPENDENTE de consentimento.',
        '3. Conclusão: o termo restritivo "somente" torna a assertiva incorreta.',
      ],
      trapAlert:
        'Consentimento é apenas UMA das 10 bases legais do Art. 7º da LGPD — nunca a única, especialmente no setor público!',
      legalBasis: 'Art. 7º, incisos II e III, e Art. 23 da Lei nº 13.709/2018 (LGPD).',
    },
  ],
  'lingua-portuguesa': [
    {
      id: 'ex-pt-1',
      subjectId: 'lingua-portuguesa',
      topicLabel: 'Pontuação e Sentido em Orações Adjetivas (Cebraspe)',
      keywords: ['virgula', 'sentido', 'restritiva', 'explicativa', 'reescrita'],
      statement:
        'A supressão das vírgulas que isolam a oração "que tramitam em regime de urgência" no período "Os projetos, que tramitam em regime de urgência, serão votados hoje" preserva a correção gramatical, mas altera o sentido original do texto.',
      answer: 'CERTO',
      stepByStep: [
        '1. Com vírgulas (oração adjetiva EXPLICATIVA): informa-se que TODOS os projetos mencionados tramitam em urgência e serão votados hoje.',
        '2. Sem vírgulas (oração adjetiva RESTRITIVA): restringe-se o conjunto — apenas os projetos que tramitam em urgência serão votados hoje.',
        '3. Conclusão: ambas as formas são gramaticalmente corretas, porém há clara alteração de sentido. Gabarito: CERTO!',
      ],
      trapAlert:
        'Essa é a questão mais clássica de Português do Cebraspe! Sempre verifique duas coisas separadamente: (a) correção gramatical e (b) preservação de sentido.',
      legalBasis: 'Sintaxe do Período Composto — Orações Subordinadas Adjetivas Explicativas × Restritivas.',
    },
  ],
  'lingua-inglesa': [
    {
      id: 'ex-en-1',
      subjectId: 'lingua-inglesa',
      topicLabel: 'Compreensão de Texto Legislativo e Falso Cognato (Cebraspe)',
      keywords: ['english', 'bill', 'oversight', 'hardly', 'false cognate'],
      statement:
        'Na frase "The parliamentary committee hardly reviewed the transparency bill before the plenary vote", conclui-se que a comissão analisou rigorosa e exaustivamente o projeto de lei de transparência antes da votação em plenário.',
      answer: 'ERRADO',
      stepByStep: [
        '1. Atenção ao advérbio "hardly": NÃO significa "duramente / rigorosamente" ("hard"), e sim "quase não / mal / dificilmente"!',
        '2. Tradução fiel: "A comissão parlamentar mal/quase não revisou o projeto de lei de transparência antes da votação em plenário."',
        '3. Conclusão: a afirmação inverte exatamente o sentido do texto original em inglês.',
      ],
      trapAlert:
        'Falso amigo fatal no Cebraspe: "hard" (duro/intenso) ≠ "hardly" (quase não)! O mesmo vale para "actually" (na verdade) e "bill" (projeto de lei).',
      legalBasis: 'Leitura e Interpretação de Textos Institucionais em Língua Inglesa — Advérbios restritivos.',
    },
  ],
  discursiva: [
    {
      id: 'ex-disc-1',
      subjectId: 'discursiva',
      topicLabel: 'Estrutura e Fórmula de Correção do Cebraspe',
      keywords: ['discursiva', 'formula', 'linhas', 'cebraspe'],
      statement:
        'Na fórmula de avaliação da prova discursiva do Cebraspe (NPD = NC − k × NE/TL), quanto maior for o total de linhas efetivamente escritas (TL) dentro do limite permitido, menor será o desconto unitário causado por cada erro gramatical (NE).',
      answer: 'CERTO',
      stepByStep: [
        '1. Observe o denominador da fração NE/TL: o total de linhas escritas (TL) divide o número de erros (NE).',
        '2. Exemplo numérico: com 2 erros em 10 linhas (2/10 = 0,20), o desconto é o DOBRO do que com os mesmos 2 erros em 20 linhas (2/20 = 0,10).',
        '3. Conclusão prática para a prova: aproveite bem o espaço disponível (perto de 18–20 linhas na questão e 45–50 linhas na peça técnica) com densidade técnica.',
      ],
      trapAlert:
        'Escrever muito sem responder aos quesitos derruba o NC (conteúdo); o segredo é densidade técnica + preenchimento inteligente das linhas!',
      legalBasis: 'Edital Cebraspe — Critérios de Avaliação da Prova Discursiva (Câmara dos Deputados).',
    },
  ],
};

function normalizeLookup(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function getComparativeTableForChapter(
  subjectId: string,
  chapterIndex: number,
  chapterTitle = ''
): EnrichedComparativeTable | null {
  const list =
    SUBJECT_COMPARATIVE_TABLES[subjectId] ?? SUBJECT_COMPARATIVE_TABLES['regimento-interno'];
  if (!list || list.length === 0) return null;

  const normTitle = normalizeLookup(chapterTitle);
  if (normTitle) {
    const matched = list.find((t) =>
      t.keywords?.some((kw) => normTitle.includes(normalizeLookup(kw)))
    );
    if (matched) return matched;
  }

  return list[chapterIndex % list.length];
}

export function getWorkedExampleForChapter(
  subjectId: string,
  chapterIndex: number,
  chapterTitle = ''
): WorkedCebraspeExample | null {
  const list =
    SUBJECT_WORKED_EXAMPLES[subjectId] ?? SUBJECT_WORKED_EXAMPLES['regimento-interno'];
  if (!list || list.length === 0) return null;

  const normTitle = normalizeLookup(chapterTitle);
  if (normTitle) {
    const matched = list.find((ex) =>
      ex.keywords?.some((kw) => normTitle.includes(normalizeLookup(kw)))
    );
    if (matched) return matched;
  }

  return list[chapterIndex % list.length];
}
