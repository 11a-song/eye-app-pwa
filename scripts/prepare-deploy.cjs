'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),source=path.join(root,'projects','doctor-schedule'),output=path.join(root,'public');
function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{const file=path.join(dir,entry.name);if(entry.isSymbolicLink())throw Error('Symlink not allowed: '+file);return entry.isDirectory()?files(file):[file];});}
const wanted=new Map();
for(const file of files(source)){
  const relative=path.relative(source,file).split(path.sep).join('/');
  if(relative.startsWith('assets/')||relative.startsWith('scripts/')&&relative!=='scripts/serve.cjs'||['index.html','app.js','config.js','styles.css','fonts.css','schedule.css','typography.css','bottom-sheet.css','calendar-labels.css','timetable.css','refresh-banner.css','sw.js','manifest.webmanifest'].includes(relative))wanted.set(relative,file);
}
// Keep the one existing protected admin, its client library, and the data-safe recovery page.
for(const file of ['admin.html','admin.css','admin-schedule.css','scripts/admin.js','scripts/admin-model.js','scripts/admin-store.js','scripts/admin-schedule.js','assets/vendor/supabase-2.119.0.js','recover.html'])wanted.set(file,path.join(root,file));
if(process.argv.includes('--check')){
  if(!fs.existsSync(output))throw Error('Build public/ first');
  for(const [relative,file]of wanted){const target=path.join(output,relative);if(!fs.existsSync(target)||!fs.readFileSync(target).equals(fs.readFileSync(file)))throw Error('Stale deployment file: '+relative);}
  for(const file of files(output))if(!wanted.has(path.relative(output,file).split(path.sep).join('/')))throw Error('Unexpected deployment file: '+file);
}else{
  // Only remove stale generated files inside the explicitly checked output directory.
  if(path.dirname(output)!==root||path.basename(output)!=='public')throw Error('Unexpected output path');
  if(fs.existsSync(output))for(const file of files(output)){if(!wanted.has(path.relative(output,file).split(path.sep).join('/')))fs.unlinkSync(file);}
  for(const [relative,file]of wanted){const target=path.join(output,relative);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(file,target);}
}
console.log('Schedule deployment:',wanted.size,'files; whole-site archive excluded.');
