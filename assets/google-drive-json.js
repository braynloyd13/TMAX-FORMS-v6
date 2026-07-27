
(function(){
'use strict';

const moduleId=()=>((location.pathname.split('/').pop()||'index.html').replace(/\.html$/,'')||'dashboard');
const $=id=>document.getElementById(id);

function controls(){
  return [...document.querySelectorAll('input,select,textarea,[contenteditable="true"]')]
    .filter(e=>!e.closest('.tmax-json-toolbar')&&e.type!=='file'&&e.type!=='button'&&e.type!=='submit');
}

function keyFor(e,i){
  if(e.id)return'id:'+e.id;
  if(e.name)return'name:'+e.name+':'+i;
  const row=e.closest('tr'),cell=e.closest('td,th');
  if(row&&cell){
    const table=row.closest('table');
    const body=row.parentElement;
    const rowIndex=[...body.children].indexOf(row);
    const cellIndex=[...row.children].indexOf(cell);
    const controlIndex=[...cell.querySelectorAll('input,select,textarea,[contenteditable="true"]')].indexOf(e);
    return`table:${table?.id||body?.id||'table'}:${rowIndex}:${cellIndex}:${controlIndex}`;
  }
  const section=e.closest('section')?.id||'document';
  return`auto:${section}:${e.tagName}:${i}`;
}

function collect(){
  const fields={};
  controls().forEach((e,i)=>{
    fields[keyFor(e,i)]={
      value:e.matches('[contenteditable="true"]')?e.innerHTML:e.value,
      checked:(e.type==='checkbox'||e.type==='radio')?e.checked:undefined,
      tag:e.tagName,
      type:e.type||''
    };
  });

  const storage={};
  try{
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(key && /tmax|bep|eir|midp|tidp|project/i.test(key)){
        storage[key]=localStorage.getItem(key);
      }
    }
  }catch(e){}

  return{
    format:'TMAX-BIM-SUITE-JSON',
    version:2,
    moduleId:moduleId(),
    exportedAt:new Date().toISOString(),
    fields,
    localStorage:storage
  };
}

function restore(data){
  if(!data)throw new Error('The JSON file is empty or invalid.');

  // Support the current TMAX format.
  if(data.format==='TMAX-BIM-SUITE-JSON'){
    if(data.moduleId&&data.moduleId!==moduleId()){
      const proceed=confirm(`This JSON was exported from “${data.moduleId}”. Import it into “${moduleId()}” anyway?`);
      if(!proceed)return false;
    }

    if(data.localStorage){
      Object.entries(data.localStorage).forEach(([k,v])=>{
        try{localStorage.setItem(k,v)}catch(e){}
      });
    }

    const f=data.fields||{};
    controls().forEach((e,i)=>{
      const s=f[keyFor(e,i)];
      if(!s)return;
      if(e.matches('[contenteditable="true"]'))e.innerHTML=s.value||'';
      else if(e.type==='checkbox'||e.type==='radio')e.checked=!!s.checked;
      else if(s.value!==undefined)e.value=s.value;
      e.dispatchEvent(new Event('change',{bubbles:true}));
      e.dispatchEvent(new Event('input',{bubbles:true}));
    });
    document.dispatchEvent(new CustomEvent('tmax-json-imported',{detail:data}));
    return true;
  }

  // Support older BEP exports with fields/tables.
  if(data.fields||data.tables){
    if(data.fields){
      Object.entries(data.fields).forEach(([id,value])=>{
        const el=document.getElementById(id);
        if(!el)return;
        if(el.type==='checkbox'||el.type==='radio')el.checked=!!value;
        else el.value=value??'';
        el.dispatchEvent(new Event('input',{bubbles:true}));
        el.dispatchEvent(new Event('change',{bubbles:true}));
      });
    }

    if(data.tables){
      Object.entries(data.tables).forEach(([tbodyId,rows])=>{
        const tbody=document.getElementById(tbodyId);
        if(!tbody||!Array.isArray(rows))return;
        const existing=[...tbody.querySelectorAll('tr')];
        rows.forEach((values,rowIndex)=>{
          const row=existing[rowIndex];
          if(!row)return;
          const rowControls=[...row.querySelectorAll('input,select,textarea')];
          values.forEach((value,i)=>{
            const el=rowControls[i];
            if(!el)return;
            if(el.type==='checkbox'||el.type==='radio')el.checked=!!value;
            else el.value=value??'';
            el.dispatchEvent(new Event('input',{bubbles:true}));
            el.dispatchEvent(new Event('change',{bubbles:true}));
          });
        });
      });
    }
    return true;
  }

  throw new Error('This is not a supported TMAX BIM Suite JSON file.');
}

function setStatus(text,kind=''){
  const el=$('tmaxJsonStatus');
  if(!el)return;
  el.textContent=text;
  el.className='tmax-json-status '+kind;
  clearTimeout(setStatus.timer);
  setStatus.timer=setTimeout(()=>{
    el.textContent='';
    el.className='tmax-json-status';
  },3500);
}

function importJSON(file){
  if(!file)return;
  setStatus('Importing…','busy');
  const reader=new FileReader();

  reader.onload=()=>{
    try{
      const ok=restore(JSON.parse(reader.result));
      if(ok!==false){
        setStatus('JSON imported','ok');
        alert('JSON imported successfully.');
      }
    }catch(e){
      console.error(e);
      setStatus('Import failed','err');
      alert('Import failed: '+e.message);
    }finally{
      const input=$('tmaxJsonInput');
      if(input)input.value='';
    }
  };

  reader.onerror=()=>{
    setStatus('Import failed','err');
    alert('The selected JSON file could not be read.');
  };

  reader.readAsText(file);
}

function exportJSON(){
  try{
    setStatus('Exporting…','busy');
    if(window.TMAX_V4&&typeof window.TMAX_V4.flush==='function')window.TMAX_V4.flush();

    const data=collect();
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    const project=
      document.getElementById('projectCode')?.value ||
      document.getElementById('projectName')?.value ||
      'TMAX_Project';

    a.href=url;
    a.download=String(project).replace(/[^\w.-]+/g,'_')+'_'+moduleId()+'.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    setStatus('JSON exported','ok');
  }catch(e){
    console.error(e);
    setStatus('Export failed','err');
    alert('Export failed: '+e.message);
  }
}

function addUI(){
  document.querySelectorAll('.tmax-drive-toolbar,.tmax-drive-modal,.tmax-json-toolbar').forEach(el=>el.remove());

  document.body.insertAdjacentHTML('beforeend',`
    <div class="tmax-json-toolbar">
      <button id="tmaxImportJsonBtn" type="button" class="json-import">Import JSON</button>
      <button id="tmaxExportJsonBtn" type="button" class="json-export">Export JSON</button>
      <span class="tmax-json-status" id="tmaxJsonStatus"></span>
      <input id="tmaxJsonInput" type="file" accept="application/json,.json" hidden>
    </div>`);

  $('tmaxImportJsonBtn').onclick=()=>$('tmaxJsonInput').click();
  $('tmaxExportJsonBtn').onclick=exportJSON;
  $('tmaxJsonInput').onchange=e=>importJSON(e.target.files&&e.target.files[0]);
}

if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',addUI,{once:true});
}else{
  addUI();
}

window.TMAXJson={collect,restore,importJSON,exportJSON};
window.TMAXJsonImport=window.TMAXJson;
})();
