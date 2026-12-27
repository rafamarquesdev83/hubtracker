// Tracker & Grand Vitara Hub - Controlador Clean & Simulador Visual (Estilo TopoAK)

document.addEventListener("DOMContentLoaded", () => {
  // Estado Global da Aplicação
  const state = {
    currentView: "home", // 'home', 'parts', 'lift', 'stores', 'specs', 'community'
    searchQuery: "",
    selectedSystem: "all",
    showOnlyFavorites: false,
    favorites: JSON.parse(localStorage.getItem("tracker_gv_favorites") || "[]"),
    userContributedParts: JSON.parse(localStorage.getItem("tracker_gv_user_parts") || "[]"),
    activePartModal: null
  };

  // Referências DOM - Vistas e Navegação
  const viewPanels = document.querySelectorAll(".view-panel");
  const navLinks = document.querySelectorAll(".nav-link");
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const mobileMenuPanel = document.getElementById("mobile-menu-panel");
  const navFavBadge = document.getElementById("nav-fav-badge");

  // Referências DOM - Catálogo Clean
  const cleanSearchInput = document.getElementById("clean-search-input");
  const cleanPartsGrid = document.getElementById("clean-parts-grid");
  const cleanPartsCounter = document.getElementById("clean-parts-counter");
  const pillFilters = document.querySelectorAll(".pill-filter");
  const cleanFavToggle = document.getElementById("clean-fav-toggle");
  const homeFeaturedParts = document.getElementById("home-featured-parts");

  // Referências DOM - Modais
  const cleanPartModal = document.getElementById("clean-part-modal");
  const cleanPartModalContent = document.getElementById("clean-part-modal-content");
  const cleanSuggestModal = document.getElementById("clean-suggest-modal");
  const topbarSuggestBtn = document.getElementById("topbar-suggest-btn");
  const closeCleanSuggestModal = document.getElementById("close-clean-suggest-modal");
  const cleanSuggestForm = document.getElementById("clean-suggest-form");

  // Atalhos
  const quickSearchNavBtn = document.getElementById("quick-search-nav-btn");
  const quickFavoritesNavBtn = document.getElementById("quick-favorites-nav-btn");
  const printSheetNavBtn = document.getElementById("print-sheet-nav-btn");

  // Hero Switcher
  const heroBgContainer = document.getElementById("hero-bg-container");
  const heroSwitchTracker = document.getElementById("hero-switch-tracker");
  const heroSwitchGv = document.getElementById("hero-switch-gv");

  // Todas as peças
  function getAllParts() {
    return [...(window.PARTS_DATA || []), ...state.userContributedParts];
  }

  // Inicialização
  function init() {
    setupNavigation();
    setupHeroSwitcher();
    setupCatalogSearchAndFilters();
    setupModals();
    setupSimulatorShortcut();
    updateFavoritesBadge();

    // Renderizações
    renderHomeFeatured();
    renderCleanParts();
    renderGuides();
    renderStores();
    renderSpecs();
    renderCommunity();

    // Suporte a hash da URL (#specs, #parts, etc.)
    const hash = window.location.hash.replace("#", "");
    if (hash && ["home", "parts", "lift", "stores", "specs", "community"].includes(hash)) {
      navigateTo(hash);
    } else {
      navigateTo("home");
    }

    lucide.createIcons();
  }

  // 1. Navegação Multi-View Limpa (Separação por Assunto)
  function setupNavigation() {
    window.appNavigate = (targetView) => {
      navigateTo(targetView);
    };

    navLinks.forEach((link) => {
      link.addEventListener("click", (e) => {
        const view = link.dataset.view;
        if (view) {
          e.preventDefault();
          navigateTo(view);
          if (mobileMenuPanel) mobileMenuPanel.classList.add("hidden");
        }
      });
    });

    mobileMenuBtn?.addEventListener("click", () => {
      mobileMenuPanel?.classList.toggle("hidden");
    });

    quickSearchNavBtn?.addEventListener("click", () => {
      navigateTo("parts");
      setTimeout(() => cleanSearchInput?.focus(), 200);
    });

    quickFavoritesNavBtn?.addEventListener("click", () => {
      navigateTo("parts");
      state.showOnlyFavorites = true;
      updateFavToggleBtnStyle();
      renderCleanParts();
    });

    printSheetNavBtn?.addEventListener("click", () => {
      window.print();
    });
  }

  function navigateTo(viewId) {
    state.currentView = viewId;
    window.location.hash = viewId;

    viewPanels.forEach((panel) => {
      if (panel.id === `view-${viewId}`) {
        panel.classList.remove("hidden");
        panel.classList.add("tab-pane");
      } else {
        panel.classList.add("hidden");
      }
    });

    navLinks.forEach((link) => {
      if (link.dataset.view === viewId) {
        link.classList.add("text-slate-950", "font-black");
        link.classList.remove("text-slate-600", "font-medium");
      } else {
        link.classList.remove("text-slate-950", "font-black");
        link.classList.add("text-slate-600", "font-medium");
      }
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
    lucide.createIcons();
  }

  // 2. Alternador de Viatura no Hero
  function setupHeroSwitcher() {
    heroSwitchTracker?.addEventListener("click", () => {
      if (heroBgContainer) {
        heroBgContainer.style.backgroundImage = "url('assets/tracker-action.jpg')";
        heroBgContainer.style.backgroundPosition = "center center";
      }
      heroSwitchTracker.classList.add("bg-white/30", "text-white", "font-bold");
      heroSwitchGv.classList.remove("bg-white/30", "text-white", "font-bold");
      heroSwitchGv.classList.add("text-slate-300");
    });

    heroSwitchGv?.addEventListener("click", () => {
      if (heroBgContainer) {
        heroBgContainer.style.backgroundImage = "url('assets/grand-vitara-studio.jpg')";
        heroBgContainer.style.backgroundPosition = "center right";
      }
      heroSwitchGv.classList.add("bg-white/30", "text-white", "font-bold");
      heroSwitchTracker.classList.remove("bg-white/30", "text-white", "font-bold");
      heroSwitchTracker.classList.add("text-slate-300");
    });
  }

  // ==================== 3. SIMULADOR (js/simulador3d.js) ====================
  // Aqui fica só o atalho do simulador para as peças de suspensão no catálogo
  function setupSimulatorShortcut() {
    document.getElementById("sim-recipe-jump-btn")?.addEventListener("click", () => {
      navigateTo("parts");
      pillFilters.forEach((p) => {
        if (p.dataset.filterSystem === "suspensao") p.click();
      });
    });
  }

  // 4. Catálogo Clean: Busca e Filtros
  function setupCatalogSearchAndFilters() {
    cleanSearchInput?.addEventListener("input", (e) => {
      state.searchQuery = e.target.value.toLowerCase().trim();
      renderCleanParts();
    });

    pillFilters.forEach((btn) => {
      btn.addEventListener("click", () => {
        pillFilters.forEach((b) => {
          b.classList.remove("bg-slate-950", "text-white", "font-bold");
          b.classList.add("bg-slate-100", "text-slate-700");
        });
        btn.classList.remove("bg-slate-100", "text-slate-700");
        btn.classList.add("bg-slate-950", "text-white", "font-bold");

        state.selectedSystem = btn.dataset.filterSystem || "all";
        renderCleanParts();
      });
    });

    cleanFavToggle?.addEventListener("click", () => {
      state.showOnlyFavorites = !state.showOnlyFavorites;
      updateFavToggleBtnStyle();
      renderCleanParts();
    });
  }

  function updateFavToggleBtnStyle() {
    if (!cleanFavToggle) return;
    if (state.showOnlyFavorites) {
      cleanFavToggle.classList.add("bg-red-50", "border-red-400", "text-red-600");
      cleanFavToggle.classList.remove("border-slate-200", "text-slate-700");
    } else {
      cleanFavToggle.classList.remove("bg-red-50", "border-red-400", "text-red-600");
      cleanFavToggle.classList.add("border-slate-200", "text-slate-700");
    }
  }

  function renderCleanParts() {
    if (!cleanPartsGrid) return;

    const allParts = getAllParts();
    const query = state.searchQuery;

    const filtered = allParts.filter((part) => {
      if (state.selectedSystem !== "all" && part.system !== state.selectedSystem) {
        return false;
      }
      if (state.showOnlyFavorites && !state.favorites.includes(part.id)) {
        return false;
      }
      if (query) {
        const pool = [
          part.name,
          part.originalCode,
          part.category,
          part.description,
          ...part.compatibles.map((c) => `${c.name} ${c.code} ${c.notes}`)
        ].join(" ").toLowerCase();
        return pool.includes(query);
      }
      return true;
    });

    if (cleanPartsCounter) {
      cleanPartsCounter.textContent = `${filtered.length} peça${filtered.length === 1 ? "" : "s"} encontrada${filtered.length === 1 ? "" : "s"}`;
    }

    if (filtered.length === 0) {
      cleanPartsGrid.innerHTML = `
        <div class="col-span-full py-16 text-center clean-card p-8">
          <i data-lucide="search-x" class="w-12 h-12 text-slate-300 mx-auto mb-3"></i>
          <h3 class="text-base font-bold text-slate-800">Nenhuma peça encontrada para esta busca</h3>
          <p class="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            Tente buscar com termos genéricos como "bomba", "corrente", "freio" ou limpe os filtros.
          </p>
          <button id="clean-reset-btn" class="mt-4 px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800 transition">
            Limpar Busca
          </button>
        </div>
      `;
      document.getElementById("clean-reset-btn")?.addEventListener("click", () => {
        if (cleanSearchInput) cleanSearchInput.value = "";
        state.searchQuery = "";
        state.selectedSystem = "all";
        state.showOnlyFavorites = false;
        pillFilters[0]?.click();
        updateFavToggleBtnStyle();
        renderCleanParts();
      });
      lucide.createIcons();
      return;
    }

    cleanPartsGrid.innerHTML = filtered
      .map((part) => {
        const isFav = state.favorites.includes(part.id);
        const bestAlt = part.compatibles[0] || {};

        let badgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
        if (bestAlt.level === "adaptacao-leve") badgeClass = "bg-amber-50 text-amber-700 border-amber-200";
        if (bestAlt.level === "adaptacao-media") badgeClass = "bg-orange-50 text-orange-700 border-orange-200";

        return `
          <div class="clean-card p-6 flex flex-col justify-between group">
            <div>
              <div class="flex items-center justify-between gap-2 mb-3">
                <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  ${part.category}
                </span>

                <button class="clean-fav-btn p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-red-500 transition ${isFav ? "text-red-500" : ""}"
                        data-part-id="${part.id}" title="${isFav ? "Remover dos favoritos" : "Salvar peça"}">
                  <i data-lucide="heart" class="w-4 h-4 ${isFav ? "fill-red-500 text-red-500" : ""}"></i>
                </button>
              </div>

              <h3 class="text-base font-bold text-slate-900 group-hover:text-amber-600 transition leading-snug mb-2">
                ${part.name}
              </h3>

              <div class="text-[11px] text-slate-400 mb-4">
                <span>Cód. Original: </span>
                <span class="code-tag font-semibold text-slate-700 select-all">${part.originalCode}</span>
              </div>

              <div class="bg-slate-50 border border-slate-200 rounded-xl p-3.5 mb-4">
                <div class="flex items-center justify-between gap-2 mb-1">
                  <span class="text-[11px] font-bold text-slate-500">Alternativa Nacional:</span>
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded-full border ${badgeClass}">
                    ${bestAlt.levelLabel || "Compatível"}
                  </span>
                </div>

                <p class="text-xs font-bold text-slate-900 leading-snug">
                  ${bestAlt.name}
                </p>
                <p class="code-tag text-[11px] text-slate-500 mt-0.5">
                  Cód: ${bestAlt.code}
                </p>
                <div class="mt-2 pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs font-semibold">
                  <span class="text-slate-500">Preço Estimado:</span>
                  <span class="text-emerald-600 font-bold">${bestAlt.priceRange}</span>
                </div>
              </div>
            </div>

            <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
              <span class="text-emerald-700 font-semibold flex items-center gap-1 text-[11px]">
                <i data-lucide="check" class="w-3.5 h-3.5"></i>
                ${part.savings || "Alta economia"}
              </span>

              <button class="clean-detail-btn px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg transition"
                      data-part-id="${part.id}">
                Ver Detalhes
              </button>
            </div>
          </div>
        `;
      })
      .join("");

    document.querySelectorAll(".clean-fav-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFavorite(btn.dataset.partId);
      });
    });

    document.querySelectorAll(".clean-detail-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        openPartDetailModal(btn.dataset.partId);
      });
    });

    lucide.createIcons();
  }

  // 5. Peças em Destaque na Home
  function renderHomeFeatured() {
    if (!homeFeaturedParts) return;

    const featuredIds = ["eng-001", "susp-001", "eng-002", "susp-003"];
    const allParts = getAllParts();
    const featuredList = allParts.filter((p) => featuredIds.includes(p.id));

    homeFeaturedParts.innerHTML = featuredList
      .map((part) => {
        const alt = part.compatibles[0] || {};
        return `
          <div class="clean-card p-5 flex flex-col justify-between group cursor-pointer hover:border-slate-400" onclick="window.openCleanPart('${part.id}')">
            <div>
              <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                ${part.category}
              </span>
              <h4 class="text-sm font-bold text-slate-900 group-hover:text-amber-600 transition mb-2">
                ${part.name}
              </h4>
              <p class="text-xs text-amber-700 font-bold mb-1">
                ${alt.name}
              </p>
              <p class="text-[11px] text-slate-400 line-clamp-2">
                ${part.description}
              </p>
            </div>

            <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span class="text-emerald-600 font-bold">${alt.priceRange}</span>
              <span class="text-slate-400 group-hover:text-slate-900 font-bold flex items-center gap-1">
                Ver <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
              </span>
            </div>
          </div>
        `;
      })
      .join("");

    window.openCleanPart = (id) => openPartDetailModal(id);
    lucide.createIcons();
  }

  // 6. Favoritos
  function toggleFavorite(partId) {
    const idx = state.favorites.indexOf(partId);
    if (idx > -1) {
      state.favorites.splice(idx, 1);
    } else {
      state.favorites.push(partId);
    }
    localStorage.setItem("tracker_gv_favorites", JSON.stringify(state.favorites));
    updateFavoritesBadge();
    renderCleanParts();
  }

  function updateFavoritesBadge() {
    if (navFavBadge) {
      navFavBadge.textContent = state.favorites.length;
      navFavBadge.style.display = state.favorites.length > 0 ? "flex" : "none";
    }
  }

  // 7. Modal de Detalhes da Peça
  function openPartDetailModal(partId) {
    const allParts = getAllParts();
    const part = allParts.find((p) => p.id === partId);
    if (!part || !cleanPartModalContent) return;

    state.activePartModal = part;

    cleanPartModalContent.innerHTML = `
      <div>
        <div class="flex items-start justify-between gap-4 mb-4 pb-4 border-b border-slate-100">
          <div>
            <span class="text-xs font-bold text-amber-600 uppercase tracking-wider block mb-1">
              ${part.category} • Mecânica J20A
            </span>
            <h2 class="text-2xl font-black text-slate-900">${part.name}</h2>
          </div>
          <button id="close-modal-x" class="p-2 text-slate-400 hover:text-slate-900 rounded-full hover:bg-slate-100 transition">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>
        </div>

        <p class="text-xs text-slate-600 leading-relaxed mb-6">
          ${part.description}
        </p>

        <div class="grid grid-cols-2 gap-3 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-200">
          <div>
            <span class="text-[11px] font-semibold text-slate-500 block">Código Original Suzuki/GM:</span>
            <strong class="code-tag text-xs text-slate-900 select-all block mt-0.5">${part.originalCode}</strong>
          </div>
          <div>
            <span class="text-[11px] font-semibold text-slate-500 block">Economia Estimada:</span>
            <strong class="text-xs text-emerald-600 font-bold block mt-0.5">${part.savings}</strong>
          </div>
        </div>

        <h4 class="text-xs font-black uppercase tracking-wider text-slate-900 mb-3">
          Alternativas Compatíveis Recomendadas (${part.compatibles.length})
        </h4>

        <div class="space-y-3 mb-6">
          ${part.compatibles
            .map(
              (c, i) => `
              <div class="p-4 rounded-xl border border-slate-200 bg-white">
                <div class="flex items-center justify-between gap-2 mb-1.5">
                  <h5 class="text-sm font-bold text-slate-900">${i + 1}. ${c.name}</h5>
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    ${c.levelLabel}
                  </span>
                </div>
                <div class="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span>Código: <strong class="code-tag text-slate-800">${c.code}</strong></span>
                  <span class="text-emerald-600 font-bold">${c.priceRange}</span>
                </div>
                <p class="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                  <strong class="text-slate-900">Observação:</strong> ${c.notes}
                </p>
              </div>
            `
            )
            .join("")}
        </div>

        <div class="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
          <span class="text-[11px] text-slate-400">Compatível com Tracker e Grand Vitara</span>
          <a href="https://lista.mercadolivre.com.br/${encodeURIComponent(part.compatibles[0]?.name || part.name)}" target="_blank" rel="noopener noreferrer"
             class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-xs transition flex items-center gap-1.5 shadow-sm">
            <span>Buscar no Mercado Livre</span>
            <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
          </a>
        </div>
      </div>
    `;

    document.getElementById("close-modal-x")?.addEventListener("click", closePartDetailModal);

    cleanPartModal?.classList.remove("hidden");
    cleanPartModal?.classList.add("flex");
    lucide.createIcons();
  }

  function closePartDetailModal() {
    cleanPartModal?.classList.add("hidden");
    cleanPartModal?.classList.remove("flex");
    state.activePartModal = null;
  }

  // 8. Modal de Sugerir Peça
  function setupModals() {
    topbarSuggestBtn?.addEventListener("click", () => {
      cleanSuggestModal?.classList.remove("hidden");
      cleanSuggestModal?.classList.add("flex");
    });

    closeCleanSuggestModal?.addEventListener("click", () => {
      cleanSuggestModal?.classList.add("hidden");
      cleanSuggestModal?.classList.remove("flex");
    });

    cleanSuggestModal?.addEventListener("click", (e) => {
      if (e.target === cleanSuggestModal) {
        cleanSuggestModal.classList.add("hidden");
        cleanSuggestModal.classList.remove("flex");
      }
    });

    cleanPartModal?.addEventListener("click", (e) => {
      if (e.target === cleanPartModal) closePartDetailModal();
    });

    cleanSuggestForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      handlePartSuggestion();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closePartDetailModal();
        cleanSuggestModal?.classList.add("hidden");
        cleanSuggestModal?.classList.remove("flex");
      }
    });
  }

  function handlePartSuggestion() {
    const name = document.getElementById("cs-name")?.value.trim();
    const system = document.getElementById("cs-system")?.value;
    const originalCode = document.getElementById("cs-original-code")?.value.trim();
    const compName = document.getElementById("cs-comp-name")?.value.trim();
    const compCode = document.getElementById("cs-comp-code")?.value.trim();
    const compLevel = document.getElementById("cs-comp-level")?.value;
    const price = document.getElementById("cs-price")?.value.trim();
    const notes = document.getElementById("cs-notes")?.value.trim();

    if (!name || !compName || !compCode) {
      alert("Preencha o nome da peça, doador e código!");
      return;
    }

    const levelLabels = {
      "plug-and-play": "Plug & Play",
      "adaptacao-leve": "Adaptação Leve",
      "adaptacao-media": "Adaptação Média"
    };

    const newPart = {
      id: `usr-${Date.now()}`,
      name,
      system: system || "motor",
      category: "Colaboração",
      originalCode: originalCode || "Não informado",
      compatibles: [
        {
          name: compName,
          code: compCode,
          level: compLevel || "plug-and-play",
          levelLabel: levelLabels[compLevel] || "Compatível",
          priceRange: price || "Consulte",
          notes: notes || "Contribuição de membro da comunidade."
        }
      ],
      description: `Peça indicada pela comunidade: ${notes}`,
      savings: "Alternativa Testada"
    };

    state.userContributedParts.push(newPart);
    localStorage.setItem("tracker_gv_user_parts", JSON.stringify(state.userContributedParts));

    cleanSuggestForm.reset();
    cleanSuggestModal?.classList.add("hidden");
    cleanSuggestModal?.classList.remove("flex");

    renderCleanParts();
    navigateTo("parts");
    alert("Obrigado pela contribuição! A peça foi salva no seu catálogo local.");
  }

  // 9. Guias de Modificações
  function renderGuides() {
    const list = document.getElementById("clean-guides-list");
    if (!list) return;

    list.innerHTML = (window.GUIDES_DATA || [])
      .map((g) => `
        <div class="clean-card p-6 sm:p-8 bg-white">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
            <span class="text-xs font-black uppercase text-amber-600 bg-amber-50 px-3 py-1 rounded-full">
              ${g.tag}
            </span>
            <div class="flex items-center gap-4 text-xs text-slate-500 font-medium">
              <span>Leitura: ${g.readTime}</span>
              <span>Dificuldade: <strong class="text-slate-800">${g.difficulty}</strong></span>
              <span>Custo: <strong class="text-emerald-700">${g.costEstimate}</strong></span>
            </div>
          </div>

          <h3 class="text-xl sm:text-2xl font-black text-slate-900 mb-2">${g.title}</h3>
          <p class="text-xs sm:text-sm text-slate-600 leading-relaxed mb-6">${g.summary}</p>

          <div class="space-y-4 mb-6">
            ${g.steps
              .map(
                (step) => `
                <div class="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <h4 class="text-sm font-bold text-slate-900 mb-1 flex items-center gap-2">
                    <i data-lucide="check-circle" class="w-4 h-4 text-emerald-600"></i>
                    ${step.title}
                  </h4>
                  <p class="text-xs text-slate-600 mb-2">${step.description}</p>
                  <ul class="list-disc list-inside text-xs text-slate-500 space-y-1 pl-2">
                    ${step.details.map((d) => `<li>${d}</li>`).join("")}
                  </ul>
                </div>
              `
              )
              .join("")}
          </div>

          <div class="bg-amber-50/60 border border-amber-200 rounded-xl p-4">
            <h5 class="text-xs font-black uppercase tracking-wider text-amber-900 mb-2">
              Checklist de Peças & Ferramentas:
            </h5>
            <ul class="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-700">
              ${g.checklist.map((item) => `<li class="flex items-center gap-2"><span class="w-1.5 h-1.5 rounded-full bg-amber-600"></span>${item}</li>`).join("")}
            </ul>
          </div>
        </div>
      `)
      .join("");
  }

  // 10. Lojas
  function renderStores() {
    const grid = document.getElementById("clean-stores-grid");
    if (!grid) return;

    grid.innerHTML = (window.STORES_DATA || [])
      .map((s) => `
        <div class="clean-card p-6 flex flex-col justify-between bg-white">
          <div>
            <div class="flex items-center justify-between gap-2 mb-2">
              <span class="text-xs font-bold text-slate-400 uppercase">${s.category}</span>
              <span class="text-xs text-amber-600 font-bold">${s.reputation}</span>
            </div>
            <h3 class="text-lg font-bold text-slate-900 mb-2">${s.name}</h3>
            <p class="text-xs text-slate-600 leading-relaxed mb-4">${s.specialty}</p>

            <div class="bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs text-slate-500 mb-4">
              <strong class="text-slate-800">Dica:</strong> ${s.tips}
            </div>
          </div>

          <div class="pt-4 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
            <span class="text-slate-400">${s.coverage}</span>
            <a href="${s.website}" target="_blank" rel="noopener noreferrer"
               class="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg transition flex items-center gap-1.5">
              <span>Acessar</span>
              <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
            </a>
          </div>
        </div>
      `)
      .join("");
  }

  // 11. Especificações Técnicas e Fluidos
  function renderSpecs() {
    const tbody = document.getElementById("clean-fluids-tbody");
    const torquesGrid = document.getElementById("clean-torques-grid");

    if (tbody && window.SPECS_DATA) {
      tbody.innerHTML = window.SPECS_DATA.fluids
        .map(
          (f) => `
          <tr class="hover:bg-slate-50 transition">
            <td class="p-4 font-bold text-slate-900">${f.component}</td>
            <td class="p-4 font-semibold text-slate-800">${f.spec}</td>
            <td class="p-4 text-slate-600">${f.capacity}</td>
            <td class="p-4 text-slate-500">${f.interval}</td>
            <td class="p-4 text-red-600 font-medium">${f.warning}</td>
          </tr>
        `
        )
        .join("");
    }

    if (torquesGrid && window.SPECS_DATA) {
      torquesGrid.innerHTML = window.SPECS_DATA.torques
        .map(
          (t) => `
          <div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-xs">
            <span class="font-medium text-slate-700">${t.item}</span>
            <span class="code-tag font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">${t.spec}</span>
          </div>
        `
        )
        .join("");
    }
  }

  // 12. Garagem e FAQ
  function renderCommunity() {
    const vehiclesContainer = document.getElementById("clean-community-vehicles");
    const faqContainer = document.getElementById("clean-faq-list");

    if (vehiclesContainer && window.COMMUNITY_DATA) {
      vehiclesContainer.innerHTML = window.COMMUNITY_DATA.vehicles
        .map(
          (v) => `
          <div class="clean-card overflow-hidden bg-white flex flex-col justify-between">
            <div>
              ${
                v.image
                  ? `<div class="h-48 overflow-hidden relative bg-slate-900">
                       <img src="${v.image}" alt="${v.model}" class="w-full h-full object-cover hover:scale-105 transition duration-500" />
                       <span class="absolute bottom-3 left-3 text-xs font-bold px-2.5 py-1 rounded bg-slate-950/80 text-white backdrop-blur-sm">
                         ${v.year || "4x4"}
                       </span>
                     </div>`
                  : `<div class="h-32 bg-slate-100 flex items-center justify-center text-slate-400 text-xs font-semibold">
                       <i data-lucide="camera" class="w-5 h-5 mr-1.5 opacity-50"></i> Foto do Proprietário
                     </div>`
              }

              <div class="p-6">
                <div class="flex items-start justify-between gap-2 mb-2">
                  <h4 class="text-base font-bold text-slate-900">${v.owner}</h4>
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    ${v.badge}
                  </span>
                </div>
                <p class="text-xs text-amber-700 font-semibold mb-3">${v.model}</p>
                <div class="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs text-slate-600 mb-3">
                  <strong class="text-slate-800 block mb-0.5">Setup:</strong>
                  ${v.setup}
                </div>
                <p class="text-xs text-slate-500 italic">
                  "${v.advice}"
                </p>
              </div>
            </div>

            <div class="px-6 pb-6 pt-2 border-t border-slate-100 text-xs text-slate-400">
              Uso: ${v.usage}
            </div>
          </div>
        `
        )
        .join("");
    }

    if (faqContainer && window.COMMUNITY_DATA) {
      faqContainer.innerHTML = window.COMMUNITY_DATA.faq
        .map(
          (item) => `
          <div class="border-b border-slate-100 pb-4 last:border-b-0">
            <h4 class="text-sm font-bold text-slate-900 mb-1 flex items-start gap-2">
              <span class="text-amber-600">Q:</span> ${item.q}
            </h4>
            <p class="text-xs text-slate-600 leading-relaxed pl-5">
              ${item.a}
            </p>
          </div>
        `
        )
        .join("");
    }
  }

  // Executar tudo
  init();
});
