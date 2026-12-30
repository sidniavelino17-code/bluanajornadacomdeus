import {useEffect,useState} from "react";
import {localDate} from "./bible";

export function useLocalDay(){
  const [now,setNow]=useState(()=>new Date());
  useEffect(()=>{
    let timer:number;
    const refresh=()=>{
      const date=new Date();
      setNow(previous=>localDate(previous)===localDate(date)?previous:date);
      const next=new Date(date);
      next.setHours(24,0,0,50);
      window.clearTimeout(timer);
      timer=window.setTimeout(refresh,Math.max(100,next.getTime()-date.getTime()));
    };
    refresh();
    window.addEventListener("focus",refresh);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{
      window.clearTimeout(timer);
      window.removeEventListener("focus",refresh);
      document.removeEventListener("visibilitychange",refresh);
    };
  },[]);
  return now;
}
