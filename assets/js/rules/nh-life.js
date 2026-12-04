/* =========================================================================
 * NH농협생명 — 2026년 11월 연동 시책
 * 근거: 프라임에셋 2026년 11월 월간 시책안 (생명보험 NH생명 p.57~58)
 * ========================================================================= */
(function () {
  window.PRIME_RULES = window.PRIME_RULES || [];

  window.PRIME_RULES.push({
    id: 'nh-life',
    name: 'NH농협생명',
    short: 'NH생명',
    category: '생명보험',
    color: '#00857E',
    aliases: ['NH생명', 'NH농협생명', 'NH농협생명보험', '농협생명'],
    source: '2026년 11월 NH생명 연동 시책 (공지 p.57~58)',

    cap: { default: 0, note: '공지에 계약당 한도 없음' },

    minTermYears: 0,
    minTermExcept: [],
    excludeSingle: true,

    products: [
      { match: '건강채움.*암종신|암종신.*스마트페이', kind: '종신', label: '건강채움NH 암종신(스마트페이)', rate: 450, secondRate: 200, groups: ['보장성'] },
      { match: '건강채움.*암종신', kind: '종신', label: '건강채움NH 암종신(일반페이)', rate: 450, secondRate: 400, rateByTerm: { 15: 380 }, secondRateByTerm: { 15: 370 }, groups: ['보장성'] },
      { match: '마이초이스', kind: '종신', label: '마이초이스NH종신(일부지급형)', rate: 300, secondRate: 250, rateByTerm: { 10: 300, 12: 150 }, secondRateByTerm: { 10: 250 }, groups: ['보장성'] },
      { match: '투스텝', kind: '종신', label: '투스텝NH종신', rate: 450, secondRate: 400, rateByTerm: { 10: 450, 12: 150 }, secondRateByTerm: { 10: 400 }, groups: ['보장성'] },
      { match: '경영인정기', kind: '정기', label: '행복한NH경영인정기', rate: 150, secondRate: 200, groups: ['보장성'] },
      { match: '간병안심요양', kind: '간병', label: 'NH올원더풀간병안심요양', rate: 350, secondRate: 700, rateByTerm: { 30: 150 }, secondRateByTerm: { 30: 850 }, groups: ['보장성'] },
      { match: '기억안심치매', kind: '간병', label: 'NH올원더풀기억안심치매', rate: 250, secondRate: 700, rateByTerm: { 20: 270 }, secondRateByTerm: { 20: 550 }, groups: ['보장성'] },
      { match: '백세팔팔', kind: '건강', label: '백세팔팔NH건강', rate: 350, secondRate: 0, groups: ['건강'] },
      { match: '9988', kind: '건강', label: '9988NH건강', rate: 50, secondRate: 350, groups: ['건강'] },
      { match: '핑크케어', kind: '건강', label: '핑크케어NH건강', rate: 350, secondRate: 350, groups: ['건강'] },
      { match: '건강플러스.*통합', kind: '건강', label: '건강플러스NH통합(해약미지급)', rate: 400, secondRate: 1200, rateByTerm: { 10: 400, 15: 490 }, secondRateByTerm: { 10: 1100, 15: 1200 }, groups: ['건강'] },
      { match: '치료비안심해2', kind: '건강', label: '치료비안심해2NH건강', rate: 280, secondRate: 700, rateByTerm: { 10: 280 }, groups: ['건강'] },
      { match: '실손', kind: '실손', label: '실손보험', exclude: '실손보험 시상 제외(p.57 실적제외 2)' },
      { match: '.*', kind: '건강', label: '그 외 건강보장성', rate: 50, secondRate: 100, groups: ['건강'] }
    ],

    programs: [
      { id: 'fy', type: 'rate', payout: 'first', name: '익월 상품별 시상 (초년도)', note: '월납 보험료 × 상품·납기별 시상률 · 익월 지급' },
      { id: 'sy', type: 'rate', payout: 'second', name: '2차년 상품별 시상', note: '13회차 유지 시 14~15차월 지급' }
    ],

    rules: [
      '익월 시상: 건강채움NH 암종신 450%, 마이초이스·투스텝NH종신 300~450%, 간병안심요양 350%, 기억안심치매 250~270%',
      '익월 시상(계속): 백세팔팔·핑크케어NH건강 350%, 건강플러스NH통합 400~490%, 치료비안심해2 280~300%, 그 외 건강보장성 50%',
      '2차년 시상: 간병안심요양 700~850%, 기억안심치매 550~700%, 건강플러스NH통합 1,100~1,200%, 치료비안심해2 700%, 암종신 200~400%',
      '2차년 시상(계속): 마이초이스 250%, 투스텝 400%, 경영인정기 200%, 백세팔팔 100%, 9988·핑크케어 350%',
      'NH생명은 주차·구간 시상 없이 상품별 정률 시상만 운영합니다(p.57~58).'
    ],
    exclusions: [
      '설계사 본인계약(모집자 = 계약자 또는 피보험자) 제외',
      '일시납·실손보험 제외',
      '보험상품 비교설명 확인 의무 등 조치사항 위반 시 제외',
      '해피콜 미완료 반송 건 제외',
      '마이초이스NH종신 표준형 제외',
      '2차년 시상 지급 시점 계약 해지된 GA에서 발생한 시상금 제외'
    ],
    limits: [
      '표준형·비갱신 구분에 따른 시상률 차이는 엑셀 정보로 판별할 수 없어 대표 시상률을 적용했습니다.',
      '건강플러스NH통합·간병안심요양·기억안심치매·암종신·투스텝종신은 2차년 환수 기준이 별도(14~31회차 차등)입니다.'
    ]
  });
})();
