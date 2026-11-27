export const muscles = ['Chest','Back','Shoulders','Biceps','Triceps','Forearms','Quads','Hamstrings','Glutes','Calves','Core'] as const;
export type Muscle = typeof muscles[number];
export type Exercise = {id:string;name:string;primary:Muscle[];secondary:Muscle[];equipment:string;multiplier:number;instructions:string};
export type Entry = {id:string;date:string;exerciseId:string;weight:number;reps:number;loggedAt:string};
export type Goal = {id:string;exerciseId:string;weight:number;reps:number;createdAt:string;deadline:string};
export type Day = {name:string;exerciseIds:string[]};
export type Plan = {name:string;days:Day[]};
const exercise = (id:string,name:string,primary:Muscle[],secondary:Muscle[],equipment:string,multiplier:number,instructions:string):Exercise => ({id,name,primary,secondary,equipment,multiplier,instructions});
const db='Dumbbells (per hand)', bb='Barbell (total)', cable='Cable', machine='Machine (external load)';
export const exercises:Exercise[] = [
exercise('db-press','Flat Dumbbell Press',['Chest'],['Triceps','Shoulders'],db,2,'Keep feet planted and shoulder blades stable. Lower under control and press smoothly.'),
exercise('incline','Incline Dumbbell Press',['Chest'],['Triceps','Shoulders'],db,2,'Use a modest incline. Keep wrists stacked and control the descent.'),
exercise('bench','Barbell Bench Press',['Chest'],['Triceps','Shoulders'],bb,1,'Use a spotter or safety arms. Keep feet planted and lower under control.'),
exercise('fly','Cable Fly',['Chest'],['Shoulders'],cable,1,'Use a comfortable range with a slight elbow bend. Log combined external load.'),
exercise('ohp','Dumbbell Shoulder Press',['Shoulders'],['Triceps'],db,2,'Brace the trunk, avoid excessive back arch and press smoothly.'),
exercise('lat','Lat Pulldown',['Back'],['Biceps','Forearms'],cable,1,'Pull elbows down without swinging and control the return.'),
exercise('row','Seated Cable Row',['Back'],['Biceps','Forearms'],cable,1,'Keep torso stable and pull elbows back.'),
exercise('bb-row','Barbell Row',['Back'],['Biceps','Core'],bb,1,'Hinge at the hips, brace and pull the bar toward the torso.'),
exercise('squat','Barbell Squat',['Quads','Glutes'],['Core'],bb,1,'Brace and descend within a comfortable range. Use safety arms.'),
exercise('rdl','Romanian Deadlift',['Hamstrings','Glutes'],['Back','Core'],bb,1,'Hinge at the hips with a neutral spine and keep the bar close.'),
exercise('leg-press','Leg Press',['Quads','Glutes'],['Hamstrings'],machine,1,'Keep your hips supported and avoid locking knees forcefully.'),
exercise('leg-curl','Leg Curl',['Hamstrings'],[],machine,1,'Adjust the machine to fit and control the movement.'),
exercise('leg-extension','Leg Extension',['Quads'],[],machine,1,'Use a comfortable range and avoid jerking the load.'),
exercise('raise','Dumbbell Lateral Raise',['Shoulders'],[],db,2,'Raise smoothly to a comfortable height without swinging.'),
exercise('rear-fly','Dumbbell Rear Delt Fly',['Shoulders'],['Back'],db,2,'Hinge and move arms outward with control.'),
exercise('curl','Dumbbell Curl',['Biceps'],['Forearms'],db,2,'Keep elbows stable and lower slowly.'),
exercise('hammer','Hammer Curl',['Biceps','Forearms'],[],db,2,'Keep palms facing inward and avoid swinging.'),
exercise('pushdown','Triceps Pushdown',['Triceps'],[],cable,1,'Keep elbows by your sides and extend smoothly.'),
exercise('extension','Overhead Dumbbell Triceps Extension',['Triceps'],[], 'Single dumbbell (total)',1,'Keep the movement controlled and within a comfortable range.'),
exercise('calf','Standing Calf Raise',['Calves'],[],machine,1,'Raise heels and lower under control.'),
exercise('crunch','Cable Crunch',['Core'],[],cable,1,'Flex the trunk with control rather than pulling with the arms.')
];
const routines:Record<string,string[]>={Push:['db-press','incline','ohp','raise','pushdown'],Pull:['lat','row','rear-fly','curl','hammer'],Legs:['squat','rdl','leg-curl','calf','crunch'],Upper:['db-press','lat','row','raise','curl','pushdown'],Lower:['leg-press','rdl','leg-extension','calf'],'Full Body':['squat','db-press','row','rdl','crunch'],Chest:['db-press','incline','fly'],Back:['lat','row','bb-row'],Shoulders:['ohp','raise','rear-fly'],Arms:['curl','hammer','pushdown','extension'],'Chest / Back':['db-press','incline','lat','row'],'Shoulders / Arms':['ohp','raise','curl','pushdown']};
export function routine(name:string):Day{return {name,exerciseIds:[...(routines[name]??[])]}}
export const dayTypes= ['Rest',...Object.keys(routines)];
export const plans:Plan[]=[
['Push Pull Legs (6 days)','Push','Pull','Legs','Push','Pull','Legs','Rest'],
['Push Pull Legs (3 days)','Push','Rest','Pull','Rest','Legs','Rest','Rest'],
['Upper Lower','Upper','Lower','Rest','Upper','Lower','Rest','Rest'],
['Full Body','Full Body','Rest','Full Body','Rest','Full Body','Rest','Rest'],
['Bro Split','Chest','Back','Shoulders','Legs','Arms','Rest','Rest'],
['Arnold Split','Chest / Back','Shoulders / Arms','Legs','Chest / Back','Shoulders / Arms','Legs','Rest']
].map(([name,...days])=>({name,days:days.map(routine)}));
export function dateKey(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function weekStart(d=new Date()){const copy=new Date(d);copy.setDate(copy.getDate()-(copy.getDay()+6)%7);return dateKey(copy)}
export function volume(entries:Entry[]){return entries.reduce((sum,e)=>sum+e.weight*e.reps*(exercises.find(x=>x.id===e.exerciseId)?.multiplier??1),0)}
export function muscleSets(entries:Entry[]){const counts=Object.fromEntries(muscles.map(m=>[m,0])) as Record<Muscle,number>;for(const e of entries)for(const m of exercises.find(x=>x.id===e.exerciseId)?.primary??[])counts[m]++;return counts}
export function achieved(goal:Goal,entries:Entry[]){return entries.some(e=>e.exerciseId===goal.exerciseId&&e.loggedAt>=goal.createdAt&&e.date>=dateKey(new Date(goal.createdAt))&&e.date<=goal.deadline&&e.weight>=goal.weight&&e.reps>=goal.reps)}
export function progression(weight:number,target:number){if(weight<=0)return 'Log a baseline first.';if(target<=weight)return 'Build repetitions or improve technique at your current load.';if((target-weight)/weight>0.1)return 'Large increase. Build repetitions first; revise the deadline if needed.';return 'Consider increasing only after reaching your rep range with good form and adequate recovery.'}
export function validSet(weight:string,reps:string,date:string,today=dateKey()){return weight.trim()!==''&&Number.isFinite(+weight)&&+weight>=0&&Number.isInteger(+reps)&&+reps>0&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&date<=today}
