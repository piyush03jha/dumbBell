import {MongoClient} from 'mongodb';
export async function mongoStore(uri,dbName='dumbbell'){
 const client=new MongoClient(uri);await client.connect();const db=client.db(dbName),users=db.collection('users'),sessions=db.collection('sessions'),photos=db.collection('progressPhotos');
 await users.createIndex({email:1},{unique:true});await sessions.createIndex({token:1},{unique:true});await sessions.createIndex({expiresAt:1},{expireAfterSeconds:0});
 return {
 async createUser(user){try{await users.insertOne({...user,_id:user.id,data:null,revision:0});return true}catch(e){if(e.code===11000)return false;throw e}},
 async userByEmail(email){return users.findOne({email})},
 async userById(id){return users.findOne({_id:id})},
 async addSession(s){await sessions.insertOne(s)},
 async findSession(token){return sessions.findOne({token,expiresAt:{$gt:new Date()}})},
 async deleteSession(token){await sessions.deleteOne({token})},
 async save(id,revision,data){const result=await users.updateOne({_id:id,revision},{$set:{data,updatedAt:new Date()},$inc:{revision:1}});return result.modifiedCount===1},
 async listPhotos(userId){const doc=await photos.findOne({_id:userId},{projection:{'items.data':0}});return doc?.items??[]},
 async addPhoto(userId,photo){try{await photos.updateOne({_id:userId},{$setOnInsert:{items:[]}},{upsert:true})}catch(e){if(e.code!==11000)throw e}const result=await photos.updateOne({_id:userId,$expr:{$lt:[{$size:'$items'},30]}},{$push:{items:photo}});return result.modifiedCount===1},
 async getPhoto(userId,id){const doc=await photos.findOne({_id:userId,'items.id':id},{projection:{items:{$elemMatch:{id}}}});return doc?.items?.[0]??null},
 async deletePhoto(userId,id){return (await photos.updateOne({_id:userId},{$pull:{items:{id}}})).modifiedCount===1},
 async close(){await client.close()}
 }
}
