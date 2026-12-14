import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSameOrigin } from '@/lib/auth/request-origin';
import { processEmailQueue } from '@/lib/notifications/email';
export async function POST(request:Request){
 if(!isSameOrigin(request)) return NextResponse.json({}, {status:403});
 const auth=await createClient(); const {data:{user}}=await auth.auth.getUser();
 if(!user)return NextResponse.json({}, {status:401});
 const {data:profile}=await auth.from('profiles').select('role').eq('id',user.id).single();
 if(profile?.role!=='admin')return NextResponse.json({}, {status:403});
 if(!process.env.RESEND_API_KEY)return NextResponse.json({error:'Resend non configuré'}, {status:503});
 const db=createAdminClient();
 try{
 const {action}=await request.json();
 if(action==='test'){
 const {error}=await db.from('email_outbox').upsert({event_key:'test:'+Math.floor(Date.now()/60000),kind:'test',recipient:'admin@internal.invalid',payload:{}},{onConflict:'event_key',ignoreDuplicates:true});if(error)throw error;
 }else if(action==='retry'){
 const {error}=await db.from('email_outbox').update({status:'pending',attempts:0,available_at:new Date().toISOString(),last_error:null}).eq('status','failed').gt('first_attempt_at',new Date(Date.now()-22*3600000).toISOString()).neq('last_error','Reminder no longer relevant');if(error)throw error;
 }else return NextResponse.json({}, {status:400});
 const result=await processEmailQueue();return NextResponse.json(result,{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'Action impossible'}, {status:503});}
}
