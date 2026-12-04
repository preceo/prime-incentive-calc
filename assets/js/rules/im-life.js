/* =========================================================================
 * iM라이프 — 2026년 11월 연동 시책
 * 근거: 프라임에셋 2026년 11월 월간 시책안 (생명보험 iM라이프 p.88~89)
 * ========================================================================= */
(function () {
  window.PRIME_RULES = window.PRIME_RULES || [];

  window.PRIME_RULES.push({
    id: 'im-life',
    name: 'iM라이프',
    short: 'iM라이프',
    category: '생명보험',
    color: '#5B2C83',
    aliases: ['iM라이프', 'iM라이프생명', 'IM라이프', '아이엠라이프'],
    source: '2026년 11월 iM라이프 연동 시책 (공지 p.88~89)',

    cap: { default: 0, note: '공지에 계약당 한도 없음' },

    minTermYears: 0,
    minTermExcept: [],
    excludeSingle: true,

    products: [
      { match: '당당한인생종신', kind: '종신', label: '당당한인생종신', rate: 300, secondRate: 0, rateByTerm: { 5: 300, 7: 350 }, secondRateByTerm: { 7: 50 }, groups: ['보장성'] },
      { match: '든든한인생치매', kind: '간병', label: '든든한인생치매', rate: 200, secondRate: 0, rateByTerm: { 5: 200, 7: 300 }, groups: ['간병'] },
      { match: 'Active\\s*Care|액티브케어', kind: '간병', label: 'iM Active Care 치매간병', rate: 400, secondRate: 400,
        rateByTerm: { 10: 400, 15: 400, 20: 500, 30: 500 }, secondRateByTerm: { 10: 400, 15: 400, 20: 1000, 30: 1000 }, groups: ['간병'] },
      { match: '마음든든플러스', kind: '종신', label: '마음든든플러스유니버셜종신', rate: 200, secondRate: 100, groups: ['보장성'] },
      { match: '스타트PRO|마스터PRO|트래블PRO', kind: '연금', label: 'iM 스타트·마스터·트래블PRO변액연금', rate: 300, secondRate: 0,
        rateByTerm: { 5: 100, 7: 150, 10: 300, 12: 300, 15: 350, 20: 350 }, groups: ['보장성'] },
      { match: '세이프PRO', kind: '연금', label: 'iM 세이프PRO연금', rate: 200, secondRate: 100, rateByTerm: { 5: 200, 7: 200, 10: 300 }, secondRateByTerm: { 10: 200 }, groups: ['보장성'] },
      { match: '마이솔루션AI', kind: '연금', label: '마이솔루션AI 변액연금', rate: 30, secondRate: 0, rateByTerm: { 5: 30, 7: 30, 10: 50 }, groups: ['보장성'] },
      { match: 'PlusPRO|플러스PRO', kind: '연금', label: 'PlusPRO 연금보험', rate: 300, secondRate: 0, groups: ['보장성'] },
      { match: '실손', kind: '실손', label: '실손보험', exclude: '실손보험 시상 제외' },
      { match: '.*', kind: '기타', label: '공지에 시상률 없는 상품', rate: 0, exclude: '공지 시상표에 없는 상품 — 확인 필요' }
    ],

    programs: [
      { id: 'fy', type: 'rate', payout: 'first', name: '익월 상품별 시상 (초년도)', note: '월납 초회보험료 × 상품·납기별 시상률 · 익월 지급' },
      { id: 'sy', type: 'rate', payout: 'second', name: '2차년 상품별 시상', note: '13회차 유지 시 14~15차월 지급' }
    ],

    rules: [
      '익월 시상: 당당한인생종신 5년 300%·7년 350%, 든든한인생치매 5년 200%·7년 300%, Active Care 치매간병 10·15년 400%·20·30년 500%',
      '익월 시상(계속): 마음든든플러스유니버셜종신 200%, 스타트·마스터·트래블PRO 10·12년 300%·15·20년 350%, 세이프PRO 200~300%',
      '2차년 시상: Active Care 치매간병 20·30년 1,000%, 10·15년 400%, 마음든든플러스 100%, 세이프PRO 100~200%',
      'iM Pick 추천플랜: Active Care 치매간병 iM Pick100 100%·iM Pick200 200% (p.89)'
    ],
    exclusions: [
      '본인계약(계약자 또는 피보험자) 제외',
      'GA 본인계약 제외',
      '초년도 시책비는 보험업감독규정 1,200% 한도 내에서 지급'
    ],
    limits: [
      'iM Pick 추천플랜 시책(플랜 가입 여부)은 엑셀에서 확인할 수 없어 계산에 넣지 않았습니다.',
      '마이솔루션AI 변액연금S(20만원↑)는 별도 시상률이지만 구분하지 않고 기본 30~50%를 적용했습니다.'
    ]
  });
})();
