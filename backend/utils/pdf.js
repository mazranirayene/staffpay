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
    thanks: 'Merci pour votre confiance !',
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
    thanks: 'Thank you for your business!',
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
    thanks: 'Vă mulțumim pentru încredere!',
    date: 'Data',
    day: 'Ziua',
    status: 'Status',
    amount: 'Sumă',
    days: ['duminică', 'luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă'],
  },
};

// Warm palette from the reference design (orange / amber banner, cream page, white sheet).
const C = {
  page: '#fdfcf9',
  ink: '#2b313a',
  muted: '#7c8593',
  line: '#e8e4dc',
  amber: '#f6b747',
  amberSoft: '#fbe7ba',
  orange: '#ef8b2c',
  red: '#bf4027',
  orangeText: '#d97a1f',
  cream: '#fdf6e9',
  green: '#1a9e63',
  amberStatus: '#b7791f',
  redStatus: '#d43f45',
  slate: '#64748b',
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

  // ---------- Page background ----------
  doc.rect(0, 0, W, pageH).fill(C.page);

  // ---------- Header: brand on the left, orange capsule banner on the right ----------
  const bannerH = 58;
  const bannerY = 22;
  const bannerX = W * 0.5;
  const bannerGrad = doc.linearGradient(bannerX, 0, W, 0).stop(0, C.amber).stop(0.55, C.orange).stop(1, C.red);
  // The capsule is wider than the page so its right end stays square at the page edge.
  doc.roundedRect(bannerX, bannerY, W - bannerX + bannerH, bannerH, bannerH / 2).fill(bannerGrad);

  const logoBox = 54;
  const logoX = M;
  const logoY = 30;
  if (hasLogo) {
    try {
      const crop = logoContentBox(LOGO_PATH);
      if (crop) {
        // Scale only the visible part of the logo so it fills the box without a large white margin.
        const scale = Math.min(logoBox / crop.w, logoBox / crop.h);
        const imgX = logoX + (logoBox - crop.w * scale) / 2 - crop.x * scale;
        const imgY = logoY + (logoBox - crop.h * scale) / 2 - crop.y * scale;
        doc.save();
        doc.roundedRect(logoX, logoY, logoBox, logoBox, 12).clip();
        doc.image(LOGO_PATH, imgX, imgY, { width: crop.width * scale, height: crop.height * scale });
        doc.restore();
      } else {
        doc.image(LOGO_PATH, logoX, logoY, { fit: [logoBox, logoBox], align: 'center', valign: 'center' });
      }
    } catch (e) {
      // ignore logo error
    }
  }
  const brandX = M + logoBox + 14;
  doc.font(F.b).fontSize(23).fillColor(C.ink).text('StaffPay', brandX, 34, { lineBreak: false });
  doc
    .font(F.r)
    .fontSize(8.5)
    .fillColor(C.muted)
    .text(`${L.generatedOn}: ${new Date(report.generatedAt || Date.now()).toLocaleDateString('ro-RO')}`, brandX, 64, {
      lineBreak: false,
    });

  // Report title and reference inside the capsule banner
  const titleText = L.title.toUpperCase();
  const titleMaxW = W - bannerX - 40;
  let titleSize = 16;
  doc.font(F.b).fontSize(titleSize);
  if (doc.widthOfString(titleText) > titleMaxW) {
    titleSize = Math.max(11, titleSize * (titleMaxW / doc.widthOfString(titleText)));
  }
  doc
    .font(F.b)
    .fontSize(titleSize)
    .fillColor('#fff0e3')
    .text(titleText, bannerX + 20, bannerY + (refCode ? 13 : 21), {
      width: titleMaxW,
      align: 'right',
      lineBreak: false,
      characterSpacing: 0.6,
    });
  if (refCode) {
    doc
      .font(F.b)
      .fontSize(8)
      .fillColor('#ffe0cc')
      .text(`${L.ref} : ${refCode}`, bannerX + 20, bannerY + 36, {
        width: titleMaxW,
        align: 'right',
        lineBreak: false,
        characterSpacing: 0.8,
      });
  }

  // ---------- Helpers ----------
  function sectionLabel(text, x, yy, width, align) {
    doc
      .font(F.b)
      .fontSize(8)
      .fillColor(C.orangeText)
      .text(text.toUpperCase(), x, yy, { width, align, lineBreak: false, characterSpacing: 0.7 });
  }

  // ---------- Employee / Period blocks ----------
  const leftColX = M;
  const rightColX = pageW - M - 210;
  let y = 104;

  sectionLabel(L.employee, leftColX, y, 260, 'left');
  sectionLabel(L.period, rightColX, y, 210, 'right');

  const infoTop = y + 16;
  const empInfo = report.employeeInfo && typeof report.employeeInfo === 'object' ? report.employeeInfo : {};
  const nameMaxW = rightColX - 24 - leftColX;

  doc
    .font(F.b)
    .fontSize(13)
    .fillColor(C.ink)
    .text(report.employeeName || '-', leftColX, infoTop, { width: nameMaxW, lineBreak: false, ellipsis: true });
  let leftEnd = infoTop + 19;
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

  doc
    .font(F.b)
    .fontSize(12)
    .fillColor(C.ink)
    .text(periodText, rightColX, infoTop, { width: 210, align: 'right', lineBreak: false });
  let rightEnd = infoTop + 18;
  doc
    .font(F.r)
    .fontSize(8.4)
    .fillColor(C.muted)
    .text(`${L.type}: ${typeLabel}`, rightColX, rightEnd, { width: 210, align: 'right', lineBreak: false });
  rightEnd += 12;
  doc
    .font(F.r)
    .fontSize(8.4)
    .fillColor(C.muted)
    .text(`${L.dailySalary}: ${money(report.dailySalary)}`, rightColX, rightEnd, { width: 210, align: 'right', lineBreak: false });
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
  const headH = compact ? 17 : 20;

  // Bottom area: note on the left, summary lines + TOTAL pill + signature on the right
  const sumLineH = 14;
  const totalH = 26;
  const sigGap = 26;
  const sigBlockH = 20;
  const rightBlockH = sumLineH * 4 + 10 + totalH + sigGap + sigBlockH;
  const blockBottom = pageH - 44;
  const blockTop = blockBottom - rightBlockH;
  const tableBottom = blockTop - 16;

  const rowsTop = y + headH + 4;
  const rowsAvail = Math.max(24, tableBottom - rowsTop);
  const rowH = Math.max(6, Math.min(compact ? 20 : 32, Math.floor(rowsAvail / rowsPerCol)));

  const colDate = M + 16;
  const colDay = M + 120;
  const colStatus = M + 262;
  const amountX = pageW - M - 16 - 110;

  const statusMeta = {
    worked: { label: L.worked, color: C.green },
    sick: { label: L.sick, color: C.amberStatus },
    absent: { label: L.absent, color: C.redStatus },
    none: { label: L.none, color: C.slate },
  };

  if (!compact) {
    // ---- Single column (15 days or less): date, weekday, status, amount ----
    const headGrad = doc.linearGradient(M, 0, M + contentW, 0).stop(0, C.orange).stop(1, C.amber);
    doc.roundedRect(M, y, contentW, headH, headH / 2).fill(headGrad);
    const hy = y + (headH - 8.7) / 2;
    doc.font(F.b).fontSize(7.6).fillColor('#ffffff');
    doc.text(L.date.toUpperCase(), colDate, hy, { lineBreak: false, characterSpacing: 0.6 });
    doc.text(L.day.toUpperCase(), colDay, hy, { lineBreak: false, characterSpacing: 0.6 });
    doc.text(L.status.toUpperCase(), colStatus, hy, { lineBreak: false, characterSpacing: 0.6 });
    doc.text(L.amount.toUpperCase(), amountX, hy, { width: 110, align: 'right', lineBreak: false, characterSpacing: 0.6 });

    let ry = rowsTop;
    days.forEach((d) => {
      const key = d.status || 'none';
      const meta = statusMeta[key] || statusMeta.none;
      const ty = ry + (rowH - 10.4) / 2;

      doc.moveTo(M, ry + rowH).lineTo(pageW - M, ry + rowH).lineWidth(0.55).strokeColor(C.line).stroke();

      doc.font(F.b).fontSize(9).fillColor(C.ink).text(formatDate(d.date), colDate, ty, { lineBreak: false });
      doc.font(F.r).fillColor(C.muted).text(dayName(d.date, L.days), colDay, ty, { lineBreak: false });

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
      const statusX = colX + Math.round(colW * (dense ? 0.38 : 0.33));
      const amtX = colX + colW - 10 - amtW;
      const headTextY = y + (headH - fsHead * 1.15) / 2;

      const colGrad = doc.linearGradient(colX, 0, colX + colW, 0).stop(0, C.orange).stop(1, C.amber);
      doc.roundedRect(colX, y, colW, headH, headH / 2).fill(colGrad);
      doc.font(F.b).fontSize(fsHead).fillColor('#ffffff');
      doc.text(L.date.toUpperCase(), colX + 10, headTextY, { lineBreak: false, characterSpacing: 0.4 });
      doc.text(L.status.toUpperCase(), statusX + 6, headTextY, { lineBreak: false, characterSpacing: 0.4 });
      doc.text(L.amount.toUpperCase(), amtX, headTextY, { width: amtW, align: 'right', lineBreak: false, characterSpacing: 0.4 });

      let ry = rowsTop;
      for (let r = 0; r < rowsPerCol; r += 1) {
        const idx = c * rowsPerCol + r;
        if (idx >= count) break;
        const d = days[idx];
        const key = d.status || 'none';
        const meta = statusMeta[key] || statusMeta.none;

        doc.moveTo(colX, ry + rowH).lineTo(colX + colW, ry + rowH).lineWidth(0.55).strokeColor(C.line).stroke();

        doc
          .font(F.b)
          .fontSize(fsDate)
          .fillColor(C.ink)
          .text(formatDate(d.date), colX + 10, ry + (rowH - fsDate * 1.15) / 2, { lineBreak: false });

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
  sectionLabel(L.noteTitle, leftColX, blockTop, 220, 'left');
  doc.font(F.r).fontSize(8.6).fillColor(C.ink).text(L.note, leftColX, blockTop + 16, { width: 220, lineBreak: true });

  const sumRows = [
    [L.workedDays, report.workedDays],
    [L.sickDays, report.sickDays],
    [L.absentDays, report.absentDays],
    [L.unrecordedDays, report.unrecordedDays],
  ];
  let sy = blockTop;
  sumRows.forEach(([label, value]) => {
    doc.font(F.r).fontSize(8.8).fillColor(C.ink).text(label, rightColX, sy, { lineBreak: false });
    doc.font(F.b).fontSize(8.8).fillColor(C.ink).text(String(value ?? 0), rightColX, sy, { width: 210, align: 'right', lineBreak: false });
    sy += sumLineH;
  });

  const tY = blockTop + sumLineH * 4 + 10;
  const totalGrad = doc.linearGradient(rightColX, 0, pageW - M, 0).stop(0, C.orange).stop(1, C.red);
  doc.roundedRect(rightColX, tY, 210, totalH, totalH / 2).fill(totalGrad);
  doc
    .font(F.b)
    .fontSize(9.6)
    .fillColor('#ffffff')
    .text(L.total.toUpperCase(), rightColX + 18, tY + (totalH - 11) / 2, { lineBreak: false, characterSpacing: 0.8 });
  doc
    .font(F.b)
    .fontSize(12)
    .fillColor('#ffffff')
    .text(money(report.totalSalary), rightColX, tY + (totalH - 13.8) / 2, { width: 194, align: 'right', lineBreak: false });

  const sY = tY + totalH + sigGap;
  const sigW = 160;
  const sigX = pageW - M - sigW;
  doc.moveTo(sigX, sY).lineTo(pageW - M, sY).lineWidth(0.8).strokeColor(C.ink).stroke();
  doc.font(F.r).fontSize(7.6).fillColor(C.muted).text(L.signature, sigX, sY + 6, { width: sigW, align: 'center', lineBreak: false });

  // ---------- Footer: cream band on the bottom-left, report name on the right ----------
  const fh = 34;
  const fy = pageH - fh;
  doc.roundedRect(-fh, fy, 300 + fh, fh, fh / 2).fill(C.amberSoft);
  doc
    .font(F.b)
    .fontSize(11.5)
    .fillColor(C.orangeText)
    .text(L.thanks, M, fy + (fh - 13.5) / 2, { lineBreak: false });
  doc
    .font(F.r)
    .fontSize(7.6)
    .fillColor(C.muted)
    .text(`${L.title}  ·  StaffPay`, M, pageH - 22, { width: contentW, align: 'right', lineBreak: false });

  doc.end();
}

module.exports = { generatePdf, LABELS };
