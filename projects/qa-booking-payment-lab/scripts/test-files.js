'use strict';
const fs=require('node:fs'),path=require('node:path');
module.exports=['tests/api','tests/domain'].flatMap(dir=>fs.readdirSync(path.join(__dirname,'..',dir)).filter(f=>f.endsWith('.test.js')).sort().map(f=>dir+'/'+f));
