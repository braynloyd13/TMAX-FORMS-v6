
(function(){
 const KEY="tmaxSuiteTypography";
 const DEFAULTS={
  font:"Arial,Helvetica,sans-serif",baseSize:"15",titleSize:"38",
  headingSize:"20",tableSize:"13",labelSize:"14",rowPadding:"8",
  sectionPadding:"30",radius:"11",zoom:"1",
  paper:"A4",orientation:"portrait",margin:"12"
 };
 const PRESETS={
  tmax:{font:"'Aptos','Segoe UI',Arial,sans-serif",baseSize:"15",titleSize:"38",headingSize:"20",tableSize:"13",labelSize:"14",rowPadding:"8",sectionPadding:"30",radius:"11",zoom:"1",paper:"A4",orientation:"portrait",margin:"12"},
  iso:{font:"Arial,Helvetica,sans-serif",baseSize:"12",titleSize:"32",headingSize:"18",tableSize:"10",labelSize:"12",rowPadding:"6",sectionPadding:"24",radius:"6",zoom:"1",paper:"A4",orientation:"portrait",margin:"12"},
  presentation:{font:"'Segoe UI',Arial,sans-serif",baseSize:"18",titleSize:"48",headingSize:"24",tableSize:"15",labelSize:"16",rowPadding:"12",sectionPadding:"38",radius:"18",zoom:"1",paper:"A3",orientation:"landscape",margin:"10"},
  compact:{font:"Arial,Helvetica,sans-serif",baseSize:"11",titleSize:"28",headingSize:"16",tableSize:"9",labelSize:"11",rowPadding:"5",sectionPadding:"18",radius:"6",zoom:"0.9",paper:"A3",orientation:"landscape",margin:"8"}
 };
 function read(){
  try{return Object.assign({},DEFAULTS,JSON.parse(localStorage.getItem(KEY)||"{}"))}
  catch(e){return Object.assign({},DEFAULTS)}
 }
 function values(){
  return{
   font:tmFont.value,baseSize:tmBaseSize.value,titleSize:tmTitleSize.value,
   headingSize:tmHeadingSize.value,tableSize:tmTableSize.value,
   labelSize:tmLabelSize.value,rowPadding:tmRowPadding.value,
   sectionPadding:tmSectionPadding.value,radius:tmRadius.value,
   zoom:tmZoom.value,paper:tmPaper.value,orientation:tmOrientation.value,
   margin:tmMargin.value
  }
 }
 function fill(s){
  tmFont.value=s.font;tmBaseSize.value=s.baseSize;tmTitleSize.value=s.titleSize;
  tmHeadingSize.value=s.headingSize;tmTableSize.value=s.tableSize;
  tmLabelSize.value=s.labelSize;tmRowPadding.value=s.rowPadding;
  tmSectionPadding.value=s.sectionPadding;tmRadius.value=s.radius;
  tmZoom.value=s.zoom;tmPaper.value=s.paper;tmOrientation.value=s.orientation;
  tmMargin.value=s.margin
 }
 function pageDimensions(paper,orientation){
  let w=210,h=297;
  if(paper==="A3"){w=297;h=420}
  if(paper==="letter"){w=215.9;h=279.4}
  if(orientation==="landscape"){const t=w;w=h;h=t}
  return {w,h}
 }
 function apply(s){
  const d=pageDimensions(s.paper,s.orientation);
  const r=document.documentElement.style;
  r.setProperty("--suite-font-family",s.font);
  r.setProperty("--suite-base-size",s.baseSize+"px");
  r.setProperty("--suite-title-size",s.titleSize+"px");
  r.setProperty("--suite-heading-size",s.headingSize+"px");
  r.setProperty("--suite-table-size",s.tableSize+"px");
  r.setProperty("--suite-label-size",s.labelSize+"px");
  r.setProperty("--suite-row-padding",s.rowPadding+"px");
  r.setProperty("--suite-section-padding",s.sectionPadding+"px");
  r.setProperty("--suite-radius",s.radius+"px");
  r.setProperty("--suite-zoom",s.zoom);
  r.setProperty("--suite-paper-width",d.w+"mm");
  r.setProperty("--suite-paper-height",d.h+"mm");
  r.setProperty("--suite-print-margin",s.margin+"mm");
  let st=document.getElementById("suitePrintSettings");
  if(!st){st=document.createElement("style");st.id="suitePrintSettings";document.head.appendChild(st)}
  st.textContent=`@page{size:${s.paper} ${s.orientation};margin:${s.margin}mm}`;
 }
 window.openTypographyManager=function(){fill(read());typographyManager.classList.remove("hidden")}
 window.closeTypographyManager=function(){typographyManager.classList.add("hidden")}
 window.saveTypography=function(){
  const s=values();localStorage.setItem(KEY,JSON.stringify(s));apply(s);
  closeTypographyManager();
  localStorage.setItem("tmaxSuiteActivity",JSON.stringify({
   module:"Suite Settings",action:"Typography and print layout updated",
   time:new Date().toISOString()
  }))
 }
 window.resetTypography=function(){fill(DEFAULTS);apply(DEFAULTS);localStorage.removeItem(KEY)}
 window.applyTypographyPreset=function(name){
  const s=PRESETS[name]||DEFAULTS;fill(s);apply(s)
 }
 document.addEventListener("DOMContentLoaded",()=>{
  apply(read());
  ["tmFont","tmBaseSize","tmTitleSize","tmHeadingSize","tmTableSize",
   "tmLabelSize","tmRowPadding","tmSectionPadding","tmRadius","tmZoom",
   "tmPaper","tmOrientation","tmMargin"].forEach(id=>{
    document.getElementById(id)?.addEventListener("change",()=>apply(values()))
  })
 });
 window.addEventListener("beforeprint",()=>apply(read()));
})();
