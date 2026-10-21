import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { writeFileSync, existsSync } from 'node:fs';
import { passwordHash, publicOrigin } from '../server/security.mjs';
// Suppress echo while reading the password, including on terminals that redraw input.
let muted=false;
const output=new Writable({write(chunk,encoding,cb){if(!muted)process.stdout.write(chunk);cb();}});
const rl=createInterface({input:process.stdin,output,terminal:!!process.stdin.isTTY});
try {
  if(existsSync('.env'))throw Error('.env already exists. Edit it locally or move it before running setup.');
  const origin=publicOrigin((await rl.question('App origin [http://localhost:3000]: ')).trim()||'http://localhost:3000');
  process.stdout.write('Workspace password (at least 14 characters): ');muted=true;
  const password=await rl.question('');muted=false;process.stdout.write('\n');
  if(password.length<14)throw Error('Choose a password with at least 14 characters.');
  process.stdout.write('Confirm password: ');muted=true;
  const confirm=await rl.question('');muted=false;process.stdout.write('\n');
  if(password!==confirm)throw Error('Passwords do not match. Nothing was saved.');
  const port=new URL(origin).port||'3000';
  writeFileSync('.env',`HOST=127.0.0.1\nPORT=${port}\nAPP_ORIGIN=${origin}\nDATA_DIR=./data\nOWNER_PASSWORD_HASH=${passwordHash(password)}\n`,{mode:0o600,flag:'wx'});
  console.log('Local configuration saved. Run npm start.');
}catch(e){muted=false;console.error(e.message);process.exitCode=1;}finally{rl.close();}
