/* =========================================================================
 * 월별 누적 저장소 (브라우저 localStorage)
 * - 계약일자로 월(YYYY-MM)을 나누고, 같은 월에 여러 번 올리면 증권번호 기준으로
 *   중복을 걸러 누적합니다. (증권번호가 없으면 담당자+보험사+상품+계약일+보험료)
 * - 서버로 아무것도 보내지 않습니다. 브라우저를 지우면 함께 사라집니다.
 * ========================================================================= */
(function (global) {
  'use strict';
  var KEY = 'pic_rows_v1';
  var MAX_ROWS = 20000;

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, '').trim(); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayOf(date) {
    var m = String(date || '').match(/^\d{4}-\d{2}-(\d{2})$/);
    return m ? Number(m[1]) : 0;
  }

  function blank() { return { months: {}, updatedAt: '', last: null }; }

  function read() {
    try {
      var raw = global.localStorage.getItem(KEY);
      if (!raw) return blank();
      var db = JSON.parse(raw);
      if (!db || typeof db !== 'object' || !db.months) return blank();
      return db;
    } catch (e) { return blank(); }
  }

  function write(db) {
    db.updatedAt = new Date().toISOString();
    var json = JSON.stringify(db);
    global.localStorage.setItem(KEY, json);
    return json.length;
  }

  /* "2026-12-04" / "2026.12.4" / "2026년 12월 4일" / 엑셀 일련번호 → "2026-12" */
  function monthOf(date) {
    if (date == null || date === '') return '';
    if (typeof date === 'number' && date > 20000) {
      var dt = new Date(Math.round((date - 25569) * 86400000));
      return dt.getUTCFullYear() + '-' + pad(dt.getUTCMonth() + 1);
    }
    var m = String(date).match(/(\d{4})\s*[.\-\/년]\s*(\d{1,2})/);
    if (m) return m[1] + '-' + pad(Number(m[2]));
    return '';
  }

  function keyOf(row) {
    var vno = norm(row.vno).toUpperCase();
    if (vno) return 'V|' + vno;
    return 'C|' + [row.agent, row.insurer, row.product, row.date, row.premium].map(norm).join('|');
  }

  function sameRow(a, b) {
    return norm(a.agent) === norm(b.agent)
      && norm(a.insurer) === norm(b.insurer)
      && norm(a.product) === norm(b.product)
      && String(a.date || '') === String(b.date || '')
      && Number(a.premium || 0) === Number(b.premium || 0)
      && Number(a.term || 0) === Number(b.term || 0)
      && norm(a.status || '정상') === norm(b.status || '정상');
  }

  /* rows → 월별 누적. 결과: {added, updated, dup, noMonth} */
  function merge(db, rows) {
    var out = { added: 0, updated: 0, dup: 0, noMonth: 0, months: {} };
    (rows || []).forEach(function (row) {
      var mk = monthOf(row.date);
      if (!mk) { out.noMonth++; return; }
      var bucket = db.months[mk] || (db.months[mk] = []);
      var key = keyOf(row);
      var hit = -1;
      for (var i = 0; i < bucket.length; i++) {
        if (bucket[i]._k === key) { hit = i; break; }
      }
      var rec = {
        _k: key, agent: row.agent || '', insurer: row.insurer || '', product: row.product || '',
        date: row.date || '', vno: row.vno || '', status: row.status || '정상',
        term: Number(row.term || 0), premium: Number(row.premium || 0), day: dayOf(row.date),
        src: row.src || '', at: new Date().toISOString()
      };
      if (hit >= 0) {
        if (sameRow(bucket[hit], rec)) out.dup++;
        else { bucket[hit] = rec; out.updated++; }
      } else {
        bucket.push(rec);
        out.added++;
      }
      out.months[mk] = (out.months[mk] || 0) + 1;
    });
    var total = 0;
    Object.keys(db.months).forEach(function (k) { total += db.months[k].length; });
    if (total > MAX_ROWS) throw new Error('누적 건수가 ' + MAX_ROWS + '건을 넘었습니다. 이번 달 누적을 비우고 다시 올려 주세요.');
    db.last = { at: new Date().toISOString(), added: out.added, updated: out.updated, dup: out.dup, noMonth: out.noMonth };
    write(db);
    return out;
  }

  function months(db) {
    return Object.keys(db.months).sort().map(function (mk) {
      var rows = db.months[mk];
      var premium = rows.reduce(function (s, r) { return s + (Number(r.premium) || 0); }, 0);
      return { key: mk, count: rows.length, premium: premium };
    });
  }

  function rowsOf(db, mk) {
    return (db.months[mk] || []).slice();
  }

  function allRows(db) {
    var out = [];
    Object.keys(db.months).sort().forEach(function (mk) {
      (db.months[mk] || []).forEach(function (r) {
        var c = {};
        for (var k in r) if (k !== '_k') c[k] = r[k];
        c.month = mk;
        out.push(c);
      });
    });
    return out;
  }

  function clearMonth(db, mk) { delete db.months[mk]; write(db); }
  function clearAll(db) { db.months = {}; db.last = null; write(db); }

  /* CSV (엑셀에서 바로 열리도록 BOM) */
  function toCSV(rows) {
    var head = ['월', '담당자', '보험사', '상품명', '계약일자', '증권번호', '상태', '납기(년)', '납입보험료'];
    var q = function (v) {
      var s = String(v == null ? '' : v);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    var lines = [head.map(q).join(',')];
    rows.forEach(function (r) {
      lines.push([r.month || monthOf(r.date), r.agent, r.insurer, r.product, r.date, r.vno, r.status, r.term, r.premium].map(q).join(','));
    });
    return '\ufeff' + lines.join('\r\n');
  }

  function downloadCSV(rows, filename) {
    var blob = new Blob([toCSV(rows)], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename || '시책누적.csv';
    document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 500);
  }

  global.STORE = {
    read: read, write: write, merge: merge, months: months, rowsOf: rowsOf, allRows: allRows,
    clearMonth: clearMonth, clearAll: clearAll, monthOf: monthOf, keyOf: keyOf,
    toCSV: toCSV, downloadCSV: downloadCSV
  };
})(window);
