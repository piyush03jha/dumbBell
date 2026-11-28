import {MongoClient} from 'mongodb';
export async function mongoStore(uri,dbName='dumbbell'){
 const client=new MongoClient(uri);await client.connect();const db=client.db(dbName),users=db.collection('users'),sessions=db.collection('sessions');
 await users.createIndex({email:1},{unique:true});await sessions.createIndex({token:1},{unique:true});await sessions.createIndex({expiresAt:1},{expireAfterSeconds:0});
 return {
 async createUser(user){try{await users.insertOne({...user,_id:user.id,data:null,revision:0});return true}catch(e){if(e.code===11000)return false;throw e}},
 async userByEmail(email){return users.findOne({email})},
 async userById(id){return users.findOne({_id:id})},
 async addSession(s){await sessions.insertOne(s)},
 async findSession(token){return sessions.findOne({token,expiresAt:{$gt:new Date()}})},
 async deleteSession(token){await sessions.deleteOne({token})},
 async save(id,revision,data){const result=await users.updateOne({_id:id,revision},{$set:{data,updatedAt:new Date()},$inc:{revision:1}});return result.modifiedCount===1},
 async close(){await client.close()}
 }
}
