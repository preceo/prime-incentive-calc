/* =========================================================================
 * 주간·제외기준 탭 — 데이터에서 마감 일정과 회사별 기준을 만들어 보여줍니다.
 * ========================================================================= */
(function () {
  'use strict';
  var C = window.CORE;
  var el = function (id) { return document.getElementById(id); };

  function guide() {
    var box = el('guideOut');
    if (!box) return;
    var html = '';

    /* 1. 마감 캘린더 */
    var byDate = {};
    C.companies().forEach(function (c) {
      (c.progs || []).forEach(function (p) {
        if (!p.dl) return;
        (byDate[p.dl] = byDate[p.dl] || []).push({ c: c, p: p });
      });
    });
    var dates = Object.keys(byDate).sort(function (a, b) {
      return Number(a.split('/')[1]) - Number(b.split('/')[1]);
    });
    html += '<section class="gsec"><h3>📅 12월 마감 일정</h3><div class="dlstack">';
    dates.forEach(function (d) {
      html += '<div class="dlblock"><div class="dlc-h">12월 ' + d.split('/')[1] + '일 <span class="cnt">' + byDate[d].length + '건</span></div>';
      byDate[d].forEach(function (x) {
        html += '<div class="dlc-row"><b>' + x.c.short + '</b> ' + x.p.n + (x.p.dl ? '' : '') + '</div>';
      });
      html += '</div>';
    });
    html += '</div></section>';

    /* 2. 연계·3개월 시상 */
    html += '<section class="gsec"><h3>🔗 연계·3개월 연속 시상</h3><div class="tblwrap"><table class="tbl"><thead><tr><th>보험사</th><th>시상</th><th>필요 실적</th><th>구간</th><th>마감</th></tr></thead><tbody>';
    C.companies().forEach(function (c) {
      (c.progs || []).forEach(function (p) {
        if (p.t !== 'link' && p.t !== 'months') return;
        var need = p.prev ? (p.prev.label + ' ' + (p.prev.min || 0) + '만↑ → ' + p.cur.label + ' ' + (p.cur.min || 0) + '만↑')
          : ((p.months || []).join(' · ') + ' 연속');
        var br = p.br ? p.br.map(function (b) { return b[0] + '→' + b[1]; }).join(' / ') : '';
        html += '<tr><td>' + c.short + '</td><td>' + p.n + (p.u ? ' <span class="tag">확인필요</span>' : '') + '</td><td>' + need + '</td><td class="num">' + br + '</td><td>' + (p.dl || '') + '</td></tr>';
      });
    });
    html += '</tbody></table></div><p class="note">구간 표기는 “기준 만원 → 시상금 만원”입니다.</p></section>';

    /* 3. 회사별 제외 기준 */
    html += '<section class="gsec"><h3>⛔ 회사별 실적 제외 기준 · 한도</h3>';
    C.companies().forEach(function (c) {
      html += '<details class="co"><summary><b>' + c.name + '</b><span class="pill">' + c.cat + '</span><span class="pill">' + (c.head || '') + '</span></summary>';
      if (c.cap && c.cap.note) html += '<p class="sub"><b>한도</b> · ' + c.cap.note + '</p>';
      if (c.term && c.term.note) html += '<p class="sub"><b>납기</b> · ' + c.term.note + '</p>';
      if (c.comp && c.comp.note) html += '<p class="sub"><b>보장구성비</b> · ' + c.comp.note + '</p>';
      if ((c.out || []).length) html += '<ul>' + c.out.map(function (o) { return '<li>' + o + '</li>'; }).join('') + '</ul>';
      html += '<p class="sub muted">근거 ' + c.pages + '</p></details>';
    });
    html += '</section>';

    /* 4. 공통 */
    var cm = (window.DEC && window.DEC.common && window.DEC.common.sonhae) || {};
    if (cm.base) {
      html += '<section class="gsec"><h3>📌 손해보험 공통</h3><ul class="plain">';
      html += '<li><b>실적 인정</b> · ' + cm.base + '</li>';
      if (cm.caps) html += '<li><b>계약당 한도</b> · ' + cm.caps + '</li>';
      if (cm.comp) html += '<li><b>보장구성비</b> · ' + cm.comp + '</li>';
      if (cm.term) html += '<li><b>납기</b> · ' + cm.term + '</li>';
      if (cm.strategy) html += '<li><b>본사 전략·상생</b> · ' + cm.strategy + '</li>';
      (cm.etc || []).forEach(function (x) { html += '<li>' + x + '</li>'; });
      html += '</ul></section>';
    }
    box.innerHTML = html;
  }

  document.addEventListener('DOMContentLoaded', guide);
})();
