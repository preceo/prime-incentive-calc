/* =========================================================================
 * 엑셀·이미지 시책 계산기 (2026년 12월 기준) — 월별 누적판
 * - 엑셀(계약조회 장기) / 암호 걸린 엑셀 / 이미지(미리보기+표 붙여넣기) / 직접 입력
 * - 계약일자로 월을 나눠 같은 달끼리 계속 누적 (증권번호 기준 중복 제거)
 * - 저장은 브라우저 localStorage 에만. 서버 전송 없음.
 * ========================================================================= */
(function () {
  'use strict';
  var C = window.CORE, S = window.STORE;
  var el = function (id) { return document.getElementById(id); };

  var HEADER = {
    agent: ['담당자', '설계사', '모집인', '영업사원', '모집자', '원모집자명'],
    insurer: ['보험사', '보험회사', '보험사명'],
    product: ['상품명', '상품', '계약명'],
    date: ['계약일자', '계약일', '승낙일자', '청약일자', '영수일', '입금일'],
    status: ['상태', '계약상태'],
    term: ['납기', '납입기간', '납입기간구분'],
    premium: ['납입보험료', '보험료', '월납보험료', '초회보험료', '월보험료'],
    vno: ['증권번호', '계약번호', '증권no', '증권No']
  };
  var RULE_MONTH = '2026-12';
  var state = { month: '', pending: [], lastMsg: '' };

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, '').trim(); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function toNum(v) {
    if (typeof v === 'number') return v;
    var n = Number(String(v == null ? '' : v).replace(/[^\d.-]/g, ''));
    return isNaN(n) ? 0 : n;
  }
  function parseTerm(v) {
    var s = String(v == null ? '' : v);
    if (/일시납/.test(s)) return 0;
    if (/종신/.test(s)) return 99;
    var m = s.match(/(\d+)/);
    return m ? Number(m[1]) : 0;
  }
  /* 셀 값(문자열·엑셀 일련번호·Date) → "YYYY-MM-DD" */
  function dateOf(v) {
    if (v instanceof Date && !isNaN(v)) return v.getUTCFullYear() + '-' + pad(v.getUTCMonth() + 1) + '-' + pad(v.getUTCDate());
    if (typeof v === 'number' && v > 20000) {
      var d = new Date(Math.round((v - 25569) * 86400000));
      return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
    }
    var s = String(v == null ? '' : v);
    var m = s.match(/(\d{4})\s*[.\-\/년]\s*(\d{1,2})\s*[.\-\/월]\s*(\d{1,2})/);
    if (m) return m[1] + '-' + pad(Number(m[2])) + '-' + pad(Number(m[3]));
    var m2 = s.match(/(\d{4})\s*[.\-\/년]\s*(\d{1,2})/);
    if (m2) return m2[1] + '-' + pad(Number(m2[2]));
    return '';
  }
  function dayOf(dateStr) {
    var m = String(dateStr || '').match(/^\d{4}-\d{2}-(\d{2})$/);
    return m ? Number(m[1]) : 0;
  }
  function monthLabel(mk) {
    var m = String(mk || '').match(/^(\d{4})-(\d{2})$/);
    return m ? m[1] + '년 ' + Number(m[2]) + '월' : (mk || '월 미확인');
  }
  function fmtTime(iso) {
    try {
      var d = new Date(iso);
      return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    } catch (e) { return ''; }
  }

  /* ---------------- 엑셀 표 → 계약 행 ---------------- */
  function matrixToRows(matrix) {
    var hi = -1, cols = {};
    for (var i = 0; i < Math.min(matrix.length, 15); i++) {
      var probe = (matrix[i] || []).map(norm), tmp = {}, hits = 0;
      Object.keys(HEADER).forEach(function (k) {
        for (var c = 0; c < probe.length; c++) {
          if (HEADER[k].indexOf(probe[c]) >= 0) { tmp[k] = c; hits++; break; }
        }
      });
      if (tmp.agent !== undefined && tmp.insurer !== undefined && tmp.product !== undefined && tmp.premium !== undefined && hits >= 4) { hi = i; cols = tmp; break; }
    }
    if (hi < 0) throw new Error('헤더(담당자·보험사·상품명·계약일자·납입보험료)를 찾지 못했습니다. 계약조회(장기) 엑셀인지 확인해 주세요.');
    var rows = [];
    for (var r = hi + 1; r < matrix.length; r++) {
      var row = matrix[r]; if (!row) continue;
      var g = function (k) { return cols[k] === undefined ? '' : row[cols[k]]; };
      var agent = String(g('agent') || '').trim();
      var insurer = String(g('insurer') || '').trim();
      if (!agent || !insurer) continue;
      if (/^(합계|총계|소계)/.test(agent + insurer)) continue;
      rows.push({
        agent: agent, insurer: insurer, product: String(g('product') || '').trim(),
        date: dateOf(g('date')), day: dayOf(dateOf(g('date'))), vno: String(g('vno') || '').trim(),
        status: String(g('status') || '').trim() || '정상',
        term: parseTerm(g('term')), premium: toNum(g('premium'))
      });
    }
    return { rows: rows, headerRow: hi, cols: cols };
  }

  function rowsFromWorkbook(wb) {
    var best = null, bestN = -1;
    wb.SheetNames.forEach(function (n) {
      var rows = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' });
      if (rows.length > bestN) { bestN = rows.length; best = rows; }
    });
    if (!best) throw new Error('시트를 읽지 못했습니다.');
    return matrixToRows(best);
  }

  /* ---------------- 파일 열기 (암호 걸린 엑셀 포함) ---------------- */
  function openWorkbook(buf, password, cb) {
    var bytes = new Uint8Array(buf);
    var isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
    function plain() {
      try { cb(null, XLSX.read(bytes, { type: 'array' })); }
      catch (e) { cb(new Error('엑셀 형식이 아니거나 손상된 파일입니다: ' + (e.message || e))); }
    }
    if (isZip) { plain(); return; }
    if (window.PRIME_CRYPTO) {
      window.PRIME_CRYPTO.openFile(buf, password).then(function (res) {
        try { cb(null, XLSX.read(res.bytes, { type: 'array' })); }
        catch (e) { cb(new Error('암호를 풀었지만 표를 읽지 못했습니다: ' + (e.message || e))); }
      }).catch(function (e) { cb(e); });
      return;
    }
    plain();
  }

  /* ---------------- 누적 저장 ---------------- */
  function doImport(rows, label) {
    var db;
    try { db = S.read(); } catch (e) { setStatus('이 브라우저에서는 저장소를 쓸 수 없습니다: ' + (e.message || e), 'bad'); return; }
    var res;
    try { res = S.merge(db, rows); }
    catch (e) { setStatus('저장하지 못했습니다: ' + (e.message || e), 'bad'); return; }
    var mk = '';
    Object.keys(res.months).sort(function (a, b) { return res.months[b] - res.months[a]; }).forEach(function (k) { if (!mk) mk = k; });
    if (mk) state.month = mk;
    var msg = label + ' → 신규 ' + res.added + '건' + (res.updated ? ' · 갱신 ' + res.updated + '건' : '') + (res.dup ? ' · 중복 ' + res.dup + '건' : '');
    if (res.noMonth) msg += ' · 계약일자 없음 ' + res.noMonth + '건(제외)';
    state.lastMsg = msg;
    setStatus(msg, res.added || res.updated ? 'ok' : 'warn');
    paint();
  }

  /* ---------------- 표시 ---------------- */
  function setStatus(msg, kind) {
    var box = el('calcStatus');
    if (!box) return;
    box.textContent = msg || '';
    box.className = 'status' + (kind ? ' ' + kind : '');
  }

  function kpiHTML(t, excludedNote) {
    var h = '<div class="kpi">';
    h += '<div class="k"><span>계약</span><b>' + t.rows + '건</b><small>' + (excludedNote || '') + '</small></div>';
    h += '<div class="k"><span>인정 보험료</span><b>' + C.won(t.premium) + '</b><small>월납 합계</small></div>';
    h += '<div class="k"><span>익월(초년도)</span><b>' + C.won(t.fy) + '</b><small>원</small></div>';
    h += '<div class="k"><span>구간·연속 시상</span><b>' + C.won(t.prog) + '</b><small>13회 유지 조건</small></div>';
    h += '<div class="k hl"><span>합계</span><b>' + C.won(t.total) + '</b><small>원</small></div>';
    h += '</div>';
    return h;
  }

  function agentCardsHTML(result) {
    if (!result.agents.length) return '<p class="empty">집계된 계약이 없습니다. 보험사·상품명 표기를 확인해 주세요.</p>';
    var html = '';
    result.agents.forEach(function (a) {
      html += '<div class="team"><div class="team-h"><b>' + a.name + '</b><span>' + C.won(a.total) + '원</span></div>';
      html += '<div class="sub">인정 보험료 ' + C.won(a.premium) + '원 · 익월 ' + C.won(a.fy) + ' · 구간 ' + C.won(a.prog) + '</div>';
      a.cells.forEach(function (cell) {
        html += '<div class="ins"><div class="ins-h">' + cell.company.name + ' <b>' + C.won(cell.total) + '원</b></div>';
        html += '<div class="sub">' + cell.counted.length + '건 · ' + C.won(cell.premium) + '원 · 익월 ' + C.won(cell.fy) + '</div>';
        cell.progList.forEach(function (p) {
          if (p.pending) { html += '<div class="row small dim"><span>' + p.name + '</span><b>실적 입력 필요</b></div>'; return; }
          if (!p.value) return;
          html += '<div class="row small"><span>' + p.name + (p.deadline ? ' <span class="dl">' + p.deadline + '</span>' : '') + '</span><b>' + (p.amount ? C.won(p.amount) + '원' : '미달') + '</b></div>';
          html += '<div class="sub">' + C.won(p.value) + '원' + (p.next ? ' · 다음 구간 ' + C.won(p.next[0] * 10000) + '원 (+' + C.won((p.next[1] * 10000) - (p.amount || 0)) + ')' : '') + '</div>';
        });
        html += '</div>';
      });
      html += '</div>';
    });
    return html;
  }

  function excludedHTML(result) {
    if (!result.excludedList.length) return '';
    var html = '<details class="ex"><summary>제외·미분류 계약 ' + result.excludedList.length + '건</summary><ul>';
    result.excludedList.slice(0, 80).forEach(function (x) {
      html += '<li>' + (x.row.agent || '') + ' · ' + (x.row.insurer || '') + ' · ' + (x.row.product || '') + ' — ' + x.why + '</li>';
    });
    if (result.excludedList.length > 80) html += '<li>… 외 ' + (result.excludedList.length - 80) + '건</li>';
    return html + '</ul></details>';
  }

  var NOTE = '<p class="note">· 연계(지난 구간 실적 필요)·3개월 연속 시상은 엑셀만으로 판정할 수 없어 합계에서 빠져 있습니다. 한 건씩 계산은 💬 시책 비서에서.<br>'
    + '· 상품별 2차년 시상률(예: KB라이프 딱좋은 2차년 250%)은 회사별 표가 따로 필요해 합계에 넣지 않았습니다 — 위 숫자는 <b>익월 + 구간 프로그램</b> 기준입니다.<br>'
    + '· 자동차·단체·재물·일반보험, 관리자(본부장·지사장) 시상은 별도 트랙이라 포함되지 않습니다.<br>'
    + '· 보장보험료 구성비(15%·50% 등)·본인계약·펫 재가입 등 엑셀에 없는 조건은 확인되지 않습니다.</p>';

  function renderMonth(mk) {
    var db = S.read();
    var rows = S.rowsOf(db, mk);
    if (!rows.length) return '<p class="empty">' + monthLabel(mk) + '에 저장된 계약이 없습니다.</p>';
    var result = C.evaluateRows(rows);
    var t = result.totals;
    var html = '<div class="monthhead"><b>' + monthLabel(mk) + ' 누적</b><span>' + rows.length + '건</span>';
    if (db.last) html += '<span class="muted">최근 반영 ' + fmtTime(db.last.at) + '</span>';
    html += '</div>';
    if (mk !== RULE_MONTH) {
      html += '<div class="warn">이 달은 12월 공지 규칙으로 계산한 <b>참고치</b>입니다. ' + monthLabel(mk) + ' 시상공지가 나오면 규칙을 갱신해야 정확합니다.</div>';
    }
    html += kpiHTML(t, '제외 ' + t.excluded + ' · 미분류 ' + t.unknown);
    html += agentCardsHTML(result);
    html += excludedHTML(result);
    html += NOTE;
    return html;
  }

  function renderAll(db) {
    var list = S.months(db);
    if (!list.length) return '<p class="empty">아직 올린 계약이 없습니다. 위에서 엑셀을 올리거나 표를 붙여넣어 주세요.</p>';
    var sum = { rows: 0, premium: 0, fy: 0, prog: 0, total: 0, excluded: 0, unknown: 0 };
    var perMonth = [];
    var agentTot = {};
    list.forEach(function (m) {
      var result = C.evaluateRows(S.rowsOf(db, m.key));
      perMonth.push({ m: m, t: result.totals });
      sum.rows += result.totals.rows; sum.premium += result.totals.premium; sum.fy += result.totals.fy;
      sum.prog += result.totals.prog; sum.total += result.totals.total;
      sum.excluded += result.totals.excluded; sum.unknown += result.totals.unknown;
      result.agents.forEach(function (a) {
        var x = agentTot[a.name] || (agentTot[a.name] = { name: a.name, rows: 0, premium: 0, fy: 0, prog: 0, total: 0 });
        x.rows += a.cells.reduce(function (s, c) { return s + c.counted.length; }, 0);
        x.premium += a.premium; x.fy += a.fy; x.prog += a.prog; x.total += a.total;
      });
    });
    var html = '<div class="monthhead"><b>전체 누적</b><span>' + list.length + '개월 · ' + sum.rows + '건</span></div>';
    if (list.some(function (m) { return m.key !== RULE_MONTH; })) {
      html += '<div class="warn">' + monthLabel(RULE_MONTH) + ' 이외의 달은 12월 공지 규칙으로 계산한 <b>참고치</b>입니다. 해당 달 시상공지가 나오면 규칙을 갱신해야 정확합니다.</div>';
    }
    html += kpiHTML(sum, '제외 ' + sum.excluded + ' · 미분류 ' + sum.unknown);
    html += '<div class="tblwrap"><table class="tbl"><thead><tr><th>월</th><th>건수</th><th>인정 보험료</th><th>익월</th><th>2차년·구간</th><th>합계</th></tr></thead><tbody>';
    perMonth.forEach(function (p) {
      html += '<tr><td>' + monthLabel(p.m.key) + '</td><td class="num">' + p.t.rows + '</td><td class="num">' + C.won(p.t.premium) + '</td><td class="num">' + C.won(p.t.fy) + '</td><td class="num">' + C.won(p.t.prog) + '</td><td class="num"><b>' + C.won(p.t.total) + '</b></td></tr>';
    });
    html += '</tbody></table></div>';
    var names = Object.keys(agentTot).sort(function (a, b) { return agentTot[b].total - agentTot[a].total; });
    if (names.length) {
      html += '<div class="tblwrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>담당자</th><th>건수</th><th>인정 보험료</th><th>익월</th><th>합계</th></tr></thead><tbody>';
      names.forEach(function (n) {
        var a = agentTot[n];
        html += '<tr><td>' + a.name + '</td><td class="num">' + a.rows + '</td><td class="num">' + C.won(a.premium) + '</td><td class="num">' + C.won(a.fy) + '</td><td class="num"><b>' + C.won(a.total) + '</b></td></tr>';
      });
      html += '</tbody></table></div>';
    }
    html += NOTE;
    return html;
  }

  function renderOutput() {
    var out = el('calcOut');
    if (!out) return;
    var db = S.read();
    var list = S.months(db);
    if (!list.length) { out.innerHTML = '<p class="empty">계약조회(장기) 엑셀을 올리면 월별로 나누어 누적하고 바로 계산합니다. 파일은 브라우저 안에서만 처리되고 서버로 보내지 않습니다.</p>'; return; }
    if (!state.month || state.month === 'ALL') { out.innerHTML = renderAll(db); return; }
    if (!db.months[state.month]) { out.innerHTML = renderAll(db); return; }
    out.innerHTML = renderMonth(state.month);
  }

  function renderMonthBar() {
    var bar = el('monthBar');
    if (!bar) return;
    var db = S.read();
    var list = S.months(db);
    if (!list.length) { bar.innerHTML = ''; return; }
    if (!state.month) state.month = list[list.length - 1].key;
    var h = '<div class="mchips">';
    h += '<button type="button" class="mchip' + (state.month === 'ALL' ? ' on' : '') + '" data-m="ALL">전체</button>';
    list.forEach(function (m) {
      h += '<button type="button" class="mchip' + (state.month === m.key ? ' on' : '') + '" data-m="' + m.key + '">' + m.key + ' · ' + m.count + '건</button>';
    });
    h += '</div><div class="macts">';
    h += '<button type="button" class="btn-mini" id="btnExport">CSV 내보내기</button>';
    h += '<button type="button" class="btn-mini" id="btnClearMonth">' + (state.month === 'ALL' ? '선택 월' : state.month) + ' 비우기</button>';
    h += '<button type="button" class="btn-mini danger" id="btnClearAll">전체 비우기</button>';
    h += '</div>';
    bar.innerHTML = h;
    bar.querySelectorAll('.mchip').forEach(function (b) {
      b.addEventListener('click', function () { state.month = b.getAttribute('data-m'); paint(); });
    });
    var ex = el('btnExport');
    if (ex) ex.addEventListener('click', function () {
      var db2 = S.read();
      var rows = state.month === 'ALL' ? S.allRows(db2) : S.rowsOf(db2, state.month).map(function (r) { r.month = state.month; var c = {}; for (var k in r) c[k] = r[k]; return c; });
      if (!rows.length) { setStatus('내보낼 계약이 없습니다.', 'warn'); return; }
      S.downloadCSV(rows, '시책누적_' + (state.month === 'ALL' ? '전체' : state.month) + '.csv');
    });
    var cm = el('btnClearMonth');
    if (cm) cm.addEventListener('click', function () {
      if (state.month === 'ALL') { setStatus('비울 달을 위에서 먼저 골라 주세요.', 'warn'); return; }
      var label = monthLabel(state.month);
      if (!window.confirm(label + ' 누적을 비웁니다. 되돌릴 수 없습니다. 계속할까요?')) return;
      var d = S.read(); S.clearMonth(d, state.month);
      state.month = ''; setStatus(label + ' 누적을 비웠습니다. CSV로 내보낸 파일이 있으면 다시 올려 복구할 수 있습니다.', 'warn'); paint();
    });
    var ca = el('btnClearAll');
    if (ca) ca.addEventListener('click', function () {
      if (!window.confirm('모든 달의 누적을 비웁니다. 되돌릴 수 없습니다. 먼저 CSV로 내보내 두시길 권합니다. 계속할까요?')) return;
      var d = S.read(); S.clearAll(d); state.month = '';
      setStatus('누적을 모두 비웠습니다.', 'warn'); paint();
    });
  }

  function paint() { renderMonthBar(); renderOutput(); }

  /* ---------------- 이미지·표 붙여넣기·직접 입력 ---------------- */
  function parseTable(text) {
    var lines = String(text || '').replace(/\r/g, '').split('\n').filter(function (l) { return l.trim(); });
    if (!lines.length) return { rows: [], error: '붙여넣은 내용이 없습니다.' };
    var sep = '\t';
    if (lines[0].indexOf('\t') < 0) {
      if (lines[0].indexOf(',') >= 0) sep = ',';
      else return { rows: [], error: '탭 또는 쉼표로 구분된 표를 붙여넣어 주세요. (엑셀에서 셀 범위를 복사하면 됩니다)' };
    }
    var cells = lines.map(function (l) {
      return l.split(sep).map(function (c) { return String(c).replace(/^"|"$/g, '').trim(); });
    });
    var head = cells[0].map(norm), map = {}, hits = 0;
    Object.keys(HEADER).forEach(function (k) {
      for (var i = 0; i < head.length; i++) {
        if (HEADER[k].indexOf(head[i]) >= 0) { map[k] = i; hits++; break; }
      }
    });
    if (map.agent === undefined || map.insurer === undefined || map.premium === undefined) {
      return { rows: [], error: '첫 줄에 열 이름이 필요합니다. 예) 담당자 · 보험사 · 상품명 · 계약일자 · 증권번호 · 납입보험료 · 납기 · 상태' };
    }
    var rows = cells.slice(1).map(function (c) {
      var g = function (k) { return map[k] === undefined ? '' : (c[map[k]] || ''); };
      return {
        agent: g('agent'), insurer: g('insurer'), product: g('product'),
        date: dateOf(g('date')), day: dayOf(dateOf(g('date'))), vno: g('vno'), status: g('status') || '정상',
        term: parseTerm(g('term')), premium: toNum(g('premium'))
      };
    }).filter(function (r) { return r.agent || r.insurer || r.premium; });
    if (!rows.length) return { rows: [], error: '계약 줄을 읽지 못했습니다.' };
    return { rows: rows, error: '' };
  }

  function quickHTML(rows) {
    var h = '<h2>표 붙여넣기 · 직접 입력</h2>';
    h += '<p class="sub">엑셀이나 화면의 표를 그대로 복사해 붙여넣으면 아래 칸에 채워집니다. 계약일자는 <b>2026-12-04</b> 처럼 넣어 주세요(월 구분에 씁니다).</p>';
    h += '<textarea id="pasteArea" class="paste" rows="3" placeholder="담당자\t보험사\t상품명\t계약일자\t증권번호\t납입보험료\t납기\t상태&#10;홍길동\tKB손해\t(무)고당지간편건강보험\t2026-12-04\t12345678901\t43830\t20년납\t정상"></textarea>';
    h += '<div class="qrow"><button type="button" class="btn-primary sm" id="btnParse">표 인식</button><button type="button" class="btn-mini" id="btnAddRow">빈 줄 추가</button><button type="button" class="btn-mini" id="btnCloseQuick">닫기</button></div>';
    h += '<div id="quickTable"></div>';
    h += '<div class="qrow"><button type="button" class="btn-primary sm" id="btnSaveQuick">이 누적에 저장</button><span class="sub" id="quickMsg"></span></div>';
    return h;
  }

  function renderQuickTable() {
    var box = el('quickTable');
    if (!box) return;
    if (!state.pending.length) { box.innerHTML = '<p class="sub">위 칸에 표를 붙여넣고 <b>표 인식</b>을 누르거나, <b>빈 줄 추가</b>로 한 건씩 넣어 주세요.</p>'; return; }
    var h = '<div class="tblwrap"><table class="tbl qtable"><thead><tr><th>담당자</th><th>보험사</th><th>상품명</th><th>계약일자</th><th>증권번호</th><th>납입보험료</th><th>납기</th><th></th></tr></thead><tbody>';
    state.pending.forEach(function (r, i) {
      h += '<tr>' + ['agent', 'insurer', 'product', 'date', 'vno', 'premium', 'term'].map(function (k) {
        return '<td><input class="qin" data-i="' + i + '" data-k="' + k + '" value="' + String(r[k] == null ? '' : r[k]).replace(/"/g, '&quot;') + '"></td>';
      }).join('') + '<td><button type="button" class="btn-mini danger" data-del="' + i + '">×</button></td></tr>';
    });
    h += '</tbody></table></div>';
    box.innerHTML = h;
    box.querySelectorAll('.qin').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var i = Number(inp.getAttribute('data-i')), k = inp.getAttribute('data-k');
        if (state.pending[i]) state.pending[i][k] = inp.value;
      });
    });
    box.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () { state.pending.splice(Number(b.getAttribute('data-del')), 1); renderQuickTable(); });
    });
  }

  function openQuick(rows) {
    var box = el('quickBox');
    if (!box) return;
    box.hidden = false;
    box.innerHTML = quickHTML();
    state.pending = (rows || []).slice();
    renderQuickTable();
    var pa = el('pasteArea');
    if (rows && rows.length && pa) pa.value = rows.map(function (r) {
      return [r.agent, r.insurer, r.product, r.date, r.vno, r.premium, r.term, r.status].join('\t');
    }).join('\n');
    el('btnParse').addEventListener('click', function () {
      var res = parseTable(pa.value);
      if (res.error) { el('quickMsg').textContent = res.error; return; }
      state.pending = res.rows; el('quickMsg').textContent = res.rows.length + '건을 읽었습니다.'; renderQuickTable();
    });
    el('btnAddRow').addEventListener('click', function () {
      state.pending.push({ agent: '', insurer: '', product: '', date: '', vno: '', status: '정상', term: 0, premium: 0 });
      renderQuickTable();
    });
    el('btnCloseQuick').addEventListener('click', function () { box.hidden = true; box.innerHTML = ''; });
    el('btnSaveQuick').addEventListener('click', function () {
      var rows2 = state.pending.filter(function (r) { return r.agent && r.insurer; }).map(function (r) {
        r.date = dateOf(r.date); r.day = dayOf(r.date); r.premium = toNum(r.premium); r.term = parseTerm(r.term);
        return r;
      });
      if (!rows2.length) { el('quickMsg').textContent = '담당자와 보험사가 있는 줄이 없습니다.'; return; }
      doImport(rows2, '직접 입력');
      box.hidden = true; box.innerHTML = '';
    });
  }

  function showImage(file) {
    var box = el('imgBox');
    if (!box) return;
    var url = URL.createObjectURL(file);
    box.hidden = false;
    box.innerHTML = '<h2>🖼 이미지로 받은 계약 표</h2>'
      + '<img class="imgview" src="' + url + '" alt="올린 이미지">'
      + '<p class="sub">올린 이미지는 <b>이 화면에서만</b> 보입니다(서버 전송 없음). 다만 이미지 표를 자동으로 숫자로 바꾸는 기능은 브라우저 단독 화면에는 없습니다.</p>'
      + '<div class="how2"><b>이렇게 넣어 주세요</b><ol>'
      + '<li>원본 엑셀·수금 화면에서 표를 <b>복사(Ctrl+V)</b>하면 바로 아래 입력칸에 붙습니다.</li>'
      + '<li>이미지를 보며 <b>표 붙여넣기 · 직접 입력</b>에 한 줄씩 옮겨 적어도 됩니다.</li>'
      + '<li>번거로우면 <b>헤니(오피스·채팅)</b>에게 이 이미지를 보내 주세요. 읽어서 월별 누적으로 넣어 드립니다.</li>'
      + '</ol></div>'
      + '<div class="qrow"><button type="button" class="btn-primary sm" id="btnImgQuick">표 붙여넣기 · 직접 입력 열기</button><button type="button" class="btn-mini" id="btnImgClose">닫기</button></div>';
    el('btnImgQuick').addEventListener('click', function () { openQuick([]); });
    el('btnImgClose').addEventListener('click', function () {
      URL.revokeObjectURL(url); box.hidden = true; box.innerHTML = '';
    });
  }

  /* ---------------- 파일 선택 ---------------- */
  function handleFile(file) {
    if (!file) return;
    setStatus('여는 중… ' + file.name);
    var pw = (el('filePw') || {}).value || '';
    var reader = new FileReader();
    reader.onload = function (e) {
      openWorkbook(e.target.result, pw, function (err, wb) {
        if (err) { setStatus('읽지 못했습니다 · ' + (err.message || err), 'bad'); return; }
        try {
          var out = rowsFromWorkbook(wb);
          if (!out.rows.length) { setStatus('계약 줄을 찾지 못했습니다. 계약조회(장기) 엑셀인지 확인해 주세요.', 'bad'); return; }
          doImport(out.rows, file.name);
        } catch (err2) {
          setStatus('읽지 못했습니다 · ' + (err2.message || err2), 'bad');
        }
      });
    };
    reader.onerror = function () { setStatus('파일을 불러오지 못했습니다.', 'bad'); };
    reader.readAsArrayBuffer(file);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var xf = el('xlsxFile');
    if (xf) xf.addEventListener('change', function () { if (xf.files && xf.files[0]) handleFile(xf.files[0]); xf.value = ''; });
    var im = el('imgFile');
    if (im) im.addEventListener('change', function () { if (im.files && im.files[0]) showImage(im.files[0]); im.value = ''; });

    /* 붙여넣기: 이미지 → 미리보기, 표 → 입력칸 */
    document.addEventListener('paste', function (e) {
      var pane = el('tab-calc');
      if (!pane || !pane.classList.contains('on')) return;
      var cd = e.clipboardData; if (!cd) return;
      var items = cd.items || [];
      for (var i = 0; i < items.length; i++) {
        if (items[i].type && items[i].type.indexOf('image') === 0) {
          var f = items[i].getAsFile();
          if (f) { e.preventDefault(); showImage(f); return; }
        }
      }
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      var text = cd.getData && cd.getData('text/plain');
      if (text && /\t/.test(text)) {
        var res = parseTable(text);
        if (!res.error) { e.preventDefault(); openQuick(res.rows); }
      }
    });

    paint();
  });

  /* 테스트용 노출 */
  window.CALC = { matrixToRows: matrixToRows, parseTable: parseTable, renderMonth: renderMonth, renderAll: renderAll, state: state };
})();
