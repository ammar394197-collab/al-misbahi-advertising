/* ==========================================================================
   Al Misbahi Advertising — Core Interaction & Localization Engine
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "alm_lang";
  let currentLang = localStorage.getItem(STORAGE_KEY) || "ar";
  if (currentLang !== "ar" && currentLang !== "en") currentLang = "ar";

  let activeFilter = "all";
  let activeServiceId = "identity";
  let modalIndex = -1;
  let lastFocusedEl = null;

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function getByPath(obj, path) {
    return path.split(".").reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : null), obj);
  }

  function buildWhatsAppUrl(message) {
    const number = (window.ALM_CONTACT && window.ALM_CONTACT.whatsappNumber) || "966500000000";
    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  }

  function getLang() {
    return currentLang;
  }

  function t(path) {
    const dict = window.ALM_I18N && window.ALM_I18N[currentLang];
    return dict ? getByPath(dict, path) || path : path;
  }

  /* ------------------------------------------------------------------------
     Apply Language (DOM text, attributes, direction, font, WhatsApp links)
     ------------------------------------------------------------------------ */
  function applyLanguage(lang) {
    currentLang = lang;
    localStorage.setItem(STORAGE_KEY, lang);

    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === "ar" ? "rtl" : "ltr";

    const dict = window.ALM_I18N[lang];
    const pageType = document.body.dataset.page || "home";

    // Title & meta description
    document.title = pageType === "quote" ? dict.meta.quoteTitle : dict.meta.homeTitle;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute("content", pageType === "quote" ? dict.meta.quoteDesc : dict.meta.homeDesc);
    }

    // Text content nodes
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const val = getByPath(dict, el.getAttribute("data-i18n"));
      if (val !== null) el.textContent = val;
    });

    // Placeholders
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const val = getByPath(dict, el.getAttribute("data-i18n-placeholder"));
      if (val !== null) el.setAttribute("placeholder", val);
    });

    // ARIA labels
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const val = getByPath(dict, el.getAttribute("data-i18n-aria"));
      if (val !== null) el.setAttribute("aria-label", val);
    });

    // Image alt attributes
    document.querySelectorAll("[data-i18n-alt]").forEach((el) => {
      const val = getByPath(dict, el.getAttribute("data-i18n-alt"));
      if (val !== null) el.setAttribute("alt", val);
    });

    // Contact city/hours dynamic fields
    document.querySelectorAll("[data-contact-city]").forEach((el) => {
      el.textContent = lang === "ar" ? window.ALM_CONTACT.cityAr : window.ALM_CONTACT.cityEn;
    });
    document.querySelectorAll("[data-contact-hours]").forEach((el) => {
      el.textContent = lang === "ar" ? window.ALM_CONTACT.hoursAr : window.ALM_CONTACT.hoursEn;
    });

    // WhatsApp links
    const waUrl = buildWhatsAppUrl(dict.whatsapp.defaultMsg);
    document.querySelectorAll("[data-whatsapp-link]").forEach((el) => {
      el.setAttribute("href", waUrl);
    });

    // Update lang toggle aria
    document.querySelectorAll("[data-lang-toggle]").forEach((btn) => {
      btn.setAttribute("aria-label", dict.nav.langAria);
      const label = btn.querySelector(".lang-label");
      if (label) label.textContent = dict.nav.langLabel;
    });

    // Re-render dynamic sections
    if (pageType === "home") {
      renderServices();
      renderPortfolioFilters();
      renderPortfolioGrid();
      if (modalIndex >= 0) updateModalContent(modalIndex);
    }

    // Dispatch custom event so quote.js can re-sync labels/errors
    document.dispatchEvent(new CustomEvent("alm:langchange", { detail: { lang } }));
  }

  /* ------------------------------------------------------------------------
     Header Scroll State & Mobile Drawer
     ------------------------------------------------------------------------ */
  function initHeader() {
    const header = document.getElementById("siteHeader");
    const menuToggle = document.getElementById("menuToggle");
    const drawer = document.getElementById("mobileDrawer");

    if (header && !header.classList.contains("is-solid")) {
      const onScroll = () => {
        header.classList.toggle("is-scrolled", window.scrollY > 36);
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    } else if (header) {
      const onScroll = () => {
        header.classList.toggle("is-scrolled", window.scrollY > 24);
      };
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    if (menuToggle && drawer) {
      const closeDrawer = () => {
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", t("nav.menuOpen"));
        drawer.classList.remove("is-open");
        drawer.setAttribute("aria-hidden", "true");
        if (header) header.classList.remove("is-drawer-open");
        document.body.style.overflow = "";
      };

      const toggleDrawer = () => {
        const isOpen = drawer.classList.toggle("is-open");
        menuToggle.setAttribute("aria-expanded", String(isOpen));
        menuToggle.setAttribute("aria-label", isOpen ? t("nav.menuClose") : t("nav.menuOpen"));
        drawer.setAttribute("aria-hidden", String(!isOpen));
        if (header) header.classList.toggle("is-drawer-open", isOpen);
        document.body.style.overflow = isOpen ? "hidden" : "";
      };

      drawer.setAttribute("aria-hidden", "true");
      menuToggle.addEventListener("click", toggleDrawer);

      drawer.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", closeDrawer);
      });

      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && drawer.classList.contains("is-open")) {
          closeDrawer();
          menuToggle.focus();
        }
      });

      window.addEventListener("resize", () => {
        if (window.innerWidth > 960 && drawer.classList.contains("is-open")) {
          closeDrawer();
        }
      });
    }

    // Active section scroll spy on home page
    const sections = document.querySelectorAll("main section[id]");
    const navLinks = document.querySelectorAll(".primary-nav .nav-link[data-spy]");
    if (sections.length && navLinks.length && "IntersectionObserver" in window) {
      const spyObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = entry.target.getAttribute("id");
              navLinks.forEach((link) => {
                link.classList.toggle("is-active", link.getAttribute("data-spy") === id);
              });
            }
          });
        },
        { rootMargin: "-40% 0px -50% 0px", threshold: 0 }
      );
      sections.forEach((sec) => spyObserver.observe(sec));
    }
  }

  /* ------------------------------------------------------------------------
     Services Interactive Index
     ------------------------------------------------------------------------ */
  function renderServices() {
    const listEl = document.getElementById("servicesList");
    const previewFrame = document.getElementById("servicePreviewFrame");
    const previewTitle = document.getElementById("servicePreviewTitle");
    if (!listEl) return;

    const services = window.ALM_SERVICES_DATA || [];

    // Ensure preview images exist once
    if (previewFrame && previewFrame.children.length === 0) {
      services.forEach((svc) => {
        const img = document.createElement("img");
        img.src = svc.image;
        img.alt = svc.title[currentLang];
        img.dataset.serviceImg = svc.id;
        img.loading = "lazy";
        previewFrame.appendChild(img);
      });
    }

    listEl.innerHTML = services
      .map((svc) => {
        const isActive = svc.id === activeServiceId;
        const tagsHtml = svc.tags[currentLang]
          .map((tag) => `<span class="service-tag">${tag}</span>`)
          .join("");
        return `
          <article class="service-row ${isActive ? "is-active" : ""}" data-service-id="${svc.id}">
            <button
              type="button"
              class="service-trigger"
              aria-expanded="${isActive ? "true" : "false"}"
              aria-controls="service-panel-${svc.id}"
              id="service-btn-${svc.id}"
            >
              <span class="service-num">${svc.num}</span>
              <span class="service-main">
                <span class="service-name">${svc.title[currentLang]}</span>
                <span class="service-summary">${svc.summary[currentLang]}</span>
              </span>
              <span class="service-icon-toggle" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
              </span>
            </button>
            <div class="service-details" id="service-panel-${svc.id}" role="region" aria-labelledby="service-btn-${svc.id}">
              <div class="service-details-inner">
                <div class="service-mobile-img">
                  <img src="${svc.image}" alt="${svc.title[currentLang]}" loading="lazy" />
                </div>
                <div class="service-meta-wrap">
                  <div class="service-tags">${tagsHtml}</div>
                  <a href="quote.html?service=${encodeURIComponent(svc.id)}" class="service-request-link">
                    <span>${t("services.requestCta")}</span>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                      <polyline points="12 5 19 12 12 19"></polyline>
                    </svg>
                  </a>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    // Bind interactive selection
    listEl.querySelectorAll(".service-row").forEach((row) => {
      const id = row.dataset.serviceId;
      const btn = row.querySelector(".service-trigger");

      const activate = () => {
        activeServiceId = id;
        listEl.querySelectorAll(".service-row").forEach((r) => {
          const active = r.dataset.serviceId === id;
          r.classList.toggle("is-active", active);
          const trigger = r.querySelector(".service-trigger");
          if (trigger) trigger.setAttribute("aria-expanded", String(active));
        });
        syncServicePreview(id);
      };

      btn.addEventListener("click", activate);
      row.addEventListener("mouseenter", () => {
        if (window.innerWidth > 1120) {
          syncServicePreview(id);
        }
      });
    });

    syncServicePreview(activeServiceId);
  }

  function syncServicePreview(id) {
    const previewFrame = document.getElementById("servicePreviewFrame");
    const previewTitle = document.getElementById("servicePreviewTitle");
    if (!previewFrame) return;

    const svc = (window.ALM_SERVICES_DATA || []).find((s) => s.id === id);
    if (!svc) return;

    previewFrame.querySelectorAll("img").forEach((img) => {
      const match = img.dataset.serviceImg === id;
      img.classList.toggle("is-visible", match);
      if (match) img.alt = svc.title[currentLang];
    });

    if (previewTitle) previewTitle.textContent = svc.title[currentLang];
  }

  /* ------------------------------------------------------------------------
     Portfolio Filters & Grid
     ------------------------------------------------------------------------ */
  function renderPortfolioFilters() {
    const filterBar = document.getElementById("portfolioFilters");
    if (!filterBar) return;

    const items = window.ALM_PORTFOLIO_DATA || [];
    const keys = ["all", "identity", "print", "billboards", "banners", "ads"];

    filterBar.innerHTML = keys
      .map((key) => {
        const count = key === "all" ? items.length : items.filter((it) => it.category === key).length;
        const active = activeFilter === key;
        return `
          <button
            type="button"
            class="filter-btn ${active ? "is-active" : ""}"
            data-filter="${key}"
            aria-pressed="${active ? "true" : "false"}"
          >
            <span>${t("portfolio.filters." + key)}</span>
            <span class="filter-count">${count}</span>
          </button>
        `;
      })
      .join("");

    filterBar.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.dataset.filter;
        filterBar.querySelectorAll(".filter-btn").forEach((b) => {
          const isAct = b.dataset.filter === activeFilter;
          b.classList.toggle("is-active", isAct);
          b.setAttribute("aria-pressed", String(isAct));
        });
        applyPortfolioFilter();
      });
    });
  }

  function renderPortfolioGrid() {
    const grid = document.getElementById("portfolioGrid");
    if (!grid) return;

    const items = window.ALM_PORTFOLIO_DATA || [];
    grid.innerHTML = items
      .map((item, idx) => {
        const hidden = activeFilter !== "all" && item.category !== activeFilter;
        return `
          <button
            type="button"
            class="work-card ${hidden ? "is-hidden" : ""}"
            data-category="${item.category}"
            data-index="${idx}"
            id="${item.id}"
            aria-label="${item.title[currentLang]} — ${t("portfolio.viewDetails")}"
          >
            <div class="work-media">
              <img src="${item.image}" alt="${item.title[currentLang]}" loading="lazy" />
              <div class="work-overlay" aria-hidden="true">
                <span class="work-overlay-label">${t("portfolio.viewDetails")}</span>
                <span class="work-overlay-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="7" y1="17" x2="17" y2="7"></line>
                    <polyline points="7 7 17 7 17 17"></polyline>
                  </svg>
                </span>
              </div>
            </div>
            <div class="work-meta">
              <span class="work-category">${item.categoryLabel[currentLang]}</span>
              <span class="work-year">${item.year}</span>
            </div>
            <h3 class="work-title">${item.title[currentLang]}</h3>
            <p class="work-client">${item.client[currentLang]}</p>
          </button>
        `;
      })
      .join("");

    grid.querySelectorAll(".work-card").forEach((card) => {
      card.addEventListener("click", () => {
        const idx = parseInt(card.dataset.index, 10);
        openModal(idx, card);
      });
    });
  }

  function applyPortfolioFilter() {
    const grid = document.getElementById("portfolioGrid");
    if (!grid) return;

    let delayIdx = 0;
    grid.querySelectorAll(".work-card").forEach((card) => {
      const match = activeFilter === "all" || card.dataset.category === activeFilter;
      card.classList.remove("is-filtering-in");
      if (match) {
        card.classList.remove("is-hidden");
        // trigger reflow for staggered entrance
        void card.offsetWidth;
        card.style.animationDelay = `${Math.min(delayIdx * 55, 220)}ms`;
        card.classList.add("is-filtering-in");
        delayIdx++;
      } else {
        card.classList.add("is-hidden");
      }
    });
  }

  /* ------------------------------------------------------------------------
     Portfolio Lightbox Modal
     ------------------------------------------------------------------------ */
  function getVisibleIndices() {
    const items = window.ALM_PORTFOLIO_DATA || [];
    return items
      .map((item, idx) => (activeFilter === "all" || item.category === activeFilter ? idx : -1))
      .filter((i) => i !== -1);
  }

  function openModal(index, triggerEl) {
    const backdrop = document.getElementById("projectModal");
    if (!backdrop) return;
    lastFocusedEl = triggerEl || document.activeElement;
    modalIndex = index;
    updateModalContent(index);
    backdrop.classList.add("is-open");
    backdrop.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    const closeBtn = backdrop.querySelector(".modal-close");
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    const backdrop = document.getElementById("projectModal");
    if (!backdrop || !backdrop.classList.contains("is-open")) return;
    backdrop.classList.remove("is-open");
    backdrop.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    modalIndex = -1;
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }

  function stepModal(delta) {
    const visible = getVisibleIndices();
    if (visible.length <= 1) return;
    const pos = visible.indexOf(modalIndex);
    const nextPos = (pos + delta + visible.length) % visible.length;
    modalIndex = visible[nextPos];
    updateModalContent(modalIndex);
  }

  function updateModalContent(index) {
    const item = (window.ALM_PORTFOLIO_DATA || [])[index];
    if (!item) return;

    const img = document.getElementById("modalImg");
    const cat = document.getElementById("modalCategory");
    const title = document.getElementById("modalTitle");
    const desc = document.getElementById("modalDesc");
    const client = document.getElementById("modalClient");
    const year = document.getElementById("modalYear");
    const deliverables = document.getElementById("modalDeliverables");
    const catSpec = document.getElementById("modalCatSpec");
    const quoteBtn = document.getElementById("modalQuoteBtn");
    const waBtn = document.getElementById("modalWhatsAppBtn");

    if (img) {
      img.src = item.image;
      img.alt = item.title[currentLang];
    }
    if (cat) cat.textContent = item.categoryLabel[currentLang];
    if (title) title.textContent = item.title[currentLang];
    if (desc) desc.textContent = item.description[currentLang];
    if (client) client.textContent = item.client[currentLang];
    if (year) year.textContent = item.year;
    if (deliverables) deliverables.textContent = item.deliverables[currentLang];
    if (catSpec) catSpec.textContent = item.categoryLabel[currentLang];
    if (quoteBtn) quoteBtn.setAttribute("href", `quote.html?service=${encodeURIComponent(item.category)}`);
    if (waBtn) {
      const msg =
        currentLang === "ar"
          ? `السلام عليكم، أعجبني مشروع "${item.title.ar}" وأرغب في طلب عمل مشابه من المصباحي للدعاية والإعلان.`
          : `Hello, I liked the "${item.title.en}" project and would like to inquire about a similar service from Al Misbahi Advertising.`;
      waBtn.setAttribute("href", buildWhatsAppUrl(msg));
    }

    const visible = getVisibleIndices();
    const prevBtn = document.getElementById("modalPrev");
    const nextBtn = document.getElementById("modalNext");
    if (prevBtn && nextBtn) {
      const showNav = visible.length > 1;
      prevBtn.style.display = showNav ? "flex" : "none";
      nextBtn.style.display = showNav ? "flex" : "none";
    }
  }

  function initModal() {
    const backdrop = document.getElementById("projectModal");
    if (!backdrop) return;

    const closeBtn = backdrop.querySelector(".modal-close");
    const prevBtn = document.getElementById("modalPrev");
    const nextBtn = document.getElementById("modalNext");

    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    if (prevBtn) prevBtn.addEventListener("click", () => stepModal(-1));
    if (nextBtn) nextBtn.addEventListener("click", () => stepModal(1));

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal();
    });

    document.addEventListener("keydown", (e) => {
      if (!backdrop.classList.contains("is-open")) return;
      if (e.key === "Escape") closeModal();
      if (e.key === "ArrowRight") stepModal(currentLang === "ar" ? -1 : 1);
      if (e.key === "ArrowLeft") stepModal(currentLang === "ar" ? 1 : -1);
    });
  }

  /* ------------------------------------------------------------------------
     Scroll Reveal Animations
     ------------------------------------------------------------------------ */
  function initReveals() {
    const els = document.querySelectorAll(".reveal");
    if (!els.length) return;

    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    els.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------------------
     FAQ Accordion (used on quote.html)
     ------------------------------------------------------------------------ */
  function initFaq() {
    const items = document.querySelectorAll(".faq-item");
    if (!items.length) return;

    items.forEach((item) => {
      const btn = item.querySelector(".faq-trigger");
      if (!btn) return;
      btn.addEventListener("click", () => {
        const isOpen = item.classList.contains("is-open");
        items.forEach((other) => {
          other.classList.remove("is-open");
          const otherBtn = other.querySelector(".faq-trigger");
          if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
        });
        if (!isOpen) {
          item.classList.add("is-open");
          btn.setAttribute("aria-expanded", "true");
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     Public API & Boot
     ------------------------------------------------------------------------ */
  window.ALM_APP = {
    getLang,
    t,
    buildWhatsAppUrl,
    applyLanguage
  };

  document.addEventListener("DOMContentLoaded", () => {
    // Bind language switchers
    document.querySelectorAll("[data-lang-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyLanguage(currentLang === "ar" ? "en" : "ar");
      });
    });

    initHeader();
    initModal();
    initFaq();
    applyLanguage(currentLang);
    initReveals();
  });
})();
