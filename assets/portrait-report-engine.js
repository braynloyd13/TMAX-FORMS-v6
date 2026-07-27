
(function () {
  "use strict";

  const nativePrint = window.print.bind(window);
  let reportNode = null;
  let printStyle = null;
  let printing = false;

  function esc(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function fieldText(el) {
    if (!el) return "";
    if (el.tagName === "SELECT") {
      const opt = el.options && el.selectedIndex >= 0 ? el.options[el.selectedIndex] : null;
      return opt ? opt.textContent.trim() : (el.value || "");
    }
    if (el.type === "checkbox" || el.type === "radio") return el.checked ? "Yes" : "No";
    if (el.matches("[contenteditable='true']")) return el.textContent.trim();
    return String(el.value ?? el.textContent ?? "").trim();
  }

  function cleanLabel(text) {
    return String(text || "")
      .replace(/\s+/g, " ")
      .replace(/[\n\r]+/g, " ")
      .trim();
  }

  function getTitle() {
    const titleInput = document.querySelector("#plotTitle,#documentTitle,#projectTitle");
    return (titleInput && titleInput.value.trim()) ||
      document.title.replace(/^TMAX\s*[-–—]?\s*/i, "") ||
      "TMAX BIM Project Document";
  }

  function getField(ids, fallback) {
    for (const id of ids) {
      const el = document.getElementById(id);
      const value = fieldText(el);
      if (value) return value;
    }
    return fallback || "";
  }

  function syncLiveFormState(source, clone) {
    const sourceControls = [...source.querySelectorAll("input,textarea,select,[contenteditable='true']")];
    const cloneControls = [...clone.querySelectorAll("input,textarea,select,[contenteditable='true']")];

    sourceControls.forEach((live, index) => {
      const copy = cloneControls[index];
      if (!copy) return;

      if (live.matches("[contenteditable='true']")) {
        copy.textContent = live.textContent;
        return;
      }

      if (live.tagName === "SELECT") {
        copy.selectedIndex = live.selectedIndex;
        [...copy.options].forEach((option, optionIndex) => {
          option.selected = optionIndex === live.selectedIndex;
          if (option.selected) option.setAttribute("selected", "selected");
          else option.removeAttribute("selected");
        });
        copy.value = live.value;
        return;
      }

      if (live.type === "checkbox" || live.type === "radio") {
        copy.checked = live.checked;
        if (live.checked) copy.setAttribute("checked", "checked");
        else copy.removeAttribute("checked");
        return;
      }

      copy.value = live.value;
      copy.setAttribute("value", live.value);
      if (live.tagName === "TEXTAREA") copy.textContent = live.value;
    });
  }

  function removeArtifacts(root) {
    const removeSelectors = [
      "script","style","button",".screen-only",".no-print",".actions",
      ".table-toolbar",".import-box",".typography-fab",".typography-overlay",
      ".bulk-column-fab",".bulk-column-overlay",".plot-fab",".plot-overlay",
      ".modal-bg",".modal",".admin-toolbar",".floating",".floating-badge",
      ".status-badge",".print-header",".print-footer",
      ".print-document-header",".print-document-footer",
      ".print-document-watermark","[data-print-overlay]","[data-floating]"
    ];
    root.querySelectorAll(removeSelectors.join(",")).forEach(el => el.remove());

    root.querySelectorAll("*").forEach(el => {
      const txt = cleanLabel(el.textContent).toLowerCase();
      const cls = String(el.className || "").toLowerCase();
      const id = String(el.id || "").toLowerCase();
      if (
        txt === "after eir" ||
        txt === "page 0" ||
        cls.includes("watermark") ||
        id.includes("watermark")
      ) el.remove();
    });
  }

  function createCover(title) {
    const project = getField(["projectName","projectTitle","coverProject","project"], "Project Document");
    const projectCode = getField(["projectCode","projectNo","projectNumber"], "—");
    const revision = getField(["revision","rev","documentRevision"], "DRAFT");
    const status = getField(["status","documentStatus"], "Controlled Project Document");
    const date = new Date().toLocaleDateString(undefined, {
      year:"numeric", month:"long", day:"numeric"
    });

    const cover = document.createElement("section");
    cover.className = "v5-cover";
    cover.innerHTML = `
      <div class="v5-cover-blue"></div>
      <div class="v5-cover-orange"></div>
      <div class="v5-cover-content">
        <img src="../assets/TMAX_Logo.png" alt="TMAX">
        <div class="v5-kicker">BIM INFORMATION MANAGEMENT</div>
        <h1>${esc(title)}</h1>
        <h2>${esc(project)}</h2>
        <table>
          <tr><th>Project Code</th><td>${esc(projectCode)}</td></tr>
          <tr><th>Revision</th><td>${esc(revision)}</td></tr>
          <tr><th>Status</th><td>${esc(status)}</td></tr>
          <tr><th>Report Date</th><td>${esc(date)}</td></tr>
        </table>
      </div>`;
    return cover;
  }

  function createStaticHeader(title) {
    const project = getField(["projectName","projectTitle","coverProject","project"], "");
    const code = getField(["projectCode","projectNo","projectNumber"], "");
    const revision = getField(["revision","rev","documentRevision"], "DRAFT");

    const header = document.createElement("header");
    header.className = "v5-static-header";
    header.innerHTML = `
      <div>
        <strong>${esc(project || title)}</strong>
        ${code ? `<span>${esc(code)}</span>` : ""}
      </div>
      <span>${esc(revision)}</span>`;
    return header;
  }

  function extractTableRecords(table) {
    const headerCells = [...(table.querySelectorAll("thead th").length
      ? table.querySelectorAll("thead tr:last-child th")
      : table.querySelectorAll("tr:first-child th, tr:first-child td"))];

    const headers = headerCells.map(th => cleanLabel(th.textContent));

    const rows = [...table.querySelectorAll("tbody tr")].filter(row => {
      const style = getComputedStyle(row);
      return !row.hidden && style.display !== "none";
    });

    return rows.map((row, rowIndex) => {
      const cells = [...row.children];
      const fields = cells.map((cell, i) => {
        const input = cell.querySelector("input,textarea,select,[contenteditable='true']");
        const value = input ? fieldText(input) : cleanLabel(cell.textContent);
        return {
          label: headers[i] || `Field ${i + 1}`,
          value
        };
      }).filter(f => {
        const label = f.label.toLowerCase();
        return !label.includes("action") && !label.includes("remove");
      });

      const idField = fields.find(f => /eir ref|reference|ref\b|id\b/i.test(f.label));
      return {
        title: idField && idField.value ? idField.value : `Record ${rowIndex + 1}`,
        fields
      };
    });
  }

  function groupRecordFields(record) {
    const first = [];
    const second = [];

    record.fields.forEach((field, index) => {
      const l = field.label.toLowerCase();
      if (
        /ambiguity|clarification|decision|status|notes|comment|approval|response/.test(l)
      ) second.push(field);
      else first.push(field);
    });

    if (!second.length && first.length > 6) {
      const midpoint = Math.ceil(first.length / 2);
      second.push(...first.splice(midpoint));
    }

    return { first, second };
  }

  function makeField(label, value) {
    const block = document.createElement("div");
    block.className = "v5-field";
    block.innerHTML = `
      <div class="v5-field-label">${esc(label)}</div>
      <div class="v5-field-value">${esc(value || "—").replace(/\n/g, "<br>")}</div>`;
    return block;
  }

  function createRecordCard(record, index) {
    const card = document.createElement("article");
    card.className = "v5-record-card";

    const heading = document.createElement("div");
    heading.className = "v5-record-heading";
    heading.innerHTML = `<span>${esc(record.title)}</span><small>Record ${index + 1}</small>`;
    card.appendChild(heading);

    const grouped = groupRecordFields(record);

    const sec1 = document.createElement("section");
    sec1.className = "v5-record-section";
    sec1.innerHTML = `<h3>Requirement Information</h3>`;
    grouped.first.forEach(f => sec1.appendChild(makeField(f.label, f.value)));
    card.appendChild(sec1);

    if (grouped.second.length) {
      const sec2 = document.createElement("section");
      sec2.className = "v5-record-section";
      sec2.innerHTML = `<h3>Clarification and Decision</h3>`;
      grouped.second.forEach(f => sec2.appendChild(makeField(f.label, f.value)));
      card.appendChild(sec2);
    }

    return card;
  }

  function convertWideTablesToPortrait(root) {
    [...root.querySelectorAll("table")].forEach(table => {
      const row = table.querySelector("thead tr:last-child") || table.querySelector("tr");
      const colCount = row ? row.children.length : 0;
      if (colCount < 7) return;

      const records = extractTableRecords(table);
      if (!records.length) return;

      const wrapper = document.createElement("section");
      wrapper.className = "v5-record-list";

      const title = table.closest(".section,.panel,.card")?.querySelector(".section-head,h2,h3")?.textContent ||
                    "Register Records";

      const head = document.createElement("div");
      head.className = "v5-register-title";
      head.textContent = cleanLabel(title);
      wrapper.appendChild(head);

      records.forEach((record, index) => {
        wrapper.appendChild(createRecordCard(record, index));
      });

      const tableWrap = table.closest(".table-wrap") || table;
      tableWrap.replaceWith(wrapper);
    });
  }

  function convertRemainingControls(root) {
    root.querySelectorAll("textarea").forEach(el => {
      const div = document.createElement("div");
      div.className = "v5-print-value v5-multiline";
      div.innerHTML = esc(el.value || "—").replace(/\n/g, "<br>");
      el.replaceWith(div);
    });

    root.querySelectorAll("select").forEach(el => {
      const div = document.createElement("div");
      div.className = "v5-print-value";
      div.textContent = fieldText(el) || "—";
      el.replaceWith(div);
    });

    root.querySelectorAll("input").forEach(el => {
      if (["button","submit","reset","file","hidden"].includes(el.type)) {
        el.remove();
        return;
      }
      const div = document.createElement("div");
      div.className = "v5-print-value";
      div.textContent = fieldText(el) || "—";
      el.replaceWith(div);
    });

    root.querySelectorAll("[contenteditable='true']").forEach(el => {
      el.removeAttribute("contenteditable");
      el.classList.add("v5-print-value");
    });
  }

  function cleanLayout(root) {
    root.querySelectorAll("*").forEach(el => {
      el.style.position = "static";
      el.style.inset = "auto";
      el.style.transform = "none";
      el.style.translate = "none";
      el.style.zIndex = "auto";
      el.style.maxHeight = "none";
      el.style.overflow = "visible";
    });

    root.querySelectorAll(".hidden").forEach(el => {
      if (el.tagName === "TR" || el.closest("tbody")) el.classList.remove("hidden");
      else el.remove();
    });
  }

  function buildReport() {
    destroyReport();

    const source = document.querySelector("main.main") ||
                   document.querySelector(".main") ||
                   document.querySelector("main") ||
                   document.body;

    const clone = source.cloneNode(true);
    syncLiveFormState(source, clone);
    removeArtifacts(clone);
    cleanLayout(clone);
    convertWideTablesToPortrait(clone);
    convertRemainingControls(clone);

    const title = getTitle();

    reportNode = document.createElement("div");
    reportNode.id = "tmax-v5-report";
    reportNode.appendChild(createCover(title));

    const body = document.createElement("div");
    body.className = "v5-report-body";
    body.appendChild(createStaticHeader(title));

    const content = document.createElement("main");
    content.className = "v5-report-content";
    content.appendChild(clone);
    body.appendChild(content);

    reportNode.appendChild(body);
    document.body.appendChild(reportNode);

    printStyle = document.createElement("style");
    printStyle.id = "tmax-v5-print-style";
    printStyle.textContent = `
      @page {
        size: A4 portrait;
        margin: 13mm 12mm 16mm;
      }

      #tmax-v5-report { display:none; }

      @media print {
        html,body {
          margin:0!important;
          padding:0!important;
          overflow:visible!important;
          background:#fff!important;
        }

        body > *:not(#tmax-v5-report) {
          display:none!important;
        }

        #tmax-v5-report {
          display:block!important;
          width:100%!important;
          margin:0!important;
          padding:0!important;
          font-family:Arial,Helvetica,sans-serif!important;
          color:#102033!important;
          font-size:9pt!important;
          line-height:1.35!important;
        }

        #tmax-v5-report * {
          box-sizing:border-box!important;
        }

        .v5-cover {
          height:268mm!important;
          page-break-after:always!important;
          display:flex!important;
          align-items:center!important;
          justify-content:center!important;
          position:relative!important;
          overflow:hidden!important;
          background:#fff!important;
        }

        .v5-cover-blue {
          position:absolute!important;
          left:0!important; top:0!important; bottom:0!important;
          width:14mm!important;
          background:#0d1a2b!important;
          print-color-adjust:exact!important;
          -webkit-print-color-adjust:exact!important;
        }

        .v5-cover-orange {
          position:absolute!important;
          right:0!important; top:0!important;
          width:75mm!important; height:7mm!important;
          background:#f47b20!important;
          print-color-adjust:exact!important;
          -webkit-print-color-adjust:exact!important;
        }

        .v5-cover-content {
          width:75%!important;
          text-align:center!important;
        }

        .v5-cover-content img {
          width:68mm!important;
          max-height:27mm!important;
          object-fit:contain!important;
          background:#000!important;
          padding:4mm 7mm!important;
        }

        .v5-kicker {
          margin-top:15mm!important;
          color:#607284!important;
          font-weight:800!important;
          letter-spacing:.13em!important;
          font-size:9pt!important;
        }

        .v5-cover h1 {
          margin:7mm 0 3mm!important;
          font-size:24pt!important;
          line-height:1.1!important;
          color:#0d1a2b!important;
        }

        .v5-cover h2 {
          margin:0 0 10mm!important;
          font-size:16pt!important;
          color:#17324f!important;
        }

        .v5-cover table {
          width:140mm!important;
          margin:auto!important;
          border-collapse:collapse!important;
          table-layout:fixed!important;
        }

        .v5-cover th,.v5-cover td {
          border:0.25mm solid #a7b6c5!important;
          padding:3mm 4mm!important;
        }

        .v5-cover th {
          width:45mm!important;
          text-align:left!important;
          background:#e7edf3!important;
          print-color-adjust:exact!important;
          -webkit-print-color-adjust:exact!important;
        }

        .v5-static-header {
          display:flex!important;
          justify-content:space-between!important;
          align-items:flex-end!important;
          margin:0 0 6mm!important;
          padding-bottom:2.5mm!important;
          border-bottom:0.35mm solid #73879a!important;
          break-after:avoid-page!important;
        }

        .v5-static-header > div {
          display:flex!important;
          flex-direction:column!important;
          gap:0.8mm!important;
        }

        .v5-static-header strong {
          font-size:10pt!important;
        }

        .v5-static-header span {
          font-size:7.5pt!important;
          color:#607284!important;
        }

        .v5-report-content .main,
        .v5-report-content main,
        .v5-report-content .section,
        .v5-report-content .panel,
        .v5-report-content .card,
        .v5-report-content .form-section {
          width:100%!important;
          max-width:none!important;
          margin:0 0 6mm!important;
          padding:0!important;
          overflow:visible!important;
          box-shadow:none!important;
        }

        .v5-report-content .hero {
          display:none!important;
        }

        .v5-register-title {
          margin:0 0 4mm!important;
          padding:3mm 4mm!important;
          background:#dfe7ef!important;
          border:0.25mm solid #8ea1b4!important;
          font-size:12pt!important;
          font-weight:800!important;
          print-color-adjust:exact!important;
          -webkit-print-color-adjust:exact!important;
        }

        .v5-record-card {
          border:0.3mm solid #8fa3b7!important;
          margin:0 0 7mm!important;
          break-inside:auto!important;
          page-break-inside:auto!important;
        }

        .v5-record-heading {
          display:flex!important;
          justify-content:space-between!important;
          align-items:center!important;
          padding:3mm 4mm!important;
          background:#17324f!important;
          color:#fff!important;
          font-size:11pt!important;
          font-weight:800!important;
          break-after:avoid-page!important;
          print-color-adjust:exact!important;
          -webkit-print-color-adjust:exact!important;
        }

        .v5-record-heading small {
          font-size:7pt!important;
          font-weight:600!important;
          opacity:.85!important;
        }

        .v5-record-section {
          padding:0 4mm 4mm!important;
        }

        .v5-record-section h3 {
          margin:4mm -4mm 3mm!important;
          padding:2.4mm 4mm!important;
          background:#e7edf3!important;
          border-top:0.25mm solid #a5b4c2!important;
          border-bottom:0.25mm solid #a5b4c2!important;
          font-size:9.5pt!important;
          color:#17324f!important;
          break-after:avoid-page!important;
          print-color-adjust:exact!important;
          -webkit-print-color-adjust:exact!important;
        }

        .v5-field {
          display:grid!important;
          grid-template-columns:48mm 1fr!important;
          border-left:0.25mm solid #c0cad4!important;
          border-top:0.25mm solid #c0cad4!important;
          break-inside:avoid-page!important;
        }

        .v5-field:last-child {
          border-bottom:0.25mm solid #c0cad4!important;
        }

        .v5-field-label,
        .v5-field-value {
          padding:2.5mm 3mm!important;
          border-right:0.25mm solid #c0cad4!important;
          overflow-wrap:anywhere!important;
          white-space:normal!important;
        }

        .v5-field-label {
          font-weight:800!important;
          background:#f2f5f8!important;
          color:#435466!important;
          print-color-adjust:exact!important;
          -webkit-print-color-adjust:exact!important;
        }

        .v5-field-value {
          min-height:8mm!important;
        }

        .v5-print-value {
          min-height:7mm!important;
          border:0.25mm solid #bcc8d3!important;
          padding:2mm 2.5mm!important;
          white-space:normal!important;
          overflow-wrap:anywhere!important;
        }

        .v5-multiline {
          min-height:12mm!important;
        }

        .v5-report-content table {
          width:100%!important;
          border-collapse:collapse!important;
          table-layout:fixed!important;
        }

        .v5-report-content thead {
          display:table-header-group!important;
        }

        .v5-report-content tr {
          break-inside:avoid-page!important;
        }

        .v5-report-content th,
        .v5-report-content td {
          border:0.25mm solid #899caf!important;
          padding:2mm!important;
          vertical-align:top!important;
          overflow-wrap:anywhere!important;
          white-space:normal!important;
        }

        .v5-report-content th {
          background:#dce5ee!important;
          font-weight:800!important;
          print-color-adjust:exact!important;
          -webkit-print-color-adjust:exact!important;
        }

        .v5-report-content h1,
        .v5-report-content h2,
        .v5-report-content h3,
        .v5-report-content h4,
        .v5-report-content .section-head {
          break-after:avoid-page!important;
        }
      }
    `;
    document.head.appendChild(printStyle);
  }

  function destroyReport() {
    if (reportNode) reportNode.remove();
    if (printStyle) printStyle.remove();
    reportNode = null;
    printStyle = null;
  }

  function printReport() {
    if (printing) return;
    printing = true;

    try {
      if (window.TMAX_V4 && typeof window.TMAX_V4.flush === "function") {
        window.TMAX_V4.flush();
      }

      buildReport();

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          nativePrint();
          setTimeout(() => {
            destroyReport();
            printing = false;
          }, 1200);
        });
      });
    } catch (error) {
      console.error("TMAX portrait report error:", error);
      destroyReport();
      printing = false;
      alert("The portrait report could not be prepared. Please reload the module and try again.");
    }
  }

  window.addEventListener("afterprint", () => {
    setTimeout(() => {
      destroyReport();
      printing = false;
    }, 100);
  });

  window.print = printReport;
  window.printProfessionalDocument = printReport;
  window.TMAXPrintEngine = {
    print: printReport,
    nativePrint,
    buildReport,
    destroyReport
  };
})();
