import test from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../server/app.mjs';
import {hashPassword,verifyPassword,tokenHash,newToken} from '../server/auth.mjs';
import {mongoStore} from '../server/store.mjs';
import {stateSchema} from '../server/validation.mjs';
import {randomUUID} from 'node:crypto';
import {MongoClient} from 'mongodb';
const base=()=>({entries:[],goals:[],plan:{name:'Test',days:Array.from({length:7},()=>({name:'Rest',exerciseIds:[]}))},session:null,finished:[],available:[],increment:2.5});
const sample={id:'set1',date:'2026-11-27',exerciseId:'db-press',weight:17.5,reps:10,loggedAt:'2026-11-27T12:00:00.000Z'};
function memoryStore(){const users=new Map(),sessions=new Map();return {async createUser(u){if([...users.values()].some(x=>x.email===u.email))return false;users.set(u.id,{...u,revision:0,data:null});return true},async userByEmail(e){return [...users.values()].find(x=>x.email===e)},async userById(id){return users.get(id)},async addSession(s){sessions.set(s.token,s)},async findSession(t){const s=sessions.get(t);return s&&s.expiresAt>new Date()?s:null},async deleteSession(t){sessions.delete(t)},async save(id,revision,data){const u=users.get(id);if(!u||u.revision!==revision)return false;users.set(id,{...u,revision:revision+1,data:structuredClone(data)});return true}}}
test('passwords are salted, hashed and verified; session tokens are random',async()=>{const a=await hashPassword('strong-password'),b=await hashPassword('strong-password');assert.notEqual(a,b);assert.ok(!a.includes('strong-password'));assert.equal(await verifyPassword('strong-password',a),true);assert.equal(await verifyPassword('wrong',a),false);assert.notEqual(newToken(),newToken());assert.equal(tokenHash(newToken()).length,64)});
test('state validation accepts old logs and rejects invalid exercise, duplicates, dates and measurements',()=>{assert.equal(stateSchema.safeParse({...base(),entries:[sample]}).success,true);for(const e of [{...sample,exerciseId:'unknown'},{...sample,date:'2026-02-30'},{...sample,reps:0},{...sample,weight:-1}])assert.equal(stateSchema.safeParse({...base(),entries:[e]}).success,false);assert.equal(stateSchema.safeParse({...base(),entries:[sample,sample]}).success,false)});
async function exerciseAPI(store,t){const origin='https://dumbbell.test';const server=createApp(store,{origin,secure:true}).listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));t.after(()=>new Promise(r=>server.close(r)));const url='http://127.0.0.1:'+server.address().port;
 async function req(path,method='GET',body={},cookie='',requestOrigin=origin){const r=await fetch(url+'/api'+path,{method,headers:{...(method==='GET'?{}:{'Content-Type':'application/json','Origin':requestOrigin}),...(cookie?{Cookie:cookie}:{})},body:method==='GET'?undefined:JSON.stringify(body)});return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')??''}}
 assert.equal((await req('/state')).status,401);
 const a=await req('/auth/signup','POST',{name:'Alpha',email:'ALPHA@example.com',password:'correct-password'});assert.equal(a.status,200);assert.match(a.cookie,/HttpOnly/i);assert.match(a.cookie,/Secure/i);assert.match(a.cookie,/SameSite=Lax/i);assert.equal(a.body.user.email,'alpha@example.com');assert.equal(a.body.user.passwordHash,undefined);
 const ac=a.cookie.split(';')[0];assert.equal((await req('/auth/signup','POST',{name:'Again',email:'alpha@example.com',password:'correct-password'})).status,409);
 const b=await req('/auth/signup','POST',{name:'Beta',email:'beta@example.com',password:'other-password'});assert.equal(b.status,200);const bc=b.cookie.split(';')[0];
 assert.equal((await req('/state','PUT',{revision:0,data:{...base(),entries:[sample]}},ac,'https://attacker.test')).status,403);
 assert.equal((await req('/state','PUT',{revision:0,data:{...base(),entries:[{...sample,reps:-1}]}},ac)).status,400);
 assert.equal((await req('/state','PUT',{revision:0,data:{...base(),entries:[sample]}},ac)).status,200);
 const own=await req('/state','GET',{},ac);assert.equal(own.body.data.entries[0].weight,17.5);assert.equal(own.body.revision,1);
 const other=await req('/state','GET',{},bc);assert.equal(other.body.data,null);
 assert.equal((await req('/state','PUT',{revision:0,data:base()},ac)).status,409);
 assert.equal((await req('/auth/login','POST',{email:'alpha@example.com',password:'bad-password'})).status,401);
 const login=await req('/auth/login','POST',{email:'alpha@example.com',password:'correct-password'});assert.equal(login.status,200);const cc=login.cookie.split(';')[0];assert.equal((await req('/state','GET',{},cc)).body.data.entries.length,1);
 assert.equal((await req('/auth/logout','POST',{},cc)).status,200);assert.equal((await req('/state','GET',{},cc)).status,401);
}
test('account API: signup, login, private state, validation, CSRF, conflict protection, logout',async t=>exerciseAPI(memoryStore(),t));
test('same account API contract against MongoDB', {skip:!process.env.TEST_MONGODB_URI},async t=>{const uri=process.env.TEST_MONGODB_URI,db='dumbbell_ci_'+randomUUID().replaceAll('-','');const store=await mongoStore(uri,db);t.after(async()=>{await store.close();const client=new MongoClient(uri);try{await client.connect();await client.db(db).dropDatabase()}finally{await client.close()}});await exerciseAPI(store,t)});

test('new account fields are validated without stripping training data',()=>{const result=stateSchema.safeParse({...base(),entries:[{...sample,kind:'drop',note:'Slow descent'}],measurements:[{id:'m',date:sample.date,metric:'weight',value:75}],savedPlans:[{id:'p',plan:base().plan}],favorites:['db-press'],session:{id:'s',date:sample.date,startedAt:1,name:'Push',day:{name:'Push',exerciseIds:['db-press'],groups:{'db-press':'A'},notes:{'db-press':'Controlled descent'}},restUntil:123,note:'Great session'}});assert.equal(result.success,true);assert.equal(result.data.entries[0].note,'Slow descent');assert.equal(result.data.measurements[0].value,75);assert.equal(result.data.session.restUntil,123);assert.equal(result.data.session.day.groups['db-press'],'A');assert.equal(stateSchema.safeParse({...base(),measurements:[{id:'m',date:sample.date,metric:'bodyFat',value:101}]}).success,false)});
