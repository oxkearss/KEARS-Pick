const path=require('node:path');
const p=require(process.env.PUPPETEER || 'puppeteer-core');
module.exports=async()=>{const browser=await p.launch({
  executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  pipe:true,headless:true,enableExtensions:true,args:['--disable-background-networking','--no-first-run','--disable-sync']});
  try{const id=await browser.installExtension(process.env.PICK_PACKAGE||path.resolve(__dirname,'../extension'));return {browser,id}}catch(e){await browser.close();throw e}};
