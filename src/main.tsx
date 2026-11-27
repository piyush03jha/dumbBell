import {useState,useEffect} from 'react';
import type {FormEvent} from 'react';
import {createRoot} from 'react-dom/client';
import {exercises,plans,routine,dayTypes,dateKey,weekStart,volume,muscleSets,achieved,progression,muscles,validSet} from './domain';
import type {Entry,Goal,Muscle,Plan,Day} from './domain';
import {BodyMap} from './BodyMap';
import './style.css';
const nameOf=(id:string)=>exercises.find(e=>e.id===id)?.name??id;
const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
function useStored<T,>(key:string,initial:T){
 const [value,set]=useState<T>(()=>{try{const raw=localStorage.getItem('dumbbell:v2:'+key);return raw?JSON.parse(raw):initial}catch{return initial}});
 const [error,setError]=useState(false);
 useEffect(()=>{try{localStorage.setItem('dumbbell:v2:'+key,JSON.stringify(value));setError(false)}catch{setError(true)}},[key,value]);
 return [value,set,error] as const
}
function App(){
 const [entries,setEntries,entryError]=useStored<Entry[]>('entries',[]);
 const [goals,setGoals,goalError]=useStored<Goal[]>('goals',[]);
 const [plan,setPlan,planError]=useStored<Plan>('plan',plans[0]);
 const [page,setPage]=useState('Home');
 const [exerciseId,setExerciseId]=useState(exercises[0].id);
 const [weight,setWeight]=useState(''),[reps,setReps]=useState('8'),[date,setDate]=useState(dateKey());
 const [target,setTarget]=useState('20'),[targetReps,setTargetReps]=useState('8'),[deadline,setDeadline]=useState(dateKey());
 const [selected,setSelected]=useState<Muscle|null>(null),[query,setQuery]=useState(''),[editDay,setEditDay]=useState(0),[addId,setAddId]=useState(exercises[0].id);
 const [message,setMessage]=useState('');
 const exercise=exercises.find(e=>e.id===exerciseId)??exercises[0];
 const today=dateKey(),todayIndex=(new Date().getDay()+6)%7,day=plan.days[todayIndex];
 const weekly=entries.filter(e=>e.date>=weekStart()&&e.date<=today);
 const counts=muscleSets(weekly);
 const previous=entries.filter(e=>e.exerciseId===exerciseId).sort((a,b)=>b.date.localeCompare(a.date)||b.loggedAt.localeCompare(a.loggedAt));
 const last=previous[0],record=previous.reduce<Entry|undefined>((best,e)=>!best||e.weight>best.weight||(e.weight===best.weight&&e.reps>best.reps)?e:best,undefined);
 const visible=exercises.filter(e=>(!selected||e.primary.includes(selected)||e.secondary.includes(selected))&&[e.name,e.equipment,...e.primary,...e.secondary].join(' ').toLowerCase().includes(query.toLowerCase()));
 function choose(id:string){setExerciseId(id);setWeight('');setMessage('');setPage('Workout')}
 function updateDay(value:Day){setPlan(old=>({...old,days:old.days.map((d,i)=>i===editDay?value:d)}))}
 function add(e:FormEvent){e.preventDefault();if(!validSet(weight,reps,date,today)){setMessage('Enter a valid weight, rep count and date.');return}setEntries(old=>[{id:crypto.randomUUID(),date,exerciseId,weight:+weight,reps:+reps,loggedAt:new Date().toISOString()},...old]);setMessage('Set saved.')}
 function addGoal(e:FormEvent){e.preventDefault();if(!Number.isFinite(+target)||+target<=0||!Number.isInteger(+targetReps)||+targetReps<1||!deadline||deadline<today){setMessage('Enter a valid goal and deadline.');return}setGoals(old=>[...old,{id:crypto.randomUUID(),exerciseId,weight:+target,reps:+targetReps,createdAt:new Date().toISOString(),deadline}]);setMessage('Goal created.')}
 const picker=<label>Exercise<select value={exerciseId} onChange={e=>{setExerciseId(e.target.value);setWeight('');setMessage('')}}>{exercises.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label>;
 return <main>
 <header><div><small>TRAIN WITH PURPOSE</small><h1>dumb<span>Bell</span></h1></div><span className="pill">LOCAL · v0.2</span></header>
 <nav aria-label="Main navigation">{['Home','Plan','Workout','Library','Goals','History'].map(p=><button key={p} aria-current={page===p?'page':undefined} className={page===p?'active':''} onClick={()=>{setPage(p);setMessage('');if(p==='Library')setSelected(null)}}>{p}</button>)}</nav>
 {(entryError||goalError||planError)&&<p role="alert">Browser storage is unavailable. Recent changes may not persist.</p>}
 {page==='Home'&&<><h2>Your training overview</h2><div className="stats">{[['Weekly sets',weekly.length],['Logged volume',volume(weekly).toLocaleString()+' kg'],['Training days',new Set(weekly.map(e=>e.date)).size],['Goals reached',goals.filter(g=>achieved(g,entries)).length+'/'+goals.length]].map(([k,v])=><article key={k}><small>{k}</small><strong>{v}</strong></article>)}</div>
 <section><small>TODAY · {days[todayIndex]}</small><h2>{day.name}</h2>{day.exerciseIds.map(id=><button className="line" key={id} onClick={()=>choose(id)}>{nameOf(id)}<span>Log →</span></button>)}{!day.exerciseIds.length&&<p>No planned exercises today. You can still log a workout.</p>}</section>
 <section><h2>Weekly muscle map</h2><p>Direct working sets · schematic anatomy</p><BodyMap counts={counts} selected={selected} onSelect={setSelected}/>{selected&&<p>{selected}: {counts[selected]} direct sets <button onClick={()=>{setPage('Library');setQuery('')}}>View exercises</button></p>}<div className="chips">{muscles.map(m=><button key={m} className={selected===m?'active':''} onClick={()=>setSelected(m)}>{m} {counts[m]}</button>)}</div></section></>}
 {page==='Plan'&&<section><h2>Weekly training plan</h2><label>Load template<select value="" onChange={e=>{const p=plans.find(p=>p.name===e.target.value);if(p){setPlan(structuredClone(p));setEditDay(0)}}}><option value="">Choose a template</option>{plans.map(p=><option key={p.name}>{p.name}</option>)}</select></label><h3>{plan.name}</h3><div className="chips">{plan.days.map((d,i)=><button key={i} className={editDay===i?'active':''} onClick={()=>setEditDay(i)}>{days[i]} · {d.name}</button>)}</div><h3>Edit {days[editDay]}</h3><label>Day type<select value={plan.days[editDay].name} onChange={e=>updateDay(routine(e.target.value))}>{dayTypes.map(d=><option key={d}>{d}</option>)}</select></label>{plan.days[editDay].exerciseIds.map(id=><div className="line" key={id}>{nameOf(id)}<button onClick={()=>updateDay({...plan.days[editDay],exerciseIds:plan.days[editDay].exerciseIds.filter(x=>x!==id)})}>Remove</button></div>)}<label>Add exercise<select value={addId} onChange={e=>setAddId(e.target.value)}>{exercises.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label><button disabled={plan.days[editDay].exerciseIds.includes(addId)} onClick={()=>updateDay({name:plan.days[editDay].name==='Rest'?'Full Body':plan.days[editDay].name,exerciseIds:[...plan.days[editDay].exerciseIds,addId]})}>Add to day</button><h3>Schedule</h3>{plan.days.map((d,i)=><div className="day" key={i}><small>{days[i]}</small><h3>{d.name}</h3><p>{d.exerciseIds.map(nameOf).join(' · ')||'Rest'}</p></div>)}</section>}
 {page==='Workout'&&<section><h2>Log a completed set</h2><form onSubmit={add}>{picker}<p>{exercise.equipment} · {exercise.primary.join(', ')}</p>{last&&<p>Last set: {last.weight} kg × {last.reps} <button type="button" onClick={()=>{setWeight(String(last.weight));setReps(String(last.reps))}}>Use values</button></p>}{record&&<p>Personal record: {record.weight} kg × {record.reps}</p>}<label>Date<input type="date" max={today} required value={date} onChange={e=>setDate(e.target.value)}/></label><div className="stats"><label>Weight (kg)<input required type="number" min="0" step="any" value={weight} onChange={e=>setWeight(e.target.value)}/></label><label>Reps<input required type="number" min="1" step="1" value={reps} onChange={e=>setReps(e.target.value)}/></label></div><button className="primary">Save set</button></form><p role="status">{message}</p><h3>Sets on {date}</h3>{entries.filter(e=>e.date===date&&e.exerciseId===exerciseId).map(e=><div className="line" key={e.id}>{e.weight} kg × {e.reps}<button onClick={()=>setEntries(old=>old.filter(x=>x.id!==e.id))}>Remove</button></div>)}</section>}
 {page==='Library'&&<section><h2>Exercise library</h2><label>Search<input placeholder="Exercise, muscle or equipment" value={query} onChange={e=>setQuery(e.target.value)}/></label><label>Muscle filter<select value={selected??''} onChange={e=>setSelected(e.target.value as Muscle||null)}><option value="">All muscles</option>{muscles.map(m=><option key={m}>{m}</option>)}</select></label><p>{visible.length} exercises</p>{visible.map(e=><article key={e.id}><h3>{e.name}</h3><small>{e.equipment} · Primary: {e.primary.join(', ')} · Secondary: {e.secondary.join(', ')||'None listed'}</small><p>{e.instructions}</p><button onClick={()=>choose(e.id)}>Log exercise</button><button onClick={()=>setExerciseId(e.id)}>Show muscles</button>{exerciseId===e.id&&<BodyMap counts={Object.fromEntries(e.primary.map(m=>[m,1]))} secondary={e.secondary} selected={null} onSelect={setSelected}/>}</article>)}</section>}
 {page==='Goals'&&<section><h2>Strength targets</h2><form onSubmit={addGoal}>{picker}<p>{exercise.equipment}</p><div className="stats"><label>Target kg<input required type="number" min="0.01" step="any" value={target} onChange={e=>setTarget(e.target.value)}/></label><label>Target reps<input required type="number" min="1" step="1" value={targetReps} onChange={e=>setTargetReps(e.target.value)}/></label></div><label>Deadline<input type="date" required min={today} value={deadline} onChange={e=>setDeadline(e.target.value)}/></label><p>{progression(last?.weight??0,+target)}</p><button className="primary">Create goal</button></form><p role="status">{message}</p>{goals.map(g=><article key={g.id}><small>{achieved(g,entries)?'ACHIEVED':g.deadline<today?'DEADLINE PASSED':'IN PROGRESS'} · {g.deadline}</small><h3>{nameOf(g.exerciseId)}</h3><strong>{g.weight} kg × {g.reps}</strong><button className="remove" onClick={()=>setGoals(old=>old.filter(x=>x.id!==g.id))}>Remove</button></article>)}</section>}
 {page==='History'&&<section><h2>Training history</h2>{!entries.length&&<p>No sets logged yet.</p>}{[...new Set(entries.map(e=>e.date))].sort().reverse().map(d=><article key={d}><h3>{d}</h3><p>{volume(entries.filter(e=>e.date===d)).toLocaleString()} kg logged volume</p>{entries.filter(e=>e.date===d).map(e=><div className="line" key={e.id}>{nameOf(e.exerciseId)} <span>{e.weight} kg × {e.reps}</span></div>)}</article>)}</section>}
 <footer>Stored in this browser only · No account or cloud sync yet</footer></main>
}
createRoot(document.getElementById('root')!).render(<App/>);
