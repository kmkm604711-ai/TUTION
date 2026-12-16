/* 공용 데이터/유틸 - 관리자용(admin.html)·사용자용(user.html)이 같이 사용 */
const KEY = 'tuitionDB_v2';
const GRADES = [1, 2, 3, 4];
const won = n => (n == null || isNaN(n)) ? '-' : Math.round(n).toLocaleString('ko-KR');
const pct = n => (n == null || !isFinite(n)) ? '-' : (n >= 0 ? '+' : '') + n.toFixed(2) + '%';
const num = v => { const n = Number(String(v ?? '').replace(/[, ]/g, '')); return isNaN(n) ? 0 : n; };

/* 학과 마스터 (학과목록위젯.hta 기준): [번호, 학과명, 수업연한, 비고, 성인학습자] */
const DEPT_MASTER = [
 [1,'간호학과',4,'',''],[2,'임상병리학과',3,'',''],[3,'방사선학과',3,'',''],[4,'물리치료학과',3,'',''],
 [5,'뷰티아트과',2,'',''],[6,'의료미용과',2,'',''],[7,'보건의료정보학과',3,'',''],[8,'식품영양학과',3,'',''],
 [9,'호텔조리학과',3,'',''],[10,'언어치료재활아동학과',3,'',''],[11,'언어치료아동보육과',3,'2026년삭제',''],
 [12,'응급구조학과',3,'',''],[13,'치위생학과',3,'',''],[14,'동물교감케어학과',2,'','2026 성인학습자'],
 [15,'동물매개케어학과',2,'2026년삭제','2026 성인학습자'],[16,'푸드테라피학과',2,'','2026 성인학습자'],
 [17,'웰니스푸드테라피학과',2,'2026년삭제','2026 성인학습자'],[18,'자율전공학과',2,'',''],
 [19,'유아교육과',3,'','2026 성인(특별전형)'],[20,'사회복지학과',3,'',''],[21,'항공관광학과',2,'',''],
 [22,'호텔관광학과',2,'',''],[23,'회계세무학과',2,'',''],[24,'마케팅경영학과',2,'',''],[25,'경찰행정학과',2,'',''],
 [26,'에이블자립학과',3,'',''],[27,'공공조달학과',2,'','2026 성인학습자'],
 [28,'글로컬사회복지학과',2,'2026년삭제','2026 성인학습자'],[29,'세무회계학과',2,'2026년삭제','2026 성인학습자'],
 [30,'디지털마케팅학과',2,'2026년삭제','2026 성인학습자'],[31,'사회복지상담학과',2,'2027년삭제','2026 성인학습자'],
 [32,'컴퓨터정보학과',3,'',''],[33,'인공지능소프트웨어학과',3,'',''],[34,'영상디자인학과',3,'',''],
 [35,'광고디자인학과',3,'',''],[36,'게임디자인학과',3,'',''],[37,'XR콘텐츠디자인학과',3,'2026년삭제',''],
 [38,'건축디자인과',3,'',''],[39,'시각미디어디자인학과',3,'',''],[40,'레저스포츠케어과',2,'','']
];
const RENAME = {'동물매개케어학과':'동물교감케어학과','웰니스푸드테라피학과':'푸드테라피학과','글로컬사회복지학과':'사회복지상담학과','세무회계학과':'공공조달학과','디지털마케팅학과':'유아교육과(성인_특별전형)'};
const MASTER = {}; DEPT_MASTER.forEach(m => MASTER[m[1]] = m);
const yearsOfDept = d => Math.min(4, Math.max(1, num(d.years) || (MASTER[d.name] ? MASTER[d.name][2] : 4)));
const gradesOfDept = d => GRADES.filter(g => g <= yearsOfDept(d));
const noteOf = d => (MASTER[d.name] ? MASTER[d.name][3] : '');
const adultOf = d => (MASTER[d.name] ? MASTER[d.name][4] : '');

function makeYear(y) {
  // 예시값: 해마다 약 2% 인상. 실제 값은 관리자 화면에서 덮어쓰기
  const f = Math.pow(1.02, y - 2022);
  return DEPT_MASTER.map(([no, name, yrs]) => {
    const base = (no <= 13 ? 4200000 : no >= 32 && no <= 39 ? 3900000 : 3300000) + (yrs === 2 ? 0 : 100000);
    const t = {}, s = {};
    GRADES.forEach(g => {
      const on = g <= yrs;
      t[g] = on ? Math.round(base * f / 1000) * 1000 : 0;
      s[g] = on ? { quota: 20 + ((no * 7 + g * 3) % 25), over: (no + g) % 4 } : { quota: 0, over: 0 };
    });
    return { college: '', name, years: yrs, tuition: t, students: s };
  });
}
function seed() {
  const db = { years: {}, meta: { school: '○○대학교' } };
  for (let y = 2022; y <= 2026; y++) db.years[y] = makeYear(y);
  return db;
}
function loadDB() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.years) return d; } catch (e) { }
  const d = seed(); saveDB(d); return d;
}
function saveDB(d) { localStorage.setItem(KEY, JSON.stringify(d)); }
const yearsOf = db => Object.keys(db.years).map(Number).sort((a, b) => a - b);

/* 계산: tuitionOverride(dept)->{g:등록금} 로 시뮬레이션 반영 가능 */
function calc(dept, tOverride) {
  const t = tOverride || dept.tuition;
  let q = 0, o = 0, semAll = 0, semQuota = 0;
  GRADES.forEach(g => {
    const s = dept.students[g] || { quota: 0, over: 0 };
    q += num(s.quota); o += num(s.over);
    semQuota += num(t[g]) * num(s.quota);
    semAll += num(t[g]) * (num(s.quota) + num(s.over));
  });
  return { quota: q, over: o, total: q + o, semAll, semQuota, yearAll: semAll * 2, yearQuota: semQuota * 2 };
}
/* 정원내 학생 기준 전년대비: 수입증감률, 단가(학생수 가중 평균 등록금) 인상률 */
function rateVs(cur, prev) {
  if (!prev) return { rev: null, unit: null };
  const a = calc(cur), b = calc(prev);
  const rev = b.yearQuota ? (a.yearQuota / b.yearQuota - 1) * 100 : null;
  // 단가 인상률: 올해 학생수를 고정하고 단가만 비교 (학생수 변동 효과 제거)
  let cp = 0, pp = 0;
  GRADES.forEach(g => { const n = num((cur.students[g] || {}).quota); cp += num(cur.tuition[g]) * n; pp += num(prev.tuition[g]) * n; });
  const unit = pp ? (cp / pp - 1) * 100 : null;
  return { rev, unit };
}
function findDept(list, d) { return (list || []).find(x => x.name === d.name); }

/* 엑셀 입출력: 행 = 연도/단과대학/학과/학년/학기등록금/정원내/정원외 */
const HEAD = ['연도', '단과대학(선택)', '학과', '학년', '학기등록금(원)', '정원내', '정원외', '수업연한'];
function rowsOf(db, years) {
  const r = [];
  years.forEach(y => (db.years[y] || []).forEach(d => gradesOfDept(d).forEach(g =>
    r.push([y, d.college, d.name, g, num(d.tuition[g]), num((d.students[g] || {}).quota), num((d.students[g] || {}).over), yearsOfDept(d)]))));
  return r;
}
function downloadXlsx(filename, sheets) {
  const wb = XLSX.utils.book_new();
  sheets.forEach(([name, aoa, widths]) => {
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    if (widths) ws['!cols'] = widths.map(w => ({ wch: w }));
    XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
  });
  XLSX.writeFile(wb, filename);
}
function readXlsx(file, cb) {
  const fr = new FileReader();
  fr.onload = e => {
    const wb = XLSX.read(e.target.result, { type: 'array' });
    cb(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' }));
  };
  fr.readAsArrayBuffer(file);
}
/* 업로드 행 → db 병합. 반환: 처리한 행 수 */
function mergeRows(db, rows, onlyStudents) {
  let n = 0;
  rows.slice(1).forEach(r => {
    const y = num(r[0]), g = num(r[3]);
    if (!y || !r[2] || !GRADES.includes(g)) return;
    const list = db.years[y] = db.years[y] || [];
    let d = list.find(x => x.name === String(r[2]).trim());
    if (!d) { d = { college: String(r[1] || '').trim(), name: String(r[2]).trim(), years: num(r[7]) || (MASTER[String(r[2]).trim()] ? MASTER[String(r[2]).trim()][2] : 4), tuition: {}, students: {} }; GRADES.forEach(k => { d.tuition[k] = 0; d.students[k] = { quota: 0, over: 0 }; }); list.push(d); }
    if (r[1]) d.college = String(r[1]).trim();
    if (!onlyStudents) d.tuition[g] = num(r[4]);
    d.students[g] = { quota: num(r[5]), over: num(r[6]) };
    n++;
  });
  return n;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const BASE_CSS = `
:root{--bg:#f4f6fa;--card:#fff;--ink:#1f2a3c;--mut:#6b778c;--line:#e2e7ef;--pri:#2457c5;--pri2:#e8effc;--ok:#1b8a5a;--bad:#c63a3a}
*{box-sizing:border-box}body{margin:0;font:14px/1.5 'Malgun Gothic',system-ui,sans-serif;background:var(--bg);color:var(--ink)}
header{background:#14233f;color:#fff;padding:12px 24px;display:flex;align-items:center;gap:16px;flex-wrap:wrap}
header h1{font-size:18px;margin:0;flex:1}header select,header button,header label.btn{margin-left:0}
main{padding:20px 24px;max-width:1500px;margin:auto}
.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:16px;margin-bottom:16px}
.card h2{font-size:15px;margin:0 0 12px}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:16px}
.kpi{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px}.kpi small{color:var(--mut)}.kpi b{display:block;font-size:22px;margin-top:2px}
button,.btn,select,input{font:inherit}
button,.btn{background:var(--pri);color:#fff;border:0;border-radius:6px;padding:6px 12px;cursor:pointer;display:inline-block}
button.sec,.btn.sec{background:var(--pri2);color:var(--pri)}button.red{background:#fbe9e9;color:var(--bad)}
header button,header .btn,header select{background:#fff;color:#14233f}header .btn.pri,header button.pri{background:#3d7bff;color:#fff}
select,input[type=text],input[type=number]{border:1px solid var(--line);border-radius:6px;padding:5px 8px;background:#fff}
table{border-collapse:collapse;width:100%}th,td{border:1px solid var(--line);padding:6px 8px;text-align:right;white-space:nowrap}
th{background:#f0f3f9;text-align:center}td.l{text-align:left}tr.sub td{background:#f7f9fd;font-weight:bold}
td input{width:100%;text-align:right;border:1px solid transparent;background:transparent;padding:3px}td input:focus{border-color:var(--pri);background:#fff}
.scroll{overflow:auto;max-height:60vh}.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}
.up{color:var(--bad)}.dn{color:#2457c5}.mut{color:var(--mut)}
.tabs{display:flex;gap:4px;margin-bottom:16px;flex-wrap:wrap}.tabs button{background:#fff;color:var(--ink);border:1px solid var(--line)}.tabs button.on{background:var(--pri);color:#fff}
.note{background:#fff8e1;border:1px solid #f3dd9b;border-radius:8px;padding:8px 12px;font-size:13px;margin-bottom:12px}
.hide{display:none}
.bar{display:inline-block;height:10px;background:var(--pri);border-radius:3px;vertical-align:middle}
.dp{position:relative;display:inline-block}.dp-btn{background:#fff;color:#14233f;border:1px solid var(--line);min-width:170px;text-align:left}.dp-pop{position:absolute;z-index:50;top:100%;left:0;width:300px;background:#1f2937;color:#e5e7eb;border:1px solid #3b82f6;border-radius:8px;box-shadow:0 8px 24px #0006;padding:8px}.dp-pop.hide{display:none}.dp-q{width:100%;background:#111827;color:#f9fafb;border-color:#4b5563}.dp-tabs{padding:6px 0}.dp-tab{display:inline-block;padding:1px 9px;margin-right:4px;border:1px solid #4b5563;border-radius:10px;cursor:pointer;font-size:12px;color:#9ca3af}.dp-tab.on{background:#3b82f6;border-color:#3b82f6;color:#fff}.dp-list{max-height:300px;overflow:auto}.dp-row{padding:5px 8px;border-bottom:1px solid #374151;cursor:pointer;text-align:left}.dp-row:hover{background:#374151}.dp-row.on{background:#1e3a8a}.dp-row.gone b{color:#9ca3af;text-decoration:line-through}.dp-yr{float:right;color:#93c5fd;font-size:12px}.dp-sub{font-size:11px;margin-top:2px}.dp-sub .mut{color:#9ca3af}.tag{display:inline-block;padding:0 6px;border-radius:8px;margin-right:4px;font-size:11px}.tag.del{background:#7f1d1d;color:#fecaca}.tag.adult{background:#14532d;color:#bbf7d0}.dp-empty{padding:16px;text-align:center;color:#9ca3af}.dp-foot{display:flex;justify-content:space-between;font-size:12px;color:#9ca3af;padding-top:6px}.dp-foot a{cursor:pointer;color:#93c5fd}
@media print{header,.noprint,.tabs{display:none!important}body{background:#fff}.card{border:0;padding:0}main{padding:0}.scroll{max-height:none;overflow:visible}}
`;

/* 학과 선택기 (학과목록 위젯 방식: 검색 + 전체/삭제예정/성인학습자 탭 + 수업연한 표시)
   mount: 컨테이너 element, opts: {multi, getList:()=>dept[], onChange}  반환: {get(), set(arr), refresh()} */
function deptPicker(mount, opts) {
  let sel = new Set(), flt = 'all', q = '', open = false;
  mount.classList.add('dp');
  mount.innerHTML = '<button type="button" class="dp-btn"></button><div class="dp-pop hide"><input type="text" class="dp-q" placeholder="학과명 검색..."><div class="dp-tabs"></div><div class="dp-list"></div><div class="dp-foot"></div></div>';
  const btn = mount.querySelector('.dp-btn'), pop = mount.querySelector('.dp-pop'), qi = mount.querySelector('.dp-q'),
    tabs = mount.querySelector('.dp-tabs'), list = mount.querySelector('.dp-list'), foot = mount.querySelector('.dp-foot');
  const F = [['all', '전체'], ['del', '삭제예정'], ['adult', '성인학습자']];
  function items() {
    return opts.getList().filter(d => (!q || d.name.toLowerCase().includes(q)) &&
      (flt === 'all' || (flt === 'del' && noteOf(d).includes('삭제')) || (flt === 'adult' && adultOf(d))));
  }
  function label() { return sel.size === 0 ? (opts.multi ? '학과 선택 (없음)' : '전체 학과') : sel.size === 1 ? [...sel][0] : [...sel][0] + ' 외 ' + (sel.size - 1) + '개'; }
  function draw() {
    btn.textContent = label() + ' ▾';
    tabs.innerHTML = F.map(([k, t]) => '<span class="dp-tab' + (k === flt ? ' on' : '') + '" data-f="' + k + '">' + t + '</span>').join('');
    const L = items(), all = opts.getList();
    list.innerHTML = (opts.multi ? '' : '<div class="dp-row' + (sel.size === 0 ? ' on' : '') + '" data-n="">전체 학과</div>') +
      (L.length ? L.map(d => {
        const gone = noteOf(d).includes('삭제'), rn = RENAME[d.name];
        return '<div class="dp-row' + (sel.has(d.name) ? ' on' : '') + (gone ? ' gone' : '') + '" data-n="' + esc(d.name) + '">' +
          (opts.multi ? '<input type=checkbox tabindex=-1 ' + (sel.has(d.name) ? 'checked' : '') + '> ' : '') +
          '<b>' + esc(d.name) + '</b><span class="dp-yr">' + yearsOfDept(d) + '년제</span>' +
          (noteOf(d) || adultOf(d) || rn ? '<div class="dp-sub">' + (noteOf(d) ? '<span class="tag del">' + esc(noteOf(d)) + '</span>' : '') + (adultOf(d) ? '<span class="tag adult">' + esc(adultOf(d)) + '</span>' : '') + (rn ? '<span class="mut">→ 2026학번: ' + esc(rn) + '</span>' : '') + '</div>' : '') + '</div>';
      }).join('') : '<div class="dp-empty">검색 결과가 없습니다</div>');
    foot.innerHTML = '<span>' + L.length + ' / ' + all.length + '개</span>' + (opts.multi ? '<span><a data-a="all">보이는 항목 선택</a> · <a data-a="none">해제</a></span>' : '');
  }
  function fire() { draw(); opts.onChange && opts.onChange([...sel]); }
  btn.onclick = e => { open = !open; pop.classList.toggle('hide', !open); if (open) { draw(); qi.focus(); } e.stopPropagation(); };
  pop.onclick = e => e.stopPropagation();
  document.addEventListener('click', () => { open = false; pop.classList.add('hide'); });
  qi.oninput = () => { q = qi.value.trim().toLowerCase(); draw(); };
  tabs.onclick = e => { if (e.target.dataset.f) { flt = e.target.dataset.f; draw(); } };
  foot.onclick = e => { const a = e.target.dataset.a; if (!a) return; items().forEach(d => a === 'all' ? sel.add(d.name) : sel.delete(d.name)); if (a === 'none' && !q && flt === 'all') sel.clear(); fire(); };
  list.onclick = e => {
    const r = e.target.closest('.dp-row'); if (!r) return; const n = r.dataset.n;
    if (opts.multi) { sel.has(n) ? sel.delete(n) : sel.add(n); fire(); }
    else { sel = n ? new Set([n]) : new Set(); open = false; pop.classList.add('hide'); fire(); }
  };
  draw();
  return { get: () => [...sel], set: a => { sel = new Set(a); draw(); }, refresh: () => { const names = new Set(opts.getList().map(d => d.name)); sel = new Set([...sel].filter(n => names.has(n))); draw(); } };
}
