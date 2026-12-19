export interface FormattedChapterBlock {
  kind: 'heading' | 'paragraph' | 'list' | 'page_marker';
  text?: string;
  items?: string[];
  pageNumber?: number;
  rawSourceIndex: number;
}

const NOISE_LINE_PATTERNS: RegExp[] = [
  /^\s*www\.[a-z0-9.-]+\.[a-z]{2,}\S*\s*$/i,
  /^\s*https?:\/\/\S+\s*$/i,
  /^\s*(?:estrat[ée]gia\s+concursos|gran\s+cursos|dire[çc][ãa]o\s+concursos|qconcursos|tecconcursos)\b[^.]{0,140}$/i,
  /^\s*p[áa]gina\s+\d+\s*(?:de|\/)\s*\d+\s*$/i,
  /^\s*\d+\s*(?:de|\/)\s*\d+\s*$/i,
  /^\s*-\s*\d+\s*-\s*$/,
  /^\s*\d{1,4}\s*$/,
  /^\s*\d{3}\.\d{3}\.\d{3}-\d{2}\s*$/,
  /^\s*[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\s*$/i,
  /^\s*todos\s+os\s+direitos\s+reservados[^.]{0,80}$/i,
  /^\s*c[âa]mara\s+dos\s+deputados\s*\([^)]+\)\s*[-–—]?.{0,120}\d+\s*(?:\/\s*\d+)?\s*$/i,
  /^\s*.{0,120}(?:p[óo]s|pr[ée])[-\s]+edital\s+20\d{2}.{0,160}\b\d{1,3}\s*\/\s*\d{2,4}\s*$/i,
  /^\s*.{0,120}\((?:comunica[çc][ãa]o\s+social|jornalismo|analista\s+legislativo)[^)]*\)\s*\d{1,3}\s*\/\s*\d{2,4}\s*$/i,
  /^\s*prof\.?\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ][^\n]{2,65}\s*$/i,
  /^\s*aula\s+\d{1,2}\s*$/i,
];

const INLINE_NOISE_PATTERNS: RegExp[] = [
  /\bwww\.estrategiaconcursos\.com\.br\b/gi,
  /\bwww\.grancursosonline\.com\.br\b/gi,
  /\bwww\.direcaoconcursos\.com\.br\b/gi,
  /\bEstrat[ée]gia\s+Concursos\s*\|\s*[^.\n]{0,80}/gi,
  /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g,
  /\b(?:p[áa]gina|p[áa]g\.)\s*\d+\s+de\s+\d+\b/gi,
  // Course PDF running footers accidentally glued inline into sentences (e.g. "Comissões Parte 01 - pós edital 2026 Regimento Interno para Câmara dos Deputados (Comunicação Social – Jornalismo) 4/125")
  /(?:[A-ZÁÉÍÓÚÂÊÔÃÕÇ][A-Za-zÀ-ÿ0-9\s/–-]{2,65}\s*[-–—]\s*)?(?:p[óo]s|pr[ée])[-\s]+edital\s+20\d{2}\s+[^\n.!?]{4,160}?\b\d{1,3}\s*\/\s*\d{2,4}\b/gi,
  /(?:Regimento\s+Interno|Direito\s+\w+|L[íi]ngua\s+Portuguesa|Comunica[çc][ãa]o\s+Social|Racioc[íi]nio\s+L[óo]gico|Administra[çc][ãa]o)[^\n.!?]{0,90}?C[âa]mara\s+dos\s+Deputados\s*\([^)]+\)\s*\d{1,3}\s*\/\s*\d{2,4}\b/gi,
  /\bC[âa]mara\s+dos\s+Deputados\s*\([^)]{3,65}\)\s*\d{1,3}\s*\/\s*\d{2,4}\b/gi,
];

/**
 * Strips common PDF headers/footers, fixes broken hyphenation & spacing, and normalizes punctuation.
 */
export function cleanRawPdfText(raw: string): string {
  if (!raw) return '';

  // Remove soft hyphens & fix words broken across line breaks (e.g. "cons-\ntituição" or "cons- tituição")
  let text = raw
    .replace(/\u00AD/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/([A-Za-zÀ-ÿ]{2,})-\s*\n\s*([a-zà-ÿ]{2,})/g, '$1$2')
    .replace(/([A-Za-zÀ-ÿ]{3,})-\s+([a-zà-ÿ]{2,})/g, (_match, left: string, right: string) => {
      // Preserve real Portuguese enclisis/compound hyphens like "trata-se", "artigo-base", "não-cumulativo"
      const enclitics = /^(se|lo|la|los|las|lhe|lhes|me|te|nos|vos|no|na|nos|nas)$/i;
      const keepPrefixes = /^(ex|vice|sub|pr[ée]|p[óo]s|pr[óo]|anti|auto|contra|extra|infra|inter|intra|macro|micro|mini|multi|neo|semi|sobre|super|supra|ultra|n[ãa]o|bem|mal)$/i;
      if (enclitics.test(right) || keepPrefixes.test(left)) {
        return `${left}-${right}`;
      }
      return `${left}${right}`;
    });

  // Remove noisy running header/footer lines
  const lines = text.split('\n');
  const keptLines: string[] = [];
  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+/g, ' ').trim();
    if (!line) {
      keptLines.push('');
      continue;
    }
    if (NOISE_LINE_PATTERNS.some((rx) => rx.test(line))) {
      continue;
    }
    keptLines.push(line);
  }

  text = keptLines.join('\n');

  for (const rx of INLINE_NOISE_PATTERNS) {
    text = text.replace(rx, ' ');
  }

  // Fix spacing before punctuation and collapsed spaces
  text = text
    .replace(/[ \t]+([,.;:!?])/g, '$1')
    .replace(/([(\[])[ \t]+/g, '$1')
    .replace(/[ \t]+([)\]])/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return text;
}

function isLikelyHeadingLine(line: string): boolean {
  const trimmed = line.trim();
  if (trimmed.length < 4 || trimmed.length > 110) return false;
  if (/[.!?]$/.test(trimmed) && !/^\d+(?:\.\d+)*\.?\s+/.test(trimmed)) return false;

  // Explicit legal or textbook headings
  if (
    /^(?:CAP[ÍI]TULO|T[ÍI]TULO|SE[ÇC][ÃA]O|SUBSE[ÇC][ÃA]O|M[ÓO]DULO|UNIDADE|PARTE|T[ÓO]PICO)\s+[0-9IVXLC]+/i.test(
      trimmed
    )
  ) {
    return true;
  }
  if (/^\d{1,2}(?:\.\d{1,2}){0,2}\s*[-–.)]?\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ][^\n]{3,95}$/.test(trimmed)) {
    return true;
  }
  // Short ALL-CAPS section title
  const letters = trimmed.replace(/[^A-Za-zÀ-ÿ]/g, '');
  if (
    letters.length >= 6 &&
    trimmed.length <= 78 &&
    letters === letters.toUpperCase() &&
    !/^(CERTO|ERRADO|GABARITO|COMENT[ÁA]RIO)/.test(trimmed)
  ) {
    return true;
  }
  return false;
}

function isListItemLine(line: string): boolean {
  const t = line.trim();
  return /^(?:[•●▪▸►‣◦-]\s+|\(?[a-z]\)\s+|[IVXLCDM]{1,5}\s*[-–.)]\s+|\d{1,2}\)\s+|§\s*\d+[º°o]?\s*[-–.]?\s+)/.test(
    t
  );
}

const TRAILING_ABBREV_RX =
  /\b(?:arts?|inc|par|dr|dra|prof|profa|sr|sra|obs|ex|fig|tab|cap|sec|vol|ref|p|pp|n|no|nº|fls|etc|min|max|seg|tel|cel|gov|dep|sen|pres|const|reg|res|dec|est|fed|mun)\.$/i;

function endsWithTerminalPunctuation(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (TRAILING_ABBREV_RX.test(trimmed)) return false;
  return /[.!?:;»”")\]…]$/.test(trimmed);
}

function startsAsContinuation(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  // Starts with lowercase letter, comma/semicolon/closing paren, digit (e.g. "58..." right after "art."), or Portuguese connector
  if (/^[a-zà-ÿ,;)\]]/.test(t)) return true;
  if (/^\d+[º°o]?\b/.test(t) && !/^\d{1,2}\.\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(t)) return true;
  return /^(?:e|ou|mas|por[ée]m|contudo|todavia|entretanto|logo|portanto|assim|al[ée]m disso|ou seja|isto [ée]|pois|porque|que|qual|quais|onde|cujo|cuja|quando|enquanto|caso|salvo|exceto|bem como|no entanto)\b/i.test(
    t
  );
}

/**
 * Splits a long, dense paragraph (> 460 chars) into comfortable 2-4 sentence reading chunks
 * for TDAH-friendly readability while preserving complete continuity.
 */
function splitLongParagraphComfortably(paragraph: string): string[] {
  const clean = paragraph.replace(/\s+/g, ' ').trim();
  if (clean.length <= 480) return [clean];

  // Protect common Portuguese abbreviations (Art., Inc., Par., Dr., Prof., nº, etc.) before splitting sentences
  const protectedText = clean
    .replace(
      /\b(Art|Arts|Inc|Par|Dr|Dra|Prof|Profa|Sr|Sra|Obs|Ex|Fig|Tab|Cap|Sec|Vol|Ref|p|pp|n|no|nº|fls|etc)\./gi,
      '$1§DOT§'
    )
    .replace(/(\d)\.(\d)/g, '$1§DOT§$2');

  const rawSentences = protectedText
    .split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ"“(\[*])/)
    .map((s) => s.replace(/§DOT§/g, '.').trim())
    .filter(Boolean);

  if (rawSentences.length <= 2) return [clean];

  const chunks: string[] = [];
  let current = '';
  for (const sentence of rawSentences) {
    if (!current) {
      current = sentence;
    } else if (current.length + sentence.length + 1 <= 420) {
      current = `${current} ${sentence}`;
    } else {
      chunks.push(current);
      current = sentence;
    }
  }
  if (current) chunks.push(current);

  // Avoid leaving a tiny trailing orphan sentence alone
  if (chunks.length >= 2 && chunks[chunks.length - 1].length < 110) {
    const last = chunks.pop()!;
    chunks[chunks.length - 1] = `${chunks[chunks.length - 1]} ${last}`;
  }

  return chunks;
}

/**
 * Detects lines that repeat identically (ignoring page numbers) at the top/bottom of multiple pages
 * so running headers/footers from any PDF template are removed cleanly even on cached extractions.
 */
function detectRepeatingEdgeLines(
  pages: Array<{ pageNumber: number; text: string }>
): Set<string> {
  if (pages.length < 3) return new Set();
  const norm = (s: string) => s.toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ').trim();
  const counts = new Map<string, number>();

  for (const page of pages) {
    const lines = page.text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const seen = new Set<string>();
    const edgeLines = [...lines.slice(0, 3), ...lines.slice(Math.max(3, lines.length - 3))];
    for (const ln of edgeLines) {
      const sig = norm(ln);
      if (sig.length >= 5 && !seen.has(sig)) {
        seen.add(sig);
        counts.set(sig, (counts.get(sig) ?? 0) + 1);
      }
    }
  }

  const threshold = Math.max(2, Math.ceil(pages.length * 0.35));
  const repeating = new Set<string>();
  for (const [sig, c] of counts.entries()) {
    if (c >= threshold) repeating.add(sig);
  }
  return repeating;
}

/**
 * Converts cleaned multi-page PDF text into continuous, well-formed reading paragraphs & headings.
 * Used by localLessonBuilder when creating new or rebuilt lessons from PDFs.
 */
export function buildContinuousParagraphsFromPages(
  pages: Array<{ pageNumber: number; text: string }>
): string[] {
  const repeatingEdges = detectRepeatingEdgeLines(pages);
  const normEdge = (s: string) => s.toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ').trim();

  const rawParagraphs: Array<{ text: string; pageNumber: number; isHeading: boolean; isList: boolean }> = [];

  for (const page of pages) {
    // Strip repeating top/bottom header/footer lines detected across this page group
    const preFilteredLines = page.text.split('\n');
    const nonEmptyCount = preFilteredLines.filter((l) => l.trim().length > 0).length;
    let nonEmptySeen = 0;
    const strippedPageText = preFilteredLines
      .filter((rawLine) => {
        const trimmed = rawLine.trim();
        if (!trimmed) return true;
        nonEmptySeen += 1;
        const isEdge = nonEmptySeen <= 3 || nonEmptySeen > nonEmptyCount - 3;
        if (isEdge && repeatingEdges.has(normEdge(trimmed))) {
          return false;
        }
        return true;
      })
      .join('\n');

    const cleaned = cleanRawPdfText(strippedPageText);
    if (!cleaned) {
      rawParagraphs.push({
        text: `[Página ${page.pageNumber}] Página sem camada de texto selecionável (imagem ou digitalização). Use o botão da página abaixo para consultar o PDF original.`,
        pageNumber: page.pageNumber,
        isHeading: false,
        isList: false,
      });
      continue;
    }

    // Reconstruct true paragraphs: double newline = paragraph break, single newline = wrapped line inside same paragraph!
    const lines = cleaned.split('\n');
    let buffer = '';
    const flushBuffer = () => {
      const trimmed = buffer.replace(/\s+/g, ' ').trim();
      if (trimmed.length >= 1) {
        rawParagraphs.push({
          text: trimmed,
          pageNumber: page.pageNumber,
          isHeading: isLikelyHeadingLine(trimmed),
          isList: isListItemLine(trimmed),
        });
      }
      buffer = '';
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        // Real blank line (vertical gap in PDF) — flush paragraph
        flushBuffer();
        continue;
      }

      if (isLikelyHeadingLine(line)) {
        flushBuffer();
        rawParagraphs.push({
          text: line,
          pageNumber: page.pageNumber,
          isHeading: true,
          isList: false,
        });
        continue;
      }

      if (isListItemLine(line)) {
        flushBuffer();
        buffer = line;
        continue;
      }

      if (!buffer) {
        buffer = line;
      } else if (!endsWithTerminalPunctuation(buffer) || startsAsContinuation(line)) {
        // Wrapped mid-sentence — join seamlessly without breaking!
        buffer = `${buffer} ${line}`;
      } else {
        // Single newline after a complete sentence (normal PDF visual wrap inside a multi-sentence paragraph)
        // Join into the same paragraph; comfortable chunking happens later ONLY at full sentence boundaries!
        buffer = `${buffer} ${line}`;
      }
    }
    flushBuffer();
  }

  // Cross-page continuity repair: stitch sentences that wrapped from the end of Page N to the start of Page N+1!
  const stitched: Array<{ text: string; pageNumber: number; isHeading: boolean; isList: boolean }> = [];
  for (const item of rawParagraphs) {
    const prev = stitched[stitched.length - 1];
    if (
      prev &&
      !prev.isHeading &&
      !item.isHeading &&
      !item.isList &&
      !item.text.startsWith('[Página ') &&
      (!endsWithTerminalPunctuation(prev.text) || startsAsContinuation(item.text))
    ) {
      prev.text = `${prev.text} ${item.text}`.replace(/\s+/g, ' ').trim();
    } else {
      stitched.push({ ...item });
    }
  }

  // Emit clean, comfortably sized paragraphs with unobtrusive page markers only at clean boundaries
  const output: string[] = [];
  let lastMarkedPage: number | null = null;

  for (const item of stitched) {
    if (item.text.startsWith('[Página ')) {
      output.push(item.text);
      lastMarkedPage = item.pageNumber;
      continue;
    }

    if (item.isHeading) {
      if (lastMarkedPage !== item.pageNumber) {
        output.push(`[[PAGE:${item.pageNumber}]]`);
        lastMarkedPage = item.pageNumber;
      }
      output.push(`### ${item.text}`);
      continue;
    }

    if (lastMarkedPage !== item.pageNumber) {
      output.push(`[[PAGE:${item.pageNumber}]]`);
      lastMarkedPage = item.pageNumber;
    }

    if (item.isList) {
      output.push(item.text);
      continue;
    }

    const comfortable = splitLongParagraphComfortably(item.text);
    for (const chunk of comfortable) {
      output.push(chunk);
    }
  }

  return output;
}

/**
 * Reconstructs and organizes ANY chapter's existing paragraphs array at render time!
 * Fixes ALREADY-SAVED Drive lessons that had broken mid-sentence splits, raw `[Página X]`
 * prefixes interrupting sentences, PDF headers/watermarks, and giant unformatted blocks.
 */
export function structureChapterParagraphs(rawParagraphs: string[]): FormattedChapterBlock[] {
  if (!rawParagraphs || rawParagraphs.length === 0) return [];

  // Step 1: Parse each stored paragraph, extract embedded page markers, and clean PDF noise
  const normalized: Array<{
    text: string;
    pageNumber?: number;
    isHeading: boolean;
    isList: boolean;
    rawSourceIndex: number;
  }> = [];

  for (let i = 0; i < rawParagraphs.length; i++) {
    const raw = rawParagraphs[i] ?? '';
    const trimmed = raw.trim();
    if (!trimmed) continue;

    // Explicit structured page marker
    const explicitPage = trimmed.match(/^\[\[PAGE:(\d+)\]\]$/);
    if (explicitPage) {
      normalized.push({
        text: '',
        pageNumber: Number(explicitPage[1]),
        isHeading: false,
        isList: false,
        rawSourceIndex: i,
      });
      continue;
    }

    // Explicit heading marker
    if (trimmed.startsWith('### ')) {
      normalized.push({
        text: cleanRawPdfText(trimmed.slice(4).trim()),
        isHeading: true,
        isList: false,
        rawSourceIndex: i,
      });
      continue;
    }

    // Legacy `[Página N] ...` prefix (or embedded `[Página N]`) from older localLessonBuilder
    let pageNumber: number | undefined;
    let body = trimmed;
    const legacyPage = body.match(/^\[P[áa]gina\s+(\d+)\]\s*(.*)$/i);
    if (legacyPage) {
      pageNumber = Number(legacyPage[1]);
      body = legacyPage[2].trim();
    } else {
      const embeddedPage = body.match(/\[P[áa]gina\s+(\d+)\]/i);
      if (embeddedPage) {
        pageNumber = Number(embeddedPage[1]);
        body = body.replace(/\[P[áa]gina\s+\d+\]\s*/gi, ' ').trim();
      }
    }

    const cleaned = cleanRawPdfText(body).replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!cleaned || cleaned.length < 2) continue;

    normalized.push({
      text: cleaned,
      pageNumber,
      isHeading: isLikelyHeadingLine(cleaned),
      isList: isListItemLine(cleaned),
      rawSourceIndex: i,
    });
  }

  // Step 2: Repair broken sentence continuity across legacy paragraphs AND across page markers!
  const repaired: typeof normalized = [];
  for (const item of normalized) {
    // Pure page marker
    if (!item.text && item.pageNumber !== undefined) {
      repaired.push(item);
      continue;
    }

    // Find the last textual item even if a page marker sits between the two halves of a broken sentence
    let lastTextIdx = -1;
    for (let k = repaired.length - 1; k >= 0; k--) {
      if (repaired[k].text) {
        lastTextIdx = k;
        break;
      }
    }
    const prev = lastTextIdx >= 0 ? repaired[lastTextIdx] : undefined;

    if (
      prev &&
      !prev.isHeading &&
      !item.isHeading &&
      !item.isList &&
      !prev.isList &&
      (!endsWithTerminalPunctuation(prev.text) || startsAsContinuation(item.text))
    ) {
      // Stitch broken sentence smoothly!
      prev.text = `${prev.text} ${item.text}`.replace(/\s+/g, ' ').trim();
      // Preserve any new pageNumber as a clean marker AFTER the completed paragraph
      if (item.pageNumber !== undefined && item.pageNumber !== prev.pageNumber) {
        repaired.push({
          text: '',
          pageNumber: item.pageNumber,
          isHeading: false,
          isList: false,
          rawSourceIndex: item.rawSourceIndex,
        });
      }
      continue;
    }

    repaired.push({ ...item });
  }

  // Step 3: Build final clean visual blocks (headings, grouped lists, comfortable paragraphs, quiet page markers)
  const blocks: FormattedChapterBlock[] = [];
  let lastPageShown: number | undefined;

  for (const item of repaired) {
    if (item.pageNumber !== undefined && item.pageNumber !== lastPageShown) {
      blocks.push({
        kind: 'page_marker',
        pageNumber: item.pageNumber,
        rawSourceIndex: item.rawSourceIndex,
      });
      lastPageShown = item.pageNumber;
    }

    if (!item.text) continue;

    if (item.isHeading) {
      blocks.push({
        kind: 'heading',
        text: item.text,
        rawSourceIndex: item.rawSourceIndex,
      });
      continue;
    }

    if (item.isList) {
      const prevBlock = blocks[blocks.length - 1];
      if (prevBlock && prevBlock.kind === 'list' && prevBlock.items) {
        prevBlock.items.push(item.text);
      } else {
        blocks.push({
          kind: 'list',
          items: [item.text],
          rawSourceIndex: item.rawSourceIndex,
        });
      }
      continue;
    }

    const chunks = splitLongParagraphComfortably(item.text);
    for (const chunk of chunks) {
      blocks.push({
        kind: 'paragraph',
        text: chunk,
        rawSourceIndex: item.rawSourceIndex,
      });
    }
  }

  return blocks;
}

/**
 * Automatically adds tasteful **strategic bolding** to high-value study anchors
 * (articles, quorums, deadlines, Cebraspe traps/exceptions, and concept lead-ins)
 * for faster scanning & TDAH reading focus — only when text doesn't already have heavy bolding.
 */
const AUTO_BOLD_PATTERNS: RegExp[] = [
  // Legal norms & articles
  /\b(?:Arts?\.?\s*\d+[º°o]?(?:-[A-Z])?(?:\s*,\s*(?:§\s*\d+[º°o]?|par[áa]grafo\s+[úu]nico|incisos?\s+[IVXLCDM]+))?|Lei(?:\s+Complementar)?\s+n[º°o.]?\s*[\d.]+\/\d{2,4}|Resolu[çc][ãa]o\s+n[º°o.]?\s*[\d.]+\/\d{2,4}|Decreto\s+n[º°o.]?\s*[\d.]+\/\d{2,4}|S[úu]mula(?:\s+Vinculante)?\s+n[º°o.]?\s*\d+|CF\/?88|RICD|RCN|LAI|LGPD)\b/gi,
  // Quorums, numbers & deadlines
  /\b(?:maioria\s+absoluta|maioria\s+simples|maioria\s+relativa|maioria\s+qualificada|dois\s+ter[çc]os|tr[êe]s\s+quintos|um\s+ter[çc]o|1\/3|2\/3|3\/5|513\s+deputados|\d+\s+(?:dias\s+[úu]teis|dias|sess[õo]es|horas|meses|anos|legislaturas?))\b/gi,
  // Cebraspe decisive operators & traps
  /\b(?:[ée]\s+vedad[oa]|vedad[oa]s?|proibid[oa]s?|obrigat[óo]ri[oa]s?|privativamente|exclusivamente|em\s+regra|exce[çc][ãa]o|salvo\s+disposi[çc][ãa]o|ressalvad[oa]s?|n[ãa]o\s+se\s+aplica|independe\s+de|sob\s+pena\s+de|poder\s+conclusivo|regime\s+de\s+urg[êe]ncia|urg[êe]ncia\s+urgent[íi]ssima)\b/gi,
  // Key legislative & communication organs/concepts
  /\b(?:Mesa\s+Diretora|Plen[áa]rio|Col[ée]gio\s+de\s+L[íi]deres|Comiss[õo]es?\s+Permanentes?|Comiss[õo]es?\s+Tempor[áa]rias?|Comiss[ãa]o\s+Parlamentar\s+de\s+Inqu[ée]rito|CPI|CCJC|CFT|Emenda\s+Aglutinativa|Medida\s+Provis[óo]ria|Projeto\s+de\s+Lei\s+Complementar|Projeto\s+de\s+Lei\s+Ordin[áa]ria|Emenda\s+[àa]\s+Constitui[çc][ãa]o|Sess[ãa]o\s+Conjunta|Congresso\s+Nacional|C[âa]mara\s+dos\s+Deputados|Senado\s+Federal|Tribunal\s+de\s+Contas\s+da\s+Uni[ãa]o|Comunica[çc][ãa]o\s+P[úu]blica|Assessoria\s+de\s+Imprensa|Pir[âa]mide\s+Invertida|Lide|Lead|Agenda-Setting|Gatekeeping|Newsmaking|Teoria\s+Hipod[ée]rmica|Espiral\s+do\s+Sil[êe]ncio)\b/gi,
];

export function applySmartDidacticBolding(text: string, enabled = true): string {
  if (!enabled || !text) return text;
  // If paragraph already has >= 2 explicit **bold** anchors, respect author curation
  const existingBoldMatches = text.match(/\*\*[^*]+\*\*/g);
  if (existingBoldMatches && existingBoldMatches.length >= 2) {
    return text;
  }

  let result = text;
  let addedCount = existingBoldMatches?.length ?? 0;
  const maxTotalBolds = 6;

  // 1. Bold concept lead-in before colon (e.g. "Comissões Permanentes: são órgãos..." -> "**Comissões Permanentes:** são órgãos...")
  if (addedCount < maxTotalBolds && !result.startsWith('**')) {
    const colonLead = result.match(
      /^((?:[•●▪-]\s+|\(?[a-z]\)\s+|[IVXLCDM]{1,5}\s*[-–.)]\s+|\d{1,2}\)\s+)?)([A-ZÁÉÍÓÚÂÊÔÃÕÇ][A-Za-zÀ-ÿ0-9\s/()–-]{2,52}:)(\s+)/
    );
    if (colonLead) {
      const prefix = colonLead[1] ?? '';
      const headingPart = colonLead[2];
      const spacing = colonLead[3];
      const rest = result.slice(colonLead[0].length);
      result = `${prefix}**${headingPart}**${spacing}${rest}`;
      addedCount += 1;
    }
  }

  // 2. Apply domain anchor patterns outside existing **...** segments
  for (const pattern of AUTO_BOLD_PATTERNS) {
    if (addedCount >= maxTotalBolds) break;
    const segments = result.split(/(\*\*[^*]+\*\*)/g);
    const updatedSegments = segments.map((seg) => {
      if (addedCount >= maxTotalBolds) return seg;
      if (seg.startsWith('**') && seg.endsWith('**')) return seg;
      return seg.replace(pattern, (match) => {
        if (addedCount >= maxTotalBolds) return match;
        addedCount += 1;
        return `**${match}**`;
      });
    });
    result = updatedSegments.join('');
  }

  return result;
}
