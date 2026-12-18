const fs=require('fs')
const ts=require('typescript')
const root='apps/editor/app/roles/create/'
const read=file=>fs.readFileSync(file,'utf8')
let js='const modules={},cache={};function require(name){if(cache[name])return cache[name].exports;const m=cache[name]={exports:{}};modules[name](m,m.exports);return m.exports}\n'
for(const [lib,name,pkg=lib] of [['react','react'],['react/jsx-runtime','react-jsx-runtime','react'],['react-dom','react-dom'],['scheduler','scheduler'],['react-dom/client','react-dom-client','react-dom']]){
 const folder=require('node:path').dirname(require.resolve(pkg+'/package.json'))+'/'
 js+='/* '+read(folder+'LICENSE')+' */\nmodules["'+lib+'"]=(module,exports)=>{'+read(folder+'cjs/'+name+'.production.js')+'\n}\n'
}
js+='/* '+read(root+'vendor/Freehand-MIT.txt')+' */\nmodules["./vendor/freehand"]=(module,exports)=>{'+ts.transpileModule(read(root+'vendor/freehand.js'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,allowJs:true},fileName:'freehand.js'}).outputText+'\n}\n'
for(const n of ['../../../components/dia-editions/turn-arrow.tsx','cafe.ts','figure.ts','profile.ts','threads.ts','marks.tsx','expression.ts','shade.tsx','limb.tsx','costume.tsx','adorn.ts','hats.ts','accents.tsx','ink.tsx','curves.tsx','licenses.ts','lettering.ts','tailor.tsx','folds.ts','cut.ts','response.ts','pull.ts','cast.ts','answers.ts','scenery.tsx','card.tsx','icons.tsx','studio.tsx']){
 const out=ts.transpileModule(read(root+n),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX},fileName:n})
 js+='modules["'+(n.startsWith('../')?'':'./')+n.slice(0,n.lastIndexOf('.'))+'"]=(module,exports)=>{'+out.outputText+'\n}\n'
}
js+='require("react-dom/client").createRoot(document.getElementById("sheet")).render(require("react").createElement(require("./studio").Studio,{offline:true}))'
const pen='apps/editor/public/visual/ink-stage/pen/'
const css=read(root+'studio.css').replace(/\.\/vendor\/[\w-]+\.woff2/g,file=>'data:font/woff2;base64,'+fs.readFileSync(root+file).toString('base64'))
  .replace(/(\.\.\/\.\.\/\.\.\/components\/dia-editions\/diastage|\/visual\/ink-stage\/zhitai)\.svg/g,file=>'data:image/svg+xml;base64,'+fs.readFileSync((file.startsWith('/')?'apps/editor/public':root)+file).toString('base64'))
const paper='/* '+read(pen+'Paper-MIT.txt')+' */\n'+read(pen+'paper-core.min.js')
fs.writeFileSync(process.argv[2]||'handoff/2026-12-18/role.html','<!doctype html><html lang="zh-Hans"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>自创角色卡 · 咫台 DiaStage</title><style>body{margin:0}svg{display:block}'+css+'</style><script>'+paper+'</script><body><div id=sheet></div><script>'+js.replace('http://127.0.0.1:4826/','../../START.html').replace(/<\/script/ig,'<\\/script')+'</script></body></html>')

