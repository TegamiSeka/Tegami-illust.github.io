/**
 * Pinterest風（最短列優先）メーソンリー＋優先度ソート
 * ---------------------------------------------------------
 * 1. priority（優先度）の高い順に作品を並べ替えます
 * 2. 画面幅に応じた列数（1〜4列）を決め、
 *    常に「現在いちばん高さが低い列」の上部に次の作品を配置します
 * 3. これにより、優先度が高い作品ほど上部に集まりつつ、
 *    縦横比が違うイラストも隙間なく自動で敷き詰められます
 */

(function () {
  const config = window.SITE_CONFIG || {};
  const initialWorks = Array.isArray(window.WORKS_DATA) ? window.WORKS_DATA : [];

  // 状態管理（試作品で優先度をテスト変更できるようコピーを保持）
  let works = initialWorks.map((item, idx) => ({
    ...item,
    _initialIndex: idx
  }));
  let activeCategory = "All";
  let showPriorityTools = false;
  let currentFilteredWorks = [];
  let currentLightboxIndex = -1;
  let lastInquiryText = "";

  // DOM 要素
  const masonryGrid = document.getElementById("masonryGrid");
  const filterPills = document.getElementById("filterPills");
  const worksCount = document.getElementById("worksCount");
  const simulatorBar = document.getElementById("simulatorBar");
  const togglePriorityBadgeBtn = document.getElementById("togglePriorityBadgeBtn");
  const randomizePriorityBtn = document.getElementById("randomizePriorityBtn");
  const resetPriorityBtn = document.getElementById("resetPriorityBtn");

  // Lightbox DOM
  const lightbox = document.getElementById("lightbox");
  const lightboxBackdrop = document.getElementById("lightboxBackdrop");
  const lightboxClose = document.getElementById("lightboxClose");
  const lightboxPrev = document.getElementById("lightboxPrev");
  const lightboxNext = document.getElementById("lightboxNext");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCategory = document.getElementById("lightboxCategory");
  const lightboxTitle = document.getElementById("lightboxTitle");
  const lightboxDesc = document.getElementById("lightboxDesc");
  const lightboxYear = document.getElementById("lightboxYear");
  const lightboxTools = document.getElementById("lightboxTools");
  const lightboxClientRow = document.getElementById("lightboxClientRow");
  const lightboxClient = document.getElementById("lightboxClient");
  const lightboxPriority = document.getElementById("lightboxPriority");

  // Contact DOM
  const contactForm = document.getElementById("contactForm");
  const formError = document.getElementById("formError");
  const formSuccess = document.getElementById("formSuccess");
  const formSuccessText = document.getElementById("formSuccessText");
  const copyInquiryBtn = document.getElementById("copyInquiryBtn");
  const resetFormBtn = document.getElementById("resetFormBtn");

  // 初期設定の反映
  function applySiteConfig() {
    if (config.artistName) {
      document.getElementById("artistName").textContent = config.artistName;
      document.getElementById("footerName").textContent = config.artistName;
      document.title = `${config.artistName} — Illustrator Portfolio`;
    }
    if (config.artistSubtitle) {
      document.getElementById("artistSubtitle").textContent = config.artistSubtitle;
    }
    if (config.statusText) {
      document.getElementById("statusText").textContent = config.statusText;
    }
    const statusPill = document.getElementById("statusPill");
    if (config.statusAvailable === false) {
      statusPill.classList.add("is-closed");
    }
    if (config.email) {
      const mailLink = document.getElementById("directEmailLink");
      mailLink.href = `mailto:${config.email}`;
      mailLink.textContent = config.email;
    }
    if (Array.isArray(config.socialLinks)) {
      const socialContainer = document.getElementById("socialLinks");
      socialContainer.innerHTML = "";
      config.socialLinks.forEach((link) => {
        const a = document.createElement("a");
        a.href = link.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = link.label;
        socialContainer.appendChild(a);
      });
    }
    if (config.showPrioritySimulator && simulatorBar) {
      simulatorBar.hidden = false;
    }
    document.getElementById("footerYear").textContent = new Date().getFullYear();
  }

  // カテゴリ一覧を生成
  function renderFilters() {
    const categories = ["All", ...new Set(works.map((w) => w.category).filter(Boolean))];
    filterPills.innerHTML = "";

    categories.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-pill" + (cat === activeCategory ? " is-active" : "");
      btn.textContent = cat === "All" ? "すべて" : cat;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", cat === activeCategory ? "true" : "false");

      btn.addEventListener("click", () => {
        activeCategory = cat;
        renderFilters();
        renderWorks();
      });

      filterPills.appendChild(btn);
    });
  }

  // 優先度でソートした作品リストを取得
  function getSortedFilteredWorks() {
    const filtered =
      activeCategory === "All"
        ? works
        : works.filter((w) => w.category === activeCategory);

    return [...filtered].sort((a, b) => {
      const pDiff = (Number(b.priority) || 0) - (Number(a.priority) || 0);
      if (pDiff !== 0) return pDiff;
      const yDiff = Number(b.year || 0) - Number(a.year || 0);
      if (yDiff !== 0) return yDiff;
      return a._initialIndex - b._initialIndex;
    });
  }

  // 画面幅から列数と余白を計算
  function getGridMetrics(containerWidth) {
    let columns = 4;
    let gap = 22;

    if (containerWidth < 560) {
      columns = 1;
      gap = 16;
    } else if (containerWidth < 860) {
      columns = 2;
      gap = 18;
    } else if (containerWidth < 1160) {
      columns = 3;
      gap = 20;
    }

    const colWidth = (containerWidth - gap * (columns - 1)) / columns;
    return { columns, gap, colWidth };
  }

  // カードDOMを作成し、メーソンリー座標を計算して配置
  function renderWorks() {
    currentFilteredWorks = getSortedFilteredWorks();
    worksCount.textContent = `${currentFilteredWorks.length} works`;
    masonryGrid.innerHTML = "";

    const fragment = document.createDocumentFragment();

    currentFilteredWorks.forEach((work, index) => {
      const card = document.createElement("article");
      card.className = "art-card";
      card.dataset.id = work.id;

      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "art-trigger";
      trigger.setAttribute("aria-label", `${work.title} を拡大表示`);
      trigger.addEventListener("click", () => openLightbox(index));

      const img = document.createElement("img");
      img.className = "art-image";
      img.src = work.src;
      img.alt = work.title;
      img.loading = index < 6 ? "eager" : "lazy";
      if (work.width && work.height) {
        img.width = work.width;
        img.height = work.height;
      }

      // 画像サイズが未指定の新しい作品でも読み込み完了後に自動再配置
      img.addEventListener("load", () => {
        if (!work.width || !work.height) {
          work.width = img.naturalWidth;
          work.height = img.naturalHeight;
        }
        scheduleLayout();
      });

      const overlay = document.createElement("div");
      overlay.className = "art-overlay";
      overlay.innerHTML = `
        <span class="art-overlay-cat">${escapeHtml(work.category || "")}</span>
        <span class="art-overlay-title">${escapeHtml(work.title || "")}</span>
      `;

      trigger.appendChild(img);
      trigger.appendChild(overlay);
      card.appendChild(trigger);

      // 試作品用：優先度の確認＆調整UI
      const priorityPanel = document.createElement("div");
      priorityPanel.className = "art-priority-panel";
      priorityPanel.innerHTML = `
        <span class="priority-label">優先度</span>
        <div class="priority-stepper">
          <button type="button" class="priority-btn" data-delta="-10" aria-label="優先度を下げる">-</button>
          <span class="priority-value">${Number(work.priority) || 0}</span>
          <button type="button" class="priority-btn" data-delta="10" aria-label="優先度を上げる">+</button>
        </div>
      `;

      priorityPanel.querySelectorAll(".priority-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const delta = Number(btn.dataset.delta);
          work.priority = Math.max(0, (Number(work.priority) || 0) + delta);
          renderWorks();
        });
      });

      card.appendChild(priorityPanel);
      fragment.appendChild(card);
    });

    masonryGrid.appendChild(fragment);
    layoutMasonry();
  }

  let layoutFrame = null;
  function scheduleLayout() {
    if (layoutFrame) cancelAnimationFrame(layoutFrame);
    layoutFrame = requestAnimationFrame(() => {
      layoutFrame = null;
      layoutMasonry();
    });
  }

  // 最短列優先のPinterest風配置アルゴリズム
  function layoutMasonry() {
    const containerWidth = masonryGrid.clientWidth;
    if (!containerWidth) return;

    const { columns, gap, colWidth } = getGridMetrics(containerWidth);
    const colHeights = new Array(columns).fill(0);
    const cards = Array.from(masonryGrid.children);

    cards.forEach((card, index) => {
      const work = currentFilteredWorks[index];
      card.style.width = `${colWidth}px`;

      // 今もっとも高さが低い列を選ぶ（左から優先）
      let targetCol = 0;
      for (let c = 1; c < columns; c++) {
        if (colHeights[c] < colHeights[targetCol]) {
          targetCol = c;
        }
      }

      const x = targetCol * (colWidth + gap);
      const y = colHeights[targetCol];
      card.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      // 高さの計算（width/heightが分かっていれば待機なし、未知なら実寸を使用）
      let cardHeight = card.offsetHeight;
      if (work && work.width && work.height) {
        const imageHeight = colWidth * (work.height / work.width);
        const panelEl = card.querySelector(".art-priority-panel");
        const panelHeight = showPriorityTools && panelEl ? panelEl.offsetHeight || 41 : 0;
        cardHeight = imageHeight + panelHeight;
      }

      colHeights[targetCol] += cardHeight + gap;
    });

    const maxHeight = Math.max(0, ...colHeights) - (cards.length > 0 ? gap : 0);
    masonryGrid.style.height = `${Math.max(120, Math.ceil(maxHeight))}px`;
  }

  // Lightbox
  function openLightbox(index) {
    if (index < 0 || index >= currentFilteredWorks.length) return;
    currentLightboxIndex = index;
    updateLightboxContent();
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    lightboxClose.focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = "";
    currentLightboxIndex = -1;
  }

  function updateLightboxContent() {
    const work = currentFilteredWorks[currentLightboxIndex];
    if (!work) return;

    lightboxImg.src = work.src;
    lightboxImg.alt = work.title;
    lightboxCategory.textContent = work.category || "Artwork";
    lightboxTitle.textContent = work.title || "";
    lightboxDesc.textContent = work.description || "";
    lightboxYear.textContent = work.year || "-";
    lightboxTools.textContent = work.tools || "-";
    lightboxPriority.textContent = work.priority ?? 0;

    if (work.client) {
      lightboxClientRow.hidden = false;
      lightboxClient.textContent = work.client;
    } else {
      lightboxClientRow.hidden = true;
    }

    const multi = currentFilteredWorks.length > 1;
    lightboxPrev.hidden = !multi;
    lightboxNext.hidden = !multi;
  }

  function stepLightbox(delta) {
    if (currentFilteredWorks.length <= 1) return;
    currentLightboxIndex =
      (currentLightboxIndex + delta + currentFilteredWorks.length) %
      currentFilteredWorks.length;
    updateLightboxContent();
  }

  // Simulator controls
  if (togglePriorityBadgeBtn) {
    togglePriorityBadgeBtn.addEventListener("click", () => {
      showPriorityTools = !showPriorityTools;
      togglePriorityBadgeBtn.setAttribute("aria-pressed", String(showPriorityTools));
      document.body.classList.toggle("show-priority-tools", showPriorityTools);
      scheduleLayout();
    });
  }

  if (randomizePriorityBtn) {
    randomizePriorityBtn.addEventListener("click", () => {
      works.forEach((w) => {
        w.priority = Math.floor(Math.random() * 10 + 1) * 10;
      });
      if (!showPriorityTools && togglePriorityBadgeBtn) {
        togglePriorityBadgeBtn.click();
      }
      renderWorks();
    });
  }

  if (resetPriorityBtn) {
    resetPriorityBtn.addEventListener("click", () => {
      works = initialWorks.map((item, idx) => ({
        ...item,
        _initialIndex: idx
      }));
      renderWorks();
    });
  }

  // Lightbox Events
  lightboxClose.addEventListener("click", closeLightbox);
  lightboxBackdrop.addEventListener("click", closeLightbox);
  lightboxPrev.addEventListener("click", () => stepLightbox(-1));
  lightboxNext.addEventListener("click", () => stepLightbox(1));

  document.addEventListener("keydown", (e) => {
    if (lightbox.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });

  // Contact Form
  contactForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    formError.hidden = true;

    const name = document.getElementById("senderName").value.trim();
    const email = document.getElementById("senderEmail").value.trim();
    const type = document.getElementById("inquiryType").value;
    const budget = document.getElementById("budgetRange").value;
    const deadline = document.getElementById("desiredDeadline").value.trim() || "未定";
    const message = document.getElementById("messageBody").value.trim();

    if (!name || !email || !message) {
      formError.textContent = "必須項目（お名前・メールアドレス・ご相談内容）をご入力ください。";
      formError.hidden = false;
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      formError.textContent = "メールアドレスの形式をご確認ください。";
      formError.hidden = false;
      return;
    }

    lastInquiryText = [
      `お名前: ${name}`,
      `メール: ${email}`,
      `種別: ${type}`,
      `ご予算: ${budget}`,
      `希望納期: ${deadline}`,
      `内容:\n${message}`
    ].join("\n");

    // 外部フォームエンドポイント（Formspree等）が設定されている場合は送信
    if (config.contactFormEndpoint) {
      try {
        const res = await fetch(config.contactFormEndpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json"
          },
          body: JSON.stringify({ name, email, type, budget, deadline, message })
        });
        if (!res.ok) throw new Error("送信に失敗しました");
        showSuccess("お問い合わせを送信しました。2営業日以内に折り返しご連絡いたします。");
      } catch (err) {
        formError.textContent = "送信中にエラーが発生しました。メール窓口よりご連絡ください。";
        formError.hidden = false;
      }
      return;
    }

    // 試作品デモ表示
    showSuccess(
      `以下の内容を受け付けました（現在は試作品プレビューのため実際には送信されていません）。\n\n${lastInquiryText}`
    );
  });

  function showSuccess(text) {
    formSuccessText.textContent = text;
    formSuccess.hidden = false;
  }

  copyInquiryBtn.addEventListener("click", async () => {
    if (!lastInquiryText) return;
    try {
      await navigator.clipboard.writeText(lastInquiryText);
      copyInquiryBtn.textContent = "コピーしました";
      setTimeout(() => {
        copyInquiryBtn.textContent = "入力内容をコピー";
      }, 2000);
    } catch {
      copyInquiryBtn.textContent = "コピー不可";
    }
  });

  resetFormBtn.addEventListener("click", () => {
    contactForm.reset();
    formSuccess.hidden = true;
  });

  // ウィンドウリサイズ対応
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(() => scheduleLayout());
    observer.observe(masonryGrid);
  } else {
    window.addEventListener("resize", scheduleLayout);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // 初期化
  applySiteConfig();
  renderFilters();
  renderWorks();
})();
