(function () {
  const store = window.TPStore;
  const nameInput = document.getElementById("script-name");
  const textInput = document.getElementById("script-text");
  const wordCount = document.getElementById("word-count");
  const library = document.getElementById("library");
  const settings = store.loadSettings();
  let currentId = null;

  const fields = {
    theme: document.getElementById("theme"),
    speed: document.getElementById("speed"),
    fontSize: document.getElementById("font-size"),
    lineHeight: document.getElementById("line-height"),
    columnWidth: document.getElementById("column-width"),
    mirror: document.getElementById("mirror"),
    clickAction: document.getElementById("click-action"),
    countdown: document.getElementById("countdown")
  };

  function collectSettings() {
    return {
      theme: fields.theme.value,
      speed: Number(fields.speed.value),
      fontSize: Number(fields.fontSize.value),
      lineHeight: Number(fields.lineHeight.value),
      columnWidth: Number(fields.columnWidth.value),
      mirror: fields.mirror.checked,
      clickAction: fields.clickAction.value,
      countdown: Number(fields.countdown.value)
    };
  }

  function applySettings(next) {
    fields.theme.value = next.theme;
    fields.speed.value = next.speed;
    fields.fontSize.value = next.fontSize;
    fields.lineHeight.value = next.lineHeight;
    fields.columnWidth.value = next.columnWidth;
    fields.mirror.checked = Boolean(next.mirror);
    fields.clickAction.value = next.clickAction;
    fields.countdown.value = String(next.countdown);
    refreshReadouts();
  }

  function refreshReadouts() {
    document.getElementById("speed-value").textContent = fields.speed.value;
    document.getElementById("font-value").textContent = fields.fontSize.value;
    document.getElementById("line-value").textContent = Number(fields.lineHeight.value).toFixed(2);
    document.getElementById("width-value").textContent = fields.columnWidth.value;
  }

  function persistSettings() {
    store.saveSettings(collectSettings());
    refreshReadouts();
  }

  function refreshCount() {
    const count = store.wordCount(textInput.value);
    wordCount.textContent = count + (count === 1 ? " word" : " words");
  }

  function renderLibrary() {
    const scripts = store.loadScripts();
    library.innerHTML = "";
    if (!scripts.length) {
      const empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent = "No saved scripts yet.";
      library.appendChild(empty);
      return;
    }
    scripts.forEach(function (script) {
      const item = document.createElement("li");
      item.className = "library-item";
      const meta = document.createElement("div");
      const title = document.createElement("p");
      title.textContent = script.name || "Untitled script";
      const detail = document.createElement("small");
      const when = new Date(script.updated);
      detail.textContent = store.wordCount(script.text) + " words · " + when.toLocaleString();
      meta.appendChild(title);
      meta.appendChild(detail);
      const actions = document.createElement("div");
      actions.className = "library-actions";
      const load = document.createElement("button");
      load.type = "button";
      load.className = "btn tiny";
      load.textContent = "Load";
      load.addEventListener("click", function () {
        currentId = script.id;
        nameInput.value = script.name || "";
        textInput.value = script.text || "";
        refreshCount();
      });
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "btn tiny danger";
      remove.textContent = "Delete";
      remove.addEventListener("click", function () {
        if (!confirm("Delete this saved script?")) return;
        store.saveScripts(store.loadScripts().filter(function (item) {
          return item.id !== script.id;
        }));
        if (currentId === script.id) currentId = null;
        renderLibrary();
      });
      actions.appendChild(load);
      actions.appendChild(remove);
      item.appendChild(meta);
      item.appendChild(actions);
      library.appendChild(item);
    });
  }

  function saveCurrent() {
    const text = textInput.value;
    const name = nameInput.value.trim() || "Untitled script";
    const scripts = store.loadScripts();
    const now = new Date().toISOString();
    if (!currentId) currentId = store.uid();
    const existing = scripts.findIndex(function (script) { return script.id === currentId; });
    const record = { id: currentId, name: name, text: text, updated: now };
    if (existing >= 0) scripts[existing] = record;
    else scripts.unshift(record);
    store.saveScripts(scripts);
    nameInput.value = name;
    renderLibrary();
  }

  function openPrompter() {
    if (!textInput.value.trim()) {
      alert("Paste a script before opening the prompter.");
      return;
    }
    persistSettings();
    store.saveSession({
      id: currentId,
      name: nameInput.value.trim() || "Untitled script",
      text: textInput.value,
      settings: collectSettings()
    });
    window.location.href = "/prompter";
  }

  document.getElementById("save-script").addEventListener("click", saveCurrent);
  document.getElementById("open-prompter").addEventListener("click", openPrompter);
  document.getElementById("clear-text").addEventListener("click", function () {
    textInput.value = "";
    nameInput.value = "";
    currentId = null;
    refreshCount();
  });
  document.getElementById("load-sample").addEventListener("click", function () {
    nameInput.value = "Sample script";
    currentId = null;
    textInput.value = [
      "Welcome. This is your teleprompter.",
      "",
      "Look at the amber guide line. The words move up to meet it, so your eyes can stay still.",
      "",
      "Press space to pause. Press space again to resume.",
      "",
      "Click any word to jump. The setting on the edit page decides whether that jump keeps rolling or waits.",
      "",
      "Blank lines are kept. Use them when you want a breath between thoughts.",
      "",
      "When you are ready, save this script, or replace it with your own."
    ].join("\n");
    refreshCount();
  });
  document.getElementById("export-library").addEventListener("click", function () {
    const blob = new Blob([JSON.stringify(store.loadScripts(), null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "teleprompter-scripts.json";
    link.click();
    URL.revokeObjectURL(link.href);
  });
  document.getElementById("import-library").addEventListener("click", function () {
    document.getElementById("import-file").click();
  });
  document.getElementById("import-file").addEventListener("change", function (event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const incoming = JSON.parse(String(reader.result));
        if (!Array.isArray(incoming)) throw new Error("Expected a list of scripts.");
        const cleaned = incoming.filter(function (script) {
          return script && typeof script.text === "string";
        }).map(function (script) {
          return {
            id: script.id || store.uid(),
            name: script.name || "Imported script",
            text: script.text,
            updated: script.updated || new Date().toISOString()
          };
        });
        store.saveScripts(cleaned.concat(store.loadScripts()));
        renderLibrary();
      } catch (err) {
        alert("That file could not be imported.");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  });

  Object.keys(fields).forEach(function (key) {
    fields[key].addEventListener("input", persistSettings);
    fields[key].addEventListener("change", persistSettings);
  });
  textInput.addEventListener("input", refreshCount);

  const session = store.loadSession();
  if (session) {
    currentId = session.id || null;
    nameInput.value = session.name || "";
    textInput.value = session.text || "";
  }
  applySettings(settings);
  refreshCount();
  renderLibrary();
})();
