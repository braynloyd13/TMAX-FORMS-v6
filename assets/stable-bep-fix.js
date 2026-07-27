
(function(){
"use strict";

function addHeader(table){
  const row=table?.querySelector("thead tr");
  if(!row||row.querySelector(".stable-action-head"))return;
  const th=document.createElement("th");
  th.className="stable-action-head";
  th.textContent="Action";
  row.appendChild(th);
}
function addRemove(row){
  if(row.querySelector(".stable-action"))return;
  const td=document.createElement("td");
  td.className="stable-action";
  td.innerHTML='<button type="button" class="stable-remove">Remove</button>';
  td.querySelector("button").onclick=()=>{
    row.remove();
    document.dispatchEvent(new Event("input",{bubbles:true}));
  };
  row.appendChild(td);
}
function toolbar(section,id,items){
  if(!section||document.getElementById(id))return;
  const bar=document.createElement("div");
  bar.id=id;bar.className="stable-tools";
  items.forEach(item=>{
    const btn=document.createElement("button");
    btn.type="button";btn.className="stable-add";btn.textContent=item.label;btn.onclick=item.action;
    bar.appendChild(btn);
  });
  const body=section.querySelector(".section-body")||section;
  body.insertBefore(bar,body.firstChild);
}
function designRow(){
  const tr=document.createElement("tr");
  tr.innerHTML='<td><input placeholder="Phase / milestone"></td><td><input type="date"></td><td><input type="date"></td><td><select><option>Not Started</option><option>In Progress</option><option>Completed</option></select></td>';
  addRemove(tr);return tr;
}
function deliveryRow(){
  const tr=document.createElement("tr");
  tr.innerHTML='<td><input placeholder="Stage"></td><td><input placeholder="Deliverable"></td><td><input type="date"></td><td><select><option>Planned</option><option>Submitted</option><option>Approved</option></select></td>';
  addRemove(tr);return tr;
}
function responsibilityRow(){
  const tr=document.createElement("tr");
  tr.innerHTML='<td><input placeholder="BIM use"></td><td><input placeholder="Responsible party"></td><td><input placeholder="Abbreviation"></td>';
  addRemove(tr);return tr;
}
function lodOptions(){
  return '<option value=""></option><option>100</option><option>200</option><option>300</option><option>350</option><option>400</option><option>500</option>';
}
function lodRow(){
  const tr=document.createElement("tr");
  tr.innerHTML=`<td><input placeholder="Category"></td><td><input placeholder="Model element"></td><td><input placeholder="SD party"></td><td><select>${lodOptions()}</select></td><td><input placeholder="DD party"></td><td><select>${lodOptions()}</select></td><td><input placeholder="Permit party"></td><td><select>${lodOptions()}</select></td>`;
  addRemove(tr);return tr;
}
function repair(){
  const design=document.getElementById("designRows");
  const delivery=document.getElementById("deliveryRows");
  if(design&&delivery){
    addHeader(design.closest("table"));addHeader(delivery.closest("table"));
    [...design.rows].forEach(row=>{
      const first=row.cells[0];
      if(first&&!first.querySelector("input")){
        const value=first.textContent.trim();
        first.innerHTML=`<input value="${value.replace(/"/g,"&quot;")}">`;
      }
      addRemove(row);
    });
    [...delivery.rows].forEach(addRemove);
    toolbar(document.getElementById("milestones"),"stableMilestoneTools",[
      {label:"+ Add Design Milestone",action:()=>{const r=designRow();design.appendChild(r);r.querySelector("input").focus();}},
      {label:"+ Add Delivery Milestone",action:()=>{const r=deliveryRow();delivery.appendChild(r);r.querySelector("input").focus();}}
    ]);
  }

  const responsibility=document.getElementById("responsibilityRows");
  const lod=document.getElementById("lodRows");
  if(responsibility&&lod){
    addHeader(responsibility.closest("table"));addHeader(lod.closest("table"));
    [...responsibility.rows].forEach(addRemove);
    [...lod.rows].forEach(row=>{
      row.querySelectorAll("select").forEach(select=>{
        if(![...select.options].some(o=>o.value==="350")){
          const o=document.createElement("option");o.value="350";o.textContent="350";
          const before=[...select.options].find(x=>x.value==="400");
          select.insertBefore(o,before||null);
        }
      });
      addRemove(row);
    });
    toolbar(document.getElementById("modeluse"),"stableModelUseTools",[
      {label:"+ Add BIM Responsibility",action:()=>{const r=responsibilityRow();responsibility.appendChild(r);r.querySelector("input").focus();}},
      {label:"+ Add Model Element",action:()=>{const r=lodRow();lod.appendChild(r);r.querySelector("input").focus();}}
    ]);
  }

  const uses=document.getElementById("bimUses");
  if(uses){
    toolbar(document.getElementById("uses"),"stableUseTools",[
      {label:"+ Add BIM Use",action:()=>{
        const item=document.createElement("label");
        item.className="check stable-use";
        item.innerHTML='<input type="checkbox"><input type="text" placeholder="Enter BIM use"><button type="button" class="stable-use-remove">×</button>';
        item.querySelector("button").onclick=()=>item.remove();
        uses.appendChild(item);
        item.querySelector('input[type="text"]').focus();
      }}
    ]);
  }
}

if(document.readyState==="loading"){
  document.addEventListener("DOMContentLoaded",()=>setTimeout(repair,250),{once:true});
}else setTimeout(repair,250);

document.addEventListener("tmax-json-imported",()=>setTimeout(repair,100));
window.TMAXStableForms={repair};
})();
