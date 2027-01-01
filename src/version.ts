import manifest from "../version.json";
export const APP_NAME=manifest.name;
export const APP_BUILD=manifest.build;
export async function refreshBuild(currentUrl:string,fetchVersion:typeof fetch=fetch){
 const target=new URL(currentUrl);
 const versionUrl=new URL("version.json",target);
 versionUrl.searchParams.set("refresh",String(Date.now()));
 let build=APP_BUILD;
 const abort=new AbortController();
 const timer=setTimeout(()=>abort.abort(),5000);
 try{
  const response=await fetchVersion(versionUrl,{cache:"no-store",signal:abort.signal});
  if(response.ok){const info=await response.json();if(Number.isSafeInteger(info.build)&&info.build>=APP_BUILD)build=info.build;}
 }catch{/* The cache-busted refresh still works if metadata is unavailable. */}
 finally{clearTimeout(timer);}
 target.searchParams.set("v",String(build));
 target.searchParams.set("refresh",String(Date.now()));
 return target.href;
}
