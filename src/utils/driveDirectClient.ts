import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type {
  DetectedChapterOutline,
  DocumentCategory,
  ExtractedDocumentPayload,
  ExtractedPageInfo,
} from '../types/study';
import { AUTHORIZED_DRIVE_FOLDER_ID } from './googleDriveAuth';

// Ensure bundled local worker is configured for browser-side PDF extraction
if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const MAX_PDF_BYTES = 30 * 1024 * 1024; // 30 MB safety cap

interface DriveApiFile {
  id: string;
  name: string;
  mimeType: string;
  parents?: string[];
  size?: string;
  modifiedTime?: string;
  md5Checksum?: string;
  webViewLink?: string;
}

export interface DirectScannedDriveFile {
  driveFileId: string;
  fileName: string;
  title: string;
  mimeType: string;
  fileSizeBytes?: number;
  driveModifiedTime?: string;
  driveMd5Checksum?: string;
  driveWebViewLink?: string;
  folderPath: string;
  subjectId: string;
  folderPriorityNumber?: number;
  documentCategory: DocumentCategory;
}

export interface DirectDriveScanResult {
  rootFolder: {
    id: string;
    name: string;
    webViewLink?: string;
  };
  scannedAt: string;
  foldersScanned: number;
  totalFiles: number;
  files: DirectScannedDriveFile[];
}

export class DriveApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'DriveApiError';
    this.status = status;
  }
}

export function isValidDriveId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{8,128}$/.test(id);
}

const SUBJECT_RECOGNITION_RULES: Array<{
  subjectId: string;
  defaultPriority: number;
  keywords: string[];
}> = [
  {
    subjectId: 'regimento-interno',
    defaultPriority: 1,
    keywords: [
      'regimento interno',
      'ricd',
      'resolucao 17',
      'resolução 17',
      'regimento da camara',
      'regimento da câmara',
    ],
  },
  {
    subjectId: 'comunicacao-jornalismo',
    defaultPriority: 2,
    keywords: [
      'comunicacao',
      'comunicação',
      'jornalismo',
      'radio',
      'rádio',
      'tv camara',
      'agencia',
      'agência',
      'assessoria',
      'teoria da comunicacao',
      'redacao jornalistica',
    ],
  },
  {
    subjectId: 'processo-legislativo',
    defaultPriority: 3,
    keywords: [
      'processo legislativo',
      'tramitacao',
      'tramitação',
      'proposicoes',
      'proposições',
      'medida provisoria',
      'emenda constitucional',
    ],
  },
  {
    subjectId: 'discursiva',
    defaultPriority: 4,
    keywords: [
      'discursiva',
      'redacao',
      'redação',
      'estudo de caso',
      'peca pratica',
      'peça prática',
      'parecer',
    ],
  },
  {
    subjectId: 'direito-constitucional',
    defaultPriority: 5,
    keywords: [
      'direito constitucional',
      'constitucional',
      'constituicao',
      'constituição',
      'cf 88',
      'cf88',
      'cf/88',
    ],
  },
  {
    subjectId: 'regimento-comum',
    defaultPriority: 6,
    keywords: ['regimento comum', 'rcn', 'congresso nacional', 'sessao conjunta', 'sessão conjunta'],
  },
  {
    subjectId: 'lingua-portuguesa',
    defaultPriority: 7,
    keywords: [
      'portugues',
      'português',
      'lingua portuguesa',
      'língua portuguesa',
      'gramatica',
      'gramática',
      'interpretacao de texto',
      'redacao oficial',
      'redação oficial',
    ],
  },
  {
    subjectId: 'direito-administrativo',
    defaultPriority: 8,
    keywords: [
      'direito administrativo',
      'administrativo',
      'licitacao',
      'licitação',
      '8112',
      '8.112',
      'improbidade',
      'atos administrativos',
    ],
  },
  {
    subjectId: 'administracao-publica',
    defaultPriority: 9,
    keywords: [
      'administracao publica',
      'administração pública',
      'gestao publica',
      'gestão pública',
      'governanca',
      'governança',
      'orcamento',
      'orçamento',
      'afo',
    ],
  },
  {
    subjectId: 'ciencia-politica',
    defaultPriority: 10,
    keywords: [
      'ciencia politica',
      'ciência política',
      'politica',
      'política',
      'partidos',
      'sistema eleitoral',
      'democracia',
    ],
  },
  {
    subjectId: 'ti-dados',
    defaultPriority: 11,
    keywords: [
      'tecnologia',
      'informacao',
      'informação',
      'dados',
      'ti',
      'informatica',
      'informática',
      'seguranca da informacao',
      'lgpd',
      'ia',
      'inteligencia artificial',
    ],
  },
  {
    subjectId: 'lingua-inglesa',
    defaultPriority: 12,
    keywords: ['ingles', 'inglês', 'lingua inglesa', 'língua inglesa', 'english'],
  },
];

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function recognizeSubjectFromPath(
  folderPath: string,
  fileName: string
): { subjectId: string; folderPriorityNumber?: number } {
  const segments = folderPath
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);
  let folderPriorityNumber: number | undefined;

  for (const seg of segments) {
    const numMatch = seg.match(/^0?([1-9]|1[0-2])(?:\b|[\s._-])/);
    if (numMatch) {
      folderPriorityNumber = Number(numMatch[1]);
      break;
    }
  }

  const haystack = normalizeText(`${folderPath} ${fileName}`);

  for (const rule of SUBJECT_RECOGNITION_RULES) {
    if (rule.keywords.some((kw) => haystack.includes(normalizeText(kw)))) {
      return {
        subjectId: rule.subjectId,
        folderPriorityNumber: folderPriorityNumber ?? rule.defaultPriority,
      };
    }
  }

  if (folderPriorityNumber && folderPriorityNumber >= 1 && folderPriorityNumber <= 12) {
    const byPriority = SUBJECT_RECOGNITION_RULES.find(
      (r) => r.defaultPriority === folderPriorityNumber
    );
    if (byPriority) {
      return { subjectId: byPriority.subjectId, folderPriorityNumber };
    }
  }

  return { subjectId: 'regimento-interno', folderPriorityNumber };
}

function recognizeDocumentCategory(fileName: string, folderPath: string): DocumentCategory {
  const hay = normalizeText(`${folderPath} ${fileName}`);
  if (hay.includes('gabarito')) return 'gabarito';
  if (
    hay.includes('edital') ||
    hay.includes('retificacao') ||
    hay.includes('conteudo programatico')
  ) {
    return 'edital';
  }
  if (
    hay.includes('prova') ||
    hay.includes('caderno') ||
    hay.includes('simulado') ||
    hay.includes('questoes anteriores')
  ) {
    return 'prova_anterior';
  }
  if (
    hay.includes('lei ') ||
    hay.includes('constituicao') ||
    hay.includes('resolucao') ||
    hay.includes('regimento') ||
    hay.includes('decreto') ||
    hay.includes('legislacao') ||
    hay.includes('norma')
  ) {
    if (
      hay.includes('aula') ||
      hay.includes('estrategia') ||
      hay.includes('gran') ||
      hay.includes('curso') ||
      hay.includes('modulo')
    ) {
      return 'material_curso';
    }
    return 'legislacao_oficial';
  }
  if (
    hay.includes('aula') ||
    hay.includes('pdf') ||
    hay.includes('apostila') ||
    hay.includes('curso') ||
    hay.includes('resumo') ||
    hay.includes('modulo') ||
    hay.includes('capitulo')
  ) {
    return 'material_curso';
  }
  return 'outro_documento';
}

async function fetchDriveJson<T>(
  url: string,
  token: string
): Promise<{ status: number; data: T | null }> {
  const response = await fetch(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    return { status: response.status, data: null };
  }
  const data = (await response.json()) as T;
  return { status: response.status, data };
}

/**
 * Recursively scans the authorized Google Drive study folder directly from the browser
 * (read-only, never alters/moves/deletes original files, requires zero backend server).
 */
export async function scanAuthorizedDriveFolderDirect(
  token: string,
  folderId: string = AUTHORIZED_DRIVE_FOLDER_ID
): Promise<DirectDriveScanResult> {
  const safeFolderId = folderId.trim() || AUTHORIZED_DRIVE_FOLDER_ID;
  if (!isValidDriveId(safeFolderId)) {
    throw new DriveApiError('ID de pasta do Google Drive inválido.', 400);
  }

  const rootMeta = await fetchDriveJson<DriveApiFile>(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(safeFolderId)}?fields=id,name,mimeType,webViewLink&supportsAllDrives=true`,
    token
  );

  if (rootMeta.status === 401) {
    throw new DriveApiError(
      'A autorização do Google Drive expirou. Reconecte sua conta para sincronizar.',
      401
    );
  }

  if (rootMeta.status === 403 || rootMeta.status === 404 || !rootMeta.data) {
    throw new DriveApiError(
      'Não foi possível acessar a pasta autorizada do Google Drive. Verifique se a conta conectada possui permissão de leitura na pasta 1OuZHlc8TJZDfvOKoo6CecmzR6IIkbEKI.',
      rootMeta.status === 403 ? 403 : 404
    );
  }

  const queue: Array<{ folderId: string; folderPath: string; depth: number }> = [
    { folderId: safeFolderId, folderPath: '', depth: 0 },
  ];
  const visitedFolders = new Set<string>([safeFolderId]);
  const discoveredFiles: DirectScannedDriveFile[] = [];

  const MAX_DEPTH = 6;
  const MAX_FILES = 500;
  let foldersScanned = 1;

  while (queue.length > 0 && discoveredFiles.length < MAX_FILES) {
    const current = queue.shift()!;
    let pageToken: string | undefined;

    do {
      const params = new URLSearchParams({
        q: `'${current.folderId}' in parents and trashed = false`,
        fields:
          'nextPageToken,files(id,name,mimeType,parents,size,modifiedTime,md5Checksum,webViewLink)',
        pageSize: '100',
        supportsAllDrives: 'true',
        includeItemsFromAllDrives: 'true',
        orderBy: 'folder,name',
      });
      if (pageToken) params.set('pageToken', pageToken);

      const listResp = await fetchDriveJson<{
        nextPageToken?: string;
        files?: DriveApiFile[];
      }>(`${DRIVE_API_BASE}/files?${params.toString()}`, token);

      if (listResp.status === 401) {
        throw new DriveApiError(
          'Sessão Google Drive expirada durante a varredura. Reconecte e tente novamente.',
          401
        );
      }

      if (!listResp.data) break;

      for (const item of listResp.data.files ?? []) {
        if (item.mimeType === 'application/vnd.google-apps.folder') {
          if (current.depth < MAX_DEPTH && !visitedFolders.has(item.id)) {
            visitedFolders.add(item.id);
            foldersScanned += 1;
            const nextPath = current.folderPath
              ? `${current.folderPath} / ${item.name}`
              : item.name;
            queue.push({
              folderId: item.id,
              folderPath: nextPath,
              depth: current.depth + 1,
            });
          }
        } else {
          const isStudyDoc =
            item.mimeType === 'application/pdf' ||
            item.mimeType === 'application/vnd.google-apps.document' ||
            item.mimeType === 'text/plain' ||
            item.name.toLowerCase().endsWith('.pdf') ||
            item.name.toLowerCase().endsWith('.docx');

          if (!isStudyDoc) continue;

          const folderPath = current.folderPath || rootMeta.data.name || 'Pasta Raiz';
          const { subjectId, folderPriorityNumber } = recognizeSubjectFromPath(
            folderPath,
            item.name
          );
          const documentCategory = recognizeDocumentCategory(item.name, folderPath);

          discoveredFiles.push({
            driveFileId: item.id,
            fileName: item.name,
            title: item.name.replace(/\.(pdf|docx|txt)$/i, ''),
            mimeType: item.mimeType,
            fileSizeBytes: item.size ? Number(item.size) : undefined,
            driveModifiedTime: item.modifiedTime,
            driveMd5Checksum: item.md5Checksum,
            driveWebViewLink: item.webViewLink,
            folderPath,
            subjectId,
            folderPriorityNumber,
            documentCategory,
          });

          if (discoveredFiles.length >= MAX_FILES) break;
        }
      }

      pageToken = listResp.data.nextPageToken;
    } while (pageToken && discoveredFiles.length < MAX_FILES);
  }

  return {
    rootFolder: {
      id: rootMeta.data.id,
      name: rootMeta.data.name,
      webViewLink: rootMeta.data.webViewLink,
    },
    scannedAt: new Date().toISOString(),
    foldersScanned,
    totalFiles: discoveredFiles.length,
    files: discoveredFiles,
  };
}

/**
 * Fetches an original PDF (or Google Doc exported as PDF) directly from Google Drive
 * into browser memory without requiring a backend proxy server.
 */
export async function fetchDrivePdfArrayBufferDirect(
  token: string,
  fileId: string,
  mimeType: string = 'application/pdf'
): Promise<ArrayBuffer> {
  if (!isValidDriveId(fileId)) {
    throw new DriveApiError('Identificador de arquivo do Google Drive inválido.', 400);
  }

  const downloadUrl =
    mimeType === 'application/vnd.google-apps.document'
      ? `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}/export?mimeType=application/pdf`
      : `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`;

  const response = await fetch(downloadUrl, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (response.status === 401) {
    throw new DriveApiError(
      'Sessão Google Drive expirada. Reconecte para abrir o PDF.',
      401
    );
  }
  if (response.status === 403) {
    throw new DriveApiError(
      'A conta Google conectada não tem permissão de leitura para este arquivo no Google Drive.',
      403
    );
  }
  if (response.status === 404) {
    throw new DriveApiError(
      'Arquivo não encontrado no Google Drive (pode ter sido movido ou removido da pasta autorizada).',
      404
    );
  }
  if (!response.ok) {
    throw new DriveApiError(
      `Não foi possível carregar o PDF original do Google Drive (HTTP ${response.status}).`,
      response.status
    );
  }

  const buffer = await response.arrayBuffer();
  if (buffer.byteLength > MAX_PDF_BYTES) {
    throw new DriveApiError(
      'Arquivo excede o limite de 30 MB para carregamento direto no navegador.',
      413
    );
  }
  return buffer;
}

async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
      return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below if subtle crypto is unavailable in an insecure context
  }
  const bytes = new Uint8Array(buffer);
  let hash = 2166136261;
  for (let i = 0; i < bytes.length; i += Math.max(1, Math.floor(bytes.length / 4096))) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 16777619);
  }
  return `fnv-${(hash >>> 0).toString(16)}-${bytes.length}`;
}

function detectChaptersFromPages(pages: ExtractedPageInfo[]): DetectedChapterOutline[] {
  const headingPatterns = [
    /^(CAP[ÍI]TULO|T[ÍI]TULO|SE[ÇC][ÃA]O|M[ÓO]DULO|UNIDADE|PARTE|AULA)\s+[0-9IVXLC]+/i,
    /^\d{1,2}(\.\d{1,2})?\s*[-–.)]\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ][^\n]{3,90}$/,
    /^(SUM[ÁA]RIO|APRESENTA[ÇC][ÃA]O|INTRODU[ÇC][ÃA]O|QUEST[ÕO]ES COMENTADAS|LISTA DE QUEST[ÕO]ES|RESUMO|GABARITO|CONSIDERA[ÇC][ÕO]ES FINAIS)\b/i,
  ];

  const found: Array<{ title: string; pageStart: number }> = [];

  for (const p of pages) {
    const lines = p.text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length >= 4 && l.length <= 120);

    for (const line of lines.slice(0, 14)) {
      if (headingPatterns.some((rx) => rx.test(line))) {
        const cleanedTitle = line.replace(/\s+/g, ' ').trim();
        const prev = found[found.length - 1];
        if (!prev || prev.title.toLowerCase() !== cleanedTitle.toLowerCase()) {
          found.push({ title: cleanedTitle, pageStart: p.pageNumber });
          break;
        }
      }
    }
  }

  const totalPages = pages.length;
  if (found.length === 0) {
    const chunkSize = totalPages > 40 ? 15 : totalPages > 15 ? 8 : Math.max(1, totalPages);
    const blocks: DetectedChapterOutline[] = [];
    for (let start = 1; start <= totalPages; start += chunkSize) {
      const end = Math.min(totalPages, start + chunkSize - 1);
      const slice = pages.slice(start - 1, end);
      const blockChars = slice.reduce((sum, p) => sum + p.charCount, 0);
      const legalSet = new Set<string>();
      for (const p of slice) {
        for (const prov of p.legalProvisions) legalSet.add(prov);
      }
      blocks.push({
        id: `sec-${start}-${end}`,
        title: `Bloco de leitura (páginas ${start}–${end})`,
        startPage: start,
        endPage: end,
        charCount: blockChars,
        legalProvisions: Array.from(legalSet).slice(0, 12),
      });
    }
    return blocks;
  }

  return found.map((entry, idx) => {
    const nextStart = found[idx + 1]?.pageStart;
    const endPage = nextStart ? Math.max(entry.pageStart, nextStart - 1) : totalPages;
    const slice = pages.slice(entry.pageStart - 1, endPage);
    const charCount = slice.reduce((sum, p) => sum + p.charCount, 0);
    const legalSet = new Set<string>();
    for (const p of slice) {
      for (const prov of p.legalProvisions) legalSet.add(prov);
    }
    return {
      id: `chap-${idx + 1}-p${entry.pageStart}`,
      title: entry.title,
      startPage: entry.pageStart,
      endPage,
      charCount,
      legalProvisions: Array.from(legalSet).slice(0, 12),
    };
  });
}

function extractLegalProvisionsFromText(text: string): string[] {
  const matches = new Set<string>();
  const patterns = [
    /\bArt\.\s*\d+[º°]?(?:-[A-Z])?(?:,\s*(?:§\s*\d+[º°]?|par[áa]grafo\s+[úu]nico|inciso\s+[IVXLC]+))?/gi,
    /\bLei(?:\s+Complementar)?\s+n[º°.]?\s*[\d.]+\/\d{2,4}\b/gi,
    /\bResolu[çc][ãa]o\s+n[º°.]?\s*\d+\/\d{2,4}\b/gi,
    /\b(?:CF\/88|RICD|RCN|LAI|LGPD)\b/g,
  ];
  for (const rx of patterns) {
    let m: RegExpExecArray | null;
    while ((m = rx.exec(text)) !== null) {
      matches.add(m[0].replace(/\s+/g, ' ').trim());
      if (matches.size >= 16) return Array.from(matches);
    }
  }
  return Array.from(matches);
}

/**
 * Extracts exact page-by-page text, SHA-256 fingerprint, scanned-page warnings,
 * and structural chapters directly in the browser via PDF.js (zero backend server needed).
 */
export async function extractPdfInBrowser(
  arrayBuffer: ArrayBuffer,
  documentId: string,
  fileName: string
): Promise<ExtractedDocumentPayload> {
  const sha256Fingerprint = await computeSha256Hex(arrayBuffer);
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer.slice(0)) });
  const pdf = await loadingTask.promise;

  try {
    const totalPages = pdf.numPages;
    type RawExtractedPage = {
      pageNumber: number;
      lines: Array<{ text: string; isTopBand: boolean; isBottomBand: boolean; gapBefore: boolean }>;
    };
    const rawPages: RawExtractedPage[] = [];

    for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1 });
      const pageHeight = viewport.height || 842;
      const textContent = await page.getTextContent();

      interface PositionedSpan {
        str: string;
        x: number;
        y: number;
        width: number;
        fontSize: number;
      }

      const spans: PositionedSpan[] = [];
      for (const rawItem of textContent.items) {
        if (!('str' in rawItem)) continue;
        const item = rawItem as {
          str: string;
          width?: number;
          height?: number;
          transform?: number[];
        };
        if (!item.str) continue;
        const tr = Array.isArray(item.transform) ? item.transform : [1, 0, 0, 10, 0, 0];
        const fontSize = Math.max(6, Math.abs(tr[3] || item.height || 10));
        const x = Number.isFinite(tr[4]) ? tr[4] : 0;
        const y = Number.isFinite(tr[5]) ? tr[5] : 0;
        const width =
          typeof item.width === 'number' && Number.isFinite(item.width)
            ? item.width
            : item.str.length * fontSize * 0.45;
        spans.push({ str: item.str, x, y, width, fontSize });
      }

      // Group spans onto visual baselines (reading order: top to bottom, left to right)
      spans.sort((a, b) => {
        const yTol = Math.max(2.5, Math.min(a.fontSize, b.fontSize) * 0.42);
        if (Math.abs(a.y - b.y) > yTol) return b.y - a.y;
        return a.x - b.x;
      });

      interface VisualLine {
        y: number;
        fontSize: number;
        spans: PositionedSpan[];
      }
      const visualLines: VisualLine[] = [];
      for (const sp of spans) {
        const current = visualLines[visualLines.length - 1];
        const yTol = Math.max(2.5, Math.min(sp.fontSize, current?.fontSize ?? sp.fontSize) * 0.45);
        if (current && Math.abs(current.y - sp.y) <= yTol) {
          current.spans.push(sp);
        } else {
          visualLines.push({ y: sp.y, fontSize: sp.fontSize, spans: [sp] });
        }
      }

      // Estimate typical single-line vertical spacing on this page to detect real paragraph breaks
      const yDeltas: number[] = [];
      for (let i = 1; i < visualLines.length; i++) {
        const d = visualLines[i - 1].y - visualLines[i].y;
        if (d > 4 && d < 42) yDeltas.push(d);
      }
      yDeltas.sort((a, b) => a - b);
      const medianLineStep =
        yDeltas.length > 0 ? yDeltas[Math.floor(yDeltas.length * 0.5)] : 14;

      const builtLines: RawExtractedPage['lines'] = [];
      let prevLineY: number | null = null;
      let prevFontSize = 11;

      for (const vl of visualLines) {
        vl.spans.sort((a, b) => a.x - b.x);
        let lineText = '';
        let prevEndX: number | null = null;
        let prevStr = '';

        for (const sp of vl.spans) {
          const text = sp.str;
          if (!text) continue;
          if (prevEndX !== null) {
            const gap = sp.x - prevEndX;
            const spaceThreshold = Math.max(1.2, sp.fontSize * 0.16);
            const prevEndsSpace = /\s$/.test(lineText) || /[(\[“"']$/.test(lineText);
            const nextStartsSpace = /^\s/.test(text);
            const nextStartsPunct = /^[,.;:!?)\]}»”º°%]/.test(text);
            const prevEndedHyphen = /-$/.test(prevStr);

            if (
              !prevEndsSpace &&
              !nextStartsSpace &&
              !nextStartsPunct &&
              !prevEndedHyphen &&
              gap > spaceThreshold
            ) {
              lineText += ' ';
            }
          }
          lineText += text;
          prevEndX = sp.x + Math.max(0, sp.width);
          prevStr = text;
        }

        const cleanedLine = lineText
          .replace(/\s+/g, ' ')
          .replace(/[ \t]+([,.;:!?])/g, '$1')
          .trim();

        if (!cleanedLine) continue;

        const verticalDelta = prevLineY !== null ? prevLineY - vl.y : 0;
        const gapBefore =
          prevLineY !== null &&
          verticalDelta > Math.max(medianLineStep * 1.42, prevFontSize * 1.65);

        // Top 9% or bottom 9% of the PDF page are classic running header/footer zones
        const isTopBand = vl.y >= pageHeight * 0.91;
        const isBottomBand = vl.y <= pageHeight * 0.09;

        builtLines.push({
          text: cleanedLine,
          isTopBand,
          isBottomBand,
          gapBefore,
        });

        prevLineY = vl.y;
        prevFontSize = vl.fontSize;
      }

      rawPages.push({ pageNumber, lines: builtLines });
    }

    // Cross-page running header/footer detection:
    // Normalize digits (e.g. "4/125" -> "#/#") and count lines that repeat at the top/bottom of >= 25% of pages
    const normalizeHeaderSig = (text: string) =>
      text
        .toLowerCase()
        .replace(/\d+/g, '#')
        .replace(/\s+/g, ' ')
        .trim();

    const edgeLineCounts = new Map<string, number>();
    for (const rp of rawPages) {
      const seenOnPage = new Set<string>();
      const total = rp.lines.length;
      rp.lines.forEach((ln, idx) => {
        const isEdge = ln.isTopBand || ln.isBottomBand || idx < 3 || idx >= total - 3;
        if (!isEdge) return;
        const sig = normalizeHeaderSig(ln.text);
        if (sig.length >= 4 && !seenOnPage.has(sig)) {
          seenOnPage.add(sig);
          edgeLineCounts.set(sig, (edgeLineCounts.get(sig) ?? 0) + 1);
        }
      });
    }

    const repeatThreshold = totalPages >= 4 ? Math.max(3, Math.ceil(totalPages * 0.25)) : 9999;
    const repeatingEdgeSigs = new Set<string>();
    for (const [sig, count] of edgeLineCounts.entries()) {
      if (count >= repeatThreshold) {
        repeatingEdgeSigs.add(sig);
      }
    }

    const pages: ExtractedPageInfo[] = [];
    const scannedPages: number[] = [];

    for (const rp of rawPages) {
      const total = rp.lines.length;
      const keptLines: Array<{ text: string; gapBefore: boolean }> = [];

      rp.lines.forEach((ln, idx) => {
        const isEdge = ln.isTopBand || ln.isBottomBand || idx < 3 || idx >= total - 3;
        const sig = normalizeHeaderSig(ln.text);
        if (isEdge && repeatingEdgeSigs.has(sig)) {
          return;
        }
        // Also strip obvious course footer/header lines with page ratio (e.g. "... (Comunicação Social - Jornalismo) 4/125")
        if (
          isEdge &&
          (/\b\d{1,3}\s*\/\s*\d{2,4}\s*$/.test(ln.text) ||
            /^\s*www\.[a-z0-9.-]+\.[a-z]{2,}/i.test(ln.text) ||
            /^\s*\d{1,4}\s*$/.test(ln.text))
        ) {
          return;
        }
        keptLines.push({ text: ln.text, gapBefore: ln.gapBefore });
      });

      let pageText = '';
      for (let i = 0; i < keptLines.length; i++) {
        const ln = keptLines[i];
        if (i > 0) {
          pageText += ln.gapBefore ? '\n\n' : '\n';
        }
        pageText += ln.text;
      }

      const normalized = pageText.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
      const charCount = normalized.length;
      const isLikelyScanned = charCount < 45;
      if (isLikelyScanned) scannedPages.push(rp.pageNumber);

      const hasTableHint =
        /\b(tabela|quadro|comparativo)\b/i.test(normalized) ||
        normalized.split('\n').filter((line) => /\s{3,}|\t|\|/.test(line)).length >= 3;

      pages.push({
        pageNumber: rp.pageNumber,
        text: normalized,
        charCount,
        isLikelyScanned,
        hasTableHint,
        legalProvisions: extractLegalProvisionsFromText(normalized),
      });
    }

    const chapters = detectChaptersFromPages(pages);
    const extractionWarnings: string[] = [];

    if (scannedPages.length > 0) {
      const sample = scannedPages.slice(0, 8).join(', ');
      extractionWarnings.push(
        `${scannedPages.length} página(s) apresentaram texto muito curto ou ausente (ex.: p. ${sample}${
          scannedPages.length > 8 ? '...' : ''
        }). Podem ser páginas digitalizadas como imagem ou capas gráficas.`
      );
    }

    const totalChars = pages.reduce((acc, p) => acc + p.charCount, 0);
    if (totalChars < 120) {
      extractionWarnings.push(
        'Texto extraível insuficiente neste PDF (possivelmente documento totalmente digitalizado sem camada de texto).'
      );
    }

    return {
      documentId,
      fileName,
      sha256Fingerprint,
      totalPages,
      extractedAt: new Date().toISOString(),
      scannedPages,
      extractionWarnings,
      chapters,
      pages,
    };
  } finally {
    await (pdf as unknown as { destroy?: () => Promise<void> }).destroy?.();
  }
}
