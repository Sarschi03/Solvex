import { after,before,it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import type { Server } from 'node:http';
import { Pool } from 'pg';
import argon2 from 'argon2';
import { app,pool } from '../src/app.js';
const schema=`solvex_features_${process.pid}_${Date.now()}`;
const db=new Pool({host:process.env.DB_HOST,port:Number(process.env.DB_PORT??5432),database:process.env.DB_NAME,user:process.env.DB_USER,password:process.env.DB_PASSWORD});
pool.options.options=`-c search_path=${schema}`;
let server:Server,base:string,admin:string,manager:string,owner:string,employee:string,ownerId:string;
async function call(path:string,cookie?:string,method='GET',body?:unknown){const res=await fetch(base+'/api'+path,{method,headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:body===undefined?undefined:JSON.stringify(body)});return{status:res.status,body:await res.json().catch(()=>({})),cookie:res.headers.get('set-cookie')?.split(';')[0]};}
const login=(identifier:string)=>call('/auth/login',undefined,'POST',{identifier,password:'AdminTest123!'});
before(async()=>{
  await db.query(`CREATE SCHEMA ${schema}`);await pool.query(await readFile(new URL('../../database/schema.sql',import.meta.url),'utf8'));
  const hash=await argon2.hash('AdminTest123!');
  await pool.query("INSERT INTO administrators(first_name,last_name,email,password_hash) VALUES('A','Admin','admin@test.si',$1) RETURNING id",[hash]);
  ownerId=(await pool.query("INSERT INTO customers(first_name,last_name,email,password_hash,address,postal_code,city) VALUES('Ana','Test','owner@admin.si',$1,'Test 1','2000','Maribor') RETURNING id",[hash])).rows[0].id;
  await pool.query("INSERT INTO account_usernames(username,customer_id) VALUES('owner-test',$1)",[ownerId]);
  await pool.query("INSERT INTO employees(first_name,last_name,email,password_hash,phone,service_type) VALUES('Jan','Test','worker@admin.si',$1,'000','electrical')",[hash]);
  await pool.query("INSERT INTO managers(first_name,last_name,email,password_hash,phone) VALUES('M','Test','manager@admin.si',$1,'000') RETURNING id",[hash]);
  server=app.listen(0,'127.0.0.1');await new Promise<void>(resolve=>server.once('listening',resolve));const address=server.address();assert.ok(address&&typeof address!=='string');base=`http://127.0.0.1:${address.port}`;
  admin=(await login('admin@test.si')).cookie!;owner=(await login('owner-test')).cookie!;manager=(await login('manager@admin.si')).cookie!;employee=(await login('worker@admin.si')).cookie!;
});
after(async()=>{if(server)await new Promise<void>(resolve=>server.close(()=>resolve()));await pool.end();await db.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);await db.end();});
it('only optional registry keys and manager requests are accepted',async()=>{
  assert.equal((await call('/features')).status,401);
  for(const cookie of[owner,employee])assert.equal((await call('/feature-changes',cookie)).status,403);
  assert.equal((await call('/feature-changes',admin,'POST',{})).status,403);
  for(const feature_key of['plants','requests','reports','authentication','inventory','code','unknown'])assert.equal((await call('/feature-changes',manager,'POST',{feature_key,proposed_enabled:false,reason:'Test'})).status,400);
  assert.equal((await call('/feature-changes',manager,'POST',{feature_key:'recommendations',proposed_enabled:'false',reason:'Test'})).status,400);
  assert.equal((await call('/feature-changes',manager,'POST',{feature_key:'recommendations',proposed_enabled:false,reason:' '})).status,400);
  const features=await call('/features',owner);assert.equal(features.body.settings.recommendations,true);assert.equal(features.body.settings.useful_information,true);assert.equal(features.body.registry.filter((item:{optional:boolean})=>item.optional).length,2);
});
async function requestChange(key='recommendations',enabled=false){const result=await call('/feature-changes',manager,'POST',{feature_key:key,proposed_enabled:enabled,reason:'Preverjena zahteva'});assert.equal(result.status,201);return result.body.change.id;}
async function prepare(id:string){const result=await call(`/feature-changes/${id}/prepare`,admin,'POST',{test_notes:'Preverjen izoliran predogled in API testi.'});assert.equal(result.status,200,JSON.stringify(result.body));}
async function approve(id:string){const result=await call(`/feature-changes/${id}/approve`,manager,'POST',{});assert.equal(result.status,200,JSON.stringify(result.body));}
it('publication requires preparation and explicit approval by the requesting manager',async()=>{
  const id=await requestChange();
  assert.equal((await call(`/feature-changes/${id}/publish`,admin,'POST',{})).status,409);
  assert.equal((await call(`/feature-changes/${id}/approve`,manager,'POST',{})).status,409);
  assert.equal((await call(`/feature-changes/${id}/prepare`,manager,'POST',{})).status,403);
  assert.equal((await call(`/feature-changes/${id}/prepare`,admin,'POST',{test_notes:''})).status,400);
  await prepare(id);assert.equal((await call('/features',owner)).body.settings.recommendations,true);
  const hash=await argon2.hash('AdminTest123!');await pool.query("INSERT INTO managers(first_name,last_name,email,password_hash,phone) VALUES('Other','Manager','other-features@test.si',$1,'000')",[hash]);const other=(await login('other-features@test.si')).cookie!;
  assert.equal((await call(`/feature-changes/${id}/approve`,other,'POST',{})).status,403);assert.deepEqual((await call('/feature-changes',other)).body.changes,[]);
  assert.equal((await call(`/feature-changes/${id}/publish`,admin,'POST',{})).status,409);
  await approve(id);assert.equal((await call(`/feature-changes/${id}/publish`,manager,'POST',{})).status,403);
  assert.equal((await call(`/feature-changes/${id}/publish`,admin,'POST',{})).status,200);
  assert.equal((await call(`/feature-changes/${id}/publish`,admin,'POST',{})).status,409);
  const settings=(await call('/features',owner)).body.settings;assert.equal(settings.recommendations,false);assert.equal(settings.revision,1);
  assert.equal((await pool.query('SELECT recommendations FROM feature_settings')).rows[0].recommendations,false);
  assert.deepEqual((await call('/feature-changes',admin)).body.events.filter((e:{change_id:string})=>e.change_id===id).map((e:{state:string})=>e.state),['requested','prepared','approved','published']);
});
it('stale prepared approval and stale approved publication cannot overwrite a later revision',async()=>{
  const staleApproval=await requestChange('useful_information'),stalePublish=await requestChange('recommendations',true),winner=await requestChange('useful_information');
  await prepare(staleApproval);await prepare(stalePublish);await approve(stalePublish);await prepare(winner);await approve(winner);
  assert.equal((await call(`/feature-changes/${winner}/publish`,admin,'POST',{})).status,200);
  assert.equal((await call(`/feature-changes/${staleApproval}/approve`,manager,'POST',{})).status,409);
  assert.equal((await call(`/feature-changes/${stalePublish}/publish`,admin,'POST',{})).status,409);
  assert.equal((await call('/features',owner)).body.settings.useful_information,false);
});
it('concurrent publications serialize and exactly one revision wins',async()=>{
  const a=await requestChange('recommendations',true),b=await requestChange('useful_information',true);
  for(const id of[a,b]){await prepare(id);await approve(id);}
  const results=await Promise.all([a,b].map(id=>call(`/feature-changes/${id}/publish`,admin,'POST',{})));
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
});
