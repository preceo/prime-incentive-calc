/* =========================================================================
 * AIA생명 — 2026년 11월 연동 시책
 * 근거: 프라임에셋 2026년 11월 월간 시책안 (생명보험 AIA생명 p.93)
 * ========================================================================= */
(function () {
  window.PRIME_RULES = window.PRIME_RULES || [];

  window.PRIME_RULES.push({
    id: 'aia-life',
    name: 'AIA생명',
    short: 'AIA생명',
    category: '생명보험',
    color: '#D0021B',
    aliases: ['AIA생명', 'AIA', 'AIA생명보험'],
    source: '2026년 11월 AIA생명 연동 시책 (공지 p.93)',

    cap: { default: 0, note: '공지에 계약당 한도 없음 (달러 상품은 납입액 구간별 시상률)' },

    minTermYears: 0,
    minTermExcept: [],
    excludeSingle: false,

    products: [
      { match: '안심\\+프라임달러종신', kind: '종신', label: 'AIA 안심+프라임달러종신', rate: 300, secondRate: 150,
        rateByTerm: { 5: 300, 7: 380, 10: 300 }, secondRateByTerm: { 5: 70, 7: 150, 10: 150 }, groups: ['보장성'] },
      { match: '평생안심', kind: '종신', label: 'AIA 평생안심+달러유니버셜종신', rate: 0, secondRate: 100, groups: ['보장성'] },
      { match: '글로벌파워.*연금', kind: '연금', label: 'AIA 글로벌파워미국달러연금(1형)', rate: 250, secondRate: 0, rateByTerm: { 3: 250, 5: 400, 10: 150 }, groups: ['보장성'] },
      { match: '달러로받는연금', kind: '연금', label: 'AIA 달러로받는연금Ⅲ', rate: 2, secondRate: 0, groups: ['보장성'] },
      { match: '글로벌레거시', kind: '종신', label: 'AIA 글로벌레거시미국달러상속종신', rate: 8, secondRate: 0, groups: ['보장성'] },
      { match: '실손', kind: '실손', label: '실손보험', exclude: '실손보험 시상 제외' },
      { match: '.*', kind: '기타', label: '공지에 시상률 없는 상품', rate: 0, exclude: '공지 시상표에 없는 상품 — 확인 필요' }
    ],

    programs: [
      { id: 'fy', type: 'rate', payout: 'first', name: '익월 상품별 시상 (초년도)', note: '월납 초회보험료 × 상품·납기별 시상률 · 익월 지급' },
      { id: 'sy', type: 'rate', payout: 'second', name: '2차년 상품별 시상', note: '13회차 보험료 입금 시 지급 (14차월)' }
    ],

    rules: [
      '익월 시상: AIA 안심+프라임달러종신 5년 300%·7년 380%·10년 300%(1형SI 100~200%), 글로벌파워미국달러연금(1형) 3년 250%·5년 400%·10년 150%',
      '달러 일시납: 달러로받는연금Ⅲ 2.0~2.2%, 글로벌레거시상속종신 8~11% (납입액 구간별)',
      '2차년 시상: 안심+프라임달러종신 5년 70%·7·10년 150%, 평생안심+달러유니버셜종신 10년납↑100%',
      'AIA 평생안심+달러유니버셜종신은 최초 1건에 한해 본인계약도 시상 인정'
    ],
    exclusions: [
      '설계사 본인계약 및 타 설계사 계약 제외 (평생안심+달러유니버셜종신 최초 1건은 예외)',
      '당월 신계약 중 승환계약 판정건 제외',
      '상품의 추가납입 보험료 제외',
      '글로벌파워미국달러연금(2형·3형), 평생안심+달러유니버셜종신 10년납 미만 제외'
    ],
    limits: [
      '달러 일시납 상품은 원화 환산 기준이 없어 엑셀 보험료에 표시된 시상률(%)을 그대로 적용했습니다.',
      '계약일자(청약일) 기준 지급률 적용 원칙은 엑셀 계약일자로만 반영했습니다.'
    ]
  });
})();
