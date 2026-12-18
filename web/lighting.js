// The studio and the wallpaper both use the local wall clock. Local minutes
// avoid assuming that each calendar day lasts exactly 24 elapsed hours.
(() => {
 const periods=Object.freeze(['dawn','day','dusk','night']);
 const defaults=Object.freeze([300,480,1020,1200]);
 function validStarts(a){
  return Array.isArray(a)&&a.length===4&&periods.every((_,i)=>
   Number.isInteger(a[i])&&a[i]>=0&&a[i]<1440&&(i===0||a[i]>a[i-1]));
 }
 function hhmm(min){
  return [Math.floor(min/60),min%60].map(n=>String(n).padStart(2,'0')).join(':');
 }
 function resolveLight(time,starts,localDate=new Date()){
  if(periods.includes(time))return {period:time,next:null,at:null};
  if(!validStarts(starts))starts=defaults;
  const now=localDate.getHours()*60+localDate.getMinutes();
  const i=starts.findIndex(at=>at>now);
  const next=i===-1?0:i;
  return {period:periods[(next+3)%4],next:periods[next],at:hhmm(starts[next])};
 }
 const lighting=Object.freeze({periods,defaults,validStarts,hhmm,resolveLight});
 if(typeof module!=='undefined'&&module.exports)module.exports=lighting;
 else window.lighting=lighting;
})();
