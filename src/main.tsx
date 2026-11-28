import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {plans,dateKey,weekStart,volume,muscleSets,achieved,exercises,nameOf,prescription,modeOf,entryLabel,getExercise} from './domain';
import type {Entry,Goal,Muscle,Plan} from './domain';
import {BodyMap} from './BodyMap';
import {Library} from './Library';
import {Plans,days} from './Plans';
import {Workout} from './Workout';
import type {Session,FinishedSession} from './Workout';
import {Goals} from './Goals';
import {Progress,History} from './Progress';
import {MuscleChips,equipment,newId} from './ui';
import './style.css';
function useStored<T,>(key:string,initial:T){const [value,set]=useState<T>(()=>{try{const raw=localStorage.getItem('dumbbell:v2:'+key);return raw?JSON.parse(raw):initial}catch{return initial}});const [error,setError]=useState(false);useEffect(()=>{try{localStorage.setItem('dumbbell:v2:'+key,JSON.stringify(value));setError(false)}catch{setError(true)}},[key,value]);return [value,set,error] as const}
const pages=['Home','Plan','Workout','Library','Goals','Progress','History','Settings'] as const;
type Page=typeof pages[number];
function App(){
 const [entries,setEntries,entryError]=useStored<Entry[]>('entries',[]);
 const [goals,setGoals,goalError]=useStored<Goal[]>('goals',[]);
 const [plan,setPlan,planError]=useStored<Plan>('plan',plans[0]);
 const [session,setSession,sessionError]=useStored<Session|null>('session',null);
 const [finished,setFinished,finishedError]=useStored<FinishedSession[]>('finishedSessions',[]);
 const [available,setAvailable,equipmentError]=useStored<string[]>('equipment',[]);
 const [increment,setIncrement,incrementError]=useStored<number>('increment',2.5);
 const [page,setPage]=useState<Page>('Home'),[exerciseId,setExerciseId]=useState('db-press'),[selected,setSelected]=useState<Muscle|null>(null),[libraryMuscle,setLibraryMuscle]=useState<Muscle|null>(null),[mapRange,setMapRange]=useState('week');
 const [today,setToday]=useState(dateKey());
 useEffect(()=>{const t=window.setInterval(()=>setToday(dateKey()),30000);return ()=>window.clearInterval(t)},[]);
 const todayIndex=(new Date().getDay()+6)%7,day=plan.days[todayIndex];
 const weekly=entries.filter(e=>e.date>=weekStart()&&e.date<=today),mapEntries=mapRange==='today'?weekly.filter(e=>e.date===today):weekly;
 const counts=muscleSets(mapEntries),secondary=muscleSets(mapEntries,true);
 const changeExercise=(id:string)=>{if(getExercise(id))setExerciseId(id)};
 function log(id:string){changeExercise(id);setPage('Workout')}
 function goal(id:string){changeExercise(id);setPage('Goals')}
 function library(m:Muscle|null){setLibraryMuscle(m);setPage('Library')}
 function start(){if(session){setPage('Workout');return}setSession({id:newId(),date:today,startedAt:Date.now(),name:day.name,day:structuredClone(day)});if(day.exerciseIds[0])changeExercise(day.exerciseIds[0]);setPage('Workout')}
 function finish(){if(session){setFinished(old=>[{...session,finishedAt:Date.now()},...old]);setSession(null)}}
 function exportData(){const blob=new Blob([JSON.stringify({version:3,entries,goals,plan,available,increment,finished,sessions:session?[session]:[]},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='dumbBell-'+today+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 return <main><header><div><small>TRAIN WITH PURPOSE</small><h1>dumb<span>Bell</span></h1></div><span className="pill">LOCAL · v0.3</span></header><nav aria-label="Main navigation">{pages.map(p=><button key={p} aria-current={page===p?'page':undefined} className={page===p?'active':''} onClick={()=>p==='Library'?library(null):setPage(p)}>{p}</button>)}</nav>
 {(entryError||goalError||planError||sessionError||finishedError||equipmentError||incrementError)&&<p role="alert">Browser storage is unavailable. Export your records before closing.</p>}
 {page==='Home'&&<><h2>Your training overview</h2><div className="stats">{[['Working sets',weekly.filter(e=>modeOf(e)==='reps'&&!e.warmup).length],['Weekly load volume',volume(weekly).toLocaleString()+' kg'],['Training days',new Set(weekly.map(e=>e.date)).size],['Goals reached',goals.filter(g=>achieved(g,entries)).length+'/'+goals.length]].map(([k,v])=><article key={k}><small>{k}</small><strong>{v}</strong></article>)}</div><section><small>TODAY · {days[todayIndex]}</small><h2>{day.name}</h2><button className="primary" onClick={start}>{session?'Resume workout':'Start workout'}</button>{day.exerciseIds.map(id=><button className="line" key={id} onClick={()=>log(id)}>{nameOf(id)}<span>{prescription(day,id).sets} sets / activities →</span></button>)}{!day.exerciseIds.length&&<p>No planned exercises today. Rest or log your own activity.</p>}</section><section><h2>Muscle activity</h2><label>Period<select value={mapRange} onChange={e=>setMapRange(e.target.value)}><option value="week">This week</option><option value="today">Today</option></select></label><BodyMap counts={counts} secondaryCounts={secondary} selected={selected} onSelect={setSelected}/><p className="legend">Green: direct sets · Amber: secondary involvement · Grey: no logged sets</p>{selected&&<p>{selected}: {counts[selected]} direct / {secondary[selected]} secondary sets <button onClick={()=>library(selected)}>View exercises</button></p>}<MuscleChips counts={counts} secondary={secondary} selected={selected} onSelect={setSelected}/><small>17 schematic muscle groups. Counts exclude warm-ups and timed activities; they do not estimate recovery.</small></section><section><h2>Active goals</h2>{goals.filter(g=>!achieved(g,entries)&&g.deadline>=today).slice(0,4).map(g=><p key={g.id}>{nameOf(g.exerciseId)} · {entryLabel(g)} · {g.deadline}</p>)}<button onClick={()=>setPage('Goals')}>View goals</button></section></>}
 {page==='Plan'&&<Plans plan={plan} onChange={setPlan} available={available}/>}
 {page==='Workout'&&<Workout entries={entries} day={day} exerciseId={exerciseId} onExercise={changeExercise} session={session} onStart={start} onFinish={finish} onAdd={e=>setEntries(old=>[e,...old])} onRemove={id=>setEntries(old=>old.filter(e=>e.id!==id))} available={available} increment={increment} onMuscle={library}/>}
 {page==='Library'&&<Library key={libraryMuscle??'all'} initialMuscle={libraryMuscle} available={available} onLog={log} onGoal={goal}/>}
 {page==='Goals'&&<Goals entries={entries} goals={goals} onChange={setGoals} exerciseId={exerciseId} onExercise={changeExercise} day={day} increment={increment}/>}
 {page==='Progress'&&<Progress entries={entries} exerciseId={exerciseId} onExercise={changeExercise} day={day} increment={increment}/>}
 {page==='History'&&<History entries={entries} sessions={finished} onRemove={id=>setEntries(old=>old.filter(e=>e.id!==id))}/>}
 {page==='Settings'&&<section><h2>Training preferences</h2><label>Available weight increment (kg, same weight convention)<input type="number" min=".01" step="any" value={increment} onChange={e=>{const n=+e.target.value;if(Number.isFinite(n)&&n>0)setIncrement(n)}}/></label><h3>Available equipment</h3><p>Filters exercise alternatives. No selection means all equipment.</p><div className="chips">{equipment.map(eq=><button key={eq} className={available.includes(eq)?'active':''} aria-pressed={available.includes(eq)} onClick={()=>setAvailable(old=>old.includes(eq)?old.filter(x=>x!==eq):[...old,eq])}>{eq}</button>)}</div><h3>Data backup</h3><p>Training records remain in this browser. Export before clearing browser data.</p><button className="primary" onClick={exportData}>Export training data (JSON)</button><p>{exercises.length} exercises from <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noreferrer">Free Exercise DB</a> · Unlicense. Photos require internet.</p></section>}
 <footer>Local-first · No account or cloud sync · Training suggestions are not guarantees</footer></main>
}
createRoot(document.getElementById('root')!).render(<App/>);
