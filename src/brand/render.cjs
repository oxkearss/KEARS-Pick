const fs=require('node:fs'),p=require(process.env.PUPPETEER||'puppeteer-core'),path=require('node:path');
(async()=>{const b=await p.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
try{const page=await b.newPage();
let svg=fs.readFileSync(__dirname+'/KEARS-Pick.svg','utf8');
for(let size of [16,32,48,128,512]){
 await page.setViewport({width:size,height:size});
 await page.setContent('<style>body{margin:0}svg{width:100%;height:100%;display:block}</style>'+svg);
 await page.screenshot({omitBackground:true,path:size===512?__dirname+'/KEARS-Pick.png':path.join(__dirname,'../../extension/icons/'+size+'.png')});
}}finally{await b.close()}})()
