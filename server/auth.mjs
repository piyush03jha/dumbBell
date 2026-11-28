import {randomBytes,scrypt,timingSafeEqual,createHash} from 'node:crypto';
import {promisify} from 'node:util';
const derive=promisify(scrypt);
export async function hashPassword(password){const salt=randomBytes(16).toString('hex');const key=await derive(password,salt,64);return salt+':'+key.toString('hex')}
export async function verifyPassword(password,stored){try{const [salt,hex]=stored.split(':');const expected=Buffer.from(hex,'hex');if(expected.length!==64)return false;const actual=await derive(password,salt,64);return timingSafeEqual(expected,actual)}catch{return false}}
export const newToken=()=>randomBytes(32).toString('base64url');
export const tokenHash=token=>createHash('sha256').update(token).digest('hex');
export const cookieName='dumbbell_session';
export function cookieToken(req){const cookie=req.headers.cookie?.split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='));const token=cookie?.slice(cookieName.length+1);return token&&/^[A-Za-z0-9_-]{43}$/.test(token)?token:null}
