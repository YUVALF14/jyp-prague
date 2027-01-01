const assets = /*ASSETS*/ {};
const limits = {
  email:254, name:100, phone:30, in_prague:75, education:100,
  study:120, profession:140, workplace:160, sector:100, linkedin:350, attendance:80,
  goals:1500, contribution:600, introduction:100
};
async function register(request,db){
  if (new Date() >= new Date('2027-01-30T23:00:00Z')) return new Response('Applications have closed.',{status:410});
  if(request.headers.get('content-type')!=='application/json') return new Response(null,{status:403});
  const body = await request.text();
  if(body.length>10000) return new Response(null,{status:413});
  let data;
  try {data=JSON.parse(body)} catch {return new Response(null,{status:400})}
  const bad = new Response('Please check your details.',{status:400});
  if(!data || data.website) return bad;
  const entry={};
  for(const [key,max] of Object.entries(limits)){
    const value=data[key]??'';
    if(typeof value!=='string'||value.length>max)return bad;
    entry[key]=value.trim();
  }
  if(!entry.name || !entry.profession || !entry.workplace || !entry.sector || !entry.attendance ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(entry.email))return bad;
  entry.email=entry.email.toLowerCase();
  entry.age=Number(data.age);
  if(!Number.isInteger(entry.age)||entry.age<1||entry.age>120)return bad;
  for(const field of ['interests','followup']){
    const values=data[field];
    if(!Array.isArray(values)||values.length>12||values.some(v=>typeof v!=='string'||v.length>100))return bad;
    entry[field]=values.join(' | ');
  }
  entry.future_updates=data.future_updates==='yes'?1:0;
  const keys=Object.keys(entry);
  const sql='INSERT INTO registrations ('+keys.join(',')+') VALUES ('+keys.map(()=>'?').join(',')+') ON CONFLICT(email) DO NOTHING';
  await db.prepare(sql).bind(...Object.values(entry)).run();
  return Response.json({received:true},{headers:{'Cache-Control':'no-store'}});
}
const imageTypes={
  '/prague.webp':'image/webp',
  '/omer.jpg':'image/jpeg',
  '/share-launch-v1.jpg':'image/jpeg',
  '/share-network-v2.jpg':'image/jpeg',
  '/share-networking-v3.jpg':'image/jpeg',
  '/share-networking-brunch-2027-01-30.jpg':'image/jpeg',
  '/brand-icon.png':'image/png',
  '/favicon.png':'image/png',
  '/favicon.ico':'image/png',
  '/apple-touch-icon.png':'image/png'
};
function renderPage(path){
  const publicOrigin='https://jypprague.cz';
  const registration=path!=='/';
  const title=registration?'Apply for JYP Prague Networking Brunch · 30 January 2027':'JYP Prague · Networking Brunch | 30 January 2027';
  const description='Jewish professional network in Prague for people aged 25–40: business, finance, technology and entrepreneurship. Networking Brunch, 30 January 2027 at 11:30. Participation fee: 350 CZK.';
  return assets.html
    .replaceAll('__PAGE_TITLE__',title)
    .replaceAll('__PAGE_DESCRIPTION__',description)
    .replaceAll('__PAGE_URL__',publicOrigin+(registration?'/register/':'/'))
    .replaceAll('__PUBLIC_ORIGIN__',publicOrigin);
}
export default {
  async fetch(request,env){
    const url=new URL(request.url);
    const path=url.pathname;
    if(path==='/register' && ['POST','OPTIONS'].includes(request.method)){
      const origin=request.headers.get('Origin');
      const fromPages=origin==='https://jypprague.cz';
      if(!fromPages && ((origin && origin!==url.origin) || request.headers.get('Sec-Fetch-Site')==='cross-site')){
        return new Response(null,{status:403});
      }
      if(request.method==='OPTIONS'){
        if(!fromPages || request.headers.get('Access-Control-Request-Method')!=='POST')return new Response(null,{status:403});
        return new Response(null,{status:204,headers:{
          'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST',
          'Access-Control-Allow-Headers':'Content-Type','Vary':'Origin'
        }});
      }
      const result=await register(request,env.DB);
      if(fromPages)result.headers.set('Access-Control-Allow-Origin',origin);
      result.headers.set('Vary','Origin');
      return result;
    }
    if(request.method!=='GET'&&request.method!=='HEAD')return new Response(null,{status:405});
    const head=request.method==='HEAD';
    if(path==='/'||path==='/register'||path==='/register/')return new Response(head?null:renderPage(path),{headers:{
      'Content-Type':'text/html;charset=UTF-8','Referrer-Policy':'no-referrer',
      'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'
    }});
    if(Object.hasOwn(imageTypes,path)){
      const key=path==='/favicon.ico'?'/favicon.png':path;
      const bytes=Uint8Array.from(atob(assets[key]),c=>c.charCodeAt(0));
      return new Response(head?null:bytes,{headers:{
        'Content-Type':imageTypes[path],
        'Content-Length':String(bytes.byteLength),
        'X-Content-Type-Options':'nosniff',
        'Cache-Control':path.startsWith('/share-')?'public,max-age=604800,immutable':'public,max-age=3600'
      }});
    }
    return new Response(null,{status:404});
  }
};
