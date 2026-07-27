
(function(){
  let tableMap=[];

  function cleanText(value){
    return String(value||"").replace(/\s+/g," ").trim();
  }

  function getTables(){
    return [...document.querySelectorAll("table")].filter(table=>{
      const bodyRows=table.querySelectorAll("tbody tr");
      const headers=table.querySelectorAll("thead th");
      return bodyRows.length && headers.length;
    });
  }

  function tableTitle(table,index){
    const section=table.closest(".section");
    const heading=
      section?.querySelector(".section-head span,.section-head,h2,h3")?.textContent ||
      table.closest(".panel")?.querySelector("h2,h3")?.textContent ||
      `Table ${index+1}`;
    return cleanText(heading);
  }

  function populateTables(){
    const tables=getTables();
    tableMap=tables.map((table,index)=>({table,title:tableTitle(table,index)}));
    bulkTableSelect.innerHTML=tableMap.map((item,index)=>
      `<option value="${index}">${index+1}. ${escapeHtml(item.title)}</option>`
    ).join("");
    populateColumns();
  }

  function populateColumns(){
    const selected=tableMap[Number(bulkTableSelect.value)||0];
    if(!selected){bulkColumnSelect.innerHTML="";return}
    const headers=[...selected.table.querySelectorAll("thead th")];
    bulkColumnSelect.innerHTML=headers.map((th,index)=>{
      const label=cleanText(th.textContent)||`Column ${index+1}`;
      return `<option value="${index}">${index+1}. ${escapeHtml(label)}</option>`;
    }).join("");
    updatePreview();
  }

  function escapeHtml(v){
    return String(v??"").replace(/[&<>"']/g,m=>({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    }[m]));
  }

  function getEditor(cell){
    return cell?.querySelector("input:not([type=button]):not([type=submit]),select,textarea");
  }

  function getCurrentValue(editor){
    if(!editor)return "";
    if(editor.type==="checkbox")return editor.checked ? "Yes" : "";
    return String(editor.value||"").trim();
  }

  function setEditorValue(editor,value){
    if(!editor)return false;

    if(editor.type==="checkbox"){
      const normalized=String(value).toLowerCase();
      editor.checked=["yes","true","1","checked","complete"].includes(normalized);
    }else if(editor.tagName==="SELECT"){
      const exists=[...editor.options].some(option=>option.value===value || option.text===value);
      if(!exists && value!==""){
        const option=document.createElement("option");
        option.value=value;
        option.textContent=value;
        editor.appendChild(option);
      }
      editor.value=value;
    }else{
      editor.value=value;
    }

    editor.dispatchEvent(new Event("input",{bubbles:true}));
    editor.dispatchEvent(new Event("change",{bubbles:true}));
    return true;
  }

  function matchingRows(table){
    const rows=[...table.querySelectorAll("tbody tr")];
    if(bulkScope.value==="visible"){
      return rows.filter(row=>row.style.display!=="none");
    }
    return rows;
  }

  function updatePreview(){
    const selected=tableMap[Number(bulkTableSelect.value)||0];
    if(!selected)return;
    const columnIndex=Number(bulkColumnSelect.value)||0;
    const header=selected.table.querySelectorAll("thead th")[columnIndex];
    const rows=matchingRows(selected.table);
    const editable=rows.filter(row=>getEditor(row.children[columnIndex])).length;
    bulkPreview.innerHTML=
      `<strong>${escapeHtml(cleanText(header?.textContent)||"Selected column")}</strong><br>`+
      `${editable} editable row(s) will be considered.`;
  }

  function openEditor(){
    populateTables();
    if(!tableMap.length){
      alert("No editable register table was found on this page.");
      return;
    }
    bulkValue.value="";
    bulkColumnOverlay.classList.remove("hidden");
    updatePreview();
  }

  function closeEditor(){
    bulkColumnOverlay.classList.add("hidden");
  }

  function applyBulkValue(){
    const selected=tableMap[Number(bulkTableSelect.value)||0];
    if(!selected)return;

    const columnIndex=Number(bulkColumnSelect.value)||0;
    const value=bulkValue.value;
    const mode=bulkOverwrite.value;
    const rows=matchingRows(selected.table);
    let changed=0,skipped=0;

    rows.forEach(row=>{
      const editor=getEditor(row.children[columnIndex]);
      if(!editor){skipped++;return}

      const current=getCurrentValue(editor);
      if(mode==="blank" && current!==""){skipped++;return}
      if(mode==="same" && current===value){skipped++;return}

      if(setEditorValue(editor,value))changed++;
    });

    closeEditor();

    const msg=`Updated ${changed} row(s)`+(skipped?`; skipped ${skipped}.`:"");
    alert(msg);

    if(typeof refresh==="function")refresh();
    if(typeof updateProgress==="function")updateProgress();
    if(typeof updateMIDPStatistics==="function")updateMIDPStatistics();
    if(typeof filterRows==="function")filterRows();
    if(typeof filterMIDPRegister==="function")filterMIDPRegister();
  }

  window.openBulkColumnEditor=openEditor;
  window.closeBulkColumnEditor=closeEditor;
  window.applyBulkColumnValue=applyBulkValue;

  document.addEventListener("DOMContentLoaded",()=>{
    bulkTableSelect?.addEventListener("change",populateColumns);
    bulkColumnSelect?.addEventListener("change",updatePreview);
    bulkScope?.addEventListener("change",updatePreview);
  });
})();
