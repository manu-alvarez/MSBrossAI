"use client";
import {useState,useCallback,useRef,useEffect} from "react";
import type {SearchFilters,SearchResponse} from "@/types/schema";
import {apiUrl} from "@/lib/api";
export interface SearchOptions {initialQuery?:string;type?:"product"|"travel";origin?:string;destination?:string;transportMode?:"plane"|"train"|"car";}
export function useSearch(options:SearchOptions={}){
  const [query,setQuery]=useState(options.initialQuery||"");
  const [filters,setFilters]=useState<SearchFilters>({});
  const [selectedLayers,setSelectedLayers]=useState<(1|2|3)[]>([1,2,3]);
  const [results,setResults]=useState<SearchResponse|null>(null);
  const [isLoading,setLoading]=useState(false);
  const [error,setError]=useState<Error|null>(null);
  const active=useRef(false);
  const [config,setConfig]=useState<{enabled:boolean;siteKey:string;action:string;mode?:string;owner?:boolean}>({enabled:false,siteKey:"",action:"elite_search"});
  useEffect(()=>{
    const c=new AbortController();
    fetch(apiUrl("/app/elitescout/api/search/"),{cache:"no-store",signal:c.signal}).then(r=>r.ok?r.json():null).then(v=>{if(v?.enabled&&(v.owner===true||v.siteKey)&&v.action==="elite_search")setConfig(v);}).catch(()=>{});
    return()=>c.abort();
  },[]);
  const executeSearch=useCallback(async (depth:"basic"|"advanced",token:string,consent:boolean)=>{
    if(active.current||!config.enabled||(!config.owner&&!token)||!consent||!query.trim())return;
    active.current=true;setLoading(true);setError(null);setResults(null);
    try{
      const res=await fetch(apiUrl("/app/elitescout/api/search/"),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query:query.trim(),type:options.type||"product",depth,consent,turnstileToken:token}),signal:AbortSignal.timeout(60000)});
      const json=await res.json(); if(!res.ok||!json.success)throw new Error(json.error||"Búsqueda no disponible");
      setResults(json.data);
    }catch(e){setError(e instanceof Error?e:new Error("Búsqueda no disponible"));}
    finally{active.current=false;setLoading(false);}
  },[query,config.enabled,config.owner,options.type]);
  return {query,setQuery,filters,setFilters,selectedLayers,setSelectedLayers,results,isLoading,error,executeSearch,config};
}
