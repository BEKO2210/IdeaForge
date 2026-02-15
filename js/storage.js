/**
 * BelKI IdeaForge - Storage Module
 * Handles localStorage for favorites, theme, and user preferences.
 */
const Storage = (() => {
  const KEYS = {
    FAVORITES: Config.STORAGE_PREFIX + "favorites",
    THEME: Config.STORAGE_PREFIX + "theme",
    EMAIL: Config.STORAGE_PREFIX + "email"
  };

  function _get(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.warn("Storage read error:", e);
      return null;
    }
  }

  function _set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn("Storage write error:", e);
      return false;
    }
  }

  function _remove(key) {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.warn("Storage remove error:", e);
    }
  }

  // Theme
  function getTheme() {
    return _get(KEYS.THEME) || "dark";
  }

  function setTheme(theme) {
    return _set(KEYS.THEME, theme);
  }

  // Favorites
  function getFavorites() {
    return _get(KEYS.FAVORITES) || [];
  }

  function addFavorite(idea) {
    const favs = getFavorites();
    const exists = favs.some((f) => f.ideaId === idea.ideaId);
    if (exists) return false;
    favs.unshift(idea);
    return _set(KEYS.FAVORITES, favs);
  }

  function removeFavorite(ideaId) {
    const favs = getFavorites().filter((f) => f.ideaId !== ideaId);
    return _set(KEYS.FAVORITES, favs);
  }

  function clearFavorites() {
    return _set(KEYS.FAVORITES, []);
  }

  function isFavorite(ideaId) {
    return getFavorites().some((f) => f.ideaId === ideaId);
  }

  // Email
  function getEmail() {
    return _get(KEYS.EMAIL) || "";
  }

  function setEmail(email) {
    return _set(KEYS.EMAIL, email);
  }

  return {
    getTheme,
    setTheme,
    getFavorites,
    addFavorite,
    removeFavorite,
    clearFavorites,
    isFavorite,
    getEmail,
    setEmail
  };
})();
