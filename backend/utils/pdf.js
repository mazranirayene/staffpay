const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const FONT_REGULAR = path.join(__dirname, '..', 'assets', 'fonts', 'arial.ttf');
const FONT_BOLD = path.join(__dirname, '..', 'assets', 'fonts', 'arialbd.ttf');
const LOGO_PATH = path.join(__dirname, '..', 'assets', 'logo.png');

const hasCustomFonts = fs.existsSync(FONT_REGULAR) && fs.existsSync(FONT_BOLD);

const LABELS = {
  fr: {
    title: 'Rapport de paiement',
    generatedOn: 'Généré le',
    employee: 'Employé',
    job: 'Travail',
    period: 'Période',
    type: 'Type',
    auto: 'Automatique',
    manual: 'Manuel',
    dailySalary: 'Salaire journalier',
    worked: 'Travaillé',
    sick: 'Malade',
    absent: 'Absent',
    none: 'Non pointé',
    workedDays: 'Jours travaillés',
    sickDays: 'Jours malades',
    absentDays: 'Jours absents',
    unrecordedDays: 'Jours non pointés',
    total: 'Total',
    page: 'Page',
    ref: 'Réf.',
    phone: 'Téléphone',
    noteTitle: 'Note',
    note: 'Seuls les jours travaillés sont payés.',
    signature: "Signature de l'employeur",
    date: 'Date',
    day: 'Jour',
    status: 'Statut',
    amount: 'Montant',
    days: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
  },
  en: {
    title: 'Payment report',
    generatedOn: 'Generated on',
    employee: 'Employee',
    job: 'Job',
    period: 'Period',
    type: 'Type',
    auto: 'Automatic',
    manual: 'Manual',
    dailySalary: 'Daily salary',
    worked: 'Worked',
    sick: 'Sick',
    absent: 'Absent',
    none: 'Not recorded',
    workedDays: 'Worked days',
    sickDays: 'Sick days',
    absentDays: 'Absent days',
    unrecordedDays: 'Not recorded days',
    total: 'Total',
    page: 'Page',
    ref: 'Ref.',
    phone: 'Phone',
    noteTitle: 'Note',
    note: 'Only worked days are paid.',
    signature: 'Employer signature',
    date: 'Date',
    day: 'Day',
    status: 'Status',
    amount: 'Amount',
    days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  },
  ro: {
    title: 'Raport de plată',
    generatedOn: 'Generat la',
    employee: 'Angajat',
    job: 'Meserie',
    period: 'Perioadă',
    type: 'Tip',
    auto: 'Automat',
    manual: 'Manual',
    dailySalary: 'Salariu zilnic',
    worked: 'Lucrat',
    sick: 'Bolnav',
    absent: 'Absent',
    none: 'Neînregistrat',
    workedDays: 'Zile lucrate',
    sickDays: 'Zile de boală',
    absentDays: 'Zile absente',
    unrecordedDays: 'Zile neînregistrate',
    total: 'Total',
    page: 'Pagina',
    ref: 'Ref.',
    phone: 'Telefon',
    noteTitle: 'Notă',
    note: 'Sunt plătite doar zilele lucrate.',
    signature: 'Semnătura angajatorului',
    date: 'Data',
    day: 'Ziua',
    status: 'Status',
    amount: 'Sumă',
    days: ['duminică', 'luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă'],
  },
};

// Platform palette (frontend/src/styles.css, light theme)
const C = {
  dark: '#0b1220',
  primary: '#0d74c4',
  soft: '#e6f2fb',
  ink: '#0f172a',
  muted: '#64748b',
  line: '#cbd5e1',
  green: '#1a9e63',
  amber: '#b7791f',
  red: '#d43f45',
  slate: '#64748b',
  onDarkMuted: '#8ea0bd',
};

const moneyFmt = new Intl.NumberFormat('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function money(n) {
  return `${moneyFmt.format(Number(n) || 0)} RON`;
}

function formatDate(s) {
  const [y, m, d] = String(s).split('-');
  return `${d}.${m}.${y}`;
}

// Find the visible content box of a PNG logo (skip transparent and white pixels).
// Returns { width, height, x, y, w, h } in pixels, or null when the file cannot be read.
function logoContentBox(file) {
  try {
    const buf = fs.readFileSync(file);
    if (buf.length < 33 || buf.toString('ascii', 1, 4) !== 'PNG') return null;
    let p = 8;
    let width = 0;
    let height = 0;
    let bitDepth = 0;
    let colorType = 0;
    let interlace = 0;
    const idat = [];
    while (p + 8 <= buf.length) {
      const len = buf.readUInt32BE(p);
      const type = buf.toString('ascii', p + 4, p + 8);
      const data = buf.subarray(p + 8, p + 8 + len);
      if (type === 'IHDR') {
        width = data.readUInt32BE(0);
        height = data.readUInt32BE(4);
        bitDepth = data[8];
        colorType = data[9];
        interlace = data[12];
      } else if (type === 'IDAT') {
        idat.push(data);
      } else if (type === 'IEND') {
        break;
      }
      p += 12 + len;
    }
    if (!width || !height || bitDepth !== 8 || interlace !== 0 || (colorType !== 2 && colorType !== 6)) return null;
    const bpp = colorType === 6 ? 4 : 3;
    const raw = zlib.inflateSync(Buffer.concat(idat));
    const stride = width * bpp;
    if (raw.length < height * (stride + 1)) return null;
    const out = Buffer.alloc(height * stride);
    let pos = 0;
    for (let y = 0; y < height; y += 1) {
      const ft = raw[pos];
      pos += 1;
      for (let x = 0; x < stride; x += 1) {
        const cur = raw[pos];
        pos += 1;
        const a = x >= bpp ? out[y * stride + x - bpp] : 0;
        const b = y > 0 ? out[(y - 1) * stride + x] : 0;
        const c = x >= bpp && y > 0 ? out[(y - 1) * stride + x - bpp] : 0;
        let v = cur;
        if (ft === 1) v = cur + a;
        else if (ft === 2) v = cur + b;
        else if (ft === 3) v = cur + ((a + b) >> 1);
        else if (ft === 4) {
          const pp = a + b - c;
          const pa = Math.abs(pp - a);
          const pb = Math.abs(pp - b);
          const pc = Math.abs(pp - c);
          v = cur + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
        }
        out[y * stride + x] = v & 255;
      }
    }
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const i = y * stride + x * bpp;
        const r = out[i];
        const g = out[i + 1];
        const bl = out[i + 2];
        const a = bpp === 4 ? out[i + 3] : 255;
        if (a > 16 && (r < 245 || g < 245 || bl < 245)) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < 0) return null;
    return { width, height, x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
  } catch (e) {
    return null;
  }
}

function dayName(s, names) {
  const [y, m, d] = String(s).split('-').map(Number);
  return names[new Date(y, m - 1, d).getDay()];
}

function generatePdf(report, lang, stream) {
  const L = LABELS[lang] || LABELS.fr;
  const doc = new PDFDocument({ size: 'A4', margins: { top: 48, bottom: 0, left: 48, right: 48 }, bufferPages: true });

  if (hasCustomFonts) {
    doc.registerFont('SP-Regular', FONT_REGULAR);
    doc.registerFont('SP-Bold', FONT_BOLD);
  }
  const F = hasCustomFonts ? { r: 'SP-Regular', b: 'SP-Bold' } : { r: 'Helvetica', b: 'Helvetica-Bold' };

  doc.pipe(stream);

  const M = 48;
  const pageW = doc.page.width;
  const pageH = doc.page.height;
  const contentW = pageW - M * 2;
  const W = pageW;
  const hasLogo = fs.existsSync(LOGO_PATH);
  const periodText = `${formatDate(report.startDate)} - ${formatDate(report.endDate)}`;
  const typeLabel = report.type === 'auto' ? L.auto : L.manual;
  const refCode = report._id ? String(report._id).slice(-6).toUpperCase() : '';

  // ---------- Header: navy band with diagonal orange / beige stripes ----------
  const H = 112;
  const BAND_H = 14;
  const poly = (pts, color) => doc.polygon(...pts).fill(color);
  doc.rect(0, 0, W, H).fill(C.dark);
  poly([[0.61 * W, 0], [0.631 * W, 0], [0.451 * W, H], [0.43 * W, H]], C.soft);
  poly([[0.545 * W, 0], [0.61 * W, 0], [0.43 * W, H], [0.365 * W, H]], C.primary);
  poly([[0, H], [0.43 * W, H], [0.365 * W, H + BAND_H], [0, H + BAND_H]], C.primary);
  poly([[0.43 * W, H], [0.451 * W, H], [0.386 * W, H + BAND_H], [0.365 * W, H + BAND_H]], C.soft);

  // logo tile + brand
  const logoBox = 62;
  const logoX = M;
  const logoY = (H - logoBox) / 2;
  doc.roundedRect(logoX, logoY, logoBox, logoBox, 12).fill('#ffffff');
  if (hasLogo) {
    try {
      const crop = logoContentBox(LOGO_PATH);
      if (crop) {
        // Scale only the visible part of the logo to fill the tile, so the white margin stays small.
        const pad = 5;
        const box = logoBox - pad * 2;
        const scale = Math.min(box / crop.w, box / crop.h);
        const imgX = logoX + pad + (box - crop.w * scale) / 2 - crop.x * scale;
        const imgY = logoY + pad + (box - crop.h * scale) / 2 - crop.y * scale;
        doc.save();
        doc.roundedRect(logoX, logoY, logoBox, logoBox, 12).clip();
        doc.image(LOGO_PATH, imgX, imgY, { width: crop.width * scale, height: crop.height * scale });
        doc.restore();
      } else {
        doc.image(LOGO_PATH, logoX + 6, logoY + 6, { fit: [logoBox - 12, logoBox - 12], align: 'center', valign: 'center' });
      }
    } catch (e) {
      // ignore logo error
    }
  }
  const brandX = M + logoBox + 14;
  doc.font(F.b).fontSize(23).fillColor('#ffffff').text('StaffPay', brandX, 32, { lineBreak: false });
  doc
    .font(F.r)
    .fontSize(8.5)
    .fillColor(C.onDarkMuted)
    .text(`${L.generatedOn}: ${new Date(report.generatedAt || Date.now()).toLocaleDateString('ro-RO')}`, brandX, 64, {
      lineBreak: false,
    });

  // title + report reference (right)
  const titleText = L.title.toUpperCase();
  let titleSize = 15.5;
  doc.font(F.b).fontSize(titleSize);
  const maxTitleW = 0.4 * W;
  if (doc.widthOfString(titleText) > maxTitleW) {
    titleSize = Math.max(11.5, titleSize * (maxTitleW / doc.widthOfString(titleText)));
  }
  doc
    .font(F.b)
    .fontSize(titleSize)
    .fillColor(C.primary)
    .text(titleText, M, 35, { width: contentW, align: 'right', lineBreak: false, characterSpacing: 0.5 });
  if (refCode) {
    doc
      .font(F.b)
      .fontSize(8.2)
      .fillColor('#ffffff')
      .text(`${L.ref} : ${refCode}`, M, 61, { width: contentW, align: 'right', lineBreak: false, characterSpacing: 0.8 });
  }

  // ---------- Helpers ----------
  function chip(x, yPos, text) {
    const label = text.toUpperCase();
    doc.font(F.b).fontSize(7.6);
    const w = doc.widthOfString(label) + 14;
    doc.rect(x, yPos, w, 14).fill(C.dark);
    doc.font(F.b).fontSize(7.6).fillColor('#ffffff').text(label, x + 7, yPos + 3.6, { lineBreak: false, characterSpacing: 0.6 });
    doc.rect(x, yPos + 14, w, 2.4).fill(C.primary);
    return w;
  }

  // ---------- Employee / Period blocks ----------
  const leftColX = M;
  const rightColX = pageW - M - 200;
  let y = H + BAND_H + 20;

  chip(leftColX, y, L.employee);
  chip(rightColX, y, L.period);

  const infoTop = y + 23;
  const empInfo = report.employeeInfo && typeof report.employeeInfo === 'object' ? report.employeeInfo : {};
  const nameMaxW = rightColX - 24 - leftColX;

  doc
    .font(F.b)
    .fontSize(11)
    .fillColor(C.ink)
    .text(report.employeeName || '-', leftColX, infoTop, { width: nameMaxW, lineBreak: false, ellipsis: true });
  let leftEnd = infoTop + 16;
  const jobText = report.job || empInfo.job || '';
  if (jobText) {
    doc
      .font(F.r)
      .fontSize(8.4)
      .fillColor(C.muted)
      .text(`${L.job}: ${jobText}`, leftColX, leftEnd, { width: nameMaxW, lineBreak: false, ellipsis: true });
    leftEnd += 12;
  }
  if (empInfo.phone) {
    doc
      .font(F.r)
      .fontSize(8.4)
      .fillColor(C.muted)
      .text(`${L.phone}: ${empInfo.phone}`, leftColX, leftEnd, { width: nameMaxW, lineBreak: false, ellipsis: true });
    leftEnd += 12;
  }
  if (empInfo.email) {
    doc
      .font(F.r)
      .fontSize(8.4)
      .fillColor(C.muted)
      .text(`Email: ${empInfo.email}`, leftColX, leftEnd, { width: nameMaxW, lineBreak: false, ellipsis: true });
    leftEnd += 12;
  }

  doc.font(F.b).fontSize(11).fillColor(C.ink).text(periodText, rightColX, infoTop, { width: 200, lineBreak: false });
  let rightEnd = infoTop + 16;
  doc.font(F.r).fontSize(8.4).fillColor(C.muted).text(`${L.type}: ${typeLabel}`, rightColX, rightEnd, { lineBreak: false });
  rightEnd += 12;
  doc
    .font(F.r)
    .fontSize(8.4)
    .fillColor(C.muted)
    .text(`${L.dailySalary}: ${money(report.dailySalary)}`, rightColX, rightEnd, { width: 200, lineBreak: false });
  rightEnd += 12;

  // ---------- Details table (always on one page) ----------
  y = Math.max(leftEnd, rightEnd) + 12;

  const days = report.days || [];
  const count = days.length;
  // 1 column up to 15 days, 2 columns up to 32 days, 3 columns above
  const cols = count <= 15 ? 1 : count <= 32 ? 2 : 3;
  const compact = cols > 1;
  const dense = cols === 3;
  const rowsPerCol = Math.max(1, Math.ceil(count / cols));
  const colGap = compact ? 14 : 0;
  const colW = (contentW - colGap * (cols - 1)) / cols;
  const headH = compact ? 18 : 22;

  // Bottom area: summary lines + TOTAL bar + signature on the right, note on the left
  const sumLineH = 13.5;
  const totalH = 24;
  const sigBlockH = 22;
  const rightBlockH = sumLineH * 4 + 8 + totalH + 22 + sigBlockH;
  const blockBottom = pageH - 50;
  const blockTop = blockBottom - rightBlockH;
  const tableBottom = blockTop - 14;

  const rowsTop = y + headH + 2;
  const rowsAvail = Math.max(24, tableBottom - rowsTop);
  const rowH = Math.max(6, Math.min(compact ? 20 : 22, Math.floor(rowsAvail / rowsPerCol)));

  const colDate = M + 14;
  const colDay = M + 120;
  const colStatus = M + 262;
  const amountX = pageW - M - 14 - 110;

  const statusMeta = {
    worked: { label: L.worked, color: C.green },
    sick: { label: L.sick, color: C.amber },
    absent: { label: L.absent, color: C.red },
    none: { label: L.none, color: C.slate },
  };

  if (!compact) {
    // ---- Single column (15 days or less): date, weekday, status, amount ----
    doc.rect(M, y, contentW, headH).fill(C.primary);
    const hy = y + (headH - 8.7) / 2;
    doc.font(F.b).fontSize(7.6).fillColor('#ffffff');
    doc.text(L.date.toUpperCase(), colDate, hy, { lineBreak: false, characterSpacing: 0.6 });
    doc.text(L.day.toUpperCase(), colDay, hy, { lineBreak: false, characterSpacing: 0.6 });
    doc.text(L.status.toUpperCase(), colStatus, hy, { lineBreak: false, characterSpacing: 0.6 });
    doc.text(L.amount.toUpperCase(), amountX, hy, { width: 110, align: 'right', lineBreak: false, characterSpacing: 0.6 });
    [colDay - 12, colStatus - 12, amountX - 12].forEach((bx) => {
      doc.moveTo(bx + 3, y + 4).lineTo(bx - 3, y + headH - 4).lineWidth(1.6).strokeColor('#ffffff').stroke();
    });

    let ry = rowsTop;
    days.forEach((d) => {
      const key = d.status || 'none';
      const meta = statusMeta[key] || statusMeta.none;
      const ty = ry + (rowH - 10.4) / 2;

      doc.moveTo(M, ry + rowH).lineTo(pageW - M, ry + rowH).lineWidth(0.55).strokeColor(C.line).stroke();

      doc.font(F.r).fontSize(9).fillColor(C.ink).text(formatDate(d.date), colDate, ty, { lineBreak: false });
      doc.fillColor(C.muted).text(dayName(d.date, L.days), colDay, ty, { lineBreak: false });

      doc.circle(colStatus - 8, ry + rowH / 2, 2.4).fill(meta.color);
      doc.font(F.b).fontSize(8.6).fillColor(meta.color).text(meta.label, colStatus, ty + 0.3, { lineBreak: false });

      const amount = key === 'worked' ? money(report.dailySalary) : '-';
      doc.font(key === 'worked' ? F.b : F.r).fontSize(9).fillColor(key === 'worked' ? C.ink : C.muted);
      doc.text(amount, amountX, ty, { width: 110, align: 'right', lineBreak: false });

      ry += rowH;
    });
  } else {
    // ---- Compact columns: date, status, amount ----
    const fsDate = dense ? Math.min(6.8, rowH * 0.48) : Math.min(8.4, rowH * 0.5);
    const fsStatus = dense ? Math.min(6.2, rowH * 0.45) : Math.min(7.8, rowH * 0.45);
    const fsAmt = dense ? Math.min(6.6, rowH * 0.47) : Math.min(8.2, rowH * 0.48);
    const fsHead = dense ? 5.8 : 6.8;
    const amtW = dense ? 50 : 74;
    const dotR = dense ? Math.min(1.9, rowH * 0.16) : Math.min(2.4, rowH * 0.2);

    for (let c = 0; c < cols; c += 1) {
      const colX = M + c * (colW + colGap);
      const statusX = colX + (dense ? 43 : Math.round(colW * 0.33));
      const amtX = colX + colW - 8 - amtW;
      const headTextY = y + (headH - fsHead * 1.15) / 2;

      doc.rect(colX, y, colW, headH).fill(C.primary);
      doc.font(F.b).fontSize(fsHead).fillColor('#ffffff');
      doc.text(L.date.toUpperCase(), colX + 8, headTextY, { lineBreak: false, characterSpacing: 0.4 });
      doc.text(L.status.toUpperCase(), statusX + 6, headTextY, { lineBreak: false, characterSpacing: 0.4 });
      doc.text(L.amount.toUpperCase(), amtX, headTextY, { width: amtW, align: 'right', lineBreak: false, characterSpacing: 0.4 });
      [statusX - 3, amtX - 6].forEach((bx) => {
        doc.moveTo(bx + 2.5, y + 4).lineTo(bx - 2.5, y + headH - 4).lineWidth(1.3).strokeColor('#ffffff').stroke();
      });

      let ry = rowsTop;
      for (let r = 0; r < rowsPerCol; r += 1) {
        const idx = c * rowsPerCol + r;
        if (idx >= count) break;
        const d = days[idx];
        const key = d.status || 'none';
        const meta = statusMeta[key] || statusMeta.none;

        doc.moveTo(colX, ry + rowH).lineTo(colX + colW, ry + rowH).lineWidth(0.55).strokeColor(C.line).stroke();

        doc
          .font(F.r)
          .fontSize(fsDate)
          .fillColor(C.ink)
          .text(formatDate(d.date), colX + 8, ry + (rowH - fsDate * 1.15) / 2, { lineBreak: false });

        doc.circle(statusX + 3, ry + rowH / 2, dotR).fill(meta.color);
        doc
          .font(F.b)
          .fontSize(fsStatus)
          .fillColor(meta.color)
          .text(meta.label, statusX + 7, ry + (rowH - fsStatus * 1.15) / 2, { lineBreak: false });

        const amount = key === 'worked' ? money(report.dailySalary) : '-';
        doc.font(key === 'worked' ? F.b : F.r).fontSize(fsAmt).fillColor(key === 'worked' ? C.ink : C.muted);
        doc.text(amount, amtX, ry + (rowH - fsAmt * 1.15) / 2, { width: amtW, align: 'right', lineBreak: false });

        ry += rowH;
      }
    }
  }

  // ---------- Bottom: note (left) + summary totals (right) ----------
  chip(leftColX, blockTop, L.noteTitle);
  doc.font(F.r).fontSize(8.6).fillColor(C.ink).text(L.note, leftColX, blockTop + 24, { width: 250, lineBreak: true });

  const sumRows = [
    [L.workedDays, report.workedDays],
    [L.sickDays, report.sickDays],
    [L.absentDays, report.absentDays],
    [L.unrecordedDays, report.unrecordedDays],
  ];
  let sy = blockTop;
  sumRows.forEach(([label, value]) => {
    doc.font(F.r).fontSize(8.8).fillColor(C.ink).text(label, rightColX, sy, { lineBreak: false });
    doc.font(F.b).fontSize(8.8).fillColor(C.ink).text(String(value ?? 0), rightColX, sy, { width: 200, align: 'right', lineBreak: false });
    sy += sumLineH;
  });

  const tY = blockTop + sumLineH * 4 + 8;
  poly([[rightColX + 10, tY], [pageW - M, tY], [pageW - M, tY + totalH], [rightColX, tY + totalH]], C.primary);
  doc
    .font(F.b)
    .fontSize(9.6)
    .fillColor('#ffffff')
    .text(L.total.toUpperCase(), rightColX + 18, tY + (totalH - 11) / 2, { lineBreak: false, characterSpacing: 0.8 });
  doc
    .font(F.b)
    .fontSize(12)
    .fillColor('#ffffff')
    .text(money(report.totalSalary), rightColX, tY + (totalH - 13.8) / 2, { width: 192, align: 'right', lineBreak: false });

  const sY = tY + totalH + 22;
  const sigW = 150;
  const sigX = pageW - M - sigW;
  doc.moveTo(sigX, sY).lineTo(pageW - M, sY).lineWidth(0.8).strokeColor(C.ink).stroke();
  doc.font(F.r).fontSize(7.6).fillColor(C.muted).text(L.signature, sigX, sY + 6, { width: sigW, align: 'center', lineBreak: false });

  // ---------- Footer on every page ----------
  const range = doc.bufferedPageRange();
  const oldBottom = doc.page.margins.bottom;
  for (let i = range.start; i < range.start + range.count; i += 1) {
    doc.switchToPage(i);
    doc.page.margins.bottom = 0;

    const fy = pageH - 20;
    poly([[0, fy], [0.6 * pageW, fy], [0.56 * pageW, pageH], [0, pageH]], C.primary);
    poly([[0.6 * pageW, fy], [pageW, fy], [pageW, pageH], [0.56 * pageW, pageH]], C.dark);

    doc
      .font(F.r)
      .fontSize(7.6)
      .fillColor(C.muted)
      .text(`StaffPay  ·  ${L.title}`, M, pageH - 38, { lineBreak: false });
    doc
      .font(F.b)
      .fontSize(7.6)
      .fillColor(C.muted)
      .text(`${L.page} ${i + 1} / ${range.count}`, M, pageH - 38, { width: contentW, align: 'right', lineBreak: false });

    doc.page.margins.bottom = oldBottom;
  }

  doc.end();
}

module.exports = { generatePdf, LABELS };
