import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { extractText } from 'unpdf';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const AUTHORIZED_ROOT_FOLDER_ID = '1OuZHlc8TJZDfvOKoo6CecmzR6IIkbEKI';
const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const MAX_PDF_BYTES = 30 * 1024 * 1024; // 30 MB safety limit
const MAX_AI_INPUT_CHARS = 120_000; // Explicit cap so source text is never silently truncated

// In-memory cache & rate limiter for server-side Gemini & extraction routes
const responseCache = new Map<string, { data: unknown; expiresAt: number }>();
const CACHE_TTL_MS = 1000 * 60 * 60 * 4; // 4 hours
const MAX_CACHE_SIZE = 250;

const rateLimitWindow: number[] = [];
const RATE_LIMIT_MAX_PER_MIN = 90;

// Server-side daily AI request & token tracker (keyed by America/Sao_Paulo date)
let serverAiUsageDate = '';
let serverAiRequestsToday = 0;
let serverAiEstimatedTokensToday = 0;

function getSaoPauloDateKeyServer(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function syncServerDailyUsage(): void {
  const today = getSaoPauloDateKeyServer();
  if (serverAiUsageDate !== today) {
    serverAiUsageDate = today;
    serverAiRequestsToday = 0;
    serverAiEstimatedTokensToday = 0;
  }
}

function checkRateLimit(): boolean {
  const now = Date.now();
  while (rateLimitWindow.length > 0 && now - rateLimitWindow[0] > 60_000) {
    rateLimitWindow.shift();
  }
  if (rateLimitWindow.length >= RATE_LIMIT_MAX_PER_MIN) {
    return false;
  }
  rateLimitWindow.push(now);
  return true;
}

function getCached<T>(key: string): T | null {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCached(key: string, data: unknown): void {
  if (responseCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

function extractBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  const match = header.match(/^Bearer\s+([^\s]{20,4096})$/);
  return match ? match[1] : null;
}

function isValidDriveId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{8,128}$/.test(id);
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Dedicated module-scope audio client for Gemini 3.8 TTS models (requires v1beta)
let sharedAudioAi: GoogleGenAI | null = null;
function getAudioGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!sharedAudioAi) {
    sharedAudioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return sharedAudioAi;
}

const VALID_TTS_VOICES = new Set(['Charon', 'Kore', 'Puck', 'Fenrir', 'Zephyr']);

// Bounded LRU audio cache (keeps WAV base64 responses snappy without excessive RAM)
const audioResponseCache = new Map<
  string,
  { audioBase64: string; mimeType: string; durationSec: number; expiresAt: number }
>();
const MAX_AUDIO_CACHE_ITEMS = 45;
const AUDIO_CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours

const AUDIO_DISK_CACHE_DIR = path.resolve(__dirname, 'data', 'audio-cache');

function getDiskAudioPath(key: string): string {
  const safe = key.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 96);
  return path.join(AUDIO_DISK_CACHE_DIR, `${safe}.wav`);
}

function getAudioCached(key: string) {
  const entry = audioResponseCache.get(key);
  if (entry) {
    if (Date.now() <= entry.expiresAt) return entry;
    audioResponseCache.delete(key);
  }
  // Fall back to persistent disk WAV cache so restarts & multiple devices stay instant
  try {
    const filePath = getDiskAudioPath(key);
    if (fs.existsSync(filePath)) {
      const wav = fs.readFileSync(filePath);
      const parsed = parseWavBuffer(wav);
      const bytesPerSample = Math.max(1, (parsed.channels * parsed.bitsPerSample) / 8);
      const durationSec = Number(
        (parsed.pcm.length / (parsed.sampleRate * bytesPerSample)).toFixed(2)
      );
      const hydrated = {
        audioBase64: wav.toString('base64'),
        mimeType: 'audio/wav',
        durationSec,
        expiresAt: Date.now() + AUDIO_CACHE_TTL_MS,
      };
      audioResponseCache.set(key, hydrated);
      return hydrated;
    }
  } catch {
    // Ignore disk cache read errors
  }
  return null;
}

function setAudioCached(
  key: string,
  val: { audioBase64: string; mimeType: string; durationSec: number },
  wavBuffer?: Buffer
) {
  if (audioResponseCache.size >= MAX_AUDIO_CACHE_ITEMS) {
    const oldest = audioResponseCache.keys().next().value;
    if (oldest) audioResponseCache.delete(oldest);
  }
  audioResponseCache.set(key, {
    ...val,
    expiresAt: Date.now() + AUDIO_CACHE_TTL_MS,
  });

  // Persist WAV on disk (bounded to 120 recent files)
  if (wavBuffer && wavBuffer.length > 44) {
    try {
      fs.mkdirSync(AUDIO_DISK_CACHE_DIR, { recursive: true });
      const filePath = getDiskAudioPath(key);
      const tmpPath = `${filePath}.tmp`;
      fs.writeFileSync(tmpPath, wavBuffer);
      fs.renameSync(tmpPath, filePath);

      const files = fs
        .readdirSync(AUDIO_DISK_CACHE_DIR)
        .filter((f) => f.endsWith('.wav'))
        .map((f) => {
          const full = path.join(AUDIO_DISK_CACHE_DIR, f);
          return { full, mtime: fs.statSync(full).mtimeMs };
        })
        .sort((a, b) => a.mtime - b.mtime);
      if (files.length > 120) {
        for (const old of files.slice(0, files.length - 100)) {
          try {
            fs.unlinkSync(old.full);
          } catch {
            // ignore
          }
        }
      }
    } catch {
      // ignore disk write errors
    }
  }
}

/**
 * Prepares Brazilian Portuguese study/legal text for natural, authoritative neural TTS.
 * Expands legal abbreviations and strips markdown syntax so the voice sounds like a real studio mentor.
 */
function cleanTextForSpeech(raw: string, preserveAudioTags = false): string {
  let text = String(raw || '')
    .replace(/\r\n/g, '\n')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-•▪◦]\s+/gm, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

  if (!preserveAudioTags) {
    text = text.replace(/<[^>]+>/g, ' ');
  }

  // Natural pronunciation for Brazilian legislative & journalism abbreviations
  const replacements: Array<[RegExp, string | ((match: string) => string)]> = [
    [/\bCF\/88\b/g, 'Constituição Federal de 88'],
    [/\bCF\/1988\b/g, 'Constituição Federal de 1988'],
    [/\bRICD\b/g, 'Regimento Interno da Câmara dos Deputados'],
    [/\bRCN\b/g, 'Regimento Comum do Congresso Nacional'],
    [/\bLAI\b/g, 'Lei de Acesso à Informação'],
    [/\bDOU\b/g, 'Diário Oficial da União'],
    [/\barts?\.\s*/gi, (m: string) => (m.toLowerCase().startsWith('arts') ? 'artigos ' : 'artigo ')],
    [/§§\s*/g, 'parágrafos '],
    [/§\s*/g, 'parágrafo '],
    [/\binc\.\s*/gi, 'inciso '],
    [/\bnº\s*/gi, 'número '],
    [/\bex\.:\s*/gi, 'por exemplo: '],
    [/\bobs\.:\s*/gi, 'observação: '],
    [/\bvs\.\s*/gi, 'versus '],
    [/\s*→\s*/g, ', ou seja, '],
    [/\s*↔\s*/g, ' em relação a '],
    [/\s*×\s*/g, ' versus '],
    [/\s*·\s*/g, '. '],
    [/\s*—\s*/g, ', '],
    [/\n{2,}/g, '.\n'],
    [/\n/g, ' '],
  ];

  for (const [pattern, replacement] of replacements) {
    text =
      typeof replacement === 'function'
        ? text.replace(pattern, replacement)
        : text.replace(pattern, replacement);
  }

  return text
    .replace(/\.{2,}/g, '.')
    .replace(/\.\s*\./g, '.')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function splitTextIntoSpeechChunks(text: string, maxChars = 1400): string[] {
  if (text.length <= maxChars) return [text];
  const sentences = text.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) ?? [text];
  const chunks: string[] = [];
  let current = '';

  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;
    if (sentence.length > maxChars) {
      if (current) {
        chunks.push(current.trim());
        current = '';
      }
      // Split overly long sentence on commas or spaces
      let remaining = sentence;
      while (remaining.length > maxChars) {
        let cut = remaining.lastIndexOf(', ', maxChars);
        if (cut < maxChars * 0.4) cut = remaining.lastIndexOf(' ', maxChars);
        if (cut < 100) cut = maxChars;
        chunks.push(remaining.slice(0, cut).trim());
        remaining = remaining.slice(cut).trim();
      }
      if (remaining) current = remaining;
      continue;
    }

    if ((current + ' ' + sentence).trim().length > maxChars) {
      if (current) chunks.push(current.trim());
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.length > 0 ? chunks : [text.slice(0, maxChars)];
}

/**
 * Extracts raw PCM data & format metadata from a RIFF WAV buffer safely.
 */
function parseWavBuffer(buf: Buffer): {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  pcm: Buffer;
} {
  if (buf.length < 44 || buf.toString('ascii', 0, 4) !== 'RIFF') {
    // Fallback assume 24kHz mono 16-bit PCM
    return { sampleRate: 24000, channels: 1, bitsPerSample: 16, pcm: buf };
  }
  let offset = 12;
  let sampleRate = 24000;
  let channels = 1;
  let bitsPerSample = 16;
  let pcm = buf.subarray(44);

  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString('ascii', offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    const dataStart = offset + 8;
    const dataEnd = Math.min(buf.length, dataStart + chunkSize);

    if (chunkId === 'fmt ' && dataEnd - dataStart >= 16) {
      channels = buf.readUInt16LE(dataStart + 2);
      sampleRate = buf.readUInt32LE(dataStart + 4);
      bitsPerSample = buf.readUInt16LE(dataStart + 14);
    } else if (chunkId === 'data') {
      pcm = buf.subarray(dataStart, dataEnd);
      break;
    }
    offset = dataStart + chunkSize + (chunkSize % 2);
  }
  return { sampleRate, channels, bitsPerSample, pcm };
}

function buildWavFromPcm(
  pcm: Buffer,
  sampleRate = 24000,
  channels = 1,
  bitsPerSample = 16
): Buffer {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM fmt chunk size
  header.writeUInt16LE(1, 20); // AudioFormat 1 = PCM
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

function concatWavBuffers(wavBuffers: Buffer[], gapMs = 260): {
  wav: Buffer;
  durationSec: number;
} {
  if (wavBuffers.length === 0) {
    return { wav: buildWavFromPcm(Buffer.alloc(0)), durationSec: 0 };
  }
  const first = parseWavBuffer(wavBuffers[0]);
  const bytesPerSample = Math.max(1, (first.channels * first.bitsPerSample) / 8);
  const gapFrames = Math.round((first.sampleRate * gapMs) / 1000);
  const gapBuffer = Buffer.alloc(gapFrames * bytesPerSample);

  const pcmParts: Buffer[] = [];
  for (let i = 0; i < wavBuffers.length; i++) {
    const parsed = parseWavBuffer(wavBuffers[i]);
    pcmParts.push(parsed.pcm);
    if (i < wavBuffers.length - 1 && gapBuffer.length > 0) {
      pcmParts.push(gapBuffer);
    }
  }
  const fullPcm = Buffer.concat(pcmParts);
  const wav = buildWavFromPcm(fullPcm, first.sampleRate, first.channels, first.bitsPerSample);
  const durationSec = Number(
    (fullPcm.length / (first.sampleRate * bytesPerSample)).toFixed(2)
  );
  return { wav, durationSec };
}

// Subject recognition based on numbered folder hierarchy + Portuguese keywords
const SUBJECT_RECOGNITION_RULES: Array<{
  subjectId: string;
  defaultPriority: number;
  keywords: string[];
}> = [
  {
    subjectId: 'regimento-interno',
    defaultPriority: 1,
    keywords: ['regimento interno', 'ricd', 'resolucao 17', 'resolução 17', 'regimento da camara', 'regimento da câmara'],
  },
  {
    subjectId: 'comunicacao-jornalismo',
    defaultPriority: 2,
    keywords: ['comunicacao', 'comunicação', 'jornalismo', 'radio', 'rádio', 'tv camara', 'agencia', 'agência', 'assessoria', 'teoria da comunicacao', 'redacao jornalistica'],
  },
  {
    subjectId: 'processo-legislativo',
    defaultPriority: 3,
    keywords: ['processo legislativo', 'tramitacao', 'tramitação', 'proposicoes', 'proposições', 'medida provisoria', 'emenda constitucional'],
  },
  {
    subjectId: 'discursiva',
    defaultPriority: 4,
    keywords: ['discursiva', 'redacao', 'redação', 'estudo de caso', 'peca pratica', 'peça prática', 'parecer'],
  },
  {
    subjectId: 'direito-constitucional',
    defaultPriority: 5,
    keywords: ['direito constitucional', 'constitucional', 'constituicao', 'constituição', 'cf 88', 'cf88', 'cf/88'],
  },
  {
    subjectId: 'regimento-comum',
    defaultPriority: 6,
    keywords: ['regimento comum', 'rcn', 'congresso nacional', 'sessao conjunta', 'sessão conjunta'],
  },
  {
    subjectId: 'lingua-portuguesa',
    defaultPriority: 7,
    keywords: ['portugues', 'português', 'lingua portuguesa', 'língua portuguesa', 'gramatica', 'gramática', 'interpretacao de texto', 'redacao oficial', 'redação oficial'],
  },
  {
    subjectId: 'direito-administrativo',
    defaultPriority: 8,
    keywords: ['direito administrativo', 'administrativo', 'licitacao', 'licitação', '8112', '8.112', 'improbidade', 'atos administrativos'],
  },
  {
    subjectId: 'administracao-publica',
    defaultPriority: 9,
    keywords: ['administracao publica', 'administração pública', 'gestao publica', 'gestão pública', 'governanca', 'governança', 'orcamento', 'orçamento', 'afo'],
  },
  {
    subjectId: 'ciencia-politica',
    defaultPriority: 10,
    keywords: ['ciencia politica', 'ciência política', 'politica', 'política', 'partidos', 'sistema eleitoral', 'democracia'],
  },
  {
    subjectId: 'ti-dados',
    defaultPriority: 11,
    keywords: ['tecnologia', 'informacao', 'informação', 'dados', 'ti', 'informatica', 'informática', 'seguranca da informacao', 'lgpd', 'ia', 'inteligencia artificial'],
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
  const segments = folderPath.split('/').map((s) => s.trim()).filter(Boolean);
  let folderPriorityNumber: number | undefined;

  for (const seg of segments) {
    const numMatch = seg.match(/^0?([1-9]|1[0-2])(?:\b|[\s._-])/);
    if (numMatch) {
      folderPriorityNumber = Number(numMatch[1]);
      break;
    }
  }

  const haystack = normalizeText(`${folderPath} ${fileName}`);

  // 1. Check keyword match first (most accurate when folders use subject names)
  for (const rule of SUBJECT_RECOGNITION_RULES) {
    if (rule.keywords.some((kw) => haystack.includes(normalizeText(kw)))) {
      return {
        subjectId: rule.subjectId,
        folderPriorityNumber: folderPriorityNumber ?? rule.defaultPriority,
      };
    }
  }

  // 2. Fall back to numbered folder priority (01..12)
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

function recognizeDocumentCategory(
  fileName: string,
  folderPath: string
): 'material_curso' | 'legislacao_oficial' | 'edital' | 'prova_anterior' | 'gabarito' | 'outro_documento' {
  const hay = normalizeText(`${folderPath} ${fileName}`);
  if (hay.includes('gabarito')) return 'gabarito';
  if (hay.includes('edital') || hay.includes('retificacao') || hay.includes('conteudo programatico')) {
    return 'edital';
  }
  if (hay.includes('prova') || hay.includes('caderno') || hay.includes('simulado') || hay.includes('questoes anteriores')) {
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
    // Distinguish course PDF about RICD vs raw legislation
    if (hay.includes('aula') || hay.includes('estrategia') || hay.includes('gran') || hay.includes('curso') || hay.includes('modulo')) {
      return 'material_curso';
    }
    return 'legislacao_oficial';
  }
  if (
    hay.includes('aula') ||
    hay.includes('pdf') ||
    hay.includes('apostila') ||
    hay.includes('curso') ||
    hay.includes('modulo') ||
    hay.includes('resumo')
  ) {
    return 'material_curso';
  }
  return 'outro_documento';
}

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

async function fetchDriveJson<T>(url: string, token: string): Promise<{ status: number; data?: T; errorText?: string }> {
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });
  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    return { status: response.status, errorText };
  }
  const data = (await response.json()) as T;
  return { status: response.status, data };
}

async function extractPdfPagesFromBuffer(
  buffer: Buffer,
  documentId: string,
  fileName: string
) {
  const sha256Fingerprint = crypto.createHash('sha256').update(buffer).digest('hex');

  const cacheKey = `extract:${sha256Fingerprint}`;
  const cached = getCached<Record<string, unknown>>(cacheKey);
  if (cached) {
    return { ...cached, documentId, fileName, cachedExtraction: true };
  }

  const extracted = await extractText(new Uint8Array(buffer), { mergePages: false });
  const rawPages = Array.isArray(extracted.text)
    ? extracted.text
    : [String(extracted.text ?? '')];
  const totalPages = extracted.totalPages || rawPages.length;

  const scannedPages: number[] = [];
  const extractionWarnings: string[] = [];

  const pages = rawPages.map((raw, idx) => {
    const pageNumber = idx + 1;
    const cleaned = String(raw ?? '')
      .replace(/\r\n/g, '\n')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    const charCount = cleaned.length;
    const isLikelyScanned = charCount < 40;
    if (isLikelyScanned) {
      scannedPages.push(pageNumber);
    }

    // Detect legal references (articles, laws, resolutions, paragraphs)
    const legalMatches = new Set<string>();
    const legalRegex =
      /\b(?:Art\.?\s*\d+[º°o]?(?:-[A-Z])?|Resolução\s*(?:n[º°]\s*)?\d+(?:\/\d{2,4})?|Lei\s*(?:Complementar\s*)?(?:n[º°]\s*)?[\d.]+\/\d{2,4}|CF\/88|RICD|RCN|§\s*\d+[º°]?)\b/gi;
    let m: RegExpExecArray | null;
    while ((m = legalRegex.exec(cleaned)) !== null) {
      legalMatches.add(m[0].trim());
      if (legalMatches.size >= 15) break;
    }

    // Simple table/classification signal (multiple columns/pipes or aligned numeric enumerations)
    const hasTableHint =
      cleaned.includes('|') ||
      /\t/.test(cleaned) ||
      /(?:quadro|tabela|comparativo|classificação|diferença entre)/i.test(cleaned);

    return {
      pageNumber,
      text: cleaned,
      charCount,
      isLikelyScanned,
      hasTableHint,
      legalProvisions: Array.from(legalMatches),
    };
  });

  if (scannedPages.length > 0) {
    const preview =
      scannedPages.length > 10
        ? `${scannedPages.slice(0, 10).join(', ')} (+${scannedPages.length - 10})`
        : scannedPages.join(', ');
    extractionWarnings.push(
      `${scannedPages.length} página(s) com pouquíssimo ou nenhum texto selecionável (possível imagem/PDF digitalizado que exige OCR especial): p. ${preview}.`
    );
  }

  if (totalPages === 0 || pages.every((p) => p.charCount === 0)) {
    extractionWarnings.push(
      'Nenhum texto selecionável foi extraído deste PDF. Ele pode ser totalmente digitalizado (escaneado) ou protegido contra cópia.'
    );
  }

  // Detect structural chapters/headings from page openings
  const headingMatches: Array<{ pageNumber: number; title: string }> = [];
  const headingRegex =
    /^(?:(?:CAP[ÍI]TULO|T[ÍI]TULO|SE[ÇC][ÃA]O|M[ÓO]DULO|UNIDADE|AULA|PARTE)\s+[IVXLCDM0-9]+[^\n]{0,90}|[0-9]{1,2}\.\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ][^\n]{4,85})$/gm;

  for (const p of pages) {
    if (p.isLikelyScanned) continue;
    const headChunk = p.text.slice(0, 1400);
    const match = headChunk.match(headingRegex);
    if (match && match[0]) {
      const cleanTitle = match[0].replace(/\s+/g, ' ').trim();
      const prev = headingMatches[headingMatches.length - 1];
      if (!prev || prev.title !== cleanTitle) {
        headingMatches.push({ pageNumber: p.pageNumber, title: cleanTitle });
      }
    }
  }

  const chapters: Array<{
    id: string;
    title: string;
    startPage: number;
    endPage: number;
    charCount: number;
    legalProvisions: string[];
  }> = [];

  if (headingMatches.length >= 2) {
    for (let i = 0; i < headingMatches.length; i++) {
      const startPage = headingMatches[i].pageNumber;
      const nextStart = headingMatches[i + 1]?.pageNumber;
      const endPage = nextStart ? Math.max(startPage, nextStart - 1) : totalPages;
      const slice = pages.filter((p) => p.pageNumber >= startPage && p.pageNumber <= endPage);
      const provisions = Array.from(
        new Set(slice.flatMap((p) => p.legalProvisions))
      ).slice(0, 12);
      chapters.push({
        id: `chap-${i + 1}`,
        title: headingMatches[i].title,
        startPage,
        endPage,
        charCount: slice.reduce((acc, p) => acc + p.charCount, 0),
        legalProvisions: provisions,
      });
    }
  } else {
    // Group into clean 10-page reading segments without truncating any page
    const chunkSize = 10;
    for (let start = 1; start <= totalPages; start += chunkSize) {
      const end = Math.min(totalPages, start + chunkSize - 1);
      const slice = pages.filter((p) => p.pageNumber >= start && p.pageNumber <= end);
      const provisions = Array.from(
        new Set(slice.flatMap((p) => p.legalProvisions))
      ).slice(0, 12);
      chapters.push({
        id: `chap-block-${start}-${end}`,
        title: `Bloco de leitura · Páginas ${start} a ${end}`,
        startPage: start,
        endPage: end,
        charCount: slice.reduce((acc, p) => acc + p.charCount, 0),
        legalProvisions: provisions,
      });
    }
  }

  const payload = {
    documentId,
    fileName,
    sha256Fingerprint,
    totalPages,
    extractedAt: new Date().toISOString(),
    scannedPages,
    extractionWarnings,
    chapters,
    pages,
    cachedExtraction: false,
  };

  setCached(cacheKey, payload);
  return payload;
}

const FLUCTUATE_ACTION_PROMPTS: Record<string, string> = {
  pesquisar:
    'O aluno selecionou esta palavra ou frase durante a leitura e clicou em Pesquisar na IA. Explique de forma bem clara, direta e sem enrolação em 3 blocos curtinhos: 1) **Em português claro** (o que isso significa de verdade); 2) **Na prática** (um exemplo concreto rápido); 3) **Na prova do Cebraspe** (o ponto de atenção para não cair em pegadinha).',
  pergunta:
    'Responda diretamente à pergunta ou dúvida do aluno de forma muito clara, objetiva e didática, como um ótimo professor de pré-vestibular explicando passo a passo com um exemplo concreto.',
  simples:
    'Explique o conceito do trecho de forma bem simples, clara e direta ao ponto em Português do Brasil, traduzindo qualquer termo técnico ou jurídico sem enrolação.',
  exemplo:
    'Dê um exemplo prático, concreto e fácil de visualizar (do cotidiano ou da Câmara dos Deputados) que faça o conceito grudar na cabeça na hora.',
  cebraspe:
    'Explique como a banca Cebraspe costuma cobrar esse ponto em itens de Certo ou Errado (sem inventar estatísticas ou números de provas anteriores).',
  pegadinha:
    'Aponte direto ao ponto quais palavras, exceções ou trocas o Cebraspe costuma usar para transformar uma frase verdadeira em pegadinha neste tema.',
  novamente:
    'Reexplique o mesmo conteúdo por um ângulo totalmente diferente, usando uma analogia simples e tópicos curtos.',
  questao:
    'Crie 1 item de treino INÉDITO no estilo Cebraspe (Certo ou Errado), rotulado como [Item de Prática], seguido do gabarito comentado em 3 linhas claras.',
};

const LESSON_GENERATION_JSON_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    subtitle: { type: 'string' },
    moduleTitle: { type: 'string' },
    estimatedMinutes: { type: 'integer' },
    panorama: {
      type: 'object',
      properties: {
        summary: { type: 'string' },
        objectives: { type: 'array', items: { type: 'string' } },
        examStrategy: { type: 'string' },
        keyTopics: { type: 'array', items: { type: 'string' } },
      },
      required: ['summary', 'objectives', 'examStrategy', 'keyTopics'],
    },
    chapters: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          number: { type: 'string' },
          title: { type: 'string' },
          estimatedMinutes: { type: 'integer' },
          paragraphs: { type: 'array', items: { type: 'string' } },
          strategicHighlights: { type: 'array', items: { type: 'string' } },
          pedagogicalBlocks: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                type: {
                  type: 'string',
                  enum: [
                    'memorize',
                    'nao_confunda',
                    'como_cai',
                    'na_pratica',
                    'macete',
                    'excecao',
                    'o_que_focar',
                    'quem_faz',
                    'o_que_troca',
                    'erro_fatal',
                    'fundamento_legal',
                    'conexao',
                  ],
                },
                title: { type: 'string' },
                content: { type: 'string' },
                reference: { type: 'string' },
                pdfPageNumber: { type: 'integer' },
                printedPageNumber: { type: 'string' },
                legalCitation: { type: 'string' },
              },
              required: ['type', 'title', 'content'],
            },
          },
          sourceReferences: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                pdfPageNumber: { type: 'integer' },
                printedPageNumber: { type: 'string' },
                chapterOrSection: { type: 'string' },
                legalCitation: { type: 'string' },
              },
              required: ['pdfPageNumber', 'chapterOrSection'],
            },
          },
          comparativeTable: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              headers: { type: 'array', items: { type: 'string' } },
              rows: {
                type: 'array',
                items: { type: 'array', items: { type: 'string' } },
              },
              pdfPageNumber: { type: 'integer' },
            },
            required: ['title', 'headers', 'rows'],
          },
          expandableExamples: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                scenario: { type: 'string' },
                analysis: { type: 'string' },
                pdfPageNumber: { type: 'integer' },
              },
              required: ['title', 'scenario', 'analysis'],
            },
          },
          legalReferences: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'number',
          'title',
          'estimatedMinutes',
          'paragraphs',
          'strategicHighlights',
          'pedagogicalBlocks',
          'legalReferences',
        ],
      },
    },
    glossary: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          term: { type: 'string' },
          definition: { type: 'string' },
        },
        required: ['term', 'definition'],
      },
    },
    mindMap: {
      type: 'object',
      properties: {
        centralTopic: { type: 'string' },
        branches: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              children: { type: 'array', items: { type: 'string' } },
            },
            required: ['label', 'children'],
          },
        },
      },
      required: ['centralTopic', 'branches'],
    },
    activeRecall: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          prompt: { type: 'string' },
          expectedKeyPoints: { type: 'array', items: { type: 'string' } },
        },
        required: ['prompt', 'expectedKeyPoints'],
      },
    },
    turboReview: { type: 'array', items: { type: 'string' } },
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          statement: { type: 'string' },
          correctAnswer: { type: 'string', enum: ['CERTO', 'ERRADO'] },
          explanation: { type: 'string' },
          legalBasis: { type: 'string' },
          topic: { type: 'string' },
          difficulty: { type: 'string', enum: ['basico', 'intermediario', 'avancado'] },
          pageReference: { type: 'string' },
        },
        required: [
          'statement',
          'correctAnswer',
          'explanation',
          'topic',
          'difficulty',
          'pageReference',
        ],
      },
    },
    flashcards: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          type: { type: 'string', enum: ['certo_errado', 'lacuna', 'aberta'] },
          front: { type: 'string' },
          back: { type: 'string' },
          hint: { type: 'string' },
          tags: { type: 'array', items: { type: 'string' } },
          pageReference: { type: 'string' },
        },
        required: ['type', 'front', 'back', 'tags', 'pageReference'],
      },
    },
    syllabusTopics: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          syllabusCode: { type: 'string' },
          syllabusItem: { type: 'string' },
          sourcePageRange: { type: 'string' },
        },
        required: ['syllabusCode', 'syllabusItem', 'sourcePageRange'],
      },
    },
  },
  required: [
    'title',
    'subtitle',
    'moduleTitle',
    'estimatedMinutes',
    'panorama',
    'chapters',
    'glossary',
    'mindMap',
    'activeRecall',
    'turboReview',
    'questions',
    'flashcards',
    'syllabusTopics',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '35mb' }));

  app.get('/api/health', (_req, res) => {
    syncServerDailyUsage();
    res.json({
      status: 'ok',
      app: 'Câmara Quest 2027',
      authorizedFolderId: AUTHORIZED_ROOT_FOLDER_ID,
      aiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
      serverAiRequestsToday,
      serverAiEstimatedTokensToday,
    });
  });

  // =========================================================================
  // PHASE 2: SECURE READ-ONLY GOOGLE DRIVE SYNC & PREVIEW ROUTES
  // =========================================================================

  app.post('/api/drive/sync', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({
        error: 'Token de autorização Google Drive ausente ou inválido. Conecte sua conta novamente.',
      });
      return;
    }

    const requestedFolderId =
      typeof req.body?.folderId === 'string' && req.body.folderId.trim()
        ? req.body.folderId.trim()
        : AUTHORIZED_ROOT_FOLDER_ID;

    if (!isValidDriveId(requestedFolderId)) {
      res.status(400).json({ error: 'ID de pasta do Google Drive inválido.' });
      return;
    }

    try {
      // 1. Verify read access to root folder
      const rootMeta = await fetchDriveJson<DriveApiFile>(
        `${DRIVE_API_BASE}/files/${encodeURIComponent(requestedFolderId)}?fields=id,name,mimeType,webViewLink&supportsAllDrives=true`,
        token
      );

      if (rootMeta.status === 401) {
        res.status(401).json({
          error: 'A autorização do Google Drive expirou. Reconecte sua conta para sincronizar.',
        });
        return;
      }

      if (rootMeta.status === 403 || rootMeta.status === 404 || !rootMeta.data) {
        res.status(rootMeta.status === 403 ? 403 : 404).json({
          error:
            'Não foi possível acessar a pasta autorizada do Google Drive. Verifique se a conta Google conectada possui permissão de leitura na pasta 1OuZHlc8TJZDfvOKoo6CecmzR6IIkbEKI.',
        });
        return;
      }

      // 2. Recursive read-only scan via BFS (never writes/modifies/deletes anything)
      const queue: Array<{ folderId: string; folderPath: string; depth: number }> = [
        { folderId: requestedFolderId, folderPath: '', depth: 0 },
      ];
      const visitedFolders = new Set<string>([requestedFolderId]);
      const discoveredFiles: Array<{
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
        documentCategory: ReturnType<typeof recognizeDocumentCategory>;
      }> = [];

      const MAX_DEPTH = 6;
      const MAX_FILES = 500;
      let foldersScanned = 1;

      while (queue.length > 0 && discoveredFiles.length < MAX_FILES) {
        const current = queue.shift()!;
        let pageToken: string | undefined = undefined;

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
            res.status(401).json({
              error: 'Sessão Google Drive expirada durante a varredura. Reconecte e tente novamente.',
            });
            return;
          }

          if (!listResp.data) {
            break;
          }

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
              // Recognize PDFs, Google Docs, Word/text study materials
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

      res.json({
        rootFolder: {
          id: rootMeta.data.id,
          name: rootMeta.data.name,
          webViewLink: rootMeta.data.webViewLink,
        },
        scannedAt: new Date().toISOString(),
        foldersScanned,
        totalFiles: discoveredFiles.length,
        files: discoveredFiles,
      });
    } catch (err) {
      console.error('Erro em /api/drive/sync:', err);
      res.status(502).json({
        error: 'Falha ao consultar a API do Google Drive. Tente sincronizar novamente em instantes.',
      });
    }
  });

  app.get('/api/drive/preview/:fileId', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Autorização Google Drive necessária para pré-visualizar.' });
      return;
    }

    const fileId = req.params.fileId;
    if (!isValidDriveId(fileId)) {
      res.status(400).json({ error: 'Identificador de arquivo inválido.' });
      return;
    }

    const mimeType = typeof req.query.mimeType === 'string' ? req.query.mimeType : 'application/pdf';
    const downloadUrl =
      mimeType === 'application/vnd.google-apps.document'
        ? `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}/export?mimeType=application/pdf`
        : `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`;

    try {
      const response = await fetch(downloadUrl, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.status === 401) {
        res.status(401).json({ error: 'Sessão Google Drive expirada. Reconecte para abrir o PDF.' });
        return;
      }

      if (response.status === 403) {
        res.status(403).json({
          error:
            'A conta Google conectada não tem permissão de leitura para este arquivo no Google Drive.',
        });
        return;
      }

      if (response.status === 404) {
        res.status(404).json({
          error:
            'Arquivo não encontrado no Google Drive (pode ter sido movido ou removido da pasta autorizada).',
        });
        return;
      }

      if (!response.ok) {
        res.status(response.status).json({
          error: `Não foi possível carregar o PDF original do Google Drive (HTTP ${response.status}).`,
        });
        return;
      }

      const arrayBuf = await response.arrayBuffer();
      if (arrayBuf.byteLength > MAX_PDF_BYTES) {
        res.status(413).json({
          error: 'Arquivo excede o limite de 30 MB para pré-visualização direta no navegador.',
        });
        return;
      }

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Cache-Control', 'private, no-store');
      res.send(Buffer.from(arrayBuf));
    } catch (err) {
      console.error('Erro em /api/drive/preview:', err);
      res.status(502).json({ error: 'Erro ao baixar pré-visualização do Google Drive.' });
    }
  });

  // =========================================================================
  // PHASE 4: GOOGLE DRIVE CLOUD CACHE & SYNC (APP-OWNED FOLDER VIA drive.file)
  // Stores study progress & extracted caches in user's Google Drive instead of PC
  // Never touches, moves, or modifies any original study PDFs!
  // =========================================================================

  const APP_CLOUD_CACHE_FOLDER_NAME = 'Câmara Quest 2027 — Cache e Dados';
  const APP_STATE_FILE_NAME = 'camara-quest-state.json';
  const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

  function sanitizeCacheDocId(id: string): string | null {
    const cleaned = id.trim();
    if (!cleaned || cleaned.length > 160 || !/^[a-zA-Z0-9._-]+$/.test(cleaned)) {
      return null;
    }
    return cleaned;
  }

  async function findAppCacheFolderId(token: string): Promise<string | null> {
    const q = `name = '${APP_CLOUD_CACHE_FOLDER_NAME.replace(/'/g, "\\'")}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
    const url = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&fields=files(id,name,modifiedTime)&pageSize=5`;
    const resp = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (resp.status === 401) {
      const err = new Error('Sessão Google Drive expirada. Reconecte para sincronizar.') as Error & { status?: number };
      err.status = 401;
      throw err;
    }
    if (resp.status === 403) {
      const err = new Error(
        'Permissão de escrita do cache no Google Drive ainda não concedida. Clique em "Reconectar Drive" para autorizar a pasta de cache.'
      ) as Error & { status?: number };
      err.status = 403;
      throw err;
    }
    if (!resp.ok) {
      const err = new Error(`Erro ao consultar pasta de cache no Google Drive (HTTP ${resp.status}).`) as Error & { status?: number };
      err.status = resp.status;
      throw err;
    }
    const data = (await resp.json()) as { files?: Array<{ id: string }> };
    return data.files?.[0]?.id ?? null;
  }

  async function ensureAppCacheFolderId(token: string): Promise<string> {
    const existing = await findAppCacheFolderId(token);
    if (existing) return existing;

    const createResp = await fetch(`${DRIVE_API_BASE}/files?fields=id,name`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: APP_CLOUD_CACHE_FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
        description:
          'Pasta criada automaticamente pelo Câmara Quest 2027 para armazenar progresso, anotações e caches de extração na nuvem.',
      }),
    });

    if (createResp.status === 401 || createResp.status === 403) {
      const err = new Error(
        'Reconecte sua conta Google Drive para conceder permissão de gravação na pasta de cache do aplicativo.'
      ) as Error & { status?: number };
      err.status = createResp.status;
      throw err;
    }

    if (!createResp.ok) {
      const err = new Error(`Não foi possível criar pasta de cache no Google Drive (HTTP ${createResp.status}).`) as Error & { status?: number };
      err.status = createResp.status;
      throw err;
    }

    const created = (await createResp.json()) as { id: string };
    return created.id;
  }

  async function findFileInAppFolder(
    token: string,
    folderId: string,
    fileName: string
  ): Promise<{ id: string; modifiedTime?: string; size?: string } | null> {
    const q = `'${folderId}' in parents and name = '${fileName.replace(/'/g, "\\'")}' and trashed = false`;
    const url = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&fields=files(id,name,modifiedTime,size)&pageSize=5`;
    const resp = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      files?: Array<{ id: string; modifiedTime?: string; size?: string }>;
    };
    return data.files?.[0] ?? null;
  }

  async function upsertJsonInAppFolder(
    token: string,
    folderId: string,
    fileName: string,
    jsonPayload: unknown
  ): Promise<{ fileId: string; modifiedTime: string; sizeBytes: number }> {
    const jsonString = JSON.stringify(jsonPayload);
    const sizeBytes = Buffer.byteLength(jsonString, 'utf8');
    if (sizeBytes > 18 * 1024 * 1024) {
      const err = new Error('Payload de cache excede o limite de 18 MB por arquivo.') as Error & { status?: number };
      err.status = 413;
      throw err;
    }

    const existing = await findFileInAppFolder(token, folderId, fileName);
    if (existing) {
      const patchResp = await fetch(
        `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(existing.id)}?uploadType=media&fields=id,modifiedTime,size`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json; charset=UTF-8',
          },
          body: jsonString,
        }
      );
      if (!patchResp.ok) {
        const err = new Error(`Falha ao atualizar cache no Google Drive (HTTP ${patchResp.status}).`) as Error & { status?: number };
        err.status = patchResp.status;
        throw err;
      }
      const updated = (await patchResp.json()) as { id: string; modifiedTime?: string };
      return {
        fileId: updated.id,
        modifiedTime: updated.modifiedTime ?? new Date().toISOString(),
        sizeBytes,
      };
    }

    const boundary = `cq2027_${crypto.randomBytes(12).toString('hex')}`;
    const metadata = JSON.stringify({
      name: fileName,
      parents: [folderId],
      mimeType: 'application/json',
    });
    const multipartBody = [
      `--${boundary}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      metadata,
      `--${boundary}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      jsonString,
      `--${boundary}--`,
    ].join('\r\n');

    const postResp = await fetch(
      `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,modifiedTime,size`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: multipartBody,
      }
    );
    if (!postResp.ok) {
      const err = new Error(`Falha ao criar arquivo de cache no Google Drive (HTTP ${postResp.status}).`) as Error & { status?: number };
      err.status = postResp.status;
      throw err;
    }
    const created = (await postResp.json()) as { id: string; modifiedTime?: string };
    return {
      fileId: created.id,
      modifiedTime: created.modifiedTime ?? new Date().toISOString(),
      sizeBytes,
    };
  }

  app.get('/api/drive/cloud-cache/status', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Conecte o Google Drive para consultar o cache na nuvem.' });
      return;
    }
    try {
      const folderId = await findAppCacheFolderId(token);
      if (!folderId) {
        res.json({
          folderId: null,
          folderName: APP_CLOUD_CACHE_FOLDER_NAME,
          fileCount: 0,
          totalBytes: 0,
          lastModified: null,
          hasStateFile: false,
        });
        return;
      }

      const q = `'${folderId}' in parents and trashed = false`;
      const listResp = await fetch(
        `${DRIVE_API_BASE}/files?q=${encodeURIComponent(q)}&fields=files(id,name,size,modifiedTime)&pageSize=200`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!listResp.ok) {
        res.status(listResp.status).json({ error: 'Falha ao listar arquivos de cache no Drive.' });
        return;
      }
      const listData = (await listResp.json()) as {
        files?: Array<{ id: string; name: string; size?: string; modifiedTime?: string }>;
      };
      const files = listData.files ?? [];
      let totalBytes = 0;
      let lastModified: string | null = null;
      let hasStateFile = false;
      for (const f of files) {
        totalBytes += Number(f.size ?? 0) || 0;
        if (f.name === APP_STATE_FILE_NAME) hasStateFile = true;
        if (f.modifiedTime && (!lastModified || f.modifiedTime > lastModified)) {
          lastModified = f.modifiedTime;
        }
      }
      res.json({
        folderId,
        folderName: APP_CLOUD_CACHE_FOLDER_NAME,
        fileCount: files.length,
        totalBytes,
        lastModified,
        hasStateFile,
      });
    } catch (err) {
      const status = (err as { status?: number })?.status ?? 502;
      res.status(status).json({
        error: err instanceof Error ? err.message : 'Erro ao consultar cache no Google Drive.',
      });
    }
  });

  app.get('/api/drive/cloud-cache/state', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Conecte o Google Drive para carregar o estado salvo.' });
      return;
    }
    try {
      const folderId = await findAppCacheFolderId(token);
      if (!folderId) {
        res.json({ found: false, state: null, modifiedTime: null, fileId: null });
        return;
      }
      const file = await findFileInAppFolder(token, folderId, APP_STATE_FILE_NAME);
      if (!file) {
        res.json({ found: false, state: null, modifiedTime: null, fileId: null });
        return;
      }
      const mediaResp = await fetch(
        `${DRIVE_API_BASE}/files/${encodeURIComponent(file.id)}?alt=media`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!mediaResp.ok) {
        res.status(mediaResp.status).json({ error: 'Falha ao baixar estado salvo no Google Drive.' });
        return;
      }
      const parsed = (await mediaResp.json()) as { state?: unknown };
      res.json({
        found: true,
        state: parsed?.state ?? parsed,
        modifiedTime: file.modifiedTime ?? null,
        fileId: file.id,
      });
    } catch (err) {
      const status = (err as { status?: number })?.status ?? 502;
      res.status(status).json({
        error: err instanceof Error ? err.message : 'Erro ao carregar estado do Google Drive.',
      });
    }
  });

  app.put('/api/drive/cloud-cache/state', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Conecte o Google Drive para salvar o progresso na nuvem.' });
      return;
    }
    const incomingState = req.body?.state;
    if (!incomingState || typeof incomingState !== 'object') {
      res.status(400).json({ error: 'Estado de estudo inválido para salvamento.' });
      return;
    }
    try {
      const folderId = await ensureAppCacheFolderId(token);
      const saved = await upsertJsonInAppFolder(token, folderId, APP_STATE_FILE_NAME, {
        app: 'Câmara Quest 2027',
        savedAt: new Date().toISOString(),
        state: incomingState,
      });
      res.json({ ok: true, ...saved });
    } catch (err) {
      const status = (err as { status?: number })?.status ?? 502;
      res.status(status).json({
        error: err instanceof Error ? err.message : 'Erro ao salvar progresso no Google Drive.',
      });
    }
  });

  app.get('/api/drive/cloud-cache/extracted/:documentId', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Conecte o Google Drive para ler o cache de extração.' });
      return;
    }
    const safeId = sanitizeCacheDocId(req.params.documentId);
    if (!safeId) {
      res.status(400).json({ error: 'Identificador de documento inválido.' });
      return;
    }
    try {
      const folderId = await findAppCacheFolderId(token);
      if (!folderId) {
        res.status(404).json({ found: false, payload: null });
        return;
      }
      const file = await findFileInAppFolder(token, folderId, `extracted-${safeId}.json`);
      if (!file) {
        res.status(404).json({ found: false, payload: null });
        return;
      }
      const mediaResp = await fetch(
        `${DRIVE_API_BASE}/files/${encodeURIComponent(file.id)}?alt=media`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!mediaResp.ok) {
        res.status(mediaResp.status).json({ error: 'Erro ao baixar cache de extração do Drive.' });
        return;
      }
      const payload = await mediaResp.json();
      res.json({ found: true, payload });
    } catch (err) {
      const status = (err as { status?: number })?.status ?? 502;
      res.status(status).json({
        error: err instanceof Error ? err.message : 'Erro ao consultar cache de extração.',
      });
    }
  });

  app.put('/api/drive/cloud-cache/extracted/:documentId', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Conecte o Google Drive para salvar o cache de extração.' });
      return;
    }
    const safeId = sanitizeCacheDocId(req.params.documentId);
    if (!safeId) {
      res.status(400).json({ error: 'Identificador de documento inválido.' });
      return;
    }
    const payload = req.body?.payload;
    if (!payload || typeof payload !== 'object') {
      res.status(400).json({ error: 'Dados de extração inválidos.' });
      return;
    }
    try {
      const folderId = await ensureAppCacheFolderId(token);
      const saved = await upsertJsonInAppFolder(
        token,
        folderId,
        `extracted-${safeId}.json`,
        payload
      );
      res.json({ ok: true, fileId: saved.fileId, sizeBytes: saved.sizeBytes });
    } catch (err) {
      const status = (err as { status?: number })?.status ?? 502;
      res.status(status).json({
        error: err instanceof Error ? err.message : 'Erro ao salvar cache de extração no Drive.',
      });
    }
  });

  app.delete('/api/drive/cloud-cache/extracted/:documentId', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Conecte o Google Drive.' });
      return;
    }
    const safeId = sanitizeCacheDocId(req.params.documentId);
    if (!safeId) {
      res.status(400).json({ error: 'Identificador inválido.' });
      return;
    }
    try {
      const folderId = await findAppCacheFolderId(token);
      if (!folderId) {
        res.json({ ok: true, deleted: false });
        return;
      }
      const file = await findFileInAppFolder(token, folderId, `extracted-${safeId}.json`);
      if (!file) {
        res.json({ ok: true, deleted: false });
        return;
      }
      await fetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(file.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      res.json({ ok: true, deleted: true });
    } catch {
      res.status(502).json({ error: 'Falha ao remover cache de extração do Drive.' });
    }
  });

  // =========================================================================
  // PHASE 2: DOCUMENT PAGE-BY-PAGE EXTRACTION (DRIVE & LOCAL PDFs)
  // =========================================================================

  app.post('/api/documents/extract-drive', async (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({
        error: 'Conecte sua conta Google Drive para extrair o conteúdo deste documento.',
      });
      return;
    }

    const { documentId, driveFileId, fileName, mimeType } = req.body ?? {};
    if (typeof driveFileId !== 'string' || !isValidDriveId(driveFileId)) {
      res.status(400).json({ error: 'ID do arquivo no Google Drive inválido.' });
      return;
    }

    const downloadUrl =
      mimeType === 'application/vnd.google-apps.document'
        ? `${DRIVE_API_BASE}/files/${encodeURIComponent(driveFileId)}/export?mimeType=application/pdf`
        : `${DRIVE_API_BASE}/files/${encodeURIComponent(driveFileId)}?alt=media&supportsAllDrives=true`;

    try {
      const response = await fetch(downloadUrl, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.status === 401) {
        res.status(401).json({ error: 'Token Google Drive expirado. Reconecte e tente novamente.' });
        return;
      }

      if (!response.ok) {
        res.status(response.status).json({
          error: 'Falha ao baixar o PDF original do Google Drive para extração.',
        });
        return;
      }

      const arrayBuf = await response.arrayBuffer();
      if (arrayBuf.byteLength > MAX_PDF_BYTES) {
        res.status(413).json({
          error: 'O PDF excede o limite de 30 MB por documento para extração direta.',
        });
        return;
      }

      const result = await extractPdfPagesFromBuffer(
        Buffer.from(arrayBuf),
        String(documentId || driveFileId),
        String(fileName || 'documento.pdf')
      );
      res.json(result);
    } catch (err) {
      console.error('Erro em /api/documents/extract-drive:', err);
      res.status(500).json({
        error:
          'Falha na extração de texto do PDF. O arquivo pode estar corrompido, protegido por senha ou exigir OCR.',
      });
    }
  });

  app.post('/api/documents/extract-local', async (req, res) => {
    const { documentId, fileName, base64Pdf } = req.body ?? {};
    if (typeof base64Pdf !== 'string' || base64Pdf.length < 32) {
      res.status(400).json({ error: 'Conteúdo binário do PDF local inválido.' });
      return;
    }

    try {
      const buffer = Buffer.from(base64Pdf, 'base64');
      if (buffer.byteLength > MAX_PDF_BYTES) {
        res.status(413).json({
          error: 'O PDF local excede o limite de 30 MB para extração.',
        });
        return;
      }

      const result = await extractPdfPagesFromBuffer(
        buffer,
        String(documentId || `local-${Date.now()}`),
        String(fileName || 'documento-local.pdf')
      );
      res.json(result);
    } catch (err) {
      console.error('Erro em /api/documents/extract-local:', err);
      res.status(500).json({
        error:
          'Não foi possível extrair texto deste PDF local. Verifique se ele possui camada de texto selecionável.',
      });
    }
  });

  // =========================================================================
  // PHASE 2: INCREMENTAL LESSON, QUESTIONS & FLASHCARDS GENERATION (OPT-IN)
  // =========================================================================

  app.post('/api/ai/process-lesson', async (req, res) => {
    syncServerDailyUsage();

    const {
      documentId,
      fileName,
      subjectId,
      subjectName,
      documentCategory,
      fingerprintSha256,
      pageStart,
      pageEnd,
      selectedPages,
      aiEnabledByUser,
      dailyRequestLimit,
    } = req.body ?? {};

    if (aiEnabledByUser !== true) {
      res.status(403).json({
        error:
          'O processamento com Gemini está desativado. Autorize explicitamente nas Configurações ou no painel de consumo antes de gerar a aula.',
      });
      return;
    }

    if (
      typeof documentId !== 'string' ||
      typeof fileName !== 'string' ||
      !Array.isArray(selectedPages) ||
      selectedPages.length === 0
    ) {
      res.status(400).json({
        error: 'Selecione ao menos uma página com texto extraído para processar.',
      });
      return;
    }

    const formattedSource = selectedPages
      .map((p: { pageNumber?: number; text?: string }) => {
        const num = Number(p.pageNumber ?? 0);
        const text = String(p.text ?? '').trim();
        return `=== [PÁGINA ${num}] ===\n${text || '[Página sem texto selecionável — possível imagem/escaneada]'}`;
      })
      .join('\n\n');

    if (formattedSource.trim().length < 120) {
      res.status(400).json({
        error:
          'As páginas selecionadas não possuem texto extraível suficiente (possível PDF escaneado). Escolha páginas com texto ou aplique OCR primeiro.',
      });
      return;
    }

    // NEVER silently truncate source material — require incremental range selection
    if (formattedSource.length > MAX_AI_INPUT_CHARS) {
      res.status(400).json({
        error: `O intervalo selecionado tem ${formattedSource.length.toLocaleString('pt-BR')} caracteres e ultrapassa o limite seguro por aula (${MAX_AI_INPUT_CHARS.toLocaleString('pt-BR')} caracteres). Para nunca truncar o material-fonte, processe por capítulo ou em blocos menores de páginas.`,
      });
      return;
    }

    const estimatedInputTokens = Math.ceil(formattedSource.length / 4);
    const cacheKey = `lesson:${String(fingerprintSha256 || documentId)}:${Number(pageStart)}-${Number(pageEnd)}:${String(subjectId || 'geral')}`;
    const cached = getCached<{
      generated: unknown;
      estimatedInputTokens: number;
      estimatedOutputTokens: number;
    }>(cacheKey);

    if (cached) {
      res.json({
        ...cached,
        cached: true,
        aiRequestsConsumed: 0,
        serverAiRequestsToday,
        serverAiEstimatedTokensToday,
        provenanceDisclaimer:
          'Aula, questões e flashcards gerados a partir do cache reutilizável do documento-fonte (0 novas chamadas ao Gemini). Status: Aguardando auditoria independente.',
      });
      return;
    }

    const effectiveDailyLimit = Math.max(
      1,
      Math.min(100, Number(dailyRequestLimit) || 20)
    );
    if (serverAiRequestsToday >= effectiveDailyLimit) {
      res.status(429).json({
        error: `Limite diário de ${effectiveDailyLimit} requisições de IA atingido (${serverAiRequestsToday}/${effectiveDailyLimit}). O processamento foi interrompido com segurança para controlar o consumo.`,
      });
      return;
    }

    if (!checkRateLimit()) {
      res.status(429).json({
        error:
          'Limite temporário de requisições por minuto atingido. Aguarde alguns instantes para retomar a fila.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'A chave GEMINI_API_KEY não está configurada no servidor (Settings > Secrets). As etapas de sincronização e extração de PDF continuam operando normalmente offline.',
      });
      return;
    }

    const sourcePageRange =
      Number(pageStart) === Number(pageEnd)
        ? `p. ${pageStart}`
        : `pp. ${pageStart}–${pageEnd}`;

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        store: false,
        system_instruction:
          'Você é um tutor especialista na preparação para Analista Legislativo (Jornalismo) da Câmara dos Deputados, banca Cebraspe. Transforme EXCLUSIVAMENTE o texto extraído fornecido em uma aula completa em 7 estágios em Português do Brasil, preservando fielmente números de páginas (ex.: p. 4), dispositivos legais citados no texto, classificações, tabelas e exceções. NUNCA invente artigos de lei, súmulas, estatísticas da banca ou fatos ausentes do texto-fonte. Se algum trecho parecer incompleto por página digitalizada, registre isso com transparência sem preencher lacunas com suposições. Use **negrito** em conceitos-chave nos parágrafos.',
        input: `Disciplina: ${String(subjectName || 'Regimento Interno')} (${String(subjectId || 'regimento-interno')})
Documento-fonte: ${fileName}
Categoria do documento: ${String(documentCategory || 'material_curso')}
Intervalo selecionado: ${sourcePageRange}

Instruções de estrutura obrigatória:
- Crie 1 a 3 capítulos didáticos completos cobrindo TODO o conteúdo relevante do intervalo ${sourcePageRange}, com referências de página REAIS e EXATAS (nunca invente páginas fora de ${sourcePageRange}) em sourceReferences, em cada bloco pedagógico (pdfPageNumber, printedPageNumber se diferente, legalCitation quando houver) e em tabelas/exemplos.
- Inclua ao menos 4 blocos pedagógicos variados por capítulo (usando os tipos: memorize, nao_confunda, como_cai, na_pratica, macete, excecao, o_que_focar, quem_faz, o_que_troca, erro_fatal, fundamento_legal, conexao).
- Inclua glossário (4 a 6 termos), mapa mental (3 a 4 ramos), 3 perguntas de recuperação ativa, 5 pontos de revisão turbo.
- Crie 5 questões inéditas de treino no estilo Cebraspe (CERTO ou ERRADO) estritamente baseadas no trecho, indicando a página de origem em pageReference.
- Crie 5 flashcards (misturando certo_errado, lacuna e aberta) com página de origem em pageReference.
- Liste de 2 a 4 tópicos mapeados para a Auditoria do Edital (syllabusTopics).

TEXTO EXTRAÍDO DO DOCUMENTO-FONTE (${sourcePageRange}):
${formattedSource}`,
        generation_config: {
          thinking_level: 'medium',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: LESSON_GENERATION_JSON_SCHEMA,
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({
          error: 'O modelo não retornou conteúdo estruturado nesta tentativa.',
        });
        return;
      }

      const generated = JSON.parse(rawJson);
      const estimatedOutputTokens = Math.ceil(rawJson.length / 4);

      serverAiRequestsToday += 1;
      serverAiEstimatedTokensToday += estimatedInputTokens + estimatedOutputTokens;

      const cachePayload = {
        generated,
        estimatedInputTokens,
        estimatedOutputTokens,
      };
      setCached(cacheKey, cachePayload);

      res.json({
        ...cachePayload,
        cached: false,
        aiRequestsConsumed: 1,
        serverAiRequestsToday,
        serverAiEstimatedTokensToday,
        provenanceDisclaimer:
          'Conteúdo gerado por IA exclusivamente com base nas páginas extraídas do documento-fonte. Classificado automaticamente como "Aguardando auditoria" — nunca como auditado de forma independente.',
      });
    } catch (err) {
      console.error('Erro em /api/ai/process-lesson:', err);
      res.status(502).json({
        error:
          'Não foi possível concluir a geração estruturada da aula no Gemini. Você pode retomar este trabalho na fila sem perder a extração já salva.',
      });
    }
  });

  // =========================================================================
  // EXISTING PHASE 1 AI ROUTES (PRESERVED)
  // =========================================================================

  app.post('/api/ai/fluctuate', async (req, res) => {
    syncServerDailyUsage();
    const { excerpt, action, lessonTitle, followUpQuestion } = req.body ?? {};

    if (typeof excerpt !== 'string' || excerpt.trim().length < 2 || excerpt.length > 1800) {
      res.status(400).json({
        error: 'Digite uma dúvida ou selecione um trecho válido (mínimo 2 caracteres).',
      });
      return;
    }

    const normalizedAction =
      typeof action === 'string' && FLUCTUATE_ACTION_PROMPTS[action]
        ? action
        : 'pergunta';
    const actionPrompt = FLUCTUATE_ACTION_PROMPTS[normalizedAction];

    const extraQuestion =
      typeof followUpQuestion === 'string' && followUpQuestion.trim().length > 0
        ? followUpQuestion.trim().slice(0, 600)
        : '';

    const cacheKey = `fluctuate_caio_v2:${normalizedAction}:${excerpt
      .trim()
      .toLowerCase()}:${extraQuestion.toLowerCase()}`;
    const cached = getCached<{ answer: string; disclaimer: string }>(cacheKey);
    if (cached) {
      res.json({ ...cached, cached: true });
      return;
    }

    if (!checkRateLimit()) {
      res.status(429).json({
        error:
          'Muitas consultas seguidas. Aguarde alguns segundos e tente novamente.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'A chave GEMINI_API_KEY não está configurada no servidor (Settings > Secrets).',
      });
      return;
    }

    try {
      const userPrompt = extraQuestion
        ? `Aula em estudo: ${String(lessonTitle || 'Câmara dos Deputados')}\nTrecho ou termo em foco: "${excerpt.trim()}"\nPergunta específica do aluno: ${extraQuestion}\n\nInstrução: ${actionPrompt}`
        : `Aula em estudo: ${String(lessonTitle || 'Câmara dos Deputados')}\nTrecho, termo ou pergunta do aluno:\n"${excerpt.trim()}"\n\nInstrução: ${actionPrompt}`;

      const interactionPromise = ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'Você é o Professor Caio Mendes, professor de pré-vestibular e mentor especialista na preparação para Analista Legislativo (Jornalismo) da Câmara dos Deputados (banca Cebraspe). ' +
          'Sua escrita é extremamente clara, leve, objetiva e direta ao ponto — sem enrolação e sem juridiquês. ' +
          'Sempre explique cada partezinha com clareza, traduza artigos de lei para português simples e traga exemplos práticos fáceis de entender. ' +
          'Nunca invente números de artigos, leis ou jurisprudência. Seja conciso (parágrafos curtos e listas quando ajudar).',
        input: userPrompt,
        generation_config: {
          thinking_level: 'minimal',
        },
      });

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('FLUCTUATE_TIMEOUT')), 25_000)
      );

      const interaction = await Promise.race([interactionPromise, timeoutPromise]);
      const answer = interaction.output_text?.trim();
      if (!answer) {
        res.status(502).json({
          error: 'O Prof. Caio não conseguiu gerar resposta agora. Tente novamente.',
        });
        return;
      }

      serverAiRequestsToday += 1;
      serverAiEstimatedTokensToday += Math.ceil((excerpt.length + answer.length) / 4);

      const payload = {
        answer,
        disclaimer:
          'Prof. Caio Mendes (IA didática) · Confirme sempre redações literais de artigos no PDF oficial da Biblioteca.',
      };
      setCached(cacheKey, payload);
      res.json({ ...payload, cached: false });
    } catch (err) {
      console.error('Erro em /api/ai/fluctuate:', err);
      const isTimeout = err instanceof Error && err.message === 'FLUCTUATE_TIMEOUT';
      res.status(isTimeout ? 504 : 502).json({
        error: isTimeout
          ? 'A resposta demorou demais. Clique para tentar novamente — normalmente leva 2 segundos.'
          : 'Não foi possível consultar a IA agora. Tente novamente em instantes.',
      });
    }
  });

  const DISCURSIVA_CEBRASPE_SCHEMA = {
    type: 'object',
    properties: {
      notaFinal: { type: 'number' },
      notaMaxima: { type: 'number' },
      aprovadoNoMinimo: { type: 'boolean' },
      notaConteudoNC: { type: 'number' },
      notaApresentacao: { type: 'number' },
      notaApresentacaoMaxima: { type: 'number' },
      errosGramaticaisNE: { type: 'integer' },
      linhasEstimadasTL: { type: 'integer' },
      descontoGramatical: { type: 'number' },
      resumoNota: { type: 'string' },
      criteriosAvaliados: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            nome: { type: 'string' },
            nota: { type: 'number' },
            notaMaxima: { type: 'number' },
            justificativa: { type: 'string' },
          },
          required: ['nome', 'nota', 'notaMaxima', 'justificativa'],
        },
      },
      pontosFortes: { type: 'array', items: { type: 'string' } },
      oQueFaltou: { type: 'array', items: { type: 'string' } },
      errosPortugues: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            trecho: { type: 'string' },
            problema: { type: 'string' },
            correcao: { type: 'string' },
          },
          required: ['trecho', 'problema', 'correcao'],
        },
      },
      dicasPorParte: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            parte: { type: 'string' },
            dica: { type: 'string' },
          },
          required: ['parte', 'dica'],
        },
      },
      exemploReescrita: { type: 'string' },
    },
    required: [
      'notaFinal',
      'notaMaxima',
      'aprovadoNoMinimo',
      'notaConteudoNC',
      'notaApresentacao',
      'notaApresentacaoMaxima',
      'errosGramaticaisNE',
      'linhasEstimadasTL',
      'descontoGramatical',
      'resumoNota',
      'criteriosAvaliados',
      'pontosFortes',
      'oQueFaltou',
      'errosPortugues',
      'dicasPorParte',
      'exemploReescrita',
    ],
  };

  app.post('/api/ai/discursiva', async (req, res) => {
    syncServerDailyUsage();
    const {
      promptTitle,
      situation,
      command,
      essayText,
      espelhoTopics,
      category,
      maxLines,
      maxScore,
    } = req.body ?? {};

    if (typeof essayText !== 'string' || essayText.trim().length < 60 || essayText.length > 15000) {
      res.status(400).json({
        error:
          'Escreva pelo menos 60 caracteres (máximo 15.000) antes de enviar para correção do Gemini.',
      });
      return;
    }

    if (!checkRateLimit()) {
      res.status(429).json({
        error: 'Limite temporário de requisições atingido. Tente novamente em 1 minuto.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'A chave GEMINI_API_KEY não está configurada no servidor (Settings > Secrets). Configure a chave para habilitar a correção automática do Gemini.',
      });
      return;
    }

    const effectiveMaxScore = Number(maxScore) === 15 ? 15 : 30;
    const effectiveMaxLines = Number(maxLines) === 20 ? 20 : 50;
    const presentationMax = effectiveMaxScore === 15 ? 0.7 : 1.5;
    const genreName =
      category === 'questao_discursiva'
        ? 'Questão Discursiva (até 20 linhas · máx. 15,00 pontos)'
        : 'Peça de Natureza Técnica (até 50 linhas · máx. 30,00 pontos)';

    // Estimate handwritten exam lines (~78 chars per line + explicit paragraph breaks)
    const estimatedLines = Math.max(
      1,
      Math.min(
        effectiveMaxLines + 10,
        essayText
          .trim()
          .split(/\n+/)
          .reduce((acc: number, para: string) => acc + Math.max(1, Math.ceil(para.trim().length / 78)), 0)
      )
    );

    const espelhoList = Array.isArray(espelhoTopics) && espelhoTopics.length > 0
      ? espelhoTopics.map((t: string, i: number) => `${i + 1}. ${t}`).join('\n')
      : 'Atendimento integral ao comando, fundamentação normativa precisa, clareza estrutural e aplicação institucional à Câmara dos Deputados.';

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'Você é um examinador oficial rigoroso e didático da banca Cebraspe para o concurso da Câmara dos Deputados — Analista Legislativo (Comunicação Social / Jornalismo). Avalie a redação do candidato seguindo FIELMENTE o espelho e a fórmula do Cebraspe: NPD = NC - k * (NE / TL), onde k = 2 para questão de 15 pontos (apresentação máx. 0,70 pt; conteúdo máx. 14,30 pts) e k = 4 para peça técnica de 30 pontos (apresentação máx. 1,50 pt; conteúdo máx. 28,50 pts). Se o texto ainda contiver marcadores não preenchidos como "[PREENCHER:...]" ou "{{...}}", penalize severamente o conteúdo e aponte isso em oQueFaltou. Explique com clareza cirúrgica POR QUE o candidato tirou essa nota, O QUE FALTOU em relação ao espelho, cada erro de português/microestrutura encontrado com a correção exata, DICAS PRÁTICAS para escrever melhor cada parte (Introdução/Abertura, Desenvolvimento/Quesitos, Conclusão/Encaminhamento) e entregue um parágrafo modelo reescrito em padrão nota máxima Cebraspe. Responda sempre em Português do Brasil.',
        input: `FORMATO DA PROVA: ${genreName}
NOTA MÁXIMA: ${effectiveMaxScore.toFixed(2)} pontos (mínimo proporcional de aprovação: ${(effectiveMaxScore * 0.5).toFixed(2)} pontos)
LIMITE DE LINHAS: até ${effectiveMaxLines} linhas (linhas manuscritas estimadas do texto enviado: ${estimatedLines})
APRESENTAÇÃO E ESTRUTURA MÁXIMA: ${presentationMax.toFixed(2)} pontos

TEMA: ${String(promptTitle || 'Prova Discursiva Câmara dos Deputados')}
SITUAÇÃO-PROBLEMA: ${String(situation || 'Não informada')}
COMANDO DA QUESTÃO: ${String(command || 'Atender aos quesitos técnicos do enunciado.')}

ESPELHO DE CORREÇÃO ESPERADO:
${espelhoList}

TEXTO DO CANDIDATO PARA CORREÇÃO:
${essayText.trim()}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: DISCURSIVA_CEBRASPE_SCHEMA,
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Resposta vazia do Gemini durante a correção.' });
        return;
      }

      const evaluation = JSON.parse(rawJson);
      serverAiRequestsToday += 1;
      serverAiEstimatedTokensToday += Math.ceil((essayText.length + rawJson.length) / 4);

      res.json({
        evaluation,
        estimatedLines,
        modelUsed: 'gemini-helium',
      });
    } catch (err) {
      console.error('Erro em /api/ai/discursiva:', err);
      res.status(502).json({
        error:
          'Falha ao consultar o Gemini para corrigir a discursiva. Tente novamente em instantes ou verifique GEMINI_API_KEY no servidor.',
      });
    }
  });

  // =========================================================================
  // PERSISTENT CROSS-DEVICE CLOUD STATE (/api/cloud-state)
  // Verifies Carlos's Firebase Auth ID token server-side so any device (iMac,
  // MacBook, iPhone, iPad) loads all lessons, rewritten texts & progress in <100ms.
  // =========================================================================

  const AUTHORIZED_EMAIL_SERVER = 'carlosaugustopsjr@gmail.com';
  const DATA_DIR = path.resolve(__dirname, '.data');
  const CLOUD_STATE_FILE = path.join(DATA_DIR, 'camara-quest-cloud-state.json');
  const REWRITE_CACHE_FILE = path.join(DATA_DIR, 'rewritten-chapters-cache.json');

  const ensureDataDir = () => {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
    } catch {
      // ignore read-only fs errors gracefully
    }
  };

  let firebasePublicApiKey = '';
  try {
    const fbCfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(fbCfgPath)) {
      const fbCfg = JSON.parse(fs.readFileSync(fbCfgPath, 'utf-8')) as { apiKey?: string };
      firebasePublicApiKey = fbCfg.apiKey ?? '';
    }
  } catch {
    firebasePublicApiKey = '';
  }

  const verifiedTokenCache = new Map<string, { email: string; expiresAt: number }>();

  async function verifyAuthorizedFirebaseUser(
    req: express.Request
  ): Promise<{ ok: boolean; email?: string; error?: string }> {
    const token = extractBearerToken(req);
    if (!token) {
      return { ok: false, error: 'Token de autenticação ausente.' };
    }
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const cached = verifiedTokenCache.get(tokenHash);
    if (cached && cached.expiresAt > Date.now()) {
      return { ok: true, email: cached.email };
    }
    if (!firebasePublicApiKey) {
      return { ok: false, error: 'Configuração de autenticação indisponível no servidor.' };
    }

    try {
      const resp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebasePublicApiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken: token }),
        }
      );
      if (!resp.ok) {
        return { ok: false, error: 'Sessão inválida ou expirada.' };
      }
      const data = (await resp.json()) as {
        users?: Array<{ email?: string; emailVerified?: boolean }>;
      };
      const email = data.users?.[0]?.email?.trim().toLowerCase() ?? '';
      if (email !== AUTHORIZED_EMAIL_SERVER) {
        return { ok: false, error: 'Conta não autorizada para este ambiente pessoal.' };
      }
      verifiedTokenCache.set(tokenHash, {
        email,
        expiresAt: Date.now() + 5 * 60 * 1000,
      });
      return { ok: true, email };
    } catch {
      return { ok: false, error: 'Falha ao validar sessão.' };
    }
  }

  app.get('/api/cloud-state', async (req, res) => {
    const authCheck = await verifyAuthorizedFirebaseUser(req);
    if (!authCheck.ok) {
      res.status(401).json({ error: authCheck.error });
      return;
    }
    try {
      if (!fs.existsSync(CLOUD_STATE_FILE)) {
        res.json({ found: false, state: null, savedAt: null });
        return;
      }
      const raw = fs.readFileSync(CLOUD_STATE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as { savedAt?: string; state?: unknown };
      res.json({
        found: Boolean(parsed?.state),
        state: parsed?.state ?? null,
        savedAt: parsed?.savedAt ?? null,
      });
    } catch (err) {
      console.error('Erro ao ler /api/cloud-state:', err);
      res.status(500).json({ error: 'Não foi possível ler o estado salvo no servidor.' });
    }
  });

  app.put('/api/cloud-state', async (req, res) => {
    const authCheck = await verifyAuthorizedFirebaseUser(req);
    if (!authCheck.ok) {
      res.status(401).json({ error: authCheck.error });
      return;
    }
    const incomingState = req.body?.state;
    if (!incomingState || typeof incomingState !== 'object') {
      res.status(400).json({ error: 'Estado inválido.' });
      return;
    }

    try {
      ensureDataDir();
      const savedAt = new Date().toISOString();
      const payload = JSON.stringify({
        app: 'Câmara Quest 2027',
        email: authCheck.email,
        savedAt,
        state: incomingState,
      });
      const tmpPath = `${CLOUD_STATE_FILE}.tmp`;
      fs.writeFileSync(tmpPath, payload, 'utf-8');
      fs.renameSync(tmpPath, CLOUD_STATE_FILE);
      res.json({ ok: true, savedAt, sizeBytes: Buffer.byteLength(payload, 'utf-8') });
    } catch (err) {
      console.error('Erro ao salvar /api/cloud-state:', err);
      res.status(500).json({ error: 'Falha ao gravar estado na nuvem.' });
    }
  });

  // =========================================================================
  // DIDACTIC CHAPTER REWRITER (/api/ai/rewrite-chapter)
  // Transforms dry/copied PDF text into fresh, agile, TDAH-friendly study prose
  // using Gemini (gemini-helium) with persistent disk caching.
  // =========================================================================

  const loadRewriteDiskCache = (): Record<string, unknown> => {
    try {
      if (fs.existsSync(REWRITE_CACHE_FILE)) {
        return JSON.parse(fs.readFileSync(REWRITE_CACHE_FILE, 'utf-8')) as Record<string, unknown>;
      }
    } catch {
      // ignore corrupted cache
    }
    return {};
  };

  const rewriteDiskCache: Record<string, unknown> = loadRewriteDiskCache();

  const saveRewriteDiskCache = () => {
    try {
      ensureDataDir();
      const keys = Object.keys(rewriteDiskCache);
      if (keys.length > 400) {
        for (const k of keys.slice(0, keys.length - 400)) {
          delete rewriteDiskCache[k];
        }
      }
      const tmpPath = `${REWRITE_CACHE_FILE}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(rewriteDiskCache), 'utf-8');
      fs.renameSync(tmpPath, REWRITE_CACHE_FILE);
    } catch {
      // ignore disk write failures gracefully
    }
  };

  const CHAPTER_REWRITE_SCHEMA = {
    type: 'object',
    properties: {
      cleanTitle: {
        type: 'string',
        description: 'Título curto, claro e convidativo para o capítulo (sem códigos feios de PDF).',
      },
      summaryLead: {
        type: 'string',
        description:
          'Uma frase cristalina de 1 a 2 linhas resumindo a ideia central do capítulo para orientar a mente antes da leitura.',
      },
      sections: {
        type: 'array',
        description: 'Entre 2 e 6 micro-blocos didáticos e ágeis cobrindo todo o conteúdo essencial da fonte.',
        items: {
          type: 'object',
          properties: {
            heading: {
              type: 'string',
              description: 'Subtítulo intuitivo e direto (ex.: "O que são as Comissões na prática?").',
            },
            paragraphs: {
              type: 'array',
              description:
                '1 a 3 parágrafos curtos, fluidos e 100% reescritos com linguagem leve e didática, usando **negrito** estratégico em artigos, prazos, quóruns e palavras-chave.',
              items: { type: 'string' },
            },
            bulletPoints: {
              type: 'array',
              description:
                'Opcional: 2 a 5 pontos práticos curtos para memorização rápida (regras, requisitos, etapas ou diferenças).',
              items: { type: 'string' },
            },
            practicalExample: {
              type: 'string',
              description:
                'Opcional: 1 exemplo prático rápido do dia a dia da Câmara dos Deputados ou de questão Cebraspe para fixar o conceito.',
            },
          },
          required: ['heading', 'paragraphs'],
        },
      },
      cebraspeWatchout: {
        type: 'string',
        description:
          '1 alerta curto e direto sobre a pegadinha clássica que o Cebraspe costuma usar neste assunto.',
      },
      quickTakeaways: {
        type: 'array',
        description: '3 a 4 frases-relâmpago finais ("Leve para a prova") para revisão em 15 segundos.',
        items: { type: 'string' },
      },
      comparativeTable: {
        type: 'object',
        description:
          'Opcional: preencha quando o trecho comparar 2 ou mais institutos, tipos, quóruns ou classificações.',
        properties: {
          title: { type: 'string' },
          headers: { type: 'array', items: { type: 'string' } },
          rows: {
            type: 'array',
            items: { type: 'array', items: { type: 'string' } },
          },
        },
        required: ['title', 'headers', 'rows'],
      },
    },
    required: ['cleanTitle', 'summaryLead', 'sections', 'cebraspeWatchout', 'quickTakeaways'],
  };

  app.post('/api/ai/rewrite-chapter', async (req, res) => {
    syncServerDailyUsage();

    const {
      subjectName,
      lessonTitle,
      chapterTitle,
      rawText,
      pageRange,
    } = req.body ?? {};

    if (typeof rawText !== 'string' || rawText.trim().length < 25) {
      res.status(400).json({ error: 'Texto-fonte muito curto para reescrita didática.' });
      return;
    }

    const trimmedSource = rawText.trim().slice(0, 22000);
    const cacheKey = `rewrite_caio_v2:${crypto
      .createHash('sha256')
      .update(`${String(subjectName || '')}|${String(chapterTitle || '')}|${trimmedSource}`)
      .digest('hex')}`;

    const cachedMem = getCached<Record<string, unknown>>(cacheKey);
    if (cachedMem) {
      res.json({ rewritten: cachedMem, cached: true });
      return;
    }
    if (rewriteDiskCache[cacheKey]) {
      setCached(cacheKey, rewriteDiskCache[cacheKey]);
      res.json({ rewritten: rewriteDiskCache[cacheKey], cached: true });
      return;
    }

    if (!checkRateLimit()) {
      res.status(429).json({
        error: 'Muitas reescritas simultâneas. Aguarde alguns segundos e tente novamente.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY não configurada no servidor (Settings > Secrets).',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'Você é o Professor Caio Mendes — o melhor professor de pré-vestibular do Brasil, agora dando aula particular ao Carlos (que tem TDAH e precisa de clareza máxima) para Analista Legislativo (Jornalismo) na Câmara dos Deputados (banca Cebraspe). ' +
          'Sua missão é REESCREVER 100% do capítulo criando uma aula NOVA, limpa, gostosa de ler, direta ao ponto e sem demora — NUNCA copie texto burocrático de PDF e NUNCA misture lei seca com explicação num bloco confuso! ' +
          'Estilo obrigatório do Prof. Caio Mendes (pré-vestibular): ' +
          '1) Explique CADA PARTEZINHA separada, em ordem lógica, indo direto ao ponto. Primeiro diga o que é em português super claro, depois explique o porquê e dê um exemplo concreto. ' +
          '2) Quando o texto-fonte trouxer artigos de lei ou do Regimento Interno, NÃO jogue o texto seco misturado: traduza o artigo para português simples (ex.: "O que o **art. 58 da CF** diz na prática é bem simples: ...") e destaque só a regra que cai na prova. ' +
          '3) Parágrafos bem curtinhos (2 a 3 linhas no máximo), ritmo ágil, usando **negrito** em palavras-chave, prazos, quóruns, exceções e artigos que decidem a questão. ' +
          '4) Em CADA seção (`sections`), traga um subtítulo bem direto (`heading`), explicação cristalina (`paragraphs`), pontos objetivos (`bulletPoints` quando listar regras/tipos) e um `practicalExample` concreto para fixar na hora. ' +
          '5) Fidelidade absoluta ao conteúdo-fonte: cubra TODOS os conceitos, artigos, prazos e exceções presentes no trecho, sem inventar números de artigos ou prazos. Ignore rodapés de PDF, números de página ou propagandas de cursinho.',
        input: `Disciplina: ${String(subjectName || 'Concurso Câmara dos Deputados')}
Aula: ${String(lessonTitle || 'Aula de estudo')}
Capítulo original: ${String(chapterTitle || 'Capítulo')}
Páginas de referência: ${String(pageRange || 'Material original')}

CONTEÚDO-FONTE PARA O PROF. CAIO MENDES TRANSFORMAR EM AULA DIDÁTICA, DIRETA E CLARA:
${trimmedSource}`,
        generation_config: {
          thinking_level: 'minimal',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: CHAPTER_REWRITE_SCHEMA,
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'O Gemini não retornou conteúdo para este capítulo.' });
        return;
      }

      const rewritten = JSON.parse(rawJson) as Record<string, unknown>;
      setCached(cacheKey, rewritten);
      rewriteDiskCache[cacheKey] = rewritten;
      saveRewriteDiskCache();

      serverAiRequestsToday += 1;
      serverAiEstimatedTokensToday += Math.ceil((trimmedSource.length + rawJson.length) / 4);

      res.json({ rewritten, cached: false });
    } catch (err) {
      console.error('Erro em /api/ai/rewrite-chapter:', err);
      res.status(502).json({
        error: 'Não foi possível reescrever este capítulo agora. Tente novamente em instantes.',
      });
    }
  });

  // =========================================================================
  // STUDIO NEURAL TTS & PODCAST GENERATION ROUTES (Gemini 3.8 TTS + Helium)
  // =========================================================================

  const PODCAST_CACHE_PATH = path.resolve(__dirname, 'data', 'podcast-script-cache.json');
  function loadPodcastScriptCache(): Record<string, unknown> {
    try {
      if (fs.existsSync(PODCAST_CACHE_PATH)) {
        const raw = fs.readFileSync(PODCAST_CACHE_PATH, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed as Record<string, unknown>;
      }
    } catch {
      // Ignore corrupt cache file
    }
    return {};
  }
  const podcastScriptDiskCache: Record<string, unknown> = loadPodcastScriptCache();
  function savePodcastScriptCache(): void {
    try {
      const keys = Object.keys(podcastScriptDiskCache);
      if (keys.length > 150) {
        for (const k of keys.slice(0, keys.length - 120)) {
          delete podcastScriptDiskCache[k];
        }
      }
      fs.mkdirSync(path.dirname(PODCAST_CACHE_PATH), { recursive: true });
      const tmpPath = `${PODCAST_CACHE_PATH}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(podcastScriptDiskCache), 'utf-8');
      fs.renameSync(tmpPath, PODCAST_CACHE_PATH);
    } catch (err) {
      console.warn('Falha ao salvar cache em disco de podcasts:', err);
    }
  }

  // Route 1: Professional Studio Neural Voice TTS (gemini-3.8-flash-lite-tts)
  app.post('/api/ai/tts', async (req, res) => {
    syncServerDailyUsage();

    const { text, voice, style } = req.body ?? {};
    if (typeof text !== 'string' || text.trim().length < 2) {
      res.status(400).json({ error: 'Texto vazio para narração em áudio.' });
      return;
    }

    const selectedVoice =
      typeof voice === 'string' && VALID_TTS_VOICES.has(voice) ? voice : 'Charon';
    const voiceStyle =
      typeof style === 'string' && style.trim().length > 0
        ? style.trim().slice(0, 220)
        : 'Professor brasileiro de estúdio, voz natural, acolhedora, dicção cristalina, ritmo didático envolvente e bem pausado';

    const cleanedText = cleanTextForSpeech(text.slice(0, 18000), false);
    if (!cleanedText) {
      res.status(400).json({ error: 'Não há texto falável neste trecho.' });
      return;
    }

    const cacheKey = `tts_v1:${crypto
      .createHash('sha256')
      .update(`${selectedVoice}|${voiceStyle}|${cleanedText}`)
      .digest('hex')}`;

    const cached = getAudioCached(cacheKey);
    if (cached) {
      res.json({
        audioBase64: cached.audioBase64,
        mimeType: cached.mimeType,
        durationSec: cached.durationSec,
        cached: true,
      });
      return;
    }

    if (!checkRateLimit()) {
      res.status(429).json({
        error: 'Muitas solicitações de áudio simultâneas. Aguarde alguns segundos.',
      });
      return;
    }

    const audioAi = getAudioGeminiClient();
    if (!audioAi) {
      res.status(503).json({
        error: 'GEMINI_API_KEY não configurada no servidor (Settings > Secrets).',
      });
      return;
    }

    try {
      const chunks = splitTextIntoSpeechChunks(cleanedText, 1350).slice(0, 12);
      const wavBuffers: Buffer[] = [];

      for (const chunk of chunks) {
        const interaction = await audioAi.interactions.create({
          model: 'gemini-3.8-flash-lite-tts',
          input: [
            {
              type: 'text',
              text: chunk,
              annotations: [
                {
                  type: 'speech_metadata',
                  style: voiceStyle,
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [
              {
                language: 'pt-BR',
                voice: selectedVoice,
              },
            ],
          } as Record<string, unknown>,
          store: false,
        } as Parameters<typeof audioAi.interactions.create>[0]);

        const audio =
          interaction && 'output_audio' in interaction
            ? interaction.output_audio
            : undefined;
        if (!audio?.data) {
          throw new Error('Modelo TTS não retornou áudio para um dos trechos.');
        }
        wavBuffers.push(Buffer.from(audio.data, 'base64'));
      }

      const { wav, durationSec } = concatWavBuffers(wavBuffers, 260);
      const audioBase64 = wav.toString('base64');

      setAudioCached(
        cacheKey,
        {
          audioBase64,
          mimeType: 'audio/wav',
          durationSec,
        },
        wav
      );

      serverAiRequestsToday += chunks.length;
      serverAiEstimatedTokensToday += Math.ceil(cleanedText.length / 3);

      res.json({
        audioBase64,
        mimeType: 'audio/wav',
        durationSec,
        cached: false,
      });
    } catch (err) {
      console.error('Erro em /api/ai/tts:', err);
      const msg = err instanceof Error ? err.message : String(err);
      res.status(502).json({
        error: 'Não foi possível gerar o áudio profissional agora. Tente novamente em instantes.',
        detail: msg.slice(0, 220),
      });
    }
  });

  // Route 2: Generate Complete Audio-First Lesson Podcast Script (gemini-helium)
  const PODCAST_SCRIPT_SCHEMA = {
    type: 'object',
    properties: {
      episodeTitle: {
        type: 'string',
        description: 'Título envolvente de podcast jornalístico/educacional em português do Brasil.',
      },
      subtitle: {
        type: 'string',
        description: 'Descrição curta (1 frase) do que o ouvinte vai dominar ao ouvir o episódio inteiro.',
      },
      estimatedMinutes: {
        type: 'integer',
        description: 'Duração estimada total do podcast em minutos (entre 5 e 14).',
      },
      musicMood: {
        type: 'string',
        description: 'Clima musical sugerido: lofi_focus, warm_editorial ou calm_piano.',
      },
      segments: {
        type: 'array',
        description:
          'De 5 a 8 blocos completos cobrindo 100% da aula: abertura, cada tema/capítulo, desafio de pausa para memória ativa e encerramento com pegadinhas Cebraspe.',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            title: { type: 'string', description: 'Nome curto do bloco para o índice do player.' },
            kind: {
              type: 'string',
              description: 'Um de: intro, topic, pause_recall, trap_alert, outro.',
            },
            musicTransition: {
              type: 'string',
              description: 'Um de: intro_jingle, chapter_stinger, recall_chime, none, outro_fade.',
            },
            pauseAfterSec: {
              type: 'integer',
              description:
                'Segundos de pausa musical após este bloco: 2 na intro, 3 entre tópicos, 6 em blocos de pergunta de pausa ativa (pause_recall), 0 no outro.',
            },
            pausePrompt: {
              type: 'string',
              description:
                'Opcional: frase curta exibida na tela durante a pausa de reflexão (ex.: "Pense por 6 segundos: qual é a exceção dessa regra?").',
            },
            keyTakeaway: {
              type: 'string',
              description: 'Frase-chave objetiva (1 linha) para o ouvinte bater o olho e fixar.',
            },
            lines: {
              type: 'array',
              description: 'Falas naturais do roteiro deste bloco (entre 3 e 7 falas).',
              items: {
                type: 'object',
                properties: {
                  speaker: {
                    type: 'string',
                    description: 'Sempre "Caio" (no modo solo) ou alternando "Caio" e "Clara" (no modo dupla).',
                  },
                  text: {
                    type: 'string',
                    description:
                      'Texto natural falado em português brasileiro de estúdio, sem markdown, sem "veja abaixo", explicando visualmente por áudio com analogias, ritmo e pausas.',
                  },
                  style: {
                    type: 'string',
                    description:
                      'Direção vocal curta em inglês ou português (ex.: "Warm enthusiastic Brazilian teacher", "Curious engaged co-host").',
                  },
                },
                required: ['speaker', 'text'],
              },
            },
          },
          required: ['id', 'title', 'kind', 'musicTransition', 'pauseAfterSec', 'keyTakeaway', 'lines'],
        },
      },
    },
    required: ['episodeTitle', 'subtitle', 'estimatedMinutes', 'musicMood', 'segments'],
  };

  app.post('/api/ai/podcast/script', async (req, res) => {
    syncServerDailyUsage();

    const {
      lessonId,
      subjectName,
      lessonTitle,
      format,
      panorama,
      chapters,
      turboReview,
      activeRecall,
      forceRegenerate,
    } = req.body ?? {};

    if (!Array.isArray(chapters) || chapters.length === 0) {
      res.status(400).json({ error: 'A aula precisa ter capítulos para gerar o podcast.' });
      return;
    }

    const podcastFormat: 'dupla' | 'solo' = format === 'solo' ? 'solo' : 'dupla';

    // Assemble complete lesson dossier covering 100% of chapters, tables, takeaways & traps
    const lessonDossierParts: string[] = [
      `DISCIPLINA: ${String(subjectName || 'Câmara dos Deputados')}`,
      `AULA: ${String(lessonTitle || 'Aula completa')}`,
    ];
    if (panorama?.summary) {
      lessonDossierParts.push(`PANORAMA: ${String(panorama.summary)}`);
    }
    if (panorama?.examStrategy) {
      lessonDossierParts.push(`ESTRATÉGIA CEBRASPE: ${String(panorama.examStrategy)}`);
    }

    for (let i = 0; i < chapters.length; i++) {
      const ch = chapters[i] as Record<string, unknown>;
      const title = String(ch.title || `Capítulo ${i + 1}`);
      const lead = ch.summaryLead ? `Ideia central: ${String(ch.summaryLead)}` : '';
      const paras = Array.isArray(ch.paragraphs)
        ? (ch.paragraphs as string[]).join('\n')
        : '';
      const takeaways = Array.isArray(ch.takeaways)
        ? `Pontos-chave: ${(ch.takeaways as string[]).join(' | ')}`
        : '';
      let tableSummary = '';
      if (ch.comparativeTable && typeof ch.comparativeTable === 'object') {
        const tbl = ch.comparativeTable as {
          title?: string;
          headers?: string[];
          rows?: string[][];
        };
        const rowsStr = (tbl.rows ?? [])
          .slice(0, 6)
          .map((r) => r.join(' — '))
          .join('; ');
        tableSummary = `Tabela comparativa (${tbl.title ?? ''}): ${rowsStr}`;
      }
      lessonDossierParts.push(
        `\n--- CAPÍTULO ${i + 1}: ${title} ---\n${lead}\n${paras}\n${tableSummary}\n${takeaways}`
      );
    }

    if (Array.isArray(turboReview) && turboReview.length > 0) {
      lessonDossierParts.push(
        `\n--- REVISÃO TURBO ---\n${(turboReview as string[]).join('\n')}`
      );
    }
    if (Array.isArray(activeRecall) && activeRecall.length > 0) {
      const recallLines = (activeRecall as Array<{ prompt?: string; expectedKeyPoints?: string[] }>)
        .slice(0, 4)
        .map((r) => `Pergunta: ${r.prompt ?? ''} | Resposta esperada: ${(r.expectedKeyPoints ?? []).join('; ')}`)
        .join('\n');
      lessonDossierParts.push(`\n--- PERGUNTAS DE RECUPERAÇÃO ATIVA ---\n${recallLines}`);
    }

    const fullDossier = lessonDossierParts.join('\n').slice(0, 32000);
    const cacheKey = `podcast_script_v1:${podcastFormat}:${String(lessonId || '')}:${crypto
      .createHash('sha256')
      .update(fullDossier)
      .digest('hex')}`;

    if (!forceRegenerate) {
      const memCached = getCached<Record<string, unknown>>(cacheKey);
      if (memCached) {
        res.json({ script: memCached, cached: true });
        return;
      }
      if (podcastScriptDiskCache[cacheKey]) {
        setCached(cacheKey, podcastScriptDiskCache[cacheKey]);
        res.json({ script: podcastScriptDiskCache[cacheKey], cached: true });
        return;
      }
    }

    if (!checkRateLimit()) {
      res.status(429).json({
        error: 'Muitas solicitações simultâneas. Aguarde alguns segundos e tente novamente.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY não configurada no servidor (Settings > Secrets).',
      });
      return;
    }

    const formatInstructions =
      podcastFormat === 'dupla'
        ? 'FORMATO DUPLA DE PODCAST ("CâmaraCast"): Dois apresentadores brasileiros com química real de estúdio:\n' +
          '- "Caio": Professor Caio Mendes — mestre didático de pré-vestibular e concursos, voz segura, acolhedora e empolgante, explica cada conceito com analogias concretas e clareza cirúrgica.\n' +
          '- "Clara": Jornalista e concurseira afiada — faz exatamente as perguntas que o ouvinte pensaria ("Peraí, Caio, então se o Cebraspe trocar essa palavra..."), resume em uma frase simples, traz exemplos práticos da redação/Câmara e reage naturalmente (pode usar breves transições naturais como "Faz total sentido!" ou "Ah, boa!").\n' +
          'Alterne falas curtas e médias entre "Caio" e "Clara" (nunca monólogos intermináveis) para manter o foco de quem tem TDAH ouvindo no fone!'
        : 'FORMATO SOLO GUIADO ("CâmaraCast"): Apenas o speaker "Caio" (Professor Caio Mendes), falando diretamente com o Carlos como um mentor particular de estúdio — voz próxima, energética na medida certa, usando perguntas retóricas, analogias visuais e pausas conscientes para quem estuda só ouvindo.';

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'Você é o roteirista-chefe do podcast "CâmaraCast", o melhor podcast de preparação em áudio do Brasil para Analista Legislativo (Jornalismo) na Câmara dos Deputados (banca Cebraspe), feito sob medida para o Carlos (que estuda ouvindo e precisa de máxima clareza e engajamento para não se dispersar).\n\n' +
          formatInstructions +
          '\n\nREGRAS DE OURO PARA ÁUDIO (OBRIGATÓRIO):\n' +
          '1) COBERTURA TOTAL: Cubra TODOS os capítulos e conceitos importantes da aula fornecida — não deixe nenhum tópico de fora! Agrupe em 5 a 8 blocos bem estruturados:\n' +
          '   - Bloco 1 (`kind: "intro"`, `musicTransition: "intro_jingle"`, `pauseAfterSec: 2`): Abertura vibrante + mapa rápido dos tópicos do episódio.\n' +
          '   - Blocos intermediários (`kind: "topic"`, `musicTransition: "chapter_stinger"`, `pauseAfterSec: 3`): Um bloco claro para cada grande assunto da aula. Explique "como se estivesse desenhando no ar" para quem está sem olhar a tela (NUNCA diga "como vemos na tabela abaixo" — diga "imagina dois lados bem separados..."). Traduza qualquer artigo de lei em português simples e dê um exemplo concreto!\n' +
          '   - Bloco de Pausa Ativa (`kind: "pause_recall"`, `musicTransition: "recall_chime"`, `pauseAfterSec: 6`): Faça 1 ou 2 perguntas rápidas estilo Cebraspe, avise explicitamente "Vou soltar 6 segundos de música pra você tentar responder mentalmente agora..." (preencha `pausePrompt` com a pergunta curta!), e no bloco seguinte (`kind: "trap_alert"`, `musicTransition: "chapter_stinger"`, `pauseAfterSec: 3`) traga a resposta comentada + as top pegadinhas que o Cebraspe usa para derrubar candidatos.\n' +
          '   - Bloco final (`kind: "outro"`, `musicTransition: "outro_fade"`, `pauseAfterSec: 0`): Checklist mental relâmpago de 3 pontos para gravar para a prova + despedida encorajadora.\n' +
          '2) ESCRITA 100% FALADA: ZERO markdown (sem asteriscos `**`, sem `#`, sem listas com hífen). Escreva números e siglas como se falam (ex.: "artigo 58 da Constituição", "Regimento Interno", "parágrafo segundo"). Use `<breath>` ocasionalmente antes de explicações importantes para dar naturalidade de estúdio.\n' +
          '3) RITMO DE ESTÚDIO: Cada fala deve ter entre 1 e 4 frases bem cadenciadas, com pontuação clara para a voz neural respirar e entonar com perfeição. Cada bloco deve ter entre 3 e 6 falas (total ~1.100 a 1.700 palavras no episódio inteiro — rico, completo e prazeroso de ouvir).',
        input: `Crie o roteiro completo do episódio CâmaraCast cobrindo integralmente a aula abaixo:\n\n${fullDossier}`,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: PODCAST_SCRIPT_SCHEMA,
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Não foi possível gerar o roteiro do podcast agora.' });
        return;
      }

      const script = JSON.parse(rawJson) as Record<string, unknown>;
      setCached(cacheKey, script);
      podcastScriptDiskCache[cacheKey] = script;
      savePodcastScriptCache();

      serverAiRequestsToday += 1;
      serverAiEstimatedTokensToday += Math.ceil((fullDossier.length + rawJson.length) / 4);

      res.json({ script, cached: false });
    } catch (err) {
      console.error('Erro em /api/ai/podcast/script:', err);
      res.status(502).json({
        error: 'Não foi possível criar o roteiro do podcast agora. Tente novamente em instantes.',
      });
    }
  });

  // Route 3: Synthesize a Podcast Segment with Studio Multi-Speaker / Expressive Voice (gemini-3.8-flash-tts)
  app.post('/api/ai/podcast/segment-audio', async (req, res) => {
    syncServerDailyUsage();

    const { format, lines, caioVoice, claraVoice } = req.body ?? {};
    if (!Array.isArray(lines) || lines.length === 0) {
      res.status(400).json({ error: 'Bloco sem falas para sintetizar.' });
      return;
    }

    const podcastFormat: 'dupla' | 'solo' = format === 'solo' ? 'solo' : 'dupla';
    const selectedCaioVoice =
      typeof caioVoice === 'string' && VALID_TTS_VOICES.has(caioVoice) ? caioVoice : 'Charon';
    const selectedClaraVoice =
      typeof claraVoice === 'string' && VALID_TTS_VOICES.has(claraVoice) ? claraVoice : 'Kore';

    const cleanedLines = (lines as Array<{ speaker?: string; text?: string; style?: string }>)
      .map((line) => ({
        speaker: line.speaker === 'Clara' && podcastFormat === 'dupla' ? 'Clara' : 'Caio',
        text: cleanTextForSpeech(String(line.text || ''), true),
        style: typeof line.style === 'string' ? line.style.trim().slice(0, 160) : '',
      }))
      .filter((l) => l.text.length > 0)
      .slice(0, 14);

    if (cleanedLines.length === 0) {
      res.status(400).json({ error: 'Nenhuma fala válida neste bloco.' });
      return;
    }

    const cacheKey = `pod_seg_v1:${podcastFormat}:${selectedCaioVoice}:${selectedClaraVoice}:${crypto
      .createHash('sha256')
      .update(JSON.stringify(cleanedLines))
      .digest('hex')}`;

    const cached = getAudioCached(cacheKey);
    if (cached) {
      res.json({
        audioBase64: cached.audioBase64,
        mimeType: cached.mimeType,
        durationSec: cached.durationSec,
        cached: true,
      });
      return;
    }

    if (!checkRateLimit()) {
      res.status(429).json({
        error: 'Muitas requisições de áudio simultâneas. Aguarde alguns segundos.',
      });
      return;
    }

    const audioAi = getAudioGeminiClient();
    if (!audioAi) {
      res.status(503).json({
        error: 'GEMINI_API_KEY não configurada no servidor (Settings > Secrets).',
      });
      return;
    }

    try {
      // Group lines into batches <= 1,650 chars so multi-speaker TTS always stays fast & crisp
      const batches: Array<typeof cleanedLines> = [];
      let currentBatch: typeof cleanedLines = [];
      let currentLen = 0;

      for (const line of cleanedLines) {
        if (currentLen + line.text.length > 1650 && currentBatch.length > 0) {
          batches.push(currentBatch);
          currentBatch = [line];
          currentLen = line.text.length;
        } else {
          currentBatch.push(line);
          currentLen += line.text.length;
        }
      }
      if (currentBatch.length > 0) batches.push(currentBatch);

      const wavBuffers: Buffer[] = [];
      const hasBothSpeakers =
        podcastFormat === 'dupla' &&
        cleanedLines.some((l) => l.speaker === 'Caio') &&
        cleanedLines.some((l) => l.speaker === 'Clara');

      for (const batch of batches) {
        if (hasBothSpeakers) {
          const inputBlocks = batch.map((line) => ({
            type: 'text' as const,
            text: `${line.speaker}: ${line.text}`,
            annotations: [
              {
                type: 'speech_metadata' as const,
                speaker: line.speaker,
                style:
                  line.style ||
                  (line.speaker === 'Caio'
                    ? 'Professor brasileiro carismático de podcast, voz masculina firme, acolhedora e didática em português do Brasil'
                    : 'Apresentadora brasileira curiosa e inteligente de podcast, voz feminina natural, articulada e expressiva em português do Brasil'),
              },
            ],
          }));

          const interaction = await audioAi.interactions.create({
            model: 'gemini-3.8-flash-tts',
            input: inputBlocks,
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: {
                speakers: [
                  {
                    speaker: 'Caio',
                    voice: selectedCaioVoice,
                    language: 'pt-BR',
                  },
                  {
                    speaker: 'Clara',
                    voice: selectedClaraVoice,
                    language: 'pt-BR',
                  },
                ],
              },
            } as Record<string, unknown>,
            store: false,
          } as Parameters<typeof audioAi.interactions.create>[0]);

          const audio =
            interaction && 'output_audio' in interaction
              ? interaction.output_audio
              : undefined;
          if (!audio?.data) {
            throw new Error('Modelo TTS de podcast não retornou áudio.');
          }
          wavBuffers.push(Buffer.from(audio.data, 'base64'));
        } else {
          const combinedText = batch.map((l) => l.text).join(' <breath> ');
          const interaction = await audioAi.interactions.create({
            model: 'gemini-3.8-flash-tts',
            input: [
              {
                type: 'text',
                text: combinedText,
                annotations: [
                  {
                    type: 'speech_metadata',
                    style:
                      'Professor brasileiro carismático de podcast educacional em estúdio, voz quente, dicção impecável, ritmo envolvente com pausas naturais',
                  },
                ],
              },
            ],
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: [
                {
                  language: 'pt-BR',
                  voice: selectedCaioVoice,
                },
              ],
            } as Record<string, unknown>,
            store: false,
          } as Parameters<typeof audioAi.interactions.create>[0]);

          const audio =
            interaction && 'output_audio' in interaction
              ? interaction.output_audio
              : undefined;
          if (!audio?.data) {
            throw new Error('Modelo TTS de podcast solo não retornou áudio.');
          }
          wavBuffers.push(Buffer.from(audio.data, 'base64'));
        }
      }

      const { wav, durationSec } = concatWavBuffers(wavBuffers, 180);
      const audioBase64 = wav.toString('base64');

      setAudioCached(
        cacheKey,
        {
          audioBase64,
          mimeType: 'audio/wav',
          durationSec,
        },
        wav
      );

      serverAiRequestsToday += batches.length;
      serverAiEstimatedTokensToday += Math.ceil(
        cleanedLines.reduce((acc, l) => acc + l.text.length, 0) / 3
      );

      res.json({
        audioBase64,
        mimeType: 'audio/wav',
        durationSec,
        cached: false,
      });
    } catch (err) {
      console.error('Erro em /api/ai/podcast/segment-audio:', err);
      const msg = err instanceof Error ? err.message : String(err);
      res.status(502).json({
        error: 'Não foi possível gravar o áudio deste bloco do podcast agora.',
        detail: msg.slice(0, 220),
      });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    // Vite 8 still emits a WebSocket connection to port 24678 in /@vite/client
    // even with hmr: false / ws: false, throwing "WebSocket closed without opened."
    // Serve a clean no-HMR client that preserves CSS injection and module exports.
    const noopViteClientModule = `
const sheetsMap = new Map();

export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}

export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}

export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptDeps() {},
    acceptExports() {},
    prune() {},
    dispose() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}

export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}

export class ErrorOverlay {}
`.trimStart();

    app.get('/@vite/client', (_req, res) => {
      res
        .status(200)
        .set({
          'Content-Type': 'application/javascript; charset=utf-8',
          'Cache-Control': 'no-cache',
        })
        .end(noopViteClientModule);
    });

    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        let template = fs.readFileSync(templatePath, 'utf-8');
        template = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        next(e);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Câmara Quest 2027 ativo em http://0.0.0.0:${PORT}`);
  });
}

startServer();
