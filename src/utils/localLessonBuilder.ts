import type {
  ExtractedDocumentPayload,
  FlashcardType,
  LibraryDocument,
  PedagogicalBlock,
} from '../types/study';

type ExtractedPageText = ExtractedDocumentPayload['pages'][number];

export interface BuiltLocalLessonPayload {
  title: string;
  subtitle: string;
  moduleTitle: string;
  estimatedMinutes: number;
  panorama: {
    summary: string;
    objectives: string[];
    examStrategy: string;
    keyTopics: string[];
  };
  chapters: Array<{
    number: string;
    title: string;
    estimatedMinutes: number;
    paragraphs: string[];
    strategicHighlights: string[];
    sourceReferences: Array<{
      pdfPageNumber: number;
      chapterOrSection: string;
      legalCitation?: string;
    }>;
    pedagogicalBlocks: Array<{
      type: PedagogicalBlock['type'];
      title: string;
      content: string;
      reference: string;
      pdfPageNumber: number;
      legalCitation?: string;
    }>;
    legalReferences: string[];
  }>;
  glossary: Array<{ term: string; definition: string }>;
  mindMap: {
    centralTopic: string;
    branches: Array<{ label: string; children: string[] }>;
  };
  activeRecall: Array<{ prompt: string; expectedKeyPoints: string[] }>;
  turboReview: string[];
  questions: Array<{
    statement: string;
    correctAnswer: 'CERTO' | 'ERRADO';
    explanation: string;
    legalBasis: string;
    topic: string;
    difficulty: 'basico' | 'intermediario' | 'avancado';
    pageReference: string;
  }>;
  flashcards: Array<{
    type: FlashcardType;
    front: string;
    back: string;
    hint?: string;
    tags: string[];
    pageReference: string;
  }>;
  syllabusTopics: Array<{
    syllabusCode: string;
    syllabusItem: string;
    sourcePageRange: string;
  }>;
}

const LEGAL_REGEX =
  /\b(?:Art\.?\s*\d+[º°o]?(?:\s*,\s*(?:§\s*\d+[º°o]?|parágrafo\s+único|[IVXLCDM]+))?|Lei\s+(?:Complementar\s+)?n[º°o.]?\s*[\d.]+\/\d{2,4}|Resolução\s+n[º°o.]?\s*[\d.]+\/\d{2,4}|Decreto\s+n[º°o.]?\s*[\d.]+\/\d{2,4}|Súmula\s+(?:Vinculante\s+)?n[º°o.]?\s*\d+|CF\/?88|RICD)\b/gi;

function extractLegalCitations(text: string): string[] {
  const matches = text.match(LEGAL_REGEX) ?? [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of matches) {
    const clean = m.replace(/\s+/g, ' ').trim();
    const key = clean.toLowerCase();
    if (clean.length >= 4 && !seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
    if (out.length >= 16) break;
  }
  return out;
}

function splitCleanParagraphs(text: string): string[] {
  const raw = text
    .replace(/\r/g, '\n')
    .split(/\n{2,}|(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9])/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => p.length >= 35);

  const merged: string[] = [];
  for (const piece of raw) {
    const prev = merged[merged.length - 1];
    if (prev && prev.length < 220 && prev.length + piece.length < 620) {
      merged[merged.length - 1] = `${prev} ${piece}`;
    } else {
      merged.push(piece);
    }
  }
  return merged;
}

function extractSentencesWithKeywords(text: string): string[] {
  const sentences = text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 55 && s.length <= 340);

  const priority = sentences.filter((s) =>
    /\b(art\.|vedad|proibid|obrigat|prazo|dias|quórum|maioria|competência|privativa|exclusiva|exceção|salvo|ressalvad|princípio|cebraspe|cespe|regimento|constituição)\b/i.test(
      s
    )
  );
  return priority.length > 0 ? priority : sentences;
}

function extractGlossaryTerms(pages: ExtractedPageText[]): Array<{ term: string; definition: string }> {
  const items: Array<{ term: string; definition: string }> = [];
  const seen = new Set<string>();

  for (const page of pages) {
    const lines = page.text.split(/\n+/);
    for (const line of lines) {
      const m = line.match(/^([A-ZÁÉÍÓÚÂÊÔÃÕÇ][A-Za-zÀ-ÿ0-9\s/-]{3,42})\s*[:–—-]\s*(.{35,240})$/);
      if (m) {
        const term = m[1].trim();
        const def = m[2].replace(/\s+/g, ' ').trim();
        const key = term.toLowerCase();
        if (!seen.has(key) && !/^(página|pág|capítulo|aula|questão|gabarito)/i.test(term)) {
          seen.add(key);
          items.push({ term, definition: `${def} (p. ${page.pageNumber})` });
        }
      }
      if (items.length >= 12) return items;
    }
  }
  return items;
}

/**
 * Deterministically builds a complete, traceable 7-stage study lesson directly in the browser
 * from extracted PDF pages — ZERO truncation, ZERO AI API calls, works 100% on static hosts & offline.
 */
export function buildLessonFromExtractedPdfLocally(params: {
  doc: LibraryDocument;
  extracted: ExtractedDocumentPayload;
  selectedPages: ExtractedPageText[];
  subjectName: string;
  subjectShortName: string;
  subjectCode: string;
  effectiveStart: number;
  effectiveEnd: number;
}): BuiltLocalLessonPayload {
  const {
    doc,
    extracted,
    selectedPages,
    subjectName,
    subjectShortName,
    subjectCode,
    effectiveStart,
    effectiveEnd,
  } = params;

  const pageRangeLabel =
    effectiveStart === effectiveEnd
      ? `p. ${effectiveStart}`
      : `pp. ${effectiveStart}–${effectiveEnd}`;

  // Group selected pages into chapters using the PDF's detected chapter boundaries
  const matchingChapters = extracted.chapters.filter(
    (ch) => ch.endPage >= effectiveStart && ch.startPage <= effectiveEnd
  );

  const chapterGroups: Array<{
    title: string;
    startPage: number;
    endPage: number;
    pages: ExtractedPageText[];
  }> = [];

  if (matchingChapters.length > 0) {
    for (const ch of matchingChapters) {
      const pagesInChapter = selectedPages.filter(
        (p) => p.pageNumber >= ch.startPage && p.pageNumber <= ch.endPage
      );
      if (pagesInChapter.length > 0) {
        chapterGroups.push({
          title: ch.title,
          startPage: pagesInChapter[0].pageNumber,
          endPage: pagesInChapter[pagesInChapter.length - 1].pageNumber,
          pages: pagesInChapter,
        });
      }
    }
  }

  // Fallback: ensure EVERY selected page is covered in groups of up to 8 pages (never omit a single page!)
  const coveredPages = new Set(chapterGroups.flatMap((g) => g.pages.map((p) => p.pageNumber)));
  const missingPages = selectedPages.filter((p) => !coveredPages.has(p.pageNumber));
  if (missingPages.length > 0) {
    const chunkSize = 8;
    for (let i = 0; i < missingPages.length; i += chunkSize) {
      const slice = missingPages.slice(i, i + chunkSize);
      const pStart = slice[0].pageNumber;
      const pEnd = slice[slice.length - 1].pageNumber;
      chapterGroups.push({
        title:
          pStart === pEnd
            ? `Conteúdo integral · Página ${pStart}`
            : `Conteúdo integral · Páginas ${pStart} a ${pEnd}`,
        startPage: pStart,
        endPage: pEnd,
        pages: slice,
      });
    }
  }

  if (chapterGroups.length === 0) {
    chapterGroups.push({
      title: `${doc.title} (${pageRangeLabel})`,
      startPage: effectiveStart,
      endPage: effectiveEnd,
      pages: selectedPages,
    });
  }

  const allText = selectedPages.map((p) => p.text).join('\n\n');
  const allLegalRefs = extractLegalCitations(allText);

  const builtChapters = chapterGroups.map((group, idx) => {
    const paragraphs: string[] = [];
    const highlights: string[] = [];
    const groupText = group.pages.map((p) => p.text).join('\n\n');
    const legalRefs = extractLegalCitations(groupText);

    for (const page of group.pages) {
      const pageParas = splitCleanParagraphs(page.text);
      if (pageParas.length === 0) {
        paragraphs.push(
          `[Página ${page.pageNumber}] Página sem camada de texto selecionável (possível imagem/digitalização). Clique na referência da página para visualizar o PDF original.`
        );
      } else {
        paragraphs.push(`[Página ${page.pageNumber}] ${pageParas[0]}`);
        for (let k = 1; k < pageParas.length; k++) {
          paragraphs.push(pageParas[k]);
        }
      }

      const keySentences = extractSentencesWithKeywords(page.text);
      if (keySentences[0] && highlights.length < 4) {
        highlights.push(`(p. ${page.pageNumber}) ${keySentences[0]}`);
      }
    }

    const pedagogicalBlocks: BuiltLocalLessonPayload['chapters'][number]['pedagogicalBlocks'] = [];

    if (legalRefs.length > 0) {
      pedagogicalBlocks.push({
        type: 'memorize',
        title: 'Dispositivos e normas citados neste trecho',
        content: `Referências normativas identificadas diretamente no PDF: ${legalRefs.join(' · ')}. Confira a literalidade na página original para evitar pegadinhas de troca de termos no padrão Cebraspe.`,
        reference: `${doc.fileName} · pp. ${group.startPage}–${group.endPage}`,
        pdfPageNumber: group.startPage,
        legalCitation: legalRefs[0],
      });
    }

    const trapSentence = extractSentencesWithKeywords(groupText).find((s) =>
      /\b(exceção|salvo|vedad|proibid|ressalvad|prazo|quórum|maioria|não se aplica)\b/i.test(s)
    );
    if (trapSentence) {
      pedagogicalBlocks.push({
        type: 'como_cai',
        title: 'Ponto de atenção Cebraspe (exceções, prazos e vedações)',
        content: trapSentence,
        reference: `${doc.fileName} · pp. ${group.startPage}–${group.endPage}`,
        pdfPageNumber: group.startPage,
      });
    }

    return {
      number: String(idx + 1),
      title: group.title,
      estimatedMinutes: Math.max(8, Math.min(40, Math.round(group.pages.length * 3.5))),
      paragraphs,
      strategicHighlights:
        highlights.length > 0
          ? highlights
          : [`Estudo integral das páginas ${group.startPage} a ${group.endPage} de ${doc.fileName}.`],
      sourceReferences: [
        {
          pdfPageNumber: group.startPage,
          chapterOrSection: group.title,
          legalCitation: legalRefs[0],
        },
        ...(group.endPage !== group.startPage
          ? [
              {
                pdfPageNumber: group.endPage,
                chapterOrSection: `${group.title} (fim)`,
              },
            ]
          : []),
      ],
      pedagogicalBlocks,
      legalReferences:
        legalRefs.length > 0
          ? legalRefs
          : [`Fonte integral: ${doc.fileName} (pp. ${group.startPage}–${group.endPage})`],
    };
  });

  // Build traceable review flashcards directly from extracted key statements (zero hallucination!)
  const flashcards: BuiltLocalLessonPayload['flashcards'] = [];
  for (const ch of builtChapters.slice(0, 10)) {
    const leadHighlight = ch.strategicHighlights[0] || ch.paragraphs[0] || '';
    if (leadHighlight.length >= 30) {
      flashcards.push({
        type: 'aberta',
        front: `[${subjectShortName}] Quais são os pontos essenciais de "${ch.title}" no material ${doc.title}?`,
        back: leadHighlight.slice(0, 380),
        hint: ch.legalReferences[0],
        tags: [subjectShortName, 'Material Drive'],
        pageReference: `p. ${ch.sourceReferences[0]?.pdfPageNumber ?? effectiveStart}`,
      });
    }
  }

  // Build verifiable Cebraspe self-check items grounded directly in exact extracted sentences
  const questions: BuiltLocalLessonPayload['questions'] = [];
  for (const group of chapterGroups.slice(0, 6)) {
    const keySentence = extractSentencesWithKeywords(
      group.pages.map((p) => p.text).join('\n')
    ).find((s) => s.length >= 65 && s.length <= 260 && !/\?$/.test(s));
    if (keySentence) {
      questions.push({
        statement: `Conforme o material estudado (${doc.title}, pp. ${group.startPage}–${group.endPage}): ${keySentence}`,
        correctAnswer: 'CERTO',
        explanation: `Afirmação extraída diretamente da fonte original (${doc.fileName}, pp. ${group.startPage}–${group.endPage}) para fixação literal no padrão Cebraspe.`,
        legalBasis: `${doc.fileName} (pp. ${group.startPage}–${group.endPage})`,
        topic: group.title,
        difficulty: 'intermediario',
        pageReference: `pp. ${group.startPage}–${group.endPage}`,
      });
    }
  }

  const totalMinutes = Math.max(
    15,
    Math.min(180, builtChapters.reduce((acc, c) => acc + c.estimatedMinutes, 0))
  );

  return {
    title: doc.title,
    subtitle: `Extração integral do PDF ${doc.fileName} (${pageRangeLabel} · ${selectedPages.length} páginas completas, sem cortes).`,
    moduleTitle: `Material do Drive · ${subjectName}`,
    estimatedMinutes: totalMinutes,
    panorama: {
      summary: `Aula estruturada integralmente a partir do seu documento real "${doc.fileName}" (${pageRangeLabel}), preservando ${builtChapters.length} capítulo(s)/bloco(s) e ${allLegalRefs.length} referência(s) normativa(s) com acesso direto à página exata do PDF.`,
      objectives: builtChapters.slice(0, 5).map((c) => `Dominar: ${c.title}`),
      examStrategy:
        'Leia os blocos na sequência, use o botão da página original para grifar trechos críticos no PDF e revise os dispositivos normativos e exceções cobrados pelo Cebraspe.',
      keyTopics: builtChapters.slice(0, 8).map((c) => c.title),
    },
    chapters: builtChapters,
    glossary: extractGlossaryTerms(selectedPages),
    mindMap: {
      centralTopic: doc.title,
      branches: builtChapters.slice(0, 6).map((ch) => ({
        label: ch.title.slice(0, 64),
        children: ch.legalReferences.slice(0, 3),
      })),
    },
    activeRecall: builtChapters.slice(0, 4).map((ch) => ({
      prompt: `Explique com suas palavras os pontos centrais de "${ch.title}" (${doc.fileName}).`,
      expectedKeyPoints: ch.strategicHighlights.slice(0, 3),
    })),
    turboReview: builtChapters
      .slice(0, 8)
      .map((ch) => `${ch.title}: ${(ch.strategicHighlights[0] || ch.paragraphs[0] || '').slice(0, 180)}`),
    questions,
    flashcards,
    syllabusTopics: builtChapters.slice(0, 12).map((ch, idx) => ({
      syllabusCode: `${subjectCode}.${idx + 1}`,
      syllabusItem: ch.title,
      sourcePageRange: `pp. ${ch.sourceReferences[0]?.pdfPageNumber ?? effectiveStart}–${
        ch.sourceReferences[ch.sourceReferences.length - 1]?.pdfPageNumber ?? effectiveEnd
      }`,
    })),
  };
}
