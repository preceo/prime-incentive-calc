/* =========================================================================
 * 시책 계산 코어 (2026년 12월) — 대화형 비서와 엑셀 계산기가 같이 씁니다.
 * 규칙 데이터: assets/js/data/*.js (window.DEC)
 * ========================================================================= */
(function (global) {
  'use strict';
  var MAN = 10000;

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, '').trim(); }
  function won(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); }

  function companies() { return (global.DEC && global.DEC.companies) || []; }

  function findCompany(text) {
    var t = norm(text);
    if (!t) return null;
    var list = companies();
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      var names = [c.name, c.short].concat(c.aliases || []);
      for (var j = 0; j < names.length; j++) {
        if (names[j] && t === norm(names[j])) return c;
      }
    }
    for (var k = 0; k < list.length; k++) {
      var cc = list[k];
      var ns = [cc.name, cc.short].concat(cc.aliases || []);
      for (var q = 0; q < ns.length; q++) {
        if (ns[q] && norm(ns[q]).length >= 2 && t.indexOf(norm(ns[q])) >= 0) return cc;
      }
    }
    return null;
  }

  function matchLine(company, productText) {
    var p = String(productText || '');
    var lines = company.lines || [];
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i];
      var re;
      try { re = new RegExp(ln.m, 'i'); } catch (e) { continue; }
      if (re.test(p)) return ln;
    }
    return null;
  }

  /* 상품군(basket) 판정 — '보장성'은 인보험 전체(실손·재물·단체·펫·연금·저축 제외) */
  var NOT_BOJANG = ['실손', '재물', '단체', '펫', '연금', '저축', '기타'];
  function inBasket(p, kind) {
    if (!p.basket || !p.basket.length) return true;
    for (var i = 0; i < p.basket.length; i++) {
      var b = p.basket[i];
      if (b === kind) return true;
      if (b === '보장성' && NOT_BOJANG.indexOf(kind) < 0) return true;
    }
    return false;
  }

  function capFor(company, line, premium) {
    var cap = company.cap || {};
    var limit = cap.def || 0;
    var label = '';
    if (line && line.cap) { limit = line.cap; label = line.n; }
    else if (cap.items && cap.items.length) {
      for (var i = 0; i < cap.items.length; i++) {
        var it = cap.items[i];
        if (new RegExp(it[0], 'i').test(line ? line.n : '') ) { limit = it[1]; label = it[2] || it[0]; break; }
      }
    }
    var capped = premium;
    var over = false;
    if (limit > 0 && premium > limit) { capped = limit; over = true; }
    return { limit: limit, capped: capped, over: over, label: label };
  }

  function bracketOf(value, br) {
    var got = null;
    (br || []).forEach(function (b) { if (value >= b[0]) got = b; });
    return got;
  }
  function nextOf(value, br) {
    for (var i = 0; i < (br || []).length; i++) if (value < br[i][0]) return br[i];
    return null;
  }

  /* 대화형 계산: 한 건(또는 한 사람의 월 실적) 기준 */
  function evaluate(input) {
    var company = input.company;
    var line = input.line || matchLine(company, input.product || '');
    var premium = Number(input.premium) || 0;
    var term = Number(input.term) || 0;
    var day = Number(input.day) || 0;
    var prev = input.prev || {};     // {progId: 만원}
    var months = input.months || {}; // {progId: [만원,만원,만원]}

    var res = {
      company: company, line: line, premium: premium, capped: premium,
      excluded: [], warnings: [], fy: null, progs: [], total: 0, firm: 0, conditional: 0
    };
    if (!line) {
      res.warnings.push('이 회사 공지 상품표에서 상품을 찾지 못했습니다. 상품명을 조금 더 정확히 알려주시면 다시 계산합니다.');
      return res;
    }
    if (line.ex) {
      res.excluded.push(line.ex);
      return res;
    }
    var t = company.term || {};
    if (t.min && term > 0 && term < t.min) {
      var ex = (t.except || '');
      var isEx = ex && new RegExp(ex.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').split('·').join('|')).test(line.n || '');
      if (!isEx) res.excluded.push('납기 ' + term + '년 — 이 회사는 ' + (t.min - 1 >= 7 && t.min === 8 ? '7년납 이하' : t.min + '년납 미만') + ' 계약이 시상 제외입니다' + (ex ? ' (예외: ' + ex + ')' : ''));
    }
    var cap = capFor(company, line, premium);
    res.capped = cap.capped;
    if (cap.over) res.warnings.push('계약당 한도 ' + won(cap.limit) + '원 적용 — 보험료 ' + won(premium) + '원 중 ' + won(cap.limit) + '원만 실적 인정');

    res.fy = { rate: line.r || 0, amount: Math.round(cap.capped * (line.r || 0) / 100) };

    var counted = cap.capped;
    var man = counted / MAN;

    (company.progs || []).forEach(function (p) {
      var out = { id: p.id || p.n, name: p.n, kind: t2(p.t), deadline: p.dl || '', note: p.note || '', cond: p.cond || '', amount: 0, status: 'none' };
      if (p.t === 'week') {
        if (!inBasket(p, line.k)) { return; }
        if (day && (day < p.day[0] || day > p.day[1])) { out.status = 'out'; out.reason = '계약일이 ' + p.day[0] + '~' + p.day[1] + '일 구간이 아닙니다'; }
        else {
          var br = (p.double && input.doubled) ? p.double.br : p.br;
          out.base = br; out.value = counted;
          fillBracket(out, man, br);
        }
      } else if (p.t === 'month' || p.t === 'special') {
        if (!inBasket(p, line.k)) { return; }
        if (p.need) { out.status = 'need'; out.reason = p.need; return; }
        var br2 = (p.alt && input.altOn) ? p.alt.br : p.br;
        out.base = br2; out.value = counted; fillBracket(out, man, br2);
      } else if (p.t === 'link') {
        if (!inBasket(p, line.k)) { return; }
        var key = p.id || p.n;
        var pv = prev[key];
        out.needPrev = p.prev || null;
        out.needCur = p.cur || null;
        if (pv === undefined || pv === null || pv === '') { out.status = 'need'; return; }
        out.prevValue = Number(pv);
        var curVal = Number(input.curValue != null && input.curValue !== '' ? input.curValue : man);
        out.curValue = curVal;
        var okPrev = !p.prev || out.prevValue >= p.prev.min;
        var okCur = !p.cur || curVal >= p.cur.min;
        if (!okPrev) { out.status = 'fail'; out.reason = p.prev.label + ' 실적이 기준(' + p.prev.min + '만원)에 못 미칩니다'; return; }
        if (!okCur) { out.status = 'fail'; out.reason = p.cur.label + ' 실적이 기준(' + p.cur.min + '만원)에 못 미칩니다'; return; }
        var useVal = p.combine === 'sum' ? (curVal + out.prevValue) : curVal;
        out.value = useVal; out.base = p.br; fillBracket(out, useVal, p.br);
      } else if (p.t === 'months') {
        if (!inBasket(p, line.k)) { return; }
        var mv = months[p.id || p.n];
        out.needMonths = p.months || [];
        if (!mv || mv.length < (p.months || []).length) { out.status = 'need'; return; }
        var minv = Math.min.apply(null, mv.map(Number));
        var passed = true;
        for (var i = 0; i < mv.length; i++) if (!(Number(mv[i]) > 0)) passed = false;
        out.value = minv; out.base = p.br;
        fillBracket(out, minv, p.br);
        if (out.status === 'ok' && p.reward) out.reward = p.reward + ' ' + (bracketOf(minv, p.br) ? bracketOf(minv, p.br)[1] : 0);
      } else if (p.t === 'trip') {
        if (!inBasket(p, line.k)) { return; }
        var tv = months[p.id || p.n];
        out.needMonths = p.months || [];
        if (!tv || tv.length < (p.months || []).length) { out.status = 'need'; return; }
        var mn = Math.min.apply(null, tv.map(Number));
        out.value = mn;
        var idx = -1;
        (p.steps || []).forEach(function (s, i2) { if (mn >= s) idx = i2; });
        if (idx >= 0) { out.status = 'ok'; out.reward = (p.rewards || [])[idx]; out.amount = 0; }
        else out.status = 'fail';
      }
      if (out.status === 'ok') { res.progs.push(out); res.total += out.amount; res.conditional += out.amount; }
      else if (out.status !== 'none') res.progs.push(out);
    });

    return res;
  }

  function fillBracket(out, value, br) {
    var got = bracketOf(value, br);
    var nxt = nextOf(value, br);
    if (got) {
      out.status = 'ok';
      out.amount = got[1] * MAN;
      out.bracket = got;
    } else {
      out.status = 'low';
      out.amount = 0;
    }
    if (nxt) {
      out.next = nxt;
      out.gap = Math.max(0, nxt[0] * MAN - value * MAN);
      out.addAmount = ((nxt[1] - (got ? got[1] : 0)) * MAN);
    }
  }

  function t2(t) {
    return ({ week: '주차 시상', month: '월 구간시상', link: '연계 시상', months: '3개월 연속', trip: '여행·물품', special: '특별시상' })[t] || t;
  }

  /* 엑셀(계약 목록) 계산 — 팀원/회사별 집계 */
  function evaluateRows(rows, options) {
    options = options || {};
    var byAgent = {};
    var totals = { premium: 0, fy: 0, prog: 0, total: 0, rows: 0, excluded: 0, unknown: 0 };
    var exList = [];

    rows.forEach(function (r) {
      var company = findCompany(r.insurer);
      if (!company) { totals.unknown++; exList.push({ row: r, why: '보험사 규칙 없음' }); return; }
      var line = matchLine(company, r.product);
      if (!line) { totals.unknown++; exList.push({ row: r, why: '상품 분류 없음' }); return; }
      var rec = { company: company, line: line, premium: Number(r.premium) || 0, day: r.day || 0, term: r.term || 0 };
      if (line.ex) { totals.excluded++; exList.push({ row: r, why: line.ex }); return; }
      var t = company.term || {};
      if (t.min && rec.term > 0 && rec.term < t.min) {
        var exs = (t.except || '');
        var isEx = exs && new RegExp(exs.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').split('·').join('|')).test(line.n || '');
        if (!isEx) { totals.excluded++; exList.push({ row: r, why: '납기 ' + rec.term + '년 미달' }); return; }
      }
      if (!/^정상/.test(r.status || '정상')) { totals.excluded++; exList.push({ row: r, why: (r.status || '') + ' 계약' }); return; }
      var cap = capFor(company, line, rec.premium);
      rec.counted = cap.capped;
      rec.fy = Math.round(cap.capped * (line.r || 0) / 100);

      var key = (r.agent || '(이름없음)') + '||' + company.id;
      var cell = byAgent[key];
      if (!cell) {
        cell = byAgent[key] = { agent: r.agent || '(이름없음)', company: company, premium: 0, fy: 0, progs: {}, counted: [] };
      }
      cell.premium += rec.counted;
      cell.fy += rec.fy;
      cell.counted.push(rec);
      totals.rows++; totals.premium += rec.counted; totals.fy += rec.fy;
    });

    var agents = {};
    Object.keys(byAgent).forEach(function (k) {
      var cell = byAgent[k];
      cell.progList = [];
      (cell.company.progs || []).forEach(function (p) {
        var v = 0, idx;
        if (p.need) {
          cell.progList.push({ name: p.n, kind: t2(p.t), value: 0, amount: 0, pending: true, note: p.need, deadline: p.dl || '', cond: p.cond || '' });
          return;
        }
        if (p.t === 'week' || p.t === 'month' || p.t === 'special') {
          cell.counted.forEach(function (rec) {
            if (!inBasket(p, rec.line.k)) return;
            if (p.t === 'week' && !(rec.day >= p.day[0] && rec.day <= p.day[1])) return;
            v += rec.counted;
          });
          var got = bracketOf(v / MAN, p.br);
          var nxt = nextOf(v / MAN, p.br);
          cell.progList.push({ name: p.n, kind: t2(p.t), value: v, amount: got ? got[1] * MAN : 0, next: nxt, gap: nxt ? nxt[0] * MAN - v : 0, deadline: p.dl || '', cond: p.cond || '' });
          cell.progs[p.n] = got ? got[1] * MAN : 0;
        } else if (p.t === 'link' || p.t === 'months' || p.t === 'trip') {
          cell.progList.push({ name: p.n, kind: t2(p.t), value: 0, amount: 0, pending: true, note: p.prev ? (p.prev.label + ' 실적 입력 필요') : ((p.months || []).join('·') + ' 실적 입력 필요'), deadline: p.dl || '', cond: p.cond || '' });
        }
      });
      cell.progSum = cell.progList.reduce(function (s, x) { return s + (x.amount || 0); }, 0);
      cell.total = cell.fy + cell.progSum;
      var a = agents[cell.agent] || (agents[cell.agent] = { name: cell.agent, cells: [], fy: 0, prog: 0, total: 0, premium: 0 });
      a.cells.push(cell);
      a.fy += cell.fy; a.prog += cell.progSum; a.total += cell.total; a.premium += cell.premium;
    });

    var list = Object.keys(agents).map(function (k) { return agents[k]; }).sort(function (x, y) { return y.total - x.total; });
    list.forEach(function (a) { totals.prog += a.prog; });
    totals.total = totals.fy + totals.prog;
    return { agents: list, totals: totals, excludedList: exList };
  }

  global.CORE = {
    companies: companies,
    findCompany: findCompany,
    matchLine: matchLine,
    evaluate: evaluate,
    evaluateRows: evaluateRows,
    bracketOf: bracketOf,
    inBasket: inBasket,
    nextOf: nextOf,
    won: won
  };
})(window);
