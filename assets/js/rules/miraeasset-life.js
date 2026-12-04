/* =========================================================================
 * 미래에셋생명 — 2026년 11월 연동 시책
 * 근거: 프라임에셋 2026년 11월 월간 시책안 (생명보험 미래에셋 p.78~80)
 * ========================================================================= */
(function () {
  window.PRIME_RULES = window.PRIME_RULES || [];

  window.PRIME_RULES.push({
    id: 'miraeasset-life',
    name: '미래에셋생명',
    short: '미래에셋',
    category: '생명보험',
    color: '#F58220',
    aliases: ['미래에셋', '미래에셋생명', '미래에셋생명보험'],
    source: '2026년 11월 미래에셋생명 연동 시책 (공지 p.78~80)',

    cap: { default: 0, note: '공지에 계약당 한도 없음 (월 보험료 1만원 미만 계약 제외)' },

    minTermYears: 0,
    minTermExcept: [],
    excludeSingle: true,

    products: [
      { match: '미래를선택하는종신|간편하게선택하는종신', kind: '종신', label: '미래를선택하는종신·간편하게선택하는종신', rate: 100, secondRate: 300,
        rateByTerm: { 20: 100 }, secondRateByTerm: { 20: 300 }, groups: ['보장성'] },
      { match: '헤리티지라이트', kind: '종신', label: '헤리티지라이트종신', rate: 200, secondRate: 450, groups: ['보장성'] },
      { match: '헤리티지종신', kind: '종신', label: '헤리티지종신', rate: 200, secondRate: 450, groups: ['보장성'] },
      { match: 'M-케어0세', kind: '건강', label: 'M-케어0세부터건강(무해지)', rate: 250, secondRate: 250, groups: ['건강'] },
      { match: 'M-케어', kind: '건강', label: 'M-케어건강(무해지/갱신)', rate: 250, secondRate: 30, groups: ['건강'] },
      { match: '암치료', kind: '건강', label: '암 걱정없는암치료', rate: 250, secondRate: 0, groups: ['건강'] },
      { match: '헤리티지.*정기|헤리티지변액정기', kind: '정기', label: '헤리티지(변액)정기', rate: 100, secondRate: 100, groups: ['보장성'] },
      { match: '치아', kind: '건강', label: '치아보험', rate: 100, secondRate: 100, groups: ['건강'] },
      { match: '미담', kind: '종신', label: '변액종신미담', rate: 250, secondRate: 60, groups: ['보장성'] },
      { match: '미래의약속', kind: '종신', label: '변액종신무배당미래의약속', rate: 100, secondRate: 280, groups: ['보장성'] },
      { match: '변액유니버셜종신', kind: '종신', label: '헤리티지변액유니버셜종신', rate: 100, secondRate: 180, groups: ['보장성'] },
      { match: '경영인을위한정기', kind: '정기', label: '경영인을위한정기보험', rate: 100, secondRate: 0, groups: ['보장성'] },
      { match: '변액연금', kind: '연금', label: '미래에셋생명변액연금', rate: 100, secondRate: 0, groups: ['보장성'] },
      { match: '실손', kind: '실손', label: '실손보험', exclude: '실손보험 시상 제외' },
      { match: '단체', kind: '단체', label: '단체보험', exclude: '단체보험 시상 제외 — 단체보험 시상(p.40) 별도' },
      { match: '.*', kind: '기타', label: '공지에 시상률 없는 상품', rate: 0, exclude: '공지 시상표에 없는 상품 — 확인 필요' }
    ],

    programs: [
      { id: 'fy', type: 'rate', payout: 'first', name: '익월 상품별 시상 (초년도)', note: '실납입 보험료 × 상품별 시상률 · 익월 지급' },
      { id: 'sy', type: 'rate', payout: 'second', name: '2차년 상품별 시상', note: '13회차 유지 시 15차월 지급' }
    ],

    rules: [
      '익월 시상: 미래를선택하는종신·간편하게선택하는종신 20년납 미만 200%·20년납 이상 100%',
      '익월 시상(계속): 헤리티지·헤리티지라이트종신 200%, M-케어건강 250%, 암 걱정없는암치료 250%, 치아 100%, 변액종신미담 250%',
      '2차년 시상: 헤리티지종신 450%, 미래를선택하는종신 20년납 미만 400%, 변액종신미래의약속 280%, 변액종신미담 60%',
      'M-케어건강·0세부터건강·암 걱정없는암치료 10~11월 여행시상: 합산 299,000원↑ → 시드니 4박6일 또는 355만원 (p.80)'
    ],
    exclusions: [
      '단체보험 제외',
      '본인계약(계약자 또는 피보험자가 설계사 본인) 제외',
      '월 보험료 1만원 미만 계약 제외',
      '비월납 계약 제외',
      '보험사가 정한 시책 제한 대상자 제외'
    ],
    limits: [
      '여행시상(10~11월 합산 299,000원)은 미달 시 월납보험료 × 1,000% 현금 지급 조건이라 금액을 산출하지 않았습니다.',
      '변액연금 연금액강화형 10년납 이상 10만원/20만원 구간별 100%/200% 구분은 적용하지 않았습니다.'
    ]
  });
})();
