(function(){
  "use strict";
  const REGISTRY_KEY="tmaxProjectRegistry";
  const LEGACY_ACTIVE_KEY="tmaxActiveProjectId";
  const V6_ACTIVE_KEY="TMAX_V6_ACTIVE_PROJECT";
  const GLOBAL_KEYS=new Set([
    REGISTRY_KEY,LEGACY_ACTIVE_KEY,V6_ACTIVE_KEY,"TMAX_V6_PROJECTS",
    "tmaxSuiteTypography","tmaxGlobalTheme","tmaxProjectManagerVersion"
  ]);

  const nativeGet=Storage.prototype.getItem;
  const nativeSet=Storage.prototype.setItem;
  const nativeRemove=Storage.prototype.removeItem;

  function queryProject(){
    try{return new URLSearchParams(location.search).get("project")||""}catch(e){return ""}
  }
  function getActiveId(){
    const queryId=queryProject();
    if(queryId){
      nativeSet.call(window.localStorage,V6_ACTIVE_KEY,queryId);
      nativeSet.call(window.localStorage,LEGACY_ACTIVE_KEY,queryId);
      return queryId;
    }
    const id=nativeGet.call(window.localStorage,V6_ACTIVE_KEY)||nativeGet.call(window.localStorage,LEGACY_ACTIVE_KEY)||"default-project";
    nativeSet.call(window.localStorage,V6_ACTIVE_KEY,id);
    nativeSet.call(window.localStorage,LEGACY_ACTIVE_KEY,id);
    return id;
  }
  function shouldNamespace(key){
    return !!key && !GLOBAL_KEYS.has(key) && key.startsWith("tmax");
  }
  function scoped(key){return `project:${getActiveId()}:${key}`}

  Storage.prototype.getItem=function(key){
    if(this===window.localStorage && shouldNamespace(key)){
      const value=nativeGet.call(this,scoped(key));
      if(value!==null)return value;
      const legacy=nativeGet.call(this,key);
      if(legacy!==null){nativeSet.call(this,scoped(key),legacy);return legacy}
      return null;
    }
    return nativeGet.call(this,key);
  };
  Storage.prototype.setItem=function(key,value){
    if(this===window.localStorage && shouldNamespace(key))return nativeSet.call(this,scoped(key),value);
    return nativeSet.call(this,key,value);
  };
  Storage.prototype.removeItem=function(key){
    if(this===window.localStorage && shouldNamespace(key))return nativeRemove.call(this,scoped(key));
    return nativeRemove.call(this,key);
  };

  window.TMAXProjectStorage={
    activeProjectId:getActiveId,
    rawGet:key=>nativeGet.call(window.localStorage,key),
    rawSet:(key,value)=>nativeSet.call(window.localStorage,key,value),
    rawRemove:key=>nativeRemove.call(window.localStorage,key)
  };
})();
