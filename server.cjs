const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {networkInterfaces} = require('node:os');
const {spawn} = require('node:child_process');

const lan = process.argv.includes('--lan');
const localAddress = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;
const adapters = Object.entries(networkInterfaces());
const addresses = adapters
  .filter(([name])=>!/virtual|vethernet|wsl|loopback|vpn|tunnel/i.test(name))
  .sort(([a],[b])=>Number(/wi-?fi|wireless|wlan/i.test(b))-Number(/wi-?fi|wireless|wlan/i.test(a)))
  .flatMap(([,connections])=>connections);
const host = lan
  ? addresses.find(entry=>entry.family==='IPv4'&&!entry.internal&&localAddress.test(entry.address))?.address
  : '127.0.0.1';
if(!host){
  console.error('No local IPv4 address found. Connect the laptop to Wi-Fi or Ethernet.');
  process.exit(1);
}
const port = Number(process.env.PHENIKAA_PORT || (lan?8045:8044));
const types = {
  '.html':'text/html; charset=utf-8',
  '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8',
  '.png':'image/png',
  '.glb':'model/gltf-binary'
};

http.createServer((request,response)=>{
  if(!['GET','HEAD'].includes(request.method)){
    response.writeHead(405,{Allow:'GET, HEAD'}).end();return;
  }
  const pathname=new URL(request.url,'http://localhost').pathname;
  let requested;
  try{requested=decodeURIComponent(pathname);}catch{response.writeHead(400).end();return;}
  if(requested==='/')requested='/index.html';
  if(requested==='/api/arena')requested='/api/arena.json';
  const file=path.resolve(__dirname,'.'+requested),type=types[path.extname(file)];
  if(!file.startsWith(__dirname+path.sep)||!type){response.writeHead(404).end();return;}
  fs.readFile(file,(error,data)=>{
    if(error){response.writeHead(404).end();return;}
    response.writeHead(200,{'Content-Type':type,'Content-Length':data.length,'X-Content-Type-Options':'nosniff'});
    response.end(request.method==='HEAD'?undefined:data);
  });
}).on('error',error=>{
  console.error(error.code==='EADDRINUSE'?`Port ${port} is already in use.`:error.message);
  process.exitCode=1;
}).listen(port,host,()=>{
  const url=`http://${host}:${port}/`;
  console.log(url);
  if(lan)console.log('Open this URL on a phone connected to the same Wi-Fi.');
  if(process.argv.includes('--open')&&process.platform==='win32'){
    spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{stdio:'ignore',detached:true}).unref();
  }
});
