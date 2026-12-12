(function () {
  const KEY_SCRIPTS = "teleprompter.scripts.v1";
  const KEY_SETTINGS = "teleprompter.settings.v1";
  const KEY_SESSION = "teleprompter.session.v1";

  const DEFAULT_SETTINGS = {
    theme: "dark",
    speed: 90,
    fontSize: 64,
    lineHeight: 1.45,
    columnWidth: 72,
    mirror: false,
    clickAction: "resume",
    countdown: 3
  };

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      return fallback;
    }
  }

  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function loadSettings() {
    return Object.assign({}, DEFAULT_SETTINGS, read(KEY_SETTINGS, {}));
  }

  function saveSettings(settings) {
    write(KEY_SETTINGS, settings);
  }

  function loadScripts() {
    const scripts = read(KEY_SCRIPTS, []);
    return Array.isArray(scripts) ? scripts : [];
  }

  function saveScripts(scripts) {
    write(KEY_SCRIPTS, scripts);
  }

  function loadSession() {
    return read(KEY_SESSION, null);
  }

  function saveSession(session) {
    write(KEY_SESSION, session);
  }

  function wordCount(text) {
    const words = String(text || "").trim().match(/\S+/g);
    return words ? words.length : 0;
  }

  function uid() {
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  window.TPStore = {
    DEFAULT_SETTINGS,
    loadSettings,
    saveSettings,
    loadScripts,
    saveScripts,
    loadSession,
    saveSession,
    wordCount,
    uid
  };
})();
