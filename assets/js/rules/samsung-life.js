/* =========================================================================
 * 삼성생명 — 2026년 11월 연동 시책
 * 근거: 프라임에셋 2026년 11월 월간 시책안 (생명보험 삼성생명 p.52~56)
 * ========================================================================= */
(function () {
  window.PRIME_RULES = window.PRIME_RULES || [];

  window.PRIME_RULES.push({
    id: 'samsung-life',
    name: '삼성생명',
    short: '삼성생명',
    category: '생명보험',
    color: '#1428A0',
    aliases: ['삼성생명', '삼성생명보험'],
    source: '2026년 11월 삼성생명 연동 시책 (공지 p.52~56)',

    cap: { default: 0, note: '공지에 계약당 한도 없음' },

    minTermYears: 0,
    minTermExcept: [],
    excludeSingle: true,

    products: [
      { match: '골든종신', kind: '종신', label: '골든종신', rate: 120, secondRate: 0, groups: ['보장성'] },
      { match: '밸런스종신', kind: '종신', label: '밸런스종신', rate: 300, secondRate: 0, groups: ['보장성'] },
      { match: '더착한종신|VVIP', kind: '종신', label: '(간편)더착한종신·VVIP종신', rate: 500, secondRate: 200, rateByTerm: { 15: 300 }, secondRateByTerm: { 15: 200 }, groups: ['보장성'] },
      { match: '올백종신', kind: '종신', label: '올백종신', rate: 300, secondRate: 200, groups: ['보장성'] },
      { match: '더행복종신|더사랑종신', kind: '종신', label: '더행복종신·간편더사랑종신(1~15일 입금)', rate: 500, secondRate: 0, groups: ['보장성'], dayRange: [1, 15], rateByMinTerm: [[7, 500], [5, 600]] },
      { match: '더행복종신|더사랑종신', kind: '종신', label: '더행복종신·간편더사랑종신(16~30일 입금)', rate: 450, secondRate: 0, groups: ['보장성'], dayRange: [16, 31], rateByMinTerm: [[7, 450], [5, 500]] },
      { match: '암치료플러스', kind: '종신', label: '암치료플러스종신', rate: 300, secondRate: 500, groups: ['보장성'] },
      { match: '라이트|다모은건강|1540청춘|4180인생|가족대표건강', kind: '건강', label: '건강상품(The라이트·다모은·1540·4180·가족대표)', rate: 250, secondRate: 30, groups: ['건강'],
        rateByMinTerm: [[11, 500]], secondRateByMinTerm: [[11, 50]] },
      { match: '더블보장', kind: '종신', label: '(간편)더블보장', rate: 200, secondRate: 500, groups: ['보장성'] },
      { match: '플러스원건강', kind: '건강', label: '플러스원건강', rate: 400, secondRate: 400, groups: ['건강'], rateByMinTerm: [[20, 400]], secondRateByMinTerm: [[20, 600]] },
      { match: '시니어대표건강', kind: '건강', label: '시니어대표건강', rate: 300, secondRate: 500, groups: ['건강'] },
      { match: '치아|Dream\\s*건강|드림건강', kind: '건강', label: '치아·THE Dream 건강', rate: 100, secondRate: 0, groups: ['건강'] },
      { match: '단체|기업재해|삼성정기', kind: '정기', label: '단체·기업재해·삼성정기', rate: 70, secondRate: 0, groups: ['보장성'], rateByMinTerm: [[10, 200]] },
      { match: 'CEO보장정기', kind: '정기', label: '(간편)CEO보장정기', rate: 100, secondRate: 0, groups: ['보장성'] },
      { match: '연금|적금|저축', kind: '저축', label: '연금·저축성', exclude: '연금·저축성 상품은 보장성 시상 대상 아님(더한결같은행복연금만 별도)' },
      { match: '.*', kind: '기타', label: '공지에 시상률 없는 상품', rate: 0, groups: [], exclude: '공지 시상표에 없는 상품 — 확인 필요' }
    ],

    programs: [
      { id: 'fy', type: 'rate', payout: 'first', name: '익월 상품별 시상 (초년도)', note: '월납 초회보험료 × 상품·납기별 시상률 · 익월 지급' },
      { id: 'sy', type: 'rate', payout: 'second', name: '2차년 상품별 시상', note: '13회차 유지 시 15차월 지급' },
      {
        id: 'health', type: 'bracket', payout: 'second', name: '건강상해 구간시상',
        basket: ['건강'], unit: 10000,
        periods: [
          { key: 'd1', label: '11.1~15일', minDay: 1, maxDay: 15, brackets: [[5, 10], [10, 25], [20, 50], [30, 100], [50, 150], [100, 250]] },
          { key: 'd2', label: '11.16~30일', minDay: 16, maxDay: 31, brackets: [[5, 5], [10, 10], [20, 20], [30, 40], [50, 60], [100, 100]] }
        ],
        condition: '13회차 유지 시 15차월 지급 · 10년납 이하 월초 50% 인정'
      }
    ],

    rules: [
      '익월 시상: 밸런스·올백종신 300%, (간편)더착한·VVIP종신 15년납↑300%/15년납 미만 500%, 암치료플러스종신 300%',
      '더행복·간편더사랑종신: 1~15일 입금 5년납 600%·7년납↑500%, 16~30일 입금 5년납 500%·7년납↑450% (계약일자로 구분 적용)',
      '건강상품(The라이트·다모은·1540·4180·가족대표): 10년납 초과 500%, 10년납 이하 250% (2차년 50%/30%)',
      '플러스원건강 20년납↑ 400%(2차년 600%), 시니어대표건강 300%(2차년 500%), (간편)더블보장 200%(2차년 500%)',
      '건강상해 구간시상: 11.1~15일 5/10/20/30/50/100만↑ → 10/25/50/100/150/250만원, 11.16~30일 → 5/10/20/40/60/100만원',
      'The라이트(간편)건강 조기가동: 11.1~8일 10만원(5만↑), 중복지급 없음',
      '10~11월·11~12월 건강상해 연속가동: 10.12~31·11.1~15 / 11.16~30·12.1~13 각 10/20/30/50만↑ → 10~300만원'
    ],
    exclusions: [
      '건강상해: 실손·곰두리·올바른성장·태아형 상품 제외',
      '전 상품 유(有)해지형 제외',
      '할증보험료 제외',
      '비월납·일시납 제외 (더한결같은행복연금보험만 지급)',
      '본인계약(본인이 계약자 또는 피보험자) 제외, 1년 이내 계약자를 본인·소속GA로 변경 시 전액 환수',
      '단체보험·기업재해·삼성정기 10년납 미만은 70%'
    ],
    limits: [
      '10년납 이하 월초 50% 인정과 유해지형·할증보험료 제외는 엑셀 정보로 판별할 수 없어 적용하지 못했습니다.',
      '보장성인보험 프리미어멤버십·드림플러스 여행은 보험사 선정자·여행 조건이라 계산에 넣지 않았습니다.'
    ]
  });
})();
