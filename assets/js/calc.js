/* =========================================================================
 * 엑셀 시책 계산기 (2026년 12월 기준) — 계약조회 엑셀을 올리면 팀원별·회사별 시상금을 계산합니다.
 * ========================================================================= */
(function () {
  'use strict';
  var C = window.CORE;
  var el = function (id) { return document.getElementById(id); };

  var HEADER = {
    agent: ['담당자', '설계사', '모집인', '영업사원'],
    insurer: ['보험사', '보험회사', '보험사명'],
    product: ['상품명', '상품', '계약명'],
    date: ['계약일자', '계약일', '승낙일자', '청약일자', '영수일'],
    status: ['상태', '계약상태'],
    term: ['납기', '납입기간', '납입기간구분'],
    premium: ['납입보험료', '보험료', '월납보험료', '초회보험료', '월보험료']
  };

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, '').trim(); }
  function toNum(v) { if (typeof v === 'number') return v; var n = Number(String(v == null ? '' : v).replace(/[^\d.-]/g, '')); return isNaN(n) ? 0 : n; }
  function parseTerm(v) {
    var s = String(v == null ? '' : v);
    if (/일시납/.test(s)) return 0;
    if (/종신/.test(s)) return 99;
    var m = s.match(/(\d+)/);
    return m ? Number(m[1]) : 0;
  }
  function dayOf(v) {
    if (typeof v === 'number' && v > 20000) {
      var d = new Date(Math.round((v - 25569) * 86400000));
      return d.getDate();
    }
    var s = String(v == null ? '' : v);
    var m = s.match(/(\d{4})[.\-\/년\s]*(\d{1,2})[.\-\/월\s]*(\d{1,2})/);
    if (m) return Number(m[3]);
    var m2 = s.match(/(\d{1,2})\s*일/);
    return m2 ? Number(m2[1]) : 0;
  }

  function readRows(wb) {
    var best = null, bestN = -1;
    wb.SheetNames.forEach(function (n) {
      var rows = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' });
      if (rows.length > bestN) { bestN = rows.length; best = rows; }
    });
    if (!best) return [];
    var hi = -1, cols = {};
    for (var i = 0; i < Math.min(best.length, 12); i++) {
      var probe = best[i].map(norm), tmp = {}, hits = 0;
      Object.keys(HEADER).forEach(function (k) {
        for (var c = 0; c < probe.length; c++) {
          if (HEADER[k].indexOf(probe[c]) >= 0) { tmp[k] = c; hits++; break; }
        }
      });
      if (tmp.agent !== undefined && tmp.insurer !== undefined && tmp.product !== undefined && hits >= 4) { hi = i; cols = tmp; break; }
    }
    if (hi < 0) throw new Error('헤더를 찾지 못했습니다. 계약조회(장기) 엑셀인지 확인해 주세요.');
    var out = [];
    for (var r = hi + 1; r < best.length; r++) {
      var row = best[r]; if (!row) continue;
      var g = function (k) { return cols[k] === undefined ? '' : row[cols[k]]; };
      var agent = String(g('agent') || '').trim();
      var insurer = String(g('insurer') || '').trim();
      if (!agent || !insurer) continue;
      out.push({
        agent: agent, insurer: insurer, product: String(g('product') || '').trim(),
        date: g('date'), day: dayOf(g('date')), status: String(g('status') || '').trim() || '정상',
        term: parseTerm(g('term')), premium: toNum(g('premium'))
      });
    }
    return out;
  }

  function render(result, rows) {
    var t = result.totals;
    var html = '';
    html += '<div class="kpi">';
    html += '<div class="k"><span>계약</span><b>' + t.rows + '건</b><small>제외 ' + t.excluded + ' · 미분류 ' + t.unknown + '</small></div>';
    html += '<div class="k"><span>인정 보험료</span><b>' + C.won(t.premium) + '</b><small>월납 합계</small></div>';
    html += '<div class="k"><span>익월(초년도)</span><b>' + C.won(t.fy) + '</b><small>원</small></div>';
    html += '<div class="k"><span>2차년·구간</span><b>' + C.won(t.prog) + '</b><small>연계 제외</small></div>';
    html += '<div class="k hl"><span>합계</span><b>' + C.won(t.total) + '</b><small>원</small></div>';
    html += '</div>';

    if (!result.agents.length) { html += '<p class="empty">집계된 계약이 없습니다. 보험사·상품명 표기를 확인해 주세요.</p>'; }
    result.agents.forEach(function (a) {
      html += '<div class="team"><div class="team-h"><b>' + a.name + '</b><span>' + C.won(a.total) + '원</span></div>';
      html += '<div class="sub">인정 보험료 ' + C.won(a.premium) + '원 · 익월 ' + C.won(a.fy) + ' · 구간 ' + C.won(a.prog) + '</div>';
      a.cells.forEach(function (cell) {
        html += '<div class="ins"><div class="ins-h">' + cell.company.name + ' <b>' + C.won(cell.total) + '원</b></div>';
        html += '<div class="sub">' + cell.counted.length + '건 · ' + C.won(cell.premium) + '원 · 익월 ' + C.won(cell.fy) + '</div>';
        cell.progList.forEach(function (p) {
          if (p.pending) { html += '<div class="row small dim"><span>' + p.name + '</span><b>입력 필요</b></div>'; return; }
          if (!p.value) return;
          html += '<div class="row small"><span>' + p.name + (p.deadline ? ' <span class="dl">' + p.deadline + '</span>' : '') + '</span><b>' + (p.amount ? C.won(p.amount) + '원' : '미달') + '</b></div>';
          html += '<div class="sub">' + C.won(p.value) + '원' + (p.next ? ' · 다음 구간 ' + C.won(p.next[0] * 10000) + '원 (+' + C.won((p.next[1] * 10000) - (p.amount || 0)) + ')' : '') + '</div>';
        });
        html += '</div>';
      });
      html += '</div>';
    });

    if (result.excludedList.length) {
      html += '<details class="ex"><summary>제외·미분류 계약 ' + result.excludedList.length + '건</summary><ul>';
      result.excludedList.slice(0, 60).forEach(function (x) {
        html += '<li>' + (x.row.agent || '') + ' · ' + (x.row.insurer || '') + ' · ' + (x.row.product || '') + ' — ' + x.why + '</li>';
      });
      if (result.excludedList.length > 60) html += '<li>… 외 ' + (result.excludedList.length - 60) + '건</li>';
      html += '</ul></details>';
    }
    html += '<p class="note">· 연계(전월·전주)·3개월 연속 시상은 엑셀만으로 판정할 수 없어 합계에서 빠져 있습니다. 개별 계산은 💬 시책 비서에서 해주세요.<br>· 자동차·단체·재물·일반보험 시상은 별도 트랙이라 포함되지 않습니다.</p>';
    el('calcOut').innerHTML = html;
  }

  document.addEventListener('DOMContentLoaded', function () {
    var file = el('xlsxFile');
    if (!file) return;
    file.addEventListener('change', function () {
      var f = file.files && file.files[0];
      if (!f) return;
      el('calcOut').innerHTML = '<p class="loading">계산 중…</p>';
      var reader = new FileReader();
      reader.onload = function (e) {
        try {
          var wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
          var rows = readRows(wb);
          var result = C.evaluateRows(rows);
          render(result, rows);
        } catch (err) {
          el('calcOut').innerHTML = '<p class="empty">읽지 못했습니다: ' + (err.message || err) + '</p>';
        }
      };
      reader.readAsArrayBuffer(f);
    });
    el('calcOut').innerHTML = '<p class="empty">계약조회(장기) 엑셀을 선택하면 바로 계산합니다. 파일은 브라우저 안에서만 처리되고 서버로 전송되지 않습니다.</p>';
  });
})();
