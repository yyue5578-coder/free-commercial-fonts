(function () {
  "use strict";

  var LIB = window.FONT_LIBRARY;
  if (!LIB || !Array.isArray(LIB.fonts)) {
    document.getElementById("fontGrid").innerHTML = "<p>未加载到字体数据，请确认 data/data.js 存在。</p>";
    return;
  }

  var PAL_LIB = window.FONT_PALETTES || { meta: { categories: [] }, palettes: [] };
  var FONTS = LIB.fonts;
  var PALETTES = Array.isArray(PAL_LIB.palettes) ? PAL_LIB.palettes : [];
  var PAL_CATS = (PAL_LIB.meta && PAL_LIB.meta.categories) || [];
  var LIC_LABELS = LIB.licenseLabels || { ofl: "开源自由 OFL", free_commercial: "官方免费商用" };

  var fontById = {};
  FONTS.forEach(function (f) { fontById[f.id] = f; });
  var palById = {};
  PALETTES.forEach(function (p) { palById[p.id] = p; });

  var FAV_KEY = "free-font-library-100-favs";
  var PAL_FAV_KEY = "free-font-library-100-palette-favs";

  var favIds = loadFavs(FAV_KEY, fontById);
  var favSet = toSet(favIds);
  var palFavIds = loadFavs(PAL_FAV_KEY, palById);
  var palFavSet = toSet(palFavIds);

  var state = {
    mode: "fonts",      // fonts | palettes
    lang: "all",        // all | zh | en
    category: "all",
    license: "all",     // all | ofl | free_commercial
    pickOnly: false,
    favOnly: false,
    palCategory: "all",
    palPickOnly: false,
    palFavOnly: false,
    q: ""
  };

  var QUICK_TAGS = {
    fonts: [
      { label: "爆款封面", kw: "封面" },
      { label: "口播字幕", kw: "口播" },
      { label: "小红书高审美", kw: "小红书" },
      { label: "杂志高级感", kw: "杂志" },
      { label: "财经大数字", kw: "数据" },
      { label: "白板手写", kw: "手写" }
    ],
    palettes: [
      { label: "香槟金封面", kw: "香槟" },
      { label: "口播字幕", kw: "字幕" },
      { label: "柔纸杂志", kw: "柔纸" },
      { label: "苹果科技风", kw: "苹果" },
      { label: "电影胶片", kw: "胶片" },
      { label: "前3秒撞色", kw: "钩子" }
    ]
  };

  var currentList = FONTS.slice();
  var currentPalList = PALETTES.slice();
  var currentDetailIdx = -1;
  var currentPalIdx = -1;

  // DOM helpers
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  };

  function toSet(arr) {
    var o = {};
    arr.forEach(function (k) { o[k] = true; });
    return o;
  }

  function sortIds(ids) {
    return ids.slice().sort(function (a, b) {
      return (parseInt(a.replace(/\D/g, ""), 10) || 0) - (parseInt(b.replace(/\D/g, ""), 10) || 0);
    });
  }

  function loadFavs(key, map) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (id) { return !!map[id]; });
    } catch (e) {
      return [];
    }
  }

  function saveFavs() {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(favIds));
      localStorage.setItem(PAL_FAV_KEY, JSON.stringify(palFavIds));
    } catch (e) {}
  }

  function toggleFav(id) {
    if (!fontById[id]) return false;
    if (favSet[id]) {
      favIds = favIds.filter(function (x) { return x !== id; });
      delete favSet[id];
      if (!favIds.length && state.favOnly) state.favOnly = false;
      saveFavs();
      return false;
    }
    favIds.push(id);
    favSet[id] = true;
    saveFavs();
    return true;
  }

  function togglePalFav(id) {
    if (!palById[id]) return false;
    if (palFavSet[id]) {
      palFavIds = palFavIds.filter(function (x) { return x !== id; });
      delete palFavSet[id];
      if (!palFavIds.length && state.palFavOnly) state.palFavOnly = false;
      saveFavs();
      return false;
    }
    palFavIds.push(id);
    palFavSet[id] = true;
    saveFavs();
    return true;
  }

  function isLightHex(hex) {
    var m = String(hex || "").replace("#", "");
    if (m.length !== 6) return false;
    var r = parseInt(m.slice(0, 2), 16);
    var g = parseInt(m.slice(2, 4), 16);
    var b = parseInt(m.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 168;
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2200);
  }

  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { showToast(okMsg || "已复制到剪贴板"); },
        function () { fallbackCopy(text, okMsg); }
      );
    } else {
      fallbackCopy(text, okMsg);
    }
  }

  function fallbackCopy(text, okMsg) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); showToast(okMsg || "已复制到剪贴板"); }
    catch (e) { showToast("复制失败，请手动复制"); }
    document.body.removeChild(ta);
  }

  function fontPromptText(f) {
    var lines = [
      "请优先使用以下免费可商用字体：",
      "- 字体：" + f.id + " " + f.name + (f.en && f.en !== f.name ? "（" + f.en + "）" : ""),
      "- 分类：" + (f.lang === "zh" ? "中文" : "英文/数字") + " / " + f.category,
      "- 授权：" + (LIC_LABELS[f.licenseType] || f.licenseType) + "（" + f.author + "）",
      "- 气质与用法：" + f.feel + "。" + f.usage
    ];
    if (f.avoid) lines.push("- 避坑：" + f.avoid);
    if (f.cssFallback) lines.push("- CSS font-family：" + f.cssFallback);
    lines.push("- 官方下载：" + f.downloadUrl);
    return lines.join("\n");
  }

  function palettePromptText(p) {
    var recNames = (p.recFonts || []).filter(function (id) { return !!fontById[id]; }).map(function (id) {
      return id + " " + fontById[id].name;
    });
    var lines = [
      "请使用以下高审美字体配色方案（来自《100 种免费可商用字体库》）：",
      "- 配色：" + p.id + " " + p.name + "（" + p.en + "）｜" + p.category,
      "- 画面气质：" + p.feel,
      "- 底色参考：" + p.bgLabel + " " + p.bgHex,
      "- 主字色：" + (p.mainGradient ? p.mainHex + "（渐变：" + p.mainGradient + "）" : p.mainHex),
      "- 关键词强调色：" + p.accentHex + " ｜ 副标/次级色：" + p.subHex,
      "- 描边规则：" + (p.strokeWidth > 0 ? p.strokeHex + " 极细描边 " + p.strokeWidth + "px（禁止纯黑粗描边）" : "0 描边（纯靠色彩对比与留白）"),
      "- 剪映 / ChatCut 配方：" + p.capcutRecipe
    ];
    if (recNames.length) lines.push("- 推荐免费商用字体：" + recNames.join(" / "));
    if (p.avoid) lines.push("- 避坑提醒：" + p.avoid);
    return lines.join("\n");
  }

  function buildAiPreferencePrompt() {
    var sortedFonts = sortIds(favIds);
    var sortedPals = sortIds(palFavIds);
    if (!sortedFonts.length && !sortedPals.length) {
      return [
        "以后帮我剪视频、加字幕、做封面或排版时，请严格从《100 种免费可商用字体库》（见文件夹内 INDEX.md / data/fonts.json / data/palettes.json）中挑选字体与配色，确保 100% 免费可商用且杜绝刺眼荧光黄+纯黑粗描边。",
        "默认优先字体：标题黑（F01 得意黑 / F02 优设标题黑 / F03 抖音美好体 / F31 字制区喜脉体）、字幕现代黑（F06 思源黑体 / F09 小米字体 / F39 OPPO Sans）、杂志宋体（F10 思源宋体 / F60 霞鹜新致宋）、大数字（F27 Barlow Condensed / F29 JetBrains Mono）。",
        "默认优先配色：暖光口播封面用 P01 奶油香槟金（#FFFDF4→#DFB054 + #462A16 细边），口播字幕用 P02 暖奶白深咖边（#FAF6EE + #382920 1.5px 边），杂志信息卡用 P05 柔纸炭墨朱砂（#F6F4EF / #1C1917 / #C84B31，0 描边）。"
      ].join("\n");
    }

    var blocks = [
      "以下是我从《100 种免费可商用字体库》中收藏的个人审美偏好。以后帮我剪视频、做字幕、做封面或排版时，请优先使用这些免费商用字体与高审美配色："
    ];

    if (sortedFonts.length) {
      blocks.push("\n【偏好免费商用字体（" + sortedFonts.length + " 款）】");
      sortedFonts.forEach(function (id) {
        var f = fontById[id];
        blocks.push("- " + f.id + " " + f.name + (f.en && f.en !== f.name ? "（" + f.en + "）" : "") + "｜" + f.category + "｜" + (f.fit || []).slice(0, 3).join("、"));
      });
    }

    if (sortedPals.length) {
      blocks.push("\n【偏好高审美字体配色（" + sortedPals.length + " 套）】");
      sortedPals.forEach(function (id) {
        var p = palById[id];
        blocks.push("- " + p.id + " " + p.name + "｜" + p.category + "｜" + p.capcutRecipe);
      });
    }

    blocks.push("\n其他补充需求请同样只从本字体库 INDEX.md 的 100 款免费商用字体与 16 套高审美配色中选取。");
    return blocks.join("\n");
  }

  function exportFavJson() {
    var sortedFonts = sortIds(favIds);
    var sortedPals = sortIds(palFavIds);
    var payload = {
      library: "100种免费可商用字体库",
      exportedAt: new Date().toISOString().slice(0, 10),
      favoriteCount: sortedFonts.length,
      favoritePaletteCount: sortedPals.length,
      favorites: sortedFonts.map(function (id) {
        var f = fontById[id];
        return {
          id: f.id,
          name: f.name,
          en: f.en,
          lang: f.lang,
          category: f.category,
          licenseType: f.licenseType,
          cssFallback: f.cssFallback || "",
          fit: f.fit || [],
          downloadUrl: f.downloadUrl
        };
      }),
      favoritePalettes: sortedPals.map(function (id) {
        var p = palById[id];
        return {
          id: p.id,
          name: p.name,
          en: p.en,
          category: p.category,
          bgHex: p.bgHex,
          mainHex: p.mainHex,
          mainGradient: p.mainGradient || "",
          accentHex: p.accentHex,
          subHex: p.subHex,
          strokeHex: p.strokeHex || "",
          strokeWidth: p.strokeWidth || 0,
          capcutRecipe: p.capcutRecipe,
          recFonts: p.recFonts || []
        };
      })
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "my-favorite-fonts.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    showToast("已导出 my-favorite-fonts.json（含字体与配色偏好）");
  }

  // ==================== Palette Specimen Builder ====================
  function highlightHtml(text, hl, colorStyle) {
    var raw = String(text || "");
    var key = String(hl || "").trim();
    if (!key) return esc(raw);
    var pos = raw.indexOf(key);
    if (pos < 0) return esc(raw);
    return (
      esc(raw.slice(0, pos)) +
      '<span class="pal-hl"' + (colorStyle ? ' style="' + colorStyle + '"' : "") + ">" + esc(key) + "</span>" +
      esc(raw.slice(pos + key.length))
    );
  }

  function buildPaletteStageHtml(p, opts) {
    opts = opts || {};
    var mainText = opts.mainText != null ? opts.mainText : p.sampleMain;
    var hlText = opts.hlText != null ? opts.hlText : p.sampleHighlight;
    var isLarge = !!opts.large;
    var lightBg = isLightHex(p.bgHex);
    var isRiso = (p.bgCss || "").indexOf("1px, transparent 1px") >= 0;
    var hasStroke = p.strokeWidth > 0 && !!p.strokeHex;
    var hasGrad = !!p.mainGradient;
    var hasShadow = p.shadowCss && p.shadowCss !== "none";
    var useDualLayer = hasStroke || hasGrad;

    var strokePx = isLarge ? (p.strokeWidth * 2.4).toFixed(1) : (p.strokeWidth * 2.1).toFixed(1);
    var backStyles = [];
    if (hasStroke) {
      backStyles.push("-webkit-text-stroke:" + strokePx + "px " + p.strokeHex);
      backStyles.push("color:" + p.strokeHex);
      backStyles.push("paint-order:stroke fill");
    } else {
      backStyles.push("color:transparent");
    }
    if (hasShadow) {
      backStyles.push("text-shadow:" + p.shadowCss);
    }

    var frontStyles = [];
    if (hasGrad) {
      frontStyles.push("background-image:" + p.mainGradient);
    } else {
      frontStyles.push("color:" + p.mainHex);
      if (!useDualLayer && hasShadow) {
        frontStyles.push("text-shadow:" + p.shadowCss);
      }
    }

    var hlFrontStyle = hasGrad
      ? "-webkit-text-fill-color:" + p.accentHex + ";color:" + p.accentHex
      : "color:" + p.accentHex;

    var headingInner = "";
    if (useDualLayer) {
      headingInner =
        '<span class="pal-layer-back" aria-hidden="true" style="' + backStyles.join(";") + '">' +
          highlightHtml(mainText, hlText, "") +
        "</span>" +
        '<span class="pal-layer-front' + (hasGrad ? " is-grad" : "") + '" style="' + frontStyles.join(";") + '">' +
          highlightHtml(mainText, hlText, hlFrontStyle) +
        "</span>";
    } else {
      headingInner =
        '<span class="pal-layer-front" style="' + frontStyles.join(";") + '">' +
          highlightHtml(mainText, hlText, hlFrontStyle) +
        "</span>";
    }

    var strokeBadge = hasStroke ? "同色细边 " + p.strokeWidth + "px" : "0 描边";
    var stageCls = "pal-stage" + (isLarge ? " pal-stage-lg" : "") + (lightBg ? " is-light-bg" : "") + (isRiso ? " is-riso" : "");

    return (
      '<div class="' + stageCls + '" style="background:' + esc(p.bgCss) + '">' +
        '<div class="pal-stage-top">' +
          '<div class="pal-stage-badges">' +
            (p.pick ? '<span class="pal-stage-pill is-pick">★ 精选</span>' : "") +
            '<span class="pal-stage-pill">' + esc(p.bgLabel) + "</span>" +
          "</div>" +
          '<span class="pal-stage-pill">' + esc(strokeBadge) + "</span>" +
        "</div>" +
        '<div class="pal-specimen">' +
          '<div class="pal-main-wrap style-' + esc(p.fontStyle || "sans") + '">' + headingInner + "</div>" +
          '<p class="pal-sub" style="color:' + esc(p.subHex) + '">' + esc(p.sampleSub) + "</p>" +
        "</div>" +
      "</div>"
    );
  }

  // ==================== Filtering ====================
  function matchesFont(f) {
    if (state.lang !== "all" && f.lang !== state.lang) return false;
    if (state.category !== "all" && f.category !== state.category) return false;
    if (state.license !== "all" && f.licenseType !== state.license) return false;
    if (state.pickOnly && !f.pick) return false;
    if (state.favOnly && !favSet[f.id]) return false;
    if (state.q) {
      var q = state.q.toLowerCase();
      var hay = [
        f.id, f.name, f.en, f.category, f.feel, f.usage, f.author,
        (f.fit || []).join(" "), LIC_LABELS[f.licenseType] || ""
      ].join(" ").toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  }

  function matchesPalette(p) {
    if (state.palCategory !== "all" && p.category !== state.palCategory) return false;
    if (state.palPickOnly && !p.pick) return false;
    if (state.palFavOnly && !palFavSet[p.id]) return false;
    if (state.q) {
      var q = state.q.toLowerCase();
      var recNames = (p.recFonts || []).map(function (id) { return fontById[id] ? fontById[id].name : ""; }).join(" ");
      var swatchStr = (p.swatches || []).map(function (s) { return s.label + " " + s.hex; }).join(" ");
      var hay = [
        p.id, p.name, p.en, p.category, p.feel, p.bgLabel, p.capcutRecipe,
        (p.fit || []).join(" "), recNames, swatchStr
      ].join(" ").toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  }

  // ==================== Renderers ====================
  function renderQuickTags() {
    var list = QUICK_TAGS[state.mode] || QUICK_TAGS.fonts;
    var wrap = $("quickTags");
    wrap.innerHTML = list.map(function (item) {
      return '<button type="button" data-quick="' + esc(item.kw) + '">' + esc(item.label) + "</button>";
    }).join("");
    wrap.querySelectorAll("button").forEach(function (btn) {
      btn.onclick = function () {
        var kw = btn.getAttribute("data-quick");
        state.q = kw;
        $("searchInput").value = kw;
        $("clearSearch").hidden = false;
        render();
        $("library").scrollIntoView({ behavior: "smooth", block: "start" });
      };
    });
    $("searchInput").placeholder = state.mode === "palettes"
      ? "搜索配色名、色值或场景：香槟金、口播字幕、柔纸、苹果、胶片、撞色…"
      : "搜索字体名或使用场景：口播、爆款封面、小红书、杂志、数据、手写…";
  }

  function renderCategories() {
    var bar = $("catBar");
    var baseList = FONTS.filter(function (f) {
      if (state.lang !== "all" && f.lang !== state.lang) return false;
      return true;
    });
    var order = [];
    if (state.lang === "all" || state.lang === "zh") order = order.concat(LIB.categories.zh || []);
    if (state.lang === "all" || state.lang === "en") order = order.concat(LIB.categories.en || []);

    var counts = {};
    baseList.forEach(function (f) { counts[f.category] = (counts[f.category] || 0) + 1; });

    var html = '<button type="button" class="cat-chip' + (state.category === "all" ? " is-active" : "") + '" data-cat="all">全部分类 <span class="cn num">' + baseList.length + "</span></button>";
    order.forEach(function (cat) {
      if (!counts[cat]) return;
      html += '<button type="button" class="cat-chip' + (state.category === cat ? " is-active" : "") + '" data-cat="' + esc(cat) + '">' + esc(cat) + ' <span class="cn num">' + counts[cat] + "</span></button>";
    });
    bar.innerHTML = html;
    bar.querySelectorAll(".cat-chip").forEach(function (btn) {
      btn.onclick = function () {
        state.category = btn.getAttribute("data-cat");
        render();
      };
    });
  }

  function renderPaletteCategories() {
    var bar = $("palCatTabs");
    var counts = {};
    PALETTES.forEach(function (p) { counts[p.category] = (counts[p.category] || 0) + 1; });
    var order = PAL_CATS.length ? PAL_CATS : Object.keys(counts);

    var html = '<button type="button" class="cat-chip' + (state.palCategory === "all" ? " is-active" : "") + '" data-pcat="all">全部配色 <span class="cn num">' + PALETTES.length + "</span></button>";
    order.forEach(function (cat) {
      if (!counts[cat]) return;
      html += '<button type="button" class="cat-chip' + (state.palCategory === cat ? " is-active" : "") + '" data-pcat="' + esc(cat) + '">' + esc(cat) + ' <span class="cn num">' + counts[cat] + "</span></button>";
    });
    bar.innerHTML = html;
    bar.querySelectorAll(".cat-chip").forEach(function (btn) {
      btn.onclick = function () {
        state.palCategory = btn.getAttribute("data-pcat");
        render();
      };
    });
  }

  function renderFavUI() {
    var fn = favIds.length;
    var pn = palFavIds.length;
    var totalFav = fn + pn;

    $("navFavCount").textContent = String(totalFav);
    $("navFavCount").classList.toggle("has-fav", totalFav > 0);
    $("favBtnCount").textContent = String(fn);
    $("palFavBtnCount").textContent = String(pn);

    $("favToggleBtn").classList.toggle("is-fav-active", state.favOnly);
    $("pickToggleBtn").classList.toggle("is-active", state.pickOnly);
    $("palFavToggleBtn").classList.toggle("is-fav-active", state.palFavOnly);
    $("palPickToggleBtn").classList.toggle("is-active", state.palPickOnly);

    var inFonts = state.mode === "fonts";
    var inPals = state.mode === "palettes";
    $("navAllBtn").classList.toggle("is-active", inFonts && !state.pickOnly && !state.favOnly);
    $("navPickBtn").classList.toggle("is-active", inFonts && state.pickOnly && !state.favOnly);
    $("navPalettesBtn").classList.toggle("is-active", inPals && !state.palFavOnly);
    $("navFavBtn").classList.toggle("is-active", (inFonts && state.favOnly) || (inPals && state.palFavOnly));

    var banner = $("favBanner");
    if (totalFav > 0) {
      banner.hidden = false;
      var parts = [];
      if (fn > 0) parts.push("<b>" + fn + "</b> 款字体");
      if (pn > 0) parts.push("<b>" + pn + "</b> 套配色");
      $("favBannerSummary").innerHTML = "已收藏 " + parts.join(" + ");

      var previewItems = [];
      sortIds(favIds).slice(0, 4).forEach(function (id) { previewItems.push(fontById[id].name); });
      sortIds(palFavIds).slice(0, 3).forEach(function (id) { previewItems.push(palById[id].name); });
      var more = totalFav - previewItems.length;
      $("favPreviewNames").textContent = previewItems.join(" · ") + (more > 0 ? " 等 " + totalFav + " 项" : "");
    } else {
      banner.hidden = true;
    }
  }

  function renderFontGrid() {
    currentList = FONTS.filter(matchesFont);
    var grid = $("fontGrid");
    var empty = $("emptyState");
    $("resultCount").innerHTML = "显示 <b>" + currentList.length + "</b> / " + FONTS.length + " 款免费可商用字体";
    $("stageKbdTip").textContent = "点击卡片看高清标本、搭配方案与官方下载 · 点亮右上角 ♥ 加入 AI 优先列表";

    if (!currentList.length) {
      grid.innerHTML = "";
      $("emptyTitle").textContent = "没有找到符合条件的字体";
      $("emptyDesc").textContent = "试试换个场景词（如「封面」「宋体」「圆体」「数字」），或点击下方重置筛选。";
      $("resetAllBtn").textContent = "显示全部 100 款字体";
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    var frag = document.createDocumentFragment();
    currentList.forEach(function (f, idx) {
      var faved = !!favSet[f.id];
      var card = document.createElement("article");
      card.className = "font-card" + (faved ? " is-fav" : "");
      card.tabIndex = 0;
      card.setAttribute("data-font-id", f.id);

      var showEn = f.en && f.en !== f.name;
      var licCls = f.licenseType === "ofl" ? "tag-ofl" : "tag-free";
      var licText = LIC_LABELS[f.licenseType] || f.licenseType;
      var fitHtml = (f.fit || []).slice(0, 2).map(function (x) {
        return '<span class="tag">' + esc(x) + "</span>";
      }).join("");

      card.innerHTML =
        '<div class="font-thumb">' +
          '<img src="' + esc(f.preview) + '" alt="' + esc(f.name) + ' 字形标本" loading="lazy">' +
          (f.pick ? '<span class="badge-pick">★ 精选</span>' : "") +
        "</div>" +
        '<div class="card-body">' +
          '<div class="card-head">' +
            '<span class="card-id">' + esc(f.id) + "</span>" +
            '<span class="card-name">' + esc(f.name) + "</span>" +
            (showEn ? '<span class="card-en">' + esc(f.en) + "</span>" : "") +
            '<button type="button" class="btn-heart' + (faved ? " is-fav" : "") + '" aria-label="' + (faved ? "取消收藏" : "收藏") + " " + esc(f.name) + '">' + (faved ? "♥ 已藏" : "♡ 收藏") + "</button>" +
          "</div>" +
          '<p class="card-feel">' + esc(f.feel) + "</p>" +
          '<div class="card-tags">' +
            '<span class="tag ' + licCls + '">' + esc(licText) + "</span>" +
            '<span class="tag">' + esc(f.category) + "</span>" +
            fitHtml +
          "</div>" +
          '<div class="card-foot">' +
            '<a class="card-dl" href="' + esc(f.downloadUrl) + '" target="_blank" rel="noopener">官方下载 ↗</a>' +
            '<button type="button" class="card-copy">复制给 AI</button>' +
          "</div>" +
        "</div>";

      card.querySelector(".btn-heart").onclick = function (ev) {
        ev.stopPropagation();
        var now = toggleFav(f.id);
        render();
        showToast(now ? "已收藏 " + f.id + " " + f.name + "（已加入 AI 偏好）" : "已取消收藏 " + f.name);
      };
      card.querySelector(".card-dl").onclick = function (ev) { ev.stopPropagation(); };
      card.querySelector(".card-copy").onclick = function (ev) {
        ev.stopPropagation();
        copyText(fontPromptText(f), "已复制 " + f.id + " " + f.name + " 给 AI");
      };
      card.onclick = function () { openDetail(idx); };
      card.onkeydown = function (ev) { if (ev.key === "Enter") openDetail(idx); };
      frag.appendChild(card);
    });
    grid.innerHTML = "";
    grid.appendChild(frag);
  }

  function renderPaletteGrid() {
    currentPalList = PALETTES.filter(matchesPalette);
    var grid = $("paletteGrid");
    var empty = $("emptyState");
    $("resultCount").innerHTML = "显示 <b>" + currentPalList.length + "</b> / " + PALETTES.length + " 套高审美字体配色方案";
    $("stageKbdTip").textContent = "点击色块直接复制 HEX · 点击卡片实时试写你的标题并查看剪映参数";

    if (!currentPalList.length) {
      grid.innerHTML = "";
      $("emptyTitle").textContent = "没有找到符合条件的配色方案";
      $("emptyDesc").textContent = "试试换个关键词（如「香槟」「口播」「柔纸」「苹果」「电影」），或重置筛选。";
      $("resetAllBtn").textContent = "显示全部 16 套配色";
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    var frag = document.createDocumentFragment();
    currentPalList.forEach(function (p, idx) {
      var faved = !!palFavSet[p.id];
      var card = document.createElement("article");
      card.className = "palette-card" + (faved ? " is-fav" : "");
      card.tabIndex = 0;
      card.setAttribute("data-palette-id", p.id);

      var swatchesHtml = (p.swatches || []).map(function (s) {
        return (
          '<button type="button" class="swatch-pill" data-hex="' + esc(s.hex) + '" data-label="' + esc(s.label) + '" title="点击复制 ' + esc(s.hex) + '">' +
            '<span class="swatch-dot" style="background:' + esc(s.hex) + '"></span>' +
            "<span>" + esc(s.label) + "</span>" +
            '<span class="swatch-hex">' + esc(s.hex) + "</span>" +
          "</button>"
        );
      }).join("");

      var recText = (p.recFonts || []).slice(0, 3).map(function (fid) {
        return fontById[fid] ? fontById[fid].name : fid;
      }).join(" · ");

      card.innerHTML =
        buildPaletteStageHtml(p, { large: false }) +
        '<div class="card-body">' +
          '<div class="card-head">' +
            '<span class="card-id">' + esc(p.id) + "</span>" +
            '<span class="card-name">' + esc(p.name) + "</span>" +
            '<span class="card-en">' + esc(p.en) + "</span>" +
            '<button type="button" class="btn-heart' + (faved ? " is-fav" : "") + '" aria-label="' + (faved ? "取消收藏" : "收藏") + " " + esc(p.name) + '">' + (faved ? "♥ 已藏" : "♡ 收藏") + "</button>" +
          "</div>" +
          '<p class="card-feel">' + esc(p.feel) + "</p>" +
          '<div class="pal-swatches">' + swatchesHtml + "</div>" +
          '<div class="card-foot">' +
            '<span class="pal-foot-fonts" title="适配免费商用字体：' + esc(recText) + '">适配：' + esc(recText) + "</span>" +
            '<button type="button" class="card-copy">复制给 AI</button>' +
          "</div>" +
        "</div>";

      card.querySelector(".btn-heart").onclick = function (ev) {
        ev.stopPropagation();
        var now = togglePalFav(p.id);
        render();
        showToast(now ? "已收藏配色 " + p.id + " " + p.name : "已取消收藏 " + p.name);
      };
      card.querySelectorAll(".swatch-pill").forEach(function (sw) {
        sw.onclick = function (ev) {
          ev.stopPropagation();
          var hex = sw.getAttribute("data-hex");
          var lbl = sw.getAttribute("data-label");
          copyText(hex, "已复制 " + hex + "（" + lbl + "）");
        };
      });
      card.querySelector(".card-copy").onclick = function (ev) {
        ev.stopPropagation();
        copyText(palettePromptText(p), "已复制 " + p.id + " " + p.name + " 配方给 AI");
      };
      card.onclick = function () { openPaletteDetail(idx); };
      card.onkeydown = function (ev) { if (ev.key === "Enter") openPaletteDetail(idx); };
      frag.appendChild(card);
    });
    grid.innerHTML = "";
    grid.appendChild(frag);
  }

  function render() {
    var inFonts = state.mode === "fonts";

    document.querySelectorAll("#modeSwitch .mode-btn").forEach(function (btn) {
      var active = btn.getAttribute("data-mode") === state.mode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    $("modeHint").textContent = inFonts
      ? "中文 70 + 英数 30 · 全部支持商用无版权风险"
      : "5 大真实创作场景 · 支持实时试写标题与色值直出";

    $("fontView").hidden = !inFonts;
    $("fontGrid").hidden = !inFonts;
    $("paletteView").hidden = inFonts;
    $("paletteGrid").hidden = inFonts;

    renderFavUI();

    if (inFonts) {
      document.querySelectorAll("#langTabs .scene-tab").forEach(function (t) {
        t.classList.toggle("is-active", t.getAttribute("data-lang") === state.lang);
      });
      renderCategories();
      renderFontGrid();
    } else {
      renderPaletteCategories();
      renderPaletteGrid();
    }
  }

  function setMode(nextMode, keepSearch) {
    if (state.mode !== nextMode) {
      state.mode = nextMode;
      if (!keepSearch) {
        state.q = "";
        $("searchInput").value = "";
        $("clearSearch").hidden = true;
      }
      renderQuickTags();
    }
    render();
  }

  // ==================== Detail Modals ====================
  function openDetail(idx) {
    if (idx < 0 || idx >= currentList.length) return;
    currentDetailIdx = idx;
    var f = currentList[idx];
    var faved = !!favSet[f.id];
    var showEn = f.en && f.en !== f.name;
    var licCls = f.licenseType === "ofl" ? "tag-ofl" : "tag-free";
    var licText = LIC_LABELS[f.licenseType] || f.licenseType;

    var pairsHtml = (f.pairs || []).filter(function (id) { return !!fontById[id]; }).map(function (id) {
      var pf = fontById[id];
      return '<button type="button" class="d-pair-btn" data-jump="' + esc(id) + '"><span>' + esc(id) + "</span> " + esc(pf.name) + "</button>";
    }).join("");

    var matchedPalettes = PALETTES.filter(function (p) {
      return (p.recFonts || []).indexOf(f.id) >= 0;
    });
    var matchedPalsHtml = matchedPalettes.map(function (p) {
      return (
        '<button type="button" class="d-pal-btn" data-jump-pal="' + esc(p.id) + '">' +
          '<span class="d-pal-dots">' +
            '<i style="background:' + esc(p.bgHex) + '"></i>' +
            '<i style="background:' + esc(p.mainHex) + '"></i>' +
            '<i style="background:' + esc(p.accentHex) + '"></i>' +
          "</span>" +
          "<span>" + esc(p.id) + " " + esc(p.name) + "</span>" +
        "</button>"
      );
    }).join("");

    var weightsHtml = (f.weights || []).map(function (w) {
      return '<span class="tag">' + esc(w) + "</span>";
    }).join("");

    var fitHtml = (f.fit || []).map(function (x) {
      return '<span class="tag">' + esc(x) + "</span>";
    }).join("");

    $("detailBody").innerHTML =
      '<div class="d-head"><span class="card-id">' + esc(f.id) + "</span><h2>" + esc(f.name) + "</h2>" +
        (showEn ? '<span class="card-en">' + esc(f.en) + "</span>" : "") + "</div>" +
      '<p class="d-sub">' + (f.lang === "zh" ? "中文字体" : "英文 / 数字") + " · " + esc(f.category) + " · " + esc(licText) + (f.pick ? " · ★ 口播精选" : "") + "</p>" +
      '<div class="d-preview"><img src="' + esc(f.preview) + '" alt="' + esc(f.name) + ' 高清字形标本"></div>' +
      '<div class="d-actions">' +
        '<button type="button" class="pill-primary btn-sm" id="dCopyAi">复制给 AI（含完整规范）</button>' +
        '<button type="button" class="pill-subtle" id="dFavBtn">' + (faved ? "♥ 已收藏（优先使用）" : "♡ 收藏为 AI 优先") + "</button>" +
        '<a class="pill-outline btn-sm" href="' + esc(f.downloadUrl) + '" target="_blank" rel="noopener">官方免费商用下载 ↗</a>' +
        (f.licenseUrl && f.licenseUrl !== f.downloadUrl ? '<a class="pill-outline btn-sm" href="' + esc(f.licenseUrl) + '" target="_blank" rel="noopener">授权原文 ↗</a>' : "") +
      "</div>" +
      '<div class="d-grid">' +
        "<div>" +
          '<div class="d-sec"><h4>气质与特点</h4><p>' + esc(f.feel) + "</p></div>" +
          '<div class="d-sec"><h4>适用场景</h4><div class="card-tags">' + fitHtml + "</div></div>" +
          '<div class="d-sec"><h4>实战用法</h4><p>' + esc(f.usage) + "</p></div>" +
          (f.avoid ? '<div class="d-sec"><h4>避坑提示</h4><p class="d-avoid">' + esc(f.avoid) + "</p></div>" : "") +
          (pairsHtml || f.pairNote ? '<div class="d-sec"><h4>推荐字体搭配</h4>' + (pairsHtml ? "<div>" + pairsHtml + "</div>" : "") + (f.pairNote ? '<p style="margin-top:6px">' + esc(f.pairNote) + "</p>" : "") + "</div>" : "") +
          (matchedPalsHtml ? '<div class="d-sec"><h4>推荐高审美配色（点击试色）</h4><div>' + matchedPalsHtml + "</div></div>" : "") +
        "</div>" +
        "<div>" +
          '<div class="d-sec"><h4>授权与来源</h4><div class="card-tags" style="margin-bottom:6px"><span class="tag ' + licCls + '">' + esc(licText) + '</span><span class="tag">出品：' + esc(f.author) + "</span></div><p>" + esc(f.license) + "</p></div>" +
          '<div class="d-sec"><h4>字重规格（' + esc(f.weightNote) + '）</h4><div class="card-tags">' + weightsHtml + "</div></div>" +
          '<div class="d-sec"><h4>字符集覆盖</h4><p>' + esc(f.charset) + "</p></div>" +
          (f.cssFallback ? '<div class="d-sec"><h4>CSS font-family（点击复制）</h4><code class="d-code" id="dCopyCss">' + esc(f.cssFallback) + "</code></div>" : "") +
        "</div>" +
      "</div>";

    $("detailIndex").textContent = (idx + 1) + " / " + currentList.length;
    $("dCopyAi").onclick = function () { copyText(fontPromptText(f), "已复制 " + f.id + " " + f.name + " 给 AI"); };
    var dFav = $("dFavBtn");
    if (faved) dFav.classList.add("is-fav-active");
    dFav.onclick = function () {
      var now = toggleFav(f.id);
      render();
      openDetail(currentList.indexOf(f) >= 0 ? currentList.indexOf(f) : 0);
      showToast(now ? "已收藏 " + f.name : "已取消收藏 " + f.name);
    };
    var cssEl = $("dCopyCss");
    if (cssEl) cssEl.onclick = function () { copyText("font-family: " + f.cssFallback + ";", "已复制 CSS font-family"); };
    $("detailBody").querySelectorAll("[data-jump]").forEach(function (btn) {
      btn.onclick = function () {
        var tid = btn.getAttribute("data-jump");
        var ti = currentList.findIndex(function (x) { return x.id === tid; });
        if (ti < 0) {
          resetFontFilters();
          ti = currentList.findIndex(function (x) { return x.id === tid; });
        }
        if (ti >= 0) openDetail(ti);
      };
    });
    $("detailBody").querySelectorAll("[data-jump-pal]").forEach(function (btn) {
      btn.onclick = function () {
        var pid = btn.getAttribute("data-jump-pal");
        $("detailDialog").close();
        setMode("palettes");
        var pi = currentPalList.findIndex(function (x) { return x.id === pid; });
        if (pi < 0) {
          resetPaletteFilters();
          pi = currentPalList.findIndex(function (x) { return x.id === pid; });
        }
        if (pi >= 0) openPaletteDetail(pi);
      };
    });

    var dlg = $("detailDialog");
    if (!dlg.open) dlg.showModal();
  }

  function openPaletteDetail(idx) {
    if (idx < 0 || idx >= currentPalList.length) return;
    currentPalIdx = idx;
    var p = currentPalList[idx];
    var faved = !!palFavSet[p.id];

    var fitHtml = (p.fit || []).map(function (x) {
      return '<span class="tag">' + esc(x) + "</span>";
    }).join("");

    var swatchesHtml = (p.swatches || []).map(function (s) {
      return (
        '<button type="button" class="pal-swatch-card" data-hex="' + esc(s.hex) + '" data-label="' + esc(s.label) + '">' +
          '<span class="pal-swatch-block" style="background:' + esc(s.hex) + '"></span>' +
          '<span class="pal-swatch-meta">' +
            '<span class="pal-swatch-label">' + esc(s.label) + "</span>" +
            '<span class="pal-swatch-code">' + esc(s.hex) + "</span>" +
          "</span>" +
        "</button>"
      );
    }).join("");

    var recFontsHtml = (p.recFonts || []).filter(function (id) { return !!fontById[id]; }).map(function (id) {
      var rf = fontById[id];
      return '<button type="button" class="d-pair-btn" data-jump-font="' + esc(id) + '"><span>' + esc(id) + "</span> " + esc(rf.name) + "</button>";
    }).join("");

    var strokeSpec = p.strokeWidth > 0 ? p.strokeHex + " · " + p.strokeWidth + "px 同色极细边" : "0 描边（纯靠色彩对比）";

    $("paletteBody").innerHTML =
      '<div class="d-head"><span class="card-id">' + esc(p.id) + "</span><h2>" + esc(p.name) + '</h2><span class="card-en">' + esc(p.en) + "</span></div>" +
      '<p class="d-sub">' + esc(p.category) + " · " + esc(p.bgLabel) + " · " + (p.strokeWidth > 0 ? "同色细边 " + p.strokeWidth + "px" : "0 描边杂志质感") + (p.pick ? " · ★ 精选方案" : "") + "</p>" +
      '<div id="palModalStageHost">' + buildPaletteStageHtml(p, { large: true }) + "</div>" +
      '<div class="pal-tester">' +
        '<div class="pal-tester-field">' +
          '<label for="palTestMain">实时试写主标题（直接打字看效果）</label>' +
          '<input id="palTestMain" type="text" value="' + esc(p.sampleMain) + '" maxlength="28" placeholder="输入你的封面或花字标题…">' +
        "</div>" +
        '<div class="pal-tester-field">' +
          '<label for="palTestHl">高亮重点词</label>' +
          '<input id="palTestHl" type="text" value="' + esc(p.sampleHighlight) + '" maxlength="12" placeholder="输入要跳色的词…">' +
        "</div>" +
        '<button type="button" class="pill-outline btn-sm" id="palTestReset">恢复示例</button>' +
      "</div>" +
      '<div class="d-actions">' +
        '<button type="button" class="pill-primary btn-sm" id="pCopyAi">复制这套配色给 AI（含剪映参数）</button>' +
        '<button type="button" class="pill-subtle" id="pFavBtn">' + (faved ? "♥ 已收藏配色（AI 优先）" : "♡ 收藏为 AI 优先配色") + "</button>" +
      "</div>" +
      '<div class="d-sec"><h4>点击色块直接复制色值（HEX）</h4><div class="pal-modal-swatches">' + swatchesHtml + "</div></div>" +
      '<div class="d-grid">' +
        "<div>" +
          '<div class="d-sec"><h4>审美定位与质感</h4><p>' + esc(p.feel) + "</p></div>" +
          '<div class="d-sec"><h4>适用场景</h4><div class="card-tags">' + fitHtml + "</div></div>" +
          '<div class="d-sec"><h4>剪映 / ChatCut 参数配方（点击复制）</h4><code class="d-code" id="pCopyRecipe">' + esc(p.capcutRecipe) + "</code></div>" +
          (p.avoid ? '<div class="d-sec"><h4>避坑提醒</h4><p class="d-avoid">' + esc(p.avoid) + "</p></div>" : "") +
        "</div>" +
        "<div>" +
          '<div class="d-sec"><h4>推荐免费商用字体（点击看字形）</h4><div>' + recFontsHtml + "</div></div>" +
          '<div class="d-sec"><h4>核心配色参数速查</h4>' +
            '<div class="pal-spec-list">' +
              '<div class="pal-spec-row"><span class="pal-spec-k">参考底色</span><span class="pal-spec-v">' + esc(p.bgLabel + " " + p.bgHex) + "</span></div>" +
              '<div class="pal-spec-row"><span class="pal-spec-k">主标题色</span><span class="pal-spec-v">' + esc(p.mainGradient ? p.mainHex + "（微渐变）" : p.mainHex) + "</span></div>" +
              '<div class="pal-spec-row"><span class="pal-spec-k">重点高亮色</span><span class="pal-spec-v">' + esc(p.accentHex) + "</span></div>" +
              '<div class="pal-spec-row"><span class="pal-spec-k">副标题色</span><span class="pal-spec-v">' + esc(p.subHex) + "</span></div>" +
              '<div class="pal-spec-row"><span class="pal-spec-k">描边规范</span><span class="pal-spec-v">' + esc(strokeSpec) + "</span></div>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>";

    $("palDetailIndex").textContent = (idx + 1) + " / " + currentPalList.length;

    // Live title tester
    var mainInp = $("palTestMain");
    var hlInp = $("palTestHl");
    var stageHost = $("palModalStageHost");
    function updatePreview() {
      stageHost.innerHTML = buildPaletteStageHtml(p, {
        large: true,
        mainText: mainInp.value || p.sampleMain,
        hlText: hlInp.value
      });
    }
    mainInp.oninput = updatePreview;
    hlInp.oninput = updatePreview;
    $("palTestReset").onclick = function () {
      mainInp.value = p.sampleMain;
      hlInp.value = p.sampleHighlight;
      updatePreview();
    };

    $("pCopyAi").onclick = function () {
      copyText(palettePromptText(p), "已复制 " + p.id + " " + p.name + " 给 AI");
    };
    var pFav = $("pFavBtn");
    if (faved) pFav.classList.add("is-fav-active");
    pFav.onclick = function () {
      var now = togglePalFav(p.id);
      pFav.classList.toggle("is-fav-active", now);
      pFav.textContent = now ? "♥ 已收藏配色（AI 优先）" : "♡ 收藏为 AI 优先配色";
      render();
      var nextIdx = currentPalList.indexOf(p);
      if (nextIdx >= 0) {
        currentPalIdx = nextIdx;
        $("palDetailIndex").textContent = (nextIdx + 1) + " / " + currentPalList.length;
      }
      showToast(now ? "已收藏配色 " + p.name : "已取消收藏 " + p.name);
    };
    $("pCopyRecipe").onclick = function () {
      copyText(p.capcutRecipe, "已复制剪映 / ChatCut 参数配方");
    };
    $("paletteBody").querySelectorAll(".pal-swatch-card").forEach(function (sw) {
      sw.onclick = function () {
        var hex = sw.getAttribute("data-hex");
        var lbl = sw.getAttribute("data-label");
        copyText(hex, "已复制 " + hex + "（" + lbl + "）");
      };
    });
    $("paletteBody").querySelectorAll("[data-jump-font]").forEach(function (btn) {
      btn.onclick = function () {
        var fid = btn.getAttribute("data-jump-font");
        $("paletteDialog").close();
        setMode("fonts");
        var fi = currentList.findIndex(function (x) { return x.id === fid; });
        if (fi < 0) {
          resetFontFilters();
          fi = currentList.findIndex(function (x) { return x.id === fid; });
        }
        if (fi >= 0) openDetail(fi);
      };
    });

    var dlg = $("paletteDialog");
    if (!dlg.open) dlg.showModal();
  }

  // ==================== Filter Reset Helpers ====================
  function resetFontFilters() {
    state.lang = "all";
    state.category = "all";
    state.license = "all";
    state.pickOnly = false;
    state.favOnly = false;
    state.q = "";
    $("searchInput").value = "";
    $("clearSearch").hidden = true;
    $("licSelect").value = "all";
    render();
  }

  function resetPaletteFilters() {
    state.palCategory = "all";
    state.palPickOnly = false;
    state.palFavOnly = false;
    state.q = "";
    $("searchInput").value = "";
    $("clearSearch").hidden = true;
    render();
  }

  // ==================== Init & Bindings ====================
  $("cntAll").textContent = String(FONTS.length);
  $("cntZh").textContent = String(FONTS.filter(function (f) { return f.lang === "zh"; }).length);
  $("cntEn").textContent = String(FONTS.filter(function (f) { return f.lang === "en"; }).length);
  $("navPickCount").textContent = String(FONTS.filter(function (f) { return f.pick; }).length);
  $("navPaletteCount").textContent = String(PALETTES.length);
  $("modeFontCount").textContent = String(FONTS.length);
  $("modePaletteCount").textContent = String(PALETTES.length);

  document.querySelectorAll("#modeSwitch .mode-btn").forEach(function (btn) {
    btn.onclick = function () {
      setMode(btn.getAttribute("data-mode"));
    };
  });

  document.querySelectorAll("#langTabs .scene-tab").forEach(function (tab) {
    tab.onclick = function () {
      state.lang = tab.getAttribute("data-lang");
      state.category = "all";
      render();
    };
  });

  $("pickToggleBtn").onclick = function () { state.pickOnly = !state.pickOnly; render(); };
  $("favToggleBtn").onclick = function () {
    if (!favIds.length && !state.favOnly) { showToast("先点击字体卡片上的 ♡ 收藏喜欢的字体吧"); return; }
    state.favOnly = !state.favOnly;
    render();
  };
  $("licSelect").onchange = function () { state.license = this.value; render(); };

  $("palPickToggleBtn").onclick = function () { state.palPickOnly = !state.palPickOnly; render(); };
  $("palFavToggleBtn").onclick = function () {
    if (!palFavIds.length && !state.palFavOnly) { showToast("先点击配色卡片上的 ♡ 收藏喜欢的配色吧"); return; }
    state.palFavOnly = !state.palFavOnly;
    render();
  };

  $("searchInput").oninput = function () {
    state.q = this.value.trim();
    $("clearSearch").hidden = !state.q;
    render();
  };
  $("clearSearch").onclick = function () {
    state.q = "";
    $("searchInput").value = "";
    this.hidden = true;
    render();
  };

  $("navAllBtn").onclick = function () {
    setMode("fonts");
    resetFontFilters();
    $("library").scrollIntoView({ behavior: "smooth" });
  };
  $("navPickBtn").onclick = function () {
    setMode("fonts");
    resetFontFilters();
    state.pickOnly = true;
    render();
    $("library").scrollIntoView({ behavior: "smooth" });
  };
  $("navPalettesBtn").onclick = function () {
    setMode("palettes");
    resetPaletteFilters();
    $("library").scrollIntoView({ behavior: "smooth" });
  };
  $("navFavBtn").onclick = function () {
    if (!favIds.length && !palFavIds.length) {
      showToast("还没有收藏任何字体或配色，点卡片上的 ♡ 即可收藏");
      return;
    }
    if (state.mode === "palettes" && palFavIds.length) {
      resetPaletteFilters();
      state.palFavOnly = true;
      render();
    } else if (favIds.length) {
      setMode("fonts");
      resetFontFilters();
      state.favOnly = true;
      render();
    } else {
      setMode("palettes");
      resetPaletteFilters();
      state.palFavOnly = true;
      render();
    }
    $("library").scrollIntoView({ behavior: "smooth" });
  };
  $("brandReset").onclick = function (ev) {
    ev.preventDefault();
    setMode("fonts");
    resetFontFilters();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  $("resetAllBtn").onclick = function () {
    if (state.mode === "palettes") resetPaletteFilters();
    else resetFontFilters();
  };

  $("topCopyAiBtn").onclick = function () {
    var total = favIds.length + palFavIds.length;
    copyText(
      buildAiPreferencePrompt(),
      total ? "已复制收藏的 " + favIds.length + " 款字体 + " + palFavIds.length + " 套配色给 AI" : "已复制字体与配色库 AI 接入指令"
    );
  };
  $("copyFavPromptBtn").onclick = function () {
    copyText(
      buildAiPreferencePrompt(),
      "已复制收藏的 " + favIds.length + " 款字体 + " + palFavIds.length + " 套配色给 AI"
    );
  };
  $("exportFavJsonBtn").onclick = exportFavJson;
  $("clearFavBtn").onclick = function () {
    favIds = []; favSet = {};
    palFavIds = []; palFavSet = {};
    state.favOnly = false;
    state.palFavOnly = false;
    saveFavs();
    render();
    showToast("已清空全部收藏");
  };

  $("detailDialog").querySelector("[data-close]").onclick = function () { $("detailDialog").close(); };
  $("detailDialog").onclick = function (ev) { if (ev.target === this) this.close(); };
  $("prevFontBtn").onclick = function () { openDetail((currentDetailIdx - 1 + currentList.length) % currentList.length); };
  $("nextFontBtn").onclick = function () { openDetail((currentDetailIdx + 1) % currentList.length); };

  $("paletteDialog").querySelector("[data-close-pal]").onclick = function () { $("paletteDialog").close(); };
  $("paletteDialog").onclick = function (ev) { if (ev.target === this) this.close(); };
  $("prevPalBtn").onclick = function () { openPaletteDetail((currentPalIdx - 1 + currentPalList.length) % currentPalList.length); };
  $("nextPalBtn").onclick = function () { openPaletteDetail((currentPalIdx + 1) % currentPalList.length); };

  $("navGuideBtn").onclick = function () { $("guideDialog").showModal(); };
  if ($("mobileGuideBtn")) $("mobileGuideBtn").onclick = function () { $("guideDialog").showModal(); };
  $("guideDialog").querySelectorAll("[data-close-guide]").forEach(function (b) {
    b.onclick = function () { $("guideDialog").close(); };
  });
  $("guideDialog").onclick = function (ev) { if (ev.target === this) this.close(); };
  $("guideCopyPromptBtn").onclick = function () {
    copyText(buildAiPreferencePrompt(), "已复制 AI 接入指令");
    $("guideDialog").close();
  };

  renderQuickTags();
  render();
})();
