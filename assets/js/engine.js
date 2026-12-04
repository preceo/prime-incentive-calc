/* =========================================================================
 * 시책 계산 엔진 — 보험사 규칙(assets/js/rules/*.js)을 읽어 계약 데이터를 계산합니다.
 * 규칙 파일은 "데이터"만 담고, 계산 방식은 모두 여기에 있습니다.
 * ========================================================================= */
(function (global) {
  'use strict';

  /* 회사명 별칭은 각 규칙 파일의 aliases 에 들어 있습니다. 여기에는 예전 규칙 파일 호환용만 남깁니다. */
  var ALIASES = {
    'kb-sonhae': ['KB손해보험', 'KB손보'],
    'meritz': ['메리츠', '메리츠화재해상보험'],
    'kb-life': ['KB라이프생명', 'KB생명'],
    'lina-life': ['라이나']
  };

  function aliasesOf(r) {
    return (r.aliases || []).concat(ALIASES[r.id] || []);
  }

  var HEADER_MAP = {
    'no': ['no', '연번', '번호'],
    'agent': ['담당자', '설계사', '모집인'],
    'insurer': ['보험사', '보험회사'],
    'product': ['상품명', '상품'],
    'date': ['계약일자', '계약일', '승낙일자', '청약일자'],
    'status': ['상태', '계약상태'],
    'term': ['납기', '납입기간', '납입기간구분'],
    'premium': ['납입보험료', '보험료', '월납보험료', '초회보험료'],
    'contractor': ['계약자'],
    'insured': ['피보험자'],
    'kind': ['계약', '보험종류'],
    'method': ['수금방법'],
    'policy': ['증권번호'],
    'original': ['원모집자명']
  };

  function norm(s) {
    return String(s == null ? '' : s).replace(/\s+/g, '').trim();
  }

  function toNumber(v) {
    if (v == null || v === '') return 0;
    if (typeof v === 'number') return v;
    var n = Number(String(v).replace(/[^0-9.\-]/g, ''));
    return isNaN(n) ? 0 : n;
  }

  function parseDate(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') {
      // 엑셀 시리얼
      var ms = Math.round((v - 25569) * 86400000);
      var d = new Date(ms);
      return isNaN(d.getTime()) ? null : d;
    }
    var s = String(v).trim();
    var m = s.match(/(\d{4})[.\-\/년\s]*(\d{1,2})[.\-\/월\s]*(\d{1,2})/);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function parseTerm(v) {
    if (v == null || v === '') return { years: 0, raw: '', lifetime: false };
    var s = String(v).trim();
    if (/일시납/.test(s)) return { years: 0, raw: s, single: true };
    if (/종신/.test(s)) return { years: 99, raw: s, lifetime: true };
    var m = s.match(/(\d+)\s*년/);
    if (m) return { years: Number(m[1]), raw: s };
    var m2 = s.match(/^(\d+)$/);
    if (m2) return { years: Number(m2[1]), raw: s };
    return { years: 0, raw: s };
  }

  /* 담당자 이름과 계약자/피보험자 마스킹 이름이 같은 형태면 본인계약 의심 */
  function selfSuspect(agent, masked) {
    if (!agent || !masked) return false;
    var s = String(masked).trim();
    if (s.indexOf('*') < 0) return false;
    var parts = s.split('*');
    if (parts.length !== 2) return false;
    var a = String(agent).trim();
    return parts[0].length > 0 && parts[1].length > 0 &&
      a.length === parts[0].length + parts[1].length + 1 &&
      a.indexOf(parts[0]) === 0 && a.lastIndexOf(parts[1]) === a.length - parts[1].length;
  }

  function resolveRule(insurer) {
    var s = norm(insurer);
    var rules = global.PRIME_RULES || [];
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      var names = aliasesOf(r).concat([r.name, r.short]);
      for (var j = 0; j < names.length; j++) {
        if (names[j] && s === norm(names[j])) return r;
      }
    }
    // 부분 일치 보조
    for (var k = 0; k < rules.length; k++) {
      var rr = rules[k];
      var nn = aliasesOf(rr).concat([rr.name]);
      for (var q = 0; q < nn.length; q++) {
        if (norm(nn[q]) && s.indexOf(norm(nn[q])) === 0) return rr;
      }
    }
    return null;
  }

  function resolveProduct(rule, c) {
    var list = rule.products || [];
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      var re;
      try { re = new RegExp(p.match, 'i'); } catch (e) { continue; }
      if (!re.test(c.product || '')) continue;
      /* 계약일자 구간별로 시상률이 다른 상품(예: 삼성생명 더행복종신 1~15일/16~30일) */
      if (p.dayRange && (c.day < p.dayRange[0] || c.day > p.dayRange[1])) continue;

      var rate = p.rate || 0;
      var secondRate = p.secondRate || 0;
      var reason = p.exclude || null;
      var groups = p.groups || [];
      if (p.groupsByTerm && p.groupsByTerm[c.termYears]) groups = p.groupsByTerm[c.termYears];

      if (p.excludeTerm && p.excludeTerm.indexOf(c.termYears) >= 0) {
        reason = p.label + ' ' + c.termYears + '년납은 시상 제외';
      }
      if (p.rateByTerm && p.rateByTerm[c.termYears] !== undefined) rate = p.rateByTerm[c.termYears];
      if (p.secondRateByTerm && p.secondRateByTerm[c.termYears] !== undefined) secondRate = p.secondRateByTerm[c.termYears];
      if (p.rateByMinTerm) { for (var mt = 0; mt < p.rateByMinTerm.length; mt++) { if (c.termYears >= p.rateByMinTerm[mt][0]) { rate = p.rateByMinTerm[mt][1]; break; } } }
      if (p.secondRateByMinTerm) { for (var st = 0; st < p.secondRateByMinTerm.length; st++) { if (c.termYears >= p.secondRateByMinTerm[st][0]) { secondRate = p.secondRateByMinTerm[st][1]; break; } } }
      if (c.termYears < 10) {
        if (p.rateUnder10 !== undefined) rate = p.rateUnder10;
        if (p.secondRateUnder10 !== undefined) secondRate = p.secondRateUnder10;
      }
      if (rate === 0 && !reason) reason = p.label + ' — 공지 시상률 확인 필요';
      return { kind: p.kind, label: p.label, rate: rate, secondRate: secondRate, groups: groups, cap: p.cap, reason: reason };
    }
    return { kind: '기타', label: '미분류 상품', rate: 0, secondRate: 0, groups: [], reason: '상품 분류 규칙에 없는 상품 — 확인 필요' };
  }

  function capFor(rule, c) {
    /* 상품별 한도(예: KB손해 운전자 10만·치아 7만·온가족든든 5만)가 있으면 우선 적용 */
    if (c.productCap !== undefined && c.productCap !== null) return c.productCap;
    var cap = rule.cap || {};
    if (cap.capKinds) return cap.capKinds.indexOf(c.kind) >= 0 ? (cap.default || 0) : 0;
    return cap.default || 0;
  }

  /* ---------------- rows → contracts ---------------- */
  function readSheet(workbook) {
    var sheetName = workbook.SheetNames[0];
    var best = null, bestCount = -1;
    workbook.SheetNames.forEach(function (n) {
      var rows = global.XLSX.utils.sheet_to_json(workbook.Sheets[n], { header: 1, raw: true, defval: '' });
      if (rows.length > bestCount) { bestCount = rows.length; best = { name: n, rows: rows }; }
    });
    if (!best) return { contracts: [], month: null };

    var rows = best.rows;
    var headerRowIdx = -1, cols = {};
    for (var i = 0; i < Math.min(rows.length, 12); i++) {
      var probe = rows[i].map(norm);
      var hits = 0, tmp = {};
      for (var key in HEADER_MAP) {
        for (var c = 0; c < probe.length; c++) {
          if (HEADER_MAP[key].indexOf(probe[c]) >= 0) { tmp[key] = c; hits++; break; }
        }
      }
      if (tmp.agent !== undefined && tmp.insurer !== undefined && tmp.product !== undefined && hits > 4) {
        headerRowIdx = i; cols = tmp; break;
      }
    }
    if (headerRowIdx < 0) throw new Error('헤더를 찾지 못했습니다. 계약조회 엑셀 형식인지 확인해 주세요.');

    var contracts = [], monthCount = {};
    for (var r = headerRowIdx + 1; r < rows.length; r++) {
      var row = rows[r];
      if (!row) continue;
      var get = function (k) { return cols[k] === undefined ? '' : row[cols[k]]; };
      var agent = String(get('agent') || '').trim();
      var insurer = String(get('insurer') || '').trim();
      var product = String(get('product') || '').trim();
      if (!agent && !insurer && !product) continue;
      if (!agent || !insurer) continue;

      var d = parseDate(get('date'));
      var term = parseTerm(get('term'));
      var c = {
        no: String(get('no') || '').trim(),
        agent: agent,
        insurerName: insurer,
        product: product || '(상품명 없음)',
        date: d,
        dateStr: d ? (d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())) : String(get('date') || ''),
        day: d ? d.getDate() : 0,
        status: String(get('status') || '').trim() || '정상',
        termYears: term.years,
        termRaw: term.raw,
        single: term.single === 'single',
        premium: toNumber(get('premium')),
        contractor: String(get('contractor') || '').trim(),
        insured: String(get('insured') || '').trim(),
        method: String(get('method') || '').trim(),
        policy: String(get('policy') || '').trim(),
        reasons: [],
        eligible: false,
        countedPremium: 0
      };
      c.bucket = c.day === 0 ? 'none' : (c.day <= 8 ? '1-8' : c.day <= 15 ? '9-15' : c.day <= 22 ? '16-22' : '23-30');
      c.selfSuspect = selfSuspect(c.agent, c.contractor) || selfSuspect(c.agent, c.insured);
      contracts.push(c);

      if (d) {
        var mk = d.getFullYear() + '-' + pad(d.getMonth() + 1);
        monthCount[mk] = (monthCount[mk] || 0) + 1;
      }
    }
    var month = null, max = 0;
    for (var mk2 in monthCount) if (monthCount[mk2] > max) { max = monthCount[mk2]; month = mk2; }
    return { contracts: contracts, month: month, sheet: best.name };
  }

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtMan(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* ---------------- evaluate ---------------- */
  function evaluate(contracts, options) {
    options = options || {};
    var excludeSelf = options.excludeSelf !== false;
    var prev = options.prev || {};

    contracts.forEach(function (c) {
      c.reasons = [];
      c.insRule = resolveRule(c.insurerName);
      if (!c.insRule) { c.eligible = false; c.unsupported = true; return; }
      c.unsupported = false;

      var p = resolveProduct(c.insRule, c);
      c.kind = p.kind; c.label = p.label; c.groups = p.groups;
      c.fyRate = p.rate; c.syRate = p.secondRate;

      if (!/^정상/.test(c.status)) c.reasons.push(c.status + ' — 시상 대상 아님');
      if (c.premium <= 0) c.reasons.push('납입보험료 없음');
      if (c.single && rule.excludeSingle && (rule.excludeSingleExcept || []).indexOf(c.kind) < 0) {
        c.reasons.push('일시납 계약 — 시상 제외');
      }
      c.productCap = p.cap;
      if (p.reason) c.reasons.push(p.reason);
      if (c.selfSuspect && excludeSelf) c.reasons.push('본인계약 의심 — 계약자/피보험자 성명이 담당자와 일치(마스킹 기준)');
      var rule = c.insRule;
      if (rule.minTermYears && c.termYears < rule.minTermYears &&
          (rule.minTermExcept || []).indexOf(c.kind) < 0) {
        c.reasons.push('납기 ' + rule.minTermYears + '년 미만 — 시상 제외');
      }
      /* 보험료 5만원 이상 1·3·5년납 제외 (메리츠 등) */
      var etp = rule.excludeTermPremium;
      if (etp && c.premium >= etp.minPremium && (etp.terms || []).indexOf(c.termYears) >= 0 &&
          (etp.exceptKinds || []).indexOf(c.kind) < 0) {
        c.reasons.push('보험료 ' + fmtMan(etp.minPremium) + '원 이상 ' + c.termYears + '년납 — 시상 제외');
      }

      c.eligible = c.reasons.length === 0;
      var cap = c.eligible ? capFor(rule, c) : 0;
      c.countedPremium = c.eligible ? (cap > 0 ? Math.min(c.premium, cap) : c.premium) : 0;
      c.capApplied = cap > 0 && c.premium > cap;
      c.fyAmount = Math.round(c.countedPremium * (p.rate || 0) / 100);
    });

    /* 보험사별·팀원별 집계 */
    var agents = [];
    var agentIndex = {};
    contracts.forEach(function (c) {
      if (!agentIndex[c.agent]) {
        agentIndex[c.agent] = { name: c.agent, contracts: [], byInsurer: {}, premium: 0, first: 0, second: 0, total: 0, pending: [], gaps: [] };
        agents.push(agentIndex[c.agent]);
      }
      var a = agentIndex[c.agent];
      a.contracts.push(c);
      if (!c.insRule) return;
      var id = c.insRule.id;
      if (!a.byInsurer[id]) {
        a.byInsurer[id] = {
          rule: c.insRule, id: id, name: c.insRule.name, contracts: [],
          premium: 0, first: 0, second: 0, total: 0,
          fyBreakdown: {}, programs: [], pending: [], gaps: [], insurerName: c.insurerName
        };
      }
      a.byInsurer[id].contracts.push(c);
    });

    agents.forEach(function (a) {
      Object.keys(a.byInsurer).forEach(function (id) {
        var block = a.byInsurer[id];
        var rule = block.rule;

        /* 인정 실적 */
        block.contracts.forEach(function (c) {
          if (c.eligible) block.premium += c.countedPremium;
        });

        /* 프로그램 계산 */
        rule.programs.forEach(function (prog) {
          if (prog.type === 'rate') {
            var key = prog.payout === 'first' ? 'fyRate' : 'syRate';
            var amount = 0, parts = {};
            block.contracts.forEach(function (c) {
              if (!c.eligible) return;
              var rate = c[key] || 0;
              if (rate <= 0) return;
              var amt = Math.round(c.countedPremium * rate / 100);
              amount += amt;
              var lbl = c.label + ' ' + rate + '%';
              parts[lbl] = parts[lbl] || { rate: rate, base: 0, amount: 0, label: c.label };
              parts[lbl].base += c.countedPremium;
              parts[lbl].amount += amt;
            });
            block.programs.push({
              id: prog.id, name: prog.name, payout: prog.payout, type: 'rate',
              amount: amount, parts: parts, note: prog.note, condition: prog.condition
            });
            if (prog.payout === 'first') block.first += amount; else block.second += amount;
            return;
          }

          /* bracket */
          var rows = [];
          var periods = prog.periods || [{ key: prog.period || 'month', label: prog.periodLabel || '월간', brackets: prog.brackets }];
          periods.forEach(function (period) {
            var value = 0;
            var basket = prog.basket || [];
            var inBasket = function (c) {
              if (basket.length === 0) return true;
              return basket.some(function (g) { return (c.groups || []).indexOf(g) >= 0; });
            };

            if (period.key === 'cont') {
              var firstHalf = 0;
              block.contracts.forEach(function (c) {
                if (!c.eligible || !inBasket(c)) return;
                if (c.bucket === '1-8' || c.bucket === '9-15') firstHalf += c.countedPremium;
              });
              var need = (prog.prevMonth && prog.prevMonth.currentMin ? prog.prevMonth.currentMin : 0) * (prog.unit || 10000);
              var prevVal = prev[a.name + ':' + id + ':' + prog.id];
              var resCont = {
                key: 'cont', label: '연속가동', premium: firstHalf, currentMin: need,
                currentOk: firstHalf >= need && need > 0,
                prevValue: (prevVal === undefined || prevVal === null || prevVal === '') ? null : Number(prevVal),
                brackets: period.brackets || prog.brackets || [],
                unit: prog.unit || 10000,
                prevLabel: prog.prevMonth ? prog.prevMonth.label : '10월 실적',
                currentLabel: prog.prevMonth ? prog.prevMonth.currentLabel : ''
              };
              resCont.achieved = resCont.prevValue == null ? null : bestBracket(resCont.prevValue, resCont.brackets);
              resCont.next = resCont.prevValue == null ? null :
                nextBracket(resCont.prevValue, resCont.brackets);
              resCont.amount = (resCont.prevValue != null && resCont.currentOk && resCont.achieved) ? resCont.achieved[1] * resCont.unit : 0;
              rows.push(resCont);
              return;
            }

            block.contracts.forEach(function (c) {
              if (!c.eligible || !inBasket(c)) return;
              if (period.key === 'month') value += c.countedPremium;
              else if (period.minDay) { if (c.day >= period.minDay && c.day <= (period.maxDay || 31)) value += c.countedPremium; }
              else if (c.bucket === period.key) value += c.countedPremium;
            });
            var brackets = period.brackets || prog.brackets || [];
            var unit = prog.unit || 10000;
            var ach = bestBracket(value / unit, brackets);
            var nxt = nextBracket(value / unit, brackets);
            rows.push({
              key: period.key, label: period.label, premium: value, unit: unit,
              brackets: brackets, achieved: ach, next: nxt,
              amount: ach ? ach[1] * unit : 0,
              gap: nxt ? Math.max(0, nxt[0] * unit - value) : 0,
              addAmount: nxt ? (nxt[1] - (ach ? ach[1] : 0)) * unit : 0
            });
          });

          var amount2 = rows.reduce(function (s, r) { return s + r.amount; }, 0);
          var requires = prog.requiresMonths;
          block.programs.push({
            id: prog.id, name: prog.name, payout: prog.payout, type: 'bracket',
            rows: rows, amount: amount2, note: prog.note, condition: prog.condition,
            requiresMonths: requires, pending: !!(requires && requires.length)
          });
          if (requires && requires.length) {
            block.pending.push({
              program: prog.name, type: 'months',
              amount: amount2,
              text: requires.join('·') + ' 실적이 모두 필요 — 이번 달 기준 ' +
                (amount2 > 0 ? Math.round(amount2).toLocaleString('ko-KR') + '원 조건부' : '구간 미달')
            });
            block.secondPending = (block.secondPending || 0) + amount2;
          } else {
            block.second += amount2;
          }
        });

        /* 다음 구간 목표 모으기 */
        block.programs.forEach(function (p) {
          if (p.type !== 'bracket') return;
          p.rows.forEach(function (row) {
            if (row.key === 'cont') {
              if (row.prevValue == null) {
                block.pending.push({ program: p.name, label: row.prevLabel, text: '10월 실적 입력 시 계산', type: 'prev' });
              }
              return;
            }
            /* 이번 달 그 구간에 계약이 하나도 없으면(0원) ‘더 채우면’ 안내에서 뺀다 */
            if (row.next && row.gap > 0 && row.premium > 0) {
              block.gaps.push({
                program: p.name, label: row.label, gap: row.gap,
                addAmount: row.addAmount, nextThreshold: row.next[0] * row.unit,
                current: row.premium, pending: !!p.pending, requiresMonths: p.requiresMonths,
                condition: p.condition
              });
            }
          });
        });
        block.gaps.sort(function (x, y) {
          if (!!x.pending !== !!y.pending) return x.pending ? 1 : -1;
          return x.gap - y.gap;
        });

        block.total = block.first + block.second;
        a.premium += block.premium;
        a.first += block.first;
        a.second += block.second;
      });
      a.total = a.first + a.second;
      a.gaps = [];
      Object.keys(a.byInsurer).forEach(function (id) {
        a.byInsurer[id].gaps.forEach(function (g) {
          a.gaps.push(Object.assign({ insurer: a.byInsurer[id].name, insurerId: id }, g));
        });
      });
      a.gaps.sort(function (x, y) {
        if (!!x.pending !== !!y.pending) return x.pending ? 1 : -1;
        return x.gap - y.gap;
      });
    });

    agents.sort(function (x, y) { return y.total - x.total; });

    var totals = { premium: 0, first: 0, second: 0, total: 0, count: 0, excluded: 0, eligibleCount: 0 };
    contracts.forEach(function (c) {
      totals.count++;
      if (c.unsupported) return;
      if (c.eligible) totals.eligibleCount++; else totals.excluded++;
    });
    agents.forEach(function (a) { totals.premium += a.premium; totals.first += a.first; totals.second += a.second; });
    totals.total = totals.first + totals.second;

    return { agents: agents, contracts: contracts, totals: totals };
  }

  function bestBracket(value, brackets) {
    var got = null;
    (brackets || []).forEach(function (b) { if (value >= b[0]) got = b; });
    return got;
  }
  function nextBracket(value, brackets) {
    for (var i = 0; i < (brackets || []).length; i++) {
      if (value < brackets[i][0]) return brackets[i];
    }
    return null;
  }

  global.PRIME_ENGINE = {
    readSheet: readSheet,
    evaluate: evaluate,
    resolveRule: resolveRule,
    selfSuspect: selfSuspect,
    parseTerm: parseTerm
  };
})(window);
