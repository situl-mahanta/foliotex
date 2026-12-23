import { useEffect, useRef, useState } from 'react';
import type { CvDocument, CvEntry, CvSection } from '../types/cv';
import { TEMPLATE_MAP } from '../data/templates';
import { formatDisplayUrl, sanitizeUrl } from '../utils/latexEscape';
import {
  authorMatchesHighlight,
  formatPublicationVenueText,
  groupPublicationsByType,
  normalizeOrcid,
} from '../utils/publications';

interface Props {
  cv: CvDocument;
  onOverflowChange?: (info: { actualPages: number; overflows: boolean; contentHeightPx: number; pageHeightPx: number }) => void;
  id?: string;
}

export function CvDocumentSheet({ cv, onOverflowChange, id }: Props) {
  const tpl = TEMPLATE_MAP[cv.templateId];
  const sheetRef = useRef<HTMLDivElement>(null);

  const onOverflowRef = useRef(onOverflowChange);
  onOverflowRef.current = onOverflowChange;

  const isA4 = cv.style.pageSize === 'a4';
  const pageWidthPx = 680;
  const pageHeightPx = isA4 ? Math.round((pageWidthPx * 297) / 210) : Math.round((pageWidthPx * 11) / 8.5);
  const [measuredHeight, setMeasuredHeight] = useState(pageHeightPx);

  useEffect(() => {
    const el = sheetRef.current;
    if (!el) return;
    const measure = () => {
      const h = el.scrollHeight;
      setMeasuredHeight((prev) => (Math.abs(prev - h) > 1 ? h : prev));
      if (onOverflowRef.current) {
        const actualPages = Math.max(1, Math.ceil((h - 4) / pageHeightPx));
        onOverflowRef.current({
          actualPages,
          overflows: h > pageHeightPx + 6,
          contentHeightPx: h,
          pageHeightPx,
        });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cv, pageHeightPx]);

  const accent = cv.style.accentColor || tpl.defaultAccent;
  const fontFamily =
    cv.style.font === 'serif'
      ? 'var(--font-cv-serif)'
      : cv.style.font === 'modern'
        ? 'var(--font-cv-modern)'
        : 'var(--font-cv-sans)';

  const paddingPx =
    cv.style.marginScale === 'narrow' ? 28 : cv.style.compact ? 36 : 48;
  const lineHeightVal =
    cv.style.spacingScale === 'ultra-tight'
      ? 1.24
      : cv.style.spacingScale === 'tight' || cv.style.compact
        ? 1.32
        : 1.42;
  const sectionGapClass =
    cv.style.spacingScale === 'ultra-tight' ? 'mb-2' : 'mb-3.5';
  const entryGapClass =
    cv.style.spacingScale === 'ultra-tight' ? 'mb-1.5' : 'mb-2.5';
  const baseFontPx = cv.style.fontSizePt + 0.7;

  const { family, styleVariant } = tpl;
  const isModerncv = family === 'moderncv';
  const isModerncvBanking = isModerncv && styleVariant === 'banking';
  const isModerncvFancy = isModerncv && styleVariant === 'fancy';
  const isModerncvSplit = isModerncv && !isModerncvBanking;
  const isAwesome = family === 'awesome' || family === 'awesome-phd';
  const isSangmin = family === 'academic-sangmin';
  const isHanyixu = family === 'academic-hanyixu';
  const isAlta = family === 'altacv';
  const isYaac = family === 'yaac';
  const isLime = family === 'limecv';
  const isTwenty = family === 'twentyseconds';
  const isSb2nov = family === 'sb2nov';
  const isLatexcvLeftHeader = family === 'latexcv' && styleVariant !== 'classic';
  const isResume = (cv.documentType ?? 'resume') === 'resume';

  const contactItems: { label: string; href?: string }[] = [];
  if (cv.personal.phone.trim()) contactItems.push({ label: cv.personal.phone.trim() });
  if (cv.personal.email.trim()) {
    contactItems.push({ label: cv.personal.email.trim(), href: sanitizeUrl(`mailto:${cv.personal.email.trim()}`) });
  }
  if (cv.personal.location.trim()) contactItems.push({ label: cv.personal.location.trim() });
  if (cv.personal.orcid?.trim()) {
    const idClean = normalizeOrcid(cv.personal.orcid);
    contactItems.push({ label: `ORCID: ${idClean}`, href: sanitizeUrl(`https://orcid.org/${idClean}`) });
  }
  if (cv.personal.googleScholar?.trim()) {
    contactItems.push({ label: 'Google Scholar', href: sanitizeUrl(cv.personal.googleScholar) });
  }
  [cv.personal.website, cv.personal.linkedin, cv.personal.github].forEach((raw) => {
    if (raw.trim()) {
      contactItems.push({ label: formatDisplayUrl(raw), href: sanitizeUrl(raw) });
    }
  });
  cv.personal.customLinks.forEach((l) => {
    if (l.url.trim()) {
      contactItems.push({ label: l.label.trim() || formatDisplayUrl(l.url), href: sanitizeUrl(l.url) });
    }
  });

  const visible = cv.sections.filter((s) => s.visible);
  const pageBreakCount = Math.max(0, Math.ceil((measuredHeight - 6) / pageHeightPx) - 1);

  const renderLink = (item: { label: string; href?: string }, idx: number) => {
    if (!item.href) return <span key={idx}>{item.label}</span>;
    return (
      <a
        key={idx}
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        className="hover:underline"
        style={{ color: 'inherit' }}
      >
        {item.label}
      </a>
    );
  };

  const renderEntry = (entry: CvEntry) => {
    const safeLink = entry.showLink ? sanitizeUrl(entry.link) : '';
    const linkLabel = entry.linkLabel?.trim() || formatDisplayUrl(entry.link);

    if (isModerncvSplit) {
      return (
        <div key={entry.id} className="grid grid-cols-[18%_1fr] gap-3 mb-2.5">
          <div className="text-right text-slate-500 tabular-nums leading-snug pt-0.5" style={{ fontSize: `${baseFontPx - 1}px` }}>
            {entry.showDate ? (entry.date ?? '').replaceAll('--', '–') : ''}
          </div>
          <div className="min-w-0">
            <div className="flex items-baseline justify-between gap-2">
              <div className="font-bold text-slate-900">
                {entry.title}
                {entry.subtitle ? <span className="font-normal italic text-slate-700">, {entry.subtitle}</span> : null}
              </div>
              {entry.showLocation && entry.location && (
                <span className="text-slate-500 shrink-0 italic" style={{ fontSize: `${baseFontPx - 1}px` }}>
                  {entry.location}
                </span>
              )}
            </div>
            {safeLink && (
              <a href={safeLink} target="_blank" rel="noopener noreferrer" className="underline text-[0.9em]" style={{ color: accent }}>
                {linkLabel}
              </a>
            )}
            {entry.description && (
              <p className="italic text-slate-600 mt-0.5" style={{ fontSize: `${baseFontPx - 0.5}px` }}>
                {entry.description}
              </p>
            )}
            {entry.bullets.length > 0 && (
              <ul className="list-disc pl-4 mt-1 space-y-0.5 text-slate-800">
                {entry.bullets.filter((b) => b.text.trim()).map((b) => (
                  <li key={b.id} className="leading-snug">{b.text}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      );
    }

    return (
      <div key={entry.id} className={entryGapClass}>
        <div className="flex items-baseline justify-between gap-3">
          <div className="font-bold text-slate-900 min-w-0">
            {entry.title}
            {safeLink && (
              <span className="font-normal text-slate-500">
                {' | '}
                <a
                  href={safeLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                  style={{ color: accent }}
                >
                  {linkLabel}
                </a>
              </span>
            )}
          </div>
          {entry.showDate && entry.date && (
            <span
              className="shrink-0 tabular-nums"
              style={{
                fontSize: `${baseFontPx - 0.6}px`,
                color: isAlta || isYaac || isLime || isTwenty || isSangmin ? accent : '#475569',
              }}
            >
              {entry.date.replaceAll('--', '–')}
            </span>
          )}
        </div>
        {(entry.subtitle || (entry.showLocation && entry.location)) && (
          <div className="flex items-baseline justify-between gap-2 leading-snug" style={{ fontSize: `${baseFontPx - 0.5}px` }}>
            <span
              className={isAwesome ? 'font-medium' : 'italic text-slate-700'}
              style={isAwesome ? { color: accent } : undefined}
            >
              {entry.subtitle}
            </span>
            {entry.showLocation && entry.location && (
              <span className="italic text-slate-500 shrink-0">{entry.location}</span>
            )}
          </div>
        )}
        {entry.description && (
          <p className="italic text-slate-600 mt-0.5 leading-snug" style={{ fontSize: `${baseFontPx - 0.5}px` }}>
            {entry.description}
          </p>
        )}
        {entry.bullets.length > 0 && (
          <ul className="list-disc pl-4 mt-1 space-y-0.5 text-slate-800">
            {entry.bullets.filter((b) => b.text.trim()).map((b) => (
              <li key={b.id} className="leading-snug">{b.text}</li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  const renderStructuredPublications = () => {
    const pubs = cv.publications ?? [];
    if (pubs.length === 0) return null;
    const highlightName = cv.highlightAuthorName?.trim() || cv.personal.fullName || '';
    const groups = groupPublicationsByType(pubs);

    return (
      <div className={`space-y-2 ${isModerncvSplit ? 'pl-[calc(18%+12px)]' : ''}`}>
        {groups.map((group) => (
          <div key={group.type}>
            <div className="font-semibold text-slate-800 mb-0.5" style={{ fontSize: `${baseFontPx - 0.3}px`, color: accent }}>
              {group.label}
            </div>
            <ol className="list-decimal pl-4 space-y-1 text-slate-800" style={{ fontSize: `${baseFontPx - 0.6}px` }}>
              {group.items.map((pub) => {
                const venueStr = formatPublicationVenueText(pub);
                return (
                  <li key={pub.id} className="leading-snug">
                    {pub.authors.map((a, idx) => (
                      <span key={`${pub.id}-a-${idx}`}>
                        {idx > 0 ? ', ' : ''}
                        <span className={authorMatchesHighlight(a, highlightName) ? 'font-bold underline text-slate-950' : ''}>
                          {a}
                        </span>
                      </span>
                    ))}
                    {pub.authors.length > 0 ? '. ' : ''}
                    <span className="font-semibold text-slate-900">{pub.title}.</span>{' '}
                    {venueStr && <span className="italic">{venueStr}, </span>}
                    <span>{pub.year}.</span>
                    {pub.doi && (
                      <>
                        {' '}
                        <a
                          href={`https://doi.org/${pub.doi}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline"
                          style={{ color: accent }}
                        >
                          doi:{pub.doi}
                        </a>
                        .
                      </>
                    )}
                    {pub.note && <span className="italic text-slate-600"> ({pub.note})</span>}
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>
    );
  };

  const renderSection = (sec: CvSection) => (
    <section key={sec.id} className={sectionGapClass}>
      {isModerncvFancy ? (
        <div className="bg-slate-100 px-2.5 py-1 mb-2">
          <h3 className="font-bold leading-none" style={{ color: accent, fontSize: `${baseFontPx + 1.5}px` }}>
            {sec.title}
          </h3>
        </div>
      ) : isModerncvSplit ? (
        <div className="grid grid-cols-[18%_1fr] items-center gap-3 mb-2">
          <div className="h-[3px]" style={{ backgroundColor: accent }} />
          <h3 className="font-bold leading-none" style={{ color: accent, fontSize: `${baseFontPx + 2}px` }}>
            {sec.title}
          </h3>
        </div>
      ) : isAwesome || isYaac ? (
        <div className="flex items-center gap-2 mb-2">
          <h3 className="font-bold shrink-0" style={{ color: accent, fontSize: `${baseFontPx + 1.8}px` }}>
            {sec.title}
          </h3>
          <div className="flex-1 h-px" style={{ backgroundColor: isYaac ? `${accent}66` : '#cbd5e1' }} />
        </div>
      ) : (
        <h3
          className="font-bold pb-0.5 mb-2 tracking-wide"
          style={{
            color: isAlta ? '#111827' : accent,
            borderBottom: `${isAlta || isLime || isSangmin ? '2px' : '1px'} solid ${accent}`,
            fontSize: `${baseFontPx + 1.1}px`,
            fontVariant: family === 'jakes' || isHanyixu || (family === 'latexcv' && styleVariant === 'classic') ? 'small-caps' : 'normal',
          }}
        >
          {family === 'jakes' || isTwenty ? sec.title : sec.title.toUpperCase()}
        </h3>
      )}

      {(sec.type === 'summary' || sec.type === 'research-interests') && sec.text && (
        <p className={`text-slate-800 leading-relaxed ${isModerncvSplit ? 'pl-[calc(18%+12px)]' : ''}`}>
          {sec.text}
        </p>
      )}

      {sec.type === 'publications' && (cv.publications?.length ?? 0) > 0
        ? renderStructuredPublications()
        : null}

      {sec.skillGroups && sec.skillGroups.length > 0 && (
        <div className="space-y-1">
          {sec.skillGroups.map((g) =>
            isModerncvSplit ? (
              <div key={g.id} className="grid grid-cols-[18%_1fr] gap-3 leading-snug">
                <div className="text-right font-semibold text-slate-700">{g.category}</div>
                <div className="text-slate-800">{g.items}</div>
              </div>
            ) : (
              <div key={g.id} className="leading-snug text-slate-800">
                <span className="font-bold text-slate-900">{g.category}</span>
                {g.items ? <span>: {g.items}</span> : null}
              </div>
            ),
          )}
        </div>
      )}

      {sec.type === 'publications' && (cv.publications?.length ?? 0) > 0
        ? null
        : sec.entries.map(renderEntry)}
    </section>
  );

  return (
    <div
      id={id}
      ref={sheetRef}
      className="relative bg-white text-slate-900 cv-paper-shadow mx-auto transition-colors overflow-hidden"
      style={{
        width: `${pageWidthPx}px`,
        minHeight: `${pageHeightPx}px`,
        padding: isTwenty ? '0px' : `${paddingPx}px`,
        fontFamily,
        fontSize: `${baseFontPx}px`,
        lineHeight: lineHeightVal,
      }}
    >
      {isTwenty ? (
        <div className="grid min-h-full" style={{ gridTemplateColumns: `${Math.round(tpl.sideColumnRatio * 100)}% 1fr`, minHeight: `${pageHeightPx}px` }}>
          <div className="bg-sky-50 border-r border-sky-100" style={{ padding: `${paddingPx - 6}px ${Math.round(paddingPx * 0.65)}px` }}>
            <header className="mb-5">
              <h1 className="font-bold leading-tight" style={{ fontSize: '21px', color: accent }}>
                {cv.personal.fullName || 'Your Name'}
              </h1>
              {cv.personal.headline && (
                <div className="font-semibold text-slate-600 mt-1" style={{ fontSize: `${baseFontPx}px` }}>
                  {cv.personal.headline}
                </div>
              )}
              <div className="mt-2.5 space-y-0.5 text-slate-600 break-words" style={{ fontSize: `${baseFontPx - 1}px` }}>
                {contactItems.map((item, i) => (
                  <div key={i}>{renderLink(item, i)}</div>
                ))}
              </div>
            </header>
            {visible.filter((s) => s.column === 'side').map(renderSection)}
          </div>
          <div style={{ padding: `${paddingPx - 4}px ${paddingPx - 4}px` }}>
            {visible.filter((s) => s.column !== 'side').map(renderSection)}
          </div>
        </div>
      ) : (
        <>
          {/* Masthead */}
          {isLime ? (
            <header
              className="text-white mb-5"
              style={{
                backgroundColor: accent,
                marginLeft: `-${paddingPx}px`,
                marginRight: `-${paddingPx}px`,
                marginTop: `-${paddingPx}px`,
                padding: `${Math.round(paddingPx * 0.72)}px ${paddingPx}px`,
              }}
            >
              <h1 className="font-bold leading-tight" style={{ fontSize: '26px' }}>
                {cv.personal.fullName || 'Your Name'}
              </h1>
              {cv.personal.headline && (
                <div className="text-white/90 mt-0.5" style={{ fontSize: `${baseFontPx + 1.5}px` }}>
                  {cv.personal.headline}
                </div>
              )}
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-white/85" style={{ fontSize: `${baseFontPx - 0.9}px` }}>
                {contactItems.map((item, i) => (
                  <span key={i} className="inline-flex items-center gap-2">
                    {i > 0 && <span aria-hidden="true">·</span>}
                    {renderLink(item, i)}
                  </span>
                ))}
              </div>
            </header>
          ) : isModerncvFancy ? (
            <header
              className="bg-slate-100 border-b border-slate-200 mb-4"
              style={{
                marginLeft: `-${paddingPx}px`,
                marginRight: `-${paddingPx}px`,
                marginTop: `-${paddingPx}px`,
                padding: `${Math.round(paddingPx * 0.68)}px ${paddingPx}px`,
              }}
            >
              <h1 className="font-bold leading-tight" style={{ fontSize: '25px', color: accent }}>
                {cv.personal.fullName || 'Your Name'}
              </h1>
              {cv.personal.headline && (
                <div className="italic text-slate-600 mt-0.5" style={{ fontSize: `${baseFontPx + 1.2}px` }}>
                  {cv.personal.headline}
                </div>
              )}
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-600" style={{ fontSize: `${baseFontPx - 0.9}px` }}>
                {contactItems.map((item, i) => (
                  <span key={i} className="inline-flex items-center gap-2">
                    {i > 0 && <span aria-hidden="true">·</span>}
                    {renderLink(item, i)}
                  </span>
                ))}
              </div>
            </header>
          ) : isAlta || isSangmin || isLatexcvLeftHeader ? (
            <header className="pb-3 mb-4 border-b-2" style={{ borderColor: accent }}>
              <h1 className="font-bold leading-tight" style={{ fontSize: '26px', color: isAlta || isSangmin ? '#0f172a' : accent, fontFamily }}>
                {cv.personal.fullName || 'Your Name'}
              </h1>
              {cv.personal.headline && (
                <div className="font-semibold mt-0.5" style={{ color: isAlta || isSangmin ? accent : '#475569', fontSize: `${baseFontPx + 1.5}px` }}>
                  {cv.personal.headline}
                </div>
              )}
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-600" style={{ fontSize: `${baseFontPx - 0.8}px` }}>
                {contactItems.map((item, i) => (
                  <span key={i} className="inline-flex items-center gap-2">
                    {i > 0 && <span aria-hidden="true">·</span>}
                    {renderLink(item, i)}
                  </span>
                ))}
              </div>
            </header>
          ) : (isModerncv && (styleVariant === 'classic' || styleVariant === 'academic')) || isSb2nov ? (
            <header className="flex items-start justify-between gap-6 pb-3 mb-4 border-b border-slate-200">
              <div>
                <h1 className="font-bold leading-tight" style={{ fontSize: '25px', color: isSb2nov ? accent : '#0f172a', fontFamily }}>
                  {cv.personal.fullName || 'Your Name'}
                </h1>
                {cv.personal.headline && (
                  <div className="italic text-slate-600 mt-0.5" style={{ fontSize: `${baseFontPx + 1.2}px` }}>
                    {cv.personal.headline}
                  </div>
                )}
              </div>
              <div className="text-right text-slate-600 space-y-0.5" style={{ fontSize: `${baseFontPx - 0.9}px` }}>
                {contactItems.slice(0, 6).map((item, i) => (
                  <div key={i}>{renderLink(item, i)}</div>
                ))}
              </div>
            </header>
          ) : (
            <header
              className={`text-center mb-4 ${
                family === 'deedy' || isYaac || isModerncvBanking || (isModerncv && styleVariant === 'oldstyle')
                  ? 'pb-3 border-b'
                  : 'pb-1'
              }`}
              style={{
                borderColor:
                  isYaac || isModerncvBanking ? accent : '#cbd5e1',
              }}
            >
              <h1
                className="font-bold leading-tight"
                style={{
                  fontSize: isAwesome ? '28px' : '25px',
                  color: family === 'jakes' || isModerncvBanking || family === 'autocv' ? accent : '#0f172a',
                  fontFamily,
                  fontVariant:
                    family === 'jakes' || (isModerncv && styleVariant === 'oldstyle') ? 'small-caps' : 'normal',
                }}
              >
                {cv.personal.fullName || 'Your Name'}
              </h1>
              {cv.personal.headline && (
                <div
                  className={`mt-0.5 ${isAwesome ? 'font-semibold tracking-wider text-xs' : isModerncv ? 'italic' : 'text-slate-600'}`}
                  style={
                    isAwesome || isYaac || (isModerncv && styleVariant === 'casual')
                      ? { color: accent, fontSize: isAwesome ? undefined : `${baseFontPx + 0.8}px` }
                      : { fontSize: `${baseFontPx}px` }
                  }
                >
                  {isAwesome ? cv.personal.headline.toUpperCase() : cv.personal.headline}
                </div>
              )}
              {isModerncv && styleVariant === 'casual' && (
                <div className="h-[1.5px] my-2" style={{ backgroundColor: accent }} />
              )}
              <div
                className="mt-1 flex flex-wrap justify-center items-center gap-x-2 gap-y-0.5 text-slate-600"
                style={{ fontSize: `${baseFontPx - 0.9}px` }}
              >
                {contactItems.map((item, i) => (
                  <span key={i} className="inline-flex items-center gap-2">
                    {i > 0 && <span aria-hidden="true">|</span>}
                    {renderLink(item, i)}
                  </span>
                ))}
              </div>
            </header>
          )}

          {/* Body */}
          {tpl.layout === 'two-column' ? (
            <div
              className="grid gap-5"
              style={{
                gridTemplateColumns:
                  tpl.sideColumnPosition === 'left'
                    ? `${Math.round(tpl.sideColumnRatio * 100)}% 1fr`
                    : `1fr ${Math.round(tpl.sideColumnRatio * 100)}%`,
              }}
            >
              {tpl.sideColumnPosition === 'left' ? (
                <>
                  <div>{visible.filter((s) => s.column === 'side').map(renderSection)}</div>
                  <div>{visible.filter((s) => s.column !== 'side').map(renderSection)}</div>
                </>
              ) : (
                <>
                  <div>{visible.filter((s) => s.column !== 'side').map(renderSection)}</div>
                  <div>{visible.filter((s) => s.column === 'side').map(renderSection)}</div>
                </>
              )}
            </div>
          ) : (
            <div>{visible.map(renderSection)}</div>
          )}
        </>
      )}

      {/* Visual page break guides */}
      {Array.from({ length: pageBreakCount }).map((_, idx) => (
        <div
          key={idx}
          className="pointer-events-none absolute left-0 right-0 flex items-center"
          style={{ top: `${(idx + 1) * pageHeightPx}px` }}
          aria-hidden="true"
        >
          <div className="page-break-rule flex-1" />
          <span
            className={`px-2 py-0.5 text-[10px] font-medium border rounded mx-2 ${
              isResume
                ? 'text-red-700 bg-red-50 border-red-200'
                : 'text-stone-600 bg-stone-50 border-stone-200'
            }`}
          >
            Page {idx + 2}
          </span>
        </div>
      ))}
    </div>
  );
}
