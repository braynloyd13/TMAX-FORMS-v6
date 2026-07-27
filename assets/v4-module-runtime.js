(() => {
  "use strict";

  const params = new URLSearchParams(location.search);
  const projectId = params.get("project") || localStorage.getItem("TMAX_V6_ACTIVE_PROJECT") || "default-project";
  const moduleName = location.pathname.split("/").pop().replace(/\.html?$/i, "") || "module";
  const moduleKey = `${projectId}::${moduleName}`;
  const LOCAL_KEY = `TMAX_V63_SNAPSHOT::${moduleKey}`;
  const DB_NAME = "TMAX_BIM_SUITE_V6";
  const DOC_STORE = "moduleDocuments";
  let restoring = false;
  let saveTimer = 0;
  let lastSave = Promise.resolve();

  localStorage.setItem("TMAX_V6_ACTIVE_PROJECT", projectId);
  localStorage.setItem("tmaxActiveProjectId", projectId);

  function notify(status, text) {
    try { parent.postMessage({type:"tmax-v4-status", projectId, moduleName, status, text}, "*"); } catch (_) {}
    let badge = document.getElementById("tmax-save-status");
    if (!badge) {
      badge = document.createElement("div");
      badge.id = "tmax-save-status";
      badge.style.cssText = "position:fixed;right:14px;bottom:14px;z-index:2147483647;padding:7px 11px;border-radius:999px;background:#17324f;color:white;font:600 11px Segoe UI,Arial,sans-serif;box-shadow:0 3px 14px #0003;opacity:.92";
      document.body.appendChild(badge);
    }
    badge.textContent = text;
  }

  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 4);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("fields")) db.createObjectStore("fields", {keyPath:"key"});
        if (!db.objectStoreNames.contains(DOC_STORE)) db.createObjectStore(DOC_STORE, {keyPath:"key"});
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function editableFields() {
    return [...document.querySelectorAll("input,textarea,select,[contenteditable='true']")]
      .filter(el => el.type !== "file" && !el.closest("[data-no-save]"));
  }

  function elementPath(el) {
    if (el.id) return `#${CSS.escape(el.id)}`;
    const parts = [];
    let node = el;
    while (node && node !== document.body && parts.length < 9) {
      let part = node.tagName.toLowerCase();
      const parent = node.parentElement;
      if (parent) {
        const same = [...parent.children].filter(x => x.tagName === node.tagName);
        if (same.length > 1) part += `:nth-of-type(${same.indexOf(node)+1})`;
      }
      parts.unshift(part);
      node = parent;
    }
    return parts.join(" > ");
  }

  function capture() {
    const fields = editableFields().map((el, index) => ({
      id: el.id || "",
      name: el.name || "",
      path: elementPath(el),
      index,
      type: el.type || "",
      checked: (el.type === "checkbox" || el.type === "radio") ? !!el.checked : undefined,
      value: (!el.isContentEditable && el.type !== "checkbox" && el.type !== "radio") ? (el.value ?? "") : undefined,
      html: el.isContentEditable ? el.innerHTML : undefined
    }));

    // Preserve dynamically added table rows. Static tables are harmless and this
    // allows Add Row progress to survive refresh/project switching.
    const tableBodies = [...document.querySelectorAll("tbody")].map((el, index) => ({
      id: el.id || "",
      path: elementPath(el),
      index,
      html: el.innerHTML
    }));

    return {key:moduleKey, projectId, moduleName, version:3, updatedAt:Date.now(), tableBodies, fields};
  }

  function findElement(saved, collection) {
    if (saved.id) {
      const el = document.getElementById(saved.id);
      if (el) return el;
    }
    if (saved.path) {
      try { const el = document.querySelector(saved.path); if (el) return el; } catch (_) {}
    }
    return Number.isInteger(saved.index) ? collection[saved.index] || null : null;
  }

  function apply(snapshot) {
    if (!snapshot) return 0;
    let applied = 0;

    if (Array.isArray(snapshot.tableBodies)) {
      const bodies = [...document.querySelectorAll("tbody")];
      snapshot.tableBodies.forEach(saved => {
        const el = findElement(saved, bodies);
        if (el && typeof saved.html === "string" && el.innerHTML !== saved.html) {
          el.innerHTML = saved.html;
          applied++;
        }
      });
    }

    const current = editableFields();
    (snapshot.fields || []).forEach(saved => {
      const el = findElement(saved, current);
      if (!el) return;
      if (el.type === "checkbox" || el.type === "radio") el.checked = !!saved.checked;
      else if (el.isContentEditable) el.innerHTML = saved.html ?? "";
      else el.value = saved.value ?? "";
      applied++;
    });
    return applied;
  }

  function writeLocal(snapshot) {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(snapshot));
      return true;
    } catch (e) {
      console.error("Local snapshot failed", e);
      notify("error", "Local storage full");
      return false;
    }
  }

  function readLocal() {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || "null"); }
    catch (_) { return null; }
  }

  async function readDB() {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(DOC_STORE, "readonly");
        const req = tx.objectStore(DOC_STORE).get(moduleKey);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch (_) { return null; }
  }

  async function writeDB(snapshot) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DOC_STORE, "readwrite");
      tx.objectStore(DOC_STORE).put(snapshot);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("Save aborted"));
    });
  }

  function saveImmediate() {
    if (restoring) return Promise.resolve();
    const snapshot = capture();
    writeLocal(snapshot); // synchronous and immediate
    notify("saving", "Saved locally");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      lastSave = writeDB(snapshot).then(() => notify("saved", "Progress saved"))
        .catch(err => { console.error(err); notify("error", "Saved locally — backup pending"); });
    }, 180);
    return lastSave;
  }

  async function flush() {
    clearTimeout(saveTimer);
    if (restoring) return lastSave;
    const snapshot = capture();
    writeLocal(snapshot);
    lastSave = writeDB(snapshot).then(() => notify("saved", "Progress saved"))
      .catch(err => { console.error(err); notify("error", "Saved locally"); });
    return lastSave;
  }

  async function restore() {
    restoring = true;
    try {
      const local = readLocal();
      const db = await readDB();
      const snapshot = (!db || (local && local.updatedAt >= db.updatedAt)) ? local : db;
      if (!snapshot) { notify("ready", "Autosave enabled"); return; }
      for (const delay of [0, 100, 300, 700, 1400, 2500]) {
        if (delay) await new Promise(r => setTimeout(r, delay));
        apply(snapshot);
      }
      notify("saved", "Saved progress restored");
    } finally {
      restoring = false;
      document.dispatchEvent(new CustomEvent("tmax-v6-restored"));
    }
  }

  document.addEventListener("input", e => {
    if (e.target?.matches?.("input,textarea,select,[contenteditable='true']")) saveImmediate();
  }, true);
  document.addEventListener("change", e => {
    if (e.target?.matches?.("input,textarea,select,[contenteditable='true']")) saveImmediate();
  }, true);
  document.addEventListener("click", e => {
    if (e.target?.closest?.("button")) setTimeout(saveImmediate, 50);
  }, true);

  const observer = new MutationObserver(ms => {
    if (!restoring && ms.some(m => m.addedNodes.length || m.removedNodes.length)) {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(saveImmediate, 100);
    }
  });

  function start() {
    observer.observe(document.body, {childList:true, subtree:true});
    restore();
  }

  document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });
  window.addEventListener("pagehide", flush);
  window.addEventListener("beforeunload", () => { try { writeLocal(capture()); } catch (_) {} });
  window.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); flush(); }
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, {once:true});
  else start();

  window.TMAX_V4 = window.TMAX_V6 = {flush, restore, saveImmediate, captureDocument:capture, moduleKey, projectId, moduleName};
  try { parent.postMessage({type:"tmax-v4-module-ready",projectId,moduleName,module:moduleName,title:document.title},"*"); } catch (_) {}
})();
