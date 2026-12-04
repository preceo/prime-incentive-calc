/* =========================================================================
 * 교보생명 — 2026년 11월 연동 시책
 * 근거: 프라임에셋 2026년 11월 월간 시책안 (생명보험 교보생명 p.86~87)
 * ========================================================================= */
(function () {
  window.PRIME_RULES = window.PRIME_RULES || [];

  window.PRIME_RULES.push({
    id: 'kyobo-life',
    name: '교보생명',
    short: '교보생명',
    category: '생명보험',
    color: '#00539C',
    aliases: ['교보생명', '교보생명보험', '교보'],
    source: '2026년 11월 교보생명 연동 시책 (공지 p.86~87)',

    cap: { default: 0, note: '공지에 계약당 한도 없음' },

    minTermYears: 0,
    minTermExcept: [],
    excludeSingle: true,

    products: [
      { match: '모두지킴종신', kind: '종신', label: '(간편)모두지킴종신', rate: 300, secondRate: 300, secondRateByTerm: { 15: 300 }, groups: ['보장성'] },
      { match: '경영인정기', kind: '정기', label: '(간편)경영인정기(90세만기)', rate: 270, secondRate: 230, groups: ['보장성'] },
      { match: '3밸런스보장', kind: '건강', label: '(간편)3밸런스보장PLUS', rate: 250, secondRate: 450, secondRateByTerm: { 20: 400 }, groups: ['건강'] },
      { match: '밸런스건강', kind: '건강', label: '(간편)밸런스건강', rate: 250, secondRate: 50, groups: ['건강'] },
      { match: '다시채움건강종신', kind: '건강', label: '(간편)다시채움건강종신', rate: 250, secondRate: 300, rateUnder10: 125, groups: ['건강'] },
      { match: '실속건강종신', kind: '건강', label: '(간편)실속건강종신[저해지]', rate: 150, secondRate: 150, rateUnder10: 75, groups: ['건강'] },
      { match: '실손', kind: '실손', label: '실손보험', exclude: '실손보험 시상 제외' },
      { match: '.*', kind: '기타', label: '공지에 시상률 없는 상품', rate: 0, exclude: '공지 시상표에 없는 상품 — 확인 필요' }
    ],

    programs: [
      { id: 'fy', type: 'rate', payout: 'first', name: '익월 상품별 시상 (초년도)', note: '월납 보험료 × 상품·납기별 시상률 · 익월 지급' },
      { id: 'sy', type: 'rate', payout: 'second', name: '2차년 상품별 시상', note: '13회차 유지 시 14차월 지급' }
    ],

    rules: [
      '익월 시상: (간편)모두지킴종신 300%, (간편)경영인정기 270%, 3밸런스보장PLUS 250%, 밸런스건강 250%',
      '익월 시상(계속): 다시채움건강종신 10년납↑250%·10년납 미만 125%, 실속건강종신 10년납↑150%·미만 75%',
      '2차년 시상: 3밸런스보장PLUS 7~15년 450%·20년 400%, 모두지킴종신 300%, 다시채움건강종신 300%, 경영인정기 230%',
      '12회차 이내 미유지 시 기지급액 × (12 − 유지회차) ÷ 12로 환수 (교보생명 특유 기준)'
    ],
    exclusions: [
      '본인계약(계약자·피보험자·수익자 포함 시) 제외',
      'GA 계약 제외',
      '교보 (간편)3밸런스보장PLUS 5년납은 지원 제외',
      '프로모션은 주계약 보험료에 한해 지원 (밸런스건강은 예외)'
    ],
    limits: [
      '교보는 주차·구간 시상 없이 상품별 정률 시상만 운영합니다.',
      '3밸런스보장PLUS 5년납 제외와 주계약 한정은 엑셀 납기·보험료 구성으로 그대로 계산했습니다.'
    ]
  });
})();
