const configuredApiOrigin = String(import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");

// The storefront and its API are served by the same Node app on these domains.
// A leftover hosting API URL must not move private cookies to another site.
export function resolveApiOrigin(configured:string,hostname:string){
  return ['shashlik-like.ru','www.shashlik-like.ru'].includes(hostname.toLowerCase())?'':configured;
}
export const apiOrigin = resolveApiOrigin(configuredApiOrigin,typeof window==='undefined'?'':window.location.hostname);

export function apiUrl(path: string) {
  if (!path.startsWith("/")) throw new Error("API path must start with /");
  return `${apiOrigin}${path}`;
}

export function apiFetch(path: string, init?: RequestInit) {
  // Order submission may wait for notification adapters; never automatically retry a POST.
  const ms=path==='/api/orders'&&init?.method==='POST'?90000:path==='/api/bootstrap'?12000:20000;
  const deadline=typeof AbortSignal.timeout==='function'?AbortSignal.timeout(ms):fallbackSignal(ms);
  let signal=deadline;
  if(init?.signal){
    if(typeof AbortSignal.any==='function')signal=AbortSignal.any([init.signal,deadline]);
    else{const controller=new AbortController();for(const source of [init.signal,deadline]){if(source.aborted)controller.abort();else source.addEventListener('abort',()=>controller.abort(),{once:true});}signal=controller.signal;}
  }
  return fetch(apiUrl(path), {...init,signal});
}

function fallbackSignal(ms:number){const controller=new AbortController();setTimeout(()=>controller.abort(),ms);return controller.signal;}

let bootstrapInFlight:Promise<Response>|undefined;

// Reuse the public request started while the document and JS were downloading.
// A configured external API keeps its existing path; later reloads always fetch fresh data.
export function fetchBootstrap() {
 if(!bootstrapInFlight){
  const pending=loadBootstrap().finally(()=>{if(bootstrapInFlight===pending)bootstrapInFlight=undefined;});
  bootstrapInFlight=pending;
 }
 return bootstrapInFlight.then(response=>response.clone());
}
async function loadBootstrap() {
  const warmup = (window as Window & {__slBootstrap?: Promise<Response|null>}).__slBootstrap;
  delete (window as Window & {__slBootstrap?: Promise<Response|null>}).__slBootstrap;
  const response=!apiOrigin&&warmup?await warmup:await apiFetch('/api/bootstrap',{headers:{accept:'application/json'}});
  if(!response)throw Error('Bootstrap unavailable');
  // Share the complete body, not a consumed Response or just the initial headers.
  return new Response(await response.arrayBuffer(),{status:response.status,headers:response.headers});
}
