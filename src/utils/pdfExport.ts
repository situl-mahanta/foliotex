import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type RGB } from 'pdf-lib';
import type { CvDocument, CvEntry, CvSection } from '../types/cv';
import { TEMPLATE_MAP } from '../data/templates';
import { formatDisplayUrl } from './latexEscape';
import {
  authorMatchesHighlight,
  formatPublicationVenueText,
  groupPublicationsByType,
  normalizeOrcid,
} from './publications';

function hexToRgbColor(hex: string): RGB {
  const cleaned = (hex || '#111827').replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return rgb(0.07, 0.09, 0.15);
  return rgb(((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255);
}

/**
 * Replaces characters outside WinAnsi encoding so pdf-lib standard fonts never throw.
 */
function sanitizePdfText(input: string | undefined | null): string {
  if (!input) return '';
  return String(input)
    .replaceAll('--', '–')
    .replace(/[^\x20-\x7E\xA0-\xFF–—•·’‘“”…]/g, '')
    .replaceAll('–', '-')
    .replaceAll('—', '-')
    .replaceAll('’', "'")
    .replaceAll('‘', "'")
    .replaceAll('“', '"')
    .replaceAll('”', '"')
    .replaceAll('…', '...');
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const cleaned = sanitizePdfText(text).trim();
  if (!cleaned) return [];
  const words = cleaned.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generates a real vector PDF (selectable text, accurate template colors,
 * columns, tinted sidebars/banners, hairline rules, grouped publications with
 * highlighted author name, and multi-page flow) along with exact page count.
 */
export async function generateVectorPdfWithMeta(
  cv: CvDocument,
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const pdfDoc = await PDFDocument.create();
  const tpl = TEMPLATE_MAP[cv.templateId];
  const isA4 = cv.style.pageSize === 'a4';
  const pageWidth = isA4 ? 595.28 : 612;
  const pageHeight = isA4 ? 841.89 : 792;
  const margin =
    cv.style.marginScale === 'narrow' ? 28 : cv.style.compact ? 34 : 44;
  const spacingMult =
    cv.style.spacingScale === 'ultra-tight'
      ? 1.15
      : cv.style.spacingScale === 'tight' || cv.style.compact
        ? 1.24
        : 1.34;
  const accent = hexToRgbColor(cv.style.accentColor);
  const ink = rgb(0.08, 0.09, 0.12);
  const muted = rgb(0.32, 0.36, 0.42);
  const ruleGray = rgb(0.8, 0.84, 0.88);
  const softTint = rgb(0.95, 0.96, 0.98);
  const white = rgb(1, 1, 1);

  const isModerncv = tpl.family === 'moderncv';
  const isModerncvBanking = isModerncv && tpl.styleVariant === 'banking';
  const isModerncvFancy = isModerncv && tpl.styleVariant === 'fancy';
  const isModerncvSplit = isModerncv && !isModerncvBanking;
  const isAwesome = tpl.family === 'awesome' || tpl.family === 'awesome-phd';
  const isAwesomePhd = tpl.family === 'awesome-phd';
  const isSangmin = tpl.family === 'academic-sangmin';
  const isHanyixu = tpl.family === 'academic-hanyixu';
  const isAlta = tpl.family === 'altacv';
  const isYaac = tpl.family === 'yaac';
  const isLime = tpl.family === 'limecv';
  const isTwenty = tpl.family === 'twentyseconds';
  const isSb2nov = tpl.family === 'sb2nov';
  const isLatexcvLeftHeader = tpl.family === 'latexcv' && tpl.styleVariant !== 'classic';

  const useSerif = cv.style.font !== 'sans';
  const regularFont = await pdfDoc.embedFont(
    useSerif ? StandardFonts.TimesRoman : StandardFonts.Helvetica,
  );
  const boldFont = await pdfDoc.embedFont(
    useSerif ? StandardFonts.TimesRomanBold : StandardFonts.HelveticaBold,
  );
  const italicFont = await pdfDoc.embedFont(
    useSerif ? StandardFonts.TimesRomanItalic : StandardFonts.HelveticaOblique,
  );

  const baseSize = cv.style.fontSizePt - 0.5;
  const lineHeight = baseSize * spacingMult;

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  const contentWidth = pageWidth - margin * 2;
  let y = pageHeight - margin;

  const ensureSpace = (needed: number) => {
    if (y - needed < margin) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
  };

  // Contact parts
  const contactParts: string[] = [];
  if (cv.personal.phone) contactParts.push(cv.personal.phone);
  if (cv.personal.email) contactParts.push(cv.personal.email);
  if (cv.personal.location) contactParts.push(cv.personal.location);
  if (cv.personal.orcid?.trim()) contactParts.push(`ORCID: ${normalizeOrcid(cv.personal.orcid)}`);
  if (cv.personal.googleScholar?.trim()) contactParts.push('Google Scholar');
  if (cv.personal.website) contactParts.push(formatDisplayUrl(cv.personal.website));
  if (cv.personal.linkedin) contactParts.push(formatDisplayUrl(cv.personal.linkedin));
  if (cv.personal.github) contactParts.push(formatDisplayUrl(cv.personal.github));
  cv.personal.customLinks.forEach((l) => {
    if (l.url) contactParts.push(l.label || formatDisplayUrl(l.url));
  });

  const nameText = sanitizePdfText(cv.personal.fullName || 'Your Name');
  const headlineText = sanitizePdfText(cv.personal.headline || '');
  const contactText = sanitizePdfText(contactParts.join('  |  '));

  // Draw tinted left sidebar background for Twenty Seconds CV on page 1
  if (isTwenty) {
    const gap = 18;
    const sideW = (contentWidth - gap) * tpl.sideColumnRatio;
    page.drawRectangle({
      x: margin - 8,
      y: margin - 8,
      width: sideW + 16,
      height: pageHeight - margin * 2 + 16,
      color: softTint,
    });
  }

  // Draw Template Header
  if (isTwenty) {
    // Header rendered inside left column below
  } else if (isLime) {
    const bannerH = headlineText ? 68 : 54;
    page.drawRectangle({
      x: margin,
      y: y - bannerH,
      width: contentWidth,
      height: bannerH,
      color: accent,
    });
    page.drawText(nameText, { x: margin + 16, y: y - 26, size: 22, font: boldFont, color: white });
    if (headlineText) {
      page.drawText(headlineText, { x: margin + 16, y: y - 41, size: 10.5, font: regularFont, color: white });
    }
    const cLines = wrapText(contactText, regularFont, 7.8, contentWidth - 32);
    if (cLines[0]) {
      page.drawText(cLines[0], { x: margin + 16, y: y - (headlineText ? 55 : 41), size: 7.8, font: regularFont, color: white });
    }
    y -= bannerH + 14;
  } else if (isModerncvFancy) {
    const boxH = headlineText ? 66 : 52;
    page.drawRectangle({
      x: margin,
      y: y - boxH,
      width: contentWidth,
      height: boxH,
      color: softTint,
    });
    page.drawText(nameText, { x: margin + 14, y: y - 24, size: 21, font: boldFont, color: accent });
    if (headlineText) {
      page.drawText(headlineText, { x: margin + 14, y: y - 38, size: 10, font: italicFont, color: muted });
    }
    const cLines = wrapText(contactText, regularFont, 7.8, contentWidth - 28);
    if (cLines[0]) {
      page.drawText(cLines[0], { x: margin + 14, y: y - 52, size: 7.8, font: regularFont, color: muted });
    }
    y -= boxH + 12;
  } else if (isAlta || isLatexcvLeftHeader || isSangmin) {
    page.drawText(nameText, { x: margin, y: y - 22, size: 22, font: boldFont, color: isAlta || isSangmin ? ink : accent });
    y -= 28;
    if (headlineText) {
      page.drawText(headlineText, { x: margin, y: y - 10, size: 11, font: boldFont, color: isAlta || isSangmin ? accent : muted });
      y -= 16;
    }
    for (const line of wrapText(contactText, regularFont, 8, contentWidth)) {
      page.drawText(line, { x: margin, y: y - 8, size: 8, font: regularFont, color: muted });
      y -= 11;
    }
    y -= 6;
    page.drawLine({ start: { x: margin, y }, end: { x: pageWidth - margin, y }, thickness: 1.4, color: accent });
    y -= 14;
  } else if ((isModerncv && (tpl.styleVariant === 'classic' || tpl.styleVariant === 'academic')) || isSb2nov) {
    page.drawText(nameText, { x: margin, y: y - 20, size: 20, font: boldFont, color: isSb2nov ? accent : ink });
    if (headlineText) {
      page.drawText(headlineText, { x: margin, y: y - 34, size: 10, font: italicFont, color: muted });
    }
    const rightLines = contactParts.slice(0, 4).map((p) => sanitizePdfText(p));
    rightLines.forEach((ln, idx) => {
      const w = regularFont.widthOfTextAtSize(ln, 8);
      page.drawText(ln, {
        x: pageWidth - margin - w,
        y: y - 10 - idx * 10.5,
        size: 8,
        font: regularFont,
        color: muted,
      });
    });
    y -= Math.max(44, rightLines.length * 11 + 10);
    page.drawLine({ start: { x: margin, y }, end: { x: pageWidth - margin, y }, thickness: 0.75, color: ruleGray });
    y -= 12;
  } else {
    // Centered masthead
    const nameSize = isAwesome ? 23 : isHanyixu ? 20 : 21;
    const nameW = boldFont.widthOfTextAtSize(nameText, nameSize);
    page.drawText(nameText, {
      x: Math.max(margin, (pageWidth - nameW) / 2),
      y: y - nameSize + 2,
      size: nameSize,
      font: boldFont,
      color: tpl.family === 'jakes' || isModerncvBanking || tpl.family === 'autocv' || isHanyixu ? accent : ink,
    });
    y -= nameSize + 4;
    if (headlineText) {
      const hlText = isAwesome ? headlineText.toUpperCase() : headlineText;
      const hlFont = isAwesome ? boldFont : isModerncv || isHanyixu ? italicFont : regularFont;
      const hlW = hlFont.widthOfTextAtSize(hlText, 9);
      page.drawText(hlText, {
        x: Math.max(margin, (pageWidth - hlW) / 2),
        y: y - 7,
        size: 9,
        font: hlFont,
        color: isAwesome || isYaac || (isModerncv && tpl.styleVariant === 'casual') ? accent : muted,
      });
      y -= 13;
    }
    for (const line of wrapText(contactText, regularFont, 8, contentWidth)) {
      const lw = regularFont.widthOfTextAtSize(line, 8);
      page.drawText(line, {
        x: Math.max(margin, (pageWidth - lw) / 2),
        y: y - 7,
        size: 8,
        font: regularFont,
        color: muted,
      });
      y -= 11;
    }
    y -= 4;
    if (tpl.family === 'deedy' || isYaac || isModerncv || isAwesomePhd) {
      page.drawLine({
        start: { x: margin, y },
        end: { x: pageWidth - margin, y },
        thickness: isYaac || isModerncvBanking || isAwesomePhd ? 1.0 : 0.7,
        color: tpl.family === 'deedy' ? ruleGray : accent,
      });
      y -= 10;
    }
  }

  const drawSectionHeading = (targetPage: PDFPage, title: string, x: number, width: number, topY: number): number => {
    const keepCase = isModerncvSplit || isAwesome || isYaac || isTwenty;
    const label = sanitizePdfText(keepCase ? title : title.toUpperCase());

    if (isModerncvFancy) {
      targetPage.drawRectangle({ x, y: topY - 15, width, height: 15, color: softTint });
      targetPage.drawText(label, { x: x + 6, y: topY - 11, size: 10.5, font: boldFont, color: accent });
      return topY - 21;
    }
    if (isModerncvSplit) {
      targetPage.drawLine({
        start: { x, y: topY - 6 },
        end: { x: x + width * 0.16, y: topY - 6 },
        thickness: 2.2,
        color: accent,
      });
      targetPage.drawText(label, { x: x + width * 0.19, y: topY - 10, size: 11, font: boldFont, color: accent });
      return topY - 18;
    }

    targetPage.drawText(label, {
      x,
      y: topY - 10,
      size: 10.2,
      font: boldFont,
      color: isAlta ? ink : accent,
    });
    const lineY = topY - 13.5;
    if (isAwesome || isYaac) {
      const tw = boldFont.widthOfTextAtSize(label, 10.2);
      targetPage.drawLine({
        start: { x: x + tw + 6, y: lineY + 4 },
        end: { x: x + width, y: lineY + 4 },
        thickness: 0.65,
        color: isYaac ? accent : ruleGray,
      });
    } else {
      targetPage.drawLine({
        start: { x, y: lineY },
        end: { x: x + width, y: lineY },
        thickness: isAlta || isLime || isSangmin ? 1.15 : 0.7,
        color: accent,
      });
    }
    return topY - 20;
  };

  const renderSectionToColumn = (
    sec: CvSection,
    x: number,
    width: number,
    startY: number,
    allowPageBreak: boolean,
  ): number => {
    let cy = startY;
    const checkBreak = (needed: number) => {
      if (allowPageBreak && cy - needed < margin) {
        page = pdfDoc.addPage([pageWidth, pageHeight]);
        cy = pageHeight - margin;
      }
    };

    checkBreak(38);
    cy = drawSectionHeading(page, sec.title, x, width, cy);

    const innerX = isModerncvSplit ? x + width * 0.19 : x;
    const innerW = isModerncvSplit ? width * 0.81 : width;

    if ((sec.type === 'summary' || sec.type === 'research-interests') && sec.text?.trim()) {
      const lines = wrapText(sec.text, regularFont, baseSize, innerW);
      for (const ln of lines) {
        checkBreak(lineHeight);
        page.drawText(ln, { x: innerX, y: cy - baseSize, size: baseSize, font: regularFont, color: ink });
        cy -= lineHeight;
      }
      return cy - 7;
    }

    if (sec.type === 'publications' && (cv.publications?.length ?? 0) > 0) {
      const highlightName = cv.highlightAuthorName?.trim() || cv.personal.fullName || '';
      const groups = groupPublicationsByType(cv.publications ?? []);
      const pubSize = baseSize - 0.5;
      const pubLH = lineHeight - 0.8;

      for (const group of groups) {
        checkBreak(24);
        page.drawText(sanitizePdfText(group.label), {
          x: innerX,
          y: cy - pubSize,
          size: pubSize + 0.1,
          font: boldFont,
          color: accent,
        });
        cy -= pubLH + 1;

        group.items.forEach((pub, idx) => {
          const authorDisplay = pub.authors
            .map((a) => (authorMatchesHighlight(a, highlightName) ? `*${a}*` : a))
            .join(', ');
          const venueStr = formatPublicationVenueText(pub);
          const lineParts = [
            `${idx + 1}.`,
            authorDisplay ? `${authorDisplay}.` : '',
            `"${pub.title}."`,
            venueStr ? `${venueStr},` : '',
            `${pub.year}.`,
            pub.doi ? `doi:${pub.doi}` : '',
          ]
            .filter(Boolean)
            .join(' ');
          const wrapped = wrapText(lineParts.replaceAll('*', ''), regularFont, pubSize, innerW - 10);
          wrapped.forEach((ln, li) => {
            checkBreak(pubLH);
            page.drawText(ln, {
              x: innerX + (li === 0 ? 0 : 10),
              y: cy - pubSize,
              size: pubSize,
              font: regularFont,
              color: ink,
            });
            cy -= pubLH;
          });
          cy -= 2;
        });
        cy -= 4;
      }
      return cy - 4;
    }

    if (sec.skillGroups && sec.skillGroups.length > 0) {
      for (const grp of sec.skillGroups) {
        const line = `${grp.category}: ${grp.items}`;
        const lines = wrapText(line, regularFont, baseSize - 0.3, innerW);
        lines.forEach((ln, idx) => {
          checkBreak(lineHeight);
          if (idx === 0 && grp.category.trim()) {
            const cat = sanitizePdfText(`${grp.category}: `);
            const catW = boldFont.widthOfTextAtSize(cat, baseSize - 0.3);
            if (catW < innerW * 0.75) {
              page.drawText(cat, { x: innerX, y: cy - baseSize + 0.5, size: baseSize - 0.3, font: boldFont, color: ink });
              const rest = ln.slice(cat.length);
              page.drawText(rest, { x: innerX + catW, y: cy - baseSize + 0.5, size: baseSize - 0.3, font: regularFont, color: ink });
            } else {
              page.drawText(ln, { x: innerX, y: cy - baseSize + 0.5, size: baseSize - 0.3, font: regularFont, color: ink });
            }
          } else {
            page.drawText(ln, { x: innerX, y: cy - baseSize + 0.5, size: baseSize - 0.3, font: regularFont, color: ink });
          }
          cy -= lineHeight - 1;
        });
        cy -= 2;
      }
      return cy - 5;
    }

    const drawEntry = (entry: CvEntry) => {
      checkBreak(28);
      const dateStr = entry.showDate && entry.date ? sanitizePdfText(entry.date) : '';
      const locStr = entry.showLocation && entry.location ? sanitizePdfText(entry.location) : '';
      const titleStr = sanitizePdfText(entry.title);
      const subStr = sanitizePdfText(entry.subtitle);

      if (isModerncvSplit && dateStr) {
        const dateLines = wrapText(dateStr, regularFont, baseSize - 0.8, width * 0.16);
        dateLines.forEach((dl, i) => {
          const dw = regularFont.widthOfTextAtSize(dl, baseSize - 0.8);
          page.drawText(dl, {
            x: x + width * 0.16 - dw,
            y: cy - baseSize - i * 10,
            size: baseSize - 0.8,
            font: regularFont,
            color: muted,
          });
        });
      }

      const rightDateW = !isModerncvSplit && dateStr ? regularFont.widthOfTextAtSize(dateStr, baseSize - 0.6) : 0;
      const titleLines = wrapText(titleStr, boldFont, baseSize + 0.2, innerW - rightDateW - 8);
      if (titleLines[0]) {
        page.drawText(titleLines[0], { x: innerX, y: cy - baseSize, size: baseSize + 0.2, font: boldFont, color: ink });
      }
      if (!isModerncvSplit && dateStr) {
        page.drawText(dateStr, {
          x: innerX + innerW - rightDateW,
          y: cy - baseSize,
          size: baseSize - 0.6,
          font: regularFont,
          color: isAlta || isYaac || isLime || isTwenty || isSangmin ? accent : muted,
        });
      }
      cy -= lineHeight;

      if (subStr || locStr) {
        const locW = locStr ? italicFont.widthOfTextAtSize(locStr, baseSize - 0.6) : 0;
        const subLines = wrapText(subStr, italicFont, baseSize - 0.5, innerW - locW - 8);
        if (subLines[0]) {
          page.drawText(subLines[0], {
            x: innerX,
            y: cy - baseSize + 1,
            size: baseSize - 0.5,
            font: italicFont,
            color: isAwesome ? accent : muted,
          });
        }
        if (locStr) {
          page.drawText(locStr, {
            x: innerX + innerW - locW,
            y: cy - baseSize + 1,
            size: baseSize - 0.6,
            font: italicFont,
            color: muted,
          });
        }
        cy -= lineHeight - 1;
      }

      if (entry.showLink && entry.link) {
        const linkText = sanitizePdfText(entry.linkLabel || formatDisplayUrl(entry.link));
        page.drawText(linkText, { x: innerX, y: cy - baseSize + 2, size: baseSize - 1, font: regularFont, color: accent });
        cy -= lineHeight - 2;
      }

      if (entry.description?.trim()) {
        for (const ln of wrapText(entry.description, italicFont, baseSize - 0.5, innerW)) {
          checkBreak(lineHeight);
          page.drawText(ln, { x: innerX, y: cy - baseSize + 1, size: baseSize - 0.5, font: italicFont, color: muted });
          cy -= lineHeight - 1;
        }
      }

      for (const b of entry.bullets) {
        if (!b.text.trim()) continue;
        const bLines = wrapText(b.text, regularFont, baseSize - 0.4, innerW - 11);
        bLines.forEach((ln, idx) => {
          checkBreak(lineHeight - 1);
          if (idx === 0) {
            page.drawText('-', { x: innerX + 3, y: cy - baseSize + 1, size: baseSize - 0.4, font: boldFont, color: accent });
          }
          page.drawText(ln, { x: innerX + 11, y: cy - baseSize + 1, size: baseSize - 0.4, font: regularFont, color: ink });
          cy -= lineHeight - 1.2;
        });
      }
      cy -= cv.style.spacingScale === 'ultra-tight' ? 2.5 : 4;
    };

    sec.entries.forEach(drawEntry);
    return cy - (cv.style.spacingScale === 'ultra-tight' ? 3 : 5);
  };

  const visible = cv.sections.filter((s) => s.visible);

  if (tpl.layout === 'two-column') {
    const gap = 18;
    const sideW = (contentWidth - gap) * tpl.sideColumnRatio;
    const mainW = contentWidth - gap - sideW;
    const leftSide = tpl.sideColumnPosition === 'left';
    const sideX = leftSide ? margin : margin + mainW + gap;
    const mainX = leftSide ? margin + sideW + gap : margin;

    let sideY = y;
    let mainY = y;

    if (isTwenty) {
      for (const line of wrapText(nameText, boldFont, 16, sideW)) {
        page.drawText(line, { x: sideX, y: sideY - 15, size: 16, font: boldFont, color: accent });
        sideY -= 19;
      }
      if (headlineText) {
        for (const line of wrapText(headlineText, boldFont, 8.2, sideW)) {
          page.drawText(line, { x: sideX, y: sideY - 8, size: 8.2, font: boldFont, color: muted });
          sideY -= 11;
        }
      }
      sideY -= 4;
      for (const cp of contactParts) {
        for (const line of wrapText(cp, regularFont, 7.6, sideW)) {
          page.drawText(line, { x: sideX, y: sideY - 7, size: 7.6, font: regularFont, color: muted });
          sideY -= 9.5;
        }
      }
      sideY -= 10;
    }

    for (const sec of visible.filter((s) => s.column === 'side')) {
      sideY = renderSectionToColumn(sec, sideX, sideW, sideY, false);
    }
    for (const sec of visible.filter((s) => s.column !== 'side')) {
      mainY = renderSectionToColumn(sec, mainX, mainW, mainY, false);
    }
  } else {
    for (const sec of visible) {
      y = renderSectionToColumn(sec, margin, contentWidth, y, true);
      ensureSpace(12);
    }
  }

  const bytes = await pdfDoc.save();
  return { bytes, pageCount: pdfDoc.getPageCount() };
}

export async function generateVectorPdfBytes(cv: CvDocument): Promise<Uint8Array> {
  const { bytes } = await generateVectorPdfWithMeta(cv);
  return bytes;
}
