export type LibraryTask={id:string;text:string;kind:"habit"|"chore";category:"Home"|"Focus"|"Family"|"Personal"};
export const taskLibrary:LibraryTask[]=[
 {id:"trash",text:"Take out trash or recycling",kind:"chore",category:"Home"},
 {id:"laundry",text:"Do or fold laundry",kind:"chore",category:"Home"},
 {id:"floors",text:"Sweep or vacuum a room",kind:"chore",category:"Home"},
 {id:"bathroom",text:"Clean bathroom surfaces",kind:"chore",category:"Home"},
 {id:"put-away",text:"Put away clutter",kind:"chore",category:"Home"},
 {id:"groceries",text:"Plan groceries or shop",kind:"chore",category:"Home"},
 {id:"meal-cleanup",text:"Clean up after a meal",kind:"chore",category:"Home"},
 {id:"mail",text:"Sort mail or paperwork",kind:"chore",category:"Home"},
 {id:"pets",text:"Pet care or refill supplies",kind:"chore",category:"Home"},
 {id:"maintenance",text:"Handle a home maintenance task",kind:"chore",category:"Home"},
 {id:"priorities",text:"Plan today's top priorities",kind:"habit",category:"Focus"},
 {id:"focus",text:"Finish one priority task",kind:"habit",category:"Focus"},
 {id:"inbox",text:"Organize inbox or messages",kind:"habit",category:"Focus"},
 {id:"project",text:"Make progress on a personal project",kind:"habit",category:"Focus"},
 {id:"learn-work",text:"Learn or practice a work skill",kind:"habit",category:"Focus"},
 {id:"tomorrow",text:"Prepare for tomorrow",kind:"habit",category:"Focus"},
 {id:"help-family",text:"Help a family member",kind:"habit",category:"Family"},
 {id:"family-meal",text:"Share time together at a meal",kind:"habit",category:"Family"},
 {id:"call",text:"Check in with a friend or relative",kind:"habit",category:"Family"},
 {id:"kids",text:"Spend time on a family activity",kind:"habit",category:"Family"},
 {id:"outdoors",text:"Get some fresh air",kind:"habit",category:"Personal"},
 {id:"unplug",text:"Take a screen-free break",kind:"habit",category:"Personal"},
 {id:"journal",text:"Write down something you appreciate",kind:"habit",category:"Personal"},
 {id:"hobby",text:"Spend time on a hobby",kind:"habit",category:"Personal"},
 {id:"organize",text:"Organize a personal space",kind:"habit",category:"Personal"},
 {id:"plan-week",text:"Check the calendar or plan the week",kind:"habit",category:"Personal"},
 {id:"relax",text:"Make time to relax",kind:"habit",category:"Personal"}
];
const moreDefaultIds=["trash","laundry","floors","bathroom","priorities","focus","tomorrow","unplug"];
export const extraDefaults=taskLibrary.filter(t=>moreDefaultIds.includes(t.id)).map(({id,text,kind})=>({id,text,kind}));
export function addDefaultTasks<T extends {id:string;text:string;kind:"habit"|"chore"}>(existing:T[]){
 const seen=new Set(existing.map(h=>h.id));
 return [...existing,...extraDefaults.filter(h=>!seen.has(h.id))];
}
