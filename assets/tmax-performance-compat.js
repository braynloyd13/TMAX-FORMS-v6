
(function(){
"use strict";
if(window.tmaxPerf && typeof window.tmaxPerf.register === "function") return;

const registered = new Set();
let timer = 0;

function runRegistered(){
  clearTimeout(timer);
  timer = setTimeout(()=>{
    registered.forEach(fn=>{
      try{ fn(); }catch(err){ console.warn("TMAX deferred update failed:",err); }
    });
  },180);
}

window.tmaxPerf = {
  register(fn){
    if(typeof fn === "function") registered.add(fn);
  },
  unregister(fn){
    registered.delete(fn);
  },
  flush(){
    clearTimeout(timer);
    registered.forEach(fn=>{
      try{ fn(); }catch(err){ console.warn("TMAX update failed:",err); }
    });
  },
  debounce(fn,wait=180){
    let local=0;
    return function(...args){
      clearTimeout(local);
      local=setTimeout(()=>fn.apply(this,args),wait);
    };
  }
};

document.addEventListener("input",runRegistered,{passive:true});
document.addEventListener("change",runRegistered,{passive:true});
window.addEventListener("beforeprint",()=>window.tmaxPerf.flush());
})();
