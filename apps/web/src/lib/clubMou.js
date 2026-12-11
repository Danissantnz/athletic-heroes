import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export const MOU_VERSION = 'v1.0';

export const isNzClub = (club) => {
  const curr = String(club?.currency || 'nzd').toLowerCase();
  const loc = String(club?.country_city || '').toLowerCase();
  if (curr === 'nzd') return true;
  return /\b(nz|new zealand|auckland|wellington|christchurch|hamilton|tauranga|dunedin)\b/i.test(loc);
};

export const formatMouDate = (val) => {
  if (!val) return 'TBC';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const buildClubMouSections = (club, coachName, coachEmail) => {
  const nz = isNzClub(club);
  const currency = String(club?.currency || 'NZD').toUpperCase();
  const seats = Number(club?.committed_seats || 20);
  const rate = Number(club?.price_per_seat || 5);
  const subtotal = (seats * rate).toFixed(2);
  const totalInclGst = (seats * rate * 1.15).toFixed(2);
  const termName = club?.term_name || 'Current Term';
  const startLabel = formatMouDate(club?.term_start_date);
  const endLabel = formatMouDate(club?.term_end_date);
  const weeks = club?.term_weeks || 8;

  const taxSummary = nz
    ? `Estimated minimum term fee: $${subtotal} ${currency} + 15% NZ GST ($${totalInclGst} ${currency} incl. GST).`
    : `Estimated minimum term fee: $${subtotal} ${currency} (Zero-rated export supply — 0% NZ GST).`;

  const sections = [
    {
      heading: '1. Parties & Programme Summary',
      body: `This Partner Club Memorandum of Understanding ("Agreement") is entered into between SEED Tennis Limited (New Zealand, NZBN 9429048137638, GST # 131-868-669), operator of Athletic Heroes ("Provider"), and ${club?.name || 'Partner Club'} (${club?.country_city || 'Location on file'}), represented by ${coachName || 'Club Coach'} (${coachEmail || ''}) ("Partner Club"). This Agreement covers ${termName} running for ${weeks} weeks from ${startLabel} to ${endLabel}.`,
    },
    {
      heading: '2. Minimum Student Commitment & Invoicing',
      body: `Partner Club commits to a minimum of ${seats} student seats at $${rate.toFixed(2)} ${currency} per student for ${termName}. ${taxSummary} The agreed minimum seat commitment is payable in full regardless of how frequently individual enrolled students log into the app. If more than ${seats} students join using the Club Access Code, additional seats will be billed at the same per-student rate. Partner Club collects programme fees directly from parents/students, and Provider will issue one Stripe invoice approximately two (2) weeks after the term start date, payable within the due date stated on the invoice.`,
    },
    {
      heading: '3. Health, Safety & Injury Liability Waiver',
      body: `Athletic Heroes provides general junior athletic development, mobility, and strength & conditioning drills for educational and training purposes only. Provider is not a medical provider and does not supervise students in person. Partner Club and its coaches remain solely responsible for supervising all on-court and in-person activities, confirming participants are medically fit to exercise, adapting drills to each child's age and ability, and maintaining appropriate coach/club public liability insurance. To the fullest extent permitted by law, SEED Tennis Limited and its coaches/directors accept no liability for any injury, accident, loss, or claim arising from participation in Athletic Heroes exercises.`,
    },
    {
      heading: '4. Club Access Code & QR Poster Rules',
      body: `Upon signing this Agreement, Partner Club receives a unique Club Access Code and printable QR Poster for ${termName}. Access codes are strictly for enrolled students of Partner Club for the current term and must not be posted on public websites or shared with non-enrolled players. A fresh Club Access Code is issued for each renewed term to prevent unauthorized sharing.`,
    },
    {
      heading: '5. Intellectual Property & Co-Branded Certificates',
      body: `All Athletic Heroes software, exercise videos, training programmes, branding, and certificate templates remain the exclusive intellectual property of SEED Tennis Limited. During an active term, Partner Club is granted a non-exclusive licence to use the drills in squad sessions and print co-branded Athletic Heroes achievement certificates for its enrolled students.`,
    },
    {
      heading: '6. Student Privacy & Coach Portal Data',
      body: `Partner Club agrees to use student performance metrics, weekly logs, and assessment results visible in the Coach Portal strictly for coaching, encouraging, and recognising its own enrolled students, and never to sell or disclose student information to third parties.`,
    },
    {
      heading: '7. Term Expiry & Renewal',
      body: `Student club access automatically ends on ${endLabel} unless renewed for the following term. Provider will send a renewal reminder approximately 14 days before the term ends. There is no automatic roll-over billing — both parties confirm student numbers and dates before each new term begins.`,
    },
  ];

  const mouText = [
    `ATHLETIC HEROES — PARTNER CLUB MEMORANDUM OF UNDERSTANDING (${MOU_VERSION})`,
    `Club: ${club?.name || ''} | Term: ${termName} (${startLabel} – ${endLabel})`,
    `Minimum Seats: ${seats} | Rate: $${rate.toFixed(2)} ${currency}/student ${nz ? '+ 15% NZ GST' : '(0% export GST)'}`,
    '',
    ...sections.flatMap((s) => [s.heading, s.body, '']),
  ].join('\n');

  return { sections, mouText, isNz: nz, seats, rate, currency, subtotal, totalInclGst, startLabel, endLabel, termName, weeks };
};

// Sanitize non-WinAnsi characters so pdf-lib StandardFonts never throws
const sanitizePdfText = (str) =>
  String(str || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/\u00D7/g, 'x')
    .replace(/[^\x20-\x7E]/g, ' ');

const wrapLines = (text, font, size, maxWidth) => {
  const words = sanitizePdfText(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(test, size) <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
};

export const generateSignedMouPdf = async ({
  club,
  coachName,
  coachEmail,
  typedSignature,
  coachTitle,
  signedAtIso,
}) => {
  const info = buildClubMouSections(club, coachName, coachEmail);
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const margin = 48;
  const contentWidth = pageWidth - margin * 2;

  const magenta = rgb(0.925, 0, 0.549); // #EC008C
  const yellow = rgb(1, 0.87, 0); // #FFDE00
  const slate = rgb(0.118, 0.161, 0.231); // #1E293B
  const muted = rgb(0.39, 0.45, 0.54);
  const lightBg = rgb(0.973, 0.98, 0.988);
  const borderGray = rgb(0.88, 0.9, 0.94);

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight;

  const drawTopBars = (p) => {
    p.drawRectangle({ x: 0, y: pageHeight - 14, width: pageWidth, height: 14, color: magenta });
    p.drawRectangle({ x: 0, y: pageHeight - 19, width: pageWidth, height: 5, color: yellow });
  };

  const drawFooter = (p, pageNum) => {
    p.drawLine({
      start: { x: margin, y: 38 },
      end: { x: pageWidth - margin, y: 38 },
      thickness: 0.7,
      color: borderGray,
    });
    p.drawText(
      sanitizePdfText(`SEED Tennis Limited (New Zealand) | NZBN: 9429048137638 | GST #: 131-868-669 | athleticheroes.app   (Page ${pageNum})`),
      { x: margin, y: 24, size: 7.5, font: fontRegular, color: muted }
    );
  };

  let pageCount = 1;
  drawTopBars(page);
  drawFooter(page, pageCount);

  y = pageHeight - 54;
  page.drawText('ATHLETIC HEROES', { x: margin, y, size: 11, font: fontBold, color: magenta });
  y -= 20;
  page.drawText('Partner Club Memorandum of Understanding (MOU)', {
    x: margin,
    y,
    size: 16,
    font: fontBold,
    color: slate,
  });
  y -= 16;
  page.drawText(sanitizePdfText(`Agreement Version ${MOU_VERSION}  |  Executed Electronically`), {
    x: margin,
    y,
    size: 9,
    font: fontRegular,
    color: muted,
  });

  // Summary box
  y -= 18;
  const boxHeight = 76;
  page.drawRectangle({
    x: margin,
    y: y - boxHeight,
    width: contentWidth,
    height: boxHeight,
    color: lightBg,
    borderColor: borderGray,
    borderWidth: 1,
  });

  const col1X = margin + 12;
  const col2X = margin + contentWidth / 2 + 8;
  let boxY = y - 18;
  page.drawText(sanitizePdfText(`Partner Club: ${club?.name || ''}`), { x: col1X, y: boxY, size: 9.5, font: fontBold, color: slate });
  page.drawText(sanitizePdfText(`Term: ${info.termName} (${info.weeks} weeks)`), { x: col2X, y: boxY, size: 9.5, font: fontBold, color: slate });
  boxY -= 16;
  page.drawText(sanitizePdfText(`Representative: ${coachName || typedSignature}`), { x: col1X, y: boxY, size: 9, font: fontRegular, color: slate });
  page.drawText(sanitizePdfText(`Dates: ${info.startLabel} - ${info.endLabel}`), { x: col2X, y: boxY, size: 9, font: fontRegular, color: slate });
  boxY -= 16;
  page.drawText(sanitizePdfText(`Email: ${coachEmail || ''}`), { x: col1X, y: boxY, size: 9, font: fontRegular, color: slate });
  page.drawText(sanitizePdfText(`Minimum Seats: ${info.seats} students`), { x: col2X, y: boxY, size: 9, font: fontBold, color: magenta });
  boxY -= 16;
  page.drawText(sanitizePdfText(`Location: ${club?.country_city || 'On file'}`), { x: col1X, y: boxY, size: 9, font: fontRegular, color: slate });
  page.drawText(
    sanitizePdfText(`Agreed Rate: $${info.rate.toFixed(2)} ${info.currency}/student ${info.isNz ? '+ 15% GST' : '(0% export GST)'}`),
    { x: col2X, y: boxY, size: 9, font: fontBold, color: slate }
  );

  y -= boxHeight + 20;

  const ensureSpace = (neededHeight) => {
    if (y - neededHeight < 64) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      pageCount += 1;
      drawTopBars(page);
      drawFooter(page, pageCount);
      y = pageHeight - 54;
    }
  };

  for (const sec of info.sections) {
    const bodyLines = wrapLines(sec.body, fontRegular, 9.2, contentWidth);
    const sectionHeight = 16 + bodyLines.length * 13 + 10;
    ensureSpace(sectionHeight);

    page.drawText(sanitizePdfText(sec.heading), {
      x: margin,
      y,
      size: 10.5,
      font: fontBold,
      color: slate,
    });
    y -= 15;

    for (const line of bodyLines) {
      page.drawText(line, { x: margin, y, size: 9.2, font: fontRegular, color: slate });
      y -= 13;
    }
    y -= 8;
  }

  // Signature block
  ensureSpace(110);
  y -= 6;
  const sigBoxH = 92;
  page.drawRectangle({
    x: margin,
    y: y - sigBoxH,
    width: contentWidth,
    height: sigBoxH,
    color: lightBg,
    borderColor: magenta,
    borderWidth: 1.2,
  });

  const signedFormatted = new Date(signedAtIso || Date.now()).toUTCString();
  let sy = y - 18;
  page.drawText('ELECTRONIC ACCEPTANCE & EXECUTION', { x: margin + 12, y: sy, size: 9.5, font: fontBold, color: magenta });
  sy -= 18;
  page.drawText(sanitizePdfText(`Signed for Partner Club (${club?.name || ''}):  ${typedSignature}`), {
    x: margin + 12,
    y: sy,
    size: 10,
    font: fontBold,
    color: slate,
  });
  sy -= 15;
  page.drawText(sanitizePdfText(`Role / Title:  ${coachTitle || 'Head Coach / Club Representative'}   |   Email: ${coachEmail || ''}`), {
    x: margin + 12,
    y: sy,
    size: 8.8,
    font: fontRegular,
    color: slate,
  });
  sy -= 15;
  page.drawText(sanitizePdfText(`Signed For Provider:  Hugo Santos, Director - SEED Tennis Limited (Athletic Heroes)`), {
    x: margin + 12,
    y: sy,
    size: 8.8,
    font: fontRegular,
    color: slate,
  });
  sy -= 15;
  page.drawText(sanitizePdfText(`Timestamp (UTC):  ${signedFormatted}`), {
    x: margin + 12,
    y: sy,
    size: 8.5,
    font: fontRegular,
    color: muted,
  });

  const pdfBytes = await pdfDoc.save();
  let binary = '';
  for (let i = 0; i < pdfBytes.length; i += 1) {
    binary += String.fromCharCode(pdfBytes[i]);
  }
  const pdfBase64 = btoa(binary);

  return {
    pdfBase64,
    mouText: info.mouText,
    isNz: info.isNz,
  };
};
