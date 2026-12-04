/* =========================================================================
 * 메트라이프 — 2026년 11월 연동 시책
 * 근거: 프라임에셋 2026년 11월 월간 시책안 (생명보험 메트라이프 p.81~83)
 * ========================================================================= */
(function () {
  window.PRIME_RULES = window.PRIME_RULES || [];

  window.PRIME_RULES.push({
    id: 'metlife',
    name: '메트라이프',
    short: '메트라이프',
    category: '생명보험',
    color: '#00A3AD',
    aliases: ['메트라이프', '메트라이프생명', 'MetLife'],
    source: '2026년 11월 메트라이프 연동 시책 (공지 p.81~83)',

    cap: { default: 0, note: '공지에 계약당 한도 없음' },

    minTermYears: 0,
    minTermExcept: [],
    excludeSingle: true,

    products: [
      { match: '백만인을위한달러종신', kind: '종신', label: '(무)백만인을위한달러종신Plus', rate: 400, secondRate: 0, rateByMinTerm: [[15, 200], [7, 400], [5, 300]], groups: ['보장성'] },
      { match: '백만인을위한종신', kind: '종신', label: '(무)백만인을위한종신Plus', rate: 300, secondRate: 0, rateByMinTerm: [[15, 200], [5, 300]], groups: ['보장성'] },
      { match: '달러경영인정기', kind: '정기', label: '(무)The Classic 달러경영인정기', rate: 100, secondRate: 100, groups: ['보장성'] },
      { match: '간편가입360', kind: '건강', label: '(무)간편가입360 종합보장(갱신형)', rate: 200, secondRate: 400, groups: ['건강'] },
      { match: '변액리치정기', kind: '정기', label: '(무)메트라이프변액리치정기', rate: 200, secondRate: 200, groups: ['보장성'] },
      { match: '오로지연금', kind: '연금', label: '(무)오로지연금을위한달러연금', rate: 500, secondRate: 0, groups: ['보장성'] },
      { match: '360\\s*암보험', kind: '건강', label: '(무)360 암보험', rate: 100, secondRate: 0, groups: ['건강'] },
      { match: '3년내고만족', kind: '종신', label: '(무)3년내고만족하는달러종신', rate: 300, secondRate: 100, groups: ['보장성'] },
      { match: '모두의달러종신', kind: '종신', label: '(무)모두의달러종신', rate: 300, secondRate: 0, groups: ['보장성'] },
      { match: '모두의|변액유니버셜', kind: '종신', label: '모두의종신·변액유니버셜 계열', rate: 100, secondRate: 0, groups: ['보장성'] },
      { match: '동행', kind: '연금', label: '(무)변액연금보험동행Plus', rate: 100, secondRate: 0, groups: ['보장성'] },
      { match: '실손', kind: '실손', label: '실손보험', exclude: '실손보험 시상 제외' },
      { match: '.*', kind: '기타', label: '공지에 시상률 없는 상품', rate: 0, exclude: '공지 시상표에 없는 상품 — 확인 필요' }
    ],

    programs: [
      { id: 'fy', type: 'rate', payout: 'first', name: '익월 상품별 시상 (초년도)', note: '월납 초회보험료 × 상품·납기별 시상률 · 익월 지급' },
      { id: 'sy', type: 'rate', payout: 'second', name: '2차년 상품별 시상', note: '13회차 유지 시 15차월 지급' }
    ],

    rules: [
      '익월 시상: 백만인을위한달러종신Plus 5년 300%·7·10년 400%·15·20년 200%, 백만인을위한종신Plus 5·7·10년 300%·15·20년 200%',
      '익월 시상(계속): 오로지연금 500%, 3년내고만족달러종신 300%, 간편가입360 200%, 변액리치정기 200%, 그 외 100%',
      '2차년 시상: 간편가입360(무해약환급금형) 400%, 변액리치정기 200%, 달러경영인정기 100%, 3년내고만족 100%',
      '변액리치정기 추가시상: 10~12월 전략상품 1건 이상 가동 시 +30% (기본 50%)',
      '본부장 달성구간별 시상: 프라임 전체 합산 CSC 기준 1~5억↑ → 5/10/15/20/30% (관리자 시상, p.83)'
    ],
    exclusions: [
      '비월납·일시납 계약 제외',
      '초회보험료 가상계좌 납입건 제외',
      '본인계약(계약 후 본인계약으로 변경 시 소급 적용) 제외',
      '설계사 간 상호계약, GA 법인계약(대표 본인계약 포함) 제외',
      '1차년 제외 특약: 유해약환급형 및 납입면제 특약'
    ],
    limits: [
      '달러종신·달러연금의 원화고정납(계약보험료 기준 최대 10% 포함) 기준은 적용하지 않았습니다.',
      '변액리치정기 추가시상(전략상품 1건 가동)은 조건 충족 여부를 알 수 없어 기본 50%만 적용했습니다.',
      '본부장 시상은 관리자 몫이라 계산에 넣지 않았습니다.'
    ]
  });
})();
