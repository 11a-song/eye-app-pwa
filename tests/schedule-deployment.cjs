const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
const archive='archive/whole-site-2026-12-01',manifest=JSON.parse(read(archive+'/PRESERVATION.json'));
for(const row of manifest.files){const hash=crypto.createHash('sha256').update(fs.readFileSync(path.join(root,archive,row.file))).digest('hex');assert.equal(hash,row.sha256,'preserved source '+row.file);}
assert.match(read(archive+'/index.html'),/install-welcome/);assert.match(read(archive+'/app.js'),/CataractMedication/);
assert.ok(!read('public/index.html').includes('install-welcome'));assert.match(read('public/index.html'),/schedule-view.js/);
assert.ok(!fs.existsSync(path.join(root,'public/archive')));assert.ok(!fs.existsSync(path.join(root,'public/android')));
assert.match(read('public/admin.html'),/scripts\/admin.js/);assert.match(read('public/scripts/admin-store.js'),/profile.data.role!=='admin'/);
for(const resource of read('public/admin.html').matchAll(/(?:src|href)="((?:scripts|assets)\/[^"#]+|[a-z-]+\.css)"/g))assert.ok(fs.existsSync(path.join(root,'public',resource[1])),'admin asset '+resource[1]);
assert.equal(read('public/scripts/supabase-config.js'),read('projects/doctor-schedule/scripts/supabase-config.js'));
assert.match(read('wrangler.jsonc'),/"directory": "\.\/public"/);
console.log('Deployment: preserved whole-site hashes, schedule-only output, shared protected admin and assets passed.');
