import {useState} from 'react';
import {exercises,muscles,basisLabel,nameOf,entryLabel,getExercise} from './domain';
import type {Basis,Mode,Entry,Muscle} from './domain';
import {BodyMap} from './BodyMap';
export const sorted=()=>[...exercises].sort((a,b)=>a.name.localeCompare(b.name));
export const equipment=[...new Set(exercises.map(e=>e.equipment))].sort();
export const levels=[...new Set(exercises.map(e=>e.level))].sort();
export const categories=[...new Set(exercises.map(e=>e.category))].sort();
export const modes:Mode[]=['reps','time','distance'];
export const bases:Basis[]=['total','pair','single'];
export const modeLabel=(m:Mode)=>m==='reps'?'Weight & reps':m==='time'?'Duration':'Distance & duration';
export const newId=()=>globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
export function Picker({value,onChange,label='Exercise',exclude=[]}:{value:string;onChange:(id:string)=>void;label?:string;exclude?:string[]}){
 const [query,setQuery]=useState('');
 const list=sorted().filter(e=>e.id===value||(!exclude.includes(e.id)&&[e.name,e.sourceName,e.equipment,...e.primary].join(' ').toLowerCase().includes(query.trim().toLowerCase())));
 return <div className="picker"><label>Find {label.toLowerCase()}<input placeholder="Name, muscle or equipment" value={query} onChange={e=>setQuery(e.target.value)}/></label><label>{label}<select value={value} onChange={e=>onChange(e.target.value)}><option value="">Select exercise</option>{list.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label></div>
}
export function Measure({mode,basis,onMode,onBasis}:{mode:Mode;basis:Basis;onMode:(m:Mode)=>void;onBasis:(b:Basis)=>void}){return <div className="formgrid"><label>Tracking method<select value={mode} onChange={e=>onMode(e.target.value as Mode)}>{modes.map(m=><option value={m} key={m}>{modeLabel(m)}</option>)}</select></label>{mode==='reps'&&<label>Weight convention<select value={basis} onChange={e=>onBasis(e.target.value as Basis)}>{bases.map(b=><option key={b} value={b}>{basisLabel(b)}</option>)}</select></label>}</div>}
export function ExerciseMap({id,onSelect}:{id:string;onSelect:(m:Muscle)=>void}){const e=getExercise(id);return e?<><BodyMap counts={Object.fromEntries(e.primary.map(m=>[m,1]))} secondary={e.secondary} selected={null} onSelect={onSelect}/><p className="legend">Green: primary muscles · Amber: secondary muscles</p></>:null}
export function MuscleChips({counts,secondary,selected,onSelect}:{counts:Record<Muscle,number>;secondary?:Record<Muscle,number>;selected:Muscle|null;onSelect:(m:Muscle)=>void}){return <div className="chips">{muscles.map(m=><button key={m} className={selected===m?'active':''} aria-pressed={selected===m} onClick={()=>onSelect(m)}>{m} {counts[m]}{secondary?' / '+secondary[m]:''}</button>)}</div>}
export function LogRow({entry,onRemove}:{entry:Entry;onRemove?:()=>void}){return <div className="line"><div>{nameOf(entry.exerciseId)}<small className="block">{entryLabel(entry)} {entry.warmup?'· warm-up':entry.kind&&entry.kind!=='normal'?' · '+entry.kind:''}{entry.rir!==undefined?' · RIR '+entry.rir:''}</small>{entry.note&&<small className="block">{entry.note}</small>}</div>{onRemove&&<button onClick={onRemove}>Remove</button>}</div>}
export function Num({label,value,onChange,min=0,step='any',max,required=true}:{label:string;value:string;onChange:(v:string)=>void;min?:number;step?:string;max?:number;required?:boolean}){return <label>{label}<input type="number" value={value} min={min} max={max} step={step} required={required} onChange={e=>onChange(e.target.value)}/></label>}
