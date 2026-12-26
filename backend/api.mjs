const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}})
const fail=(error,status=400)=>json({ok:false,error},status)
async function digest(s){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,'0')).join('')}
export async function handleApi(req,env){
 const u=new URL(req.url), path=u.pathname, origin=req.headers.get('Origin');
 if(origin && origin!==u.origin && req.method==='POST')return fail('invalid_origin',403)
 if(req.method==='GET'){
 switch(path){
 case '/api/auth/config':return json({google:false});
 case '/api/auth/me':return json({user:null,signedIn:false});
 case '/api/auth/google/start':case '/api/auth/google/callback':return req.headers.get('Accept')?.includes('text/html')?Response.redirect(u.origin+'/?sign_in=google_not_connected',302):fail('google_not_connected',503);
 case '/api/pay/status':return json({keysBound:false,mode:'setup',ready:false,project:env.SHIPSITE_PROJECT_ID,products:[]});
 case '/api/pay/plan':return json({tier:'free',max_rows:1000,papers:['A4','Letter'],mapping:false,manifest:false,remaining:null,reset_at:null,grants:[],checkout_ready:false});
 case '/api/pay/checkout':case '/api/pay/portal':case '/api/pay/return':
 if(req.headers.get('Accept')?.includes('text/html'))return Response.redirect(u.origin+'/pricing/',302)
 return path.endsWith('return')?fail('invalid_return'):path.endsWith('portal')?fail('buyer_not_found',403):fail('entitlement_config_incomplete',409);
 }
 }
 if(req.method!=='POST')return fail('not_found',404)
 if(path==='/api/auth/logout')return json({ok:true})
 if(path==='/api/pay/webhook')return fail('waffo_not_connected',503)
 if(path==='/api/labels/claim')return fail('sign_in_required',401)
 if(Number(req.headers.get('Content-Length'))>32768)return fail('payload_too_large',413)
 const raw=await req.text();if(raw.length>32768)return fail('payload_too_large',413)
 let body;try{body=JSON.parse(raw)}catch{return fail('invalid_request')}
 if(!body||typeof body!=='object')return fail('invalid_request')
 const now=new Date().toISOString(),db=env.DB
 try{
 if(path==='/api/_site/contact'){
 if(!origin&&req.headers.get('Sec-Fetch-Site')!=='same-origin')return fail('invalid_origin',403)
 const {name,email,message}=body;
 if(![name,email,message].every(v=>typeof v==='string'&&v.trim())||name.length>100||message.length>5000||email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email))return fail('invalid_contact')
 const payload=JSON.stringify({name,email,message})
 const id='msg_'+(await digest(payload+Math.floor(Date.now()/300000))).slice(0,16)
 await db.prepare('INSERT OR IGNORE INTO shipsite_contact_messages(id,path,payload,created_at) VALUES(?,?,?,?)').bind(id,'/contact/',payload,now).run()
 return json({ok:true})
 }
 if(path==='/api/_site/events'){
 const {name,props={}}=body
 if(!/^[a-z_]{2,48}$/.test(name)||['purchase','checkout_completed','refund','checkout_started'].includes(name))return fail('invalid_event')
 const clean={};for(const [k,v] of Object.entries(props||{})){
 if(!/^(site_version_id|probe|retry|tool|tool_id|capability|operation|reason|error|code|source|where|moment|plan|tier|variant|experiment|offer|utm_source|utm_medium|utm_campaign|utm_content|duration_ms|method|format|referrer_host|device|width|placement)$/.test(k))continue
 if(['number','boolean'].includes(typeof v)||typeof v==='string'&&/^[\w .:/-]{1,128}$/.test(v))clean[k]=v
 }
 if(req.headers.get('x-shipsite-probe')==='1'||req.headers.has('x-shipsite-qa-visit'))clean.probe=1
 const page=String(body.path||'/').split(/[?#]/)[0]
 await db.prepare('INSERT INTO shipsite_events(id,name,path,props,sid,occurred_at) VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),name,/^\/[a-z0-9/-]*$/.test(page)?page:'/',JSON.stringify(clean),'',now).run()
 return json({ok:true})
 }
 }catch{return fail('database_unavailable',503)}
 return fail('not_found',404)
}
