
(function(){
  function enhanceCheckboxes(){
    document.querySelectorAll('input[type="checkbox"],input[type="radio"]').forEach(input=>{
      const label=input.closest("label");
      if(label && !label.closest("td")){
        const known=["check","check-item","checkbox-item","option-card","toggle-card"];
        if(!known.some(c=>label.classList.contains(c))){
          label.classList.add("checkbox-item");
        }
      }
    });
  }

  document.addEventListener("DOMContentLoaded",enhanceCheckboxes);

  const observer=new MutationObserver(enhanceCheckboxes);
  document.addEventListener("DOMContentLoaded",()=>{
    observer.observe(document.body,{childList:true,subtree:true});
  });
})();
