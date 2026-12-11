const stamp = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(?:\.(\d{1,3}))?(Z|[+-]\d\d:\d\d)$/;

function instant(value, zone) {
  const m = typeof value === 'string' && value.match(stamp);
  if (!m) return { error: 'EXPLICIT_TIMESTAMP_REQUIRED' };
  const [, ys, mos, ds, hs, mins, ss, frac, offset] = m;
  const [y, mo, d, h, min, sec] = [ys, mos, ds, hs, mins, ss].map(Number);
  const ms = Number((frac || '').padEnd(3, '0'));
  if (y < 1900 || y > 9999 || mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || min > 59 || sec > 59) return { error: 'INVALID_TIMESTAMP' };
  const civil = new Date(Date.UTC(y, mo-1, d, h, min, sec, ms));
  if (civil.getUTCMonth() !== mo-1 || civil.getUTCDate() !== d) return { error: 'INVALID_TIMESTAMP' };
  if (offset === '-00:00') return { error: 'UNKNOWN_OFFSET' };
  const oh = offset === 'Z' ? 0 : Number(offset.slice(1,3));
  const om = offset === 'Z' ? 0 : Number(offset.slice(4,6));
  if (oh > 23 || om > 59) return { error: 'INVALID_OFFSET' };
  const time = +civil - (offset[0] === '-' ? -1 : 1) * (oh*60 + om) * 60_000;
  if (zone !== undefined) {
    if (typeof zone !== 'string' || !/^[A-Za-z][A-Za-z0-9._+-]*(?:\/[A-Za-z0-9._+-]+)*$/.test(zone)) return { error: 'UNKNOWN_TIME_ZONE' };
    try {
      const fmt = new Intl.DateTimeFormat('en-GB', {timeZone:zone,calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
      const parts = Object.fromEntries(fmt.formatToParts(time).map(p=>[p.type,p.value]));
      if (![y,mo,d,h,min,sec].every((n,i)=>n===Number(parts[['year','month','day','hour','minute','second'][i]]))) return { error:'OFFSET_ZONE_MISMATCH' };
    } catch { return { error:'UNKNOWN_TIME_ZONE' }; }
  }
  return { time };
}

const object = obj => obj !== null && typeof obj === 'object' && !Array.isArray(obj);
const reason = (field, code) => ({field,code});

/** Check a single calendar's snapshot. No network or calendar writes. */
export function validateInvite(proposal, busy) {
  const issues = [];
  const conflicts = [];
  const finish = () => ({status:issues.length ? 'needs_review' : conflicts.length ? 'conflict' : 'ready', issues, conflicts});
  if (!object(proposal)) { issues.push(reason('proposal','PROPOSAL_REQUIRED')); return finish(); }
  if (typeof proposal.title !== 'string' || !proposal.title.trim()) issues.push(reason('proposal.title','TITLE_REQUIRED'));
  const start = instant(proposal.start, proposal.timeZone), end = instant(proposal.end, proposal.timeZone);
  if (start.error) issues.push(reason('proposal.start',start.error));
  if (end.error) issues.push(reason('proposal.end',end.error));
  const ordered = start.time < end.time;
  if (!start.error && !end.error && !ordered) issues.push(reason('proposal.end','END_MUST_FOLLOW_START'));
  if (!object(busy) || busy.status !== 'available') { issues.push(reason('busy','BUSY_DATA_UNAVAILABLE')); return finish(); }
  const from = instant(busy.coverageStart), to = instant(busy.coverageEnd);
  const coverageValid = from.time < to.time;
  if (!coverageValid) issues.push(reason('busy.coverage','INVALID_COVERAGE'));
  else if (ordered && (from.time > start.time || to.time < end.time)) issues.push(reason('busy.coverage','INCOMPLETE_COVERAGE'));
  if (!Array.isArray(busy.intervals)) { issues.push(reason('busy.intervals','INTERVAL_LIST_REQUIRED')); return finish(); }
  for (let i = 0; i < busy.intervals.length; i++) {
    const row = Object.hasOwn(busy.intervals, i) ? busy.intervals[i] : undefined;
    if (!object(row)) { issues.push(reason(`busy.intervals[${i}]`,'INVALID_BUSY_INTERVAL')); continue; }
    const a = instant(row.start), b = instant(row.end);
    if (!(a.time < b.time)) { issues.push(reason(`busy.intervals[${i}]`,'INVALID_BUSY_INTERVAL')); continue; }
    if (ordered && start.time < b.time && a.time < end.time) conflicts.push({intervalIndex:i});
  }
  return finish();
}
