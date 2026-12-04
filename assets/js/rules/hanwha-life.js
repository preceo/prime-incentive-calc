/* =========================================================================
 * 한화생명 — 2026년 11월 연동 시책
 * 근거: 프라임에셋 2026년 11월 월간 시책안 (생명보험 한화생명 p.67~70)
 * ========================================================================= */
(function () {
  window.PRIME_RULES = window.PRIME_RULES || [];

  window.PRIME_RULES.push({
    id: 'hanwha-life',
    name: '한화생명',
    short: '한화생명',
    category: '생명보험',
    color: '#F7A600',
    aliases: ['한화생명', '한화생명보험'],
    source: '2026년 11월 한화생명 연동 시책 (공지 p.67~70)',

    cap: { default: 0, note: '공지에 계약당 한도 없음' },

    minTermYears: 0,
    minTermExcept: [],
    excludeSingle: true,

    products: [
      { match: '실속가득H통합|시그니처H통합', kind: '건강', label: '실속가득H통합·시그니처H통합', rate: 400, secondRate: 200, groups: ['건강', '시그니처'] },
      { match: '시그니처H암', kind: '건강', label: '(일반/간편)시그니처H암보험', rate: 500, secondRate: 800, rateUnder10: 300, groups: ['건강'] },
      { match: '치매담은간병플러스', kind: '간병', label: '치매담은간병플러스', rate: 450, secondRate: 350, rateByTerm: { 15: 300, 20: 400 }, secondRateByTerm: { 15: 250 }, groups: ['간병'] },
      { match: '실속가득H치매간병|H치매간병', kind: '간병', label: '실속가득H치매간병·H치매간병', rate: 450, secondRate: 0, groups: ['간병'] },
      { match: '밸류플러스보장', kind: '건강', label: '밸류플러스보장보험2.0', rate: 450, secondRate: 100, rateByTerm: { 5: 450, 7: 400, 10: 350 }, secondRateByTerm: { 5: 50, 7: 50, 10: 100 }, groups: ['건강'] },
      { match: 'H종신보험', kind: '종신', label: 'H종신보험', rate: 400, secondRate: 0, rateByTerm: { 5: 400, 7: 400 }, groups: ['보장성'] },
      { match: '필요할때쓰는종신', kind: '종신', label: '필요할때쓰는종신', rate: 300, secondRate: 350, rateByTerm: { 10: 300, 12: 300 }, secondRateByTerm: { 10: 350, 12: 550 }, groups: ['보장성'] },
      { match: '건강더한종신', kind: '종신', label: '건강더한종신', rate: 350, secondRate: 250, rateByTerm: { 7: 400, 10: 350 }, secondRateByTerm: { 7: 150, 10: 250 }, groups: ['보장성'] },
      { match: '상속H종신', kind: '종신', label: '상속H종신', rate: 200, secondRate: 150, rateByTerm: { 15: 150, 20: 200 }, secondRateByTerm: { 20: 150 }, groups: ['보장성'] },
      { match: '하나로H종신', kind: '종신', label: '하나로H종신', rate: 250, secondRate: 250, rateByTerm: { 10: 250, 15: 250, 20: 250 }, secondRateByTerm: { 10: 250, 15: 400, 20: 400 }, groups: ['보장성'] },
      { match: '경영인H정기', kind: '정기', label: '경영인H정기', rate: 100, secondRate: 400, groups: ['보장성'] },
      { match: '영사모든든', kind: '건강', label: '영사모든든건강플러스', rate: 100, secondRate: 0, groups: ['건강'] },
      { match: '실손|스마트H상해|H기업재해|튼튼이치아|곰두리', kind: '제외', label: '시상 제외 상품', exclude: '(전환)실손·스마트H상해·H기업재해·튼튼이치아·곰두리 시상 제외(p.67 실적제외 3)' },
      { match: '연금|저축', kind: '저축', label: '연금·저축성', exclude: '연금·저축성 상품은 보장성 시상 대상 아님' },
      { match: '.*', kind: '보장성', label: '그 외 보장성 상품', rate: 100, secondRate: 0, groups: ['보장성'] }
    ],

    programs: [
      { id: 'fy', type: 'rate', payout: 'first', name: '익월 상품별 시상 (초년도)', note: '월납 초회보험료 × 상품·납기별 시상률 · 익월 지급' },
      { id: 'sy', type: 'rate', payout: 'second', name: '2차년 상품별 시상', note: '13회차 유지 시 15차월 지급' },
      {
        id: 'sig', type: 'bracket', payout: 'second', name: '건강보험 시그니처 특별시상 (실속가득H·시그니처H통합)',
        basket: ['시그니처'], unit: 10000,
        periods: [
          { key: 'd1', label: '11.1~22일', minDay: 1, maxDay: 22, brackets: [[10, 70], [20, 140], [30, 210], [50, 350], [70, 490], [100, 700]] },
          { key: 'd2', label: '11.23~30일', minDay: 23, maxDay: 31, brackets: [[10, 50], [20, 100], [30, 150], [50, 250], [70, 350], [100, 500]] }
        ],
        condition: '13회차 유지 시 15차월 지급 · 기간별 중복지원 없음'
      },
      {
        id: 'early', type: 'bracket', payout: 'second', name: '건강보험 시그니처 조기가동 (1~15일)',
        basket: ['시그니처'], unit: 10000,
        periods: [{ key: 'd1', label: '1~15일', minDay: 1, maxDay: 15, brackets: [[5, 10]] }],
        condition: '13회차 유지 시 15차월 지급'
      }
    ],

    rules: [
      '익월 시상: 실속가득H통합·시그니처H통합 400%, 시그니처H암 10년납↑500%·10년납 미만 300%, 치매담은간병플러스 300~450%',
      '익월 시상(계속): H치매간병 450%, 밸류플러스보장2.0 350~450%, H종신 400%, 필요할때쓰는종신 300%, 건강더한종신 350~400%',
      '익월 시상(계속): 상속H종신 150~200%, 하나로H종신 250%, 경영인H정기 100%, 그 외 보장성 100%',
      '2차년 시상: 시그니처H암 800%, 필요할때쓰는종신 350~550%, 경영인H정기 400%, 하나로H종신 250~400%, 실속가득H통합 200%',
      '시그니처 특별시상: 11.1~22일 10/20/30/50/70/100만↑ → 70/140/210/350/490/700만원, 11.23~30일 → 50/100/150/250/350/500만원',
      '시그니처 조기가동: 1~15일 5만↑ → 10만원',
      '10~11월 시그니처 연속가동: 10월 10만↑ 달성자 대상 11.1~22·11.23~30 각 10~700만원 (p.70)',
      '이글스멤버쉽: 직전 3개월 5만↑ 달성자 10~400만원 (p.70)'
    ],
    exclusions: [
      '대표 및 FC 본인계약(계약자·주피보험자 기준) 제외 — 시그니처H통합[보장통장]·실속가득H통합·시그니처H암·건강더한종신은 포함',
      '연납·일시납 등 비월납 실적 제외',
      '(전환)실손, 스마트H상해, H기업재해, 튼튼이치아, 곰두리보장보험 시상 제외',
      '납입기간 5년 미만 계약은 실적 50% 인정'
    ],
    limits: [
      '납입기간 5년 미만 50% 인정은 적용하지 않았습니다.',
      '연속가동·이글스멤버쉽은 전월(10월) 실적이 필요해 계산에 넣지 않았습니다.',
      '일반형/간편형 구분에 따른 시상률 차이는 대표값을 적용했습니다.'
    ]
  });
})();
