// Campaign rewards are cosmetic, deterministic and separate from weekly XP.
// No weight, food, exercise-volume, or sleep measurements affect rewards.
import {scoreDay,seasonStart,type GameDay,type ScorePlan} from "./game";
export const rivals=[
 {id:"trailhead",name:"New Arrival",symbol:"🧢",color:"#70a8f5",stars:0,subtitle:"Fresh in town"},
 {id:"scout",name:"Street Rookie",symbol:"📱",color:"#64d0ae",stars:1,subtitle:"Starting to make a name"},
 {id:"spark",name:"Local Hustler",symbol:"🔑",color:"#f5ca68",stars:4,subtitle:"Making things happen"},
 {id:"warden",name:"Wheelman",symbol:"🚘",color:"#8bbcf7",stars:8,subtitle:"Moving up in the city"},
 {id:"ranger",name:"The Fixer",symbol:"🕶️",color:"#91d6a0",stars:15,subtitle:"Getting it done"},
 {id:"mage",name:"Crew Chief",symbol:"🤝",color:"#c1a9f2",stars:25,subtitle:"Running the crew"},
 {id:"phoenix",name:"Shot Caller",symbol:"📞",color:"#f2a970",stars:40,subtitle:"Calling your own shots"},
 {id:"navigator",name:"The Boss",symbol:"💼",color:"#6edee5",stars:60,subtitle:"Running the operation"},
 {id:"astral",name:"Power Broker",symbol:"🏙️",color:"#d3a9ff",stars:90,subtitle:"Building your network"},
 {id:"crown",name:"Kingpin",symbol:"🏦",color:"#f4d271",stars:130,subtitle:"A reputation that speaks for itself"},
 {id:"dragon",name:"City Mogul",symbol:"🏢",color:"#ffaf99",stars:180,subtitle:"An empire of your own"},
 {id:"legend",name:"Untouchable",symbol:"🏆",color:"#a1faf5",stars:250,subtitle:"The top of the city"}
] as const;
export type Reward=typeof rivals[number];
const challenges=[
 {id:"chores",name:"Property upkeep",detail:"Meet your chosen chore goal."},
 {id:"habits",name:"Put in work",detail:"Meet your chosen habit goal."},
 {id:"reflect",name:"Debrief",detail:"Write a short reflection."}
] as const;
export function campaignDay(date:string,d:GameDay={},plan:ScorePlan){
 const qs=scoreDay(d,plan).quests;
 const met=(id:string)=>qs.some(q=>q.id===id&&q.status==="met");
 const available=challenges.filter(c=>qs.some(q=>q.id===c.id&&q.status!=="off"));
 // Deterministic rotation, no rerolls or random prizes. Always includes reflection.
 const serial=Math.floor(Date.parse(date+"T12:00:00Z")/86400000);
 const challenge=available[((serial%available.length)+available.length)%available.length];
 const daily=[met("chores"),met("habits"),met("reflect")].filter(Boolean).length;
 const bonus=!!challenge&&met(challenge.id);
 return {stars:daily+Number(bonus),challenge,bonus,routine:daily>0,checklist:met("chores")||met("habits"),reflect:met("reflect")};
}
type Week={days:number;checklist:number;reflect:number;stars:number};
const blank=():Week=>({days:0,checklist:0,reflect:0,stars:0});
export const BOSS_REWARD=5;
function bossCleared(w:Week){return w.days>=3&&w.checklist>=3&&w.reflect>=2;}
export function campaignStats(days:Record<string,GameDay>,today:string,plan:ScorePlan,existing:unknown=[]){
 const weeks=new Map<string,Week>();let base=0;
 for(const [date,d] of Object.entries(days)){
  if(date>today||!/^\d{4}-\d{2}-\d{2}$/.test(date))continue;
  const result=campaignDay(date,d,plan),key=seasonStart(date),w=weeks.get(key)||blank();
  w.days+=Number(result.routine);w.checklist+=Number(result.checklist);w.reflect+=Number(result.reflect);w.stars+=result.stars;
  weeks.set(key,w);base+=result.stars;
 }
 const week=weeks.get(seasonStart(today))||blank();
 const cleared=[...weeks.values()].filter(bossCleared).length;
 const stars=base+cleared*BOSS_REWARD;
 const prior=new Set(Array.isArray(existing)?existing.filter(id=>typeof id==="string"):[]);
 const unlocked=rivals.filter(r=>stars>=r.stars||prior.has(r.id));
 const next=rivals.find(r=>!unlocked.some(u=>u.id===r.id));
 const last=unlocked[unlocked.length-1];
 return {stars,base,weekStars:week.stars+(bossCleared(week)?BOSS_REWARD:0),cleared,week,boss:bossCleared(week),unlocked,next,last};
}
