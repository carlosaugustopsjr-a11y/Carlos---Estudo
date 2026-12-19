import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Cloud,
  ExternalLink,
  FileText,
  Highlighter,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  RefreshCw,
  Search,
  Sparkles,
  StickyNote,
  Trash2,
  Underline,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import {
  findOfficialNormativeDocument,
  type OfficialNormativeDocument,
} from '../data/officialNormativeTexts';
import type { AnnotationColor, LibraryDocument, PdfHighlightRect } from '../types/study';
import { fetchDrivePdfArrayBufferDirect } from '../utils/driveDirectClient';
import { getDriveAccessToken, trySilentDriveTokenRefresh } from '../utils/googleDriveAuth';
import { getPdfArrayBuffer, savePdfArrayBuffer } from '../utils/storage';

// Configure local PDF.js worker bundled by Vite (works 100% offline without external CDN)
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export const ANNOTATION_COLORS: Record<
  AnnotationColor,
  {
    label: string;
    swatch: string;
    overlayBg: string;
    underlineColor: string;
    cardTint: string;
  }
> = {
  amarelo: {
    label: 'Amarelo',
    swatch: '#FDE68A',
    overlayBg: 'rgba(253, 230, 138, 0.52)',
    underlineColor: '#D97706',
    cardTint: 'bg-[#FEF3C7]/70 dark:bg-[#3A2E14]/70 border-[#FCD34D]/70 dark:border-[#6B541F]',
  },
  lavanda: {
    label: 'Lavanda',
    swatch: '#DDD6FE',
    overlayBg: 'rgba(221, 214, 254, 0.55)',
    underlineColor: '#7C3AED',
    cardTint: 'bg-[#E9DFF8]/70 dark:bg-[#2D2340]/75 border-[#C4B5FD]/70 dark:border-[#4F3B78]',
  },
  azul: {
    label: 'Azul',
    swatch: '#BFDBFE',
    overlayBg: 'rgba(191, 219, 254, 0.55)',
    underlineColor: '#2563EB',
    cardTint: 'bg-[#DCEBFA]/75 dark:bg-[#1A293D]/75 border-[#93C5FD]/70 dark:border-[#2C476B]',
  },
  verde: {
    label: 'Verde',
    swatch: '#BBF7D0',
    overlayBg: 'rgba(187, 247, 208, 0.52)',
    underlineColor: '#16A34A',
    cardTint: 'bg-[#D9F2E5]/75 dark:bg-[#173026]/75 border-[#86EFAC]/70 dark:border-[#285742]',
  },
  rosa: {
    label: 'Rosa',
    swatch: '#FBCFE8',
    overlayBg: 'rgba(251, 207, 232, 0.55)',
    underlineColor: '#DB2777',
    cardTint: 'bg-[#F8DFE7]/75 dark:bg-[#381F2B]/75 border-[#F9A8D4]/70 dark:border-[#633249]',
  },
};

interface TextSpanItem {
  str: string;
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
  fontSizePx: number;
}

interface PendingSelection {
  quoteText: string;
  rects: PdfHighlightRect[];
}

export const PdfSourceViewer: React.FC = () => {
  const {
    state,
    pdfViewerRequest,
    closePdfViewer,
    jumpBackToLessonExplanation,
    askFluctuateFromSelection,
    pdfAnnotations,
    pdfBookmarks,
    addPdfAnnotation,
    updatePdfAnnotation,
    deletePdfAnnotation,
    togglePdfBookmark,
    addFlashcard,
    driveConnected,
    connectDriveAccount,
    uploadLocalPdf,
    pushToast,
  } = useStudy();

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [viewerMode, setViewerMode] = useState<
    'pdfjs' | 'native_blob' | 'drive_preview' | 'official_text'
  >('pdfjs');
  const [driveFallbackNotice, setDriveFallbackNotice] = useState<string | null>(null);
  const [officialFilter, setOfficialFilter] = useState<string>('');
  const [totalPages, setTotalPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageInput, setPageInput] = useState<string>('1');
  const [zoom, setZoom] = useState<number>(1.0);
  const [fitToWidth, setFitToWidth] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [renderingPage, setRenderingPage] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  // Page dimensions & text layer
  const [viewportDims, setViewportDims] = useState<{ width: number; height: number }>({
    width: 600,
    height: 840,
  });
  const [textSpans, setTextSpans] = useState<TextSpanItem[]>([]);

  // Search state
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searching, setSearching] = useState<boolean>(false);
  const [searchMatches, setSearchMatches] = useState<number[]>([]);
  const [searchMatchIdx, setSearchMatchIdx] = useState<number>(0);

  // Selection & Annotation toolbar state
  const [pendingSelection, setPendingSelection] = useState<PendingSelection | null>(null);
  const [selectedColor, setSelectedColor] = useState<AnnotationColor>('amarelo');
  const [selectedStyle, setSelectedStyle] = useState<'highlight' | 'underline'>('highlight');
  const [noteDraft, setNoteDraft] = useState<string>('');
  const [tagsDraft, setTagsDraft] = useState<string>('');
  const [showPageNotesDrawer, setShowPageNotesDrawer] = useState<boolean>(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState<string>('');

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pageSurfaceRef = useRef<HTMLDivElement | null>(null);
  const localFileInputRef = useRef<HTMLInputElement | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  const req = pdfViewerRequest;

  const matchedLibraryDoc = useMemo(() => {
    if (!req) return undefined;
    const realDocs = state.libraryDocuments.filter(
      (d) => d.sourceType === 'upload_local' || Boolean(d.driveFileId)
    );
    const exact =
      realDocs.find(
        (d) =>
          d.id === req.documentId ||
          (req.driveFileId && d.driveFileId === req.driveFileId) ||
          d.fileName.toLowerCase() === req.fileName.toLowerCase()
      ) ??
      state.libraryDocuments.find(
        (d) =>
          d.id === req.documentId ||
          (req.driveFileId && d.driveFileId === req.driveFileId)
      );
    if (exact && (exact.sourceType === 'upload_local' || exact.driveFileId)) {
      return exact;
    }

    // Fuzzy-match external/reference titles (Edital, Constituição, RICD, RCCN) against user's real Drive/local PDFs
    const norm = (v: string) =>
      v
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
    const reqHay = norm(`${req.fileName} ${req.chapterOrSection ?? ''} ${req.legalCitation ?? ''}`);

    const fuzzyRules: Array<{ reqKeys: string[]; docKeys: string[]; cat?: LibraryDocument['documentCategory'] }> = [
      { reqKeys: ['edital', 'cebraspe'], docKeys: ['edital', 'retificacao', 'cebraspe'], cat: 'edital' },
      { reqKeys: ['constituicao', 'cf/88', 'cf88'], docKeys: ['constituicao', 'cf88', 'cf 88', 'cf_88'] },
      { reqKeys: ['regimento interno', 'ricd', 'resolucao 17'], docKeys: ['regimento interno', 'ricd', 'resolucao 17'] },
      { reqKeys: ['regimento comum', 'rcn', 'rccn'], docKeys: ['regimento comum', 'rcn', 'rccn'] },
    ];

    for (const rule of fuzzyRules) {
      if (rule.reqKeys.some((k) => reqHay.includes(k))) {
        const hit = realDocs.find((d) => {
          const dHay = norm(`${d.title} ${d.fileName} ${d.folderPath ?? ''}`);
          return (
            (rule.cat && d.documentCategory === rule.cat) ||
            rule.docKeys.some((dk) => dHay.includes(dk))
          );
        });
        if (hit) return hit;
      }
    }

    return exact;
  }, [req, state.libraryDocuments]);

  const officialNormativeDoc: OfficialNormativeDocument | null = useMemo(() => {
    if (!req) return null;
    return findOfficialNormativeDocument({
      documentId: req.documentId,
      fileName: req.fileName,
      chapterOrSection: req.chapterOrSection,
      legalCitation: req.legalCitation,
      externalUrl: req.externalUrl,
    });
  }, [req]);

  const subjectFallbackDocs = useMemo(() => {
    if (!req?.subjectId) return [];
    return state.libraryDocuments
      .filter(
        (d) =>
          d.subjectId === req.subjectId &&
          (d.sourceType === 'upload_local' || Boolean(d.driveFileId))
      )
      .slice(0, 6);
  }, [req?.subjectId, state.libraryDocuments]);

  const effectiveDriveFileId = req?.driveFileId ?? matchedLibraryDoc?.driveFileId;
  const effectiveDocId = matchedLibraryDoc?.id ?? req?.documentId ?? '';

  const pageAnnotations = useMemo(() => {
    if (!req) return [];
    return pdfAnnotations.filter(
      (ann) =>
        (ann.documentId === effectiveDocId || ann.documentId === req.documentId) &&
        ann.pageNumber === currentPage
    );
  }, [pdfAnnotations, effectiveDocId, req, currentPage]);

  const isCurrentPageBookmarked = useMemo(() => {
    if (!req) return false;
    return pdfBookmarks.some(
      (bm) =>
        (bm.documentId === effectiveDocId || bm.documentId === req.documentId) &&
        bm.pageNumber === currentPage
    );
  }, [pdfBookmarks, effectiveDocId, req, currentPage]);

  // Load PDF binary from IndexedDB cache or Google Drive, with graceful fallbacks:
  // 1) PDF.js (interactive highlighting) -> 2) Native browser PDF Blob iframe -> 3) Google Drive preview iframe -> 4) Built-in Official Normative Text
  useEffect(() => {
    if (!req) {
      setPdfDoc(null);
      setLoadError(null);
      setDriveFallbackNotice(null);
      setBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      return;
    }

    let cancelled = false;
    let loadedProxy: pdfjsLib.PDFDocumentProxy | null = null;
    let createdBlobUrl: string | null = null;

    const loadBinary = async () => {
      setLoading(true);
      setLoadError(null);
      setDriveFallbackNotice(null);
      setOfficialFilter('');
      setPendingSelection(null);
      setSearchMatches([]);
      setPdfDoc(null);
      setTotalPages(0);

      try {
        // 1. Check local IndexedDB first (populated when uploaded locally or downloaded offline)
        let buffer = await getPdfArrayBuffer(effectiveDocId);
        if (!buffer && req.documentId !== effectiveDocId) {
          buffer = await getPdfArrayBuffer(req.documentId);
        }

        // 2. Stream directly from Google Drive API v3 into browser RAM if driveFileId is available
        let driveFetchFailureReason: string | null = null;
        if (!buffer && effectiveDriveFileId) {
          if (state.settings.offlineMode) {
            driveFetchFailureReason =
              'O aplicativo está em Modo offline e este PDF ainda não foi baixado no pacote offline desta disciplina.';
          } else {
            let token = getDriveAccessToken();
            if (!token) {
              token = await trySilentDriveTokenRefresh();
            }
            if (!token) {
              // Fall back cleanly to embedded Drive preview without prompting for Drive re-authorization
              driveFetchFailureReason = null;
            } else {
              try {
                buffer = await fetchDrivePdfArrayBufferDirect(
                  token,
                  effectiveDriveFileId,
                  matchedLibraryDoc?.mimeType ?? 'application/pdf'
                );
              } catch {
                driveFetchFailureReason = null;
              }
            }
          }
        }

        // 3. If we got a real PDF binary, create a native Blob URL AND load into PDF.js
        if (buffer) {
          createdBlobUrl = URL.createObjectURL(
            new Blob([buffer], { type: 'application/pdf' })
          );
          if (!cancelled) {
            setBlobUrl((prev) => {
              if (prev) URL.revokeObjectURL(prev);
              return createdBlobUrl;
            });
          }

          try {
            const loadingTask = pdfjsLib.getDocument({
              data: new Uint8Array(buffer.slice(0)),
            });
            loadedProxy = await loadingTask.promise;

            if (cancelled) {
              void (loadedProxy as unknown as { destroy?: () => Promise<void> }).destroy?.();
              return;
            }

            const safePage = Math.max(1, Math.min(loadedProxy.numPages, req.pageNumber || 1));
            setPdfDoc(loadedProxy);
            setTotalPages(loadedProxy.numPages);
            setCurrentPage(safePage);
            setPageInput(String(safePage));
            setViewerMode('pdfjs');
            return;
          } catch (pdfJsErr) {
            console.warn('PDF.js fallback para visualizador nativo do navegador:', pdfJsErr);
            if (!cancelled) {
              setPdfDoc(null);
              setCurrentPage(req.pageNumber || 1);
              setPageInput(String(req.pageNumber || 1));
              setViewerMode('native_blob');
              return;
            }
          }
        }

        // 4. Fallback: If it's a Google Drive file and online, show embedded Google Drive Preview right away!
        if (effectiveDriveFileId && !state.settings.offlineMode) {
          if (!cancelled) {
            setPdfDoc(null);
            setDriveFallbackNotice(driveFetchFailureReason);
            setViewerMode('drive_preview');
            return;
          }
        }

        // 5. Fallback: Built-in Official Normative Texts Reader (Constituição, RICD, Edital, Câmara/SECOM, RCCN)
        if (officialNormativeDoc) {
          if (!cancelled) {
            setPdfDoc(null);
            setViewerMode('official_text');
            return;
          }
        }

        // 6. Otherwise show helpful recovery panel
        if (driveFetchFailureReason) {
          throw new Error(driveFetchFailureReason);
        }
        throw new Error(
          'Este arquivo ainda não está salvo localmente nem sincronizado com o Google Drive. Conecte o Google Drive no topo ou carregue o PDF abaixo para abri-lo imediatamente.'
        );
      } catch (err) {
        if (!cancelled) {
          setPdfDoc(null);
          setTotalPages(0);
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Erro desconhecido ao abrir o PDF original.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadBinary();

    return () => {
      cancelled = true;
      if (loadedProxy) {
        void (loadedProxy as unknown as { destroy?: () => Promise<void> }).destroy?.();
      }
      if (createdBlobUrl) {
        URL.revokeObjectURL(createdBlobUrl);
      }
    };
  }, [
    req?.documentId,
    req?.driveFileId,
    req?.fileName,
    req?.sourceKind,
    effectiveDocId,
    effectiveDriveFileId,
    matchedLibraryDoc?.mimeType,
    officialNormativeDoc,
    state.settings.offlineMode,
    reloadNonce,
    driveConnected,
  ]);

  // Jump page when request changes page on already loaded document
  useEffect(() => {
    if (req && pdfDoc && req.pageNumber) {
      const clamped = Math.max(1, Math.min(pdfDoc.numPages, req.pageNumber));
      setCurrentPage(clamped);
      setPageInput(String(clamped));
    }
  }, [req?.pageNumber, req?.highlightAnnotationId, pdfDoc]);

  // Render active page canvas + aligned selectable text layer (re-runs whenever loading finishes or mode switches back to pdfjs!)
  useEffect(() => {
    if (loading || viewerMode !== 'pdfjs' || !pdfDoc || !canvasRef.current) return;

    let cancelled = false;

    const renderPage = async () => {
      setRenderingPage(true);
      setPendingSelection(null);

      try {
        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {
            // ignore cancel error
          }
        }

        const page = await pdfDoc.getPage(currentPage);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const containerWidth = containerRef.current
          ? Math.max(280, containerRef.current.clientWidth - 32)
          : 520;
        const effectiveScale = fitToWidth
          ? Math.max(0.55, Math.min(2.2, containerWidth / baseViewport.width))
          : zoom;

        const viewport = page.getViewport({ scale: effectiveScale });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;

        setViewportDims({ width: viewport.width, height: viewport.height });

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const task = page.render({
          canvasContext: ctx,
          viewport,
          canvas,
        });
        renderTaskRef.current = task;
        await task.promise;

        if (cancelled) return;

        // Extract text layer spans positioned accurately over the canvas for native selection & highlighting
        const textContent = await page.getTextContent();
        if (cancelled) return;

        const spans: TextSpanItem[] = [];
        for (const item of textContent.items) {
          if (!('str' in item) || !item.str.trim()) continue;
          const tx = pdfjsLib.Util.transform(viewport.transform, item.transform);
          const fontHeight = Math.hypot(tx[2], tx[3]) || 12;
          const x = tx[4];
          const y = tx[5] - fontHeight;
          const width = Math.max(4, (item.width || 0) * viewport.scale);

          spans.push({
            str: item.str,
            leftPct: (x / viewport.width) * 100,
            topPct: (y / viewport.height) * 100,
            widthPct: (width / viewport.width) * 100,
            heightPct: ((fontHeight * 1.15) / viewport.height) * 100,
            fontSizePx: Math.max(7, fontHeight * 0.92),
          });
        }
        setTextSpans(spans);
      } catch (err) {
        if ((err as { name?: string })?.name !== 'RenderingCancelledException') {
          console.warn('Erro ao renderizar página do PDF, alternando para visualizador nativo:', err);
          if (!cancelled && blobUrl) {
            setViewerMode('native_blob');
          }
        }
      } finally {
        if (!cancelled) setRenderingPage(false);
      }
    };

    renderPage();

    return () => {
      cancelled = true;
    };
  }, [pdfDoc, currentPage, zoom, fitToWidth, isFullscreen, loading, viewerMode, blobUrl]);

  const goToPage = useCallback(
    (target: number) => {
      if (!totalPages) return;
      const clamped = Math.max(1, Math.min(totalPages, target));
      setCurrentPage(clamped);
      setPageInput(String(clamped));
      setPendingSelection(null);
    },
    [totalPages]
  );

  // Full-document text search
  const handleRunSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    if (!pdfDoc || !q) {
      setSearchMatches([]);
      return;
    }
    setSearching(true);
    try {
      const matchedPages: number[] = [];
      for (let p = 1; p <= pdfDoc.numPages; p++) {
        const page = await pdfDoc.getPage(p);
        const content = await page.getTextContent();
        const combined = content.items
          .map((it) => ('str' in it ? it.str : ''))
          .join(' ')
          .toLowerCase();
        if (combined.includes(q)) {
          matchedPages.push(p);
        }
      }
      setSearchMatches(matchedPages);
      setSearchMatchIdx(0);
      if (matchedPages.length > 0) {
        goToPage(matchedPages[0]);
      } else {
        pushToast({
          title: 'Nenhum trecho encontrado',
          description: `O termo "${searchQuery.trim()}" não apareceu na camada de texto deste PDF.`,
          tone: 'gold',
        });
      }
    } finally {
      setSearching(false);
    }
  };

  // Capture user text selection inside PDF page surface and convert DOM rects to normalized 0..1 coordinates
  const handleTextLayerMouseUp = () => {
    const surface = pageSurfaceRef.current;
    if (!surface) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      return;
    }

    const text = sel.toString().replace(/\s+/g, ' ').trim();
    if (text.length < 3) return;

    const range = sel.getRangeAt(0);
    if (!surface.contains(range.commonAncestorContainer)) return;

    const surfaceRect = surface.getBoundingClientRect();
    if (surfaceRect.width <= 0 || surfaceRect.height <= 0) return;

    const rawRects = Array.from(range.getClientRects()).filter(
      (r) => r.width > 2 && r.height > 2
    );

    const normalized: PdfHighlightRect[] = rawRects.map((r) => ({
      x: Math.max(0, Math.min(1, (r.left - surfaceRect.left) / surfaceRect.width)),
      y: Math.max(0, Math.min(1, (r.top - surfaceRect.top) / surfaceRect.height)),
      width: Math.max(0.005, Math.min(1, r.width / surfaceRect.width)),
      height: Math.max(0.008, Math.min(1, r.height / surfaceRect.height)),
    }));

    if (normalized.length > 0) {
      setPendingSelection({ quoteText: text.slice(0, 800), rects: normalized });
      setNoteDraft('');
      setTagsDraft('');
    }
  };

  const handleSaveSelectionAnnotation = (overrideColor?: AnnotationColor, overrideStyle?: 'highlight' | 'underline') => {
    if (!req || !pendingSelection) return;
    const tags = tagsDraft
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    addPdfAnnotation({
      documentId: effectiveDocId,
      driveFileId: effectiveDriveFileId,
      fileName: req.fileName,
      subjectId: req.subjectId ?? matchedLibraryDoc?.subjectId,
      lessonId: req.lessonId,
      chapterId: req.chapterId,
      chapterLabel: req.chapterLabel ?? req.chapterOrSection,
      pageNumber: currentPage,
      printedPageNumber: req.printedPageNumber,
      quoteText: pendingSelection.quoteText,
      noteText: noteDraft,
      color: overrideColor ?? selectedColor,
      style: overrideStyle ?? selectedStyle,
      rects: pendingSelection.rects,
      tags,
    });

    window.getSelection()?.removeAllRanges();
    setPendingSelection(null);
    setNoteDraft('');
    setTagsDraft('');
  };

  const handleCreateFlashcardFromSelection = () => {
    if (!req || !pendingSelection) return;
    const subjectId = req.subjectId ?? matchedLibraryDoc?.subjectId ?? 'regimento-interno';
    addFlashcard({
      subjectId,
      lessonId: req.lessonId,
      type: 'aberta',
      front: `Explique o trecho destacado em ${req.fileName} (p. ${currentPage}): "${pendingSelection.quoteText.slice(0, 180)}${pendingSelection.quoteText.length > 180 ? '…' : ''}"`,
      back: noteDraft.trim() || pendingSelection.quoteText,
      hint: `${req.fileName} · p. ${currentPage}`,
      tags: ['PDF_Destaque', ...(tagsDraft ? tagsDraft.split(',').map((t) => t.trim()).filter(Boolean) : [])],
    });
    handleSaveSelectionAnnotation();
  };

  const handleAskFluctuateSelection = () => {
    if (!req || !pendingSelection) return;
    askFluctuateFromSelection(
      pendingSelection.quoteText,
      `${req.fileName} · p. ${currentPage}`
    );
  };

  const handleAttachLocalPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !req) return;
    try {
      const buf = await file.arrayBuffer();
      // Cache under requested doc ID so it opens immediately at the exact page
      await savePdfArrayBuffer(effectiveDocId, file.name, buf);
      // Also register in library if it wasn't already a saved document
      if (!matchedLibraryDoc) {
        await uploadLocalPdf({
          file,
          subjectId: req.subjectId ?? 'regimento-interno',
          title: file.name.replace(/\.pdf$/i, ''),
          pageReference: `p. ${req.pageNumber}`,
          notes: `Vinculado diretamente pelo leitor de fonte (${req.chapterOrSection || 'Aula'}).`,
        });
      }
      setReloadNonce((n) => n + 1);
      pushToast({
        title: 'PDF vinculado ao leitor offline',
        description: `${file.name} carregado diretamente na página ${req.pageNumber}.`,
        tone: 'mint',
      });
    } catch {
      pushToast({
        title: 'Não foi possível ler o arquivo PDF local',
        tone: 'pink',
      });
    } finally {
      e.target.value = '';
    }
  };

  if (!req) return null;

  const driveOpenUrl =
    matchedLibraryDoc?.driveWebViewLink ||
    (effectiveDriveFileId
      ? `https://drive.google.com/file/d/${encodeURIComponent(effectiveDriveFileId)}/view`
      : undefined);

  const drivePreviewEmbedUrl = effectiveDriveFileId
    ? `https://drive.google.com/file/d/${encodeURIComponent(effectiveDriveFileId)}/preview`
    : undefined;

  const externalOpenUrl =
    req.externalUrl || officialNormativeDoc?.officialUrl || driveOpenUrl;

  return (
    <aside
      aria-label="Leitor integrado do PDF original"
      className={`fixed z-[70] bg-white dark:bg-[#161824] border-[#E5E7F0] dark:border-[#2C3044] flex flex-col shadow-xl transition-all duration-200 ${
        isFullscreen
          ? 'inset-0 border-0'
          : 'inset-0 lg:inset-y-0 lg:left-auto lg:right-0 lg:w-[560px] xl:w-[660px] lg:border-l'
      }`}
    >
      {/* Top Document Header */}
      <div className="px-4 py-3 border-b border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#1A1C28] flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#252638] dark:text-[#F1F2F8]">
            <FileText className="w-3.5 h-3.5 text-[#7B58AD] dark:text-[#C5AEED] shrink-0" />
            <span className="truncate">{req.fileName}</span>
          </div>
          <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD] truncate mt-0.5">
            {req.chapterOrSection || 'Documento original'}
            {req.legalCitation ? ` · ${req.legalCitation}` : ''}
            {req.printedPageNumber ? ` · Impresso p. ${req.printedPageNumber}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {req.returnAnchorId && (
            <button
              type="button"
              onClick={() => {
                jumpBackToLessonExplanation(req.returnAnchorId);
                if (isFullscreen) setIsFullscreen(false);
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#E9DFF8] dark:bg-[#2D2340] text-[#4C3575] dark:text-[#D5C3F5] hover:opacity-90 flex items-center gap-1 whitespace-nowrap"
              title="Voltar à explicação correspondente na aula"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Voltar à aula</span>
            </button>
          )}

          {externalOpenUrl && (
            <a
              href={externalOpenUrl}
              target="_blank"
              rel="noreferrer"
              title={driveOpenUrl ? 'Abrir original no Google Drive' : 'Abrir fonte oficial externa'}
              className="w-8 h-8 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-center text-[#697386] dark:text-[#A1A8BD] hover:text-[#252638] dark:hover:text-white"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            aria-label={isFullscreen ? 'Sair da tela cheia' : 'Expandir para tela cheia'}
            title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
            className="hidden lg:flex w-8 h-8 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] items-center justify-center text-[#697386] dark:text-[#A1A8BD] hover:text-[#252638] dark:hover:text-white"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={closePdfViewer}
            aria-label="Fechar leitor de PDF"
            className="w-8 h-8 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-center text-[#697386] dark:text-[#A1A8BD] hover:bg-[#F3F4F9] dark:hover:bg-[#222536]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Viewer Controls Toolbar */}
      <div className="px-3 py-2 border-b border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#161824] flex flex-wrap items-center justify-between gap-2 shrink-0">
        {/* Page Navigation */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!pdfDoc || currentPage <= 1}
            onClick={() => goToPage(currentPage - 1)}
            aria-label="Página anterior"
            className="w-7 h-7 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-center disabled:opacity-40"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = parseInt(pageInput, 10);
              if (Number.isFinite(parsed)) goToPage(parsed);
            }}
            className="flex items-center gap-1 text-xs"
          >
            <input
              type="text"
              inputMode="numeric"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              aria-label="Número da página"
              className="w-11 px-1.5 py-1 text-center font-mono tabular-nums rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs"
            />
            <span className="font-mono text-[11px] text-[#697386] dark:text-[#A1A8BD] tabular-nums">
              / {totalPages || '—'}
            </span>
          </form>
          <button
            type="button"
            disabled={!pdfDoc || currentPage >= totalPages}
            onClick={() => goToPage(currentPage + 1)}
            aria-label="Próxima página"
            className="w-7 h-7 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-center disabled:opacity-40"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Zoom + Search + Bookmark + Page Notes */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!pdfDoc}
            onClick={() => {
              setFitToWidth(false);
              setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))));
            }}
            aria-label="Reduzir zoom"
            className="w-7 h-7 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-center disabled:opacity-40"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!pdfDoc}
            onClick={() => setFitToWidth((f) => !f)}
            className={`px-2 py-1 rounded-lg text-[11px] font-medium border whitespace-nowrap disabled:opacity-40 ${
              fitToWidth
                ? 'bg-[#E9DFF8] dark:bg-[#2D2340] border-[#C9B3EC] dark:border-[#49376B] text-[#4C3575] dark:text-[#D5C3F5]'
                : 'border-[#E5E7F0] dark:border-[#2C3044] text-[#697386] dark:text-[#A1A8BD]'
            }`}
          >
            {fitToWidth ? 'Largura' : `${Math.round(zoom * 100)}%`}
          </button>
          <button
            type="button"
            disabled={!pdfDoc}
            onClick={() => {
              setFitToWidth(false);
              setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))));
            }}
            aria-label="Aumentar zoom"
            className="w-7 h-7 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] flex items-center justify-center disabled:opacity-40"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <span className="w-px h-4 bg-[#E5E7F0] dark:bg-[#2C3044] mx-0.5" aria-hidden="true" />

          <button
            type="button"
            disabled={!pdfDoc}
            onClick={() => setSearchOpen((o) => !o)}
            aria-label="Buscar texto no PDF"
            title="Buscar texto no documento"
            className={`w-7 h-7 rounded-lg border flex items-center justify-center disabled:opacity-40 ${
              searchOpen
                ? 'bg-[#DCEBFA] dark:bg-[#1D2B3D] border-[#93C5FD] text-[#1D4ED8] dark:text-[#93C5FD]'
                : 'border-[#E5E7F0] dark:border-[#2C3044] text-[#697386] dark:text-[#A1A8BD]'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            disabled={!pdfDoc}
            onClick={() =>
              togglePdfBookmark({
                documentId: effectiveDocId,
                driveFileId: effectiveDriveFileId,
                fileName: req.fileName,
                subjectId: req.subjectId ?? matchedLibraryDoc?.subjectId,
                lessonId: req.lessonId,
                pageNumber: currentPage,
                label: req.chapterOrSection
                  ? `${req.chapterOrSection} · p. ${currentPage}`
                  : `Página ${currentPage} · ${req.fileName}`,
              })
            }
            aria-label={isCurrentPageBookmarked ? 'Remover marcador da página' : 'Marcar página'}
            title={isCurrentPageBookmarked ? 'Remover marcador' : 'Marcar página'}
            className={`w-7 h-7 rounded-lg border flex items-center justify-center disabled:opacity-40 ${
              isCurrentPageBookmarked
                ? 'bg-[#F5E8BB] dark:bg-[#332B19] border-[#E4D191] text-[#926510] dark:text-[#F5D378]'
                : 'border-[#E5E7F0] dark:border-[#2C3044] text-[#697386] dark:text-[#A1A8BD]'
            }`}
          >
            {isCurrentPageBookmarked ? (
              <BookmarkCheck className="w-3.5 h-3.5" />
            ) : (
              <Bookmark className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowPageNotesDrawer((v) => !v)}
            className={`px-2 py-1 rounded-lg border text-[11px] font-medium flex items-center gap-1 whitespace-nowrap ${
              showPageNotesDrawer
                ? 'bg-[#D9F2E5] dark:bg-[#183029] border-[#86EFAC] text-[#166534] dark:text-[#A7F3D0]'
                : 'border-[#E5E7F0] dark:border-[#2C3044] text-[#697386] dark:text-[#A1A8BD]'
            }`}
          >
            <StickyNote className="w-3.5 h-3.5" />
            <span className="font-mono tabular-nums">{pageAnnotations.length}</span>
          </button>

          {/* Instant Fallback Toggle: PDF.js (Grifar) vs Native Browser / Drive Viewer */}
          {(pdfDoc || blobUrl || drivePreviewEmbedUrl) && (
            <button
              type="button"
              onClick={() => {
                if (viewerMode === 'pdfjs') {
                  if (blobUrl) setViewerMode('native_blob');
                  else if (drivePreviewEmbedUrl) setViewerMode('drive_preview');
                } else if (pdfDoc) {
                  setViewerMode('pdfjs');
                } else {
                  setReloadNonce((n) => n + 1);
                }
              }}
              title="Alternar entre leitor com marca-texto (PDF.js) e visualizador nativo/Drive"
              className="px-2 py-1 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] text-[11px] font-medium text-[#5E3F91] dark:text-[#D5C0FA] hover:border-[#9674C4] whitespace-nowrap"
            >
              {viewerMode === 'pdfjs' ? 'Modo Nativo' : 'Modo Grifar'}
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Text Search Bar */}
      {searchOpen && pdfDoc && (
        <form
          onSubmit={handleRunSearch}
          className="px-3 py-2 border-b border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar palavra ou artigo no PDF..."
            className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] text-xs"
          />
          <button
            type="submit"
            disabled={searching}
            className="px-3 py-1.5 rounded-lg bg-[#9674C4] text-white text-xs font-medium whitespace-nowrap"
          >
            {searching ? 'Buscando...' : 'Buscar'}
          </button>
          {searchMatches.length > 0 && (
            <div className="flex items-center gap-1 text-[11px] font-mono tabular-nums">
              <span>
                {searchMatchIdx + 1}/{searchMatches.length}
              </span>
              <button
                type="button"
                onClick={() => {
                  const next = (searchMatchIdx + 1) % searchMatches.length;
                  setSearchMatchIdx(next);
                  goToPage(searchMatches[next]);
                }}
                className="px-1.5 py-1 rounded border border-[#E5E7F0] dark:border-[#2C3044]"
              >
                Próx.
              </button>
            </div>
          )}
        </form>
      )}

      {/* Contextual Highlighting & Annotation Bar (appears whenever text is selected on the PDF) */}
      {pendingSelection && (
        <div className="px-3.5 py-3 border-b border-[#D5C3F0] dark:border-[#49376B] bg-[#F6F1FC] dark:bg-[#231B33] space-y-2.5 shrink-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs text-[#252638] dark:text-[#F1F2F8] line-clamp-2 italic">
              “{pendingSelection.quoteText}”
            </p>
            <button
              type="button"
              onClick={() => setPendingSelection(null)}
              aria-label="Cancelar seleção"
              className="text-[#697386] hover:text-[#252638] shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(ANNOTATION_COLORS) as AnnotationColor[]).map((colorKey) => {
              const cfg = ANNOTATION_COLORS[colorKey];
              const active = selectedColor === colorKey;
              return (
                <button
                  key={colorKey}
                  type="button"
                  onClick={() => setSelectedColor(colorKey)}
                  title={`Cor ${cfg.label}`}
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${
                    active
                      ? 'border-[#252638] dark:border-white scale-110'
                      : 'border-black/15'
                  }`}
                  style={{ backgroundColor: cfg.swatch }}
                />
              );
            })}

            <button
              type="button"
              onClick={() =>
                setSelectedStyle((s) => (s === 'highlight' ? 'underline' : 'highlight'))
              }
              className={`ml-1 px-2 py-1 rounded-lg border text-[11px] font-medium flex items-center gap-1 whitespace-nowrap ${
                selectedStyle === 'underline'
                  ? 'bg-[#252638] text-white border-[#252638]'
                  : 'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044]'
              }`}
            >
              {selectedStyle === 'underline' ? (
                <Underline className="w-3 h-3" />
              ) : (
                <Highlighter className="w-3 h-3" />
              )}
              {selectedStyle === 'underline' ? 'Sublinhado' : 'Marca-texto'}
            </button>

            <button
              type="button"
              onClick={handleAskFluctuateSelection}
              className="px-2 py-1 rounded-lg border border-[#C9B3EC] dark:border-[#49376B] bg-white dark:bg-[#1A1C28] text-[#7B58AD] dark:text-[#C5AEED] text-[11px] font-medium flex items-center gap-1 whitespace-nowrap hover:bg-[#E9DFF8]/40"
            >
              <Sparkles className="w-3 h-3" />
              Perguntar ao Fluctuate
            </button>

            <button
              type="button"
              onClick={handleCreateFlashcardFromSelection}
              className="px-2 py-1 rounded-lg border border-[#B5E2CC] dark:border-[#2A5344] bg-white dark:bg-[#1A1C28] text-[#1D6B4A] dark:text-[#9CE0BE] text-[11px] font-medium flex items-center gap-1 whitespace-nowrap hover:bg-[#D9F2E5]/40"
            >
              <Layers className="w-3 h-3" />
              Criar flashcard
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Adicionar nota pessoal (opcional)..."
              className="px-2.5 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] text-xs"
            />
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={tagsDraft}
                onChange={(e) => setTagsDraft(e.target.value)}
                placeholder="Tags (ex.: prazo, exceção)"
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#1A1C28] text-xs"
              />
              <button
                type="button"
                onClick={() => handleSaveSelectionAnnotation()}
                className="px-3 py-1.5 rounded-lg bg-[#9674C4] text-white text-xs font-medium whitespace-nowrap"
              >
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Collapsible Current-Page Annotations Drawer */}
      {showPageNotesDrawer && (
        <div className="px-3.5 py-3 border-b border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] max-h-56 overflow-y-auto space-y-2 shrink-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">
              Marcações e notas na página {currentPage} ({pageAnnotations.length})
            </span>
            <button
              type="button"
              onClick={() => setShowPageNotesDrawer(false)}
              className="text-xs text-[#697386] hover:underline"
            >
              Fechar
            </button>
          </div>
          {pageAnnotations.length === 0 ? (
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
              Selecione qualquer trecho de texto na página do PDF para destacar em 5 cores, sublinhar, anotar ou perguntar ao Fluctuate.
            </p>
          ) : (
            pageAnnotations.map((ann) => {
              const cfg = ANNOTATION_COLORS[ann.color];
              const isEditing = editingNoteId === ann.id;
              return (
                <div
                  key={ann.id}
                  className={`rounded-xl border p-2.5 space-y-1.5 text-xs ${cfg.cardTint}`}
                >
                  <p className="text-[#252638] dark:text-[#F1F2F8] italic line-clamp-2">
                    “{ann.quoteText}”
                  </p>
                  {isEditing ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={editingNoteText}
                        onChange={(e) => setEditingNoteText(e.target.value)}
                        className="flex-1 px-2 py-1 rounded bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          updatePdfAnnotation(ann.id, { noteText: editingNoteText });
                          setEditingNoteId(null);
                        }}
                        className="px-2 py-1 rounded bg-[#9674C4] text-white text-[11px]"
                      >
                        Salvar
                      </button>
                    </div>
                  ) : (
                    ann.noteText && (
                      <p className="text-[#4A5268] dark:text-[#D5D9E6]">{ann.noteText}</p>
                    )
                  )}
                  <div className="flex items-center justify-between pt-0.5 text-[11px] text-[#697386] dark:text-[#A1A8BD]">
                    <span>
                      {ann.style === 'underline' ? 'Sublinhado' : 'Destaque'} · {cfg.label}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(ann.id);
                          setEditingNoteText(ann.noteText);
                        }}
                        className="hover:underline"
                      >
                        Editar nota
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePdfAnnotation(ann.id)}
                        className="text-rose-600 dark:text-rose-400 hover:underline inline-flex items-center gap-0.5"
                      >
                        <Trash2 className="w-3 h-3" />
                        Remover
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Hidden local PDF attachment input (always mounted so any mode can attach a local PDF) */}
      <input
        ref={localFileInputRef}
        type="file"
        accept="application/pdf"
        onChange={handleAttachLocalPdf}
        className="hidden"
      />

      {/* Main Scrollable PDF Viewport */}
      <div
        ref={containerRef}
        className="flex-1 overflow-auto bg-[#ECEEF5] dark:bg-[#0D0E16] p-4 flex flex-col items-center"
      >
        {loading && (
          <div className="my-auto flex flex-col items-center gap-3 text-center py-12">
            <Loader2 className="w-7 h-7 animate-spin text-[#9674C4]" />
            <p className="text-sm font-medium text-[#252638] dark:text-[#F1F2F8]">
              Carregando material original (página {req.pageNumber})...
            </p>
            <p className="text-xs text-[#697386] dark:text-[#A1A8BD] max-w-xs">
              Verificando cache local, Google Drive e camada de texto selecionável.
            </p>
          </div>
        )}

        {/* MODE A: NATIVE BROWSER BLOB PDF VIEWER (Zero-fail fallback for local/Drive binary PDFs) */}
        {!loading && !loadError && viewerMode === 'native_blob' && blobUrl && (
          <div className="w-full h-full min-h-[72vh] flex flex-col gap-2">
            <div className="rounded-xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#4A5268] dark:text-[#C8CEE0]">
                Visualizador nativo de PDF ativo (página {currentPage}).
              </span>
              {pdfDoc && (
                <button
                  type="button"
                  onClick={() => setViewerMode('pdfjs')}
                  className="text-xs font-semibold text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
                >
                  Voltar ao modo marca-texto
                </button>
              )}
            </div>
            <iframe
              title={req.fileName}
              src={`${blobUrl}#page=${currentPage}`}
              className="w-full flex-1 min-h-[68vh] rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white"
            />
          </div>
        )}

        {/* MODE B: EMBEDDED GOOGLE DRIVE PREVIEW (Immediate visual access even without active OAuth token!) */}
        {!loading && !loadError && viewerMode === 'drive_preview' && drivePreviewEmbedUrl && (
          <div className="w-full h-full min-h-[72vh] flex flex-col gap-2.5">
            <div className="rounded-xl bg-white dark:bg-[#1A1C28] border border-[#D3BFEF] dark:border-[#49376B] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <p className="text-[#4A5268] dark:text-[#C8CEE0] flex-1 min-w-[200px]">
                {driveFallbackNotice ||
                  'Exibindo PDF diretamente do seu Google Drive.'}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {!driveConnected && (
                  <button
                    type="button"
                    onClick={() => void connectDriveAccount()}
                    className="px-2.5 py-1.5 rounded-lg bg-[#9674C4] text-white text-[11px] font-medium inline-flex items-center gap-1"
                  >
                    <Cloud className="w-3.5 h-3.5" />
                    <span>Sincronizar Drive (grifar)</span>
                  </button>
                )}
                {driveOpenUrl && (
                  <a
                    href={driveOpenUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1.5 rounded-lg border border-[#E5E7F0] dark:border-[#2C3044] text-[11px] font-medium text-[#5E3F91] dark:text-[#D5C0FA] inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>Abrir no Drive</span>
                  </a>
                )}
              </div>
            </div>
            <iframe
              title={req.fileName}
              src={drivePreviewEmbedUrl}
              allow="autoplay"
              className="w-full flex-1 min-h-[70vh] rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white"
            />
          </div>
        )}

        {/* MODE C: BUILT-IN OFFICIAL NORMATIVE TEXT READER (Constituição, RICD, Edital Cebraspe, Câmara/SECOM, RCCN) */}
        {!loading && !loadError && viewerMode === 'official_text' && officialNormativeDoc && (
          <div className="w-full max-w-2xl space-y-4 pb-8">
            <div className="rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#D3BFEF] dark:border-[#49376B] p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0 flex-1">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#6C4A9E] dark:text-[#D5C0FA]">
                    <FileText className="w-3.5 h-3.5" />
                    <span>Leitor Integrado de Fonte Oficial (100% offline)</span>
                  </span>
                  <h3 className="text-base sm:text-lg font-semibold text-[#252638] dark:text-[#F1F2F8]">
                    {officialNormativeDoc.title}
                  </h3>
                  <p className="text-xs text-[#697386] dark:text-[#A1A8BD]">
                    {officialNormativeDoc.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={req.externalUrl || officialNormativeDoc.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-[#9674C4] hover:bg-[#815EB2] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{officialNormativeDoc.officialSiteLabel}</span>
                </a>
                <button
                  type="button"
                  onClick={() => localFileInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#9674C4]"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Vincular meu PDF local</span>
                </button>
              </div>

              {/* Quick filter inside official text */}
              <div className="relative pt-1">
                <Search className="w-3.5 h-3.5 text-[#697386] absolute left-3 top-1/2 -translate-y-1/2 mt-0.5 pointer-events-none" />
                <input
                  type="search"
                  value={officialFilter}
                  onChange={(e) => setOfficialFilter(e.target.value)}
                  placeholder="Filtrar artigos, incisos ou palavras-chave neste documento..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-[#F8F9FC] dark:bg-[#12131C] text-xs text-[#252638] dark:text-[#F1F2F8] focus:outline-none focus:border-[#9674C4]"
                />
              </div>
            </div>

            {officialNormativeDoc.sections
              .filter((sec) => {
                const q = officialFilter.trim().toLowerCase();
                if (!q) return true;
                return `${sec.heading} ${sec.citationTag ?? ''} ${sec.paragraphs.join(' ')}`
                  .toLowerCase()
                  .includes(q);
              })
              .map((sec) => {
                const citationLower = (req.legalCitation ?? '').toLowerCase();
                const isCitedSection =
                  citationLower.length > 3 &&
                  (`${sec.heading} ${sec.citationTag ?? ''}`
                    .toLowerCase()
                    .includes(citationLower.slice(0, 12)) ||
                    sec.paragraphs.some((p) => p.toLowerCase().includes(citationLower.slice(0, 12))));

                return (
                  <article
                    key={sec.id}
                    className={`rounded-2xl border p-5 space-y-3 ${
                      isCitedSection
                        ? 'bg-[#F6F1FC] dark:bg-[#241C35] border-[#BFA3E8] dark:border-[#5D4488]'
                        : 'bg-white dark:bg-[#1A1C28] border-[#E5E7F0] dark:border-[#2C3044]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#ECEEF5] dark:border-[#25283B]">
                      <h4 className="text-sm font-semibold text-[#252638] dark:text-[#F1F2F8]">
                        {sec.heading}
                      </h4>
                      {sec.citationTag && (
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded-lg bg-[#E9DFF8] dark:bg-[#2D2340] text-[#5E3F91] dark:text-[#D5C0FA]">
                          {sec.citationTag}
                        </span>
                      )}
                    </div>
                    <div className="space-y-2.5 text-xs sm:text-[13.5px] leading-relaxed text-[#31384B] dark:text-[#D4D9E8] select-text">
                      {sec.paragraphs.map((para, pIdx) => (
                        <p key={pIdx}>{para}</p>
                      ))}
                    </div>
                  </article>
                );
              })}
          </div>
        )}

        {/* ERROR / RECOVERY PANEL (with quick-open list of real PDFs from this subject!) */}
        {!loading && loadError && (
          <div className="my-auto max-w-md w-full rounded-2xl bg-white dark:bg-[#1A1C28] border border-[#E5E7F0] dark:border-[#2C3044] p-6 space-y-4 text-left">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#F5E8BB] dark:bg-[#332B19] text-[#926510] dark:text-[#F5D378] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[#252638] dark:text-[#F1F2F8]">
                  PDF original aguardando vínculo
                </h3>
                <p className="text-xs leading-relaxed text-[#4A5268] dark:text-[#C8CEE0]">
                  {loadError}
                </p>
              </div>
            </div>

            {req.chapterOrSection && (
              <div className="rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] p-3 text-xs space-y-1">
                <p className="font-semibold text-[#252638] dark:text-[#F1F2F8]">
                  Referência solicitada
                </p>
                <p className="text-[#697386] dark:text-[#A1A8BD]">
                  {req.fileName}
                  {req.pageNumber ? ` · p. ${req.pageNumber}` : ''}
                </p>
                <p className="text-[#697386] dark:text-[#A1A8BD]">{req.chapterOrSection}</p>
                {req.legalCitation && (
                  <p className="font-medium text-[#7B58AD] dark:text-[#C5AEED]">
                    {req.legalCitation}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="px-3.5 py-2 rounded-xl bg-[#9674C4] text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Tentar novamente
              </button>

              {!driveConnected && (
                <button
                  type="button"
                  onClick={() => void connectDriveAccount()}
                  className="px-3.5 py-2 rounded-xl border border-[#C9B3EC] dark:border-[#49376B] bg-[#E9DFF8]/50 dark:bg-[#2D2340] text-[#4C3575] dark:text-[#D5C3F5] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  Sincronizar Google Drive
                </button>
              )}

              <button
                type="button"
                onClick={() => localFileInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] bg-white dark:bg-[#12131C] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap hover:border-[#9674C4]"
              >
                <Upload className="w-3.5 h-3.5" />
                Carregar PDF local
              </button>

              {externalOpenUrl && (
                <a
                  href={externalOpenUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-xl border border-[#E5E7F0] dark:border-[#2C3044] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap text-[#7B58AD] dark:text-[#C5AEED] hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Abrir link externo
                </a>
              )}
            </div>

            {subjectFallbackDocs.length > 0 && (
              <div className="pt-3 border-t border-[#E5E7F0] dark:border-[#2C3044] space-y-2">
                <p className="text-[11px] font-semibold text-[#697386] dark:text-[#A1A8BD]">
                  PDFs já disponíveis nesta disciplina:
                </p>
                <div className="space-y-1.5">
                  {subjectFallbackDocs.map((doc) => (
                    <a
                      key={doc.id}
                      href={
                        doc.driveWebViewLink ||
                        (doc.driveFileId
                          ? `https://drive.google.com/file/d/${encodeURIComponent(doc.driveFileId)}/view`
                          : '#')
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F8F9FC] dark:bg-[#12131C] border border-[#E5E7F0] dark:border-[#2C3044] hover:border-[#9674C4] text-xs"
                    >
                      <span className="truncate font-medium text-[#252638] dark:text-[#F1F2F8]">
                        {doc.fileName}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#7B58AD] shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* MODE D: INTERACTIVE PDF.JS CANVAS + HIGHLIGHTER */}
        {!loading && !loadError && viewerMode === 'pdfjs' && pdfDoc && (
          <div className="space-y-2.5 flex flex-col items-center">
            <p className="text-[11px] text-[#697386] dark:text-[#A1A8BD] text-center">
              Selecione qualquer trecho no PDF abaixo para destacar em 5 cores, sublinhar, criar flashcard ou perguntar ao Fluctuate.
            </p>

            {/* PDF Page Surface: Canvas + Highlight Overlay + Selectable Text Layer */}
            <div
              ref={pageSurfaceRef}
              onMouseUp={handleTextLayerMouseUp}
              className="relative bg-white shadow-md rounded-md overflow-hidden select-text"
              style={{
                width: `${viewportDims.width}px`,
                height: `${viewportDims.height}px`,
              }}
            >
              <canvas ref={canvasRef} className="block" />

              {/* Persistent Highlights & Underlines Layer (stored separately from original PDF) */}
              <div className="absolute inset-0 pointer-events-none z-10">
                {pageAnnotations.map((ann) => {
                  const cfg = ANNOTATION_COLORS[ann.color];
                  const isFocused = req.highlightAnnotationId === ann.id;
                  return ann.rects.map((rect, rIdx) => (
                    <div
                      key={`${ann.id}-${rIdx}`}
                      title={ann.noteText || ann.quoteText}
                      className={`absolute transition-all ${
                        isFocused ? 'ring-2 ring-[#9674C4] animate-pulse' : ''
                      }`}
                      style={{
                        left: `${rect.x * 100}%`,
                        top: `${rect.y * 100}%`,
                        width: `${rect.width * 100}%`,
                        height: `${rect.height * 100}%`,
                        backgroundColor:
                          ann.style === 'highlight' ? cfg.overlayBg : 'transparent',
                        borderBottom:
                          ann.style === 'underline'
                            ? `2.5px solid ${cfg.underlineColor}`
                            : undefined,
                        borderRadius: ann.style === 'highlight' ? '2px' : undefined,
                      }}
                    />
                  ));
                })}
              </div>

              {/* Transparent Positioned Text Layer for Real Text Selection */}
              <div className="absolute inset-0 z-20 overflow-hidden leading-none">
                {textSpans.map((span, idx) => (
                  <span
                    key={idx}
                    style={{
                      position: 'absolute',
                      left: `${span.leftPct}%`,
                      top: `${span.topPct}%`,
                      width: `${span.widthPct}%`,
                      height: `${span.heightPct}%`,
                      fontSize: `${span.fontSizePx}px`,
                      color: 'transparent',
                      whiteSpace: 'pre',
                      cursor: 'text',
                      userSelect: 'text',
                    }}
                  >
                    {span.str}
                  </span>
                ))}
              </div>

              {renderingPage && (
                <div className="absolute inset-0 bg-white/50 flex items-center justify-center z-30">
                  <Loader2 className="w-6 h-6 animate-spin text-[#9674C4]" />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
