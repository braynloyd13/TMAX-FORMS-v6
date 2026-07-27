
(function(){
const KEY="tmaxProfessionalPlotSettings";
const DEFAULTS={
  paper:"A4",orientation:"portrait",margin:"12",
  includeCover:true,showHeader:true,showFooter:true,showPageNumber:true,
  showWatermark:false,watermark:"DRAFT",watermarkOpacity:"0.08",
  printBackground:true,documentTitle:"",confidentiality:"Controlled Project Document"
};

function read(){
  try{return Object.assign({},DEFAULTS,JSON.parse(localStorage.getItem(KEY)||"{}"))}
  catch(e){return Object.assign({},DEFAULTS)}
}

function first(ids,fallback=""){
  for(const id of ids){
    const e=document.getElementById(id);
    const v=e ? String(e.value||e.textContent||"").trim() : "";
    if(v && v!=="PROJECT NAME")return v;
  }
  return fallback;
}

function detect(){
  return{
    title:first(["coverDocumentTitle"],document.querySelector("header h1")?.textContent||document.title||"Project Document"),
    project:first(["projectName","mainProjectName","projectName2","heroProjectInput"],"PROJECT NAME"),
    code:first(["projectCode"],""),
    doc:first(["documentNo","topDoc"],""),
    rev:first(["revisionNo","versionNumber","topRev"],""),
    status:first(["status","topStatus"],""),
    date:first(["effectiveDate","documentDate","registerDate","submissionDate","approvalDate"],new Date().toLocaleDateString())
  }
}

function form(){
  return{
    paper:plotPaper.value,orientation:plotOrientation.value,margin:plotMargin.value,
    includeCover:plotIncludeCover.checked,showHeader:plotShowHeader.checked,
    showFooter:plotShowFooter.checked,showPageNumber:plotPageNumber.checked,
    showWatermark:plotShowWatermark.checked,watermark:plotWatermark.value,
    watermarkOpacity:plotWatermarkOpacity.value,printBackground:plotBackground.checked,
    documentTitle:plotTitle.value,confidentiality:plotConfidentiality.value
  }
}

function fill(s){
  plotPaper.value=s.paper;plotOrientation.value=s.orientation;plotMargin.value=s.margin;
  plotIncludeCover.checked=s.includeCover;plotShowHeader.checked=s.showHeader;
  plotShowFooter.checked=s.showFooter;plotPageNumber.checked=s.showPageNumber;
  plotShowWatermark.checked=s.showWatermark;plotWatermark.value=s.watermark;
  plotWatermarkOpacity.value=s.watermarkOpacity;plotBackground.checked=s.printBackground;
  plotTitle.value=s.documentTitle||detect().title;plotConfidentiality.value=s.confidentiality
}

function apply(s){
  const meta=detect();
  document.body.classList.toggle("plot-hide-cover",!s.includeCover);
  document.body.classList.toggle("plot-show-header",s.showHeader);
  document.body.classList.toggle("plot-show-footer",s.showFooter);
  document.body.classList.toggle("plot-show-watermark",s.showWatermark);

  document.documentElement.style.setProperty("--plot-watermark",`"${s.watermark||""}"`);
  document.documentElement.style.setProperty("--plot-watermark-opacity",s.watermarkOpacity);

  let style=document.getElementById("professionalPlotPage");
  if(!style){style=document.createElement("style");style.id="professionalPlotPage";document.head.appendChild(style)}
  style.textContent=`@page{size:${s.paper} ${s.orientation};margin:${s.margin}mm}`;

  plotHeaderTitle.textContent=s.documentTitle||meta.title;
  plotHeaderMeta.textContent=[meta.doc,meta.rev].filter(Boolean).join(" · ");
  plotFooterProject.textContent=meta.project;
  plotFooterStatus.textContent=[meta.status,s.confidentiality].filter(Boolean).join(" · ");
  plotWatermarkText.textContent=s.watermark||"";

  previewTitle.textContent=s.documentTitle||meta.title;
  previewMeta.textContent=[meta.project,meta.doc,meta.rev].filter(Boolean).join(" · ");
  previewWatermark.textContent=s.showWatermark?s.watermark:"";
  previewHeader.style.display=s.showHeader?"block":"none";
  previewFooter.style.display=s.showFooter?"block":"none";
}

window.openProfessionalPlotting=function(){
  const s=read();fill(s);apply(form());plotOverlay.classList.remove("hidden")
}
window.closeProfessionalPlotting=function(){plotOverlay.classList.add("hidden")}
window.saveProfessionalPlotting=function(){
  const s=form();localStorage.setItem(KEY,JSON.stringify(s));apply(s);closeProfessionalPlotting()
}
window.printProfessionalDocument=function(){
  const s=form();localStorage.setItem(KEY,JSON.stringify(s));apply(s);closeProfessionalPlotting();
  if(typeof tmaxPrintDocument==="function")tmaxPrintDocument();else window.print()
}

document.addEventListener("DOMContentLoaded",()=>{
  const meta=detect();
  if(!read().documentTitle){
    const s=read();s.documentTitle=meta.title;localStorage.setItem(KEY,JSON.stringify(s))
  }
  apply(read());
  ["plotPaper","plotOrientation","plotMargin","plotIncludeCover","plotShowHeader",
   "plotShowFooter","plotPageNumber","plotShowWatermark","plotWatermark",
   "plotWatermarkOpacity","plotBackground","plotTitle","plotConfidentiality"]
   .forEach(id=>document.getElementById(id)?.addEventListener("input",()=>apply(form())));
});
window.addEventListener("beforeprint",()=>apply(read()));
})();
