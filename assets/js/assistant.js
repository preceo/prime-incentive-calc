/* =========================================================================
 * 대화형 시책 비서 — 회사 → 상품 → 보험료 → 납기 → 계약일 → 연계 실적 순으로 되묻고 계산합니다.
 * ========================================================================= */
(function () {
  'use strict';
  var C = window.CORE;
  var MAN = 10000;
  var el = function (id) { return document.getElementById(id); };
  var chat, chips, input, form, state;

  function reset() {
    state = { step: 'company', company: null, line: null, product: '', premium: 0, term: 0, day: 0, prev: {}, months: {}, skip: {}, queue: [], curProg: null, monthIdx: 0 };
  }

  function bubble(html, who) {
    var d = document.createElement('div');
    d.className = 'msg ' + (who || 'bot');
    d.innerHTML = html;
    chat.appendChild(d);
    chat.scrollTop = chat.scrollHeight;
    return d;
  }
  function say(html) { return bubble(html, 'bot'); }
  function me(txt) { return bubble(escapeHtml(txt), 'me'); }
  function escapeHtml(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  function setChips(list, cls) {
    chips.innerHTML = '';
    (list || []).forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip ' + (cls || '');
      b.textContent = c.label;
      b.onclick = function () { handle(c.value, c.label); };
      chips.appendChild(b);
    });
  }

  function start() {
    reset();
    chat.innerHTML = '';
    say('<b>팀장님 돈 많이 버세요</b> — 2026년 12월 시책 비서입니다.<br>회사 · 상품 · 보험료를 알려주시면 <b>익월 시상 + 주차·연계 시상</b>을 계산해 드리고, <b>지난달·지난주 실적</b>이 필요한 시상은 제가 되물어볼게요.');
    askCompany();
  }

  function askCompany() {
    state.step = 'company';
    say('어느 보험사 계약인가요?');
    var son = C.companies().filter(function (c) { return c.cat === '손해'; });
    var life = C.companies().filter(function (c) { return c.cat === '생명'; });
    var list = son.map(function (c) { return { label: c.short, value: c.id }; })
      .concat(life.map(function (c) { return { label: '🌸 ' + c.short, value: c.id }; }));
    setChips(list);
    setInputHint('보험사 이름을 직접 입력해도 됩니다 (예: KB손해)');
  }

  function chooseCompany(id) {
    var c = C.companies().filter(function (x) { return x.id === id || x.name === id || x.short === id; })[0];
    if (!c) return false;
    state.company = c; state.step = 'product';
    say('<b>' + c.name + '</b> (' + c.pages + ')<br>' + c.head);
    var kinds = [];
    (c.lines || []).forEach(function (l) { if (l.r > 0 && kinds.indexOf(l.n) < 0) kinds.push(l.n); });
    say('어떤 상품인가요? 대표 상품을 골라주세요.');
    setChips(kinds.slice(0, 10).map(function (n) { return { label: n, value: 'P:' + n }; }));
    setInputHint('상품명을 입력하세요 (예: ' + ((c.lines && c.lines[0] && c.lines[0].n) || '종신보험') + ')');
    return true;
  }

  function chooseProduct(txt) {
    var line = C.matchLine(state.company, txt);
    if (!line) {
      say('그 상품명은 ' + state.company.name + ' 12월 공지 상품표에서 찾지 못했어요. 상품명을 조금 더 정확히 알려주시거나, 아래에서 골라주세요.<br><span class="muted">공지에 없는 상품은 시상률이 확인되지 않아 계산하지 않습니다.</span>');
      var kinds = [];
      (state.company.lines || []).forEach(function (l) { if (l.r > 0 && kinds.indexOf(l.n) < 0) kinds.push(l.n); });
      setChips(kinds.slice(0, 10).map(function (n) { return { label: n, value: 'P:' + n }; }));
      return;
    }
    state.line = line; state.product = txt;
    if (line.ex) {
      say('⚠️ <b>' + line.n + '</b> — ' + line.ex + '<br>이 상품은 시상 대상이 아닙니다. 다른 상품으로 다시 알려주세요.');
      setChips([{ label: '다른 상품으로', value: 'RESTART_PRODUCT' }]);
      return;
    }
    say('<b>' + line.n + '</b> — 익월(초년도) 시상률 <b>' + line.r + '%</b>' + (line.note ? '<br><span class="muted">' + line.note + '</span>' : ''));
    askPremium();
  }

  function askPremium() {
    state.step = 'premium';
    say('월납 보험료는 얼마인가요? (원 단위)');
    setChips(['5만', '10만', '20만', '30만', '50만', '100만'].map(function (v) {
      return { label: v + '원', value: 'N:' + (parseInt(v) * MAN) };
    }));
    setInputHint('예: 120000 또는 12만');
  }

  function askTerm() {
    state.step = 'term';
    say('납입기간(납기)은 몇 년인가요? 납기 제외 기준을 함께 확인할게요.');
    setChips(['5년', '7년', '10년', '15년', '20년', '종신'].map(function (v) {
      return { label: v, value: 'T:' + v };
    }));
  }

  function askDay() {
    state.step = 'day';
    say('계약일(입금일)은 12월 며칠인가요? 주차 시상 구간을 가릅니다.');
    setChips([
      { label: '1~6일', value: 'D:3' }, { label: '7~13일', value: 'D:10' }, { label: '14~20일', value: 'D:17' },
      { label: '21~27일', value: 'D:25' }, { label: '28~31일', value: 'D:30' }
    ]);
  }

  function computeNext() {
    var company = state.company;
    var progs = (company.progs || []).filter(function (p) {
      if (p.t !== 'link' && p.t !== 'months' && p.t !== 'trip') return false;
      if (!C.inBasket(p, state.line.k)) return false;
      return true;
    });
    state.queue = progs.slice();
    state.curProg = null; state.monthIdx = 0;
    askNextNeed();
  }

  function askNextNeed() {
    var p = state.queue.shift();
    while (p && state.skip[p.id || p.n]) { p = state.queue.shift(); }
    if (!p) { render(); return; }
    state.curProg = p;
    if (p.t === 'link') {
      state.step = 'prev';
      var lbl = (p.prev && p.prev.label) || '지난 기간';
      say('“' + p.n + '” 은(는) 두 기간 실적이 모두 필요합니다.<br><b>' + lbl + '</b>에 이 상품군으로 얼마 하셨어요? <span class="muted">(없으면 0)</span>');
      setChips([{ label: '0원', value: 'V:0' }].concat([5, 10, 20, 30, 50].map(function (n) { return { label: n + '만', value: 'V:' + (n * MAN) }; })).concat([{ label: '건너뛰기', value: 'SKIP' }, { label: '결과만 보기', value: 'RESULT' }]));
      setInputHint(p.prev.min ? ('기준 ' + p.prev.min + '만원 이상') : '실적 입력');
    } else if (p.t === 'months' || p.t === 'trip') {
      state.step = 'months';
      state.monthIdx = 0;
      state.months[p.id || p.n] = [];
      askMonth();
    }
  }

  function askMonth() {
    var p = state.curProg;
    var labels = p.months || [];
    if (state.monthIdx >= labels.length) { askNextNeed(); return; }
    say('<b>' + p.n + '</b> — <b>' + labels[state.monthIdx] + '</b> 실적은 얼마였나요? (만원)');
    setChips([{ label: '0원', value: 'M:0' }].concat([10, 20, 30, 50, 70].map(function (n) { return { label: n + '만', value: 'M:' + (n * MAN) }; })).concat([{ label: '건너뛰기', value: 'SKIP' }, { label: '결과만 보기', value: 'RESULT' }]));
    setInputHint('금액 입력 (만원 단위)');
  }

  function parseAmount(txt) {
    var s = String(txt).replace(/[,\s원]/g, '');
    var m = s.match(/([\d.]+)\s*만/);
    if (m) return Number(m[1]) * MAN;
    var n = Number(s.replace(/[^\d.]/g, ''));
    if (!isFinite(n) || n <= 0) return NaN;
    return n < 1000 ? n * MAN : n;
  }

  /* ---------------------------------------------------------------- render */
  function render() {
    var company = state.company, line = state.line;
    var res = C.evaluate({
      company: company, line: line, product: state.product, premium: state.premium,
      term: state.term, day: state.day, prev: state.prev, months: state.months, curValue: state.curValue
    });
    state.step = 'done';

    var html = '<div class="card">';
    html += '<div class="card-h"><b>' + company.name + '</b> · ' + line.n + '<span class="pill">' + (state.term ? state.term + '년납' : '납기 미입력') + '</span><span class="pill">월 ' + C.won(state.premium) + '원</span></div>';

    if (res.excluded.length) {
      html += '<div class="warn">⛔ 시상 제외<br>' + res.excluded.map(function (e) { return '· ' + e; }).join('<br>') + '</div></div>';
      chat.insertAdjacentHTML('beforeend', wrapMsg(html)); returnBottom();
      followUp(); return;
    }

    html += '<div class="row big"><span>익월(초년도) 시상</span><b>' + C.won(res.fy.amount) + '원</b></div>';
    html += '<div class="sub">' + C.won(res.capped) + '원 × ' + res.fy.rate + '%</div>';

    if (res.progs.length) {
      html += '<div class="sep"></div>';
      res.progs.forEach(function (p) {
        if (p.status === 'ok') {
          html += '<div class="row"><span>' + p.name + (p.deadline ? ' <span class="dl">' + p.deadline + ' 마감</span>' : '') + '</span><b>' + (p.amount ? C.won(p.amount) + '원' : (p.reward || '달성')) + '</b></div>';
          if (p.bracket) html += '<div class="sub">' + p.bracket[0] + '만원↑ → ' + p.bracket[1] + '만원' + (p.cond ? ' · ' + p.cond : '') + '</div>';
          if (p.next && p.gap > 0) html += '<div class="tip">💡 ' + C.won(p.gap) + '원만 더 채우면 다음 구간(' + p.next[1] + '만원) — +' + C.won(p.addAmount) + '원</div>';
        } else if (p.status === 'low') {
          html += '<div class="row dim"><span>' + p.name + '</span><b>구간 미달</b></div>';
          if (p.next) html += '<div class="tip">💡 ' + p.next[0] + '만원부터 ' + p.next[1] + '만원 — ' + C.won(p.gap) + '원 남았습니다</div>';
        } else if (p.status === 'need') {
          html += '<div class="row dim"><span>' + p.name + '</span><b>실적 입력 시 계산</b></div>';
          if (p.needPrev) html += '<div class="sub">' + p.needPrev.label + ' 실적이 필요합니다 (비서에게 다시 물어보세요)</div>';
        } else if (p.status === 'fail') {
          html += '<div class="row dim"><span>' + p.name + '</span><b>조건 미달</b></div><div class="sub">' + (p.reason || '') + '</div>';
        } else if (p.status === 'out') {
          html += '<div class="row dim"><span>' + p.name + '</span><b>기간 아님</b></div><div class="sub">' + (p.reason || '') + '</div>';
        }
      });
    }

    html += '<div class="sep"></div>';
    html += '<div class="row total"><span>합계(이 건 기준)</span><b>' + C.won(res.total + res.fy.amount) + '원</b></div>';
    if (res.conditional) html += '<div class="sub">그중 ' + C.won(res.conditional) + '원은 13회차 유지가 조건입니다.</div>';

    if (res.warnings.length) html += '<div class="warn soft">' + res.warnings.map(function (w) { return '· ' + w; }).join('<br>') + '</div>';
    if ((company.out || []).length) {
      html += '<details class="ex"><summary>이 회사 실적 제외 기준 보기</summary><ul>' + company.out.map(function (o) { return '<li>' + o + '</li>'; }).join('') + '</ul>' +
        (company.cap && company.cap.note ? '<p class="sub">한도: ' + company.cap.note + '</p>' : '') +
        (company.term && company.term.note ? '<p class="sub">납기: ' + company.term.note + '</p>' : '') +
        (company.comp && company.comp.note ? '<p class="sub">보장구성비: ' + company.comp.note + '</p>' : '') + '</details>';
    }
    if ((company.tip || []).length) html += '<div class="tipbox">💡 ' + company.tip.join('<br>💡 ') + '</div>';
    html += '</div>';

    chat.insertAdjacentHTML('beforeend', wrapMsg(html));
    returnBottom();
    followUp();
  }

  function wrapMsg(html) { return '<div class="msg bot">' + html + '</div>'; }
  function returnBottom() { chat.scrollTop = chat.scrollHeight; }

  function followUp() {
    say('다른 건도 계산해 볼까요?');
    setChips([{ label: '🔄 새로 계산', value: 'RESET' }, { label: '📅 이번 주 마감', value: 'CMD:week' }, { label: '🔗 연계시상 보기', value: 'CMD:link' }]);
    setInputHint('보험사 이름을 입력하면 처음부터 다시 시작합니다');
  }

  /* ---------------------------------------------------------------- input */
  function handle(value, label) {
    if (label) me(label);
    if (value === 'RESET') { start(); return; }
    if (value === 'SKIP') { state.skip[state.curProg.id || state.curProg.n] = true; askNextNeed(); return; }
    if (value === 'RESULT') { render(); return; }
    if (value === 'RESTART_PRODUCT') { state.step = 'product'; askProductAgain(); return; }
    if (value.indexOf('CMD:') === 0) { command(value.slice(4)); return; }

    if (value.indexOf('P:') === 0) { chooseProduct(value.slice(2)); return; }
    if (value.indexOf('N:') === 0) { setPremium(Number(value.slice(2))); return; }
    if (value.indexOf('T:') === 0) { setTerm(value.slice(2)); return; }
    if (value.indexOf('D:') === 0) { setDay(Number(value.slice(2))); return; }
    if (value.indexOf('V:') === 0) { setPrev(Number(value.slice(2))); return; }
    if (value.indexOf('CUR:') === 0) { setCur(Number(value.slice(4))); return; }
    if (value.indexOf('M:') === 0) { setMonth(Number(value.slice(2))); return; }
    if (state.step === 'company' || state.step === 'done') { chooseCompany(value); }
  }

  function askProductAgain() {
    var c = state.company;
    var kinds = [];
    (c.lines || []).forEach(function (l) { if (l.r > 0 && kinds.indexOf(l.n) < 0) kinds.push(l.n); });
    setChips(kinds.slice(0, 10).map(function (n) { return { label: n, value: 'P:' + n }; }));
  }

  function setPremium(n) {
    state.premium = n; askTerm();
  }
  function setTerm(v) {
    state.term = v === '종신' ? 99 : parseInt(v, 10) || 0;
    askDay();
  }
  function setDay(d) {
    state.day = d;
    var chk = C.evaluate({ company: state.company, line: state.line, product: state.product, premium: state.premium, term: state.term, day: d, prev: {}, months: {} });
    if (chk.excluded.length) { render(); return; }
    computeNext();
  }
  function setPrev(manwon) {
    var p = state.curProg;
    state.prev[p.id || p.n] = manwon / MAN;
    if (p.cur) {
      state.step = 'cur';
      say('<b>' + p.cur.label + '</b>에는 이 상품군으로 합산 <b>얼마</b> 찍으셨나요(찍으실 건가요)?<br><span class="muted">이 계약만 있으면 “이 건만”을 눌러 주세요.</span>');
      setChips([{ label: '이 건만 (' + Math.round((state.line.cap ? Math.min(state.premium, state.line.cap) : state.premium) / MAN) + '만)', value: 'CUR:-1' },
        { label: '10만', value: 'CUR:10' }, { label: '20만', value: 'CUR:20' }, { label: '30만', value: 'CUR:30' }, { label: '50만', value: 'CUR:50' }, { label: '100만', value: 'CUR:100' }, { label: '결과만 보기', value: 'RESULT' }]);
      return;
    }
    askNextNeed();
  }
  function setCur(manwon) {
    state.curValue = manwon < 0 ? '' : manwon;
    askNextNeed();
  }
  function setMonth(manwon) {
    var p = state.curProg;
    var key = p.id || p.n;
    state.months[key] = state.months[key] || [];
    state.months[key].push(manwon / MAN);
    state.monthIdx++;
    askMonth();
  }

  function typed(text) {
    var t = text.trim();
    if (!t) return;
    me(t);
    if (/새로|처음|리셋/.test(t)) { start(); return; }
    if (/이번\s*주|마감/.test(t)) { command('week'); return; }
    if (/연계/.test(t)) { command('link'); return; }

    if (state.step === 'done' || state.step === 'company') {
      var c = C.findCompany(t);
      if (c) { chooseCompany(c.id); return; }
    }
    if (state.step === 'product') {
      var cand = C.findCompany(t);
      if (cand && cand.id !== (state.company && state.company.id)) { chooseCompany(cand.id); return; }
      chooseProduct(t); return;
    }
    if (state.step === 'premium') {
      var amt = parseAmount(t);
      if (isFinite(amt)) { setPremium(amt); return; }
      say('금액을 숫자로 알려주세요. 예: 120000 또는 12만');
      return;
    }
    if (state.step === 'term') {
      var y = t.match(/(\d+)\s*년/);
      if (/종신/.test(t)) { setTerm('종신'); return; }
      if (y) { setTerm(y[1]); return; }
      say('납기를 숫자로 알려주세요. 예: 10년');
      return;
    }
    if (state.step === 'day') {
      var d = t.match(/(\d{1,2})\s*일/);
      if (d) { setDay(Number(d[1])); return; }
      say('며칠인지 알려주세요. 예: 5일');
      return;
    }
    if (state.step === 'cur') {
      var ca = parseAmount(t);
      if (isFinite(ca)) { setCur(ca / MAN); return; }
      say('금액을 알려주세요. 예: 20만');
      return;
    }
    if (state.step === 'prev') {
      var a = parseAmount(t);
      if (isFinite(a)) { setPrev(a); return; }
      say('금액을 알려주세요. 예: 10만');
      return;
    }
    if (state.step === 'months') {
      var b = parseAmount(t);
      if (isFinite(b)) { setMonth(b); return; }
      say('금액을 알려주세요. 예: 20만');
      return;
    }
    var c2 = C.findCompany(t);
    if (c2) { chooseCompany(c2.id); return; }
    say('보험사 이름이나 상품명을 알려주세요. 예: “KB손해 온가족든든 12만 10년납”.');
  }

  /* ---------------------------------------------------------------- commands */
  function command(cmd) {
    if (cmd === 'week') {
      var rows = [];
      C.companies().forEach(function (c) {
        (c.progs || []).forEach(function (p) {
          if (p.dl) rows.push({ c: c, p: p });
        });
      });
      var dm = function (x) { var a = x.p.dl.split('/'); return Number(a[0]) * 100 + Number(a[1] || 0); };
      rows.sort(function (a, b) { return dm(a) - dm(b) || a.c.short.localeCompare(b.c.short); });
      var html = '<div class="card"><div class="card-h"><b>12월 주차·연계 마감 일정</b></div>';
      var cur = '';
      rows.forEach(function (r) {
        if (r.p.dl !== cur) { cur = r.p.dl; html += '<div class="dlhead">' + cur + ' 까지</div>'; }
        html += '<div class="row small"><span>' + r.c.short + ' · ' + r.p.n + '</span><b>' + (r.p.t === 'link' ? '연계' : r.p.t === 'months' ? '3개월' : '주차') + '</b></div>';
        if (r.p.prev) html += '<div class="sub">' + r.p.prev.label + ' → ' + r.p.cur.label + '</div>';
      });
      html += '</div>';
      chat.insertAdjacentHTML('beforeend', wrapMsg(html));
      returnBottom();
      return;
    }
    if (cmd === 'link') {
      var html2 = '<div class="card"><div class="card-h"><b>연계·연속가동 시상 한눈에</b></div>';
      C.companies().forEach(function (c) {
        var ls = (c.progs || []).filter(function (p) { return p.t === 'link' || p.t === 'months'; });
        if (!ls.length) return;
        html2 += '<div class="grp">' + c.short + '</div>';
        ls.forEach(function (p) {
          html2 += '<div class="row small"><span>' + p.n + '</span><b>' + (p.dl || '') + '</b></div>';
          if (p.prev) html2 += '<div class="sub">' + p.prev.label + ' ' + (p.prev.min || 0) + '만↑ → ' + p.cur.label + ' 기준</div>';
          if (p.br) html2 += '<div class="sub">' + p.br.map(function (b) { return b[0] + '만↑ ' + b[1] + '만원'; }).join(' · ') + '</div>';
        });
      });
      html2 += '</div>';
      chat.insertAdjacentHTML('beforeend', wrapMsg(html2));
      returnBottom();
      return;
    }
  }

  function setInputHint(t) { input.placeholder = t; }

  document.addEventListener('DOMContentLoaded', function () {
    chat = el('chat'); chips = el('chips'); input = el('chatInput'); form = el('chatForm');
    if (!chat) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value; input.value = '';
      if (v && v.trim()) typed(v);
    });
    el('btnReset').addEventListener('click', start);
    start();
  });
})();
