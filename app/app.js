(function () {
  "use strict";

  var LIB = window.FONT_LIBRARY;
  if (!LIB || !Array.isArray(LIB.fonts)) {
    document.getElementById("fontGrid").innerHTML = "<p>未加载到字体数据，请确认 data/data.js 存在。</p>";
    return;
  }

  var FONTS = LIB.fonts;
  var LIC_LABELS = LIB.licenseLabels || { ofl: "开源自由 OFL", free_commercial: "官方免费商用" };
  var fontById = {};
  FONTS.forEach(function (f) { fontById[f.id] = f; });

  var FAV_KEY = "free-font-library-100-favs";
  var favIds = loadFavs();
  var favSet = toSet(favIds);

  var state = {
    lang: "all",       // all | zh | en
    category: "all",
    license: "all",    // all | ofl | free_commercial
    pickOnly: false,
    favOnly: false,
    q: ""
  };

  var currentList = FONTS.slice();
  var currentDetailIdx = -1;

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

  function loadFavs() {
    try {
      var raw = localStorage.getItem(FAV_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (id) { return !!fontById[id]; });
    } catch (e) {
      return [];
    }
  }

  function saveFavs() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(favIds)); } catch (e) {}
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

  var SITE_URL = "https://yyue5578-coder.github.io/free-commercial-fonts/";
  var INDEX_URL = "https://yyue5578-coder.github.io/free-commercial-fonts/INDEX.md";

  function buildAiPreferencePrompt() {
    var sorted = sortIds(favIds);
    if (!sorted.length) {
      return [
        "以后帮我剪视频、加字幕、做封面或排版时，请严格从《100 种免费可商用字体库》（在线总表：" + INDEX_URL + " ｜ 可视化画廊：" + SITE_URL + "）中挑选字体，确保 100% 免费可商用、零字体版权风险。",
        "默认优先推荐：标题黑（F01 得意黑 / F02 优设标题黑 / F03 抖音美好体 / F31 字制区喜脉体）、字幕现代黑（F06 思源黑体 / F09 小米字体 / F39 OPPO Sans）、杂志宋体（F10 思源宋体 / F60 霞鹜新致宋）、大数字（F27 Barlow Condensed / F29 JetBrains Mono）。"
      ].join("\n");
    }
    var rows = sorted.map(function (id) {
      var f = fontById[id];
      return "- " + f.id + " " + f.name + (f.en && f.en !== f.name ? "（" + f.en + "）" : "") + "｜" + f.category + "｜" + (f.fit || []).slice(0, 3).join("、");
    });
    return [
      "以下是我从《100 种免费可商用字体库》中收藏的 " + sorted.length + " 款偏好字体。以后你帮我剪视频、做字幕、做封面或设计图文时，请优先按场景使用这些免费商用字体（全部无版权风险）：",
      rows.join("\n"),
      "其他补充需求请同样只从本字体库的 100 款免费商用字体中选取（在线总表：" + INDEX_URL + "）。"
    ].join("\n");
  }

  function exportFavJson() {
    var sorted = sortIds(favIds);
    var payload = {
      library: "100种免费可商用字体库",
      exportedAt: new Date().toISOString().slice(0, 10),
      favoriteCount: sorted.length,
      favorites: sorted.map(function (id) {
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
    showToast("已导出 my-favorite-fonts.json（可直接发给 AI 读取）");
  }

  function matches(f) {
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

  function renderFavUI() {
    var n = favIds.length;
    $("navFavCount").textContent = String(n);
    $("navFavCount").classList.toggle("has-fav", n > 0);
    $("favBtnCount").textContent = String(n);
    $("favToggleBtn").classList.toggle("is-fav-active", state.favOnly);
    $("pickToggleBtn").classList.toggle("is-active", state.pickOnly);

    $("navAllBtn").classList.toggle("is-active", !state.pickOnly && !state.favOnly);
    $("navPickBtn").classList.toggle("is-active", state.pickOnly && !state.favOnly);
    $("navFavBtn").classList.toggle("is-active", state.favOnly);

    var banner = $("favBanner");
    if (n > 0) {
      banner.hidden = false;
      $("favBannerNum").textContent = String(n);
      var names = sortIds(favIds).slice(0, 6).map(function (id) { return fontById[id].name; }).join(" · ");
      $("favPreviewNames").textContent = n > 6 ? names + " 等 " + n + " 款" : names;
    } else {
      banner.hidden = true;
    }
  }

  function render() {
    // Sync lang tabs
    document.querySelectorAll("#langTabs .scene-tab").forEach(function (t) {
      t.classList.toggle("is-active", t.getAttribute("data-lang") === state.lang);
    });
    renderCategories();
    renderFavUI();

    currentList = FONTS.filter(matches);
    var grid = $("fontGrid");
    var empty = $("emptyState");
    $("resultCount").innerHTML = "显示 <b>" + currentList.length + "</b> / " + FONTS.length + " 款免费可商用字体";

    if (!currentList.length) {
      grid.innerHTML = "";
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
            '<button type="button" class="btn-heart' + (faved ? " is-fav" : "") + '" aria-label="' + (faved ? "取消收藏" : "收藏") + " " + esc(f.name) + '" title="' + (faved ? "已收藏（点此取消）" : "收藏为 AI 优先字体") + '">' + (faved ? "♥ 已藏" : "♡ 收藏") + "</button>" +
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
          (pairsHtml || f.pairNote ? '<div class="d-sec"><h4>推荐搭配</h4>' + (pairsHtml ? "<div>" + pairsHtml + "</div>" : "") + (f.pairNote ? '<p style="margin-top:6px">' + esc(f.pairNote) + "</p>" : "") + "</div>" : "") +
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
          resetFilters();
          ti = currentList.findIndex(function (x) { return x.id === tid; });
        }
        if (ti >= 0) openDetail(ti);
      };
    });

    var dlg = $("detailDialog");
    if (!dlg.open) dlg.showModal();
  }

  function resetFilters() {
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

  // Bind events
  $("cntAll").textContent = String(FONTS.length);
  $("cntZh").textContent = String(FONTS.filter(function (f) { return f.lang === "zh"; }).length);
  $("cntEn").textContent = String(FONTS.filter(function (f) { return f.lang === "en"; }).length);
  $("navPickCount").textContent = String(FONTS.filter(function (f) { return f.pick; }).length);

  document.querySelectorAll("#langTabs .scene-tab").forEach(function (tab) {
    tab.onclick = function () {
      state.lang = tab.getAttribute("data-lang");
      state.category = "all";
      render();
    };
  });

  $("pickToggleBtn").onclick = function () { state.pickOnly = !state.pickOnly; render(); };
  $("favToggleBtn").onclick = function () {
    if (!favIds.length && !state.favOnly) { showToast("先点击卡片右上角 ♡ 收藏喜欢的字体吧"); return; }
    state.favOnly = !state.favOnly;
    render();
  };
  $("licSelect").onchange = function () { state.license = this.value; render(); };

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

  document.querySelectorAll("#quickTags button").forEach(function (btn) {
    btn.onclick = function () {
      var kw = btn.getAttribute("data-quick");
      state.q = kw;
      $("searchInput").value = kw;
      $("clearSearch").hidden = false;
      render();
      $("library").scrollIntoView({ behavior: "smooth", block: "start" });
    };
  });

  $("navAllBtn").onclick = function () { resetFilters(); $("library").scrollIntoView({ behavior: "smooth" }); };
  $("navPickBtn").onclick = function () { resetFilters(); state.pickOnly = true; render(); $("library").scrollIntoView({ behavior: "smooth" }); };
  $("navFavBtn").onclick = function () {
    if (!favIds.length) { showToast("还没有收藏字体，点卡片右上角 ♡ 即可收藏"); return; }
    resetFilters(); state.favOnly = true; render(); $("library").scrollIntoView({ behavior: "smooth" });
  };
  $("brandReset").onclick = function (ev) { ev.preventDefault(); resetFilters(); window.scrollTo({ top: 0, behavior: "smooth" }); };
  $("resetAllBtn").onclick = resetFilters;

  $("topCopyAiBtn").onclick = function () { copyText(buildAiPreferencePrompt(), favIds.length ? "已复制 " + favIds.length + " 款收藏字体偏好给 AI" : "已复制 100 款字体库 AI 接入指令"); };
  $("copyFavPromptBtn").onclick = function () { copyText(buildAiPreferencePrompt(), "已复制 " + favIds.length + " 款收藏字体偏好给 AI"); };
  $("exportFavJsonBtn").onclick = exportFavJson;
  $("clearFavBtn").onclick = function () {
    favIds = []; favSet = {}; state.favOnly = false; saveFavs(); render();
    showToast("已清空收藏列表");
  };

  $("detailDialog").querySelector("[data-close]").onclick = function () { $("detailDialog").close(); };
  $("detailDialog").onclick = function (ev) { if (ev.target === this) this.close(); };
  $("prevFontBtn").onclick = function () { openDetail((currentDetailIdx - 1 + currentList.length) % currentList.length); };
  $("nextFontBtn").onclick = function () { openDetail((currentDetailIdx + 1) % currentList.length); };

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

  render();
})();
