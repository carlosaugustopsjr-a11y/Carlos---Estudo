import React from 'react';
import { BookOpenCheck, ExternalLink, FileText } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import type { SourceReference } from '../types/study';

interface SourceReferenceBarProps {
  references?: SourceReference[];
  context?: {
    subjectId?: string;
    lessonId?: string;
    chapterId?: string;
    chapterLabel?: string;
    returnAnchorId?: string;
  };
  compact?: boolean;
}

export const SourceReferenceBar: React.FC<SourceReferenceBarProps> = ({
  references,
  context,
  compact = false,
}) => {
  const { openSourceReference } = useStudy();

  if (!references || references.length === 0) return null;

  return (
    <div
      className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 ${
        compact ? 'mt-1.5' : 'mt-2.5'
      }`}
      aria-label="Referências rastreáveis da fonte"
    >
      {references.map((ref) => {
        const isExternal = ref.sourceKind === 'fonte_oficial_externa';
        const pageSegment =
          ref.pdfPageNumber !== null && ref.pdfPageNumber > 0
            ? ref.printedPageNumber &&
              String(ref.printedPageNumber) !== String(ref.pdfPageNumber)
              ? `PDF p. ${ref.pdfPageNumber} (impresso p. ${ref.printedPageNumber})`
              : `p. ${ref.pdfPageNumber}`
            : null;

        return (
          <button
            key={ref.id}
            type="button"
            onClick={() => openSourceReference(ref, context)}
            title={
              isExternal
                ? `Fonte oficial externa: ${ref.fileName} — ${ref.chapterOrSection}`
                : `Abrir PDF original: ${ref.fileName}${pageSegment ? ` na ${pageSegment}` : ''}`
            }
            className={`group inline-flex items-center gap-1.5 text-left text-[11.5px] leading-snug rounded-lg px-2 py-1 border transition-colors max-w-full ${
              isExternal
                ? 'bg-[#F8F9FC] dark:bg-[#161824] border-[#DDE1EE] dark:border-[#2E3247] text-[#525B70] dark:text-[#AEB5CA] hover:border-[#9674C4] hover:text-[#252638] dark:hover:text-[#F1F2F8]'
                : 'bg-[#E9DFF8]/35 dark:bg-[#271F37]/70 border-[#D9C8F2] dark:border-[#463666] text-[#4C3575] dark:text-[#D5C3F5] hover:bg-[#E9DFF8]/65 dark:hover:bg-[#322647]'
            }`}
          >
            {isExternal ? (
              <BookOpenCheck className="w-3.5 h-3.5 shrink-0 text-[#697386] dark:text-[#9CA3B8]" />
            ) : (
              <FileText className="w-3.5 h-3.5 shrink-0 text-[#7B58AD] dark:text-[#C5AEED]" />
            )}

            <span className="truncate max-w-[210px] sm:max-w-[290px] font-medium">
              {ref.fileName}
            </span>

            {pageSegment && (
              <>
                <span className="text-[#9CA3B8]" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-[11px] tabular-nums whitespace-nowrap font-semibold">
                  {pageSegment}
                </span>
              </>
            )}

            {ref.legalCitation && (
              <>
                <span className="text-[#9CA3B8]" aria-hidden="true">
                  ·
                </span>
                <span className="truncate max-w-[170px] sm:max-w-[230px]">
                  {ref.legalCitation}
                </span>
              </>
            )}

            {!ref.legalCitation && ref.chapterOrSection && (
              <>
                <span className="hidden sm:inline text-[#9CA3B8]" aria-hidden="true">
                  ·
                </span>
                <span className="hidden sm:inline truncate max-w-[190px] text-[#697386] dark:text-[#A1A8BD]">
                  {ref.chapterOrSection}
                </span>
              </>
            )}

            {isExternal && (
              <>
                <span className="text-[#9CA3B8]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[10.5px] whitespace-nowrap text-[#697386] dark:text-[#9CA3B8]">
                  Fonte oficial externa
                </span>
                {ref.externalUrl && (
                  <ExternalLink className="w-3 h-3 shrink-0 opacity-60 group-hover:opacity-100" />
                )}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
};
