/* =========================================================================
 * 화면 렌더링 · 업로드 처리
 * ========================================================================= */
(function (global) {
  'use strict';

  var state = {
    result: null,
    month: null,
    fileName: '',
    sheet: '',
    excludeSelf: true,
    prev: {},
    activeAgent: null,
    tab: 'dash',
    insFilter: {}
  };

  var $ = function (s, root) { return (root || document).querySelector(s); };
  var $$ = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); };

  /* ---------- formatting ---------- */
  function fmt(n) {
    n = Math.round(Number(n) || 0);
    return n.toLocaleString('ko-KR');
  }
  function won(n) { return fmt(n) + '원'; }
  function man(n) {
    n = Number(n) || 0;
    if (n === 0) return '0원';
    var v = n / 10000;
    return (Math.round(v * 10) / 10).toLocaleString('ko-KR') + '만원';
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function monthLabel(mk) {
    if (!mk) return '기준월 미확인';
    var p = mk.split('-');
    return p[0] + '년 ' + Number(p[1]) + '월';
  }
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('on');
    setTimeout(function () { t.classList.remove('on'); }, 2200);
  }

  /* ---------- upload ---------- */
  var pickedFile = null;

  function initUpload() {
    var dz = $('#dropzone'), fi = $('#fileInput'), fn = $('#fileName');
    fi.addEventListener('change', function () {
      if (fi.files && fi.files[0]) pick(fi.files[0]);
    });
    ['dragenter', 'dragover'].forEach(function (ev) {
      dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('drag'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('drag'); });
    });
    dz.addEventListener('drop', function (e) {
      if (e.dataTransfer.files && e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]);
    });

    function pick(f) {
      pickedFile = f;
      fn.textContent = '📎 ' + f.name + ' (' + Math.round(f.size / 1024) + 'KB)';
      fn.classList.remove('hidden');
      dz.classList.add('has-file');
      setStatus('', '');
      var m = f.name.match(/(\d{2})년\s*(\d{1,2})월/);
      if (m && !$('#pw').value) { /* 안내만 */ }
    }

    $('#pwToggle').addEventListener('click', function () {
      var pw = $('#pw');
      if (pw.type === 'password') { pw.type = 'text'; this.textContent = '숨기기'; }
      else { pw.type = 'password'; this.textContent = '보기'; }
    });

    $('#analyzeBtn').addEventListener('click', analyze);
    $('#pw').addEventListener('keydown', function (e) { if (e.key === 'Enter') analyze(); });

    $('#reloadBtn').addEventListener('click', function () {
      $('#screen-main').classList.add('hidden');
      $('#screen-upload').classList.remove('hidden');
      window.scrollTo(0, 0);
    });
  }

  function setStatus(msg, type) {
    var el = $('#uploadStatus');
    el.textContent = msg;
    el.className = 'status' + (type ? ' ' + type : '');
  }

  function analyze() {
    if (!pickedFile) { setStatus('계약조회 엑셀 파일을 먼저 선택해 주세요.', 'err'); return; }
    var btn = $('#analyzeBtn');
    btn.disabled = true;
    setStatus('파일을 여는 중입니다… (파일은 이 브라우저 안에서만 처리됩니다)', '');

    var t0 = Date.now();
    var reader = new FileReader();
    reader.onerror = function () {
      btn.disabled = false;
      setStatus('파일을 읽지 못했습니다. 다시 시도해 주세요.', 'err');
    };
    reader.onload = function () {
      var buf = reader.result;
      setStatus('암호를 확인하고 시트를 읽는 중입니다…', '');
      setTimeout(function () {
        global.PRIME_CRYPTO.openFile(buf, $('#pw').value.trim())
          .then(function (out) {
            var wb = global.XLSX.read(out.bytes, { type: 'array', cellDates: false });
            var parsed = global.PRIME_ENGINE.readSheet(wb);
            if (!parsed.contracts.length) throw new Error('계약 행을 찾지 못했습니다. 시트 형식을 확인해 주세요.');
            state.month = parsed.month;
            state.sheet = parsed.sheet;
            state.fileName = pickedFile.name;
            render(parsed.contracts);
            btn.disabled = false;
            setStatus('', '');
          })
          .catch(function (err) {
            btn.disabled = false;
            setStatus(err && err.message ? err.message : '파일을 열지 못했습니다.', 'err');
          });
      }, 30);
    };
    reader.readAsArrayBuffer(pickedFile);
  }

  /* ---------- render result ---------- */
  function render(contracts) {
    state.result = global.PRIME_ENGINE.evaluate(contracts, {
      excludeSelf: state.excludeSelf,
      prev: state.prev
    });
    state.agents = state.result.agents;
    if (!state.activeAgent || !state.result.agents.some(function (a) { return a.name === state.activeAgent; })) {
      state.activeAgent = state.result.agents.length ? state.result.agents[0].name : null;
    }
    $('#screen-upload').classList.add('hidden');
    $('#screen-main').classList.remove('hidden');
    window.scrollTo(0, 0);

    $('#monthChip').textContent = monthLabel(state.month);
    $('#fileMeta').textContent = state.fileName + ' · ' + state.result.totals.count + '건';
    renderKpis();
    renderDashboard();
    renderAgentTabs();
    renderAgentDetail();
    renderRules();
    renderDev();
  }

  function renderKpis() {
    var t = state.result.totals;
    var boxes = [
      { k: '인정 보험료', v: fmt(t.premium), u: '원', s: '계약 ' + insCount() + '개사 · 인정 ' + t.eligibleCount + '건 · 제외 ' + t.excluded + '건' + ((t.count - t.eligibleCount - t.excluded) > 0 ? ' · 대상 외 ' + (t.count - t.eligibleCount - t.excluded) + '건' : '') },
      { k: '익월 시상 (확정)', v: fmt(t.first), u: '원', s: '정상 계약 · 초년도 기준', hl: true },
      { k: '2차년 시상 (예상)', v: fmt(t.second), u: '원', s: '13회차 유지 조건', gold: true },
      { k: '합계', v: fmt(t.total), u: '원', s: '익월 + 2차년' }
    ];
    $('#kpis').innerHTML = boxes.map(function (b) {
      return '<div class="kpi' + (b.hl ? ' hl' : '') + (b.gold ? ' gold' : '') + '">' +
        '<div class="k">' + b.k + '</div>' +
        '<div class="v">' + b.v + '<small>' + b.u + '</small></div>' +
        '<div class="s">' + b.s + '</div></div>';
    }).join('');
  }

  function manShort(n) {
    n = Number(n) || 0;
    if (n === 0) return '0';
    var v = n / 10000;
    return (v >= 100 ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString('ko-KR') + '만';
  }

  function shortIns(n) {
    return String(n).replace('KB손해보험', 'KB손해').replace('메리츠화재', '메리츠').replace('라이나생명', '라이나');
  }
  function shortProg(n) {
    return String(n)
      .replace(/\s*시상.*$/, '')
      .replace('보장성 인보험 주차합산', '보장성 주차')
      .replace('보장성 인보험 가동', '가동')
      .replace('주력상품 주차합산', '주력 주차')
      .replace('주력보종 합산', '주력보종')
      .replace('설계사 건강보험 구간 합산', '건강보험 구간')
      .replace(/^KB멤버스.*$/, 'KB멤버스')
      .replace(/^MC Plus.*$/, 'MC Plus');
  }

  function renderDashboard() {
    var agents = state.result.agents;
    var max = Math.max.apply(null, agents.map(function (a) { return a.total; }).concat([1]));
    var html = agents.map(function (a) {
      var fw = Math.round(a.first / max * 100), sw = Math.round(a.second / max * 100);
      var hint = '';
      if (a.gaps.length) {
        var g = a.gaps[0];
        hint = '<div class="ac-gap">' +
          '<div class="acg-top"><span class="k">다음 구간까지</span>' +
          '<span class="v">' + man(g.gap) + ' <small>부족</small></span></div>' +
          '<div class="acg-sub">' + esc(shortIns(g.insurer)) + ' ' + esc(shortProg(g.program)) + ' ' + esc(g.label || '') +
          (g.pending ? ' · 조건부' : '') + '</div>' +
          '<div class="acg-add">달성 시 <b>+' + man(g.addAmount) + '</b></div></div>';
      } else {
        var pend = [];
        Object.keys(a.byInsurer).forEach(function (id) {
          a.byInsurer[id].pending.forEach(function (p) { pend.push(p.text); });
        });
        hint = '<div class="ac-hint todo">' + (pend.length ? esc(pend[0]) : '추가 달성 구간 없음') + '</div>';
      }
      return '<div class="agent-card" data-agent="' + esc(a.name) + '">' +
        '<div class="ac-top"><div class="avatar">' + esc(a.name.charAt(0)) + '</div>' +
        '<div><div class="ac-name">' + esc(a.name) + '</div>' +
        '<div class="ac-meta">인정 ' + a.contracts.filter(function (c) { return c.eligible; }).length + '건 · ' + won(a.premium) + '</div></div></div>' +
        '<div class="ac-money"><div class="lab">합계</div><div class="amt">' + won(a.total) + '</div></div>' +
        '<div class="ac-sub">익월 ' + manShort(a.first) + ' · 2차년 ' + manShort(a.second) + '</div>' +
        '<div class="ac-bar"><i class="f" style="width:' + fw + '%"></i><i class="s" style="width:' + sw + '%"></i></div>' +
        hint + '</div>';
    }).join('');
    $('#teamGrid').innerHTML = html;
    renderInsSummary();
    $$('.agent-card').forEach(function (card) {
      card.addEventListener('click', function () {
        state.activeAgent = card.getAttribute('data-agent');
        switchTab('agent');
        renderAgentTabs();
        renderAgentDetail();
        window.scrollTo(0, 0);
      });
    });

    $('#dashNote').innerHTML =
      '<b>읽는 법</b> · 익월 시상은 정상 유지 계약의 초년도 시상률로 계산한 확정 예상액이고, 2차년 시상은 13회차 유지 조건이 붙은 예상액입니다. ' +
      '본인계약 의심 ' + selfCount() + '건은 기본으로 제외했습니다. ' +
      '<button class="btn-ghost" id="toggleSelf" style="margin-left:6px;padding:6px 10px;font-size:11.5px">' +
      (state.excludeSelf ? '본인계약 포함해 보기' : '본인계약 다시 제외') + '</button>';
    var tg = $('#toggleSelf');
    if (tg) tg.addEventListener('click', function () {
      state.excludeSelf = !state.excludeSelf;
      render(state.result.contracts);
    });
  }

  function selfCount() {
    return state.result.contracts.filter(function (c) { return c.selfSuspect && c.insRule; }).length;
  }

  /* 이번 달 계약이 있는 보험사 수 */
  function insCount() {
    return (global.PRIME_RULES || []).filter(function (r) {
      return state.result.agents.some(function (a) { return !!a.byInsurer[r.id]; });
    }).length;
  }

  /* 보험사별 총괄 정리 — 팀 전체(모든 팀원) 합산 */
  function renderInsSummary() {
    var rules = global.PRIME_RULES || [];
    var rows = [], sum = { count: 0, premium: 0, first: 0, second: 0, total: 0 };
    rules.forEach(function (rule) {
      var row = { id: rule.id, name: rule.name, short: rule.short, color: rule.color, count: 0, premium: 0, first: 0, second: 0, total: 0, pending: 0, agents: 0 };
      state.result.agents.forEach(function (a) {
        var b = a.byInsurer[rule.id];
        if (!b) return;
        row.agents++;
        row.count += b.contracts.filter(function (c) { return c.eligible; }).length;
        row.premium += b.premium; row.first += b.first; row.second += b.second;
        row.pending += b.secondPending || 0;
      });
      row.total = row.first + row.second;
      /* 인정 건이 있거나 금액이 잡힌 회사만 표로 올린다 */
      if (row.agents > 0 && (row.count > 0 || row.total > 0)) rows.push(row);
    });
    rows.sort(function (x, y) { return y.total - x.total; });
    rows.forEach(function (r) {
      sum.count += r.count; sum.premium += r.premium; sum.first += r.first; sum.second += r.second;
    });
    sum.total = sum.first + sum.second;

    /* 이번 달 실적이 0건인 회사는 표를 늘리지 않고 한 줄로 정리한다 */
    var used = {};
    rows.forEach(function (r) { used[r.id] = 1; });
    var exNames = rules.filter(function (rule) {
      return !used[rule.id] && state.result.agents.some(function (a) { return !!a.byInsurer[rule.id]; });
    }).map(function (rule) {
      var n = 0;
      state.result.agents.forEach(function (a) { if (a.byInsurer[rule.id]) n += a.byInsurer[rule.id].contracts.length; });
      return rule.short + ' ' + n + '건';
    });
    var zero = rules.filter(function (rule) {
      return !used[rule.id] && !state.result.agents.some(function (a) { return !!a.byInsurer[rule.id]; });
    }).map(function (rule) { return rule.short || rule.name; });

    var h = '<div class="sumcard">' +
      '<div class="sc-head"><div><h3>회사별 총괄 정리</h3><div class="sc-sub">팀 전체 합산 · ' + esc(state.month ? monthLabel(state.month) : '') + '</div></div></div>' +
      '<div class="sc-wrap"><table class="sumtbl"><thead><tr>' +
      '<th class="l">보험사</th><th>인정 건수</th><th>인정 보험료</th><th>익월(확정)</th><th>2차년(예상)</th><th>합계</th>' +
      '</tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td class="l"><span class="ins-dot" style="background:' + r.color + '"></span>' + esc(r.name) + '</td>' +
          '<td>' + r.count + '건</td><td>' + won(r.premium) + '</td><td>' + won(r.first) + '</td><td>' + won(r.second) + '</td>' +
          '<td class="b">' + won(r.total) + '</td></tr>';
      }).join('') +
      '</tbody><tfoot><tr><td class="l">총합계</td><td>' + sum.count + '건</td><td>' + won(sum.premium) + '</td>' +
      '<td>' + won(sum.first) + '</td><td>' + won(sum.second) + '</td><td class="b">' + won(sum.total) + '</td></tr></tfoot></table></div>' +
      (exNames.length ? '<div class="sc-zero"><b>계약은 있으나 전부 제외 · ' + exNames.length + '개사</b><span>' + esc(exNames.join(' · ')) + ' — 본인계약·철회 등으로 인정 실적이 0입니다</span></div>' : '') +
      (zero.length ? '<div class="sc-zero"><b>이번 달 계약 없음 · ' + zero.length + '개사</b><span>' + esc(zero.join(' · ')) + '</span></div>' : '') +
      '<div class="sc-note">실적이 있는 ' + rows.length + '개사만 표시합니다. 인정 건수·보험료는 계약당 한도를 적용한 값입니다. 2차년은 13회차 유지 조건 예상액이며, KB멤버스·MC Plus처럼 3개월 연속이 필요한 조건부 시상은 합계에서 뺐습니다.</div>' +
      '</div>';
    $('#insSummary').innerHTML = h;
  }

  function renderAgentTabs() {
    /* 팀원들이 함께 보는 화면 — 이름만 표시하고 금액은 넣지 않는다 */
    $('#agentTabs').innerHTML = state.result.agents.map(function (a) {
      return '<button class="agent-tab' + (a.name === state.activeAgent ? ' on' : '') + '" data-agent="' + esc(a.name) + '">' +
        esc(a.name) + '</button>';
    }).join('');
    $$('.agent-tab').forEach(function (b) {
      b.addEventListener('click', function () {
        state.activeAgent = b.getAttribute('data-agent');
        renderAgentTabs();
        renderAgentDetail();
      });
    });
  }

  function agentByName(n) {
    return state.result.agents.filter(function (a) { return a.name === n; })[0];
  }

  function renderAgentDetail() {
    var a = agentByName(state.activeAgent);
    var root = $('#agentDetail');
    if (!a) { root.innerHTML = '<div class="empty">팀원 데이터가 없습니다.</div>'; return; }

    var eligibleCount = a.contracts.filter(function (c) { return c.eligible; }).length;
    var html = '';
    html += '<div class="agent-head"><div class="row1"><div>' +
      '<div class="nm">' + esc(a.name) + '</div>' +
      '<div class="sub">인정 ' + eligibleCount + '건 · 인정 보험료 ' + won(a.premium) + '</div></div></div>' +
      '<div class="grid">' +
      '<div><div class="k">익월 시상 (확정)</div><div class="v">' + won(a.first) + '</div></div>' +
      '<div><div class="k">2차년 시상 (예상)</div><div class="v">' + won(a.second) + '</div></div>' +
      '<div><div class="k">합계</div><div class="v">' + won(a.total) + '</div></div>' +
      '</div></div>';

    var rules = global.PRIME_RULES || [];
    var present = rules.filter(function (rule) { return !!a.byInsurer[rule.id]; });
    var cur = state.insFilter[a.name] || 'all';
    if (cur !== 'all' && !a.byInsurer[cur]) cur = 'all';

    /* 보험사 선택 목록박스 — 한 화면에 모든 보험사를 길게 펼치지 않는다 */
    if (present.length > 1) {
      html += '<div class="ins-filter">' +
        '<label for="insFilter">보험사 선택</label>' +
        '<div class="sel-wrap"><select id="insFilter">' +
        '<option value="all"' + (cur === 'all' ? ' selected' : '') + '>전체 보기</option>' +
        present.map(function (rule) {
          return '<option value="' + rule.id + '"' + (cur === rule.id ? ' selected' : '') + '>' + esc(rule.name) + '</option>';
        }).join('') +
        '</select></div>' +
        '</div>';
    }

    var any = false;
    present.forEach(function (rule) {
      if (cur !== 'all' && rule.id !== cur) return;
      any = true;
      html += renderInsurerBlock(a, a.byInsurer[rule.id]);
    });

    if (!any) html += '<div class="card" style="padding:20px"><div class="empty">이 팀원은 등록된 보험사 계약이 없습니다.</div></div>';

    var unsup = a.contracts.filter(function (c) { return c.unsupported; });
    if (unsup.length) {
      var byIns = {};
      unsup.forEach(function (c) {
        byIns[c.insurerName] = byIns[c.insurerName] || { n: 0, p: 0, names: [] };
        byIns[c.insurerName].n++;
        byIns[c.insurerName].p += c.premium;
      });
      html += '<div class="unsupported"><h4>규칙이 없는 보험사 계약 ' + unsup.length + '건</h4>' +
        '<p>시상공지에 규칙을 넣지 못한 보험사라 시책을 계산하지 않았습니다. 룰을 추가하면 바로 계산됩니다.</p><div class="uns-tags">' +
        Object.keys(byIns).map(function (k) {
          return '<span>' + esc(k) + ' ' + byIns[k].n + '건 · ' + won(byIns[k].p) + '</span>';
        }).join('') + '</div></div>';
    }
    root.innerHTML = html;
    var sel = $('#insFilter');
    if (sel) sel.addEventListener('change', function () {
      state.insFilter[a.name] = sel.value;
      renderAgentDetail();
    });
    bindPrevInputs();
  }

  /* “얼마 더하면 얼마 구간이라 얼마가 부족한지” — 보험사 카드 맨 위 강조 */
  function renderGapHero(block) {
    var gaps = (block.gaps || []).slice();
    if (!gaps.length) return '';
    var top = gaps[0];
    var rest = gaps.slice(1, 4);
    var pct = top.nextThreshold ? Math.min(100, Math.round(top.current / top.nextThreshold * 100)) : 0;
    var condText = top.pending
      ? ((top.requiresMonths && top.requiresMonths.length) ? top.requiresMonths.join('·') + ' 연속 달성 필요' : '조건부 시상')
      : '';
    var h = '<div class="gap-hero">' +
      '<div class="gh-kicker">다음 구간까지</div>' +
      '<div class="gh-amount">' + man(top.gap) + '<small>부족</small>' +
      (top.pending ? '<span class="gh-tag">조건부</span>' : '') + '</div>' +
      '<div class="gh-detail">현재 <b>' + man(top.current) + '</b> → <b>' + man(top.nextThreshold) + '</b> 구간 · 달성 시 <b class="add">+' + man(top.addAmount) + '</b> 추가</div>' +
      '<div class="gh-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="gh-cond">' + esc(shortProg(top.program)) + (top.label ? ' · ' + esc(top.label) : '') +
      (condText ? ' · ' + esc(condText) : '') + '</div>';
    if (rest.length) {
      h += '<div class="gh-list">' + rest.map(function (g) {
        var c = g.pending ? ((g.requiresMonths && g.requiresMonths.length) ? g.requiresMonths.join('·') + ' 연속' : '조건부') : '';
        return '<div class="gh-row">' +
          '<span class="p">' + esc(shortProg(g.program)) + (g.label ? ' · ' + esc(g.label) : '') + '</span>' +
          '<span class="g">' + man(g.gap) + ' 더</span>' +
          '<span class="a">+' + man(g.addAmount) + '</span>' +
          (c ? '<span class="t">' + esc(c) + '</span>' : '') + '</div>';
      }).join('') + '</div>';
    }
    return h + '</div>';
  }

  function renderInsurerBlock(a, block) {
    var rule = block.rule;
    block.agentName = a.name;
    var okCnt = block.contracts.filter(function (c) { return c.eligible; }).length;
    var noCnt = block.contracts.length - okCnt;
    var h = '';
    h += '<div class="ins-card"><div class="ins-head">' +
      '<span class="ins-dot" style="background:' + rule.color + '"></span>' +
      '<div><div class="ins-name">' + esc(rule.name) + '</div><div class="ins-tag">' + esc(rule.category) + '</div></div>' +
      '<div class="spacer"></div>' +
      '<div class="ins-total"><div class="k">인정 ' + okCnt + '건 · 제외 ' + noCnt + '건</div><div class="v">' + won(block.premium) + '</div></div>' +
      '</div><div class="ins-body">';

    /* 가장 먼저 보이는 자리 — 다음 구간까지 얼마 부족하고 얼마가 더 붙는지 */
    h += renderGapHero(block);

    /* 익월 */
    var fy = block.programs.filter(function (p) { return p.id === 'fy'; })[0];
    h += '<div class="sec-title">익월 시상 (확정) <span class="pill">초년도</span></div>';
    if (fy && Object.keys(fy.parts).length) {
      h += '<div class="rate-list">';
      Object.keys(fy.parts).forEach(function (k) {
        var p = fy.parts[k];
        h += '<div class="rate-row"><span class="nm">' + esc(p.label) + ' · ' + won(p.base) + '</span>' +
          '<span class="rt">' + p.rate + '%</span><span class="amt">' + won(p.amount) + '</span></div>';
      });
      h += '</div><div class="sum-row"><span class="k">익월 시상 합계</span><span class="v">' + won(block.first) + '</span></div>';
    } else {
      h += '<div class="empty" style="padding:14px">인정되는 익월 시상이 없습니다.</div>';
    }

    /* 2차년 */
    var second = block.programs.filter(function (p) { return p.payout === 'second'; });
    if (second.length && okCnt > 0) {
      h += '<div class="sec-title" style="margin-top:16px">2차년 시상 (예상) <span class="pill">13회차 유지</span></div>';
      second.forEach(function (p) {
        h += renderProgram(p, block);
      });
      h += '<div class="sum-row"><span class="k">2차년 합계</span><span class="v">' + won(block.second) +
        (block.secondPending ? ' <span style="font-size:11px;font-weight:700;color:var(--gold);margin-left:4px">+ 조건부 ' + man(block.secondPending) + '</span>' : '') +
        '</span></div>';
    } else {
      h += '<div class="sum-row" style="margin-top:14px"><span class="k">2차년 시상</span><span class="v">' + won(0) + '</span></div>';
    }
    h += '<div class="sum-row" style="background:#0B4F63;margin-top:8px"><span class="k" style="color:#B8E3EE">' + esc(rule.short) + ' 시책 합계</span><span class="v" style="color:#fff">' + won(block.first + block.second) + '</span></div>';

    /* 계약 내역 */
    h += renderContracts(block);
    h += '</div></div>';
    return h;
  }

  function renderProgram(p, block) {
    var h = '';
    if (p.type === 'rate') {
      if (!Object.keys(p.parts || {}).length) return '';
      h += '<div class="rate-list" style="margin-bottom:6px">';
      Object.keys(p.parts).forEach(function (k) {
        var x = p.parts[k];
        h += '<div class="rate-row"><span class="nm">' + esc(x.label) + ' · ' + won(x.base) + '</span>' +
          '<span class="rt">' + x.rate + '%</span><span class="amt">' + won(x.amount) + '</span></div>';
      });
      h += '</div>';
      return h;
    }
    h += '<div style="font-size:12.5px;font-weight:800;color:var(--ink-2);margin:12px 0 7px">' + esc(p.name) +
      (p.pending ? ' <span style="font-weight:800;font-size:10.5px;color:var(--gold);background:var(--gold-soft);border-radius:5px;padding:2px 6px">조건부</span>' : '') +
      (p.condition ? ' <span style="font-weight:600;color:var(--ink-3);font-size:11px">· ' + esc(p.condition) + '</span>' : '') + '</div>';
    h += '<div class="brk">';
    p.rows.forEach(function (row) {
      if (row.key === 'cont') { h += renderCont(p, row, block); return; }
      var unit = row.unit || 10000;
      var pct = row.next ? Math.min(100, Math.round(row.premium / (row.next[0] * unit) * 100)) : 100;
      var tip;
      if (row.next && row.gap > 0) {
        tip = '<div class="brk-tip">' + man(row.gap) + ' 더 채우면 <b>+' + man(row.addAmount) + '</b> ('
          + man(row.next[0] * unit) + ' 구간 달성)' + (p.pending ? ' · 3개월 연속 필요' : '') + '</div>';
      } else if (row.achieved) {
        tip = '<div class="brk-tip done">최고 구간 달성 — ' + man(row.amount) + ' 확보</div>';
      } else {
        tip = '<div class="brk-tip wait">첫 구간까지 ' + man(row.gap) + ' 남음</div>';
      }
      h += '<div class="brk-item ' + (row.amount > 0 ? 'hit' : 'miss') + '">' +
        '<div class="brk-top">' +
        (row.label ? '<span class="per">' + esc(row.label) + '</span>' : '') +
        '<span class="cur">' + won(row.premium) + '</span></div>' +
        '<div class="brk-money"><span class="have' + (row.amount > 0 ? '' : ' zero') + '">' + (row.amount > 0 ? man(row.amount) : '미달·') + '</span>' +
        (row.next ? '<span class="next">다음 ' + man(row.next[0] * unit) + ' → +' + man(row.next[1] * unit - (row.achieved ? row.achieved[1] * unit : 0)) + '</span>' : '<span class="next">최고 구간</span>') +
        '</div><div class="brk-bar"><i style="width:' + pct + '%"></i></div>' + tip + '</div>';
    });
    h += '</div>';
    return h;
  }

  function renderCont(p, row, block) {
    var key = block.agentName + ':' + block.id + ':' + p.id;
    var val = state.prev[key];
    var h = '<div class="brk-item ' + (row.amount > 0 ? 'hit' : 'miss') + '">' +
      '<div class="brk-top"><span class="per">연속가동</span>' +
      '<span class="cur">' + (row.currentOk ? '이번 달 1~15일 ' + man(row.premium) + ' ✓' : man(row.premium) + ' / ' + man(row.currentMin) + ' 필요') + '</span></div>';
    if (!row.currentOk) {
      h += '<div class="brk-tip wait">이번 달 1~15일 실적이 ' + man(row.currentMin) + '에 못 미쳐 연속가동 대상이 아닙니다.</div>';
    }
    h += '<div class="prevbox"><label>' + esc(row.prevLabel) + '</label>' +
      '<input type="number" min="0" step="1" inputmode="numeric" data-prevkey="' + esc(key) + '" value="' + (val == null ? '' : val) + '" placeholder="0">' +
      '<span class="unit">만원</span></div>';
    if (val != null && val !== '' && row.currentOk) {
      if (row.achieved) {
        h += '<div class="brk-tip done">10월 ' + man(row.prevValue * 10000) + ' → <b>' + man(row.amount) + '</b> 확보' +
          (row.next ? ' · ' + man(row.next[0] * 10000) + '까지 ' + man((row.next[0] - row.prevValue) * 10000) + ' 남음(+' + man((row.next[1] - row.achieved[1]) * 10000) + ')' : '') + '</div>';
      } else {
        h += '<div class="brk-tip wait">10월 실적이 첫 구간(' + man((row.brackets[0] ? row.brackets[0][0] : 10) * 10000) + ')에 못 미칩니다.</div>';
      }
    } else if (val == null || val === '') {
      h += '<div class="brk-tip wait">10월 실적을 입력하면 연속가동 시상이 계산됩니다.</div>';
    }
    h += '<div class="brk-cond">' + esc(p.condition || '') + '</div></div>';
    return h;
  }

  function renderContracts(block) {
    var rows = block.contracts.slice().sort(function (x, y) { return (x.day || 0) - (y.day || 0); });
    var ok = rows.filter(function (c) { return c.eligible; });
    var no = rows.filter(function (c) { return !c.eligible; });
    var h = '<details class="contracts"><summary>계약 내역 · 인정 ' + ok.length + '건 / 제외 ' + no.length + '건</summary>';
    rows.forEach(function (c) {
      h += '<div class="ct-row ' + (c.eligible ? '' : 'excl') + '">' +
        '<span class="d">' + esc((c.dateStr || '').slice(5)) + '</span>' +
        '<span class="p"><b>' + esc(c.product) + '</b><span>' + esc(c.label || '') +
        (c.termRaw ? ' · ' + esc(c.termRaw) : '') + (c.capApplied ? ' · 한도 적용' : '') + '</span>' +
        (c.eligible ? '' : '<span class="why">' + esc(c.reasons.join(' / ')) + '</span>') + '</span>' +
        '<span class="m">' + won(c.premium) + '</span></div>';
    });
    h += '</details>';
    return h;
  }

  function bindPrevInputs() {
    $$('input[data-prevkey]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var k = inp.getAttribute('data-prevkey');
        var v = inp.value.trim();
        if (v === '') delete state.prev[k]; else state.prev[k] = Number(v);
        render(state.result.contracts);
        switchTab('agent');
      });
    });
  }

  /* ---------- tabs ---------- */
  function switchTab(tab) {
    state.tab = tab;
    $$('#mainTabs button').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-tab') === tab);
    });
    $('#tab-dash').classList.toggle('hidden', tab !== 'dash');
    $('#tab-agent').classList.toggle('hidden', tab !== 'agent');
    $('#tab-rules').classList.toggle('hidden', tab !== 'rules');
    $('#tab-dev').classList.toggle('hidden', tab !== 'dev');
  }

  function initTabs() {
    $$('#mainTabs button').forEach(function (b) {
      b.addEventListener('click', function () { switchTab(b.getAttribute('data-tab')); window.scrollTo(0, 0); });
    });
  }

  /* ---------- rules tab ---------- */
  var COMMON_NOTES = [
    '관리자 시상(본부장/지사장)은 당사 편제 기준, 모집 익월 마감 편제 적용',
    '지급시점 해당시상 기준을 충족하지 못한 계약 및 전출 계약은 시상금 부지급',
    '입금 당월 해약된 계약은 해당회차 미유지 반영',
    '본사 상생시상에 한하여 해촉 예정자는 선지급 불가, 해촉 미처리로 재직이 유지될 경우 환수 유지 회차 경과 후 지급',
    '지급시점에 지급 대상자가 말소된 경우 시상금 부지급',
    '리스크관리 규정에 의한 심사결과에 따라 시상금은 12개월 이상 분할지급 및 환수 유지 회차 경과 후 지급',
    '보험상품 비교설명확인서 등록 의무 관련 준법감시팀의 조치사항을 위반한 경우 시상금 부지급',
    '환수 유지회차 이내 미유지 발생 시 시상금, 물품단가, 여행경비 등 환수',
    '실효 후 부활계약 재지급 불가 (단, DB손해·현대해상·삼성화재·KB손해는 초년도시상 한해 부활 지급)',
    '환수기준 적용 후에도 차익거래 발생 시 보험 전 기간 추가환수 — 차익거래: (수수료+시상+해약환급금(3년 이내)) − (납입보험료+환수금)',
    '납입면제시 차년도 시상(본사 상생시상 포함) 제외 (한화손해 제외)',
    '2차년시상은 정상유지건에 한해 지급',
    '보험사별 세부기준은 회사별 공통사항 참조'
  ];

  var COMMON_SONHAE = [
    '분사 전략 시상: 회사형 20%(본부장 40%·모집설계사 90%) / 지사형Ⅰ·Ⅱ 중 분부장이 지사 단위로 선택 운영',
    '분사 상생시상: 회사형 50% / 지사형Ⅱ 50%',
    '분사 전략 시상: 12회차 납입 시 13차월 지급 (회사형 30%·지사장 20% / 지사형Ⅱ 50%)',
    '분사 상생시상 관리자: 12회차 납입 시 13차월 지급 (부본장·지사장 70%, 지사형Ⅱ 100%)',
    '분사 상생시상 설계사 2차년: 12회차 납입 시 13차월 지급 — AIG 280%·KB 230%·DB 230%·NH 280%·라이나 380%·롯데 280%·메리츠 230%·삼성 230%·하나 305%·한화 230%·현대 280%·흥국 280%',
    '실적인정: 1. 인보험 계약(실손/퀵보험/자동차/단체 제외) · 3. 실적제외 기준 · 4. 환수기준 참조',
    '계약당 한도: 롯데손해 25만원 / 현대해상·전략상생은 10~30만원 / 라이나·AIG·손보 20만원 / 그 외 30만원',
    '실적의 기준: 보장보험료 구성비 기준(단, 일부 상품 기준 별도 적용) — 라이나 60%·NH 50%·그 외 15% 등',
    '환수: 상생시상 13회차(15차월, NH손해 16차월) 미유지 시 전액 환수 · 미유지 시 회차별 환수율 적용(1회차 100% → 24회차 10%)'
  ];

  /* 익월 시상률 요약 (목록에서 한눈에 보이도록) */
  function rateSummary(rule) {
    var rs = (rule.products || []).map(function (p) { return Number(p.rate) || 0; }).filter(function (r) { return r > 0; });
    if (!rs.length) return '익월 시상률 미기재';
    var mn = Math.min.apply(null, rs), mx = Math.max.apply(null, rs);
    return mn === mx ? '익월 ' + mn + '%' : '익월 ' + mn + '~' + mx + '%';
  }

  function insurerCard(rule, hasData) {
    var h = '<details class="rule-card ins-rule" data-ins="' + rule.id + '">' +
      '<summary><span class="ins-dot" style="background:' + rule.color + '"></span>' +
      '<b>' + esc(rule.name) + '</b>' +
      '<span class="rf-rate">' + esc(rateSummary(rule)) + '</span>' +
      (hasData ? '<span class="rf-have">이번 달 계약</span>' : '') +
      '</summary><div class="rf-body">' +
      '<div class="src">' + esc(rule.source) + '</div>' +
      '<h4>시상 구조</h4><ul>' + rule.rules.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>';

    /* 구간표 */
    var tables = rule.programs.filter(function (p) { return p.type === 'bracket'; });
    if (tables.length) {
      h += '<h4>구간표</h4>';
      tables.forEach(function (p) {
        var periods = p.periods || [{ label: p.period === 'month' ? '월간' : '연속가동', brackets: p.brackets }];
        periods.forEach(function (per) {
          var br = per.brackets || [];
          if (!br.length) return;
          h += '<div style="font-size:12px;font-weight:800;color:var(--ink-2);margin:10px 0 2px">' + esc(p.name) +
            (per.label ? ' · ' + esc(per.label) : '') + '</div>';
          h += '<div style="overflow-x:auto"><table class="tbl"><tr><th>기준</th>' + br.map(function (b) { return '<th>' + b[0] + '만↑</th>'; }).join('') + '</tr>' +
            '<tr><td>시상금</td>' + br.map(function (b) { return '<td>' + b[1].toLocaleString('ko-KR') + '만원</td>'; }).join('') + '</tr></table></div>';
        });
      });
    }

    h += '<h4>실적 제외 기준</h4><ul>' + rule.exclusions.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>';
    if (rule.cap && rule.cap.note) h += '<h4>계약당 한도</h4><p style="font-size:12.5px;color:var(--ink-2)">' + esc(rule.cap.note) + '</p>';
    h += '<div class="caveat"><b>이 계산기의 한계</b><br>' + rule.limits.map(function (x) { return '· ' + esc(x); }).join('<br>') + '</div>';
    h += '</div></details>';
    return h;
  }

  function renderRules() {
    var rules = global.PRIME_RULES || [];
    var used = {};
    (state.result ? state.result.agents : []).forEach(function (a) {
      Object.keys(a.byInsurer).forEach(function (id) { used[id] = 1; });
    });

    var h = '';
    h += '<div class="rule-card"><h3>📌 공통 유의사항</h3><div class="src">2026년 11월 시상공지 p.2</div><ul>' +
      COMMON_NOTES.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>';

    h += '<div class="rule-card"><h3>🏢 손해보험 공통 시상</h3><div class="src">2026년 11월 시상공지 p.5</div><ul>' +
      COMMON_SONHAE.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' +
      '<div class="caveat">이 계산기는 <b>말단 설계사(팀원) 개인 몫</b>만 계산합니다. 본부장·지사장·부본장 몫과 관리자 시상은 별도입니다.</div></div>';

    /* 회사 목록 — 31개사라 기본은 접어 두고, 회사를 고르면 그 회사만 펼친다 */
    h += '<div class="rule-filter">' +
      '<label for="ruleIns">보험사별 기준</label>' +
      '<div class="sel-wrap"><select id="ruleIns">' +
      '<option value="all">전체 보험사 (' + rules.length + ')</option>' +
      rules.map(function (r) {
        return '<option value="' + r.id + '">' + esc(r.category) + ' · ' + esc(r.name) + (used[r.id] ? ' ✓' : '') + '</option>';
      }).join('') +
      '</select></div>' +
      '<button class="btn-ghost" id="ruleToggle" type="button">전체 펼치기</button></div>';

    ['손해보험', '생명보험'].forEach(function (cat) {
      var group = rules.filter(function (r) { return r.category === cat; });
      var withData = group.filter(function (r) { return used[r.id]; }).length;
      h += '<div class="rule-group"><div class="rg-head">' + cat + ' <span>' + group.length + '개사 · 이번 달 계약 ' + withData + '개사</span></div>' +
        group.map(function (r) { return insurerCard(r, !!used[r.id]); }).join('') + '</div>';
    });

    h += '<div class="rule-card"><h3>🧮 계산 방식</h3><ul>' +
      '<li>인정 실적 = 계약 중 <b>정상</b>이면서 상품·납기·본인계약 기준을 통과한 계약의 납입보험료(계약당 한도 적용)</li>' +
      '<li>계약당 한도는 회사별 공지 기준입니다 — KB손해 30만원(운전자 10만·치아 7만·온가족든든 5만), 삼성화재 30만원(치아 10만), 롯데손해 25만원, 라이나손해·AIG 20만원, 그 외 손해보험사 30만원</li>' +
      '<li>익월 시상 = 인정 보험료 × 상품별 초년도 시상률 (생명보험사는 상품·납기별 시상률, AIG·흥국생명 등은 2차년도 정률)</li>' +
      '<li>2차년 시상 = 13회차 유지 조건의 구간 합산 시상(1~8일 / 9~15일 / 16~22일 / 23~30일)과 상품별 2차년 시상률의 합</li>' +
      '<li>같은 기간의 <b>가동(주차합산)</b>과 <b>주력보종</b> 시상은 공지상 별개 프로그램이라 각각 계산했습니다(중복 아님)</li>' +
      '<li>구간은 <b>계약일자</b> 기준이며, 각 회사가 정한 주차(1~8·9~15·16~22·23~30일) 밖 계약은 해당 주차 시상에 포함되지 않습니다</li>' +
      '<li>KB손해 <b>온가족든든 가정종합보험</b>은 재물이 아니라 보장성 인보험으로 인정했습니다(익월 200%·계약당 5만원 한도)</li>' +
      '<li>본인계약 의심 = 계약자·피보험자 마스킹 이름이 담당자 이름과 같은 형태(예: 부*형 ↔ 부계형)</li>' +
      '<li>시상공지 PDF 원문은 사내 자료라 저장소에 올리지 않았고, 계산에 필요한 표만 규칙 파일로 옮겨 담았습니다</li>' +
      '</ul></div>';

    $('#rulesBody').innerHTML = h;

    var sel = $('#ruleIns'), tog = $('#ruleToggle');
    if (sel) sel.addEventListener('change', function () {
      var v = sel.value;
      $$('.ins-rule').forEach(function (d) {
        var on = (v === 'all') || (d.getAttribute('data-ins') === v);
        d.style.display = on ? '' : 'none';
        d.open = (v !== 'all' && on);
        if (v === 'all') d.open = false;
      });
      $$('.rule-group').forEach(function (g) {
        var anyOn = $$('.ins-rule', g).some(function (d) { return d.style.display !== 'none'; });
        g.style.display = anyOn ? '' : 'none';
      });
      if (tog) tog.textContent = '전체 펼치기';
    });
    if (tog) tog.addEventListener('click', function () {
      var open = tog.textContent.indexOf('펼치기') >= 0;
      $$('.ins-rule').forEach(function (d) { if (d.style.display !== 'none') d.open = open; });
      tog.textContent = open ? '전체 접기' : '전체 펼치기';
    });
  }

  /* ---------- dev tab ---------- */
  function renderDev() {
    var t = state.result.totals;
    var json = {
      month: state.month,
      file: state.fileName,
      sheet: state.sheet,
      evaluatedAt: new Date().toISOString(),
      totals: t,
      insurers: (global.PRIME_RULES || []).map(function (r) {
        return {
          id: r.id, name: r.name, category: r.category,
          rates: r.products.map(function (p) { return { label: p.label, match: p.match, rate: p.rate, secondRate: p.secondRate || 0 }; }),
          programs: r.programs.map(function (p) {
            return { id: p.id, name: p.name, payout: p.payout, type: p.type, basket: p.basket, condition: p.condition };
          })
        };
      }),
      agents: state.result.agents.map(function (a) {
        return {
          name: a.name, premium: a.premium, first: a.first, second: a.second, total: a.total,
          insurers: Object.keys(a.byInsurer).map(function (id) {
            var b = a.byInsurer[id];
            return { id: id, premium: b.premium, first: b.first, second: b.second };
          })
        };
      })
    };

    var h = '<div class="rule-card doc"><h3>🧩 룰 구조 · 확장 방법</h3>' +
      '<p>보험사 규칙은 <code>assets/js/rules/*.js</code> 파일 하나에 <b>데이터만</b> 담겨 있습니다. 계산 엔진(<code>engine.js</code>)은 모든 보험사에 공통이라, 새 보험사는 파일 하나를 복사해 값만 바꾸면 됩니다.</p>' +
      '<pre>{\n  id: \'samsung-fire\',\n  name: \'삼성화재\',\n  products: [ { match: \'펫|냥냥\', label: \'펫보험\', rate: 300, kind: \'펫\' } ],\n  programs: [\n    { id:\'fy\', type:\'rate\', payout:\'first\', name:\'익월 시상\' },\n    { id:\'gadong\', type:\'bracket\', payout:\'second\', basket:[\'보장성\'],\n      periods:[{ key:\'1-8\', label:\'1~8일\', brackets:[[10,20],[20,40]] }] }\n  ]\n}</pre>' +
      '<p><b>추가 순서</b> · ① <code>rules/</code>에 파일 복사 → 값 수정 ② <code>index.html</code>에 <code>&lt;script&gt;</code> 한 줄 추가 ③ 커밋·배포. 시상공지 PDF에서 표만 읽어 옮기면 됩니다.</p>' +
      '<p><b>지원 형식</b> · <code>type:\'rate\'</code>(시상률 곱셈), <code>type:\'bracket\'</code>(구간 합산), <code>periods</code>(1~8일/9~15일/16~22일/23~30일 및 <code>minDay·maxDay</code>), <code>prevMonth</code>(전월 연속가동), <code>requiresMonths</code>(3개월 연속 조건부), <code>cap</code>(계약당 한도), <code>excludeTerm</code>(특정 납기 제외), <code>rateUnder10·rateByTerm·rateByMinTerm</code>(납기별 시상률), <code>dayRange</code>(계약일자 구간별 시상률), <code>excludeSingle</code>(일시납 제외), <code>aliases</code>(엑셀 회사명 매칭), <code>groupsByTerm</code>(납기별 실적 구간 제외), <code>excludeTermPremium</code>(보험료·납기 조건 제외).</p>' +
      '</div>';

    h += '<div class="rule-card"><h3>📤 이번 계산 결과 JSON</h3><p style="font-size:12px;color:var(--ink-3);margin:6px 0 10px">다른 프로그램에서 재확인하거나 보관할 때 사용하세요. 계약자·피보험자 이름은 포함되지 않습니다.</p>' +
      '<div class="jsonbox" id="jsonBox">' + esc(JSON.stringify(json, null, 2)) + '</div>' +
      '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn-ghost" id="copyJson">JSON 복사</button>' +
      '<button class="btn-ghost" id="downloadJson">파일로 저장</button></div></div>';

    h += '<div class="rule-card doc"><h3>🔐 개인정보 처리</h3>' +
      '<p>엑셀 파일과 비밀번호는 서버로 전송되지 않습니다. 복호화·파싱·계산은 모두 이 브라우저 탭 안에서 이뤄지고, 새로고침하면 사라집니다.</p>' +
      '<p>화면·JSON에는 이름이 <b>마스킹된 상태(예: 정*경)</b>로만 남고, 계약자·피보험자 이름은 결과 JSON에 담지 않습니다.</p></div>';

    h += '<div class="rule-card doc"><h3>⚠️ 한계</h3><ul>' +
      '<li>시상공지 2026년 11월호에 실린 31개 보험사(손해 12 · 생명 19)를 모두 반영했습니다.</li>' +
      '<li>자동차보험·장기재물·단체보험 시상, 부본장 타겟 시상, 관리자 시상은 별도 트랙이라 계산하지 않습니다.</li>' +
      '<li>연속가동·브릿지 시상(10월 실적 기준)은 팀원별 카드에서 10월 실적을 만원 단위로 입력해야 계산됩니다.</li>' +
      '<li>KB멤버스·MC Plus·한화멤버십·NH멤버스·하나하트·Prestige·하이클래스 등 3개월 연속 조건부 시상은 조건부로만 표시합니다.</li>' +
      '<li>최종 지급액은 본사 확정 기준이며, 이 계산기는 참고용입니다.</li>' +
      '</ul></div>';

    $('#devBody').innerHTML = h;
    var cj = $('#copyJson'), dj = $('#downloadJson');
    if (cj) cj.addEventListener('click', function () {
      navigator.clipboard.writeText(JSON.stringify(json, null, 2)).then(function () { toast('JSON을 복사했습니다'); },
        function () { toast('복사할 수 없습니다. 길게 눌러 선택하세요'); });
    });
    if (dj) dj.addEventListener('click', function () {
      var blob = new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'incentive-' + (state.month || 'result') + '.json';
      a.click();
      URL.revokeObjectURL(a.href);
    });
  }

  /* ---------- boot ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    initUpload();
    initTabs();
  });
})(window);
