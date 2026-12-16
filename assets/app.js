/* =====================================================================
   1인 창업가 과정 · 1주차 강의 포털 — app.js
   - data/lecture1.js ~ lecture4.js (window.W1.lectures) 를 읽어 화면을 렌더링
   - 해시 라우팅(#home, #lec1, #lec1-s03, #worksheet, #materials)
   - 강의자료 슬라이드 중심 보기(01~13장 장별 보기 · 전체 장 한눈에 보기 · 키보드 ←/→)
   - 키워드 검색(슬라이드 제목 · 리드 · 핵심 요약 · 도표/시각화 블록 내용)
   - 1주차 과제 워크시트(localStorage 자동 저장 · 인쇄/PDF)
   ===================================================================== */
(function () {
  "use strict";

  var W1 = window.W1 || { lectures: [] };
  var LECTURES = W1.lectures.slice().sort(function (a, b) { return a.no - b.no; });
  var byId = {};
  LECTURES.forEach(function (l) { byId[l.id] = l; });
  var LECTURE_TONE = { 1: "cyan", 2: "mint", 3: "amber", 4: "violet" };

  /* ───────────────────────── helpers ───────────────────────── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmt(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>");
  }
  function pad(n) { return String(n).padStart(2, "0"); }
  function tone(t) { return "tone-" + (t || "cyan"); }
  function collectStrings(v, out) {
    out = out || [];
    if (v == null) return out;
    if (typeof v === "string") { out.push(v); return out; }
    if (Array.isArray(v)) { v.forEach(function (x) { collectStrings(x, out); }); return out; }
    if (typeof v === "object") {
      Object.keys(v).forEach(function (k) {
        if (k === "href" || k === "t" || k === "tone") return;
        collectStrings(v[k], out);
      });
    }
    return out;
  }
  function reEsc(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

  /* ───────────────────────── block renderers ───────────────────────── */
  function rCover(b) {
    return '<div class="blk cover-blk">' +
      '<div class="cover-main">' +
        (b.institution ? '<div class="cover-inst">' + esc(b.institution) + '</div>' : '') +
        (b.meta ? '<div class="cover-meta">' + b.meta.map(function (m) { return '<span>' + esc(m) + '</span>'; }).join("") + '</div>' : '') +
        (b.steps ? '<div class="cover-steps">' + b.steps.map(function (s, i) {
          return '<span>' + esc(s) + '</span>' + (i < b.steps.length - 1 ? '<span class="cv-arr">→</span>' : '');
        }).join("") + '</div>' : '') +
      '</div>' +
      '<div class="cover-side">' +
        (b.eq ? '<div class="cover-eq">' + fmt(b.eq) + '</div>' : '') +
        (b.nodes ? '<div class="cover-nodes"><span class="cv-hub">1</span>' + b.nodes.map(function (n) { return '<span class="cv-node">' + esc(n) + '</span>'; }).join("") + '</div>' : '') +
      '</div>' +
    '</div>';
  }

  function rAgenda(b) {
    return '<div class="blk agenda-blk">' + (b.items || []).map(function (it) {
      return '<div class="ag-item ' + tone(it.tone) + '">' +
        '<div class="ag-no">' + esc(it.no) + '</div>' +
        '<div class="ag-tx"><div class="ag-t">' + fmt(it.title) + '</div>' + (it.desc ? '<div class="ag-d">' + fmt(it.desc) + '</div>' : '') + '</div>' +
        (it.tag ? '<div class="ag-tag">' + esc(it.tag) + '</div>' : '') +
      '</div>';
    }).join("") + '</div>';
  }

  function duoPanel(p) {
    return '<div class="duo-panel ' + tone(p.tone || "slate") + '">' +
      (p.label ? '<div class="duo-label">' + esc(p.label) + '</div>' : '') +
      '<div class="duo-title">' + fmt(p.title) + '</div>' +
      '<ul class="duo-list">' + (p.items || []).map(function (i) {
        return '<li><span class="mk">' + esc(i.k || "•") + '</span><span>' + fmt(i.text) + '</span></li>';
      }).join("") + '</ul>' +
      (p.quote ? '<div class="duo-quote">' + esc(p.quote) + '</div>' : '') +
    '</div>';
  }
  function rDuo(b) {
    return '<div class="blk">' +
      '<div class="duo-grid">' + duoPanel(b.left) + duoPanel(b.right) + '</div>' +
      (b.banner ? '<div style="margin-top:9px">' + rCallout(b.banner) + '</div>' : '') +
    '</div>';
  }

  function rCards(b) {
    var cols = Math.min(Math.max(b.cols || 3, 1), 5);
    return '<div class="blk">' +
      '<div class="card-grid" style="--cols:' + cols + '">' + (b.items || []).map(function (it) {
        return '<div class="info-card ' + tone(it.tone) + '">' +
          (it.no ? '<div class="ic-no">' + esc(it.no) + '</div>' : '') +
          '<div class="ic-title">' + fmt(it.title) + '</div>' +
          (it.sub ? '<div class="ic-sub">' + esc(it.sub) + '</div>' : '') +
          (it.desc ? '<div class="ic-desc">' + fmt(it.desc) + '</div>' : '') +
          (it.chips ? '<div class="chips">' + it.chips.map(function (c) { return '<span class="chip">' + esc(c) + '</span>'; }).join("") + '</div>' : '') +
          (it.ex ? '<div class="ic-ex">' + fmt(it.ex) + '</div>' : '') +
        '</div>';
      }).join("") + '</div>' +
      (b.foot ? '<div class="blk-foot">' + fmt(b.foot) + '</div>' : '') +
    '</div>';
  }

  function rTiles(b) {
    return '<div class="blk"><div class="tile-grid">' + (b.items || []).map(function (it) {
      return '<div class="tile-card"><div class="tile-title">' + fmt(it.title) + '</div>' +
        (it.desc ? '<div class="tile-desc">' + fmt(it.desc) + '</div>' : '') + '</div>';
    }).join("") + '</div></div>';
  }

  function rSteps(b) {
    return '<div class="blk"><div class="flow-grid">' + (b.items || []).map(function (it) {
      return '<div class="flow-item ' + tone(it.tone) + '">' +
        (it.no ? '<div class="fl-no">' + esc(it.no) + '</div>' : '') +
        '<div class="fl-title">' + fmt(it.title) + '</div>' +
        (it.desc ? '<div class="fl-desc">' + fmt(it.desc) + '</div>' : '') +
        (it.tag ? '<span class="fl-tag">' + esc(it.tag) + '</span>' : '') +
      '</div>';
    }).join("") + '</div></div>';
  }

  function rChecks(b) {
    var sym = { do: "✓", warn: "!", dot: "•", arrow: "→", minus: "–" };
    var cols = Math.min(Math.max(b.cols || 2, 1), 3);
    return '<div class="blk"><div class="check-grid" style="--cols:' + cols + '">' + (b.items || []).map(function (it) {
      return '<div class="check-box ' + tone(it.tone) + '">' +
        '<div class="cb-title">' + fmt(it.title) + '</div>' +
        '<ul class="cb-list">' + (it.items || []).map(function (i) {
          var k = i.k || "dot";
          return '<li class="k-' + esc(k) + '"><span class="mk">' + (sym[k] || "•") + '</span><span>' + fmt(i.text) + '</span></li>';
        }).join("") + '</ul>' +
      '</div>';
    }).join("") + '</div></div>';
  }

  function rNumlist(b) {
    return '<div class="blk ' + tone(b.tone || "cyan") + '"><ol class="numlist">' + (b.items || []).map(function (it, i) {
      return '<li><span class="nl-no">' + (i + 1) + '</span><div><div class="nl-title">' + fmt(it.title) + '</div>' +
        (it.text ? '<div class="nl-text">' + fmt(it.text) + '</div>' : '') + '</div></li>';
    }).join("") + '</ol></div>';
  }

  function rFormula(b) {
    return '<div class="blk ' + tone(b.tone || "cyan") + '"><div class="formula">' + (b.parts || []).map(function (p) {
      if (p.op) return '<span class="fq">' + esc(p.op) + '</span>';
      return '<span class="f1' + (p.hl ? ' fhl' : '') + '">' + fmt(p.v) + '</span>';
    }).join("") + '</div></div>';
  }

  function rCompare(b) {
    var max = 5;
    return '<div class="blk">' +
      (b.hint ? '<div class="cmp-hint">' + esc(b.hint) + '</div>' : '') +
      '<div class="cmp-grid">' + (b.cols || []).map(function (c) {
        return '<div class="cmp-col ' + tone(c.tone) + '">' +
          '<div class="cmp-head"><span class="cmp-no">' + esc(c.no || "") + '</span><span class="cmp-name">' + fmt(c.name) + '</span></div>' +
          (c.sub ? '<div class="cmp-sub">' + esc(c.sub) + '</div>' : '') +
          (c.values || []).map(function (v, i) {
            return '<div class="cmp-metric">' +
              '<div class="cmp-mtop"><span>' + esc(b.metrics[i]) + '</span><b>' + v + ' / ' + max + '</b></div>' +
              '<div class="cmp-track"><div class="cmp-fill" style="width:' + (v / max * 100) + '%"></div></div>' +
            '</div>';
          }).join("") +
          (c.note ? '<div class="cmp-note">' + fmt(c.note) + '</div>' : '') +
        '</div>';
      }).join("") + '</div>' +
      (b.take ? '<div class="cmp-take"><span class="ic">!</span><span>' + fmt(b.take) + '</span></div>' : '') +
      (b.reco ? '<div class="cmp-reco"><span class="dot"></span><span>' + fmt(b.reco) + '</span></div>' : '') +
    '</div>';
  }

  function rRoadmap(b) {
    return '<div class="blk">' +
      '<div class="rm-grid">' + (b.stages || []).map(function (s) {
        return '<div class="rm-col ' + tone(s.tone) + '">' +
          '<div class="rm-top"><span class="rm-stage">' + esc(s.stage) + '</span><span class="rm-weeks">' + esc(s.weeks) + '</span></div>' +
          '<div class="rm-title">' + fmt(s.title) + '</div>' +
          '<ul class="rm-items">' + (s.items || []).map(function (it) {
            return '<li' + (it.final ? ' class="final"' : '') + '><span class="rm-w">' + esc(it.w) + '</span><span>' + esc(it.text) + '</span></li>';
          }).join("") + '</ul>' +
        '</div>';
      }).join("") + '</div>' +
      (b.goal ? '<div class="rm-goal"><span class="lab">' + esc(b.goal.label) + '</span><span class="tx">' + fmt(b.goal.text) + '</span></div>' : '') +
      (b.eval ? '<div class="rm-eval">' +
        '<div class="rm-ev-top"><span class="lab">' + esc(b.eval.label) + '</span><span class="sum">' + esc(b.eval.sum || "") + '</span></div>' +
        '<div class="rm-bar">' + (b.eval.segs || []).map(function (sg) {
          return '<div class="rm-seg ' + tone(sg.tone) + '" style="flex:' + sg.value + ' 0 0%"><span class="seg-label">' + esc(sg.label) + '</span><b>' + sg.value + '</b></div>';
        }).join("") + '</div>' +
        '<div class="rm-legend">' + (b.eval.segs || []).map(function (sg) {
          return '<span class="rm-lg ' + tone(sg.tone) + '"><i></i>' + esc(sg.label) + ' ' + sg.value + '%</span>';
        }).join("") + '</div>' +
      '</div>' : '') +
    '</div>';
  }

  function rMindset(b) {
    return '<div class="blk"><div class="ms-grid">' + (b.items || []).map(function (it) {
      return '<div class="ms-card ' + tone(it.tone) + '">' +
        '<div class="ms-top"><span class="ms-no">RULE ' + esc(it.no) + '</span><span class="ms-tag">' + esc(it.tag || "") + '</span></div>' +
        '<div class="ms-title">' + fmt(it.title) + '</div>' +
        (it.quote ? '<div class="ms-quote">' + fmt(it.quote) + '</div>' : '') +
        (it.desc ? '<div class="ms-desc">' + fmt(it.desc) + '</div>' : '') +
      '</div>';
    }).join("") + '</div></div>';
  }

  function rAssign(b) {
    return '<div class="blk assign-blk">' +
      '<div class="as-main">' +
        (b.kicker ? '<div class="as-kick">' + esc(b.kicker) + '</div>' : '') +
        '<div class="as-h">' + fmt(b.headline) + '</div>' +
        (b.chips ? '<div class="as-chips">' + b.chips.map(function (c) {
          return '<span class="as-chip"><span class="n">' + esc(c.n) + '</span>' + esc(c.text) + '</span>';
        }).join("") + '</div>' : '') +
        (b.note ? '<div class="as-note">' + fmt(b.note) + '</div>' : '') +
      '</div>' +
      '<div class="as-side">' +
        (b.next ? '<div class="as-next"><div class="lbl">' + esc(b.next.label) + '</div><div class="t">' + fmt(b.next.title) + '</div><div class="d">' + fmt(b.next.desc) + '</div></div>' : '') +
        (b.cta ? '<a class="btn btn-primary btn-sm" href="' + esc(b.cta.href) + '">' + esc(b.cta.label) + ' →</a>' : '') +
        (b.closing ? '<div class="as-close"><div class="big">' + esc(b.closing.title) + '</div><div class="small">' + (b.closing.lines || []).map(esc).join("<br>") + '</div><div class="prof">' + esc(b.closing.prof) + '</div></div>' : '') +
      '</div>' +
    '</div>';
  }

  function rStats(b) {
    return '<div class="blk">' +
      '<div class="stats-grid">' + (b.items || []).map(function (it) {
        return '<div class="stat-card"><div class="stat-v">' + fmt(it.value) + '</div><div class="stat-l">' + fmt(it.label) + '</div></div>';
      }).join("") + '</div>' +
      (b.note ? '<div class="blk-foot">※ ' + fmt(b.note) + '</div>' : '') +
    '</div>';
  }

  function rMargin(b) {
    return '<div class="blk">' +
      '<div class="mg-grid">' + (b.items || []).map(function (it) {
        return '<div class="mg-card ' + tone(it.tone) + '">' +
          '<div class="mg-name">' + esc(it.name) + '</div>' +
          '<div class="mg-margin"><span class="big">' + esc(it.margin) + '</span><span class="lbl">공헌이익률</span></div>' +
          '<div class="mg-track"><div class="mg-fill" style="width:' + it.marginPct + '%"></div></div>' +
          '<div class="mg-rev"><span class="lbl">매출</span><b>' + esc(it.rev) + '</b></div>' +
          '<div class="mg-track thin"><div class="mg-fill rev" style="width:' + it.revPct + '%"></div></div>' +
          (it.contribution ? '<div class="mg-contrib">' + esc(it.contribution) + '</div>' : '') +
        '</div>';
      }).join("") + '</div>' +
      (b.note ? '<div class="blk-foot">※ ' + fmt(b.note) + '</div>' : '') +
    '</div>';
  }

  function smoothPath(pts) {
    if (!pts.length) return "";
    var d = "M" + pts[0][0].toFixed(1) + "," + pts[0][1].toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += " C" + c1x.toFixed(1) + "," + c1y.toFixed(1) + " " + c2x.toFixed(1) + "," + c2y.toFixed(1) + " " + p2[0].toFixed(1) + "," + p2[1].toFixed(1);
    }
    return d;
  }
  function rCurve(b) {
    var W = 680, H = 236, padL = 20, padR = 20, padT = 22, padB = 30;
    var pts = b.points || [], n = pts.length;
    var maxV = Math.max.apply(null, pts.concat([1])) * 1.08;
    var xy = pts.map(function (v, i) {
      return [padL + (n > 1 ? i * (W - padL - padR) / (n - 1) : (W - padL - padR) / 2), padT + (1 - v / maxV) * (H - padT - padB)];
    });
    var line = smoothPath(xy);
    var area = line + " L" + xy[xy.length - 1][0].toFixed(1) + "," + (H - padB) + " L" + xy[0][0].toFixed(1) + "," + (H - padB) + " Z";
    var gridLines = [0.25, 0.5, 0.75, 1].map(function (g) {
      var y = padT + (1 - g) * (H - padT - padB);
      return '<line class="cv-grid-line" x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '"/>';
    }).join("");
    var dots = xy.map(function (p, i) {
      return '<circle class="cv-dot" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.6"/>';
    }).join("");
    var labels = (b.xLabels || []).map(function (t, i) {
      if (!xy[i]) return "";
      return '<text class="cv-axis-text" x="' + xy[i][0].toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(t) + '</text>';
    }).join("");
    var valLabels = (b.marks || []).map(function (m) {
      var p = xy[m.i]; if (!p) return "";
      return '<text class="cv-val" x="' + p[0].toFixed(1) + '" y="' + (p[1] - 10).toFixed(1) + '" text-anchor="' + (m.i === 0 ? "start" : (m.i === n - 1 ? "end" : "middle")) + '">' + esc(m.value || "") + '</text>';
    }).join("");
    var marks = (b.marks || []).map(function (m) {
      return '<div class="cv-mark ' + tone(m.tone) + '"><div class="t">' + esc(m.title) + '</div><div class="d">' + fmt(m.desc) + '</div></div>';
    }).join("");
    return '<div class="blk ' + tone(b.tone || "cyan") + '">' +
      (b.title ? '<div class="cv-title">' + esc(b.title) + '</div>' : '') +
      '<div class="cv-chart"><svg class="cv-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(b.title || "그래프") + '">' +
        gridLines +
        '<path class="cv-area" d="' + area + '"/>' +
        '<path class="cv-path" d="' + line + '"/>' +
        dots + labels + valLabels +
      '</svg></div>' +
      (marks ? '<div class="cv-marks">' + marks + '</div>' : '') +
      (b.foot ? '<div class="cv-foot">' + esc(b.foot) + '</div>' : '') +
    '</div>';
  }

  function rTimetable(b) {
    return '<div class="blk">' +
      '<div class="tt-list">' + (b.items || []).map(function (it) {
        return '<div class="tt-row ' + tone(it.tone) + '">' +
          '<div class="tt-time">' + esc(it.time) + '</div>' +
          '<div class="tt-body"><div class="tt-title">' + fmt(it.title) + '</div><div class="tt-desc">' + fmt(it.desc) + '</div></div>' +
        '</div>';
      }).join("") + '</div>' +
      (b.foot ? '<div class="blk-foot">' + fmt(b.foot) + '</div>' : '') +
    '</div>';
  }

  function rTable(b) {
    var heads = b.headers || [];
    return '<div class="blk">' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr>' +
        heads.map(function (h) { return '<th scope="col">' + esc(h) + '</th>'; }).join("") +
      '</tr></thead><tbody>' +
        (b.rows || []).map(function (r) {
          return '<tr>' + r.map(function (c, i) {
            return '<td data-label="' + esc(heads[i] || "") + '">' + fmt(c) + '</td>';
          }).join("") + '</tr>';
        }).join("") +
      '</tbody></table></div>' +
      (b.foot ? '<div class="blk-foot">' + fmt(b.foot) + '</div>' : '') +
    '</div>';
  }

  function rCallout(b) {
    return '<div class="blk callout-blk ' + tone(b.tone) + '">' +
      (b.label ? '<span class="co-label">' + esc(b.label) + '</span>' : '') +
      '<span class="co-text">' + fmt(b.text) + '</span></div>';
  }

  function rBullets(b) {
    return '<div class="blk bullets-blk ' + tone(b.tone) + '">' +
      (b.title ? '<div class="bb-title">' + fmt(b.title) + '</div>' : '') +
      '<ul>' + (b.items || []).map(function (it, i) {
        return '<li><span class="mk">' + (i + 1) + '</span><span>' + fmt(it) + '</span></li>';
      }).join("") + '</ul></div>';
  }

  function rNext(b) {
    return '<a class="blk next-blk" href="' + esc(b.href || "#home") + '">' +
      '<span><span class="nx-label">' + esc(b.label || "") + '</span>' +
      '<span class="nx-title">' + fmt(b.title || "") + '</span>' +
      (b.desc ? '<span class="nx-desc">' + fmt(b.desc) + '</span>' : '') + '</span>' +
      '<span class="nx-arrow" aria-hidden="true">→</span></a>';
  }

  function renderBlock(b) {
    if (!b) return "";
    switch (b.t) {
      case "cover": return rCover(b);
      case "agenda": return rAgenda(b);
      case "duo": return rDuo(b);
      case "cards": return rCards(b);
      case "tiles": return rTiles(b);
      case "steps": return rSteps(b);
      case "checks": return rChecks(b);
      case "numlist": return rNumlist(b);
      case "formula": return rFormula(b);
      case "compare": return rCompare(b);
      case "roadmap": return rRoadmap(b);
      case "mindset": return rMindset(b);
      case "assign": return rAssign(b);
      case "stats": return rStats(b);
      case "margin": return rMargin(b);
      case "curve": return rCurve(b);
      case "timetable": return rTimetable(b);
      case "table": return rTable(b);
      case "callout": return rCallout(b);
      case "bullets": return rBullets(b);
      case "next": return rNext(b);
      default: return "";
    }
  }

  /* ───────────────────────── SLIDE DECK ───────────────────────── */
  function slideByNo(lec, n) {
    var list = lec.slides || [];
    for (var i = 0; i < list.length; i++) if (list[i].n === n) return list[i];
    return list[0];
  }

  /* 강의자료 슬라이드 한 장 — `01 / 12` 배지 + 제목 + 리드 + 핵심 요약 + 도표/시각화 블록.
     상세 노트·강의 스크립트·타임스탬프는 화면에 렌더링하지 않는다. */
  function renderSlide(lec, s, opts) {
    var total = (lec.slides || []).length;
    var isDeck = !!(opts && opts.deck);
    return '<article class="slide-card' + (isDeck ? ' deck-slide' : '') + '" id="' + lec.id + '-s' + pad(s.n) + '" data-lec="' + lec.id + '" data-n="' + s.n + '">' +
      '<header class="slide-head">' +
        '<div class="slide-meta">' +
          '<span class="slide-no">' + pad(s.n) + ' / ' + pad(total) + '</span>' +
          (s.eyebrow ? '<span class="slide-eyebrow">' + esc(s.eyebrow) + '</span>' : '') +
        '</div>' +
        '<h3 class="slide-title">' + fmt(s.title) + '</h3>' +
        (s.lead ? '<p class="slide-lead">' + fmt(s.lead) + '</p>' : '') +
      '</header>' +
      (s.summary && s.summary.length ? '<div class="summary-box"><div class="sb-title">핵심 요약</div><ul>' +
        s.summary.map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join("") + '</ul></div>' : '') +
      '<div class="slide-blocks">' + (s.blocks || []).map(renderBlock).join("") + '</div>' +
    '</article>';
  }

  function deckBarHtml(lec, slideN, mode) {
    var total = (lec.slides || []).length;
    var isAll = mode === "all";
    var chips = (lec.slides || []).map(function (s) {
      var on = !isAll && s.n === slideN;
      return '<a class="chapter-chip' + (on ? ' active' : '') + '" href="#' + lec.id + '-s' + pad(s.n) + '" data-slide="' + s.n + '" title="' + esc(pad(s.n) + '장 · ' + s.title) + '"' + (on ? ' aria-current="true"' : '') + '>' + pad(s.n) + '</a>';
    }).join("");
    var pct = total ? Math.round((slideN / total) * 100) : 0;
    return '<div class="deck-top">' +
        '<div class="deck-nav">' +
          '<button type="button" class="deck-btn deck-prev" data-deck-act="prev" aria-label="이전 장"' + (slideN <= 1 ? ' disabled' : '') + '>← 이전 장</button>' +
          '<span class="deck-counter" aria-live="polite"><b>' + pad(slideN) + '</b> / ' + pad(total) + '</span>' +
          '<button type="button" class="deck-btn deck-next" data-deck-act="next" aria-label="다음 장"' + (slideN >= total ? ' disabled' : '') + '>다음 장 →</button>' +
        '</div>' +
        '<button type="button" class="deck-toggle" data-deck-act="toggle" aria-pressed="' + (isAll ? 'true' : 'false') + '">' +
          (isAll ? '한 장씩 보기' : '전체 장 한눈에 보기') + '</button>' +
      '</div>' +
      '<nav class="chapter-nav" aria-label="슬라이드 장 선택">' +
        '<span class="lab">' + (isAll ? '장 바로가기' : '장 선택') + '</span>' + chips +
      '</nav>' +
      '<div class="deck-progress" aria-hidden="true"><i style="width:' + pct + '%"></i></div>';
  }

  function deckBodyHtml(lec, slideN, mode) {
    if (mode === "all") {
      return '<div class="slide-list all-view">' + (lec.slides || []).map(function (s) {
        return renderSlide(lec, s, { deck: false });
      }).join("") + '</div>';
    }
    var s = slideByNo(lec, slideN);
    return renderSlide(lec, s, { deck: true });
  }

  /* ───────────────────────── HOME VIEW ───────────────────────── */
  function renderHome() {
    var cards = LECTURES.map(function (lec) {
      var count = (lec.slides || []).length;
      return '<a class="lec-card ' + tone(LECTURE_TONE[lec.no]) + '" href="#' + lec.id + '">' +
        '<div class="lc-top"><span class="lc-no">LECTURE ' + pad(lec.no) + '</span><span class="badge badge-' + esc(lec.status) + '">' + esc(lec.statusText) + '</span></div>' +
        '<div class="lc-title">' + esc(lec.title) + '</div>' +
        '<div class="lc-sub">' + esc(lec.subtitle) + '</div>' +
        '<div class="lc-meta"><span>' + esc(lec.duration) + '</span><span>강의자료 ' + count + '장</span></div>' +
        '<div class="lc-go">열어 보기 →</div>' +
      '</a>';
    }).join("");

    var nodes = [
      { label: "기획", pos: "left:50%;top:2%" },
      { label: "개발", pos: "left:92%;top:29%" },
      { label: "디자인", pos: "left:77%;top:89%" },
      { label: "마케팅", pos: "left:23%;top:89%" },
      { label: "CS", pos: "left:8%;top:29%" }
    ].map(function (n) {
      return '<span class="orb-node" style="' + n.pos + '">' + n.label + '<span>AI</span></span>';
    }).join("");

    return '<section class="hero">' +
        '<div class="hero-copy">' +
          '<span class="eyebrow-pill">KAIST 창업원 · 1인 창업가 과정 · WEEK 01</span>' +
          '<h1>1인 창업가 과정<br><span class="grad">1주차 강의 포털</span></h1>' +
          '<p class="hero-sub">1인 창업가의 시대와 성공 사례에서 15주 완주 전략까지 — 1주차 4개 강의의 강의자료를 01~13장 슬라이드로 한 장씩 넘겨 보거나 한눈에 모아 보세요.</p>' +
          '<div class="hero-chips"><span>한 학기 · 15주</span><span>이론 30% + 실습 70%</span><span>KAIST 창업원 · 최명재 교수</span></div>' +
          '<div class="hero-steps"><span>아이디어</span><span class="arr">→</span><span>서비스 제작</span><span class="arr">→</span><span>첫 고객</span><span class="arr">→</span><span>데모데이</span></div>' +
          '<div class="hero-cta"><a class="btn btn-primary" href="#lec1">1강부터 보기 →</a><a class="btn" href="#worksheet">1주차 과제 워크시트</a></div>' +
        '</div>' +
        '<div class="hero-art" aria-hidden="true">' +
          '<div class="orb">' +
            '<div class="orb-ring"></div><div class="orb-ring2"></div>' +
            '<div class="orb-core"><b>1</b><span>SOLOPRENEUR</span></div>' +
            nodes +
          '</div>' +
        '</div>' +
      '</section>' +

      '<div class="sec-head"><h2>1주차 강의 1~4강</h2><p>1~4강 전체 공개 — 슬라이드 강의자료 · PDF · 음성</p></div>' +
      '<div class="lc-grid">' + cards + '</div>' +

      '<div class="sec-head"><h2>바로가기</h2><p>강의 자료와 과제</p></div>' +
      '<div class="quick-grid">' +
        '<a class="quick-card tone-cyan" href="assets/docs/lecture1-slides.pdf" target="_blank" rel="noopener">' +
          '<span class="qc-label">PDF · 12쪽</span><div class="qc-title">1강 강의자료 PDF 열기</div><div class="qc-desc">4.8MB · 브라우저 새 창에서 바로 보기</div></a>' +
        '<a class="quick-card tone-mint" href="#materials">' +
          '<span class="qc-label">AUDIO · 10분 28초</span><div class="qc-title">1강 강의음성 MP3 듣기</div><div class="qc-desc">15.1MB · 자료실에서 바로 듣고 다운로드</div></a>' +
        '<a class="quick-card tone-violet" href="#worksheet">' +
          '<span class="qc-label">WORKSHEET</span><div class="qc-title">1주차 실전 과제 워크시트</div><div class="qc-desc">불편함 3가지 → 타깃·고통·해결책 정리 · 자동 저장 · 인쇄/PDF</div></a>' +
      '</div>' +
      '<p class="quick-note">※ 1~4강의 강의자료 슬라이드와 강의자료 PDF·강의음성을 지금 볼 수 있습니다. 강의 영상(MP4)은 용량이 커서 사이트에는 올리지 않았습니다.</p>';
  }

  /* ───────────────────────── LECTURE VIEW ───────────────────────── */
  function renderLecture(lec, slideN, mode) {
    var tn = tone(LECTURE_TONE[lec.no]);
    var mats = lec.materials || [];
    var pdf = mats.filter(function (m) { return m.type === "pdf"; })[0];
    var audio = mats.filter(function (m) { return m.type === "audio"; })[0];
    var slides = lec.slides || [];
    mode = mode === "all" ? "all" : "single";
    slideN = Math.max(1, Math.min(slides.length || 1, Number(slideN) || 1));

    var notice = "";
    if (lec.status === "preview") {
      notice = '<div class="notice"><span class="ic">!</span><span><b>강의 제작 중입니다.</b> 이 페이지는 강의 자료를 기준으로 정리한 학습 포인트입니다. 완성된 슬라이드·PDF·음성·영상 자료는 제작이 끝나는 대로 이 페이지에 업데이트됩니다.</span></div>';
    } else if (lec.status === "planned") {
      notice = '<div class="notice neutral"><span class="ic">i</span><span><b>자료 업데이트 예정.</b> 아직 제작 전인 강의의 커리큘럼 개요를 먼저 정리해 두었습니다. 강의가 완성되면 강의자료 슬라이드와 자료가 이 페이지에 업데이트됩니다.</span></div>';
    }

    var actions = "";
    if (pdf) {
      actions += '<a class="btn btn-primary btn-sm" href="' + esc(pdf.href) + '" target="_blank" rel="noopener">강의자료 PDF 열기</a>';
      actions += '<a class="btn btn-sm" href="' + esc(pdf.href) + '" download="' + esc(pdf.download || "lecture-slides.pdf") + '">PDF 다운로드</a>';
    }
    if (audio) {
      actions += '<a class="btn btn-sm" href="#materials">음성 MP3 듣기</a>';
    }
    actions += '<a class="btn btn-sm" href="#worksheet">1주차 과제 워크시트</a>';

    var audioHtml = audio ? '<div class="lec-audio"><label for="lec-audio-player">🎧 ' + esc(audio.title) + ' — ' + esc(audio.meta) + '</label>' +
      '<audio id="lec-audio-player" controls preload="none" src="' + esc(audio.href) + '"></audio></div>' : '';

    var objectives = (lec.objectives || []).length ? '<div class="obj-box"><div class="obj-title">학습 목표</div><ul class="obj-list">' +
      lec.objectives.map(function (o) { return '<li><span>' + esc(o) + '</span></li>'; }).join("") + '</ul></div>' : '';

    var intro = (lec.summary || objectives) ? '<details class="lec-intro"><summary><span class="li-ico" aria-hidden="true">＋</span><span>강의 소개 · 학습 목표</span></summary><div class="li-body">' +
      (lec.summary ? '<p class="lec-summary">' + esc(lec.summary) + '</p>' : '') + objectives + '</div></details>' : '';

    var endHtml = "";
    if (lec.next) {
      endHtml += '<div class="lec-end">' + rNext(lec.next) +
        (lec.next.href === "#worksheet" ? "" :
          '<a class="end-cta" href="#worksheet"><span class="lab">WEEK 01 · 실전 과제</span><span class="ttl">1주차 과제 워크시트 작성하기</span><span class="dsc">일상 불편함 3가지 → 타깃·고통·해결책 정리 · 자동 저장 · 인쇄/PDF</span></a>') +
      '</div>';
    }

    return '<nav class="crumbs"><a href="#home">1주차 개요</a><span class="sep">/</span><span>' + esc(lec.label) + '</span></nav>' +
      '<header class="lec-hero ' + tn + '">' +
        '<div class="lec-hero-top"><span class="lec-big-no">' + esc(lec.label) + '</span><span class="badge badge-' + esc(lec.status) + '">' + esc(lec.statusText) + '</span></div>' +
        '<h1>' + esc(lec.title) + '</h1>' +
        '<p class="lec-sub">' + esc(lec.subtitle) + '</p>' +
        '<div class="lec-meta">' +
          '<span>' + esc(lec.duration) + '</span>' +
          '<span>강의자료 ' + slides.length + '장</span>' +
          '<span>업데이트 ' + esc(lec.updated || "") + '</span>' +
        '</div>' +
        '<div class="lec-actions">' + actions + '</div>' +
        audioHtml +
        notice +
        intro +
      '</header>' +
      '<section class="deck ' + tn + '" id="deck" data-mode="' + mode + '" aria-label="강의자료 슬라이드">' +
        '<div class="deck-bar' + (mode === "all" ? " is-all" : "") + '" id="deck-bar">' + deckBarHtml(lec, slideN, mode) + '</div>' +
        '<div class="deck-stage" id="deck-stage">' + deckBodyHtml(lec, slideN, mode) + '</div>' +
      '</section>' +
      endHtml;
  }

  /* ───────────────────────── MATERIALS VIEW ───────────────────────── */
  function renderMaterials() {
    var blocksHtml = LECTURES.map(function (lec) {
      var tn = tone(LECTURE_TONE[lec.no]);
      var ready = (lec.materials || []).filter(function (m) { return m.type === "pdf" || m.type === "audio"; });
      var pending = (lec.materials || []).filter(function (m) { return m.type === "pending"; });
      if (ready.length) {
        return ready.map(function (m) {
          if (m.type === "pdf") {
            return '<div class="mat-card ' + tn + '">' +
              '<div class="mat-top"><span class="mat-ico">PDF</span><div><div class="mat-title">' + esc(lec.label) + ' · ' + esc(m.title) + '</div><div class="mat-meta">' + esc(m.meta) + (m.note ? ' · ' + esc(m.note) : '') + '</div></div></div>' +
              '<div class="mat-actions">' +
                '<a class="btn btn-primary btn-sm" href="' + esc(m.href) + '" target="_blank" rel="noopener">PDF 열기</a>' +
                '<a class="btn btn-sm" href="' + esc(m.href) + '" download="' + esc(m.download || "") + '">PDF 다운로드</a>' +
              '</div>' +
            '</div>';
          }
          return '<div class="mat-card ' + tn + '">' +
            '<div class="mat-top"><span class="mat-ico">MP3</span><div><div class="mat-title">' + esc(lec.label) + ' · ' + esc(m.title) + '</div><div class="mat-meta">' + esc(m.meta) + (m.note ? ' · ' + esc(m.note) : '') + '</div></div></div>' +
            '<div class="mat-audio"><audio controls preload="none" src="' + esc(m.href) + '"></audio></div>' +
            '<div class="mat-actions"><a class="btn btn-sm" href="' + esc(m.href) + '" download="' + esc(m.download || "") + '">MP3 다운로드</a></div>' +
          '</div>';
        }).join("");
      }
      return pending.map(function (m) {
        return '<div class="mat-pending ' + tn + '"><b>' + esc(lec.label) + ' · ' + esc(m.title) + '</b> — ' + esc(m.meta) + '<br>' + esc(m.note || "") + '</div>';
      }).join("");
    }).join("");

    return '<nav class="crumbs"><a href="#home">1주차 개요</a><span class="sep">/</span><span>자료실</span></nav>' +
      '<header class="lec-hero tone-cyan">' +
        '<div class="lec-hero-top"><span class="lec-big-no">자료실</span><span class="badge badge-ready">1~4강 공개</span></div>' +
        '<h1>1주차 강의 자료 — PDF · 음성</h1>' +
        '<p class="lec-sub">1~4강 강의자료 PDF와 강의음성 MP3를 바로 열거나 내려받을 수 있습니다.</p>' +
      '</header>' +
      '<div class="mat-list">' + blocksHtml + '</div>' +
      '<p class="mat-note">※ 1~4강의 강의자료 PDF와 강의음성 MP3를 제공합니다. 모든 파일은 이 웹사이트와 함께 정적 호스팅되며 원본과 동일합니다. 강의 영상(MP4)은 용량이 커서 사이트에는 올리지 않았습니다.</p>';
  }

  /* ───────────────────────── SEARCH ───────────────────────── */
  var INDEX = [];
  function buildIndex() {
    INDEX = [];
    LECTURES.forEach(function (lec) {
      (lec.slides || []).forEach(function (s) {
        /* 검색 대상: 슬라이드 제목 · 리드 · 핵심 요약 · 시각화 블록 내용만 (상세 노트·강의 스크립트 제외) */
        var raw = [s.title || "", s.lead || "", (s.summary || []).join(" "), collectStrings(s.blocks || [])].join("\n");
        INDEX.push({ lec: lec, slide: s, raw: raw, hay: raw.toLowerCase().replace(/\s+/g, " ") });
      });
    });
  }
  function termsOf(q) {
    return String(q || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
  }
  function markText(s, terms) {
    if (!terms.length) return s;
    var rx = new RegExp("(" + terms.map(reEsc).join("|") + ")", "gi");
    return s.replace(rx, "<mark>$1</mark>");
  }
  function makeSnippet(raw, terms) {
    var low = raw.toLowerCase();
    var idx = -1;
    terms.forEach(function (t) { var i = low.indexOf(t); if (i >= 0 && (idx < 0 || i < idx)) idx = i; });
    if (idx < 0) idx = 0;
    var start = Math.max(0, idx - 30);
    var end = Math.min(raw.length, idx + 92);
    var snip = raw.slice(start, end).replace(/\s+/g, " ").trim();
    return (start > 0 ? "… " : "") + markText(esc(snip), terms) + (end < raw.length ? " …" : "");
  }

  var searchInput, searchPanel, searchClear;
  var state = { results: [], pendingTerms: null, lecId: null, slide: 1, mode: null, forceSingle: false };

  function hideSearchPanel() {
    if (!searchPanel) return;
    searchPanel.hidden = true;
    searchInput.setAttribute("aria-expanded", "false");
  }
  function showSearchPanel() {
    searchPanel.hidden = false;
    searchInput.setAttribute("aria-expanded", "true");
  }
  function renderSearchPanel() {
    var q = searchInput.value.trim();
    searchClear.hidden = !q;
    var terms = termsOf(q);
    if (!terms.length) {
      var chips = ["손익분기", "공헌이익", "AI 에이전트", "마이크로 SaaS", "불편함 3가지", "15주 로드맵", "AI 기본법", "적합도 점수표", "커피한잔"];
      searchPanel.innerHTML = '<div class="sr-hint"><div class="sr-hint-title">키워드로 1~4강 전체를 검색합니다 — 슬라이드 제목 · 핵심 요약 · 도표</div>' +
        '<div class="sr-chips">' + chips.map(function (c) { return '<button type="button" class="sr-chip" data-q="' + esc(c) + '">' + esc(c) + '</button>'; }).join("") + '</div></div>';
      showSearchPanel();
      return;
    }
    var results = INDEX.filter(function (e) {
      return terms.every(function (t) { return e.hay.indexOf(t) >= 0; });
    });
    state.results = results;
    if (!results.length) {
      searchPanel.innerHTML = '<div class="sr-empty">‘' + esc(q) + '’에 해당하는 내용을 찾지 못했습니다.<br>다른 키워드로 검색해 보세요. 예: 손익분기, AI 에이전트, 불편함</div>';
      showSearchPanel();
      return;
    }
    var shown = results.slice(0, 30);
    searchPanel.innerHTML = '<div class="sr-head">‘' + esc(q) + '’ 검색 결과 <b>' + results.length + '건</b>' + (results.length > 30 ? ' · 상위 30건 표시' : '') + '</div>' +
      shown.map(function (e) {
        return '<button type="button" class="sr-item" data-lec="' + e.lec.id + '" data-n="' + e.slide.n + '">' +
          '<span class="sr-top"><span class="sr-lec ' + tone(LECTURE_TONE[e.lec.no]) + '">' + esc(e.lec.label) + '</span>' +
          '<span class="sr-no">' + pad(e.slide.n) + '장</span></span>' +
          '<span class="sr-title">' + markText(esc(e.slide.title), terms) + '</span>' +
          '<span class="sr-snip">' + makeSnippet(e.raw, terms) + '</span>' +
        '</button>';
      }).join("");
    showSearchPanel();
  }
  function openSearchResult(lecId, n) {
    state.pendingTerms = termsOf(searchInput.value);
    state.forceSingle = true;
    hideSearchPanel();
    var target = "#" + lecId + "-s" + pad(n);
    if (location.hash === target) {
      applyRoute();
    } else {
      location.hash = target;
    }
  }

  /* highlight matches inside a slide card */
  function clearHighlights(root) {
    $$("mark.search-hit", root).forEach(function (m) {
      var t = document.createTextNode(m.textContent);
      m.parentNode.replaceChild(t, m);
    });
    root.normalize();
  }
  function highlightIn(root, terms) {
    clearHighlights(root);
    if (!terms || !terms.length) return 0;
    var rx = new RegExp("(" + terms.map(reEsc).join("|") + ")", "gi");
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        var p = node.parentElement;
        if (!p || p.closest("script,style,textarea,button,.sd-ico")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    var count = 0;
    nodes.forEach(function (node) {
      var text = node.nodeValue;
      rx.lastIndex = 0;
      if (!rx.test(text)) return;
      rx.lastIndex = 0;
      var frag = document.createDocumentFragment();
      var last = 0, m;
      while ((m = rx.exec(text))) {
        if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        var mk = document.createElement("mark");
        mk.className = "search-hit";
        mk.textContent = m[0];
        frag.appendChild(mk);
        last = m.index + m[0].length;
        count++;
        if (m[0].length === 0) rx.lastIndex++;
      }
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
    return count;
  }

  /* ───────────────────────── DECK NAVIGATION ───────────────────────── */
  function scrollDeckIntoView(smooth) {
    var bar = document.getElementById("deck-bar");
    if (!bar) return;
    var head = document.getElementById("site-head");
    var hh = head ? head.getBoundingClientRect().height : 0;
    var y = window.scrollY + bar.getBoundingClientRect().top - hh - 10;
    window.scrollTo({ top: Math.max(0, y), behavior: smooth ? "smooth" : "auto" });
  }
  function ensureDeckInView() {
    var bar = document.getElementById("deck-bar");
    if (!bar) return;
    var head = document.getElementById("site-head");
    var hh = head ? head.getBoundingClientRect().height : 0;
    var r = bar.getBoundingClientRect();
    if (r.top < hh - 2 || r.top > window.innerHeight * 0.55) scrollDeckIntoView(true);
  }
  function updateDeckDom(lec, opts) {
    var bar = document.getElementById("deck-bar");
    var stage = document.getElementById("deck-stage");
    var deck = document.getElementById("deck");
    if (!bar || !stage || !lec) return;
    bar.classList.toggle("is-all", state.mode === "all");
    bar.innerHTML = deckBarHtml(lec, state.slide, state.mode);
    stage.innerHTML = deckBodyHtml(lec, state.slide, state.mode);
    if (deck) deck.setAttribute("data-mode", state.mode);
    if (opts && opts.terms && opts.terms.length) {
      var card = document.getElementById(lec.id + "-s" + pad(state.slide));
      if (card) highlightIn(card, opts.terms);
    }
    if (opts && opts.flash) {
      var c2 = document.getElementById(lec.id + "-s" + pad(state.slide));
      if (c2) { c2.classList.remove("flash"); void c2.offsetWidth; c2.classList.add("flash"); }
    }
  }
  function showSlide(lec, n, terms, opts) {
    opts = opts || {};
    var total = (lec.slides || []).length;
    n = Math.max(1, Math.min(total || 1, Number(n) || 1));
    state.lecId = lec.id; state.slide = n; state.mode = "single";
    if (opts.updateHash !== false) {
      var target = "#" + lec.id + "-s" + pad(n);
      if (location.hash !== target) {
        try { history.replaceState(null, "", target); } catch (e) { location.hash = target; }
      }
    }
    updateDeckDom(lec, { terms: terms, flash: !!(terms && terms.length) });
    if (opts.ensure) ensureDeckInView();
  }
  function setDeckMode(lec, mode) {
    state.mode = mode === "all" ? "all" : "single";
    updateDeckDom(lec, null);
    scrollDeckIntoView(false);
  }
  function focusCardInAll(lec, n) {
    state.slide = n;
    var target = "#" + lec.id + "-s" + pad(n);
    if (location.hash !== target) {
      try { history.replaceState(null, "", target); } catch (e) {}
    }
    var card = document.getElementById(lec.id + "-s" + pad(n));
    if (!card) return;
    requestAnimationFrame(function () {
      card.scrollIntoView({ block: "start" });
      card.classList.remove("flash"); void card.offsetWidth; card.classList.add("flash");
    });
  }

  /* ───────────────────────── ROUTER ───────────────────────── */
  var els = {};
  function parseHash() {
    var h = "";
    try { h = decodeURIComponent(String(location.hash || "").replace(/^#/, "")); } catch (e) { h = ""; }
    if (!h || h === "home") return { view: "home", key: "home" };
    var m = h.match(/^lec([1-4])(?:-s(\d{1,2}))?$/);
    if (m && byId["lec" + m[1]]) {
      return { view: "lecture", key: "lec" + m[1], lec: byId["lec" + m[1]], slide: m[2] ? Number(m[2]) : null };
    }
    if (h === "worksheet") return { view: "worksheet", key: "worksheet" };
    if (h === "materials") return { view: "materials", key: "materials" };
    return { view: "home", key: "home" };
  }

  function updateNav(key) {
    $$("[data-nav]").forEach(function (a) {
      var on = a.getAttribute("data-nav") === key;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }

  function applyRoute() {
    var r = parseHash();
    if (!els.dynamic) return;
    hideSearchPanel();
    updateNav(r.key);

    if (r.view === "worksheet") {
      els.dynamic.hidden = true;
      els.dynamic.innerHTML = "";
      els.dynamic.removeAttribute("data-lec");
      state.lecId = null; state.mode = null; state.pendingTerms = null; state.forceSingle = false;
      els.ws.hidden = false;
      initWorksheet();
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }

    els.ws.hidden = true;
    els.dynamic.hidden = false;

    if (r.view === "lecture") {
      var terms = state.pendingTerms;
      var forceSingle = state.forceSingle;
      state.pendingTerms = null;
      state.forceSingle = false;
      var sameLec = els.dynamic.getAttribute("data-lec") === r.lec.id;

      /* 전체 장 보기 중 장 바로가기 → 해당 장 카드로 스크롤 */
      if (sameLec && r.slide && state.mode === "all" && !forceSingle) {
        focusCardInAll(r.lec, r.slide);
        return;
      }
      /* 같은 강의 안에서 장 이동(검색 점프 포함) → 다시 그리지 않고 해당 장 슬라이드로 전환 */
      if (sameLec && r.slide) {
        showSlide(r.lec, r.slide, terms, { updateHash: false, ensure: false });
        return;
      }
      if (sameLec && !r.slide) {
        showSlide(r.lec, 1, null, { updateHash: true, ensure: false });
        window.scrollTo({ top: 0, behavior: "auto" });
        return;
      }
      els.dynamic.innerHTML = renderLecture(r.lec, r.slide || 1, "single");
      els.dynamic.setAttribute("data-lec", r.lec.id);
      state.lecId = r.lec.id; state.slide = r.slide || 1; state.mode = "single";
      document.title = r.lec.label + " · " + r.lec.title + " | 1인 창업가 과정 1주차";
      window.scrollTo({ top: 0, behavior: "auto" });
      if (r.slide && terms && terms.length) {
        var card = document.getElementById(r.lec.id + "-s" + pad(r.slide));
        if (card) {
          highlightIn(card, terms);
          card.classList.remove("flash"); void card.offsetWidth; card.classList.add("flash");
        }
      }
      return;
    }
    state.lecId = null; state.mode = null; state.pendingTerms = null; state.forceSingle = false;
    if (r.view === "materials") {
      els.dynamic.innerHTML = renderMaterials();
      els.dynamic.removeAttribute("data-lec");
      document.title = "자료실 · 1주차 강의 자료 | 1인 창업가 과정";
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }
    els.dynamic.innerHTML = renderHome();
    els.dynamic.removeAttribute("data-lec");
    document.title = "1인 창업가 과정 · 1주차 강의 포털 | KAIST 창업원";
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  /* ───────────────────────── WORKSHEET ───────────────────────── */
  var WS_KEY = "solopreneur-week1.worksheet.v1";
  var wsInit = false;
  var wsEls = null;

  function todayISO() {
    var d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function cacheWs() {
    wsEls = {
      root: $("#view-worksheet"),
      status: $("#ws-status"),
      name: $("#ws-name"), date: $("#ws-date"),
      items: [1, 2, 3].map(function (i) {
        return { situation: $("#ws-s1-" + i + "-situation"), pain: $("#ws-s1-" + i + "-pain") };
      }),
      picks: $$('input[name="ws-pick"]'),
      target: $("#ws-target"), pain: $("#ws-pain"), solution: $("#ws-solution"),
      fit: [1, 2, 3, 4].map(function (i) { return $("#ws-fit-" + i); })
    };
  }
  function wsCollect() {
    var pickEl = wsEls.picks.filter(function (r) { return r.checked; })[0];
    return {
      v: 1,
      name: wsEls.name.value,
      date: wsEls.date.value,
      items: wsEls.items.map(function (it) { return { situation: it.situation.value, pain: it.pain.value }; }),
      pick: pickEl ? pickEl.value : "",
      target: wsEls.target.value,
      pain: wsEls.pain.value,
      solution: wsEls.solution.value,
      fit: wsEls.fit.map(function (c) { return !!c.checked; }),
      updatedAt: new Date().toISOString()
    };
  }
  function wsHasContent(d) {
    if (!d) return false;
    return !!(d.name || d.target || d.pain || d.solution || d.pick ||
      (d.items || []).some(function (it) { return it.situation || it.pain; }) ||
      (d.fit || []).some(Boolean));
  }
  function wsSetStatusSaved(data) {
    if (!wsHasContent(data)) {
      wsEls.status.classList.add("idle");
      wsEls.status.textContent = "아직 입력된 내용이 없습니다.";
      return;
    }
    var t = new Date();
    wsEls.status.classList.remove("idle");
    wsEls.status.textContent = "자동 저장됨 · " + pad(t.getHours()) + ":" + pad(t.getMinutes()) + ":" + pad(t.getSeconds()) + " (이 브라우저에 저장)";
  }
  function wsSave() {
    var data = wsCollect();
    try { localStorage.setItem(WS_KEY, JSON.stringify(data)); } catch (e) {}
    wsSetStatusSaved(data);
  }
  function wsApply(data) {
    wsEls.name.value = data.name || "";
    wsEls.date.value = data.date || "";
    (data.items || []).forEach(function (it, i) {
      if (wsEls.items[i]) {
        wsEls.items[i].situation.value = it.situation || "";
        wsEls.items[i].pain.value = it.pain || "";
      }
    });
    wsEls.picks.forEach(function (r) { r.checked = (r.value === data.pick); });
    wsEls.target.value = data.target || "";
    wsEls.pain.value = data.pain || "";
    wsEls.solution.value = data.solution || "";
    (data.fit || []).forEach(function (b, i) { if (wsEls.fit[i]) wsEls.fit[i].checked = !!b; });
  }
  function autoGrow(el) {
    if (!el) return;
    el.style.height = "auto";
    var h = el.scrollHeight;
    if (h > 0) el.style.height = (h + 2) + "px";
  }
  function autoGrowAll() {
    if (!wsEls) return;
    wsEls.items.forEach(function (it) { autoGrow(it.pain); });
    autoGrow(wsEls.target);
    autoGrow(wsEls.pain);
    autoGrow(wsEls.solution);
  }
  function initWorksheet() {
    if (!wsEls) cacheWs();
    if (!wsInit) {
      wsInit = true;
      var raw = null;
      try { raw = JSON.parse(localStorage.getItem(WS_KEY) || "null"); } catch (e) { raw = null; }
      if (raw && raw.v === 1) wsApply(raw);
      if (!wsEls.date.value) wsEls.date.value = todayISO();

      var cur = wsCollect();
      if (wsHasContent(cur)) {
        var when = raw && raw.updatedAt ? new Date(raw.updatedAt) : null;
        wsEls.status.classList.remove("idle");
        wsEls.status.textContent = "저장된 내용을 불러왔습니다" + (when && !isNaN(when.getTime()) ? " · 마지막 저장 " + pad(when.getHours()) + ":" + pad(when.getMinutes()) : "");
      } else {
        wsSetStatusSaved(cur);
      }

      var onEdit = function (e) {
        if (e && e.target && e.target.tagName === "TEXTAREA") autoGrow(e.target);
        wsSave();
      };
      wsEls.root.addEventListener("input", onEdit);
      wsEls.root.addEventListener("change", onEdit);

      $("#ws-print").addEventListener("click", function () {
        autoGrowAll();
        window.print();
      });
      $("#ws-reset").addEventListener("click", function () {
        if (!window.confirm("워크시트에 입력한 내용을 모두 지울까요? 이 동작은 되돌릴 수 없습니다.")) return;
        try { localStorage.removeItem(WS_KEY); } catch (e) {}
        wsEls.name.value = "";
        wsEls.date.value = todayISO();
        wsEls.items.forEach(function (it) {
          it.situation.value = ""; it.pain.value = ""; it.pain.style.height = "";
        });
        wsEls.picks.forEach(function (r) { r.checked = false; });
        wsEls.target.value = ""; wsEls.pain.value = ""; wsEls.solution.value = "";
        wsEls.pain.style.height = ""; wsEls.solution.style.height = "";
        wsEls.fit.forEach(function (c) { c.checked = false; });
        wsEls.status.classList.add("idle");
        wsEls.status.textContent = "내용을 지웠습니다. 새로 시작해 보세요.";
        wsEls.name.focus();
      });
    }
    requestAnimationFrame(function () { autoGrowAll(); });
  }
  window.addEventListener("beforeprint", function () { autoGrowAll(); });

  /* ───────────────────────── INIT ───────────────────────── */
  function renderSidebarLectures() {
    var nav = $("#side-lectures");
    if (!nav) return;
    nav.innerHTML = LECTURES.map(function (lec) {
      var label = lec.label + " · " + lec.title;
      return '<a data-nav="' + lec.id + '" href="#' + lec.id + '" title="' + esc(label) + '">' +
        '<span class="sn-num ' + tone(LECTURE_TONE[lec.no]) + '">' + lec.no + '</span>' +
        '<span class="sn-text">' + esc(lec.label) + ' ' + esc(lec.title) + '</span>' +
        '<span class="sn-dot ' + esc(lec.status) + '" title="' + esc(lec.statusText) + '"></span>' +
      '</a>';
    }).join("");
  }

  function init() {
    els.dynamic = $("#view-dynamic");
    els.ws = $("#view-worksheet");
    searchInput = $("#search-input");
    searchPanel = $("#search-panel");
    searchClear = $("#search-clear");

    renderSidebarLectures();
    buildIndex();

    searchInput.addEventListener("input", renderSearchPanel);
    searchInput.addEventListener("focus", renderSearchPanel);
    searchInput.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { hideSearchPanel(); searchInput.blur(); return; }
      if (e.key === "Enter") {
        var first = searchPanel.querySelector(".sr-item");
        if (first) { e.preventDefault(); first.click(); }
        return;
      }
      if (e.key === "ArrowDown") {
        var f = searchPanel.querySelector(".sr-item");
        if (f) { e.preventDefault(); f.focus(); }
      }
    });
    searchClear.addEventListener("click", function () {
      searchInput.value = "";
      searchClear.hidden = true;
      searchInput.focus();
      renderSearchPanel();
    });
    searchPanel.addEventListener("click", function (e) {
      var item = e.target.closest(".sr-item");
      if (item) { openSearchResult(item.getAttribute("data-lec"), Number(item.getAttribute("data-n"))); return; }
      var chip = e.target.closest(".sr-chip");
      if (chip) {
        searchInput.value = chip.getAttribute("data-q") || chip.textContent;
        searchInput.focus();
        renderSearchPanel();
      }
    });
    searchPanel.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { hideSearchPanel(); searchInput.focus(); }
      if (e.key === "ArrowDown" && document.activeElement && document.activeElement.classList.contains("sr-item")) {
        e.preventDefault();
        var next = document.activeElement.nextElementSibling;
        if (next && next.classList.contains("sr-item")) next.focus();
      }
      if (e.key === "ArrowUp" && document.activeElement && document.activeElement.classList.contains("sr-item")) {
        e.preventDefault();
        var prev = document.activeElement.previousElementSibling;
        if (prev && prev.classList.contains("sr-item")) prev.focus(); else searchInput.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest("#search-root")) hideSearchPanel();
    });

    /* 강의자료 덱 조작: 이전 장 / 다음 장 / 전체 장 한눈에 보기 / 장 번호 칩 */
    els.dynamic.addEventListener("click", function (e) {
      var lec = state.lecId && byId[state.lecId];
      if (!lec) return;
      var actEl = e.target.closest("[data-deck-act]");
      if (actEl) {
        var act = actEl.getAttribute("data-deck-act");
        if (act === "prev") {
          showSlide(lec, state.slide - 1, null, { ensure: true });
        } else if (act === "next") {
          showSlide(lec, state.slide + 1, null, { ensure: true });
        } else if (act === "toggle") {
          setDeckMode(lec, state.mode === "all" ? "single" : "all");
        }
        return;
      }
      var chip = e.target.closest(".chapter-chip");
      if (chip) {
        e.preventDefault();
        var n = Number(chip.getAttribute("data-slide"));
        if (state.mode === "all") {
          focusCardInAll(lec, n);
        } else {
          showSlide(lec, n, null, { ensure: true });
        }
      }
    });

    /* 키보드 ← / → 로 이전 장·다음 장 (입력 중이거나 검색창이 열려 있을 때는 무시) */
    document.addEventListener("keydown", function (e) {
      if (!els.dynamic || els.dynamic.hidden || !state.lecId || state.mode !== "single") return;
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if (searchPanel && !searchPanel.hidden) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      var lec = byId[state.lecId];
      if (!lec) return;
      var total = (lec.slides || []).length;
      if ((e.key === "ArrowLeft" && state.slide <= 1) || (e.key === "ArrowRight" && state.slide >= total)) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      showSlide(lec, state.slide + (e.key === "ArrowRight" ? 1 : -1), null, { ensure: true });
    });

    window.addEventListener("hashchange", applyRoute);
    applyRoute();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
