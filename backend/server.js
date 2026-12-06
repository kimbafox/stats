const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const root = path.resolve(__dirname, '../frontend');
const data = path.join(__dirname, 'ficha.json');
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp'};
function valid(d) {
  return d && typeof d.name==='string' && d.name.length<=75 && (d.description===undefined||typeof d.description==='string'&&d.description.length<=400) && (d.portrait===undefined||typeof d.portrait==='string'&&d.portrait.length<=6000000&&(!d.portrait||/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(d.portrait))) &&
    Array.isArray(d.attributes) && d.attributes.length===6 &&
    d.attributes.every(a=>a && typeof a.name==='string' && a.name.length<=35 && Number.isInteger(a.level) && a.level>=0 && a.level<=5 && (a.description===undefined||typeof a.description==='string'&&a.description.length<=200)) &&
    /^#[0-9a-f]{6}$/i.test(d.fill) && /^#[0-9a-f]{6}$/i.test(d.line) &&
    ['demon','lab','none'].includes(d.art) && typeof d.transparent==='boolean';
}
function json(res,status,value){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));}
http.createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/api/ficha'){
      if(req.method==='GET'){try{json(res,200,JSON.parse(await fs.readFile(data,'utf8')))}catch{json(res,404,{error:'No hay ficha guardada'})}return}
      if(req.method==='POST'){
        let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>6500000){json(res,413,{error:'Solicitud demasiado grande'});return}}
        let d;try{d=JSON.parse(body)}catch{json(res,400,{error:'JSON inválido'});return}
        if(!valid(d)){json(res,400,{error:'Datos inválidos'});return}
        await fs.writeFile(data,JSON.stringify(d,null,2));json(res,200,{ok:true});return;
      }
      json(res,405,{error:'Método no permitido'});return;
    }
    if(req.method!=='GET'){json(res,405,{error:'Método no permitido'});return}
    const file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
    if(!file.startsWith(root+path.sep)||!types[path.extname(file)]){json(res,404,{error:'No encontrado'});return}
    const content=await fs.readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]});res.end(content);
  }catch(e){json(res,e.code==='ENOENT'?404:500,{error:'No se pudo completar la solicitud'})}
}).listen(process.env.PORT||3000,'127.0.0.1',()=>console.log('Personaje Stack: http://localhost:'+(process.env.PORT||3000)));
