export function goalProgress(days:Record<string,{weight?:number|null}>,today:string,goal?:number|null){
 const weights=Object.entries(days).filter(([date,day])=>/^\d{4}-\d{2}-01$/.test(date)&&date<=today&&typeof day.weight==="number"&&Number.isFinite(day.weight)&&day.weight>0).sort(([a],[b])=>a.localeCompare(b));
 const first=weights[0],last=weights.at(-1),start=first?.[1].weight??null,latest=last?.[1].weight??null;
 const target=typeof goal==="number"&&Number.isFinite(goal)&&goal>0?goal:null;
 const difference=latest!==null&&target!==null?Math.round(Math.abs(latest-target)*10)/10:null;
 const reached=difference!==null&&difference<0.05;
 const percent=start!==null&&latest!==null&&target!==null?(Math.abs(target-start)<0.05?(reached?100:null):Math.round(Math.max(0,Math.min(1,(latest-start)/(target-start)))*100)):null;
 const status=target===null?"Set a personal goal":latest===null?"Add a monthly check-in":reached?"At recorded goal":start!==null&&(target-start)*(latest-target)>0?"Past recorded goal":latest>target?"Above recorded goal":"Below recorded goal";
 return {start,latest,target,difference,percent,status,startDate:first?.[0]??null,latestDate:last?.[0]??null};
}
