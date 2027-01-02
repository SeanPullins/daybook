"use client";
import React,{useState,useEffect,useRef,useMemo} from "react";
import {buildForecast,plusMonths,plusDays} from "./forecast";
import {scoreDay,xpForDay,gameStats,makePlan,validTheme,monthlyBonus,seasonXPForDay,MONTHLY_CHECKIN_XP,bonusProgress,EARLY_START_XP,ROUTINE_COMBO_XP,deductionOptions,deductionForDay,MISSED_COMMITMENT_XP,type DayReview,type Theme,type ScorePlan} from "./game";
import {taskLibrary,extraDefaults,addDefaultTasks,type LibraryTask} from "./tasks";
import {priorityList,carryPriorities,priorityChange,priorityManualCheck,PRIORITY_LIMIT} from "./priorities";
import {calorieEntries,calorieTotal,calorieCompleted,type CalorieEntry} from "./calories";
import {CalorieLedger} from "./calorie-ledger";
import {BurnDialog,EnergyDayPanel,EnergyReport} from "./energy-panel";
import {burnTotal} from "./energy-balance";
import {APP_NAME,APP_BUILD,refreshBuild} from "./version";
import {themes,darkThemes} from "./themes";
import {parseHealthFile,type HealthPreview} from "./health-import";
import {campaignDay,campaignStats,rivals,BOSS_REWARD,type Reward} from "./campaign";
import { CalendarDays, ChevronLeft, ChevronRight, Sun, Moon, Dumbbell, Footprints, Droplets, Smile, Scale, Utensils, Check, Plus, X, Settings, LayoutDashboard, ChartNoAxesColumnIncreasing, Target, ClipboardList, NotebookPen, Download, LockKeyhole, RefreshCw, CircleCheck, Trash2, Sparkles, Zap, Trophy, Palette, Gamepad2, BookOpen, House, Flame, ShieldCheck, Star, HeartPulse, ArrowRight, ChevronDown, Upload, Medal, CheckCircle2, Crown, Compass, Flag, Swords, BriefcaseBusiness, Pencil, ArrowUpRight, MinusCircle } from "lucide-react";

type Task={id:string;text:string;done:boolean};
type Habit={id:string;text:string;kind:"habit"|"chore"};
type Day={wake?:string;sleep?:number|null;movement?:string;minutes?:number|null;steps?:number|null;water?:number|null;energy?:number|null;calories?:number|null;calorieEntries?:CalorieEntry[];caloriesComplete?:boolean;burned?:number|null;burnedComplete?:boolean;weight?:number|null;checks?:Record<string,boolean>;tasks?:Task[];note?:string;scorePlan?:ScorePlan;priorities?:Task[];priorityAutoChecks?:Record<string,boolean>;dayReview?:DayReview|null};
type Prefs={name:string;habits:Habit[];wakeTarget?:string;movementTarget:number;weightGoal?:number|null;showWeight:boolean;showCalories:boolean;theme:Theme;gameMode:boolean;scoringVersion:number;wakeGrace:number;choreTarget:number;habitTarget:number;taskLibraryVersion:number;equippedReward?:string;rewardUnlocks?:string[];morningBonus?:boolean;bonusRulesVersion?:number;deductionsEnabled?:boolean};
type Tab="today"|"history"|"forecast"|"goals"|"settings"|"game";
type Field="wake"|"sleep"|"movement"|"steps"|"water"|"energy"|"calories"|"burned"|"weight"|"note";
const initial:Prefs={name:"",habits:[{id:"bed",text:"Make the bed",kind:"chore"},{id:"tidy",text:"Tidy up a space",kind:"chore"},{id:"dishes",text:"Dishes / kitchen reset",kind:"chore"},{id:"read",text:"Read or learn something",kind:"habit"},{id:"family",text:"Intentional family time",kind:"habit"},...extraDefaults],wakeTarget:"07:30",movementTarget:0,weightGoal:null,showWeight:true,showCalories:true,theme:"ocean",gameMode:true,scoringVersion:2,wakeGrace:15,choreTarget:3,habitTarget:2,taskLibraryVersion:1,equippedReward:"trailhead",rewardUnlocks:[],morningBonus:true,bonusRulesVersion:1,deductionsEnabled:true};
const dateKey=(d:Date)=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
const fromKey=(k:string)=>new Date(k+"T12:00:00");
const addDays=(k:string,n:number)=>{const d=fromKey(k);d.setDate(d.getDate()+n);return dateKey(d)};
const dateText=(k:string,options:Intl.DateTimeFormatOptions)=>fromKey(k).toLocaleDateString("en-US",options);
const todayKey=()=>dateKey(new Date());
const fmt=(n:number|null|undefined)=>n==null?"—":n.toLocaleString("en-US",{maximumFractionDigits:1});
const clock=(t?:string)=>{if(!t)return "—";const [h,m]=t.split(":").map(Number);return (h%12||12)+":"+String(m).padStart(2,"0")+" "+(h>=12?"PM":"AM")};
const id=()=>crypto.randomUUID();
const logged=(d?:Day)=>!!d&&Object.entries(d).some(([k,v])=>k==="scorePlan"||k==="priorityAutoChecks"||k==="caloriesComplete"||k==="burnedComplete"?false:k==="calorieEntries"?calorieEntries(d).length>0:k==="priorities"?priorityList(d).length>0:k==="checks"?Object.values(v as object).some(Boolean):k==="tasks"?(v as Task[]).length>0:v!==null&&v!==undefined&&v!=="");
const navItems=[{id:"today",name:"Today",icon:LayoutDashboard},{id:"history",name:"History",icon:ChartNoAxesColumnIncreasing},{id:"forecast",name:"Forecast",icon:Scale},{id:"goals",name:"Goals",icon:Target},{id:"game",name:"Career",icon:Gamepad2},{id:"settings",name:"Settings",icon:Settings}] as const;
const badgeIcons:Record<string,React.ElementType>={spark:Sparkles,calendar:CalendarDays,check:ShieldCheck,home:House,book:BookOpen,moon:Moon,flame:Flame,trophy:Trophy,sun:Sun};
const moodLabels=["","Drained","Low","Okay","Good","Great"];
const emojis=["😴","😕","😐","🙂","😄"];

export function Daybook({storageMode="cloud"}:{storageMode?:"cloud"|"local"}){
 const [today,setToday]=useState(todayKey);
 const [selected,setSelected]=useState(todayKey);
 const [tab,setTab]=useState<Tab>("today");
 const [days,setDays]=useState<Record<string,Day>>({});
 const [prefs,setPrefs]=useState<Prefs>(initial);
 const [loaded,setLoaded]=useState(false);
 const [status,setStatus]=useState("Loading your diary…");
 const [refreshing,setRefreshing]=useState(false);
 const [error,setError]=useState("");
 const [modal,setModal]=useState<Field|null>(null);
 const [draft,setDraft]=useState("");
 const [movement,setMovement]=useState("Walk");
 const [taskText,setTaskText]=useState("");
 const [priorityText,setPriorityText]=useState("");
 const [editingPriority,setEditingPriority]=useState<string|null>(null);
 const priorityInput=useRef<HTMLInputElement>(null);
 const [habitText,setHabitText]=useState("");
 const [libraryCategory,setLibraryCategory]=useState<LibraryTask["category"]>("Home");
 const [habitKind,setHabitKind]=useState<"habit"|"chore">("habit");
 const [prefDraft,setPrefDraft]=useState<Prefs>(initial);
 const [range,setRange]=useState<7|30>(7);
 const [toast,setToast]=useState("");
 const [rewardCelebration,setRewardCelebration]=useState<Reward|null>(null);
 const [themeFilter,setThemeFilter]=useState<"all"|"light"|"dark">("all");
 const [healthPreview,setHealthPreview]=useState<HealthPreview|null>(null);
 const [healthMessage,setHealthMessage]=useState("");
 const [healthBusy,setHealthBusy]=useState(false);
 const [healthRange,setHealthRange]=useState(90);
 const healthRef=useRef<HTMLInputElement>(null);
 const [showCompleted,setShowCompleted]=useState(true);
 const [todayMode,setTodayMode]=useState<"missions"|"log">("missions");
 const [scoreExpanded,setScoreExpanded]=useState(false);
 const [reviewExpanded,setReviewExpanded]=useState(false);
 const [reviewChores,setReviewChores]=useState(true);
 const [reviewPriorities,setReviewPriorities]=useState<string[]>([]);

 const toastTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const [month,setMonth]=useState(()=>todayKey().slice(0,7));
 const [weightInput,setWeightInput]=useState("");
 const [customDate,setCustomDate]=useState(()=>plusMonths(todayKey(),1));
 const [targetInput,setTargetInput]=useState("");
 const importRef=useRef<HTMLInputElement>(null);
 const dayRef=useRef<Record<string,Day>>({});
 const prefRef=useRef<Prefs>(initial);
 const queue=useRef<Promise<void>>(Promise.resolve());
 const unsaved=useRef(new Map<string,unknown>());
 const saving=useRef(0);
 const loadedOnce=useRef(false);

 async function load(){
  setError("");setStatus("Loading your diary…");
  try{
   let data:{days?:Record<string,Day>;settings?:Prefs|null};
   if(storageMode==="local"){
    data=JSON.parse(localStorage.getItem("daybook-v2")||"{}");
   }else{
    const r=await fetch("/api/data",{cache:"no-store"});
    if(r.status===401)throw new Error("Please sign in to open your private diary.");
    if(!r.ok) throw new Error("Couldn't load your diary. Try again.");
    data=await r.json() as {days?:Record<string,Day>;settings?:Prefs|null};
   }
   const old=data.settings;
   const oldHabits=Array.isArray(old?.habits)?old.habits:initial.habits;
   const libraryMigrated=old?.taskLibraryVersion!==1;
   const bonusMigrated=old?.bonusRulesVersion!==1;
   prefRef.current={...initial,...(old||{}),habits:libraryMigrated?addDefaultTasks(oldHabits):oldHabits,taskLibraryVersion:1,bonusRulesVersion:1,morningBonus:old?.morningBonus!==false,wakeTarget:old?.scoringVersion===2?old.wakeTarget:old?.wakeTarget||initial.wakeTarget,scoringVersion:2,theme:validTheme(old?.theme),gameMode:old?.gameMode!==false};
   const migratedPlan=makePlan(prefRef.current);
   dayRef.current=Object.fromEntries(Object.entries(data.days||{}).map(([k,d])=>[k,{...d,scorePlan:((libraryMigrated||bonusMigrated)&&k===todayKey())?migratedPlan:(d.scorePlan||(k<todayKey()?{...migratedPlan,bonusVersion:undefined}:migratedPlan))}]));
   if(storageMode==="local"&&(old?.scoringVersion!==2||libraryMigrated||bonusMigrated))localStorage.setItem("daybook-v2",JSON.stringify({days:dayRef.current,settings:prefRef.current}));
   setDays(dayRef.current);setPrefs(prefRef.current);setPrefDraft(prefRef.current);setWeightInput(String(dayRef.current[todayKey().slice(0,7)+"-01"]?.weight??""));setTargetInput(String(prefRef.current.weightGoal??""));
   setStatus("All changes saved");setLoaded(true);loadedOnce.current=true;
  }catch(e){setError(e instanceof Error?e.message:"Couldn't load your diary.");setStatus("Unable to connect");}
 }
 useEffect(()=>{setPriorityText("");setEditingPriority(null);setReviewExpanded(false);setReviewChores(true);setReviewPriorities([])},[selected]);
 useEffect(()=>{setToday(todayKey());setSelected(todayKey());load();const timer=setInterval(()=>setToday(todayKey()),60000);return()=>clearInterval(timer)},[]);
 useEffect(()=>{const t=themes.find(v=>v[0]===prefs.theme);document.querySelector("meta[name=theme-color]")?.setAttribute("content",t?.[2]||"#255fc8")},[prefs.theme]);
 useEffect(()=>{if(!modal)return;const close=(e:KeyboardEvent)=>{if(e.key==="Escape")setModal(null)};window.addEventListener("keydown",close);return()=>window.removeEventListener("keydown",close)},[modal]);
 function send(key:string,payload:unknown){
  unsaved.current.set(key,payload);saving.current++;setStatus("Saving…");setError("");
  queue.current=queue.current.catch(()=>{}).then(async()=>{
   try{
    if(storageMode==="local"){
     localStorage.setItem("daybook-v2",JSON.stringify({days:dayRef.current,settings:prefRef.current}));
    }else{
     const r=await fetch("/api/data",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
     if(!r.ok)throw new Error("Couldn't save your changes.");
    }
    if(unsaved.current.get(key)===payload)unsaved.current.delete(key);
   }catch{setError("Changes not saved. Retry to sync your diary.");}
   finally{saving.current--;setStatus(saving.current?"Saving…":unsaved.current.size?"Unsaved changes":"All changes saved");}
  });
 }
 async function refreshApp(){
  if(!loaded||saving.current>0||unsaved.current.size>0||refreshing)return;
  setRefreshing(true);
  try{
   const url=await refreshBuild(window.location.href);
   // A save may have started while checking for the latest build.
   if(saving.current>0||unsaved.current.size>0){setRefreshing(false);return;}
   window.location.replace(url);
  }catch{setRefreshing(false);setError("Couldn't refresh the app. Try again when your connection is available.");}
 }
 function retry(){if(!loadedOnce.current){load();return}for(const [key,payload] of [...unsaved.current])send(key,payload)}
 function updateDate(date:string,change:Partial<Day>){
  if(!loaded)return;
  const before=dayRef.current[date];
  const plan=before?.scorePlan||(date<today?{...makePlan(prefRef.current),bonusVersion:undefined}:makePlan(prefRef.current));
  const next={...before,...change,scorePlan:plan};
  if(before?.dayReview?.status==="reviewed"&&!Object.hasOwn(change,"dayReview")&&deductionForDay(next,plan).total>deductionForDay(before,plan).total)next.dayReview=null;
  const gained=seasonXPForDay(date,next,plan)-seasonXPForDay(date,before,plan);
  const beforeBonus=bonusProgress(before,plan),afterBonus=bonusProgress(next,plan);
  const previous=campaignStats(dayRef.current,today,plan,prefRef.current.rewardUnlocks);
  const updated=campaignStats({...dayRef.current,[date]:next},today,plan,previous.unlocked.map(r=>r.id));
  const newReward=updated.unlocked.filter(r=>!previous.unlocked.some(old=>old.id===r.id)).at(-1);
  const starGain=updated.stars-previous.stars;
  if(prefRef.current.gameMode&&(gained!==0||starGain>0||newReward||Object.hasOwn(change,"dayReview"))){
   const fromLedger=gameStats(dayRef.current,today,plan),toLedger=gameStats({...dayRef.current,[date]:next},today,plan);
   const xpDelta=date>=fromLedger.start?toLedger.xp-fromLedger.xp:(toLedger.ledger[date]?.net||0)-(fromLedger.ledger[date]?.net||0);
   const from=fromLedger,to=toLedger;
   const parts=[xpDelta!==0?(xpDelta>0?"+":"")+xpDelta+" XP":"",starGain>0?"+"+starGain+" REP":"",Object.hasOwn(change,"dayReview")?(change.dayReview?.status==="flex"?"Flex day · no deductions":change.dayReview?"Day reviewed":"Review reopened"):newReward?newReward.name+" unlocked!":!previous.boss&&updated.boss?"Operation complete!":to.level<from.level?"Weekly level "+to.level:to.level>from.level?"Level "+to.level+" unlocked!":afterBonus.early>beforeBonus.early?"5:30 bonus earned!":afterBonus.combo>beforeBonus.combo?"Routine combo complete!":monthlyBonus(date,next)>monthlyBonus(date,before)?"Monthly check-in complete!":"Mission progress!"].filter(Boolean);
   setToast(parts.join(" · "));if(toastTimer.current)clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setToast(""),3800);
   if(newReward)setRewardCelebration(newReward);
  }
  const earnedIds=updated.unlocked.map(r=>r.id);
  if(JSON.stringify(prefRef.current.rewardUnlocks||[])!==JSON.stringify(earnedIds)){
   prefRef.current={...prefRef.current,rewardUnlocks:earnedIds};setPrefs(prefRef.current);setPrefDraft(prefRef.current);send("settings",{type:"settings",data:prefRef.current});
  }
  dayRef.current={...dayRef.current,[date]:next};setDays(dayRef.current);
  send(date,{type:"day",date,data:next});
 }
 function updateDay(change:Partial<Day>){updateDate(selected,change);}
 function savePrefs(next:Prefs){
  if(!loaded)return;
  const oldPlan=makePlan(prefRef.current),newPlan=makePlan(next);
  const retained=campaignStats(dayRef.current,today,oldPlan,prefRef.current.rewardUnlocks).unlocked.map(r=>r.id);next={...next,rewardUnlocks:[...new Set([...retained,...(Array.isArray(next.rewardUnlocks)?next.rewardUnlocks:[])])]};
  prefRef.current=next;setPrefs(next);setPrefDraft(next);setTargetInput(String(next.weightGoal??""));
  if(JSON.stringify(oldPlan)!==JSON.stringify(newPlan)&&dayRef.current[today]){
   const current={...dayRef.current[today],scorePlan:newPlan};if(deductionForDay(current,newPlan).total>deductionForDay(dayRef.current[today],oldPlan).total)current.dayReview=null;dayRef.current={...dayRef.current,[today]:current};setDays(dayRef.current);
   send(today,{type:"day",date:today,data:current});
  }
  send("settings",{type:"settings",data:next});
 }
 function navigate(next:Tab){setShowCompleted(true);setTab(next);setPrefDraft(prefRef.current);if(typeof window!=="undefined")window.scrollTo({top:0,behavior:"smooth"})}
 const day=days[selected]||{};
 const tasks=day.tasks||[];
 const priorities=priorityList(day);
 const priorityDone=priorities.filter(p=>p.done).length;
 const priorityWeek=Array.from({length:7},(_,i)=>addDays(today,i-6)).reduce((n,k)=>n+priorityList(days[k]).filter(t=>t.done).length,0);
 const canCarry=priorities.length<PRIORITY_LIMIT&&priorityList(days[addDays(selected,-1)]).some(p=>!p.done&&!priorities.some(t=>t.text.trim().toLowerCase()===p.text.trim().toLowerCase()));
 const checkCount=prefs.habits.filter(h=>day.checks?.[h.id]).length+tasks.filter(t=>t.done).length;
 const totalTasks=prefs.habits.length+tasks.length;
 const completion=totalTasks?Math.round(checkCount/totalTasks*100):0;
 const scoringPlan=useMemo(()=>makePlan(prefs),[prefs]);
 const selectedPlan=day.scorePlan||(selected<today?{...scoringPlan,bonusVersion:undefined}:scoringPlan);
 const dailyScore=scoreDay(day,selectedPlan,selected<today);
 const bonuses=bonusProgress(day,selectedPlan);
 const dailyQuests=dailyScore.quests;
 const currentXP=dailyScore.earned;
 const nextQuest=dailyQuests.find(q=>q.status==="pending"||q.status==="partial");
 const nextXP=nextQuest?nextQuest.xp-nextQuest.earned:0;
 const game=useMemo(()=>gameStats(days,today,scoringPlan),[days,today,scoringPlan]);
 const deduction=deductionForDay(day,selectedPlan);
 const reviewOptions=deductionOptions(day,selectedPlan);
 const reviewed=day.dayReview?.version===1&&["reviewed","flex"].includes(day.dayReview.status);
 const dailyGross=currentXP+bonuses.total+monthlyBonus(selected,day);
 const appliedLoss=game.ledger[selected]?.deducted||0;
 const dailyNet=dailyGross-appliedLoss;
 const proposedReview:DayReview={version:1,status:"reviewed",includeChores:reviewChores,priorityIds:reviewPriorities};
 const proposedLoss=deductionForDay({...day,dayReview:proposedReview},selectedPlan).total;
 function startReview(){setReviewChores(day.dayReview?.status==="reviewed"?day.dayReview.includeChores:true);setReviewPriorities(day.dayReview?.status==="reviewed"&&Array.isArray(day.dayReview.priorityIds)?day.dayReview.priorityIds:[]);setReviewExpanded(true)}
 function saveReview(status:"reviewed"|"flex"){updateDay({dayReview:status==="flex"?{version:1,status:"flex",includeChores:false,priorityIds:[]}:proposedReview});setReviewExpanded(false)}
 const campaign=useMemo(()=>campaignStats(days,today,scoringPlan,prefs.rewardUnlocks),[days,today,scoringPlan,prefs.rewardUnlocks]);
 const selectedCampaign=campaignDay(selected,day,selectedPlan);
 const equipped=campaign.unlocked.find(r=>r.id===prefs.equippedReward)||rivals[0];
 const campaignGoal=campaign.next?.stars||rivals.at(-1)!.stars;
 const unlockPercent=Math.min(100,campaign.stars/campaignGoal*100);
 function equipReward(r:Reward){if(campaign.unlocked.some(u=>u.id===r.id)){savePrefs({...prefRef.current,equippedReward:r.id,rewardUnlocks:campaign.unlocked.map(u=>u.id)});setRewardCelebration(null);}}
 const distinctDays=Object.keys(days).filter(k=>logged(days[k])).sort();
 const week=Array.from({length:7},(_,i)=>addDays(today,i-6));
 const activityCount=week.filter(k=>(days[k]?.minutes||0)>0).length;
 const forecast=useMemo(()=>buildForecast(days,today),[days,today]);
 const latestWeight=forecast.latest?.weight;
 const thisMonth=today.slice(0,7);
 const monthlyWeight=days[thisMonth+"-01"]?.weight;
 const monthBonus=monthlyBonus(thisMonth+"-01",days[thisMonth+"-01"]);
 const weeklyMissions=[
 {name:"On the clock",detail:"Complete a chore, habit or reflection goal on 3 days",progress:campaign.week.days,target:3},
 {name:"Put in work",detail:"Meet a chore or habit target on 3 days",progress:campaign.week.checklist,target:3},
 {name:"Debrief",detail:"Write a note on 2 days",progress:campaign.week.reflect,target:2}
 ];
 const seasonPeak=Math.max(100,...game.weekDays.map(k=>Math.abs(game.ledger[k]?.net||0)));
 const nextCheck=monthlyWeight!=null?plusMonths(thisMonth+"-01",1):thisMonth+"-01";
 const horizons=[{label:"1 week",date:plusDays(today,7)},{label:"1 month",date:plusMonths(today,1)},{label:"3 months",date:plusMonths(today,3)},{label:"6 months",date:plusMonths(today,6)},{label:"9 months",date:plusMonths(today,9)},{label:"1 year",date:plusMonths(today,12)}];
 const targetResult=forecast.targetDate(prefs.weightGoal);
 const activityMinutes=week.reduce((n,k)=>n+(days[k]?.minutes||0),0);
 const timePeriod=Array.from({length:range},(_,i)=>addDays(today,i-range+1));
 const choreHabits=prefs.habits.filter(h=>h.kind==="chore");
 const normalHabits=prefs.habits.filter(h=>h.kind==="habit");
 function open(field:Field){
  if(field==="weight"){navigate("forecast");return;}
  setModal(field);
  if(field==="movement"){setMovement(day.movement||"Walk");setDraft(day.minutes==null?"":String(day.minutes));}
  else setDraft(day[field]==null?"":String(day[field]));
 }
 function commit(event:React.FormEvent){
  event.preventDefault();if(!modal)return;
  if(modal==="movement"){updateDay({movement,minutes:movement==="Rest day"?0:draft===""?null:Number(draft)});}
  else if(modal==="wake"||modal==="note")updateDay({[modal]:draft});
  else updateDay({[modal]:draft===""?null:Number(draft)});
  setModal(null);
 }
 function toggle(h:Habit){updateDay(priorityManualCheck(dayRef.current[selected]||{},h.id))}
 function updatePriorities(next:Task[]){
  updateDay(priorityChange(dayRef.current[selected]||{},next,prefRef.current.habits.filter(h=>h.kind==="habit").map(h=>h.id)));
 }
 function savePriority(e:React.FormEvent){
  e.preventDefault();
  const text=priorityText.trim(),current=priorityList(dayRef.current[selected]);if(!text||!loaded)return;
  if(current.some(p=>p.id!==editingPriority&&p.text.trim().toLowerCase()===text.toLowerCase()))return;
  if(editingPriority)updatePriorities(current.map(p=>p.id===editingPriority?{...p,text}:p));
  else if(current.length<PRIORITY_LIMIT)updatePriorities([...current,{id:id(),text,done:false}]);else return;
  setPriorityText("");setEditingPriority(null);
 }
 function editPriority(p:Task){setPriorityText(p.text);setEditingPriority(p.id);priorityInput.current?.focus()}
 function togglePriority(p:Task){updatePriorities(priorityList(dayRef.current[selected]).map(t=>t.id===p.id?{...t,done:!t.done}:t))}
 function removePriority(p:Task){updatePriorities(priorityList(dayRef.current[selected]).filter(t=>t.id!==p.id));if(editingPriority===p.id){setEditingPriority(null);setPriorityText("")}}
 function copyPriorities(){updatePriorities(carryPriorities(priorityList(dayRef.current[selected]),priorityList(dayRef.current[addDays(selected,-1)]),id))}

 function addTask(e:React.FormEvent){e.preventDefault();if(taskText.trim()){updateDay({tasks:[...(dayRef.current[selected]?.tasks||[]),{id:id(),text:taskText.trim(),done:false}]});setTaskText("")}}
 function addFromLibrary(t:LibraryTask){if(!prefRef.current.habits.some(h=>h.id===t.id)){const {id,text,kind}=t;savePrefs({...prefRef.current,habits:[...prefRef.current.habits,{id,text,kind}]});}}
 function addHabit(e:React.FormEvent){e.preventDefault();if(habitText.trim()){savePrefs({...prefRef.current,habits:[...prefRef.current.habits,{id:id(),text:habitText.trim(),kind:habitKind}]});setHabitText("");}}
 function exportData(){
  const content=JSON.stringify({version:1,exportedAt:new Date().toISOString(),settings:prefs,days},null,2);
  const url=URL.createObjectURL(new Blob([content],{type:"application/json"}));
  const link=document.createElement("a");link.href=url;link.download="mission-possible-"+today+".json";link.click();URL.revokeObjectURL(url);
 }
 async function importBackup(file:File){
  if(storageMode!=="local")return;
  try{
   const raw=JSON.parse(await file.text());
   if(raw.version!==1||!raw.days||typeof raw.days!=="object"||Array.isArray(raw.days))throw new Error("Choose a Mission Possible or previous Daybook JSON backup.");
   if(!window.confirm("Import this backup? Entries on matching dates and preferences will be replaced."))return;
   const nextDays={...dayRef.current,...Object.fromEntries(Object.entries(raw.days).filter(([key,value])=>/^\d{4}-\d{2}-\d{2}$/.test(key)&&value&&typeof value==="object"&&!Array.isArray(value)))};
   const nextSettings={...initial,...(raw.settings||{}),wakeTarget:raw.settings?.scoringVersion===2?raw.settings.wakeTarget:raw.settings?.wakeTarget||initial.wakeTarget,scoringVersion:2,theme:validTheme(raw.settings?.theme),gameMode:raw.settings?.gameMode!==false};
   if(!Array.isArray(nextSettings.habits)||!nextSettings.habits.every((h:Habit)=>typeof h.id==="string"&&typeof h.text==="string"&&(h.kind==="habit"||h.kind==="chore")))throw new Error("Invalid backup preferences.");
   if(raw.settings?.taskLibraryVersion!==1)nextSettings.habits=addDefaultTasks(nextSettings.habits);nextSettings.taskLibraryVersion=1;
   const importedPlan=makePlan(nextSettings);const migrated=Object.fromEntries(Object.entries(nextDays).map(([k,d])=>[k,{...(d as Day),scorePlan:k===todayKey()&&raw.settings?.bonusRulesVersion!==1?importedPlan:((d as Day).scorePlan||(k<todayKey()?{...importedPlan,bonusVersion:undefined}:importedPlan))}]));localStorage.setItem("daybook-v2",JSON.stringify({days:migrated,settings:nextSettings}));await load();
  }catch(e){setError(e instanceof Error?e.message:"Unable to import backup.")}
 }
 async function loadHealth(file:File){
  setHealthBusy(true);setHealthMessage("");setHealthPreview(null);
  try{const preview=await parseHealthFile(file,today,healthRange);setHealthPreview(preview);if(!preview.dates.length)setHealthMessage("No supported records in the selected date range.");}
  catch(e){setHealthMessage(e instanceof Error?e.message:"Unable to read Apple Health export.")}
  finally{setHealthBusy(false)}
 }
 function applyHealth(){
  if(!healthPreview||!loaded||storageMode!=="local")return;
  let changed=0;const next={...dayRef.current};
  for(const row of healthPreview.dates){
   const old=next[row.date]||{},patch:Partial<Day>={};
   if(old.steps==null&&row.steps!=null)patch.steps=row.steps;
   if(old.sleep==null&&row.sleep!=null)patch.sleep=row.sleep;
   if(!old.movement&&old.minutes==null&&row.minutes!=null){patch.movement="Other";patch.minutes=row.minutes;}
   if(!Object.keys(patch).length)continue;changed++;
   next[row.date]={...old,...patch,scorePlan:old.scorePlan||(row.date<today?{...makePlan(prefRef.current),bonusVersion:undefined}:makePlan(prefRef.current))};
  }
  try{localStorage.setItem("daybook-v2",JSON.stringify({days:next,settings:prefRef.current}));dayRef.current=next;setDays(next);setHealthPreview(null);setHealthMessage(changed?("Imported health metrics on "+changed+" days. Existing entries were kept."):"No blank fields to fill. Existing entries were kept.");}
  catch{setHealthMessage("Unable to save imported records. Your existing diary was not changed.")}
 }
 const metricInfo:Record<Field,{label:string;icon:React.ElementType;className:string;value:string;unit:string;help:string;max?:number;step?:string}>={
  wake:{label:"Wake-up time",icon:Sun,className:"sun",value:clock(day.wake),unit:day.wake?"":"Log time",help:"What time did you wake up?"},
  sleep:{label:"Sleep",icon:Moon,className:"moon",value:fmt(day.sleep),unit:day.sleep==null?"Log hours":"hours",help:"Approximate hours of sleep",max:24,step:"0.1"},
  movement:{label:"Workout / movement",icon:Dumbbell,className:"mint",value:day.movement==="Rest day"?"Rest day":fmt(day.minutes),unit:day.movement==="Rest day"?"Logged":day.minutes==null?"Log activity":("min · "+(day.movement||"Movement")),help:"Record movement or a rest day.",max:1440},
  steps:{label:"Steps",icon:Footprints,className:"blue",value:fmt(day.steps),unit:day.steps==null?"Log steps":"steps",help:"Total steps for the day",max:200000},
  water:{label:"Water",icon:Droplets,className:"blue",value:fmt(day.water),unit:day.water==null?"Log cups":"cups",help:"Approximate cups of water",max:1000,step:"0.5"},
  energy:{label:"Energy",icon:Smile,className:"sun",value:day.energy?moodLabels[day.energy]||"—":"—",unit:day.energy?emojis[day.energy-1]:"How do you feel?",help:"How has your energy been today?",max:5},
  weight:{label:"Monthly weight",icon:Scale,className:"moon",value:fmt(monthlyWeight),unit:monthlyWeight==null?"First-of-month check-in":"lb · view forecast",help:"Optional weight check-in",max:1500,step:"0.1"},
  calories:{label:"Calorie intake",icon:Utensils,className:"rose",value:fmt(calorieTotal(day)),unit:calorieCompleted(day)?"kcal · Complete":calorieTotal(day)==null?"Add entries":"kcal · "+calorieEntries(day).length+" "+(calorieEntries(day).length===1?"entry":"entries"),help:"Optional intake log; no automatic calorie target.",max:30000},
  burned:{label:"Calories burned",icon:Flame,className:"rose",value:fmt(burnTotal(day)),unit:day.burnedComplete?"kcal · Complete":burnTotal(day)==null?"Log total burned":"kcal · In progress",help:"Log the total daily energy burned.",max:30000},
  note:{label:"Daily reflection",icon:NotebookPen,className:"mint",value:"",unit:"",help:"Anything worth remembering?"}
 };
 function Metric({field}:{field:Field}){const m=metricInfo[field],Icon=m.icon;return <button className="metric" onClick={()=>open(field)} disabled={!loaded}><span className={"metric-icon "+m.className}><Icon size={20}/></span><span className="small-add" aria-hidden="true"><Plus size={18}/></span><span className="metric-label">{m.label}</span><strong>{m.value}</strong><span className="metric-unit">{m.unit}</span></button>}
 function CheckRow({h}:{h:Habit}){const checked=!!day.checks?.[h.id];if(checked&&!showCompleted)return null;return <button className={"check-row "+(checked?"checked":"")} onClick={()=>toggle(h)} disabled={!loaded} aria-pressed={checked}><span className="check-box">{checked&&<Check size={17} strokeWidth={3}/>}</span><span>{h.text}</span></button>}
 const activeNav=navItems.find(n=>n.id===tab)!;
 const visibleNav=navItems.filter(n=>prefs.gameMode||n.id!=="game");
 function questAction(qid:string){
  if(qid==="morning")open("wake");
  else if(qid==="move")open("movement");
  else if(qid==="reflect")open("note");
  else {setTodayMode("missions");setTimeout(()=>document.getElementById(qid==="habits"?"habits-section":"chores-section")?.scrollIntoView({behavior:"smooth",block:"center"}),70);}
 }

 const title=tab==="today"?(selected===today?"Today":selected===addDays(today,-1)?"Yesterday":dateText(selected,{month:"long",day:"numeric"})):tab==="history"?"Your history":tab==="forecast"?"Weight forecast":tab==="goals"?"Your goals":tab==="game"?"Your career":"Settings";
 return <div className="app-shell" data-theme={validTheme(prefs.theme)}>
  <aside className="sidebar">
   <div className="brand"><div className="brand-mark"><Target size={28}/></div><div><b>{APP_NAME}</b><small>Personal tracker</small></div></div>
   {prefs.gameMode&&<button className="sidebar-rank" onClick={()=>navigate("game")}><span className="rank-shield reward-mini" style={{"--reward-color":equipped.color} as React.CSSProperties}>{equipped.symbol}</span><span><b>Level {game.level}</b><small>{game.rank} · {game.xp} weekly XP</small></span></button>}<div className="nav-label">YOUR SPACE</div><nav>{visibleNav.map(({id,name,icon:Icon})=><button key={id} onClick={()=>navigate(id)} className={tab===id?"nav-link selected":"nav-link"}><Icon size={21}/><span>{name}</span></button>)}</nav>
   <div className="sidebar-bottom"><div className="privacy"><LockKeyhole size={18}/><div><b>{storageMode==="local"?"On this device":"Private to you"}</b><small>{storageMode==="local"?"Browser-local diary":"Your own daily journal"}</small></div></div><div className="sidebar-profile"><div className="avatar">{(prefs.name||"You").slice(0,1).toUpperCase()}</div><div><b>{prefs.name||"My missions"}</b><small>Personal space</small></div></div></div>
  </aside>
  <main className="main">
   <header className="topbar"><div className="mobile-brand"><span className="brand-mark"><Target size={22}/></span><strong>{APP_NAME}</strong></div><div className="crumb"><activeNav.icon size={18}/>{activeNav.name}</div><button className="theme-quick" aria-label="Change color theme" title="Change color theme" onClick={()=>{navigate("settings");setTimeout(()=>document.getElementById("theme-studio")?.scrollIntoView({behavior:"smooth",block:"start"}),80)}}><Palette size={19}/></button><button className="refresh-quick" aria-label="Refresh app build" title={"Refresh app · build "+APP_BUILD} onClick={refreshApp} disabled={!loaded||status!=="All changes saved"||refreshing}><RefreshCw size={18} className={refreshing?"refresh-spinning":""}/></button><div className="save-status"><span className={status==="All changes saved"?"saved-dot":"pending-dot"}/>{status}</div></header>
   <div className="content">
   {error&&<div className="alert" role="alert"><span>{error}</span><button className="secondary" onClick={retry}><RefreshCw size={16}/> Retry</button></div>}
   <div className="heading"><div><div className="eyebrow">{tab==="today"?dateText(selected,{weekday:"long",month:"long",day:"numeric",year:"numeric"}):"PERSONAL TRACKER"}</div><h1>{title}<span className="title-accent">.</span></h1></div>
   {tab==="today"?<div className="date-nav"><button aria-label="Previous day" onClick={()=>setSelected(addDays(selected,-1))}><ChevronLeft size={20}/></button><div className="date-input"><CalendarDays size={18}/><input aria-label="Select date" type="date" value={selected} max={today} onChange={e=>e.target.value&&setSelected(e.target.value)}/></div><button aria-label="Next day" disabled={selected>=today} onClick={()=>setSelected(addDays(selected,1))}><ChevronRight size={20}/></button>{selected!==today&&<button className="today-button" onClick={()=>setSelected(today)}>Today</button>}</div>:tab==="history"?<div className="toggle-group">{([7,30] as const).map(n=><button key={n} className={range===n?"active":""} onClick={()=>setRange(n)}>{n} days</button>)}</div>:null}</div>
   {tab==="today"&&<>
    <div className="today-switch" role="group" aria-label="Today view"><button aria-pressed={todayMode==="missions"} className={todayMode==="missions"?"active":""} onClick={()=>setTodayMode("missions")}><ClipboardList size={19}/> {prefs.gameMode?"Missions":"Tasks"} <small>{checkCount}/{totalTasks}</small></button><button aria-pressed={todayMode==="log"} className={todayMode==="log"?"active":""} onClick={()=>setTodayMode("log")}><HeartPulse size={19}/> Daily Log</button></div>
    {todayMode==="missions"&&<section className={"panel priority-panel "+(priorities.length>0&&priorityDone===priorities.length?"priority-cleared":"")} aria-label="Top priorities">
      <div className="priority-heading"><span className="priority-icon"><Target size={23}/></span><div><h2>{selected===today?"Today's top 3":"Top priorities"}</h2><p>{priorities.length===0?"Choose up to three things that would make this day count.":priorityDone===priorities.length?"All planned priorities complete.":priorityDone+" of "+priorities.length+" priorities complete"}</p></div><strong className="priority-count">{priorityDone}<small>/{priorities.length||PRIORITY_LIMIT}</small></strong></div>
      <div className="priority-track" aria-hidden="true">{Array.from({length:PRIORITY_LIMIT},(_,i)=><i key={i} className={i<priorityDone?"done":i<priorities.length?"planned":""}/>)}</div>
      {priorities.length>0&&<div className="priority-list">{priorities.map(p=><div className={"priority-row "+(p.done?"priority-done":"")} key={p.id}><button className="priority-check" aria-pressed={p.done} onClick={()=>togglePriority(p)} disabled={!loaded}><span className="check-box">{p.done&&<Check size={17} strokeWidth={3}/>}</span><span>{p.text}</span></button><button className="priority-edit" aria-label={"Edit "+p.text} onClick={()=>editPriority(p)} disabled={!loaded}><Pencil size={16}/></button><button className="priority-edit" aria-label={"Remove "+p.text} onClick={()=>removePriority(p)} disabled={!loaded}><X size={18}/></button></div>)}</div>}
      {(priorities.length<PRIORITY_LIMIT||editingPriority)&&<form className="priority-form" onSubmit={savePriority}><input ref={priorityInput} aria-label={editingPriority?"Edit priority":"New priority"} value={priorityText} maxLength={160} onChange={e=>setPriorityText(e.target.value)} placeholder={editingPriority?"Edit priority":"e.g. Finish project, call the plumber…"} disabled={!loaded}/><button className="primary" disabled={!loaded||!priorityText.trim()||priorities.some(p=>p.id!==editingPriority&&p.text.trim().toLowerCase()===priorityText.trim().toLowerCase())}>{editingPriority?<Check size={17}/>:<Plus size={17}/>} {editingPriority?"Save":"Add"}</button>{editingPriority&&<button type="button" className="priority-edit" aria-label="Cancel editing" onClick={()=>{setPriorityText("");setEditingPriority(null)}}><X size={18}/></button>}</form>}
      {canCarry&&<button className="priority-carry text-action" onClick={copyPriorities} disabled={!loaded}><RefreshCw size={15}/> Carry over unfinished from previous day</button>}
      <div className="priority-footer"><span><CheckCircle2 size={15}/> {priorityWeek} priorities done in the past 7 days</span>{prefs.gameMode&&priorities.length>0&&priorityDone===priorities.length&&<b><Sparkles size={16}/> Priority clear</b>}</div>
    </section>}
    {todayMode==="missions"&&prefs.gameMode&&<section className="today-hud">
      <div className="hud-header"><div className="hud-badge" style={{"--reward-color":equipped.color} as React.CSSProperties}>{prefs.gameMode?equipped.symbol:<CalendarDays size={30}/>}</div><div className="hud-identity"><small>{prefs.gameMode?game.rank.toUpperCase()+" · LEVEL "+game.level:"DAILY ROUTINE"}</small><h2>{prefs.gameMode?equipped.name:selected===today?"Your day":dateText(selected,{month:"long",day:"numeric"})}</h2><p>{prefs.gameMode?campaign.next?"Next: "+campaign.next.name:"Top of the city":checkCount+" of "+totalTasks+" tasks done"}</p></div>{prefs.gameMode&&<button className="hud-career" onClick={()=>navigate("game")} aria-label="Open career"><ArrowRight size={21}/></button>}</div>
      {prefs.gameMode?<><div className="hud-stats"><div><small>Base score</small><strong>{dailyScore.recorded?dailyScore.percent+"%":"—"}</strong><span>{dailyScore.recorded?"Grade "+dailyScore.grade:"Not scored"}</span></div><div><small>Net daily XP</small><strong>{dailyNet}</strong><span>{appliedLoss>0?<span className="hud-loss">−{appliedLoss} deducted</span>:dailyGross>currentXP?"+"+(dailyGross-currentXP)+" bonus":"Base + bonuses"}</span></div><div><small>Lifetime rep</small><strong>{campaign.stars}</strong><span>+{campaign.weekStars} this week</span></div></div><div className="hud-tracks"><div><span>Level {game.level+1}<b>{game.levelXP}/{game.nextXP} XP</b></span><div className="hud-track"><i style={{width:game.levelXP/game.nextXP*100+"%"}}/></div></div><div><span>{campaign.next?campaign.next.name:"Career complete"}<b>{campaign.stars}/{campaignGoal} REP</b></span><div className="hud-track"><i style={{width:unlockPercent+"%"}}/></div></div></div><div className="hud-footer"><span><CalendarDays size={14}/> Resets {dateText(game.nextReset,{weekday:"short",month:"short",day:"numeric"})}</span><b>{game.xp} weekly XP{game.deductions>0&&<span className="hud-loss"> · −{game.deductions} lost</span>}</b></div></>:<div className="hud-track"><i style={{width:completion+"%"}}/></div>}
    </section>}
    <section className={"morning-card panel "+(bonuses.early?"morning-earned":"")}><div className="morning-top"><div className="morning-icon"><Sun size={24}/></div><div><h2>{prefs.gameMode&&bonuses.enabled?"5:30 AM bonus":"Morning check-in"}</h2><p>{prefs.gameMode&&bonuses.enabled?"Wake 5:00–5:30 AM and log at least 7 hours of sleep.":"Record your wake-up time and sleep."}</p></div>{prefs.gameMode&&bonuses.enabled&&<span className="morning-prize">{bonuses.early?<><CheckCircle2 size={16}/> +25 XP earned</>:"+25 XP"}</span>}</div><div className="morning-actions"><button disabled={!loaded} onClick={()=>open("wake")}><Sun size={19}/><div><small>Wake-up</small><b>{day.wake?clock(day.wake):"Log time"}</b></div><ChevronRight size={17}/></button><button disabled={!loaded} onClick={()=>open("sleep")}><Moon size={19}/><div><small>Sleep</small><b>{day.sleep==null?"Log hours":fmt(day.sleep)+" h"}</b></div><ChevronRight size={17}/></button></div>{prefs.gameMode&&bonuses.enabled&&<p className="morning-note">{bonuses.early?"Bonus earned.":bonuses.inWindow&&day.sleep==null?"Add your actual sleep duration to check eligibility.":bonuses.inWindow&&!bonuses.enoughSleep?"No bonus today; rest comes first.":"Optional bonus. No penalty for missing it or taking extra rest."}</p>}</section>

    {todayMode==="missions"?<>
      {prefs.gameMode&&<section className="panel missions-compact"><div className="section-heading"><h2>Daily missions</h2><button className="text-action" onClick={()=>navigate("goals")}>Edit goals</button></div>
      <div className="mission-pair">{nextQuest&&<button className="next-quest" onClick={()=>questAction(nextQuest.id)} disabled={!loaded}><div className="next-quest-icon"><Zap size={22}/></div><span><small>NEXT MISSION</small><b>{nextQuest.title}</b><span>{nextQuest.description}</span></span><strong>+{nextXP} XP <ArrowRight size={17}/></strong></button>}<button className={"side-quest "+(selectedCampaign.bonus?"side-cleared":"")} disabled={!loaded} onClick={()=>questAction(selectedCampaign.challenge.id)}><span className="side-icon">{selectedCampaign.bonus?<CheckCircle2 size={23}/>:<Flag size={21}/>}</span><span><small>{selected===today?"TODAY'S SIDE JOB":"SIDE JOB"}</small><b>{selectedCampaign.challenge.name}</b><small>{selectedCampaign.challenge.detail}</small></span><strong>{selectedCampaign.bonus?"Cleared":"+1 REP"}</strong></button></div>
      {bonuses.comboEnabled&&<div className={"combo-card "+(bonuses.combo?"combo-cleared":"")}><div><b><Zap size={16}/> Routine combo</b><small>{bonuses.combo?"All three missions completed":"Chore goal · Habit goal · Reflection"}</small></div><div className="combo-steps">{[0,1,2].map(i=><span key={i} className={i<bonuses.comboCount?"done":""}>{i<bonuses.comboCount?<Check size={13}/>:i+1}</span>)}</div><strong>{bonuses.combo?"+20 earned":"+20 XP"}</strong></div>}
      <button className="score-toggle" onClick={()=>setScoreExpanded(v=>!v)} aria-expanded={scoreExpanded}><span>Score breakdown <small>{currentXP}/{dailyScore.possible} base XP{appliedLoss>0?" · −"+appliedLoss:""}</small></span><ChevronDown size={18} style={{transform:scoreExpanded?"rotate(180deg)":"none"}}/></button>
      {scoreExpanded&&<><div className="quest-list">{dailyQuests.map(q=><button type="button" key={q.id} disabled={!loaded||q.status==="off"} className={"quest-row quest-"+q.status} onClick={()=>questAction(q.id)}><span className="quest-check">{q.status==="met"?<Check size={18} strokeWidth={3}/>:q.status==="missed"?<X size={18}/>:<Star size={17}/>}</span><span className="quest-copy"><b>{q.title}</b><small>{q.description}</small><span className="quest-result">{q.result}</span></span><span className="quest-score"><b>{q.earned}/{q.xp}</b><small>{q.status==="off"?"Off":q.status==="met"?"Met":q.status==="partial"?"Partial":q.status==="missed"?"Missed":"Pending"}</small></span></button>)}</div><p className="game-rule">Your base grade uses active goals. Net XP includes bonuses and confirmed deductions. Food intake, weight, rest and sleep never cause deductions.</p></>}
      </section>}
      {prefs.gameMode&&(prefs.deductionsEnabled!==false||reviewed)&&<section className="panel review-panel" aria-label="End-of-day review">
       <div className="review-header"><span className="review-icon"><ClipboardList size={22}/></span><div><h2>End-of-day review</h2><p>{reviewed?(day.dayReview?.status==="flex"?"Flex day — no deductions":deduction.total?"Reviewed · deductions recorded":"Reviewed · no deductions"):"Close out the day and choose any missed commitments to score."}</p></div><button className="secondary" onClick={()=>reviewExpanded?setReviewExpanded(false):startReview()} disabled={!loaded} aria-expanded={reviewExpanded}>{reviewExpanded?"Close":reviewed?"Edit review":"Review day"} <ChevronDown size={15}/></button></div>
       <div className="xp-ledger"><div><small>Earned XP</small><strong>+{dailyGross}</strong></div><div><small>Deducted XP</small><strong className={appliedLoss?"xp-loss":""}>{appliedLoss?"−"+appliedLoss:"0"}</strong></div><div><small>Net XP</small><strong>{dailyNet}</strong></div></div>
       {reviewed&&deduction.total>appliedLoss&&<p className="review-help">Only {appliedLoss} of {deduction.total} XP could be deducted from your available weekly balance. Unapplied points are not carried forward.</p>}
       {reviewExpanded&&<div className="review-details"><p className="review-help">Only count unfinished home, work or administrative commitments you actually meant to complete. Do not count food, weight, exercise, sleep or health-related goals. You can take a flex day any time.</p>
        {reviewOptions.choreXP>0&&<label className="review-option"><input type="checkbox" checked={reviewChores} onChange={e=>setReviewChores(e.target.checked)}/><span><b>Missed household chore target</b><small>{reviewOptions.choreMissing} short · 5 XP each (max 15)</small></span><strong className={reviewChores?"xp-loss":""}>−{reviewOptions.choreXP} XP</strong></label>}
        {reviewOptions.missedPriorities.map(p=><label className="review-option" key={p.id}><input type="checkbox" checked={reviewPriorities.includes(p.id)} onChange={e=>setReviewPriorities(v=>e.target.checked?[...v,p.id]:v.filter(id=>id!==p.id))}/><span><b>{p.text}</b><small>Count as missed non-health commitment</small></span><strong className={reviewPriorities.includes(p.id)?"xp-loss":""}>−{MISSED_COMMITMENT_XP} XP</strong></label>)}
        {reviewOptions.choreXP===0&&reviewOptions.missedPriorities.length===0&&<p className="review-help">No unfinished chores or priorities to deduct.</p>}
        <div className="review-preview"><span>Proposed deduction</span><strong className={proposedLoss?"xp-loss":""}>{proposedLoss?"−"+proposedLoss:"0"} XP</strong></div><div className="review-actions"><button className="primary" onClick={()=>saveReview("reviewed")} disabled={!loaded}>Confirm review</button><button className="secondary" onClick={()=>saveReview("flex")} disabled={!loaded}>Flex day · 0 loss</button>{reviewed&&<button className="text-action" onClick={()=>{updateDay({dayReview:null});setReviewExpanded(false)}}>Undo review</button>}</div><p className="review-help">Up to 30 XP deducted per day. Weekly balance cannot go below zero. No deductions until you confirm this review; corrections can reduce deductions. Reputation titles are unaffected.</p>
       </div>}
      </section>}
      <div className="tasks-top"><div><h2>My checklist</h2><span>{checkCount} of {totalTasks} completed</span></div><button className="secondary" onClick={()=>setShowCompleted(v=>!v)}>{showCompleted?"Hide done":"Show done"}</button></div><div className="tasks-progress"><i style={{width:completion+"%"}}/></div>
      <div className="task-columns"><section className="panel" id="chores-section"><div className="section-heading"><h2><ClipboardList size={21}/> Chores</h2><span>{choreHabits.filter(h=>day.checks?.[h.id]).length+tasks.filter(t=>t.done).length}/{choreHabits.length+tasks.length} done</span></div>
      {choreHabits.map(h=><CheckRow key={h.id} h={h}/>)}{tasks.filter(t=>showCompleted||!t.done).map(t=><div className="task-row" key={t.id}><button className={"check-row "+(t.done?"checked":"")} onClick={()=>updateDay({tasks:(dayRef.current[selected]?.tasks||[]).map(a=>a.id===t.id?{...a,done:!a.done}:a)})} aria-pressed={t.done}><span className="check-box">{t.done&&<Check size={17} strokeWidth={3}/>}</span><span>{t.text}</span></button><button className="icon-button" aria-label={"Remove "+t.text} onClick={()=>updateDay({tasks:(dayRef.current[selected]?.tasks||[]).filter(a=>a.id!==t.id)})}><X size={17}/></button></div>)}
      <form className="add-form" onSubmit={addTask}><input value={taskText} maxLength={160} onChange={e=>setTaskText(e.target.value)} placeholder="Add a chore for this day" aria-label="New chore"/><button className="add-button" aria-label="Add chore" disabled={!loaded||!taskText.trim()}><Plus size={20}/></button></form><button className="text-action library-shortcut" onClick={()=>{navigate("settings");setTimeout(()=>document.getElementById("task-library")?.scrollIntoView({behavior:"smooth"}),80)}}><Plus size={16}/> Browse task library</button>
     </section>
     <section className="panel" id="habits-section"><div className="section-heading"><h2><CircleCheck size={21}/> Habits</h2><button className="text-action" onClick={()=>navigate("settings")}>Manage</button></div>{normalHabits.map(h=><CheckRow key={h.id} h={h}/>)}{normalHabits.length===0&&<p className="muted">Add your own habits in settings.</p>}</section></div>
      {prefs.gameMode&&<section className="panel reflection compact-reflection"><div className="section-heading"><h2><NotebookPen size={19}/> Debrief</h2><button className="text-action" onClick={()=>open("note")} disabled={!loaded}>{day.note?"Edit note":"Add note"}</button></div><p className={day.note?"note-content":"muted"}>{day.note||"What went well today?"}</p></section>}
      {prefs.gameMode&&<section className="mission-panel panel"><div className="section-heading"><h2><BriefcaseBusiness size={21}/> Weekly operation</h2><span>{weeklyMissions.filter(m=>m.progress>=m.target).length}/3 complete</span></div><div className={"arena-banner "+(campaign.boss?"arena-cleared":"")}><span className="arena-icon">{campaign.boss?"🏆":"💼"}</span><div><b>{campaign.boss?"Operation complete!":"The weekly job"}</b><small>{campaign.boss?"5 lifetime rep earned":"Complete the three missions to earn 5 lifetime rep."}</small></div><strong>{campaign.boss?"CLEARED":"+5 REP"}</strong></div><div className="mission-grid">{weeklyMissions.map(m=><div key={m.name} className={"mission-item "+(m.progress>=m.target?"mission-complete":"")}><div className="mission-title"><b>{m.name}</b>{m.progress>=m.target?<CheckCircle2 size={19}/>:<small>{Math.min(m.progress,m.target)}/{m.target}</small>}</div><p>{m.detail}</p><div className="mission-track"><i style={{width:Math.min(100,m.progress/m.target*100)+"%"}}/></div></div>)}</div></section>}
      {prefs.showWeight&&monthlyWeight==null&&today.endsWith("-01")&&<button className="monthly-callout monthly-bonus-callout slim-monthly" onClick={()=>navigate("forecast")}><span className="monthly-mark"><Scale size={20}/></span><span><b>Monthly check-in</b><small>Available today, if convenient.</small></span><span className="monthly-link bonus-label">+200 XP</span></button>}
    </>:<>
      <div className="daily-log-wrap"><section><div className="section-heading"><h2>Daily check-in</h2><span>Tap a card to log</span></div><div className="metrics-grid"><Metric field="movement"/><Metric field="steps"/><Metric field="water"/><Metric field="energy"/>{prefs.showWeight&&<Metric field="weight"/>}</div></section>{prefs.showCalories&&<EnergyDayPanel day={day} onIntake={()=>open("calories")} onBurn={()=>open("burned")} loaded={loaded} onReport={()=>navigate(prefs.showWeight?"forecast":"history")}/>}
     <section className="panel reflection"><div className="section-heading"><h2><NotebookPen size={21}/> Daily reflection</h2><button className="text-action" onClick={()=>open("note")} disabled={!loaded}>{day.note?"Edit note":"Add note"}</button></div><p className={day.note?"note-content":"muted"}>{day.note||"What went well? Anything you'd like to remember?"}</p></section>{prefs.showWeight&&<button className="monthly-callout monthly-bonus-callout" onClick={()=>navigate("forecast")}><span className="monthly-mark"><Scale size={23}/></span><span><b>{monthlyWeight!=null?"Monthly check-in recorded":today.endsWith("-01")?"Monthly check-in due today":"Monthly check-in available"}</b><small>{monthlyWeight!=null?"Next check-in: "+dateText(nextCheck,{month:"long",day:"numeric"}):"Enter your first-of-month weight once, when convenient."}</small></span><span className="monthly-link bonus-label">{monthBonus?"+200 XP earned":"+200 XP bonus"}</span></button>}</div>
    </>}

   </>}
   {tab==="history"&&<>
     <div className="summary-grid"><div className="panel stat"><span>Days logged</span><strong>{timePeriod.filter(k=>logged(days[k])).length}<small> / {range}</small></strong></div><div className="panel stat"><span>Movement days</span><strong>{timePeriod.filter(k=>(days[k]?.minutes||0)>0).length}</strong></div><div className="panel stat"><span>Sleep average</span><strong>{(()=>{const vals=timePeriod.map(k=>days[k]?.sleep).filter((x):x is number=>x!=null);return vals.length?fmt(vals.reduce((a,b)=>a+b,0)/vals.length):"—"})()}<small> hrs</small></strong></div></div>
     {prefs.showCalories&&<EnergyReport key={"history-"+range} days={days} today={today} defaultPeriod={range===7?"7":"30"} showGoal={prefs.showWeight} weightGoal={prefs.weightGoal} goalEstimate={targetResult} estimateReason={forecast.reason} energyNote={forecast.energyNote}/>}
     <section className="panel priority-history"><div className="section-heading"><h2><Target size={20}/> Priority wins</h2><span>{range} days</span></div><div className="priority-history-total"><strong>{timePeriod.reduce((n,k)=>n+priorityList(days[k]).filter(t=>t.done).length,0)}</strong><span>priorities completed · {timePeriod.reduce((n,k)=>n+priorityList(days[k]).length,0)} planned</span></div><div className="priority-history-strip">{week.map(k=>{const p=priorityList(days[k]),done=p.filter(t=>t.done).length;return <button key={k} onClick={()=>{setSelected(k);setTodayMode("missions");navigate("today")}} aria-label={dateText(k,{weekday:"long",month:"short",day:"numeric"})+": "+done+" of "+p.length+" priorities complete"}><small>{dateText(k,{weekday:"short"})}</small><span className={done?"positive":""}>{done||"·"}</span></button>})}</div></section>
     <section className="panel trend-panel"><div className="section-heading"><h2>Daily routines</h2><span>Completed tasks per day</span></div><div className="chart-bars">{timePeriod.map(k=>{const d=days[k];const amount=prefs.habits.filter(h=>d?.checks?.[h.id]).length+(d?.tasks?.filter(t=>t.done).length||0);const max=prefs.habits.length+(d?.tasks?.length||0);return <button title={dateText(k,{month:"short",day:"numeric"})+": "+amount+" completed"} key={k} className="chart-col" onClick={()=>{setSelected(k);navigate("today")}}><div className="chart-track"><div style={{height:max?Math.max(amount?5:0,amount/max*100)+"%":"0%"}}/></div><span>{range===7?dateText(k,{weekday:"short"}):fromKey(k).getDate()%5===0?fromKey(k).getDate():""}</span></button>})}</div></section>
     <section className="panel history-panel"><div className="section-heading"><h2>Daily entries</h2><span>{range} days</span></div><div className="history-list">{[...timePeriod].reverse().map(k=>{const d=days[k]||{};return <button key={k} className="history-row" onClick={()=>{setSelected(k);navigate("today")}}><div className="history-date"><b>{dateText(k,{weekday:"short",month:"short",day:"numeric"})}</b><small>{scoreDay(d,scoringPlan,k<today).recorded?scoreDay(d,scoringPlan,k<today).percent+"% · "+scoreDay(d,scoringPlan,k<today).grade:logged(d)?"Logged":"No entry"}</small></div><div className="history-metrics">{(game.ledger[k]?.deducted||0)>0&&<span className="xp-loss"><MinusCircle size={16}/>−{game.ledger[k].deducted} XP</span>}{priorityList(d).length>0&&<span><Target size={16}/>{priorityList(d).filter(t=>t.done).length}/{priorityList(d).length}</span>}<span><Sun size={16}/>{clock(d.wake)}</span><span><Dumbbell size={16}/>{d.movement==="Rest day"?"Rest":d.minutes==null?"—":d.minutes+"m"}</span>{prefs.showWeight&&<span><Scale size={16}/>{d.weight==null?"—":fmt(d.weight)+" lb"}</span>}{prefs.showCalories&&<><span><Utensils size={16}/>{calorieTotal(d)==null?"—":fmt(calorieTotal(d))+" kcal"+(calorieCompleted(d)?" ✓":"")}</span>{burnTotal(d)!==null&&<span><Flame size={16}/>{fmt(burnTotal(d))+" kcal"+(d.burnedComplete?" ✓":"")}</span>}</>}</div><ChevronRight size={18}/></button>})}</div></section>
   </>}
   {tab==="forecast"&&<>
    {!prefs.showWeight?<section className="panel"><h2>Weight tracking is turned off</h2><p className="muted">You can enable it in Settings whenever you choose.</p><button className="primary" onClick={()=>navigate("settings")}>Settings</button></section>:<>
     <div className="forecast-hero">
      <section className="forecast-status"><div className="eyebrow light">MONTHLY CHECK-IN</div><h2>{forecast.latest?fmt(forecast.latest.weight)+" lb":"Your weight, once a month"}</h2><p>{forecast.latest?"Last recorded "+dateText(forecast.latest.date,{month:"long",day:"numeric",year:"numeric"}):"Start with your weight on the first day of the month."}</p><div className="forecast-status-detail"><CalendarDays size={18}/>{monthlyWeight!=null?"Next check-in "+dateText(nextCheck,{month:"long",day:"numeric"}):"Check-in due "+dateText(nextCheck,{month:"long",day:"numeric"})}</div><div className="forecast-bonus"><Zap size={18}/> {monthBonus?"+200 XP recorded this month":"+200 XP for your first-of-month check-in"}</div></section>
      <section className="panel monthly-form"><div className="section-heading"><h2>Log monthly weight</h2><span>1st of each month</span></div><form onSubmit={e=>{e.preventDefault();updateDate(month+"-01",{weight:weightInput===""?null:Number(weightInput)});}}><div className="form-grid"><label>Month<input type="month" value={month} max={thisMonth} required onChange={e=>{setMonth(e.target.value);setWeightInput(String(days[e.target.value+"-01"]?.weight??""))}}/></label><label>Weight (lb)<input type="number" min="1" max="1500" step="0.1" placeholder="Enter measured weight" value={weightInput} required onChange={e=>setWeightInput(e.target.value)}/></label></div><div className="row-buttons"><button className="primary" disabled={!loaded}>Save check-in</button>{days[month+"-01"]?.weight!=null&&<button type="button" className="secondary" onClick={()=>{updateDate(month+"-01",{weight:null});setWeightInput("")}}>Clear</button>}</div></form></section>
     </div>
     {prefs.showCalories&&<EnergyReport days={days} today={today} forecast lastWeighIn={forecast.latest?.date} showGoal={prefs.showWeight} weightGoal={prefs.weightGoal} goalEstimate={targetResult} estimateReason={forecast.reason} energyNote={forecast.energyNote}/>}
     <section className="panel forecast-panel"><div className="section-heading"><h2>Projected weight</h2><span>{forecast.points.length} monthly check-ins</span></div><p className="muted forecast-intro">{forecast.reason||("Based on your recorded monthly trend"+(forecast.habitAdjusted?", weighted toward periods with similar logged habits.":". Habit data is still limited.")+" Estimates become less reliable over time.")}</p><div className="forecast-grid">{horizons.map(h=>{const est=forecast.estimate(h.date);return <div className="forecast-tile" key={h.label}><span className="forecast-label">{h.label}</span><strong>{est?"≈ "+fmt(est.value):"—"} <small>{est?"lb":""}</small></strong><span>{dateText(h.date,{month:"short",day:"numeric",year:"numeric"})}</span>{est&&<small className="forecast-range">Illustrative range {fmt(est.low)}–{fmt(est.high)} lb</small>}</div>})}</div><p className="muted hint">A dash means there is not enough reliable data for that date. Estimates are not guaranteed outcomes.</p></section>
     <div className="forecast-two"><section className="panel settings-panel"><div className="section-heading"><h2>Custom date</h2></div><label>Projection date<input type="date" min={today} max={plusMonths(today,12)} value={customDate} onChange={e=>setCustomDate(e.target.value)}/></label><div className="prediction-value">{customDate&&forecast.estimate(customDate)?"≈ "+fmt(forecast.estimate(customDate)!.value)+" lb":"—"}</div><p className="muted">{customDate&&forecast.estimate(customDate)?"Illustrative range "+fmt(forecast.estimate(customDate)!.low)+"–"+fmt(forecast.estimate(customDate)!.high)+" lb":"A reliable estimate is not available for this date yet."}</p></section>
      <section className="panel settings-panel"><div className="section-heading"><h2>Target date estimate</h2></div><form onSubmit={e=>{e.preventDefault();savePrefs({...prefRef.current,weightGoal:targetInput===""?null:Number(targetInput)})}}><label>Personal target (lb)<div className="target-input"><input type="number" min="1" max="1500" step="0.1" placeholder="Optional" value={targetInput} onChange={e=>setTargetInput(e.target.value)}/><button className="primary" disabled={!loaded}>Save</button></div></label></form><div className="prediction-value">{targetResult?dateText(targetResult.date,{month:"short",day:"numeric",year:"numeric"}):"—"}</div><p className="muted">{targetResult?.reached?"Recorded weight matches the target.":targetResult?"Estimated from current observed trend, not a deadline.":prefs.weightGoal?"Your recorded trend does not support a reliable target date yet.":"Add an optional personal target."}</p></section></div>
     <section className="panel"><div className="section-heading"><h2>Recent routine snapshot</h2><span>Past 30 days</span></div><div className="habit-snapshot"><div><span>Habit log days</span><b>{forecast.recent.logged}/30</b></div><div><span>Movement days logged</span><b>{forecast.recent.movement==null?"—":Math.round(forecast.recent.movement*100)+"%"}</b></div><div><span>Avg. sleep</span><b>{forecast.recent.sleep==null?"—":fmt(forecast.recent.sleep)+"h"}</b></div><div><span>Avg. steps</span><b>{fmt(forecast.recent.steps)}</b></div></div><details className="method"><summary>How projections work</summary><p>At least three first-of-month measurements are needed. Recent observed monthly changes are weighted toward prior periods with similar logged movement, sleep, steps and routines when enough habit entries exist. This is a descriptive trend, not evidence that a habit causes weight change. Completed energy logs can cautiously adjust past observed interval weights when comparable data is available. They cannot accelerate the measured trend. Forecasts remain grounded in recorded weights, not a fixed calorie-to-weight calculation. Long or unusually large extrapolations are withheld.</p></details></section>
     <section className="panel monthly-history"><div className="section-heading"><h2>Monthly check-in history</h2></div>{forecast.points.length?[...forecast.points].reverse().map(p=><button className="monthly-history-row" key={p.date} onClick={()=>{setMonth(p.date.slice(0,7));setWeightInput(String(p.weight));window.scrollTo({top:0,behavior:"smooth"})}}><span>{dateText(p.date,{month:"long",year:"numeric"})}</span><b>{fmt(p.weight)} lb</b><ChevronRight size={18}/></button>):<p className="muted">No monthly measurements yet.</p>}</section>
    </>}
   </>}
   {tab==="goals"&&<>
    <div className="goal-grid"><section className="panel goal-card"><div className="metric-icon mint"><Dumbbell size={23}/></div><h2>Weekly movement</h2><div className="big-value">{activityCount}<small>{prefs.movementTarget?" / "+prefs.movementTarget:" days"}</small></div><p className="muted">{activityMinutes} minutes logged in the past 7 days</p><div className="bar-track"><div style={{width:Math.min(100,activityCount/(prefs.movementTarget||7)*100)+"%"}}/></div></section><section className="panel goal-card"><div className="metric-icon sun"><Sun size={23}/></div><h2>Wake-up routine</h2><div className="big-value">{prefs.wakeTarget?clock(prefs.wakeTarget):"Not set"}</div><p className="muted">{week.filter(k=>scoreDay(days[k],scoringPlan,k<today).quests.some(q=>q.id==="morning"&&q.status==="met")).length} days meeting your goal in the past week</p></section></div>
    {prefs.showWeight&&<section className="panel weight-panel"><div className="section-heading"><h2><Scale size={22}/> Monthly weight</h2><button className="text-action" onClick={()=>navigate("forecast")}>Open forecast</button></div><div className="weight-values"><div><span>Most recent check-in</span><strong>{fmt(latestWeight)} <small>lb</small></strong></div><div><span>Your goal</span><strong>{fmt(prefs.weightGoal)} <small>lb</small></strong></div><div><span>Next check-in</span><strong>{dateText(nextCheck,{month:"short",day:"numeric"})}</strong></div></div><p className="muted">Check in on the first of each month. Your recorded daily habits and monthly measurements inform a descriptive trend.</p></section>}
    <section className="panel settings-panel"><div className="section-heading"><h2>Customize goals</h2></div><form onSubmit={e=>{e.preventDefault();savePrefs(prefDraft)}}><div className="form-grid"><label>Target wake-up time<input type="time" value={prefDraft.wakeTarget||""} onChange={e=>setPrefDraft({...prefDraft,wakeTarget:e.target.value})}/></label><label>Wake-up grace period<select value={prefDraft.wakeGrace} onChange={e=>setPrefDraft({...prefDraft,wakeGrace:Number(e.target.value)})}>{[0,5,10,15,30,45,60].map(n=><option key={n} value={n}>{n===0?"None":n+" minutes (half XP)"}</option>)}</select></label><label>Daily chore target<select value={prefDraft.choreTarget} onChange={e=>setPrefDraft({...prefDraft,choreTarget:Number(e.target.value)})}>{Array.from({length:21},(_,n)=><option key={n} value={n}>{n===0?"Not scored":n}</option>)}</select></label><label>Daily habit target<select value={prefDraft.habitTarget} onChange={e=>setPrefDraft({...prefDraft,habitTarget:Number(e.target.value)})}>{Array.from({length:21},(_,n)=><option key={n} value={n}>{n===0?"Not scored":n}</option>)}</select></label><label>Movement days per week<select value={prefDraft.movementTarget} onChange={e=>setPrefDraft({...prefDraft,movementTarget:Number(e.target.value)})}><option value={0}>No goal</option>{[1,2,3,4,5,6,7].map(n=><option key={n}>{n}</option>)}</select></label>{prefs.showWeight&&<label>Personal weight goal (lb)<input type="number" min="1" max="1500" step="0.1" placeholder="Optional" value={prefDraft.weightGoal??""} onChange={e=>setPrefDraft({...prefDraft,weightGoal:e.target.value===""?null:Number(e.target.value)})}/></label>}</div><p className="muted">Wake-up, chores and habits determine performance XP. Set targets that fit your schedule. Changes affect today and future entries; saved historical targets stay intact.</p><label className="switch-row"><div><b>Review-based XP deductions</b><small>Confirm missed non-health commitments at day end. Off hides new reviews; past reviews can still be edited.</small></div><input type="checkbox" checked={prefDraft.deductionsEnabled!==false} onChange={e=>setPrefDraft({...prefDraft,deductionsEnabled:e.target.checked})}/></label><label className="switch-row"><div><b>5:30 AM bonus</b><small>+25 XP for waking between 5:00 and 5:30 with at least 7 logged hours of sleep. Optional.</small></div><input type="checkbox" checked={prefDraft.morningBonus!==false} onChange={e=>setPrefDraft({...prefDraft,morningBonus:e.target.checked})}/></label><button className="primary" disabled={!loaded}>Save goals</button></form></section>
   </>}
   {tab==="game"&&<>
    <section className="player-card"><div className="player-head"><div className="player-avatar reward-avatar" style={{"--reward-color":equipped.color} as React.CSSProperties}>{equipped.symbol}</div><div><span className="game-eyebrow">{game.rank.toUpperCase()} · {equipped.name.toUpperCase()}</span><h2>{prefs.name||"Player"} · Level {game.level}</h2><p>{game.xp.toLocaleString()} XP this season · {game.lifetimeXP.toLocaleString()} lifetime XP</p></div></div><div className="xp-track"><div style={{width:game.levelXP/game.nextXP*100+"%"}}/></div><div className="xp-caption"><span>{game.levelXP}/{game.nextXP} XP toward Level {game.level+1}</span><span>{game.nextXP-game.levelXP} XP remaining</span></div><div className="season-banner"><CalendarDays size={20}/><div><b>{dateText(game.start,{month:"short",day:"numeric"})} – {dateText(game.end,{month:"short",day:"numeric"})} Season</b><small>Level and active XP reset {dateText(game.nextReset,{weekday:"long",month:"short",day:"numeric"})}.</small></div><strong>Best level {game.bestLevel}</strong></div></section>
    <div className="summary-grid game-stats"><div className="panel stat"><span>Quest days</span><strong>{game.activeDays}</strong></div><div className="panel stat"><span>Full quest days</span><strong>{game.fullDays}</strong></div><div className="panel stat"><span>Achievements</span><strong>{game.badges.filter(b=>b.earned).length}<small> / {game.badges.length}</small></strong></div></div>
    <section className="panel campaign-collection"><div className="section-heading"><h2><Trophy size={22}/> Reputation ladder</h2><span>{campaign.unlocked.length}/{rivals.length} unlocked</span></div><div className="campaign-summary"><div><span><Star size={17}/> Lifetime rep</span><strong>{campaign.stars}</strong></div><div><span><BriefcaseBusiness size={17}/> Operations cleared</span><strong>{campaign.cleared}</strong></div><div><span><Flag size={17}/> Rep this week</span><strong>{campaign.weekStars}</strong></div></div><div className="campaign-track"><div className="campaign-track-label"><span>{campaign.next?"Next: "+campaign.next.name:"Top of the city"}</span><b>{campaign.stars} / {campaignGoal} REP</b></div><div className="bar-track"><div style={{width:unlockPercent+"%"}}/></div></div><p className="campaign-help">Earn rep by meeting your chore or habit goal and writing a reflection. The daily side job adds one rep; the weekly operation adds five. Taking days off does not reduce your rep.</p><div className="reward-grid">{rivals.map((r,i)=>{const unlocked=campaign.unlocked.some(u=>u.id===r.id),active=equipped.id===r.id;return <button className={"reward-card "+(unlocked?"reward-unlocked":"reward-locked")+(active?" reward-equipped":"")} key={r.id} disabled={!loaded||!unlocked||active} onClick={()=>equipReward(r)} style={{"--reward-color":r.color} as React.CSSProperties}><span className="reward-number">{String(i+1).padStart(2,"0")}</span><span className="reward-medal">{unlocked?r.symbol:<LockKeyhole size={23}/>}</span><b>{r.name}</b><small>{r.stars} REP</small><span className="reward-state">{active?"Equipped":unlocked?"Equip":"Locked"}</span></button>})}</div></section>
    <section className="panel star-trail"><div className="section-heading"><h2><Star size={21}/> Rep history</h2><span>Past seven days</span></div><div className="trail-grid">{week.map(k=>{const result=campaignDay(k,days[k],scoringPlan);return <button key={k} className={"trail-spot "+(k===today?"trail-today":"")} onClick={()=>{setSelected(k);navigate("today")}}><small>{dateText(k,{weekday:"short"})}</small><span className="trail-star">{result.stars?"★":"·"}</span><b>{result.stars}</b></button>})}</div><p className="muted">Choose a day to revisit its quests. Unlogged days carry no penalty.</p></section>
    <section className="panel achievements"><div className="section-heading"><h2><Trophy size={22}/> Achievements</h2></div><div className="achievement-grid">{game.badges.map(b=>{const Icon=badgeIcons[b.icon];return <div className={"achievement "+(b.earned?"earned":"locked")} key={b.id}><div className="achievement-medal">{b.earned?<Icon size={28}/>:<LockKeyhole size={21}/>}</div><b>{b.name}</b><span>{b.detail}</span><small>{b.earned?"Unlocked":"Locked"}</small></div>})}</div></section>
    <section className="panel weekly-xp"><div className="section-heading"><h2><Zap size={20}/> This season's XP</h2><span>{game.xp} net XP</span></div><div className="weekly-quest-grid">{game.weekDays.map(k=>{const v=k<=today?(game.ledger[k]?.net||0):0;return <div className="week-xp-day" key={k}><span>{dateText(k,{weekday:"short"})}</span><div className={"week-xp-track "+(v<0?"negative":"")}><div style={{height:Math.abs(v)/seasonPeak*100+"%"}}/></div><b className={v<0?"xp-loss":""}>{v}</b></div>})}</div><div className="xp-ledger weekly-ledger"><div><small>Earned XP</small><strong>+{game.gross}</strong></div><div><small>Deducted XP</small><strong className={game.deductions?"xp-loss":""}>{game.deductions?"−"+game.deductions:"0"}</strong></div><div><small>Net XP</small><strong>{game.xp}</strong></div></div>{game.bonus>0&&<div className="season-bonus-line"><Zap size={18}/> Includes {game.bonus} monthly check-in bonus XP</div>}{game.extra>0&&<div className="season-bonus-line"><Zap size={18}/> Includes {game.extra} morning and routine combo bonus XP</div>}<p className="muted">Your weekly level is based on the current Monday–Sunday season. Confirmed deductions reduce this week’s level; lifetime earned XP and Reputation titles are preserved. Each day’s loss is limited to the XP available then; there is no negative balance or carried debt.</p></section>
    <section className="panel season-history"><div className="section-heading"><h2><Trophy size={22}/> Season archive</h2><span>Past weeks</span></div>{game.history.length?game.history.slice(0,12).map(h=><div className="season-row" key={h.start}><span><b>{dateText(h.start,{month:"short",day:"numeric"})} – {dateText(h.end,{month:"short",day:"numeric",year:"numeric"})}</b><small>{h.activeDays} quest days · {h.fullDays} perfect days</small></span><span className="season-level">Level {h.level}</span><strong>{h.xp} XP</strong></div>):<p className="muted">Completed weekly seasons appear here after Monday's reset.</p>}</section>
   </>}
   {tab==="settings"&&<>
    <section className="panel settings-panel theme-panel" id="theme-studio"><div className="section-heading"><h2><Palette size={21}/> Color theme</h2></div><div className="theme-tabs">{(["all","light","dark"] as const).map(f=><button key={f} className={themeFilter===f?"active":""} onClick={()=>setThemeFilter(f)}>{f==="all"?"All 28 themes":f==="light"?"Light":"Dark"}</button>)}</div><div className="theme-grid">{themes.filter(t=>themeFilter==="all"||(themeFilter==="dark"?darkThemes.has(t[0]):!darkThemes.has(t[0]))).map(([key,name,primary,accent])=><button className={"theme-choice "+(prefs.theme===key?"theme-selected":"")} key={key} type="button" aria-pressed={prefs.theme===key} onClick={()=>savePrefs({...prefDraft,theme:key})}><span className="theme-preview" style={{background:primary}}><i style={{background:accent}}/><i/><i/></span><span><b>{name}</b>{prefs.theme===key&&<Check size={17}/>}</span></button>)}</div></section>
    <section className="panel settings-panel"><div className="section-heading"><h2>Personal preferences</h2></div><form onSubmit={e=>{e.preventDefault();savePrefs(prefDraft)}}><label>Display name<input maxLength={70} value={prefDraft.name} placeholder="Your name" onChange={e=>setPrefDraft({...prefDraft,name:e.target.value})}/></label><label className="switch-row"><div><b>Game mode</b><small>Show quests, XP, levels and achievements.</small></div><input type="checkbox" checked={prefDraft.gameMode} onChange={e=>setPrefDraft({...prefDraft,gameMode:e.target.checked})}/></label><label className="switch-row"><div><b>Weight tracking</b><small>Show weight logs and personal goal.</small></div><input type="checkbox" checked={prefDraft.showWeight} onChange={e=>setPrefDraft({...prefDraft,showWeight:e.target.checked})}/></label><label className="switch-row"><div><b>Calorie tracking</b><small>Record intake and estimated total energy burned without calorie targets.</small></div><input type="checkbox" checked={prefDraft.showCalories} onChange={e=>setPrefDraft({...prefDraft,showCalories:e.target.checked})}/></label><button className="primary" disabled={!loaded}>Save preferences</button></form></section>
    <section className="panel settings-panel" id="task-library"><div className="section-heading"><h2><ClipboardList size={21}/> Task library</h2><span>{taskLibrary.length} ideas</span></div><div className="library-tabs">{(["Home","Focus","Family","Personal"] as const).map(c=><button type="button" key={c} className={libraryCategory===c?"active":""} onClick={()=>setLibraryCategory(c)}>{c}</button>)}</div><div className="library-grid">{taskLibrary.filter(t=>t.category===libraryCategory).map(t=>{const added=prefs.habits.some(h=>h.id===t.id);return <button type="button" className={"library-card "+(added?"added":"")} key={t.id} disabled={added||!loaded} onClick={()=>addFromLibrary(t)}><span><b>{t.text}</b><small>{t.kind}</small></span>{added?<Check size={19}/>:<Plus size={19}/>}</button>})}</div><p className="muted library-hint">Added tasks become recurring checklist items. Set how many you want to complete under Goals.</p></section>
    <section className="panel settings-panel"><div className="section-heading"><h2>Recurring habits & chores</h2></div><p className="muted">These appear on every daily log. Add your own or remove any you don't need.</p>{prefs.habits.map(h=><div className="habit-manager" key={h.id}><span>{h.text}<small>{h.kind}</small></span><button className="icon-button" aria-label={"Remove "+h.text} onClick={()=>savePrefs({...prefRef.current,habits:prefRef.current.habits.filter(a=>a.id!==h.id)})}><Trash2 size={18}/></button></div>)}<form className="habit-form" onSubmit={addHabit}><input placeholder="New habit or chore" maxLength={160} value={habitText} onChange={e=>setHabitText(e.target.value)} aria-label="Habit name"/><select aria-label="Type" value={habitKind} onChange={e=>setHabitKind(e.target.value as "habit"|"chore")}><option value="habit">Habit</option><option value="chore">Chore</option></select><button className="primary" disabled={!loaded||!habitText.trim()}><Plus size={17}/> Add</button></form></section>
    {storageMode==="local"&&<section className="panel settings-panel health-panel" id="apple-health"><div className="section-heading"><h2><HeartPulse size={22}/> Apple Health</h2><span className="health-status">File import</span></div><p>Bring steps, sleep and workout duration from your iPhone. Direct HealthKit sync is not available to websites.</p><ol className="health-steps"><li>Open Health on iPhone and tap your profile picture.</li><li>Choose Export All Health Data and save to Files.</li><li>Select the export ZIP or export.xml below.</li></ol><label>Import date range<select value={healthRange} onChange={e=>{setHealthRange(Number(e.target.value));setHealthPreview(null)}}><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option><option value={365}>Last year</option></select></label><input type="file" accept=".zip,.xml,application/zip,application/xml,text/xml" ref={healthRef} hidden onChange={e=>{const f=e.target.files?.[0];if(f)loadHealth(f);e.target.value=""}}/><button className="primary" disabled={healthBusy||!loaded} onClick={()=>healthRef.current?.click()}><Upload size={18}/>{healthBusy?"Reading export…":"Choose Apple Health export"}</button><p className="muted health-private"><LockKeyhole size={15}/> Processed on this device only. Only the selected metrics are kept; existing entries are never overwritten. Step and sleep totals are estimates from export records and may differ from Apple Health.</p>{healthMessage&&<p className="health-message" role="status">{healthMessage}</p>}{healthPreview&&healthPreview.dates.length>0&&<div className="health-preview"><b>Preview: {healthPreview.dates.length} days</b><p>{healthPreview.stepsDays} with steps · {healthPreview.sleepDays} with sleep · {healthPreview.workoutDays} with workouts</p><p className="muted">{healthPreview.dates[0].date} – {healthPreview.dates.at(-1)?.date}. Fill blank fields only?</p><div className="row-buttons"><button className="primary" onClick={applyHealth}>Import health metrics</button><button className="secondary" onClick={()=>setHealthPreview(null)}>Cancel</button></div></div>}</section>}
    <section className="panel settings-panel app-update-panel"><div className="section-heading"><h2>App updates</h2><span>Build {APP_BUILD}</span></div><p className="muted">{APP_NAME} refreshes from GitHub without deleting the entries saved on this device.</p><button className="primary" onClick={refreshApp} disabled={!loaded||status!=="All changes saved"||refreshing}><RefreshCw size={18} className={refreshing?"refresh-spinning":""}/> {refreshing?"Checking for newer build…":"Refresh to latest build"}</button><p className="muted update-note">New deployments may take a moment to become available. Save any current changes before refreshing.</p></section>
    <section className="panel settings-panel"><div className="section-heading"><h2>Data & privacy</h2></div><p className="muted">{storageMode==="local"?"Entries are saved in this browser, not on GitHub. Export backups to keep your data safe; clearing browser data removes entries.":"Your entries are stored in this private site and tied to your signed-in account. Download a copy of your diary at any time."}</p><button className="secondary" onClick={exportData} disabled={!loaded}><Download size={18}/> Export diary</button>{storageMode==="local"&&<><input type="file" accept=".json,application/json" ref={importRef} style={{display:"none"}} onChange={e=>{const f=e.target.files?.[0];if(f)importBackup(f);e.target.value=""}}/><button className="secondary import-btn" disabled={!loaded} onClick={()=>importRef.current?.click()}>Import diary backup</button></>}</section>
   </>}
   </div>
  </main>
  {rewardCelebration&&prefs.gameMode&&<aside className="reward-popup" role="status"><button className="reward-dismiss" aria-label="Dismiss reward" onClick={()=>setRewardCelebration(null)}><X size={18}/></button><div className="reward-reveal" style={{"--reward-color":rewardCelebration.color} as React.CSSProperties}>{rewardCelebration.symbol}</div><div><small>REP UNLOCKED</small><b>{rewardCelebration.name}</b><span>{rewardCelebration.subtitle}</span><button className="reward-equip" onClick={()=>equipReward(rewardCelebration)}>Equip title <ArrowRight size={15}/></button></div></aside>}
  {toast&&prefs.gameMode&&<div className="game-toast" role="status"><Zap size={20}/>{toast}</div>}
  <nav className="bottom-nav">{visibleNav.map(({id,name,icon:Icon})=><button className={tab===id?"active":""} key={id} onClick={()=>navigate(id)}><Icon size={22}/><span>{name}</span></button>)}</nav>
  {modal==="calories"&&<div className="modal-backdrop" onClick={()=>setModal(null)}><CalorieLedger key={selected} day={day} dateLabel={dateText(selected,{weekday:"long",month:"short",day:"numeric"})} loaded={loaded} onChange={updateDay} onClose={()=>setModal(null)}/></div>}
  {modal==="burned"&&<div className="modal-backdrop" onClick={()=>setModal(null)}><BurnDialog key={selected} day={day} dateLabel={dateText(selected,{weekday:"long",month:"short",day:"numeric"})} loaded={loaded} onChange={updateDay} onClose={()=>setModal(null)}/></div>}
  {modal&&modal!=="calories"&&modal!=="burned"&&<div className="modal-backdrop" onClick={()=>setModal(null)}><section className="modal" role="dialog" aria-modal="true" aria-label={metricInfo[modal].label} onClick={e=>e.stopPropagation()}><div className="section-heading"><h2>{metricInfo[modal].label}</h2><button className="icon-button" aria-label="Close" onClick={()=>setModal(null)}><X size={23}/></button></div><p className="muted">{metricInfo[modal].help}</p><form onSubmit={commit}>
  {modal==="note"?<textarea maxLength={5000} rows={5} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Write a few thoughts…" autoFocus/>:modal==="energy"?<div className="mood-buttons">{emojis.map((emo,i)=><button type="button" className={draft===String(i+1)?"active":""} key={emo} onClick={()=>setDraft(String(i+1))}><span>{emo}</span><small>{moodLabels[i+1]}</small></button>)}</div>:modal==="wake"?<input aria-label="Wake-up time" type="time" value={draft} onChange={e=>setDraft(e.target.value)} autoFocus/>:modal==="movement"?<><label>Activity<select value={movement} onChange={e=>setMovement(e.target.value)}>{["Walk","Run","Strength training","Cardio","Cycling","Sports","Stretching","Other","Rest day"].map(m=><option key={m}>{m}</option>)}</select></label>{movement!=="Rest day"&&<label>Duration (minutes)<input type="number" min="0" max="1440" step="1" value={draft} onChange={e=>setDraft(e.target.value)} autoFocus placeholder="0"/></label>}</>:<input aria-label={metricInfo[modal].label} type="number" step={metricInfo[modal].step||"1"} min={modal==="weight"?"1":"0"} max={metricInfo[modal].max} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Enter value" autoFocus/>}
   <div className="modal-actions"><button className="secondary" type="button" onClick={()=>{if(modal==="movement")updateDay({movement:"",minutes:null});else updateDay({[modal]:modal==="wake"||modal==="note"?"":null});setModal(null)}}>Clear entry</button><button className="primary" disabled={!loaded}>Save entry</button></div></form></section></div>}
 </div>
}
export default function App(){return <Daybook/>}
