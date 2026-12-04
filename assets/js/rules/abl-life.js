/* =========================================================================
 * ABL생명 — 2026년 11월 연동 시책
 * 근거: 프라임에셋 2026년 11월 월간 시책안 (생명보험 ABL생명 p.77)
 * ========================================================================= */
(function () {
  window.PRIME_RULES = window.PRIME_RULES || [];

  window.PRIME_RULES.push({
    id: 'abl-life',
    name: 'ABL생명',
    short: 'ABL생명',
    category: '생명보험',
    color: '#6B4E9B',
    aliases: ['ABL생명', 'ABL', 'ABL생명보험'],
    source: '2026년 11월 ABL생명 연동 시책 (공지 p.77)',

    cap: { default: 0, note: '공지에 계약당 한도 없음' },

    minTermYears: 0,
    minTermExcept: [],
    excludeSingle: true,

    products: [
      { match: '더채움종신', kind: '종신', label: '(우)우리WON더채움종신', rate: 300, secondRate: 500, groups: ['보장성'] },
      { match: '스테이블종신', kind: '종신', label: '(우)우리WON스테이블종신', rate: 300, secondRate: 500, secondRateByTerm: { 7: 200 }, groups: ['보장성'] },
      { match: '더드림종신', kind: '종신', label: '(무)우리WON더드림종신', rate: 300, secondRate: 200,
        rateByMinTerm: [[15, 100], [10, 200], [7, 300], [5, 200]], secondRateByTerm: { 7: 200 }, groups: ['보장성'] },
      { match: '더블종신', kind: '종신', label: '(무)우리WON더블종신', rate: 200, secondRate: 0,
        rateByMinTerm: [[15, 100], [10, 200], [7, 250]], groups: ['보장성'] },
      { match: '상속종신', kind: '종신', label: '(무)우리WON상속종신', rate: 200, secondRate: 200, groups: ['보장성'] },
      { match: '간편건강|건강N더보장|톡톡튀는여성|케어간병|더담은암', kind: '건강', label: '건강·간병 상품군', rate: 250, secondRate: 760, groups: ['건강'] },
      { match: '실손', kind: '실손', label: '실손보험', exclude: '실손보험 시상 제외' },
      { match: '.*', kind: '기타', label: '공지에 시상률 없는 상품', rate: 0, exclude: '공지 시상표에 없는 상품 — 확인 필요' }
    ],

    programs: [
      { id: 'fy', type: 'rate', payout: 'first', name: '익월 상품별 시상 (초년도)', note: '월납 보험료 × 상품·납기별 시상률 · 익월 지급' },
      { id: 'sy', type: 'rate', payout: 'second', name: '2차년 상품별 시상', note: '13회차 유지 시 14~15차월 지급' }
    ],

    rules: [
      '익월 시상: 더채움종신 300%, 스테이블종신 300%, 더드림종신 5·7년 200~300%·10년 200%·15년↑100%',
      '익월 시상(계속): 더블종신 7년 250%·10년 200%·15년↑100%, 상속종신 200%, 건강·간병 상품군 250%',
      '2차년 시상: 더채움종신 500%, 스테이블종신 7년 200%·10년↑500%, 더드림종신 7년 200%, 상속종신 200%, 건강·간병 760%',
      'ABL생명은 주차·구간 시상 없이 상품별 정률 시상만 운영합니다.'
    ],
    exclusions: [
      '본인계약(계약자 또는 피보험자 = 설계사 본인) 제외',
      'GA 자기계약(법인명/대표명 = 계약자 또는 대표명 = 피보험자) 제외',
      '유연성계약 제외',
      '납입면제·사고보험금 지급으로 소멸된 계약은 차년도 시상 제외'
    ],
    limits: [
      '보험업감독규정 1,200% 초과분은 13회차 이후 지급되지만 계산기에서는 구분하지 않았습니다.'
    ]
  });
})();
