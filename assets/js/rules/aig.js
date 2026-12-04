/* =========================================================================
 * AIG손해보험 — 2026년 11월 연동 시책
 * 근거: 프라임에셋 2026년 11월 월간 시책안 (손해보험 AIG p.38)
 * ========================================================================= */
(function () {
  window.PRIME_RULES = window.PRIME_RULES || [];

  window.PRIME_RULES.push({
    id: 'aig',
    name: 'AIG손해보험',
    short: 'AIG',
    category: '손해보험',
    color: '#B03A2E',
    aliases: ['AIG', 'AIG손해', 'AIG손해보험'],
    source: '2026년 11월 AIG 연동 시책 (공지 p.38)',

    cap: { default: 200000, note: '인보험 20만원 이상 계약은 20만원만 인정' },

    minTermYears: 0,
    minTermExcept: [],
    excludeSingle: true,

    products: [
      { match: '실손', kind: '실손', label: '실손보험', exclude: '실손보험 시상 제외' },
      { match: '단체', kind: '단체', label: '단체보험', exclude: '단체보험 시상 제외 — 단체보험 시상(p.40) 별도' },
      { match: '재물|화재|가정종합', kind: '재물', label: '재물(장기)', exclude: '재물보험 시상 제외 — 장기재물 시상(p.39) 별도' },
      { match: '.*', kind: '보장성', label: '보장성 인보험', rate: 100, secondRate: 500, groups: ['보장성'] }
    ],

    programs: [
      { id: 'fy', type: 'rate', payout: 'first', name: '익월 시상 (초년도)', note: '월납 초회보험료 × 100% · 익월 지급' },
      { id: 'sy', type: 'rate', payout: 'second', name: '2차년 시상', note: '13회차 입금 보험료 × 500% · 15차월 지급' }
    ],

    rules: [
      '익월 시상: 보장성 인보험 <b>100%</b>',
      '2차년 시상: 보장성 인보험 <b>500%</b> (13회차 유지 시 15차월 지급)',
      '3차년 시상: 보장성 인보험 <b>200%</b> (25회차 유지 시 27차월 지급) — 계산기 미반영',
      '보장 구성비 기준 없음(손보 공통 p.5)'
    ],
    exclusions: [
      '당월 취소·철회는 차감 후 정산',
      '자기계약 및 타사 설계사 계약(계약자·피보험자 기준) 제외',
      '기존 계약 취소 후 재가입 건 불인정',
      '불완전판매 계약 제외',
      '일시납 시상 제외'
    ],
    limits: [
      'AIG는 주차·구간 시상 없이 익월·2차년 정률 시상만 운영합니다.',
      '3차년 시상(200%)은 25회차 조건이라 계산에 넣지 않았습니다.'
    ]
  });
})();
