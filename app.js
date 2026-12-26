/**
 * Pinterest風（最短列優先）メーソンリー＋優先度ソート＋ページ内展開キャプション
 * ---------------------------------------------------------
 * 1. priority（優先度）の高い順に作品を並べ替えます
 * 2. 画面幅に応じて列数を決め、常に「いちばん低い列」へ配置します
 * 3. 作品をクリックするとその場で複数列分の幅に拡大し、
 *    右側にキャプションを表示して周囲の画像を自動でずらします
 */

(function () {
  const config = window.SITE_CONFIG || {};
  const initialWorks = Array.isArray(window.WORKS_DATA) ? window.WORKS_DATA : [];

  // 状態管理
  let works = initialWorks.map((item, idx) => ({
    ...item,
    _initialIndex: idx
  }));
  let activeCategory = "All";
  let currentFilteredWorks = [];
  let expandedWorkId = null;
  let cardMap = new Map();
  let lastInquiryText = "";

  // DOM 要素
  const masonryGrid = document.getElementById("masonryGrid");
  const worksToolbar = document.getElementById("worksToolbar");
  const filterPills = document.getElementById("filterPills");
  const worksCount = document.getElementById("worksCount");

  // Contact DOM
  const contactForm = document.getElementById("contactForm");
  const formInputs = document.getElementById("formInputs");
  const formConfirm = document.getElementById("formConfirm");
  const formConfirmList = document.getElementById("formConfirmList");
  const confirmError = document.getElementById("confirmError");
  const backToEditBtn = document.getElementById("backToEditBtn");
  const confirmSendBtn = document.getElementById("confirmSendBtn");
  const formError = document.getElementById("formError");
  const formSuccess = document.getElementById("formSuccess");
  const formSuccessText = document.getElementById("formSuccessText");
  const formSuccessPreview = document.getElementById("formSuccessPreview");
  const copyInquiryBtn = document.getElementById("copyInquiryBtn");
  const resetFormBtn = document.getElementById("resetFormBtn");
  let pendingSubmission = null;

  // 初期設定の反映
  function applySiteConfig() {
    const artistNameEl = document.getElementById("artistName");
    const brandLogoEl = document.getElementById("brandLogo");
    const profileArtistNameEl = document.getElementById("profileArtistName");
    const footerNameEl = document.getElementById("footerName");
    if (config.artistName) {
      if (artistNameEl) artistNameEl.textContent = config.artistName;
      if (brandLogoEl) brandLogoEl.alt = config.artistName;
      if (profileArtistNameEl) profileArtistNameEl.textContent = config.artistName;
      if (footerNameEl) footerNameEl.textContent = config.artistName;
      const isContactPage = Boolean(contactForm && !masonryGrid);
      document.title = isContactPage
        ? `Contact — ${config.artistName}`
        : `${config.artistName} — Illustrator Portfolio`;
    }
    if (config.artistSubtitle) {
      const subtitleEl = document.getElementById("artistSubtitle");
      if (subtitleEl) subtitleEl.textContent = config.artistSubtitle;
    }
    const statusTextEl = document.getElementById("statusText");
    if (config.statusText && statusTextEl) {
      statusTextEl.textContent = config.statusText;
    }
    const statusPill = document.getElementById("statusPill");
    if (statusPill && config.statusAvailable === false) {
      statusPill.classList.add("is-closed");
    }
    const mailLink = document.getElementById("directEmailLink");
    if (config.email && mailLink) {
      mailLink.href = `mailto:${config.email}`;
      mailLink.textContent = config.email;
    }
    const socialContainer = document.getElementById("socialLinks");
    if (Array.isArray(config.socialLinks) && socialContainer) {
      socialContainer.innerHTML = "";
      config.socialLinks.forEach((link) => {
        const row = document.createElement("div");
        row.className = "social-row";

        const labelSpan = document.createElement("span");
        labelSpan.className = "social-label";
        labelSpan.textContent = `${link.label}:`;

        const a = document.createElement("a");
        const safeUrl = /^https?:\/\//i.test(String(link.url || "")) ? link.url : "#";
        a.href = safeUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = link.text || link.url;

        row.appendChild(labelSpan);
        row.appendChild(a);
        socialContainer.appendChild(row);
      });
    }
    const footerYearEl = document.getElementById("footerYear");
    if (footerYearEl) {
      footerYearEl.textContent = new Date().getFullYear();
    }
  }

  // カテゴリ一覧を生成（showCategoryTabs: true のときに表示）
  function renderFilters() {
    if (!filterPills) return;
    if (worksToolbar) {
      worksToolbar.hidden = !config.showCategoryTabs;
    }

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
        expandedWorkId = null;
        renderFilters();
        renderWorks();
      });

      filterPills.appendChild(btn);
    });
  }

  // 画像パスからファイル名（拡張子なし）を取得して title にする
  function getFilenameTitle(work) {
    const src = String((work && work.src) || "");
    if (!src) return String((work && work.title) || "");
    const rawName = src.split(/[\\/]/).pop() || src;
    try {
      return decodeURIComponent(rawName).replace(/\.[^/.]+$/, "");
    } catch {
      return rawName.replace(/\.[^/.]+$/, "");
    }
  }

  // 優先度（priority 数値が大きい順＝更新日時が新しい順）でソートした作品リストを取得
  function getSortedFilteredWorks() {
    const filtered =
      activeCategory === "All"
        ? works
        : works.filter((w) => w.category === activeCategory);

    return [...filtered].sort((a, b) => {
      const pDiff = (Number(b.priority) || 0) - (Number(a.priority) || 0);
      if (pDiff !== 0) return pDiff;
      return a._initialIndex - b._initialIndex;
    });
  }

  // 画面幅から列数と余白を動的に計算
  function getGridMetrics(containerWidth) {
    if (containerWidth < 500) {
      return { columns: 1, gap: 11, colWidth: containerWidth };
    }

    const gap = containerWidth >= 1200 ? 14 : 13;
    const targetColWidth = 330;
    const columns = Math.max(
      2,
      Math.floor((containerWidth + gap) / (targetColWidth + gap))
    );

    const colWidth = (containerWidth - gap * (columns - 1)) / columns;
    return { columns, gap, colWidth };
  }

  // カードの中身を構築（通常表示 / 展開表示を切り替え）
  function populateCard(card, work, index) {
    const isExpanded = work.id === expandedWorkId;
    const displayTitle = getFilenameTitle(work);
    card.className = "art-card" + (isExpanded ? " is-expanded" : "");
    card.dataset.id = work.id;
    card.innerHTML = "";

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "art-trigger";
    trigger.setAttribute(
      "aria-label",
      isExpanded ? `${displayTitle} を閉じる` : `${displayTitle} を拡大表示`
    );
    trigger.setAttribute("aria-expanded", String(isExpanded));
    trigger.addEventListener("click", () => toggleExpand(work.id));

    const img = document.createElement("img");
    img.className = "art-image";
    img.alt = displayTitle;
    const hasPresetSize = Boolean(work.width && work.height);
    img.loading = !hasPresetSize || index < 6 ? "eager" : "lazy";
    if (hasPresetSize) {
      img.width = work.width;
      img.height = work.height;
      img.style.aspectRatio = `${work.width} / ${work.height}`;
    }

    const handleImageReady = () => {
      if (img.naturalWidth && img.naturalHeight) {
        if (!work.width || !work.height) {
          work.width = img.naturalWidth;
          work.height = img.naturalHeight;
          img.style.aspectRatio = `${work.width} / ${work.height}`;
        }
        scheduleLayout();
      }
    };

    img.addEventListener("load", handleImageReady);
    img.addEventListener("error", () => {
      card.classList.add("is-broken");
      const errBox = document.createElement("div");
      errBox.className = "art-error-box";
      errBox.textContent = `画像を読み込めません: ${work.src}`;
      trigger.appendChild(errBox);
      scheduleLayout();
    });

    img.src = work.src;
    if (img.complete && img.naturalWidth > 0) {
      handleImageReady();
    }

    const overlay = document.createElement("div");
    overlay.className = "art-overlay";
    overlay.innerHTML = `
      ${work.category ? `<span class="art-overlay-cat">${escapeHtml(work.category)}</span>` : ""}
      <span class="art-overlay-title">${escapeHtml(displayTitle)}</span>
    `;

    trigger.appendChild(img);
    trigger.appendChild(overlay);

    if (isExpanded) {
      const inner = document.createElement("div");
      inner.className = "art-expanded-inner";
      inner.appendChild(trigger);

      const caption = document.createElement("aside");
      caption.className = "art-caption-panel";

      const multi = currentFilteredWorks.length > 1;
      const metaRows = [];
      if (work.year) {
        metaRows.push(`<div><dt>制作年</dt><dd>${escapeHtml(work.year)}</dd></div>`);
      }
      if (work.tools) {
        metaRows.push(`<div><dt>使用ツール</dt><dd>${escapeHtml(work.tools)}</dd></div>`);
      }
      if (work.client) {
        metaRows.push(`<div><dt>クライアント / 用途</dt><dd>${escapeHtml(work.client)}</dd></div>`);
      }

      caption.innerHTML = `
        <div class="art-caption-top">
          ${work.category ? `<span class="art-caption-category">${escapeHtml(work.category)}</span>` : ""}
          <div class="art-caption-controls">
            ${
              multi
                ? `<button type="button" class="art-cap-btn" data-action="prev" aria-label="前の作品">&#8592;</button>
                   <button type="button" class="art-cap-btn" data-action="next" aria-label="次の作品">&#8594;</button>`
                : ""
            }
            <button type="button" class="art-cap-btn" data-action="close" aria-label="閉じる">&times;</button>
          </div>
        </div>
        <h3 class="art-caption-title">${escapeHtml(displayTitle)}</h3>
        ${work.description ? `<p class="art-caption-desc">${escapeHtml(work.description)}</p>` : ""}
        ${metaRows.length > 0 ? `<dl class="art-caption-meta">${metaRows.join("")}</dl>` : ""}
      `;

      const prevBtn = caption.querySelector('[data-action="prev"]');
      const nextBtn = caption.querySelector('[data-action="next"]');
      const closeBtn = caption.querySelector('[data-action="close"]');
      if (prevBtn) prevBtn.addEventListener("click", () => stepExpanded(-1));
      if (nextBtn) nextBtn.addEventListener("click", () => stepExpanded(1));
      if (closeBtn) closeBtn.addEventListener("click", () => toggleExpand(null));

      inner.appendChild(caption);
      card.appendChild(inner);
    } else {
      card.appendChild(trigger);
    }
  }

  // 全カードを描画
  function renderWorks() {
    currentFilteredWorks = getSortedFilteredWorks();
    if (worksCount) {
      worksCount.textContent = `${currentFilteredWorks.length} works`;
    }
    masonryGrid.innerHTML = "";
    cardMap.clear();

    const fragment = document.createDocumentFragment();
    currentFilteredWorks.forEach((work, index) => {
      const card = document.createElement("article");
      populateCard(card, work, index);
      cardMap.set(work.id, card);
      fragment.appendChild(card);
    });

    masonryGrid.appendChild(fragment);
    layoutMasonry();
  }

  // 他のカードDOMを作り直さず、対象カードだけ展開・縮小を切り替える（滑らかにスライドする）
  function toggleExpand(targetId) {
    const prevId = expandedWorkId;
    expandedWorkId = targetId && targetId !== prevId ? targetId : null;

    currentFilteredWorks.forEach((work, index) => {
      if (work.id === prevId || work.id === expandedWorkId) {
        const card = cardMap.get(work.id);
        if (card) populateCard(card, work, index);
      }
    });

    const positions = layoutMasonry();

    if (expandedWorkId && positions && positions.has(expandedWorkId)) {
      const pos = positions.get(expandedWorkId);
      const gridTop = masonryGrid.getBoundingClientRect().top + window.scrollY;
      const targetTop = gridTop + pos.y;
      const targetBottom = targetTop + pos.height;
      const headerOffset = 88;
      const viewTop = window.scrollY + headerOffset;
      const viewBottom = window.scrollY + window.innerHeight - 20;

      if (targetTop < viewTop || targetBottom > viewBottom) {
        window.scrollTo({
          top: Math.max(0, targetTop - headerOffset),
          behavior: "smooth"
        });
      }
    }
  }

  function stepExpanded(delta) {
    if (!expandedWorkId || currentFilteredWorks.length <= 1) return;
    const idx = currentFilteredWorks.findIndex((w) => w.id === expandedWorkId);
    if (idx === -1) return;
    const nextIdx = (idx + delta + currentFilteredWorks.length) % currentFilteredWorks.length;
    toggleExpand(currentFilteredWorks[nextIdx].id);
  }

  let layoutFrame = null;
  function scheduleLayout() {
    if (layoutFrame) cancelAnimationFrame(layoutFrame);
    layoutFrame = requestAnimationFrame(() => {
      layoutFrame = null;
      layoutMasonry();
    });
  }

  // 最短列優先のPinterest風配置アルゴリズム（展開カードは複数列幅を占有して周囲を押し下げる）
  function layoutMasonry() {
    const containerWidth = masonryGrid.clientWidth;
    if (!containerWidth) return null;

    const { columns, gap, colWidth } = getGridMetrics(containerWidth);
    const colHeights = new Array(columns).fill(0);
    const cards = Array.from(masonryGrid.children);
    const positions = new Map();

    // 展開カードの占有列数（画面に余裕があるときは3列分使って大きく表示）
    const expandedSpan = columns >= 3 ? 3 : columns;

    cards.forEach((card, index) => {
      const work = currentFilteredWorks[index];
      const isExpanded = Boolean(work && work.id === expandedWorkId);
      const span = isExpanded ? expandedSpan : 1;
      const cardWidth = span * colWidth + (span - 1) * gap;

      card.style.width = `${cardWidth}px`;

      // span列分の連続した空き位置のうち、最も高い位置（最小Y）に配置
      let targetCol = 0;
      let bestY = Infinity;
      for (let c = 0; c <= columns - span; c++) {
        let maxColH = 0;
        for (let k = 0; k < span; k++) {
          if (colHeights[c + k] > maxColH) {
            maxColH = colHeights[c + k];
          }
        }
        if (maxColH < bestY) {
          bestY = maxColH;
          targetCol = c;
        }
      }

      const x = targetCol * (colWidth + gap);
      const y = bestY;
      card.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      let cardHeight = card.offsetHeight;
      if (!isExpanded && work && work.width && work.height) {
        cardHeight = cardWidth * (work.height / work.width);
      }

      for (let k = 0; k < span; k++) {
        colHeights[targetCol + k] = y + cardHeight + gap;
      }

      if (work) {
        positions.set(work.id, { x, y, width: cardWidth, height: cardHeight });
      }
    });

    const maxHeight = Math.max(0, ...colHeights) - (cards.length > 0 ? gap : 0);
    masonryGrid.style.height = `${Math.max(120, Math.ceil(maxHeight))}px`;
    return positions;
  }

  // キーボード操作（展開中のみ Esc / 左右矢印）
  document.addEventListener("keydown", (e) => {
    if (!expandedWorkId) return;
    if (e.key === "Escape") toggleExpand(null);
    if (e.key === "ArrowLeft") stepExpanded(-1);
    if (e.key === "ArrowRight") stepExpanded(1);
  });

  // Contact Form（入力 → 確認画面 → 送信）
  if (contactForm) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      formError.hidden = true;
      if (confirmError) confirmError.hidden = true;

      const name = document.getElementById("senderName").value.trim();
      const email = document.getElementById("senderEmail").value.trim();
      const type = document.getElementById("inquiryType").value;
      const budget = document.getElementById("budgetRange").value;
      const deadline = document.getElementById("desiredDeadline").value.trim();
      const portfolioPublishEl = document.getElementById("portfolioPublish");
      const portfolioPublish = portfolioPublishEl ? portfolioPublishEl.value : "";
      const message = document.getElementById("messageBody").value.trim();

      if (!name || !email || !budget || !deadline || !portfolioPublish || !message) {
        formError.textContent = "必須項目（* マーク）をすべてご入力・ご選択ください。";
        formError.hidden = false;
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        formError.textContent = "メールアドレスの形式をご確認ください。";
        formError.hidden = false;
        return;
      }

      pendingSubmission = { name, email, type, budget, deadline, portfolioPublish, message };
      lastInquiryText = [
        `お名前: ${name}`,
        `メール: ${email}`,
        `種別: ${type}`,
        `ご予算: ${budget}`,
        `希望納期: ${deadline}`,
        `実績公開の可否: ${portfolioPublish}`,
        `内容:\n${message}`
      ].join("\n");

      if (formConfirm && formConfirmList && formInputs) {
        renderInquiryPreview(formConfirmList, pendingSubmission);
        formInputs.hidden = true;
        formSuccess.hidden = true;
        formConfirm.hidden = false;
      }
    });

    function renderInquiryPreview(container, data) {
      if (!container || !data) return;
      const rows = [
        ["お名前 / 貴社名", data.name],
        ["メールアドレス", data.email],
        ["ご依頼種別", data.type],
        ["ご予算目安", data.budget],
        ["ご希望納期", data.deadline],
        ["実績公開の可否", data.portfolioPublish],
        ["ご相談内容", data.message]
      ];
      container.innerHTML = "";
      rows.forEach(([label, val]) => {
        const item = document.createElement("div");
        item.className = "form-confirm-item";
        const dt = document.createElement("dt");
        dt.textContent = label;
        const dd = document.createElement("dd");
        dd.textContent = val;
        item.appendChild(dt);
        item.appendChild(dd);
        container.appendChild(item);
      });
    }

    if (backToEditBtn) {
      backToEditBtn.addEventListener("click", () => {
        if (confirmError) confirmError.hidden = true;
        if (formConfirm) formConfirm.hidden = true;
        if (formInputs) formInputs.hidden = false;
      });
    }

    if (confirmSendBtn) {
      confirmSendBtn.addEventListener("click", async () => {
        if (!pendingSubmission) return;
        if (confirmError) confirmError.hidden = true;

        if (config.contactFormEndpoint) {
          confirmSendBtn.disabled = true;
          confirmSendBtn.textContent = "送信中...";
          if (backToEditBtn) backToEditBtn.disabled = true;

          try {
            const res = await fetch(config.contactFormEndpoint, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Accept: "application/json"
              },
              body: JSON.stringify(pendingSubmission)
            });
            if (!res.ok) throw new Error("送信に失敗しました");
            const sentData = { ...pendingSubmission };
            contactForm.reset();
            pendingSubmission = null;
            if (formConfirm) formConfirm.hidden = true;
            showSuccess(
              "ご相談内容を送信しました。折り返しご連絡いたしますので、しばらくお待ちください。",
              sentData
            );
          } catch (err) {
            if (confirmError) {
              confirmError.textContent = "送信中にエラーが発生しました。時間をおいて再度お試しいただくか、SNSのDM等よりご連絡ください。";
              confirmError.hidden = false;
            }
          } finally {
            confirmSendBtn.disabled = false;
            confirmSendBtn.textContent = "この内容で送信する";
            if (backToEditBtn) backToEditBtn.disabled = false;
          }
          return;
        }

        const previewData = { ...pendingSubmission };
        if (formConfirm) formConfirm.hidden = true;
        showSuccess(
          "送信先（contactFormEndpoint）が未設定のため、メールは送信されていません。",
          previewData
        );
      });
    }

    function showSuccess(text, data) {
      formSuccessText.textContent = text;
      renderInquiryPreview(formSuccessPreview, data);
      formSuccess.hidden = false;
    }

    if (copyInquiryBtn) {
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
    }

    if (resetFormBtn) {
      resetFormBtn.addEventListener("click", () => {
        contactForm.reset();
        pendingSubmission = null;
        formSuccess.hidden = true;
        if (formConfirm) formConfirm.hidden = true;
        if (formInputs) formInputs.hidden = false;
      });
    }
  }

  // ページトップへ確実にスクロールする（stickyヘッダー対策）
  document.querySelectorAll('a[href="#top"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  // ウィンドウリサイズ対応
  if (masonryGrid) {
    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(() => scheduleLayout());
      observer.observe(masonryGrid);
    } else {
      window.addEventListener("resize", scheduleLayout);
    }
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
  if (masonryGrid) {
    renderFilters();
    renderWorks();
  }
})();
