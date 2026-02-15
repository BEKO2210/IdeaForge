/**
 * BelKI IdeaForge - UI Module
 * Handles all DOM interactions, rendering, and micro-interactions.
 */
const UI = (() => {
  let currentIdea = null;

  // DOM element cache
  const el = {};

  function cacheElements() {
    el.themeToggle = document.getElementById("theme-toggle");
    el.catSelect = document.getElementById("cat-select");
    el.tgSelect = document.getElementById("tg-select");
    el.pfSelect = document.getElementById("pf-select");
    el.effSelect = document.getElementById("eff-select");
    el.toneSelect = document.getElementById("tone-select");
    el.generateBtn = document.getElementById("generate-btn");
    el.surpriseBtn = document.getElementById("surprise-btn");
    el.resultCard = document.getElementById("result-card");
    el.resultContent = document.getElementById("result-content");
    el.loadingOverlay = document.getElementById("loading-overlay");
    el.copyIdeaBtn = document.getElementById("copy-idea-btn");
    el.copyPromptBtn = document.getElementById("copy-prompt-btn");
    el.saveBtn = document.getElementById("save-btn");
    el.shareBtn = document.getElementById("share-btn");
    el.favoritesSection = document.getElementById("favorites-section");
    el.favoritesList = document.getElementById("favorites-list");
    el.clearAllBtn = document.getElementById("clear-all-btn");
    el.emailInput = document.getElementById("email-input");
    el.copyEmailBtn = document.getElementById("copy-email-btn");
    el.copyFeedbackBtn = document.getElementById("copy-feedback-btn");
    el.toastContainer = document.getElementById("toast-container");
  }

  // Toast notifications
  function showToast(message, type) {
    type = type || "info";
    const toast = document.createElement("div");
    toast.className = "toast toast--" + type;
    toast.textContent = message;
    el.toastContainer.appendChild(toast);

    requestAnimationFrame(function () {
      toast.classList.add("toast--visible");
    });

    setTimeout(function () {
      toast.classList.remove("toast--visible");
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 300);
    }, 2500);
  }

  // Theme
  function initTheme() {
    const theme = Storage.getTheme();
    applyTheme(theme);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    Storage.setTheme(theme);
    if (el.themeToggle) {
      el.themeToggle.setAttribute("aria-label", "Switch to " + (theme === "dark" ? "light" : "dark") + " mode");
      el.themeToggle.textContent = theme === "dark" ? "\u2600" : "\u263E";
    }
  }

  function toggleTheme() {
    const current = Storage.getTheme();
    applyTheme(current === "dark" ? "light" : "dark");
  }

  // Populate dropdowns from data
  async function populateDropdowns() {
    const d = await Engine.loadData();
    if (!d) return;

    fillSelect(el.catSelect, d.problemCategories);
    fillSelect(el.tgSelect, d.targetGroups);
    fillSelect(el.pfSelect, d.platforms);
    fillSelect(el.effSelect, d.effortLevels);
    fillSelect(el.toneSelect, d.tones);
  }

  function fillSelect(selectEl, items) {
    items.forEach(function (item) {
      const opt = document.createElement("option");
      opt.value = item.id;
      opt.textContent = item.label;
      selectEl.appendChild(opt);
    });
  }

  // Set dropdowns from params
  function setDropdownsFromParams(params) {
    if (params.cat) el.catSelect.value = params.cat;
    if (params.tg) el.tgSelect.value = params.tg;
    if (params.pf) el.pfSelect.value = params.pf;
    if (params.eff) el.effSelect.value = params.eff;
    if (params.tone) el.toneSelect.value = params.tone;
  }

  // Get current form params
  function getFormParams() {
    return {
      cat: el.catSelect.value,
      tg: el.tgSelect.value,
      pf: el.pfSelect.value,
      eff: el.effSelect.value,
      tone: el.toneSelect.value
    };
  }

  // Show loading
  function showLoading() {
    el.loadingOverlay.classList.add("loading--visible");
  }

  function hideLoading() {
    el.loadingOverlay.classList.remove("loading--visible");
  }

  // Generate and display idea
  async function handleGenerate(params) {
    const formParams = params || getFormParams();

    if (!formParams.cat || !formParams.tg || !formParams.pf || !formParams.eff) {
      showToast("Please select all required fields", "error");
      return;
    }

    showLoading();
    el.resultCard.classList.remove("result--visible");

    try {
      const idea = await Engine.generate(formParams);
      currentIdea = idea;

      // Update URL
      const url = Engine.buildShareURL(idea.params);
      window.history.replaceState(null, "", url);

      // Render after simulated delay
      setTimeout(function () {
        renderIdea(idea);
        hideLoading();
        el.resultCard.classList.add("result--visible");
        el.resultCard.scrollIntoView({ behavior: "smooth", block: "start" });
        updateSaveButton(idea.ideaId);
      }, Config.SIMULATE_DELAY_MS);
    } catch (e) {
      hideLoading();
      showToast("Generation failed: " + e.message, "error");
      console.error(e);
    }
  }

  async function handleSurprise() {
    const params = await Engine.getRandomParams();
    setDropdownsFromParams(params);
    params.seed = params.seed || Math.floor(Math.random() * 100000);
    await handleGenerate(params);
  }

  // Render idea to result card
  function renderIdea(idea) {
    const featuresHTML = idea.features
      .map(function (f) {
        return "<li>" + escapeHTML(f) + "</li>";
      })
      .join("");

    const monetizationHTML = idea.monetization
      .map(function (m) {
        return "<li>" + escapeHTML(m) + "</li>";
      })
      .join("");

    const folderHTML = idea.folderStructure
      .map(function (f) {
        return escapeHTML(f);
      })
      .join("\n");

    el.resultContent.innerHTML =
      '<div class="result__header">' +
      '<h2 class="result__app-name">' + escapeHTML(idea.appName) + "</h2>" +
      '<div class="result__tags">' +
      '<span class="tag">' + escapeHTML(idea.category) + "</span>" +
      '<span class="tag">' + escapeHTML(idea.targetGroup) + "</span>" +
      '<span class="tag">' + escapeHTML(idea.platform) + "</span>" +
      '<span class="tag">' + escapeHTML(idea.effort) + "</span>" +
      '<span class="tag">' + escapeHTML(idea.tone) + "</span>" +
      "</div>" +
      "</div>" +
      '<div class="result__section">' +
      '<h3>Problem</h3>' +
      "<p>" + escapeHTML(idea.problemStatement) + "</p>" +
      "</div>" +
      '<div class="result__section">' +
      '<h3>Target Users</h3>' +
      "<p>" + escapeHTML(idea.targetSummary) + "</p>" +
      "</div>" +
      '<div class="result__section">' +
      '<h3>MVP Features</h3>' +
      "<ul>" + featuresHTML + "</ul>" +
      "</div>" +
      '<div class="result__section">' +
      '<h3>Monetization Strategy</h3>' +
      "<ul>" + monetizationHTML + "</ul>" +
      "</div>" +
      '<div class="result__section">' +
      '<h3>Tech Stack</h3>' +
      "<p>" + escapeHTML(idea.techStack) + "</p>" +
      "</div>" +
      '<div class="result__section">' +
      '<h3>Project Structure</h3>' +
      '<pre class="result__code"><code>' + folderHTML + "</code></pre>" +
      "</div>" +
      '<div class="result__section">' +
      '<h3>Build Prompt</h3>' +
      '<pre class="result__prompt"><code>' + escapeHTML(idea.buildPrompt) + "</code></pre>" +
      "</div>";
  }

  function escapeHTML(str) {
    var div = document.createElement("div");
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  // Clipboard
  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      // Fallback
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        document.body.removeChild(ta);
        return true;
      } catch (e2) {
        document.body.removeChild(ta);
        return false;
      }
    }
  }

  function handleCopyIdea() {
    if (!currentIdea) return;
    var text = Engine.formatIdeaText(currentIdea);
    copyToClipboard(text).then(function (ok) {
      showToast(ok ? "Idea copied to clipboard!" : "Copy failed", ok ? "success" : "error");
    });
  }

  function handleCopyPrompt() {
    if (!currentIdea) return;
    copyToClipboard(currentIdea.buildPrompt).then(function (ok) {
      showToast(ok ? "Build prompt copied!" : "Copy failed", ok ? "success" : "error");
    });
  }

  function handleShare() {
    if (!currentIdea) return;
    var url = Engine.buildShareURL(currentIdea.params);
    copyToClipboard(url).then(function (ok) {
      showToast(ok ? "Share link copied!" : "Copy failed", ok ? "success" : "error");
    });
  }

  // Save / Favorites
  function handleSave() {
    if (!currentIdea) return;
    if (Storage.isFavorite(currentIdea.ideaId)) {
      Storage.removeFavorite(currentIdea.ideaId);
      showToast("Removed from favorites", "info");
    } else {
      Storage.addFavorite({
        ideaId: currentIdea.ideaId,
        appName: currentIdea.appName,
        category: currentIdea.category,
        targetGroup: currentIdea.targetGroup,
        platform: currentIdea.platform,
        effort: currentIdea.effort,
        tone: currentIdea.tone,
        params: currentIdea.params,
        savedAt: new Date().toISOString()
      });
      showToast("Saved to favorites!", "success");
    }
    updateSaveButton(currentIdea.ideaId);
    renderFavorites();
  }

  function updateSaveButton(ideaId) {
    if (!el.saveBtn) return;
    var isFav = Storage.isFavorite(ideaId);
    el.saveBtn.textContent = isFav ? "\u2665 Saved" : "\u2661 Save to Favorites";
    el.saveBtn.classList.toggle("btn--saved", isFav);
  }

  function renderFavorites() {
    var favs = Storage.getFavorites();
    el.favoritesList.innerHTML = "";

    if (favs.length === 0) {
      el.favoritesList.innerHTML = '<p class="favorites__empty">No saved ideas yet. Generate and save your favorites!</p>';
      el.clearAllBtn.style.display = "none";
      return;
    }

    el.clearAllBtn.style.display = "";

    favs.forEach(function (fav) {
      var item = document.createElement("div");
      item.className = "favorite-item";
      item.innerHTML =
        '<div class="favorite-item__info">' +
        '<span class="favorite-item__name">' + escapeHTML(fav.appName) + "</span>" +
        '<div class="favorite-item__tags">' +
        '<span class="tag tag--sm">' + escapeHTML(fav.category) + "</span>" +
        '<span class="tag tag--sm">' + escapeHTML(fav.platform) + "</span>" +
        "</div>" +
        "</div>" +
        '<div class="favorite-item__actions">' +
        '<button class="btn btn--icon btn--open-fav" data-idea-id="' + fav.ideaId + '" aria-label="Open idea" title="Open">&#x25B6;</button>' +
        '<button class="btn btn--icon btn--delete-fav" data-idea-id="' + fav.ideaId + '" aria-label="Delete idea" title="Delete">&#x2715;</button>' +
        "</div>";

      item.querySelector(".btn--open-fav").addEventListener("click", function () {
        openFavorite(fav);
      });

      item.querySelector(".btn--delete-fav").addEventListener("click", function () {
        Storage.removeFavorite(fav.ideaId);
        showToast("Idea removed", "info");
        renderFavorites();
        if (currentIdea && currentIdea.ideaId === fav.ideaId) {
          updateSaveButton(fav.ideaId);
        }
      });

      el.favoritesList.appendChild(item);
    });
  }

  function openFavorite(fav) {
    setDropdownsFromParams(fav.params);
    handleGenerate(fav.params);
  }

  function handleClearAll() {
    if (!confirm("Clear all saved ideas? This cannot be undone.")) return;
    Storage.clearFavorites();
    showToast("All favorites cleared", "info");
    renderFavorites();
    if (currentIdea) updateSaveButton(currentIdea.ideaId);
  }

  // Lead Magnet CTA
  function handleCopyEmail() {
    var email = el.emailInput.value.trim();
    var ideaName = currentIdea ? currentIdea.appName : "(no idea generated yet)";
    var msg =
      "Hi, I want updates for BelKI IdeaForge.\n" +
      "My email: " + (email || "(not provided)") + "\n" +
      "My favorite idea: " + ideaName + "\n\n" +
      "Looking forward to new features!";
    if (email) Storage.setEmail(email);
    copyToClipboard(msg).then(function (ok) {
      showToast(ok ? "Message copied! Paste it in your email app." : "Copy failed", ok ? "success" : "error");
    });
  }

  function handleCopyFeedback() {
    var msg =
      "Feedback for BelKI IdeaForge:\n\n" +
      "What I liked: \n" +
      "What could be better: \n" +
      "Feature request: \n\n" +
      "---\nSent from BelKI IdeaForge v" + Config.APP_VERSION;
    copyToClipboard(msg).then(function (ok) {
      showToast(ok ? "Feedback template copied!" : "Copy failed", ok ? "success" : "error");
    });
  }

  // Offline detection
  function initOfflineDetection() {
    function updateOnlineStatus() {
      if (!navigator.onLine) {
        showToast("Offline mode \u2014 cached data available", "info");
      }
    }
    window.addEventListener("online", function () {
      showToast("Back online!", "success");
    });
    window.addEventListener("offline", updateOnlineStatus);
    if (!navigator.onLine) {
      updateOnlineStatus();
    }
  }

  // Bind all events
  function bindEvents() {
    el.themeToggle.addEventListener("click", toggleTheme);
    el.generateBtn.addEventListener("click", function () {
      handleGenerate();
    });
    el.surpriseBtn.addEventListener("click", handleSurprise);
    el.copyIdeaBtn.addEventListener("click", handleCopyIdea);
    el.copyPromptBtn.addEventListener("click", handleCopyPrompt);
    el.saveBtn.addEventListener("click", handleSave);
    el.shareBtn.addEventListener("click", handleShare);
    el.clearAllBtn.addEventListener("click", handleClearAll);
    el.copyEmailBtn.addEventListener("click", handleCopyEmail);
    el.copyFeedbackBtn.addEventListener("click", handleCopyFeedback);

    // Button press feedback
    document.querySelectorAll(".btn").forEach(function (btn) {
      btn.addEventListener("mousedown", function () {
        btn.classList.add("btn--pressed");
      });
      btn.addEventListener("mouseup", function () {
        btn.classList.remove("btn--pressed");
      });
      btn.addEventListener("mouseleave", function () {
        btn.classList.remove("btn--pressed");
      });
    });
  }

  // Init
  async function init() {
    cacheElements();
    initTheme();
    await populateDropdowns();
    bindEvents();
    renderFavorites();
    initOfflineDetection();

    // Restore saved email
    var savedEmail = Storage.getEmail();
    if (savedEmail) el.emailInput.value = savedEmail;

    // Check URL params for shared idea
    var params = Engine.parseURLParams();
    if (params) {
      setDropdownsFromParams(params);
      await handleGenerate(params);
    }
  }

  return {
    init: init,
    showToast: showToast
  };
})();
