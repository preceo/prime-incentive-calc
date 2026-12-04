/* =========================================================================
 * 처브라이프 — 2026년 11월 연동 시책
 * 근거: 프라임에셋 2026년 11월 월간 시책안 (생명보험 처브라이프 p.90~92)
 * ========================================================================= */
(function () {
  window.PRIME_RULES = window.PRIME_RULES || [];

  window.PRIME_RULES.push({
    id: 'chubb-life',
    name: '처브라이프',
    short: '처브',
    category: '생명보험',
    color: '#C8102E',
    aliases: ['처브라이프', '처브', 'Chubb', '처브생명'],
    source: '2026년 11월 처브라이프 연동 시책 (공지 p.90~92)',

    cap: { default: 0, note: '공지에 계약당 한도 없음 (주계약 보험료 1만원 미만 제외, 익월 특약 시상금 최대 100%)' },

    minTermYears: 0,
    minTermExcept: [],
    excludeSingle: true,

    products: [
      { match: 'New\\s*Medical|뉴메디컬', kind: '종신', label: 'New Medical 종신(1·2종)', rate: 800, secondRate: 300, rateByTerm: { 5: 700, 7: 700, 10: 800, 20: 900 }, secondRateByTerm: { 5: 200, 7: 200, 10: 300, 20: 300 }, groups: ['보장성'] },
      { match: '플러스건강종신', kind: '종신', label: '플러스건강종신(1·2종)', rate: 800, secondRate: 300, rateByTerm: { 7: 700, 10: 800, 20: 900 }, secondRateByTerm: { 7: 200, 10: 300, 20: 300 }, groups: ['보장성'] },
      { match: '수\\(秀\\)종신|秀', kind: '종신', label: 'New 수(秀)종신(1종)', rate: 400, secondRate: 300, rateByTerm: { 7: 400, 10: 400, 15: 100, 20: 100 }, secondRateByTerm: { 7: 300, 10: 300 }, groups: ['보장성'] },
      { match: '패밀리케어정기', kind: '정기', label: '패밀리케어정기', rate: 800, secondRate: 0, groups: ['보장성'] },
      { match: 'VIP변액|변액유니버셜', kind: '종신', label: 'VIP변액유니버셜종신', rate: 100, secondRate: 200, groups: ['보장성'] },
      { match: '매월받는암생활비', kind: '건강', label: '매월받는암생활비보험(갱신형)', rate: 0, secondRate: 600, groups: ['건강'] },
      { match: '실손', kind: '실손', label: '실손보험', exclude: '실손보험 시상 제외' },
      { match: '.*', kind: '기타', label: '공지에 시상률 없는 상품', rate: 0, exclude: '공지 시상표에 없는 상품 — 확인 필요' }
    ],

    programs: [
      { id: 'fy', type: 'rate', payout: 'first', name: '익월 상품별 시상 (초년도)', note: '월납 초회보험료(할인 후) × 상품·납기별 시상률 · 익월 지급' },
      { id: 'sy', type: 'rate', payout: 'second', name: '2차년 상품별 시상', note: '13회차 유지 시 15차월 지급' }
    ],

    rules: [
      '익월 시상: New Medical·플러스건강종신 5·7년 700%·10년 800%·20년 900%, New 수(秀)종신 7·10년 400%·15·20년 100%',
      '익월 시상(계속): 패밀리케어정기 800%, VIP변액유니버셜종신 100%',
      '2차년 시상: New Medical·플러스건강종신 200~300%, New 수(秀)종신 300%, 매월받는암생활비 600%(간편가입)',
      '3차년 시상: New Medical 5·7년 100%·10년 150%, 플러스건강종신 7년 100%·10년 150% (18→28회차)',
      '매월받는암생활비 여행시상(10~12월, 월 4.5만↑·3개월 13.5만↑): 치앙마이·방콕 1인 또는 현금 90만원 (p.92)'
    ],
    exclusions: [
      '일시납, 추가납입, 증액, 중도부과 제외',
      '주계약 보험료 1만원 미만 제외',
      '본인계약 제외',
      '경유·승환·교차계약 제외',
      '익월 시상 후 사망·납입면제 등으로 보험료가 더 발생하지 않으면 차년도 시상 부지급'
    ],
    limits: [
      '익월 시상의 특약 시상금(최대 100%)은 주계약·특약 보험료 구분이 없어 반영하지 않았습니다.',
      '일반형/간편가입형 시상률 차이는 간편가입 기준이 일부 달라 대표값을 적용했습니다.',
      '3차년 시상(28회차)은 계산에 넣지 않았습니다.'
    ]
  });
})();
