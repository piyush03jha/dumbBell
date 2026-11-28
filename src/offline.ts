import type {User,Snapshot} from './account';
const key='dumbbell:offline:v1';
type Record={user:User;snapshot:Snapshot;verifiedAt:number};
const get=()=>{try{return JSON.parse(localStorage.getItem(key)??'null') as Record|null}catch{return null}};
const flag=(id:string)=>'dumbbell:offline:enabled:'+id;
export function offlineEnabled(id:string){try{return localStorage.getItem(flag(id))==='yes'}catch{return false}}
export function enableOffline(id:string){try{localStorage.setItem(flag(id),'yes');return true}catch{return false}}
export function readOffline(id?:string){const r=get();return r&&(!id||id===r.user.id)&&offlineEnabled(r.user.id)?r:null}
export function writeOffline(user:User,snapshot:Snapshot){try{const old=get();if(old?.snapshot.pending&&old.user.id!==user.id)return false;localStorage.setItem(key,JSON.stringify({user,snapshot,verifiedAt:old?.user.id===user.id?old.verifiedAt:Date.now()}));return true}catch{return false}}
export function clearOffline(id:string){try{if(get()?.user.id===id)localStorage.removeItem(key);localStorage.removeItem(flag(id))}catch{}}
