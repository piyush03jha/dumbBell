import express from 'express';
import {randomUUID} from 'node:crypto';
import {hashPassword,verifyPassword,newToken,tokenHash,cookieName,cookieToken} from './auth.mjs';
import {signupSchema,loginSchema,saveSchema} from './validation.mjs';
import {z} from 'zod';
import {resolve} from 'node:path';
const sevenDays=7*24*60*60*1000;
const publicUser=u=>({id:u.id,name:u.name,email:u.email});
const dummy=await hashPassword('not-a-user-password');
export function createApp(store,{secure=false,origin='',dist=null,trustProxy=false}={}){
 const app=express();app.disable('x-powered-by');if(trustProxy)app.set('trust proxy',1);
 app.use((req,res,next)=>{res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'strict-origin-when-cross-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=()'});next()});
 app.use('/api',(req,res,next)=>{res.set('Cache-Control','no-store');if(!['GET','HEAD','OPTIONS'].includes(req.method)){const actual=req.get('Origin');const expected=origin||req.protocol+'://'+req.get('host');if(actual!==expected)return res.status(403).json({error:'Request origin not allowed.'});if(!req.is('application/json'))return res.status(415).json({error:'JSON required.'})}next()});
 app.use('/api',express.json({limit:'8mb'}));
 const attempts=new Map();const duration=15*60*1000;
 function limited(req,res,next){const now=Date.now();for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k);const key=req.ip??'unknown';let v=attempts.get(key);if(!v){if(attempts.size>=10000)return res.status(429).json({error:'Try again later.'});v={count:0,until:now+duration};attempts.set(key,v)}if(++v.count>15){res.set('Retry-After',String(Math.ceil((v.until-now)/1000)));return res.status(429).json({error:'Too many attempts. Try again later.'})}next()}
 const options={httpOnly:true,secure,sameSite:'lax',path:'/'};
 async function startSession(req,res,user){const old=cookieToken(req);if(old)await store.deleteSession(tokenHash(old));const token=newToken();await store.addSession({token:tokenHash(token),userId:user.id,expiresAt:new Date(Date.now()+sevenDays)});res.cookie(cookieName,token,{...options,maxAge:sevenDays});res.json({user:publicUser(user)})}
 async function requireUser(req,res,next){const token=cookieToken(req);const s=token&&await store.findSession(tokenHash(token));const user=s&&await store.userById(s.userId);if(!user)return res.status(401).json({error:'Please sign in.'});if(req.get('X-Dumbbell-Account')&&req.get('X-Dumbbell-Account')!==user.id)return res.status(409).json({error:'Account changed. Sign in with the original account before syncing.'});req.user=user;next()}
 app.get('/api/health',(_req,res)=>res.json({ok:true}));
 app.post('/api/auth/signup',limited,async(req,res)=>{const p=signupSchema.safeParse(req.body);if(!p.success)return res.status(400).json({error:'Enter a name, valid email and password of 10–128 characters.'});const {name,email,password}=p.data;const user={id:randomUUID(),name,email,passwordHash:await hashPassword(password),createdAt:new Date()};if(!await store.createUser(user))return res.status(409).json({error:'An account with this email already exists.'});await startSession(req,res,user)});
 app.post('/api/auth/login',limited,async(req,res)=>{const p=loginSchema.safeParse(req.body);if(!p.success)return res.status(400).json({error:'Enter a valid email and password.'});const user=await store.userByEmail(p.data.email);const valid=await verifyPassword(p.data.password,user?.passwordHash??dummy);if(!user||!valid)return res.status(401).json({error:'Incorrect email or password.'});await startSession(req,res,user)});
 app.post('/api/auth/logout',async(req,res)=>{const t=cookieToken(req);if(t)await store.deleteSession(tokenHash(t));res.clearCookie(cookieName,options);res.json({ok:true})});
 app.get('/api/auth/me',requireUser,(req,res)=>res.json({user:publicUser(req.user)}));
 app.get('/api/state',requireUser,(req,res)=>res.json({revision:req.user.revision,data:req.user.data}));
 app.put('/api/state',requireUser,async(req,res)=>{const p=saveSchema.safeParse(req.body);if(!p.success)return res.status(400).json({error:'Training data is invalid or exceeds account limits.'});const {revision,data}=p.data;if(!await store.save(req.user.id,revision,data))return res.status(409).json({error:'Training data changed on another device. Reload or export your unsaved changes.'});res.json({revision:revision+1})});
 app.get('/api/photos',requireUser,async(req,res)=>res.json({photos:await store.listPhotos(req.user.id)}));
 app.post('/api/photos',requireUser,async(req,res)=>{const schema=z.object({date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),pose:z.enum(['Front','Side','Back','Other']),note:z.string().max(500),data:z.string().max(400000).regex(/^[A-Za-z0-9+/]+={0,2}$/)});const p=schema.safeParse(req.body);if(!p.success)return res.status(400).json({error:'Invalid photo.'});const bytes=Buffer.from(p.data.data,'base64');if(bytes.length<4||bytes.length>280000||bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217)return res.status(400).json({error:'Only compressed JPEG images up to 280 KB are supported.'});const {data,...metadata}=p.data;const photo={...metadata,id:randomUUID(),data};if(!await store.addPhoto(req.user.id,photo))return res.status(409).json({error:'Gallery limit reached (30 photos).'});res.status(201).json({photo:{...metadata,id:photo.id}})});
 app.get('/api/photos/:id',requireUser,async(req,res)=>{const photo=await store.getPhoto(req.user.id,req.params.id);if(!photo)return res.status(404).json({error:'Photo not found.'});res.set('Content-Type','image/jpeg').send(Buffer.from(photo.data,'base64'))});
 app.delete('/api/photos/:id',requireUser,async(req,res)=>{if(!await store.deletePhoto(req.user.id,req.params.id))return res.status(404).json({error:'Photo not found.'});res.json({ok:true})});
 app.use('/api',(_req,res)=>res.status(404).json({error:'Not found.'}));
 if(dist){app.use(express.static(resolve(dist),{index:false}));app.get(/.*/,(_req,res)=>res.sendFile(resolve(dist,'index.html')))}
 app.use((err,_req,res,_next)=>{if(err.type==='entity.too.large')return res.status(413).json({error:'Training data is too large.'});if(err instanceof SyntaxError&&err.status===400)return res.status(400).json({error:'Invalid JSON.'});console.error('API error',err.name);res.status(500).json({error:'Server error. Try again.'})});
 return app
}
