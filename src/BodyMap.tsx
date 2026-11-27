import type {Muscle} from './domain';
type Region={m:Muscle;d:string};
const shoulders:Region={m:'Shoulders',d:'M38 43 Q23 43 21 60 L35 69 42 51Z M82 43 Q97 43 99 60 L85 69 78 51Z'};
const arms='M22 64 L34 69 31 92 17 91Z M86 69 L98 64 103 91 89 92Z';
const forearms:Region={m:'Forearms',d:'M17 95 L30 95 20 119 10 117Z M90 95 L103 95 110 117 100 119Z'};
const calves:Region={m:'Calves',d:'M36 184 L55 184 48 222 37 222Z M65 184 L84 184 83 222 72 222Z'};
const front:Region[]=[shoulders,{m:'Chest',d:'M42 47 L58 47 58 76 36 69Z M78 47 L62 47 62 76 84 69Z'},{m:'Biceps',d:arms},forearms,{m:'Core',d:'M39 77 L81 77 77 118 43 118Z'},{m:'Quads',d:'M42 123 L58 123 55 180 35 180Z M62 123 L78 123 85 180 65 180Z'},calves];
const back:Region[]=[shoulders,{m:'Back',d:'M42 47 L78 47 85 74 72 112 48 112 35 74Z'},{m:'Triceps',d:arms},forearms,{m:'Glutes',d:'M42 113 L58 113 58 137 37 137Z M62 113 L78 113 83 137 62 137Z'},{m:'Hamstrings',d:'M37 141 L58 141 55 180 35 180Z M62 141 L83 141 85 180 65 180Z'},calves];
export function BodyMap({counts,selected,onSelect,secondary=[]}:{counts:Partial<Record<Muscle,number>>;selected:Muscle|null;onSelect:(m:Muscle)=>void;secondary?:Muscle[]}){
return <div className="maps">{[front,back].map((regions,i)=><div key={i}><svg viewBox="0 0 120 240" role="group" aria-label={i?'Back muscle map':'Front muscle map'}><circle cx="60" cy="22" r="15" fill="#39443e"/><path d="M48 38 H72 L96 46 108 99 112 121 99 126 83 90 82 116 90 182 85 228 69 228 60 151 51 228 35 228 30 182 38 116 37 90 21 126 8 121 12 99 24 46Z" fill="#39443e"/>{regions.map(p=><path key={p.m} d={p.d} tabIndex={0} role="button" aria-label={p.m} aria-pressed={selected===p.m} onClick={()=>onSelect(p.m)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(p.m)}}} fill={selected===p.m?'#e9f5b2':(counts[p.m]??0)>0?'#9fe870':secondary.includes(p.m)?'#e1ab62':'#58675d'} stroke="#151b17" strokeWidth="1.5"><title>{p.m}</title></path>)}</svg><small>{i?'Back':'Front'}</small></div>)}</div>
}
