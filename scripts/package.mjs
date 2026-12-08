import {createHash} from 'node:crypto';
import {cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

const publicFiles = ['index.html','style.css','manifest.webmanifest','assets','src','content'];
const output = 'dist';
const hash = createHash('sha256');
const worker = readFileSync('sw.js','utf8');

function visit(path) {
  if (statSync(path).isDirectory()) readdirSync(path).sort().forEach(name=>visit(join(path,name)));
  else hash.update(path).update(readFileSync(path));
}

rmSync(output,{recursive:true,force:true});
mkdirSync(output,{recursive:true});
for (const path of publicFiles) {
  visit(path);
  cpSync(path,join(output,path),{recursive:true,force:true});
}
hash.update(worker);
writeFileSync(join(output,'sw.js'),worker.replace('radyoloji-v2-development','radyoloji-v2-'+hash.digest('hex').slice(0,12)));
writeFileSync(join(output,'.nojekyll'),'');
