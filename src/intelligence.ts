import {dateKey,nextDate,weekStart,modeOf,basisOf,prescription,nameOf} from './domain.ts';
import type {Entry,Plan,Day} from './domain.ts';
import {estimated1RM} from './advanced.ts';
export type NutritionRow={id:string;date:string;meal:'Breakfast'|'Lunch'|'Dinner'|'Snack';name:string;calories:number;protein:number;carbs:number;fat:number};
export type NutritionTargets={calories:number;protein:number;carbs:number;fat:number};
export const nutritionKeys=['calories','protein','carbs','fat'] as const;
export function nutritionTotals(rows:NutritionRow[]){return rows.reduce((s,r)=>({calories:s.calories+r.calories,protein:s.protein+r.protein,carbs:s.carbs+r.carbs,fat:s.fat+r.fat}),{calories:0,protein:0,carbs:0,fat:0})}
export type Cycle={name:string;start:string;weeks:{name:string;plan:Plan}[]};
export function cycleWeek(c:Cycle,today=dateKey()){const days=(Date.parse(today+'T00:00:00Z')-Date.parse(c.start+'T00:00:00Z'))/86400000;const i=Math.floor(days/7);return i>=0&&i<c.weeks.length?i:-1}
export function lighterPlan(plan:Plan){return {...structuredClone(plan),name:plan.name+' · lighter week',days:plan.days.map(d=>({...structuredClone(d),targets:Object.fromEntries(d.exerciseIds.map(id=>{const p=prescription(d,id);return [id,{...p,sets:Math.max(1,Math.ceil(p.sets*.6))}]}))}))}}
export function missedDays(plan:Plan,entries:Entry[],today=dateKey(),since?:string){const start=weekStart(new Date(today+'T12:00:00'));return plan.days.flatMap((d,i)=>{const date=nextDate(i,new Date(start+'T12:00:00'));return date<today&&(!since||date>=since)&&d.exerciseIds.length&&!entries.some(e=>e.date===date&&!e.warmup&&d.exerciseIds.includes(e.exerciseId))?[{date,index:i,day:d}]:[]})}
export function moveMissedDay(plan:Plan,from:number,to:number){if(from<0||from>6||to<0||to>6||from===to||!plan.days[from]?.exerciseIds.length||plan.days[to]?.exerciseIds.length)return null;const next=structuredClone(plan);[next.days[from],next.days[to]]=[next.days[to],next.days[from]];return next}
export function trainingSignals(entries:Entry[],today=dateKey()){
 const cutoff=nextDate(-55,new Date(today+'T12:00:00'));const buckets=new Map<string,Entry[]>();
 for(const e of entries){if(e.date<cutoff||e.date>today||e.warmup||e.kind==='drop'||e.kind==='failure'||modeOf(e)!=='reps'||estimated1RM(e)===null)continue;const k=e.exerciseId+'|'+basisOf(e);buckets.set(k,[...(buckets.get(k)??[]),e])}
 return [...buckets.values()].flatMap(rows=>{const days=[...new Set(rows.map(e=>e.date))].sort().slice(-6);if(days.length<4)return [];const scores=days.map(d=>Math.max(...rows.filter(e=>e.date===d).map(e=>estimated1RM(e)??0)));const split=Math.floor(scores.length/2),before=Math.max(...scores.slice(0,split)),after=Math.max(...scores.slice(split)),change=(after-before)/before;const recent=rows.filter(e=>e.date>=days[split]);const reserve=recent.filter(e=>e.rir!==undefined);const lowReserve=reserve.length>=3&&reserve.filter(e=>e.rir!<=1).length/reserve.length>=.66;const kind=change<-.05?'decline':Math.abs(change)<=.02?'plateau':null;return kind?[{id:rows[0].exerciseId,basis:basisOf(rows[0]),name:nameOf(rows[0].exerciseId),kind,change,days:days.length,lowReserve}]:[]})
}
