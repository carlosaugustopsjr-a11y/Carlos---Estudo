export interface MockupSlot {
  key: string;
  label: string;
  placeholder: string;
  exampleValue: string;
  hint: string;
}

export interface DiscursivaMockup {
  id: string;
  title: string;
  shortTitle: string;
  category: 'peca_tecnica' | 'questao_discursiva';
  genreLabel: string;
  subjectTag: string;
  maxLines: 20 | 50;
  maxScore: 15 | 30;
  whenToUse: string;
  structureTips: string[];
  slots: MockupSlot[];
  /** Each string is a paragraph containing {{KEY}} placeholders rendered in yellow highlight */
  paragraphs: string[];
}

export interface CebraspeDiscursivaPrompt {
  id: string;
  title: string;
  category: 'peca_tecnica' | 'questao_discursiva';
  subjectTag: string;
  maxLines: 20 | 50;
  maxScore: 15 | 30;
  recommendedMockupId: string;
  situation: string;
  command: string;
  espelhoTopics: string[];
}

export const CEBRASPE_DISCURSIVA_STRUCTURE = {
  cargo: 'Analista Legislativo — Comunicação Social (Jornalismo) · Câmara dos Deputados',
  banca: 'Cebraspe',
  totalTexts: 3,
  totalMaxScore: 60,
  minPassScore: 30,
  formula: 'NPD = NC − k × (NE / TL)',
  formulaExplanation:
    'NC = Nota de Conteúdo e Macroestrutura (apresentação, estrutura textual e domínio de cada quesito do espelho); NE = Número de Erros gramaticais/microestruturais; TL = Total de Linhas efetivamente escritas. Quanto mais próximo do limite de linhas você escreve com densidade técnica, menor é o peso unitário de cada erro gramatical.',
  parts: [
    {
      label: '2 Questões Discursivas',
      maxLines: 20,
      scoreEach: 15,
      totalScore: 30,
      presentationMax: 0.7,
      contentMax: 14.3,
      description:
        'Respostas diretas e objetivas a estudos de caso ou perguntas de conhecimentos específicos (Regimento Interno, Processo Legislativo, Jornalismo Público, Direito Constitucional/Administrativo, LAI/LGPD). Sem rodeios: responda na ordem exata dos quesitos.',
    },
    {
      label: '1 Peça de Natureza Técnica',
      maxLines: 50,
      scoreEach: 30,
      totalScore: 30,
      presentationMax: 1.5,
      contentMax: 28.5,
      description:
        'Elaboração de parecer técnico, plano de comunicação/gestão de crise, nota técnica ou nota oficial institucional no padrão da Secretaria de Comunicação Social (SECOM) da Câmara dos Deputados.',
    },
  ],
};

export const DISCURSIVA_MOCKUPS: DiscursivaMockup[] = [
  {
    id: 'mockup-plano-crise',
    title: 'Plano de Comunicação Pública e Gestão de Crise Institucional',
    shortTitle: 'Plano de Gestão de Crise (50 linhas)',
    category: 'peca_tecnica',
    genreLabel: 'Peça Técnica · Plano de Comunicação / Crise',
    subjectTag: 'Comunicação Pública · SECOM',
    maxLines: 50,
    maxScore: 30,
    whenToUse:
      'Use quando a prova apresentar um incidente reputacional, vazamento, desinformação viral sobre votações/gastos ou crise institucional na Câmara dos Deputados e pedir um plano de ação da SECOM.',
    structureTips: [
      'Abra com cabeçalho técnico curto (Objeto, Destinatário e Fundamentação Constitucional — Art. 37, § 1º, CF/88).',
      'Divida o desenvolvimento em eixos claros que espelhem 1-a-1 os quesitos do enunciado: Diagnóstico, Ações Imediatas (Sala de Crise e Porta-Voz), Estratégia Multiplataforma e Monitoramento/LAI.',
      'Jamais adote tom partidário ou promocional de parlamentares: enfatize impessoalidade, interesse público e transparência ativa.',
    ],
    slots: [
      {
        key: 'TEMA_CRISE',
        label: 'Fato gerador da crise',
        placeholder: 'divulgação de desinformação sobre o orçamento de emendas parlamentares',
        exampleValue: 'circulação de conteúdo desinformativo sobre votação em regime de urgência na Câmara dos Deputados',
        hint: 'Resuma em 1 frase o problema descrito no enunciado.',
      },
      {
        key: 'PUBLICOS_ALVO',
        label: 'Públicos prioritários',
        placeholder: 'imprensa credenciada, cidadãos, servidores e parlamentares',
        exampleValue: 'profissionais da imprensa credenciada, cidadãos em plataformas digitais, servidores da Casa e lideranças parlamentares',
        hint: 'Sempre segmente público interno e externo.',
      },
      {
        key: 'FUNDAMENTO_LEGAL',
        label: 'Base legal / normativa',
        placeholder: 'Art. 37, § 1º, e Art. 220 da CF/88, Lei nº 12.527/2011 (LAI) e RICD',
        exampleValue: 'Art. 37, § 1º, e Art. 5º, XXXIII, da CF/88, além da Lei nº 12.527/2011 (Lei de Acesso à Informação)',
        hint: 'Cite somente normas pertinentes ao caso.',
      },
      {
        key: 'DIAGNOSTICO_RISCO',
        label: 'Principal risco institucional identificado',
        placeholder: 'erosão da confiança pública no processo legislativo e ruído interpretativo sobre o trâmite regimental',
        exampleValue: 'distorção da compreensão pública sobre o quórum e a transparência do processo legislativo, comprometendo a credibilidade institucional',
        hint: 'Conecte a crise à legitimidade da instituição parlamentar.',
      },
      {
        key: 'ACAO_IMEDIATA',
        label: 'Medida de resposta rápida (primeiras horas)',
        placeholder: 'instalação de comitê de crise com checagem documental junto à Secretaria-Geral da Mesa e definição de porta-voz institucional único',
        exampleValue: 'ativação de gabinete de resposta rápida integrado à Secretaria-Geral da Mesa, checagem documental das atas oficiais e definição de porta-voz único',
        hint: 'Regra de ouro em crise: checar fatos antes de falar + unidade de discurso.',
      },
      {
        key: 'CANAIS_INTEGRADOS',
        label: 'Estratégia nos canais da Câmara',
        placeholder: 'Agência Câmara (nota factual e perguntas frequentes), TV e Rádio Câmara (boletins explicativos com Libras) e redes sociais (cards verificáveis com link para dados abertos)',
        exampleValue: 'Agência Câmara (matéria explicativa e nota oficial), TV e Rádio Câmara (boletins de serviço com acessibilidade em Libras) e redes sociais (cards curtos linkados ao Portal de Dados Abertos)',
        hint: 'Demonstre domínio real do ecossistema da SECOM.',
      },
      {
        key: 'INDICADORES_POS_CRISE',
        label: 'Indicadores de avaliação e transparência',
        placeholder: 'taxa de correção nas matérias jornalísticas, volume de acessos aos documentos primários, queda de menções desinformativas e relatório de lições aprendidas',
        exampleValue: 'redução do volume de menções distorcidas, índice de aproveitamento da nota oficial pela imprensa, acessos aos registros primários e relatório pós-crise',
        hint: 'Banca adora mensuração concreta e fechamento com melhoria contínua.',
      },
    ],
    paragraphs: [
      'PLANO TÉCNICO DE COMUNICAÇÃO PÚBLICA E GESTÃO DE CRISE — OBJETO: Enfrentamento institucional diante de {{TEMA_CRISE}}. O presente documento estabelece diretrizes estratégicas e operacionais no âmbito da Secretaria de Comunicação Social (SECOM) da Câmara dos Deputados, com estrita observância ao disposto em {{FUNDAMENTO_LEGAL}}, garantindo caráter educativo, informativo e de orientação social, vedada qualquer promoção pessoal ou partidária.',
      '1. DIAGNÓSTICO E MAPEAMENTO DE PÚBLICOS: A análise inicial do episódio evidencia como risco central a {{DIAGNOSTICO_RISCO}}. Para conter a propagação de ruídos e preservar a legitimidade democrática da Casa, a resposta comunicacional deve priorizar, de forma segmentada e coordenada, os seguintes públicos: {{PUBLICOS_ALVO}}.',
      '2. AÇÕES IMEDIATAS E GOVERNANÇA DA RESPOSTA: Nas primeiras horas da ocorrência, recomenda-se a {{ACAO_IMEDIATA}}. Tal medida assegura unidade de discurso, elimina contradições internas e permite que o posicionamento oficial seja fundamentado em dados auditáveis, respeitando o direito constitucional à informação e a transparência ativa.',
      '3. ESTRATÉGIA MULTIPLATAFORMA E ACESSIBILIDADE: A difusão dos esclarecimentos ocorrerá de modo convergente e com linguagem simples, articulando {{CANAIS_INTEGRADOS}}. Paralelamente, a assessoria de imprensa disponibilizará atendimento proativo aos veículos externos, oferecendo fontes técnicas habilitadas e acesso direto aos documentos originais de tramitação.',
      '4. MONITORAMENTO, PRESTAÇÃO DE CONTAS E PÓS-CRISE: A efetividade do plano será acompanhada em tempo real por meio dos seguintes indicadores: {{INDICADORES_POS_CRISE}}. Encerrado o pico crítico, a SECOM consolidará recomendações preventivas em protocolo permanente, fortalecendo a cultura de Parlamento Aberto e a confiança da sociedade na Câmara dos Deputados.',
    ],
  },
  {
    id: 'mockup-parecer-tecnico',
    title: 'Parecer / Nota Técnica Legislativa (RICD, Processo Legislativo e Constitucional)',
    shortTitle: 'Parecer / Nota Técnica (50 linhas)',
    category: 'peca_tecnica',
    genreLabel: 'Peça Técnica · Parecer / Nota Técnica',
    subjectTag: 'RICD · Processo Legislativo · Constitucional',
    maxLines: 50,
    maxScore: 30,
    whenToUse:
      'Use quando o enunciado colocar você como Analista Legislativo elaborando um Parecer ou Nota Técnica para a Mesa Diretora, Presidência ou Comissão sobre legalidade, rito regimental, transparência ou comunicação institucional.',
    structureTips: [
      'Estrutura clássica de Nota/Parecer Técnico Cebraspe: I. Relatório (síntese objetiva do caso) → II. Fundamentação Jurídico-Regimental (ataque cada quesito!) → III. Conclusão e Encaminhamento.',
      'Diferencie explicitamente regra geral e exceção regimental/constitucional — é aí que ficam os pontos extras do espelho.',
      'Nunca copie o enunciado inteiro no Relatório: gaste no máximo 5 a 6 linhas na introdução.',
    ],
    slots: [
      {
        key: 'ASSUNTO_PARECER',
        label: 'Assunto / Consulta técnica',
        placeholder: 'viabilidade regimental e comunicacional da tramitação em poder conclusivo e publicidade de documentos',
        exampleValue: 'regularidade regimental da apreciação conclusiva nas comissões e dever de publicidade ativa dos debates legislativos',
        hint: 'Delimite o tema exato da consulta.',
      },
      {
        key: 'SINTESE_FATICA',
        label: 'Síntese da situação-problema',
        placeholder: 'questionamento formulado por comissão permanente acerca do rito aplicável à proposição e do prazo para recurso ao Plenário',
        exampleValue: 'consulta apresentada sobre projeto de lei ordinária sujeito à apreciação conclusiva, com divergência quanto à dispensa do Plenário e à divulgação das sessões',
        hint: 'Resuma o caso em 2 linhas objetivas.',
      },
      {
        key: 'NORMAS_APLICAVEIS',
        label: 'Dispositivos constitucionais e regimentais',
        placeholder: 'Art. 58, § 2º, I, da CF/88 e Art. 24, II, e Art. 132 do Regimento Interno da Câmara dos Deputados (RICD)',
        exampleValue: 'Art. 58, § 2º, I, da Constituição Federal e Art. 24, II, combinado com o Art. 58 do Regimento Interno da Câmara dos Deputados (RICD)',
        hint: 'Aponte CF/88 + RICD ou lei específica.',
      },
      {
        key: 'ANALISE_PONTO_1',
        label: 'Análise do 1º quesito central',
        placeholder: 'o poder conclusivo permite que a comissão discuta e vote projeto de lei dispensando a competência do Plenário, salvo recurso de 1/10 dos membros da Casa',
        exampleValue: 'a apreciação conclusiva constitui regra de racionalização legislativa que permite às comissões aprovar projetos de lei ordinária sem passagem pelo Plenário, salvo recurso interposto por um décimo dos membros da Câmara no prazo regimental',
        hint: 'Responda diretamente ao primeiro eixo exigido pela banca.',
      },
      {
        key: 'ANALISE_PONTO_2',
        label: 'Análise do 2º quesito / exceções e limites',
        placeholder: 'excluem-se do rito conclusivo os projetos de lei complementar, de código, de iniciativa popular, de comissão, relativos a matéria reservada ao Plenário ou que recebam pareceres divergentes',
        exampleValue: 'não se submetem ao poder conclusivo as propostas de emenda à Constituição, projetos de lei complementar, projetos de código, proposições de iniciativa popular ou matérias com pareceres divergentes entre comissões de mérito',
        hint: 'Traga a exceção ou condição restritiva.',
      },
      {
        key: 'IMPACTO_COMUNICACAO',
        label: 'Desdobramento prático / comunicação institucional',
        placeholder: 'assegurar cobertura isenta e transparente pela Agência e TV Câmara, informando claramente ao cidadão que a aprovação conclusiva ainda admite recurso regimental e revisão pelo Senado',
        exampleValue: 'orientar a cobertura jornalística institucional para esclarecer ao cidadão o alcance jurídico da decisão conclusiva, o prazo aberto para recurso ao Plenário e o envio subsequente à Casa revisora',
        hint: 'Faça a ponte com o cargo de Analista Legislativo — Jornalismo.',
      },
      {
        key: 'CONCLUSAO_ENCAMINHAMENTO',
        label: 'Conclusão opinativa e providência recomendada',
        placeholder: 'opina-se pela regularidade do rito desde que observadas as hipóteses de reserva de Plenário, recomendando-se a publicação imediata da íntegra dos pareceres no portal institucional',
        exampleValue: 'opina-se pela validade do procedimento condicionado à inexistência de recurso de 1/10 dos Deputados e de pareceres divergentes, recomendando-se ampla divulgação das peças processuais no portal da Câmara',
        hint: 'Feche com verbo opinativo claro ("opina-se", "conclui-se", "recomenda-se").',
      },
    ],
    paragraphs: [
      'NOTA TÉCNICA — ASSUNTO: {{ASSUNTO_PARECER}}. I. RELATÓRIO: Trata-se de demanda técnica submetida a esta análise referente a {{SINTESE_FATICA}}. O presente pronunciamento tem por objetivo examinar o enquadramento jurídico-regimental da matéria e propor encaminhamentos operacionais compatíveis com o interesse público e a transparência legislativa.',
      'II. FUNDAMENTAÇÃO TÉCNICO-NORMATIVA: A questão encontra regência direta em {{NORMAS_APLICAVEIS}}. Sob o prisma do primeiro aspecto suscitado, impõe-se destacar que {{ANALISE_PONTO_1}}. A correta compreensão desse mecanismo evita interpretações equivocadas tanto no âmbito interno quanto na comunicação com a sociedade.',
      'No tocante aos limites e hipóteses excepcionais aplicáveis ao caso concreto, cumpre ressalvar que {{ANALISE_PONTO_2}}. A observância rigorosa desses contornos normativos constitui pressuposto de validade do ato parlamentar e previne questionamentos posteriores quanto à regularidade formal do processo legislativo.',
      'Ademais, sob a perspectiva da comunicação pública legislativa e do dever de transparência ativa, impõe-se {{IMPACTO_COMUNICACAO}}. Essa postura materializa o princípio da publicidade administrativa, amplia o controle social e assegura informação plural e verificável a todos os cidadãos.',
      'III. CONCLUSÃO E ENCAMINHAMENTO: Diante do exposto, com lastro nos fundamentos constitucionais e regimentais analisados, {{CONCLUSAO_ENCAMINHAMENTO}}. Submete-se a presente Nota Técnica à consideração superior para ciência e adoção das providências cabíveis.',
    ],
  },
  {
    id: 'mockup-nota-oficial',
    title: 'Nota Oficial de Esclarecimento e Posicionamento à Imprensa (SECOM)',
    shortTitle: 'Nota Oficial à Imprensa (50 linhas)',
    category: 'peca_tecnica',
    genreLabel: 'Peça Técnica · Nota Oficial + Estratégia de Imprensa',
    subjectTag: 'Assessoria de Imprensa · Redação Oficial',
    maxLines: 50,
    maxScore: 30,
    whenToUse:
      'Use quando a questão pedir a redação de uma Nota Oficial da Câmara dos Deputados acompanhada (ou não) da justificativa técnica de relacionamento com a imprensa, transparência e direito de resposta/esclarecimento.',
    structureTips: [
      'Nota Oficial usa terceira pessoa impessoal ("A Câmara dos Deputados esclarece que..."), frases diretas, zero adjetivação emocional e dados verificáveis.',
      'Nunca ataque jornalistas ou veículos de comunicação: corrija fatos com documentos e links públicos.',
      'Se o enunciado pedir Nota + Justificativa Técnica, separe visualmente em "PARTE I — NOTA OFICIAL" e "PARTE II — FUNDAMENTAÇÃO TÉCNICA DA ESTRATÉGIA".',
    ],
    slots: [
      {
        key: 'EPISODIO_ESCLARECIDO',
        label: 'Fato / reportagem a esclarecer',
        placeholder: 'informações veiculadas sobre o contrato de modernização de equipamentos legislativos',
        exampleValue: 'informações divulgadas nas redes sociais sobre suposto sigilo na votação de projeto de interesse nacional',
        hint: 'Nomeie o fato de forma neutra, sem hostilidade.',
      },
      {
        key: 'POSICIONAMENTO_CENTRAL',
        label: 'Esclarecimento factual principal',
        placeholder: 'todos os atos tramitaram sob rito público, com registro nominal disponível no portal oficial e observância estrita à Lei de Licitações',
        exampleValue: 'todas as deliberações ocorreram em sessão pública transmitida ao vivo, com votação ostensiva e registro integral disponibilizado em dados abertos',
        hint: 'Comece pelo fato mais importante (pirâmide invertida).',
      },
      {
        key: 'DADOS_COMPROBATORIOS',
        label: 'Dados / documentos verificáveis',
        placeholder: 'os termos integrais, atas das reuniões e relatórios de auditoria encontram-se publicados na seção de Transparência e Prestação de Contas, nos termos da Lei nº 12.527/2011 (LAI)',
        exampleValue: 'o inteiro teor da proposição, os pareceres das comissões, as notas taquigráficas e o painel de votação nominal estão acessíveis em formato aberto no portal institucional, em cumprimento à LAI',
        hint: 'Transparência ativa é a resposta mais forte em provas da Câmara.',
      },
      {
        key: 'PROVIDENCIA_INSTITUCIONAL',
        label: 'Compromisso ou providência em curso',
        placeholder: 'a Casa permanece à disposição dos profissionais de imprensa e dos cidadãos por meio do Serviço de Informação ao Cidadão (e-SIC) e da Assessoria de Imprensa',
        exampleValue: 'a Casa reafirma seu compromisso com o debate plural e coloca a Assessoria de Imprensa e a Ouvidoria Parlamentar à disposição para esclarecimentos complementares',
        hint: 'Encerre a nota com abertura ao diálogo e canais oficiais.',
      },
      {
        key: 'CRITERIOS_ASSESSORIA',
        label: 'Critérios técnicos de relacionamento com a imprensa',
        placeholder: 'isonomia no atendimento a todos os veículos credenciados, agilidade na entrega de dados primários (follow-up), linguagem clara e estrita aderência ao princípio da impessoalidade (Art. 37, § 1º, CF/88)',
        exampleValue: 'tratamento isonômico a todos os veículos de comunicação, fornecimento célere de fontes documentais primárias, linguagem cidadã e estrita impessoalidade conforme o Art. 37, § 1º, da CF/88',
        hint: 'Explique o "porquê" jornalístico das escolhas feitas na Nota.',
      },
    ],
    paragraphs: [
      'PARTE I — NOTA OFICIAL DE ESCLARECIMENTO: A Câmara dos Deputados, diante de {{EPISODIO_ESCLARECIDO}}, vem a público prestar os seguintes esclarecimentos com base em registros oficiais e no compromisso permanente com a transparência institucional.',
      'Inicialmente, esclarece-se que {{POSICIONAMENTO_CENTRAL}}. Qualquer interpretação em sentido diverso não corresponde aos procedimentos regimentais efetivamente adotados no âmbito da Casa Legislativa.',
      'Com o propósito de assegurar ampla verificabilidade pela sociedade e pela imprensa, informa-se que {{DADOS_COMPROBATORIOS}}. Por fim, {{PROVIDENCIA_INSTITUCIONAL}}.',
      'PARTE II — FUNDAMENTAÇÃO TÉCNICA DA ESTRATÉGIA DE ASSESSORIA: A redação adotada observa a estrutura da pirâmide invertida, priorizando o dado factual logo no primeiro parágrafo para facilitar o aproveitamento editorial pelos veículos de imprensa e evitar distorções de contexto.',
      'No plano de relacionamento institucional, a difusão da nota orienta-se por {{CRITERIOS_ASSESSORIA}}. Rejeita-se qualquer postura confrontacional frente à imprensa, reafirmando que a liberdade de informação jornalística (Art. 220 da CF/88) e a prestação de contas pública são pilares indissociáveis da democracia parlamentar.',
    ],
  },
  {
    id: 'mockup-cobertura-multiplataforma',
    title: 'Plano Editorial de Cobertura Multiplataforma (TV, Rádio, Agência e Digital)',
    shortTitle: 'Cobertura Multiplataforma (50 linhas)',
    category: 'peca_tecnica',
    genreLabel: 'Peça Técnica · Planejamento Editorial Integrado',
    subjectTag: 'Jornalismo Público · Convergência',
    maxLines: 50,
    maxScore: 30,
    whenToUse:
      'Use quando a prova solicitar um projeto editorial ou plano de cobertura integrada de uma grande pauta legislativa (reforma, CPI, orçamento, audiência pública ou marco legal) nos veículos da Câmara.',
    structureTips: [
      'Mostre integração real de redação (convergência jornalística): cada veículo tem linguagem própria, não apenas "copiar e colar".',
      'Inclua obrigatoriamente: pluralidade de vozes (governo, oposição, sociedade civil e especialistas), linguagem simples ("traduzir o juridiquês") e acessibilidade (Libras, audiodescrição, legendas).',
      'Destaque a ética do jornalismo público: serviço ao cidadão, não propaganda institucional.',
    ],
    slots: [
      {
        key: 'PAUTA_LEGISLATIVA',
        label: 'Tema da cobertura legislativa',
        placeholder: 'tramitação de projeto de lei sobre inteligência artificial e proteção de dados no Congresso',
        exampleValue: 'votação de projeto de lei de impacto nacional sobre regulação de plataformas digitais e direitos do cidadão',
        hint: 'Indique a proposição ou evento legislativo do enunciado.',
      },
      {
        key: 'OBJETIVO_EDITORIAL',
        label: 'Objetivo editorial de serviço público',
        placeholder: 'traduzir os impactos concretos da proposta no cotidiano da população, assegurando equilíbrio entre correntes favoráveis e contrárias',
        exampleValue: 'explicar em linguagem cidadã os efeitos práticos do texto em debate, garantindo pluralidade de pontos de vista e acesso direto à íntegra da tramitação',
        hint: 'Foque no interesse público e na compreensão cidadã.',
      },
      {
        key: 'AGENCIA_E_DIGITAL',
        label: 'Entregas na Agência Câmara e Redes Digitais',
        placeholder: 'matérias factuais em tempo real, guias explicativos "entenda o projeto", infográficos comparativos e cards responsivos com link para consulta pública no portal e-Democracia',
        exampleValue: 'cobertura minuto a minuto na Agência Câmara, reportagens explicativas em linguagem simples, quadros comparativos do texto e interação guiada no portal e-Democracia',
        hint: 'Use formatos próprios do webjornalismo e jornalismo de dados.',
      },
      {
        key: 'TV_E_RADIO',
        label: 'Entregas na TV Câmara e Rádio Câmara',
        placeholder: 'transmissão ao vivo das sessões e audiências com tradução em Libras e legendagem oculta, boletins jornalísticos ao longo da grade e mesas-redondas com parlamentares de diferentes bancadas e especialistas',
        exampleValue: 'transmissão integral ao vivo das sessões com janela de Libras e closed caption, flashes informativos na Rádio Câmara e programas de debate equilibrados entre situação, oposição e especialistas',
        hint: 'Diferencie linguagem audiovisual e radiofônica + acessibilidade.',
      },
      {
        key: 'CRITERIOS_ETICOS',
        label: 'Critérios éticos e de pluralidade',
        placeholder: 'equilíbrio rigoroso de tempo e espaço entre blocos parlamentares, checagem prévia de dados técnicos junto às consultorias legislativas e separação nítida entre informação factual e opinião',
        exampleValue: 'equidade na escuta de lideranças de diferentes espectros políticos, verificação de dados junto à Consultoria Legislativa e total aderência aos princípios da impessoalidade e do jornalismo público',
        hint: 'Mostre zelo com o Código de Ética dos Jornalistas e a Política Editorial da Câmara.',
      },
    ],
    paragraphs: [
      'PLANO EDITORIAL DE COBERTURA MULTIPLATAFORMA — PAUTA: {{PAUTA_LEGISLATIVA}}. Fundamentado nos princípios do jornalismo público e no Art. 37, § 1º, da Constituição Federal, este planejamento estabelece a atuação integrada dos veículos da Secretaria de Comunicação Social (SECOM) da Câmara dos Deputados.',
      '1. DIRETRIZ EDITORIAL E INTERESSE PÚBLICO: O eixo norteador da cobertura consiste em {{OBJETIVO_EDITORIAL}}. Para tanto, adota-se o modelo de redação convergente, no qual a apuração compartilhada alimenta narrativas adaptadas às especificidades de cada plataforma, evitando mera reprodução mecânica de conteúdos.',
      '2. ATUAÇÃO EM MEIOS DIGITAIS E AGÊNCIA CÂMARA: No ambiente on-line, serão priorizados {{AGENCIA_E_DIGITAL}}. A estratégia valoriza hipertextualidade, escaneabilidade, checagem de fatos e ferramentas de participação interativa, aproximando o processo legislativo do cotidiano do cidadão.',
      '3. COBERTURA AUDIOVISUAL E RADIOFÔNICA (TV E RÁDIO CÂMARA): Nos veículos de radiodifusão legislativa, a pauta será desenvolvida por meio de {{TV_E_RADIO}}. A inclusão comunicacional — mediante Libras, legendas e linguagem acessível — figura como requisito estruturante, e não acessório, de toda a grade.',
      '4. GOVERNANÇA ÉTICA, PLURALIDADE E AVALIAÇÃO: Toda a produção jornalística obedecerá a {{CRITERIOS_ETICOS}}. Ao final da etapa legislativa, os indicadores de alcance, tempo de permanência, participação cidadã e atendimento à imprensa subsidiarão relatório de aperfeiçoamento editorial contínuo.',
    ],
  },
  {
    id: 'mockup-questao-regimento',
    title: 'Questão Discursiva (20 linhas) — Regimento Interno e Processo Legislativo',
    shortTitle: 'Discursiva: RICD / Processo Leg. (20 linhas)',
    category: 'questao_discursiva',
    genreLabel: 'Questão Discursiva · Até 20 linhas · 15 pts',
    subjectTag: 'Regimento Interno · Processo Legislativo',
    maxLines: 20,
    maxScore: 15,
    whenToUse:
      'Use em questões curtas (até 20 linhas) sobre tramitação, urgência, poder conclusivo, comissões, medidas provisórias, vetos, sessões conjuntas ou conflito entre RICD e Regimento Comum (RCCN).',
    structureTips: [
      'Em 20 linhas NÃO faça introdução longa! Já na 1ª frase responda SIM/NÃO ou defina o instituto com a base normativa.',
      'Faça exatamente 1 parágrafo curto por quesito do enunciado (3 parágrafos de 5 a 6 linhas = 16 a 18 linhas perfeitas).',
      'Diferencie sempre Câmara (RICD) vs. Congresso Nacional (RCCN) quando o tema envolver sessão conjunta, veto ou MP.',
    ],
    slots: [
      {
        key: 'RESPOSTA_DIRETA_E_NORMA',
        label: 'Resposta objetiva + norma regente',
        placeholder: 'A proposição submetida ao caso concreto não pode tramitar em poder conclusivo, conforme o Art. 24, II, do RICD e o Art. 58, § 2º, I, da CF/88',
        exampleValue: 'A apreciação da matéria exige deliberação pelo Plenário, sendo inviável o rito conclusivo nas comissões, nos termos do Art. 24, II, do RICD e do Art. 58, § 2º, I, da CF/88',
        hint: 'Responda logo na 1ª linha sem enrolação!',
      },
      {
        key: 'DESENVOLVIMENTO_QUESITO_1',
        label: 'Explicação técnica do 1º quesito',
        placeholder: 'o Regimento Interno reserva expressamente ao Plenário projetos de lei complementar, projetos de código, proposições de iniciativa popular e matérias com pareceres divergentes entre comissões',
        exampleValue: 'o RICD exclui da competência conclusiva das comissões os projetos de lei complementar, de código, de iniciativa popular, em regime de urgência e aqueles que recebam pareceres divergentes',
        hint: 'Traga a regra exata e as exceções relevantes.',
      },
      {
        key: 'DESENVOLVIMENTO_QUESITO_2',
        label: 'Explicação técnica do 2º quesito / distinção-chave',
        placeholder: 'caso houvesse cabimento do rito conclusivo, ainda seria admissível recurso ao Plenário subscrito por 1/10 dos membros da Câmara no prazo de 5 sessões, garantindo a soberania plenária',
        exampleValue: 'mesmo nas hipóteses admitidas em poder conclusivo, 1/10 dos membros da Câmara pode interpor recurso ao Plenário no prazo de 5 sessões, afastando a dispensa do colegiado pleno',
        hint: 'Se houver prazo, quórum ou comparação RICD × RCCN, coloque aqui.',
      },
      {
        key: 'FECHAMENTO_APLICADO',
        label: 'Conclusão prática no caso concreto',
        placeholder: 'impõe-se o encaminhamento da matéria à pauta do Plenário, assegurada a prévia publicação dos pareceres para controle parlamentar e publicidade legislativa',
        exampleValue: 'conclui-se pela obrigatoriedade de submissão da proposição ao Plenário da Câmara, preservando-se a higidez formal do processo legislativo',
        hint: '1 a 2 linhas amarrando a resposta ao comando.',
      },
    ],
    paragraphs: [
      '{{RESPOSTA_DIRETA_E_NORMA}}. No desenho constitucional e regimental do processo legislativo brasileiro, a observância estrita das competências internas da Casa constitui condição de validade da deliberação parlamentar.',
      'Sob o aspecto procedimental, cumpre esclarecer que {{DESENVOLVIMENTO_QUESITO_1}}. Ademais, no que tange aos mecanismos de controle e salvaguarda deliberativa, destaca-se que {{DESENVOLVIMENTO_QUESITO_2}}.',
      'Portanto, aplicado o regime normativo à situação apresentada, {{FECHAMENTO_APLICADO}}.',
    ],
  },
  {
    id: 'mockup-questao-jornalismo',
    title: 'Questão Discursiva (20 linhas) — Jornalismo Público, Ética e Teorias da Comunicação',
    shortTitle: 'Discursiva: Jornalismo & Ética (20 linhas)',
    category: 'questao_discursiva',
    genreLabel: 'Questão Discursiva · Até 20 linhas · 15 pts',
    subjectTag: 'Comunicação Social · Teorias e Ética',
    maxLines: 20,
    maxScore: 15,
    whenToUse:
      'Use em questões discursivas de até 20 linhas sobre comunicação pública × governamental, teorias do jornalismo (gatekeeper, newsmaking, agenda-setting), sigilo da fonte, combate à desinformação ou critérios de noticiabilidade.',
    structureTips: [
      'Conceitue com precisão terminológica na 1ª frase (use autores/conceitos consagrados sem inventar citações).',
      'Estabeleça o contraste pedido pela banca (ex.: comunicação pública centrada no cidadão × comunicação governamental/propaganda).',
      'Traga uma aplicação concreta ao cotidiano da Câmara dos Deputados no parágrafo final.',
    ],
    slots: [
      {
        key: 'CONCEITO_CENTRAL',
        label: 'Definição técnica precisa do conceito',
        placeholder: 'A comunicação pública orienta-se pelo interesse coletivo, pela pluralidade de vozes e pelo direito do cidadão à informação verificável, distinguindo-se da comunicação governamental e da propaganda político-partidária',
        exampleValue: 'A comunicação pública tem como eixo o direito constitucional do cidadão à informação plural e transparente, distinguindo-se da comunicação governamental — voltada à agenda do Executivo — e da propaganda, de natureza persuasiva',
        hint: 'Defina já diferenciando conceitos vizinhos.',
      },
      {
        key: 'EIXO_TEORICO_ETICO',
        label: 'Fundamento teórico ou ético-legal',
        placeholder: 'à luz da teoria do newsmaking e dos critérios de noticiabilidade (valores-notícia), a seleção editorial no jornalismo legislativo prioriza relevância pública, impacto social e contraditório, com proteção constitucional ao sigilo da fonte (Art. 5º, XIV, CF/88) e vedação à censura (Art. 220)',
        exampleValue: 'sob a ótica das teorias do jornalismo (como agenda-setting e newsmaking) e do Art. 220 da CF/88, o compromisso ético exige apuração rigorosa, escuta plural, combate ativo à desinformação e respeito ao sigilo da fonte quando necessário ao exercício profissional',
        hint: 'Conecte teoria da comunicação + Constituição/ética.',
      },
      {
        key: 'APLICACAO_CAMARA',
        label: 'Aplicação prática no Parlamento',
        placeholder: 'na rotina da SECOM da Câmara, isso se traduz em linguagem simples, transparência ativa de votações e audiências, acessibilidade comunicacional e equilíbrio rigoroso entre bancadas',
        exampleValue: 'no cotidiano da Câmara dos Deputados, tais diretrizes concretizam-se na cobertura isenta de comissões e Plenário, na tradução didática de normas complexas e na checagem transparente de fatos com fontes primárias',
        hint: 'Mostre que você pensa como Analista Legislativo da Câmara.',
      },
    ],
    paragraphs: [
      '{{CONCEITO_CENTRAL}}. No âmbito do Estado Democrático de Direito, tal premissa vincula a atuação dos meios legislativos ao princípio da impessoalidade (Art. 37, § 1º, CF/88) e ao fortalecimento da cidadania.',
      'Sob o prisma técnico e deontológico, ressalta-se que {{EIXO_TEORICO_ETICO}}. Desse modo, afasta-se qualquer instrumentalização promocional da informação institucional, preservando a credibilidade editorial perante a sociedade.',
      'Em termos práticos, {{APLICACAO_CAMARA}}, consolidando o papel do jornalismo público como instrumento de controle social e participação democrática.',
    ],
  },
  {
    id: 'mockup-questao-constitucional-lai',
    title: 'Questão Discursiva (20 linhas) — Direito Constitucional, LAI, LGPD e CPI',
    shortTitle: 'Discursiva: Constitucional / LAI / LGPD (20 linhas)',
    category: 'questao_discursiva',
    genreLabel: 'Questão Discursiva · Até 20 linhas · 15 pts',
    subjectTag: 'Constitucional · Administrativo · LAI/LGPD',
    maxLines: 20,
    maxScore: 15,
    whenToUse:
      'Use em questões de 20 linhas envolvendo equilíbrio entre publicidade (LAI) e proteção de dados pessoais (LGPD), poderes e limites de CPI (reserva de jurisdição), liberdade de imprensa (Art. 220) ou atos administrativos.',
    structureTips: [
      'A banca Cebraspe ama a fórmula: "A regra é [X], porém sofre limitação / harmonização diante de [Y]".',
      'Em LAI × LGPD: publicidade é regra, sigilo é exceção; dados pessoais sensíveis exigem minimização/anonimização sem inviabilizar o interesse público.',
      'Em CPI: poderes de investigação próprios das autoridades judiciais, MAS sem violar a cláusula de reserva de jurisdição (interceptação telefônica, busca domiciliar, prisão fora de flagrante).',
    ],
    slots: [
      {
        key: 'REGRA_CONSTITUCIONAL',
        label: 'Princípio / regra constitucional central',
        placeholder: 'A publicidade constitui preceito geral da Administração Pública e do Poder Legislativo (Art. 37, caput, e Art. 5º, XXXIII, CF/88), sendo o sigilo admitido apenas em hipóteses legais estritas',
        exampleValue: 'A publicidade dos atos públicos constitui a regra geral (Art. 37, caput, CF/88 e Lei nº 12.527/2011), admitindo-se restrições apenas para resguardar direitos fundamentais ou segurança imprescindível da sociedade e do Estado',
        hint: 'Comece afirmando a regra geral com segurança.',
      },
      {
        key: 'HARMONIZACAO_LIMITE',
        label: 'Harmonização / limite jurídico aplicável',
        placeholder: 'a harmonização entre a Lei de Acesso à Informação (Lei nº 12.527/2011) e a LGPD (Lei nº 13.709/2018) impõe que dados pessoais excessivos ou sensíveis sejam anonimizados ou tarjados, mantendo-se íntegro o núcleo de interesse público',
        exampleValue: 'a compatibilização entre a LAI e a LGPD (Lei nº 13.709/2018) exige o fornecimento da informação de interesse coletivo acompanhado de ocultação ou anonimização de dados pessoais desnecessários à finalidade pública, sob os princípios da necessidade e adequação',
        hint: 'Mostre equilíbrio técnico — Cebraspe penaliza extremismos.',
      },
      {
        key: 'SOLUCAO_CASO',
        label: 'Solução concreta exigida pelo enunciado',
        placeholder: 'o pedido de acesso não deve ser indeferido integralmente, mas atendido mediante fornecimento parcial com proteção dos dados pessoais restritos, respeitando os prazos legais (20 dias, prorrogáveis por mais 10 mediante justificativa)',
        exampleValue: 'deve-se deferir o acesso aos registros públicos no prazo legal de até 20 dias (prorrogável por mais 10, justificadamente), aplicando-se tarjamento apenas aos dados pessoais protegidos, sem frustrar o controle social',
        hint: 'Conclua resolvendo objetivamente o caso proposto.',
      },
    ],
    paragraphs: [
      '{{REGRA_CONSTITUCIONAL}}. No Estado Democrático de Direito, os direitos fundamentais e as prerrogativas institucionais devem ser interpretados segundo o princípio da concordância prática, evitando-se o sacrifício absoluto de qualquer bem jurídico protegido.',
      'À luz dessa diretriz, observa-se no caso em exame que {{HARMONIZACAO_LIMITE}}. Tal equilíbrio preserva simultaneamente a transparência administrativa e a segurança jurídica dos envolvidos.',
      'Consequentemente, como solução juridicamente adequada à situação descrita, {{SOLUCAO_CASO}}.',
    ],
  },
  {
    id: 'mockup-questao-parlamento-aberto',
    title: 'Questão Discursiva (20 linhas) — Parlamento Aberto, Dados Abertos e Controle Social',
    shortTitle: 'Discursiva: Parlamento Aberto & Dados (20 linhas)',
    category: 'questao_discursiva',
    genreLabel: 'Questão Discursiva · Até 20 linhas · 15 pts',
    subjectTag: 'Administração Pública · TI & Dados · Política',
    maxLines: 20,
    maxScore: 15,
    whenToUse:
      'Use em questões interdisciplinares sobre governança pública, dados abertos legislativos, accountability, participação cidadã (e-Democracia) e modernização da comunicação parlamentar.',
    structureTips: [
      'Use o vocabulário de governança: transparência ativa, accountability (vertical e horizontal), dados abertos legíveis por máquina e participação social.',
      'Diferencie transparência ativa (divulgação espontânea) de transparência passiva (mediante pedido via e-SIC).',
      'Conecte dados abertos ao jornalismo de dados e à fiscalização cidadã.',
    ],
    slots: [
      {
        key: 'CONCEITO_GOVERNANCA',
        label: 'Conceito de Parlamento Aberto / Accountability',
        placeholder: 'O conceito de Parlamento Aberto articula transparência ativa, prestação de contas (accountability), participação cidadã e uso de tecnologias cívicas para ampliar a legitimidade das decisões legislativas',
        exampleValue: 'O modelo de Parlamento Aberto fundamenta-se na combinação entre transparência ativa, accountability, inovação tecnológica e participação direta da sociedade no ciclo de elaboração das leis',
        hint: 'Cite os 3 pilares: transparência, participação e accountability.',
      },
      {
        key: 'MECANISMOS_PRATICOS',
        label: 'Ferramentas e formatos técnicos',
        placeholder: 'a disponibilização de informações em formato aberto e legível por máquina (APIs, CSV e JSON), somada a plataformas interativas como o portal e-Democracia, permite tanto o jornalismo de dados quanto o acompanhamento em tempo real das proposições',
        exampleValue: 'a abertura de bases em formatos legíveis por máquina (JSON, CSV e APIs públicas), aliada a ferramentas participativas como enquetes e audiências interativas, viabiliza o jornalismo de dados e o controle social contínuo',
        hint: 'Mencione formatos abertos (JSON/CSV/API) e transparência ativa × passiva.',
      },
      {
        key: 'RESULTADO_DEMOCRATICO',
        label: 'Ganho institucional e democrático',
        placeholder: 'reduz-se a assimetria informacional entre representantes e representados, fortalecendo a integridade institucional e a qualidade das políticas públicas aprovadas pelo Congresso',
        exampleValue: 'mitiga-se a assimetria de informação entre o Legislativo e a população, elevando a confiança institucional, a prevenção de desvios e a qualidade deliberativa das leis',
        hint: 'Feche conectando técnica à democracia.',
      },
    ],
    paragraphs: [
      '{{CONCEITO_GOVERNANCA}}. Diferentemente da transparência meramente passiva — acionada apenas após requerimento —, a transparência ativa exige que o Poder Legislativo antecipe dados compreensíveis e auditáveis à sociedade.',
      'Na dimensão operacional, {{MECANISMOS_PRATICOS}}. Para que a abertura seja efetiva, contudo, é indispensável combinar acessibilidade técnica com linguagem simples, evitando barreiras que excluam parcelas da população.',
      'Dessa maneira, {{RESULTADO_DEMOCRATICO}}.',
    ],
  },
];

export const OFFICIAL_FORMAT_PROMPTS: CebraspeDiscursivaPrompt[] = [
  {
    id: 'prompt-peca-crise-secom',
    title: 'Peça Técnica (50 linhas · 30 pts) — Plano de Gestão de Crise na SECOM',
    category: 'peca_tecnica',
    subjectTag: 'Comunicação Pública · SECOM',
    maxLines: 50,
    maxScore: 30,
    recommendedMockupId: 'mockup-plano-crise',
    situation:
      'Durante a votação de um projeto de lei em regime de urgência no Plenário da Câmara dos Deputados, viraliza em redes sociais um vídeo editado afirmando falsamente que a Casa aprovou o texto "em sessão secreta, sem divulgação de votos e com sigilo de 100 anos". Veículos da imprensa nacional passam a cobrar posicionamento imediato e parlamentares de blocos distintos fazem declarações conflitantes.',
    command:
      'Na condição de Analista Legislativo (Comunicação Social — Jornalismo) lotado na SECOM da Câmara dos Deputados, elabore um Plano Técnico de Comunicação Pública e Gestão de Crise (até 50 linhas), contemplando obrigatoriamente: (1) fundamentação constitucional e normativa aplicável (Art. 37, § 1º, CF/88 e LAI); (2) diagnóstico de risco e mapeamento de públicos; (3) medidas imediatas de governança da resposta e porta-voz; (4) estratégia multiplataforma nos veículos da Câmara com acessibilidade; e (5) indicadores de monitoramento e lições pós-crise.',
    espelhoTopics: [
      'Fundamentação no Art. 37, § 1º, CF/88 (impessoalidade e caráter informativo/educativo) e Lei nº 12.527/2011 (LAI)',
      'Diagnóstico claro do risco reputacional e segmentação de públicos (imprensa, cidadãos, servidores, parlamentares)',
      'Ações imediatas: checagem documental na Secretaria-Geral da Mesa, unidade de discurso e porta-voz técnico único',
      'Convergência real entre Agência Câmara, TV Câmara (Libras/legendas), Rádio Câmara e redes com links de dados abertos',
      'Indicadores mensuráveis de monitoramento e protocolo de avaliação pós-crise',
    ],
  },
  {
    id: 'prompt-peca-parecer-conclusivo',
    title: 'Peça Técnica (50 linhas · 30 pts) — Nota Técnica sobre Poder Conclusivo e Publicidade',
    category: 'peca_tecnica',
    subjectTag: 'RICD · Processo Legislativo',
    maxLines: 50,
    maxScore: 30,
    recommendedMockupId: 'mockup-parecer-tecnico',
    situation:
      'Uma Comissão Permanente da Câmara dos Deputados aprova um Projeto de Lei Complementar sob o argumento de que o rito do poder conclusivo dispensaria a votação pelo Plenário. Em paralelo, assessores sugerem restringir a cobertura ao vivo da reunião deliberativa para evitar pressão externa. A Mesa Diretora solicita uma Nota Técnica orientadora.',
    command:
      'Redija uma Nota Técnica (até 50 linhas) endereçada à Mesa Diretora abordando: (1) se o Projeto de Lei Complementar admite tramitação em poder conclusivo segundo a CF/88 e o RICD; (2) quais hipóteses afastam a apreciação conclusiva e como funciona o recurso ao Plenário; (3) a legalidade da proposta de restrição à publicidade das reuniões; e (4) o encaminhamento técnico e de comunicação institucional recomendado.',
    espelhoTopics: [
      'Inviabilidade do poder conclusivo para Projeto de Lei Complementar (Art. 24, II, RICD — reserva de Plenário)',
      'Elenco das principais exceções ao poder conclusivo (PEC, PLP, código, iniciativa popular, pareceres divergentes) e recurso de 1/10 em 5 sessões',
      'Ilegalidade da restrição injustificada à publicidade das reuniões (princípio da publicidade, Art. 37 CF/88 e transparência ativa)',
      'Conclusão opinativa clara com encaminhamento ao Plenário e diretriz de cobertura jornalística esclarecedora',
    ],
  },
  {
    id: 'prompt-peca-nota-oficial',
    title: 'Peça Técnica (50 linhas · 30 pts) — Nota Oficial + Estratégia de Imprensa',
    category: 'peca_tecnica',
    subjectTag: 'Assessoria de Imprensa · Redação Oficial',
    maxLines: 50,
    maxScore: 30,
    recommendedMockupId: 'mockup-nota-oficial',
    situation:
      'Um portal de notícias publica reportagem com dados imprecisos sobre os custos de transmissão em Libras e acessibilidade dos canais da Câmara dos Deputados, sugerindo ausência de transparência nos contratos. A reportagem repercute rapidamente em telejornais e redes sociais.',
    command:
      'Elabore, em até 50 linhas: Parte I — uma Nota Oficial de Esclarecimento da Câmara dos Deputados em linguagem impessoal, objetiva e verificável; e Parte II — a fundamentação técnica da estratégia de relacionamento com a imprensa adotada pela SECOM, abordando isonomia, pirâmide invertida, transparência ativa (LAI) e respeito à liberdade de imprensa (Art. 220, CF/88).',
    espelhoTopics: [
      'Nota Oficial em 3ª pessoa, impessoal, sem tom combativo contra a imprensa, usando pirâmide invertida',
      'Indicação expressa de dados verificáveis e transparência ativa (Portal de Transparência / LAI)',
      'Abertura de canais oficiais de atendimento (Assessoria de Imprensa e e-SIC)',
      'Fundamentação técnica abordando isonomia entre veículos, impessoalidade (Art. 37, § 1º) e liberdade de imprensa (Art. 220)',
    ],
  },
  {
    id: 'prompt-q1-ricd-rccn',
    title: 'Questão Discursiva 1 (20 linhas · 15 pts) — RICD vs. Regimento Comum e Veto',
    category: 'questao_discursiva',
    subjectTag: 'RICD · Regimento Comum',
    maxLines: 20,
    maxScore: 15,
    recommendedMockupId: 'mockup-questao-regimento',
    situation:
      'Após aprovação de um projeto de lei nas duas Casas do Congresso Nacional, o Presidente da República veta parcialmente o texto. Na cobertura jornalística, um estagiário afirma que o veto será votado primeiro na Câmara dos Deputados, sob o Regimento Interno da Câmara, em votação secreta, exigindo maioria simples para derrubada.',
    command:
      'Em até 20 linhas, corrija tecnicamente as imprecisões da afirmação acima, esclarecendo: (1) qual órgão e qual regimento regem a apreciação do veto presidencial; (2) o prazo constitucional, o quórum de rejeição e a modalidade de votação vigente; e (3) a consequência do escoamento do prazo sem deliberação.',
    espelhoTopics: [
      'Apreciação em sessão conjunta do Congresso Nacional, regida pela CF/88 (Art. 66, § 4º) e pelo Regimento Comum (RCCN), e não apenas pelo RICD',
      'Prazo de 30 dias do recebimento, votação ABERTA/ostensiva (EC 76/2013) e quórum de MAIORIA ABSOLUTA dos Deputados e Senadores (não maioria simples)',
      'Esgotado o prazo sem deliberação, o veto entra na ordem do dia da sessão imediata, sobrestadas as demais proposições até sua votação final',
    ],
  },
  {
    id: 'prompt-q2-comunicacao-etica',
    title: 'Questão Discursiva 2 (20 linhas · 15 pts) — Comunicação Pública × Governamental e Ética',
    category: 'questao_discursiva',
    subjectTag: 'Comunicação Pública · Ética Jornalística',
    maxLines: 20,
    maxScore: 15,
    recommendedMockupId: 'mockup-questao-jornalismo',
    situation:
      'Durante ano pré-eleitoral, a equipe editorial de uma emissora legislativa recebe sugestão para destacar com maior tempo de tela os pronunciamentos de parlamentares da Mesa Diretora e suprimir críticas feitas por minorias em audiência pública, sob a justificativa de "preservar a imagem institucional".',
    command:
      'Em até 20 linhas, analise a proposta sob a ótica da comunicação pública, diferenciando-a da comunicação governamental e da propaganda, e apresente os fundamentos constitucionais e deontológicos que orientam a conduta do jornalista legislativo diante do pedido.',
    espelhoTopics: [
      'Distinção conceitual precisa entre comunicação pública (interesse do cidadão e pluralidade), comunicação governamental e propaganda',
      'Fundamentação no Art. 37, § 1º (impessoalidade e vedação à promoção pessoal) e Art. 220 da CF/88 (liberdade de informação e vedação à censura)',
      'Aplicação concreta: pluralidade de vozes, equilíbrio entre maioria e minorias parlamentares e independência editorial do jornalismo público',
    ],
  },
  {
    id: 'prompt-q3-lai-lgpd',
    title: 'Questão Discursiva 3 (20 linhas · 15 pts) — Harmonização entre LAI e LGPD na Câmara',
    category: 'questao_discursiva',
    subjectTag: 'Direito Constitucional · LAI & LGPD',
    maxLines: 20,
    maxScore: 15,
    recommendedMockupId: 'mockup-questao-constitucional-lai',
    situation:
      'Um jornalista investigativo protocola pedido via e-SIC solicitando cópia integral de contratos e relatórios de viagens oficiais pagos com recursos públicos, nos quais constam nomes de servidores, valores pagos e também números de CPF completo, endereço residencial e dados bancários pessoais.',
    command:
      'Em até 20 linhas, responda como a Câmara dos Deputados deve proceder à luz da Lei de Acesso à Informação (LAI) e da Lei Geral de Proteção de Dados (LGPD), indicando: (1) se o pedido deve ser negado integralmente ou atendido parcialmente; (2) quais dados devem ser públicos e quais devem ser protegidos; e (3) o prazo legal de resposta.',
    espelhoTopics: [
      'Não cabe indeferimento integral: prevalece a publicidade dos gastos públicos combinada com a proteção de dados pessoais sensíveis/excessivos',
      'Divulgação de nome funcional, objeto, valores e justificativa pública + tarjamento/anonimização de CPF completo, endereço residencial e dados bancários pessoais',
      'Prazo legal da LAI: resposta imediata se disponível ou em até 20 dias, prorrogáveis por mais 10 dias mediante justificativa expressa',
    ],
  },
];

export function fillMockupTemplate(
  mockup: DiscursivaMockup,
  values: Record<string, string>,
  useExampleFallback = false
): string {
  return mockup.paragraphs
    .map((p) =>
      p.replace(/\{\{([A-Z0-9_]+)\}\}/g, (_match, key: string) => {
        const custom = values[key]?.trim();
        if (custom) return custom;
        const slot = mockup.slots.find((s) => s.key === key);
        if (!slot) return `[${key}]`;
        return useExampleFallback ? slot.exampleValue : `[PREENCHER: ${slot.label.toUpperCase()}]`;
      })
    )
    .join('\n\n');
}
