/**
 * BelKI IdeaForge - Idea Engine
 * Combinational engine that generates structured, buildable micro-app ideas.
 */
const Engine = (() => {
  let data = null;

  async function loadData() {
    if (data) return data;
    try {
      const resp = await fetch("data/ideas.json");
      data = await resp.json();
      return data;
    } catch (e) {
      console.error("Failed to load ideas data:", e);
      return null;
    }
  }

  /**
   * Simple seeded PRNG (mulberry32).
   * Returns a function that produces deterministic floats in [0, 1).
   */
  function seededRandom(seed) {
    let s = seed | 0;
    return function () {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Generate a numeric hash from a string.
   */
  function hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      hash = ((hash << 5) - hash + ch) | 0;
    }
    return Math.abs(hash);
  }

  /**
   * Pick n items from an array using provided rng.
   */
  function pickN(arr, n, rng) {
    const shuffled = [...arr];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, Math.min(n, shuffled.length));
  }

  /**
   * Pick 1 item from array using rng.
   */
  function pickOne(arr, rng) {
    return arr[Math.floor(rng() * arr.length)];
  }

  /**
   * Generate app name from fragments and category.
   */
  function generateName(categoryId, toneId, rng) {
    const frags = data.nameFragments;
    const hints = frags.categoryHints[categoryId] || [];

    const useHint = hints.length > 0 && rng() > 0.4;
    let name;

    if (useHint) {
      const hint = pickOne(hints, rng);
      if (rng() > 0.5) {
        name = hint + pickOne(frags.suffixes, rng);
      } else {
        name = pickOne(frags.prefixes, rng) + hint;
      }
    } else {
      name = pickOne(frags.prefixes, rng) + pickOne(frags.suffixes, rng);
    }

    if (toneId === "premium" && rng() > 0.5) {
      name += " Pro";
    }
    if (toneId === "bold" && rng() > 0.6) {
      name += "!";
    }

    return name;
  }

  /**
   * Build problem statement paragraph.
   */
  function buildProblem(category, targetGroup, rng) {
    const pain = pickOne(category.painPoints, rng);
    const verb = pickOne(category.verbs, rng);
    const constraint = pickOne(targetGroup.constraints, rng);
    const goal = pickOne(targetGroup.goals, rng);

    return (
      `${targetGroup.label} often struggle with ${pain}. ` +
      `With ${constraint} as a real constraint, they need a simple tool ` +
      `that can ${verb} their ${category.label.toLowerCase()} workflow ` +
      `and help them achieve ${goal}. This micro-app addresses that gap ` +
      `with a focused, opinionated approach.`
    );
  }

  /**
   * Build target user summary.
   */
  function buildTargetSummary(targetGroup, category) {
    return (
      `Primary users are ${targetGroup.label.toLowerCase()} who need help with ` +
      `${category.label.toLowerCase()}. They face constraints like ` +
      `${targetGroup.constraints.join(", ")} and are motivated by ` +
      `${targetGroup.goals.slice(0, 2).join(" and ")}.`
    );
  }

  /**
   * Select features based on category, effort, and platform.
   */
  function selectFeatures(categoryId, effortLevel, platformId, rng) {
    const pool = data.featurePools[categoryId];
    if (!pool) return ["Core feature 1", "Core feature 2", "Core feature 3"];

    const max = effortLevel.maxFeatures;
    const coreCount = Math.min(pool.core.length, Math.ceil(max * 0.6));
    const extCount = max - coreCount;

    const coreFeatures = pickN(pool.core, coreCount, rng);
    const extFeatures = pickN(pool.extended, extCount, rng);

    const platformExtras = data.platformFeatures[platformId] || [];
    const platformFeature = platformExtras.length > 0 ? [pickOne(platformExtras, rng)] : [];

    return [...coreFeatures, ...extFeatures, ...platformFeature];
  }

  /**
   * Get monetization strategies.
   */
  function getMonetization(effortId, rng) {
    const models = data.monetizationModels[effortId] || data.monetizationModels["low"];
    return pickN(models, Math.min(3, models.length), rng);
  }

  /**
   * Get tech stack string.
   */
  function getTechStack(platformId, effortId) {
    const stacks = data.techStacks[platformId];
    return stacks ? stacks[effortId] || stacks["low"] : "HTML, CSS, Vanilla JS";
  }

  /**
   * Get folder structure for the platform.
   */
  function getFolderStructure(platformId) {
    const platform = data.platforms.find((p) => p.id === platformId);
    return platform ? platform.folderStructure : ["/index.html", "/style.css", "/app.js"];
  }

  /**
   * Build the coding assistant prompt.
   */
  function buildPrompt(name, problem, targetLabel, features, platformId, techStack) {
    const template = data.buildPromptTemplates[platformId] || data.buildPromptTemplates["webapp"];
    return template
      .replace("{name}", name)
      .replace("{problem}", problem.split(".")[0].toLowerCase())
      .replace("{target}", targetLabel.toLowerCase())
      .replace("{features}", features.slice(0, 5).join(", "))
      .replace("{techStack}", techStack);
  }

  /**
   * Create the ideaId hash from selections + seed.
   */
  function createIdeaId(params) {
    const str = `${params.cat}-${params.tg}-${params.pf}-${params.eff}-${params.tone}-${params.seed}`;
    return hashString(str);
  }

  /**
   * Main generation function.
   */
  async function generate(params) {
    const d = await loadData();
    if (!d) throw new Error("Data not loaded");

    const seed = params.seed || Math.floor(Math.random() * 100000);
    const rng = seededRandom(seed);

    const category = d.problemCategories.find((c) => c.id === params.cat);
    const targetGroup = d.targetGroups.find((t) => t.id === params.tg);
    const platform = d.platforms.find((p) => p.id === params.pf);
    const effort = d.effortLevels.find((e) => e.id === params.eff);
    const tone = d.tones.find((t) => t.id === (params.tone || "practical"));

    if (!category || !targetGroup || !platform || !effort) {
      throw new Error("Invalid parameters");
    }

    const appName = generateName(category.id, tone.id, rng);
    const problemStatement = buildProblem(category, targetGroup, rng);
    const targetSummary = buildTargetSummary(targetGroup, category);
    const features = selectFeatures(category.id, effort, platform.id, rng);
    const monetization = getMonetization(effort.id, rng);
    const techStack = getTechStack(platform.id, effort.id);
    const folderStructure = getFolderStructure(platform.id);
    const buildPromptText = buildPrompt(
      appName,
      problemStatement,
      targetGroup.label,
      features,
      platform.id,
      techStack
    );

    const ideaParams = {
      cat: params.cat,
      tg: params.tg,
      pf: params.pf,
      eff: params.eff,
      tone: tone.id,
      seed: seed
    };

    const ideaId = createIdeaId(ideaParams);

    let idea = {
      ideaId: ideaId,
      appName: appName,
      problemStatement: problemStatement,
      targetSummary: targetSummary,
      features: features,
      monetization: monetization,
      techStack: techStack,
      folderStructure: folderStructure,
      buildPrompt: buildPromptText,
      params: ideaParams,
      category: category.label,
      targetGroup: targetGroup.label,
      platform: platform.label,
      effort: effort.label,
      tone: tone.label,
      generatedAt: new Date().toISOString()
    };

    // API enrichment slot
    if (Config.API_ENABLED && Config.API_ENDPOINT) {
      try {
        idea = await enrichWithAPI(idea);
      } catch (e) {
        console.warn("API enrichment failed, using local data:", e);
      }
    }

    return idea;
  }

  /**
   * Future API enrichment.
   */
  async function enrichWithAPI(idea) {
    const resp = await fetch(Config.API_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + Config.API_KEY
      },
      body: JSON.stringify({ idea: idea })
    });

    if (!resp.ok) throw new Error("API returned " + resp.status);

    const enriched = await resp.json();
    return Object.assign({}, idea, enriched);
  }

  /**
   * Build share URL from idea params.
   */
  function buildShareURL(params) {
    const base = Config.SHARE_BASE_URL || window.location.origin + window.location.pathname;
    const qs = new URLSearchParams(params).toString();
    return base + "?" + qs;
  }

  /**
   * Parse URL params to idea params.
   */
  function parseURLParams() {
    const sp = new URLSearchParams(window.location.search);
    const cat = sp.get("cat");
    const tg = sp.get("tg");
    const pf = sp.get("pf");
    const eff = sp.get("eff");
    const tone = sp.get("tone");
    const seed = sp.get("seed");

    if (cat && tg && pf && eff && seed) {
      return {
        cat: cat,
        tg: tg,
        pf: pf,
        eff: eff,
        tone: tone || "practical",
        seed: parseInt(seed, 10)
      };
    }
    return null;
  }

  /**
   * Get random valid params for "Surprise Me".
   */
  async function getRandomParams() {
    const d = await loadData();
    const rng = seededRandom(Date.now());
    return {
      cat: pickOne(d.problemCategories, rng).id,
      tg: pickOne(d.targetGroups, rng).id,
      pf: pickOne(d.platforms, rng).id,
      eff: pickOne(d.effortLevels, rng).id,
      tone: pickOne(d.tones, rng).id,
      seed: Math.floor(Math.random() * 100000)
    };
  }

  /**
   * Format idea as human-readable text.
   */
  function formatIdeaText(idea) {
    let text = "";
    text += `APP NAME: ${idea.appName}\n`;
    text += `Category: ${idea.category} | Target: ${idea.targetGroup}\n`;
    text += `Platform: ${idea.platform} | Effort: ${idea.effort}\n\n`;
    text += `PROBLEM:\n${idea.problemStatement}\n\n`;
    text += `TARGET USERS:\n${idea.targetSummary}\n\n`;
    text += `MVP FEATURES:\n`;
    idea.features.forEach((f) => (text += `  - ${f}\n`));
    text += `\nMONETIZATION:\n`;
    idea.monetization.forEach((m) => (text += `  - ${m}\n`));
    text += `\nTECH STACK:\n${idea.techStack}\n\n`;
    text += `FOLDER STRUCTURE:\n`;
    idea.folderStructure.forEach((f) => (text += `  ${f}\n`));
    text += `\nBUILD PROMPT:\n${idea.buildPrompt}\n`;
    text += `\n---\nGenerated by BelKI IdeaForge`;
    return text;
  }

  return {
    loadData,
    generate,
    buildShareURL,
    parseURLParams,
    getRandomParams,
    formatIdeaText
  };
})();
