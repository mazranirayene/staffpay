function pad(n) {
  return String(n).padStart(2, '0');
}

// Local Date -> 'YYYY-MM-DD'
function toDateStr(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// 'YYYY-MM-DD' -> local Date at midnight
function parseDateStr(s) {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, m - 1, d);
}

function isValidDateStr(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false;
  return toDateStr(parseDateStr(s)) === s;
}

function addDays(s, n) {
  const d = parseDateStr(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

function eachDay(start, end) {
  const out = [];
  let cur = start;
  while (cur <= end) {
    out.push(cur);
    cur = addDays(cur, 1);
  }
  return out;
}

// Last day of month (month is 1-12)
function lastDayOfMonth(y, m) {
  return toDateStr(new Date(y, m, 0));
}

// The half-month period (1-15 or 16-end of month) that ended just before `now`.
function previousPeriod(now = new Date()) {
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const day = now.getDate();
  const prevY = m === 1 ? y - 1 : y;
  const prevM = m === 1 ? 12 : m - 1;

  if (day === 16) {
    return { startDate: `${y}-${pad(m)}-01`, endDate: `${y}-${pad(m)}-15` };
  }
  if (day > 16) {
    return { startDate: `${y}-${pad(m)}-01`, endDate: `${y}-${pad(m)}-15` };
  }
  // day 1..15: the last completed period is 16 -> end of previous month
  return { startDate: `${prevY}-${pad(prevM)}-16`, endDate: lastDayOfMonth(prevY, prevM) };
}

module.exports = { pad, toDateStr, parseDateStr, isValidDateStr, addDays, eachDay, lastDayOfMonth, previousPeriod };
