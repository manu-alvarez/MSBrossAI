import {copyFileSync,mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
const require=createRequire(import.meta.url), root=dirname(require.resolve('pdfjs-dist/package.json'));
for(const folder of ['../public-edition/public/','../public/']){const to=new URL(folder,import.meta.url);mkdirSync(to,{recursive:true});copyFileSync(join(root,'legacy/build/pdf.worker.min.mjs'),new URL('pdf.worker.min.mjs',to));copyFileSync(join(root,'LICENSE'),new URL('pdfjs-LICENSE.txt',to));}
