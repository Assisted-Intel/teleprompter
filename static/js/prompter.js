(function () {
  const store = window.TPStore;
  const session = store.loadSession();
  const stage = document.getElementById("stage");
  const column = document.getElementById("column");
  const content = document.getElementById("content");
  const scriptEl = document.getElementById("script");
  const padTop = document.getElementById("pad-top");
  const padBottom = document.getElementById("pad-bottom");
  const countdownEl = document.getElementById("countdown");
  const endCard = document.getElementById("end-card");
  const chrome = document.getElementById("chrome");
  const revealBtn = document.getElementById("reveal-btn");
  const help = document.getElementById("help");
  const startBtn = document.getElementById("start-btn");
  const pauseBtn = document.getElementById("pause-btn");

  if (!session || !String(session.text || "").trim()) {
    window.location.href = "/";
    return;
  }

  let settings = Object.assign({}, store.loadSettings(), session.settings || {});
  let words = [];
  let y = 0;
  let playing = false;
  let ended = false;
  let lastTick = 0;
  let countdownTimer = null;
  let currentWord = null;
  let anchorWord = null;

  const fields = {
    speed: document.getElementById("speed"),
    fontSize: document.getElementById("font-size"),
    lineHeight: document.getElementById("line-height"),
    columnWidth: document.getElementById("column-width"),
    theme: document.getElementById("theme"),
    clickAction: document.getElementById("click-action"),
    mirror: document.getElementById("mirror")
  };

  function guideOffset() {
    return stage.clientHeight * 0.22;
  }

  function applyAppearance() {
    document.body.classList.toggle("theme-dark", settings.theme !== "light");
    document.body.classList.toggle("theme-light", settings.theme === "light");
    column.style.width = settings.columnWidth + "%";
    column.classList.toggle("mirror", Boolean(settings.mirror));
    scriptEl.style.fontSize = settings.fontSize + "px";
    scriptEl.style.lineHeight = String(settings.lineHeight);
    padTop.style.height = guideOffset() + "px";
    padBottom.style.height = Math.round(stage.clientHeight * 0.78) + "px";
    fields.speed.value = settings.speed;
    fields.fontSize.value = settings.fontSize;
    fields.lineHeight.value = settings.lineHeight;
    fields.columnWidth.value = settings.columnWidth;
    fields.theme.value = settings.theme;
    fields.clickAction.value = settings.clickAction;
    fields.mirror.checked = Boolean(settings.mirror);
    document.getElementById("speed-value").textContent = settings.speed;
    document.getElementById("font-value").textContent = settings.fontSize;
    document.getElementById("line-value").textContent = Number(settings.lineHeight).toFixed(2);
    document.getElementById("width-value").textContent = settings.columnWidth;
    document.getElementById("script-title").textContent = session.name || "Untitled script";
  }

  function persist() {
    store.saveSettings(settings);
    session.settings = settings;
    store.saveSession(session);
  }

  function buildScript(text) {
    scriptEl.innerHTML = "";
    words = [];
    const lines = String(text).replace(/\r\n/g, "\n").split("\n");
    lines.forEach(function (line) {
      const row = document.createElement("div");
      row.className = "line";
      if (!line.trim()) {
        row.classList.add("blank");
        scriptEl.appendChild(row);
        return;
      }
      line.split(/(\s+)/).forEach(function (token) {
        if (!token) return;
        if (/^\s+$/.test(token)) {
          row.appendChild(document.createTextNode(token));
          return;
        }
        const span = document.createElement("span");
        span.className = "word";
        span.textContent = token;
        span.dataset.index = String(words.length);
        words.push(span);
        row.appendChild(span);
      });
      scriptEl.appendChild(row);
    });
  }

  function setTransform() {
    content.style.transform = "translateY(" + y.toFixed(2) + "px)";
  }

  function markCurrent(word) {
    if (currentWord === word) return;
    if (currentWord) currentWord.classList.remove("current");
    currentWord = word;
    if (currentWord) currentWord.classList.add("current");
  }

  function updateHighlight() {
    if (!words.length) return;
    const target = guideOffset() - y;
    let low = 0;
    let high = words.length - 1;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (words[mid].offsetTop + words[mid].offsetHeight / 2 < target) low = mid + 1;
      else high = mid;
    }
    markCurrent(words[low]);
    const last = words[words.length - 1];
    const pastEnd = target > last.offsetTop + last.offsetHeight + 24;
    if (pastEnd && playing) {
      playing = false;
      ended = true;
      endCard.hidden = false;
      pauseBtn.disabled = true;
      startBtn.disabled = false;
      startBtn.textContent = "Start";
    }
  }

  function jumpToWord(word, action) {
    ended = false;
    endCard.hidden = true;
    y = guideOffset() - word.offsetTop;
    setTransform();
    if (anchorWord) anchorWord.classList.remove("anchor");
    anchorWord = word;
    anchorWord.classList.add("anchor");
    markCurrent(word);
    if (action === "resume") {
      playing = true;
      pauseBtn.disabled = false;
      pauseBtn.textContent = "Pause";
      startBtn.disabled = true;
    } else {
      playing = false;
      pauseBtn.disabled = false;
      pauseBtn.textContent = "Resume";
      startBtn.disabled = false;
    }
  }

  function restart() {
    clearCountdown();
    ended = false;
    endCard.hidden = true;
    playing = false;
    y = 0;
    setTransform();
    if (anchorWord) anchorWord.classList.remove("anchor");
    anchorWord = null;
    markCurrent(words[0] || null);
    pauseBtn.disabled = true;
    startBtn.disabled = false;
    startBtn.textContent = "Start";
  }

  function clearCountdown() {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
    countdownEl.hidden = true;
    countdownEl.textContent = "";
  }

  function beginPlayback() {
    ended = false;
    endCard.hidden = true;
    playing = true;
    lastTick = performance.now();
    pauseBtn.disabled = false;
    pauseBtn.textContent = "Pause";
    startBtn.disabled = true;
  }

  function startWithCountdown() {
    clearCountdown();
    const seconds = Number(settings.countdown) || 0;
    if (seconds <= 0) {
      beginPlayback();
      return;
    }
    let left = seconds;
    countdownEl.hidden = false;
    countdownEl.textContent = String(left);
    startBtn.disabled = true;
    countdownTimer = setInterval(function () {
      left -= 1;
      if (left <= 0) {
        clearCountdown();
        beginPlayback();
        return;
      }
      countdownEl.textContent = String(left);
    }, 1000);
  }

  function togglePause() {
    if (countdownTimer) {
      clearCountdown();
      startBtn.disabled = false;
      return;
    }
    if (ended) {
      restart();
      startWithCountdown();
      return;
    }
    playing = !playing;
    pauseBtn.textContent = playing ? "Pause" : "Resume";
    startBtn.disabled = playing;
    if (playing) lastTick = performance.now();
  }

  function frame(now) {
    if (!lastTick) lastTick = now;
    const dt = Math.min(0.05, (now - lastTick) / 1000);
    lastTick = now;
    if (playing) {
      y -= settings.speed * dt;
      setTransform();
      updateHighlight();
    }
    requestAnimationFrame(frame);
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) stage.requestFullscreen().catch(function () {});
    else document.exitFullscreen();
  }

  function hideChrome() {
    chrome.classList.add("hidden");
    revealBtn.hidden = false;
  }

  function showChrome() {
    chrome.classList.remove("hidden");
    revealBtn.hidden = true;
  }

  scriptEl.addEventListener("click", function (event) {
    const word = event.target.closest(".word");
    if (!word) return;
    clearCountdown();
    jumpToWord(word, settings.clickAction);
  });

  startBtn.addEventListener("click", function () {
    if (ended) restart();
    startWithCountdown();
  });
  pauseBtn.addEventListener("click", togglePause);
  document.getElementById("restart-btn").addEventListener("click", restart);
  document.getElementById("fullscreen-btn").addEventListener("click", toggleFullscreen);
  document.getElementById("hide-btn").addEventListener("click", hideChrome);
  revealBtn.addEventListener("click", showChrome);
  document.getElementById("help-btn").addEventListener("click", function () { help.hidden = false; });
  document.getElementById("help-close").addEventListener("click", function (event) {
    event.preventDefault();
    event.stopPropagation();
    help.hidden = true;
  });
  help.addEventListener("click", function (event) {
    if (event.target === help) help.hidden = true;
  });

  fields.speed.addEventListener("input", function () {
    settings.speed = Number(fields.speed.value);
    document.getElementById("speed-value").textContent = settings.speed;
    persist();
  });
  fields.fontSize.addEventListener("input", function () {
    settings.fontSize = Number(fields.fontSize.value);
    applyAppearance();
    persist();
  });
  fields.lineHeight.addEventListener("input", function () {
    settings.lineHeight = Number(fields.lineHeight.value);
    applyAppearance();
    persist();
  });
  fields.columnWidth.addEventListener("input", function () {
    settings.columnWidth = Number(fields.columnWidth.value);
    applyAppearance();
    persist();
  });
  fields.theme.addEventListener("change", function () {
    settings.theme = fields.theme.value;
    applyAppearance();
    persist();
  });
  fields.clickAction.addEventListener("change", function () {
    settings.clickAction = fields.clickAction.value;
    persist();
  });
  fields.mirror.addEventListener("change", function () {
    settings.mirror = fields.mirror.checked;
    applyAppearance();
    persist();
  });

  document.addEventListener("keydown", function (event) {
    const tag = event.target.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    if (event.key === " ") {
      event.preventDefault();
      togglePause();
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (!playing) startWithCountdown();
    } else if (event.key === "ArrowUp") {
      settings.speed = Math.min(400, settings.speed + 10);
      applyAppearance();
      persist();
    } else if (event.key === "ArrowDown") {
      settings.speed = Math.max(20, settings.speed - 10);
      applyAppearance();
      persist();
    } else if (event.key === "[") {
      settings.fontSize = Math.max(28, settings.fontSize - 4);
      applyAppearance();
      persist();
    } else if (event.key === "]") {
      settings.fontSize = Math.min(140, settings.fontSize + 4);
      applyAppearance();
      persist();
    } else if (event.key === "f" || event.key === "F") {
      toggleFullscreen();
    } else if (event.key === "m" || event.key === "M") {
      settings.mirror = !settings.mirror;
      applyAppearance();
      persist();
    } else if (event.key === "h" || event.key === "H") {
      if (chrome.classList.contains("hidden")) showChrome();
      else hideChrome();
    } else if (event.key === "r" || event.key === "R") {
      restart();
    } else if (event.key === "?") {
      help.hidden = !help.hidden;
    } else if (event.key === "Escape") {
      if (!help.hidden) {
        help.hidden = true;
        return;
      }
      if (!document.fullscreenElement) window.location.href = "/";
    }
  });

  window.addEventListener("resize", function () {
    applyAppearance();
    updateHighlight();
  });

  buildScript(session.text);
  applyAppearance();
  setTransform();
  updateHighlight();
  requestAnimationFrame(frame);
})();
