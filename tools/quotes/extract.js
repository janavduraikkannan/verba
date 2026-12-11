#!/usr/bin/env node
/* SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 janavduraikkannan and Linguae contributors */
/* Usage: node tools/quotes/extract.js <perseus-dir> <work-id>   (work-id like phi0448.phi001)
   Prints the passages of that Perseus Latin edition as JSON: [{ref, la}]. */
const fs=require('fs'),path=require('path'),{extract}=require('./lib.js');
const [dir,id]=process.argv.slice(2);
if(!dir||!id){console.error('usage: extract.js <perseus-dir> <work-id>');process.exit(2)}
const [a,w]=id.split('.'),folder=path.join(dir,'data',a,w);
const f=fs.existsSync(folder)&&fs.readdirSync(folder).find(x=>/-lat\d*\.xml$/.test(x));
if(!f){console.error('no Latin edition in '+folder);process.exit(1)}
console.log(JSON.stringify(extract(path.join(folder,f))));
