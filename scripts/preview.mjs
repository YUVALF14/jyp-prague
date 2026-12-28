import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import worker from '../dist/server/index.js';
const db=new DatabaseSync(':memory:');
for(const migration of readdirSync('drizzle').filter(name=>name.endsWith('.sql')).sort()) db.exec(readFileSync('drizzle/'+migration,'utf8'));
const DB={prepare(sql){return {bind(...args){return {run(){return db.prepare(sql).run(...args)}}}}}};
const server=createServer(async(req,res)=>{
  const chunks=[];
  for await (const chunk of req)chunks.push(chunk);
  const request=new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,body:chunks.length?Buffer.concat(chunks):undefined});
  const reply=await worker.fetch(request,{DB});
  res.writeHead(reply.status,Object.fromEntries(reply.headers));
  res.end(Buffer.from(await reply.arrayBuffer()));
});
const portIndex=process.argv.indexOf('--port');
server.listen(Number(portIndex>0?process.argv[portIndex+1]:process.env.PORT||5173),'0.0.0.0');
