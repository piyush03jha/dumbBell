import {useState,useEffect,useRef} from 'react';
import type {FormEvent,SetStateAction,Dispatch,ReactNode} from 'react';
import {plans} from './domain';
import type {Entry,Goal,Plan} from './domain';
import type {Session,FinishedSession} from './Workout';
import type {Measurement,SavedPlan} from './advanced';
export type User={id:string;name:string;email:string};
export type TrainingData={entries:Entry[];goals:Goal[];plan:Plan;session:Session|null;finished:FinishedSession[];available:string[];increment:number;measurements?:Measurement[];savedPlans?:SavedPlan[];favorites?:string[]};
export type Snapshot={revision:number;data:TrainingData|null};
export const emptyData=():TrainingData=>({entries:[],goals:[],plan:structuredClone(plans[0]),session:null,finished:[],available:[],increment:2.5});
export class ApiError extends Error{constructor(public status:number,message:string){super(message)}}
export async function api<T>(path:string,method='GET',body?:unknown):Promise<T>{const r=await fetch('/api'+path,{method,credentials:'same-origin',headers:method==='GET'?{}:{'Content-Type':'application/json'},body:method==='GET'?undefined:JSON.stringify(body??{})});const data=await r.json().catch(()=>null);if(!r.ok||!data)throw new ApiError(r.status,data?.error??'Could not connect to the server.');return data}
export function readLegacy():TrainingData|null{try{const get=<T,>(key:string,initial:T):T=>{const raw=localStorage.getItem('dumbbell:v2:'+key);return raw?JSON.parse(raw):initial};const d=emptyData();if(!['entries','goals','plan','session','finishedSessions','equipment','increment'].some(k=>localStorage.getItem('dumbbell:v2:'+k)!==null))return null;return {entries:get('entries',d.entries),goals:get('goals',d.goals),plan:get('plan',d.plan),session:get('session',d.session),finished:get('finishedSessions',d.finished),available:get('equipment',d.available),increment:get('increment',d.increment)}}catch{return null}}
export function useCloud(initial:Snapshot){
 const [data,setData]=useState(()=>initial.data??emptyData()),[status,setStatus]=useState('Synced'),[dirty,setDirty]=useState(false),[canImport,setCanImport]=useState(initial.data===null),[busy,setBusy]=useState(false);
 const current=useRef(data),saved=useRef(data),revision=useRef(initial.revision),flight=useRef<Promise<boolean>|null>(null),timeout=useRef<ReturnType<typeof setTimeout>|null>(null),alive=useRef(true),conflict=useRef(false);
 const publish=(s:string)=>{if(alive.current)setStatus(s)};
 function flush():Promise<boolean>{
   if(timeout.current){clearTimeout(timeout.current);timeout.current=null}
   if(flight.current)return flight.current;
   if(conflict.current)return Promise.resolve(false);
   if(current.current===saved.current)return Promise.resolve(true);
   if(alive.current)setBusy(true);
   const task=(async()=>{try{
     while(current.current!==saved.current){const snapshot=current.current;publish('Saving…');const r=await api<{revision:number}>('/state','PUT',{revision:revision.current,data:snapshot});revision.current=r.revision;saved.current=snapshot;if(alive.current)setCanImport(false)}
     if(alive.current){setDirty(false);setStatus('Synced')}return true;
   }catch(e){if(e instanceof ApiError&&e.status===409)conflict.current=true;publish(e instanceof Error?e.message:'Save failed.');return false}
   finally{flight.current=null;if(alive.current)setBusy(false)}})();
   flight.current=task;return task
 }
 function replace(next:TrainingData){current.current=next;setData(next);setDirty(true);setCanImport(false);if(!conflict.current){publish('Unsaved changes');if(timeout.current)clearTimeout(timeout.current);timeout.current=setTimeout(()=>void flush(),500)}}
 function field<K extends keyof TrainingData>(key:K):Dispatch<SetStateAction<TrainingData[K]>>{return value=>{const prev=current.current[key];const next=typeof value==='function'?(value as (v:TrainingData[K])=>TrainingData[K])(prev):value;replace({...current.current,[key]:next})}}
 async function reload(){if(flight.current)return;if(!window.confirm('Discard unsaved changes and load the latest account data?'))return;if(timeout.current){clearTimeout(timeout.current);timeout.current=null}setBusy(true);try{const r=await api<Snapshot>('/state');const next=r.data??emptyData();current.current=next;saved.current=next;revision.current=r.revision;conflict.current=false;setData(next);setDirty(false);setCanImport(r.data===null);publish('Synced')}catch(e){publish(e instanceof Error?e.message:'Could not reload.')}finally{setBusy(false)}}
 useEffect(()=>{alive.current=true;const warn=(e:BeforeUnloadEvent)=>{if(current.current!==saved.current){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',warn);return()=>{alive.current=false;if(timeout.current)clearTimeout(timeout.current);window.removeEventListener('beforeunload',warn)}},[]);
 return {data,status,dirty,busy,canImport,field,replace,flush,reload};
}
export function AuthGate({children}:{children:(user:User,snapshot:Snapshot,logout:()=>Promise<void>)=>ReactNode}){
 const [account,setAccount]=useState<{user:User;snapshot:Snapshot}|null>(null),[loading,setLoading]=useState(true),[bootError,setBootError]=useState(''),[signup,setSignup]=useState(false),[name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[show,setShow]=useState(false);
 async function hydrate(user:User){const snapshot=await api<Snapshot>('/state');setAccount({user,snapshot});setPassword('')}
 async function boot(){setLoading(true);setBootError('');try{const {user}=await api<{user:User}>('/auth/me');await hydrate(user)}catch(e){if(!(e instanceof ApiError&&e.status===401))setBootError(e instanceof Error?e.message:'Connection failed.')}finally{setLoading(false)}}
 useEffect(()=>{void boot()},[]);
 async function submit(e:FormEvent){e.preventDefault();setMessage('');setBusy(true);try{const {user}=await api<{user:User}>('/auth/'+(signup?'signup':'login'),'POST',{name,email,password});await hydrate(user)}catch(e){setMessage(e instanceof Error?e.message:'Could not sign in.')}finally{setBusy(false)}}
 async function logout(){await api('/auth/logout','POST');setAccount(null);setMessage('');setPassword('');setSignup(false)}
 if(account)return children(account.user,account.snapshot,logout);
 return <div className="auth-layout"><div className="auth-visual"><div className="brand"><span className="brandmark">D</span>dumb<span>Bell</span></div><div className="auth-art"><div className="art-ring ring1"/><div className="art-ring ring2"/><svg viewBox="0 0 280 180" aria-hidden="true"><g transform="rotate(-28 140 90)" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round"><path d="M80 90H200"/><rect x="45" y="45" width="35" height="90" rx="10"/><rect x="18" y="60" width="26" height="60" rx="8"/><rect x="200" y="45" width="35" height="90" rx="10"/><rect x="236" y="60" width="26" height="60" rx="8"/></g></svg></div><small>TRAIN WITH PURPOSE</small><h1>Build strength.<br/>See your progress.</h1><p>Your workouts, muscle coverage and next personal best — together in one place.</p></div><div className="auth-form"><div className="brand mobile-brand"><span className="brandmark">D</span>dumb<span>Bell</span></div>{loading?<><h2>Loading your account…</h2><p role="status">Connecting securely.</p></>:bootError?<><h2>Unable to connect</h2><p role="alert">{bootError}</p><button className="primary" onClick={boot}>Try again</button></>:<><span className="eyebrow">YOUR TRAINING SPACE</span><h1>{signup?'Create your account':'Welcome back'}</h1><p>{signup?'Start your personal training journey.':'Sign in to access your personal workouts.'}</p><form onSubmit={submit}>{signup&&<label>Full name<input required autoComplete="name" maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/></label>}<label>Email address<input type="email" required autoComplete="email" maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<div className="password-row"><input type={show?'text':'password'} autoComplete={signup?'new-password':'current-password'} required minLength={signup?10:1} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)} placeholder={signup?'At least 10 characters':'Your password'}/><button type="button" onClick={()=>setShow(!show)}>{show?'Hide':'Show'}</button></div></label>{message&&<p className="error" role="alert">{message}</p>}<button className="primary auth-submit" disabled={busy}>{busy?'Connecting…':signup?'Create account':'Sign in'}</button></form><p>{signup?'Already registered?':'New to dumbBell?'} <button className="text-button" onClick={()=>{setSignup(!signup);setMessage('');setPassword('')}}>{signup?'Sign in':'Create an account'}</button></p><small>Your training records are private to your account.</small></>}</div></div>
}
