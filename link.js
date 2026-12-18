'use strict';
// One local Studio window shares one KUBIX draft with CMD. No system commands or file API.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {randomBytes} = require('node:crypto');
const K = require('./core');

function openLink(cmd,onEdit) {
  let rev=0, text=cmd.source(), origin;
  const route='/'+randomBytes(24).toString('hex')+'/';
  const bundle=fs.readFileSync(path.join(__dirname,'index.html'),'utf8')
    .replace("connect-src 'none'","connect-src 'self'")
    .replace('<body data-mode=', '<body data-paired="true" data-mode=');
  const state=()=>{
    if (text!==cmd.source()) {text=cmd.source();rev++;}
    return {rev,text};
  };
  const server=http.createServer({requestTimeout:7000,headersTimeout:6000},async(req,res)=>{
    const send=(status,body='{}',type='application/json')=>{
      res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
        'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
        'X-Frame-Options':'DENY','Cross-Origin-Resource-Policy':'same-origin'});
      res.end(body);
    };
    if ('http://'+req.headers.host!==origin || (req.headers.origin && req.headers.origin!==origin))
      return send(403);
    if (req.url===route && req.method==='GET') return send(200,bundle,'text/html');
    if (req.url!==route+'state' || req.headers['x-kubix']!=='studio') return send(404);
    if (req.method==='GET') return send(200,JSON.stringify(state()));
    if (req.method!=='POST' || req.headers.origin!==origin ||
        req.headers['content-type']!=='application/json') return send(403);
    try {
      let bytes=0;
      const chunks=[];
      for await (const buf of req) {
        bytes+=buf.length;
        if (bytes>K.limits.input*6+512) return send(413);
        chunks.push(buf);
      }
      const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if (data.rev!==state().rev) return send(409,JSON.stringify({rev}));
      K.compileText(data.text);
      const previous=text;
      cmd.setSource(data.text);
      const after=state();
      send(200,JSON.stringify({rev:after.rev}));
      if (previous!==text) onEdit(previous,text);
    } catch {
      if (!res.headersSent) send(400);
    }
  });
  server.maxConnections=8;
  return new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.listen(0,'127.0.0.1',()=>{
      origin='http://127.0.0.1:'+server.address().port;
      resolve({url:origin+route,close(){server.close();server.closeAllConnections();}});
    });
  });
}
module.exports=openLink;
