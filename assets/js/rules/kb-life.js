/* =========================================================================
 * KB라이프 — 2026년 11월 연동 시책
 * 근거: 프라임에셋 2026년 11월 월간 시책안 (생명보험 KB라이프 p.49~51)
 * ========================================================================= */
(function () {
  window.PRIME_RULES = window.PRIME_RULES || [];

  window.PRIME_RULES.push({
    id: 'kb-life',
    name: 'KB라이프',
    short: 'KB라이프',
    category: '생명보험',
    color: '#F2B705',
    source: '2026년 11월 KB라이프 연동 시책 (공지 p.49~51)',

    cap: { default: 0, note: '공지에 계약당 한도 없음(설계사 본인계약·GA 계약자 신계약·일시납 제외)' },

    minTermYears: 0,
    minTermExcept: [],

    /* rate: 익월(초년도) 설계사 시상률 / secondRate: 2차년(13회차 유지) 설계사 시상률 */
    products: [
      { match: '넥스트레벨업', kind: '연금', label: '넥스트레벨업 연금(보증형)', rate: 400, secondRate: 0, groups: ['보장성'] },
      { match: '트리플레벨업', kind: '연금', label: '트리플레벨업 연금(보증형)', rate: 350, secondRate: 0, groups: ['보장성'] },
      { match: '100세든든', kind: '연금', label: 'KB 100세든든 연금', rate: 700, rateUnder10: 200, secondRate: 0, groups: ['보장성'] },
      { match: '약속플러스', kind: '종신', label: '약속플러스 종신보험', rate: 300, secondRate: 0, groups: ['보장성'] },
      { match: '리턴', kind: '종신', label: 'KB리턴 종신보험', rate: 200, rateUnder10: 100, secondRate: 200, secondRateUnder10: 100, groups: ['보장성'] },
      { match: '경영인', kind: '정기', label: 'KB경영인정기보험 III', rate: 100, secondRate: 300, groups: ['보장성'] },
      { match: '딱좋은|떡좀은', kind: '건강', label: '딱좋은 건강보험군(무해지)', rate: 350, secondRate: 250, groups: ['보장성', '건강'] },
      { match: '역모기지|라이프파트너|더블업|달러평생|무배당', kind: '종신', label: '역모기지·라이프파트너 종신', rate: 150, secondRate: 150, groups: ['보장성'] },
      { match: '정기보험|소득보장', kind: '정기', label: '정기·소득보장보험', rate: 50, secondRate: 0, groups: ['보장성'] },
      { match: '.*', kind: '기타', label: '공지에 시상률 없는 상품', rate: 0, secondRate: 0, groups: [], exclude: '공지 시상표에 없는 상품 — 확인 필요' }
    ],

    programs: [
      {
        id: 'fy', type: 'rate', payout: 'first', name: '익월 상품별 시상 (초년도)',
        note: '상품별 설계사 시상률 × 월납 보험료 · 익월 지급'
      },
      {
        id: 'health', type: 'bracket', payout: 'second', name: '설계사 건강보험 구간 합산 시상',
        basket: ['건강'], unit: 10000, period: 'month',
        brackets: [[5, 25], [10, 180], [20, 360], [30, 540], [40, 680], [50, 800], [100, 1200]],
        condition: '13회차 유지 시 15차월 지급 · 딱좋은 건강보험군 합산'
      },
      {
        id: 'sy', type: 'rate', payout: 'second', name: '2차년 상품별 시상',
        note: '13회차 유지 시 14~15차월 지급 · 딱좋은 건강보험군 250%'
      }
    ],

    rules: [
      '익월 상품별 시상(설계사): 넥스트레벨업 연금 400% · 트리플레벨업 350% · KB 100세든든 연금 10년납↑ 700%(5·7년납 200%) · 약속플러스 종신 300% · KB리턴 종신 200% · 딱좋은 건강보험군 350%',
      '2차년 상품별 시상(설계사): 딱좋은 건강보험군 250% · KB경영인정기 300% · KB리턴 종신 200%',
      '설계사 건강보험 구간 합산: 5/10/20/30/40/50/100만↑ → 25/180/360/540/680/800/1,200만원',
      '건강보험 갱신형 상품 추가 구간: 5/10/20/30만↑ → 20/40/80/120만원',
      '전략담보 특약 추가 시상: 5/10/20/30만↑ → 2/5/10/15만원'
    ],
    exclusions: [
      '설계사 본인계약(모집인 = 계약자 또는 피보험자)',
      'GA가 계약자인 신계약',
      '공진된 사망·일시납 계약(일시납은 별도 시상률)',
      '13회차 확인 시점 월납보험료 실적 산출 기준: 14차월에 정상유지 계약만 인정(13회 도중 납입 후 해약 시 제외)'
    ],
    limits: [
      '건강보험 갱신형 추가 구간·전략담보 특약 시상은 계약별 갱신형 여부/특약 보험료 데이터가 없어 계산하지 않았습니다.',
      '부본장·지사 시상분은 설계사 개인 몫이 아니므로 제외했습니다.'
    ]
  });
})();
