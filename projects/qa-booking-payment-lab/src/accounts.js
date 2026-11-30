'use strict';
const {randomUUID,randomBytes,scryptSync,timingSafeEqual}=require('node:crypto');
const {ApiError}=require('./domain');
class Accounts {
  constructor({now=Date.now,ttl=900000}={}){this.users=new Map();this.sessions=new Map();this.resets=new Map();this.now=now;this.ttl=ttl;}
  register(p){
    if(!p||typeof p.email!=='string'||!/^demo-[a-z0-9-]{1,24}@example\.test$/.test(p.email)||typeof p.password!=='string'||p.password.length<10||p.password.length>128)throw new ApiError(400,'synthetic_account_required');
    if(this.users.has(p.email))throw new ApiError(409,'account_exists');
    const salt=randomBytes(16).toString('hex'),id=randomUUID();
    this.users.set(p.email,{id,salt,hash:scryptSync(p.password,salt,32)});return {id,email:p.email};
  }
  login(p){
    const u=this.users.get(p?.email);
    if(!u||typeof p.password!=='string'||p.password.length>128||!timingSafeEqual(u.hash,scryptSync(p.password,u.salt,32)))throw new ApiError(401,'invalid_credentials');
    const token=randomBytes(32).toString('hex');this.sessions.set(token,{id:u.id,expires:this.now()+this.ttl});return {token,expiresInMs:this.ttl};
  }
  require(header){
    const token=typeof header==='string'&&header.startsWith('Bearer ')?header.slice(7):'';
    const s=this.sessions.get(token);
    if(!s||s.expires<=this.now()){this.sessions.delete(token);throw new ApiError(401,'invalid_session');}
    return s.id;
  }
  // Local demo only: returns a synthetic reset token directly rather than sending email.
  requestReset(p){
    const u=this.users.get(p?.email);
    if(!u)throw new ApiError(404,'synthetic_account_not_found');
    for(const [key,value] of this.resets)if(value.email===p.email||value.expires<=this.now())this.resets.delete(key);
    const token=randomBytes(32).toString('hex');
    this.resets.set(token,{email:p.email,expires:this.now()+300000});
    return {demoResetToken:token,expiresInMs:300000};
  }
  resetPassword(p){
    const entry=this.resets.get(p?.token);
    if(!entry||entry.expires<=this.now()){this.resets.delete(p?.token);throw new ApiError(400,'invalid_reset_token');}
    if(typeof p.password!=='string'||p.password.length<10||p.password.length>128)throw new ApiError(400,'invalid_password');
    const u=this.users.get(entry.email),salt=randomBytes(16).toString('hex');
    u.hash=scryptSync(p.password,salt,32);u.salt=salt;
    this.resets.delete(p.token);
    for(const [key,session] of this.sessions)if(session.id===u.id)this.sessions.delete(key);
    return {reset:true};
  }
  logout(header){this.require(header);this.sessions.delete(header.slice(7));return {loggedOut:true};}
}
module.exports={Accounts};
