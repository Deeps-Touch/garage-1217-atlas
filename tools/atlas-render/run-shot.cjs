// wrapper so playwright-core resolves from tools/newcars/node_modules without copying it again.
const path=require('path'); module.paths.push(path.join(__dirname,'..','newcars','node_modules')); require('./shot.cjs');
