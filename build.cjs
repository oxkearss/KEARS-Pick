const fs=require('node:fs');
const css=fs.readFileSync(__dirname+'/src/theme.css','utf8');
const icon='data:image/png;base64,'+fs.readFileSync(__dirname+'/extension/icons/48.png').toString('base64');
fs.writeFileSync(__dirname+'/extension/theme.js','const KD_CSS='+JSON.stringify(css)+', KD_ICON='+JSON.stringify(icon)+';\n');
