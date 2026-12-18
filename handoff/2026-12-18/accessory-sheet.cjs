const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const {execFileSync} = require('node:child_process')
const {hats} = require('../../apps/editor/app/roles/create/hats.ts')
const {collars,ties} = require('../../apps/editor/app/roles/create/adorn.ts')

const rows = [
  ['帽饰','Hats',hats,[-43,-39,86,49],1.88,287,403,[-15,-9,-8,-9,-15,-11,-11,-10]],
  ['衣领','Collars',collars,[-52,-16,104,85],1.8,594,743,[1,7,17,21,10,16,20,13]],
  ['领饰','Ties',ties,[-42,-10,84,111],2,974,1150,[39,40,8,33,18,37,25,41]],
]
const sheet = '咫台-配饰图谱.svg'
const output = __dirname
const files = {}
const number = n=>String(n+1).padStart(2,'0')
const serif = "Songti SC, SimSun, Noto Serif CJK SC, serif"
const latin = "Baskerville, Times New Roman, serif"
const svg = (title,box,content)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${box[2]}" height="${box[3]}" viewBox="${box.join(' ')}" stroke-linejoin="miter">
<title>${title}</title>
<rect id="paper" x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" fill="#fff"/>
${content}
</svg>`

function drawing({name,face,ink,line},id){
  assert.match(name,/^[\p{L}0-9·（）-]+$/u)
  for(const d of [face,ink,line])assert.match(d,/^\s*[Mm][0-9aAcChHlLmMqQsStTvVzZ,.\s+-]+$/)
  return `<g id="${id}"><title>${name}</title>
<path id="${id}-face" d="${face}" fill="#fff" stroke="#000" stroke-width="1.45"/>
<path id="${id}-ink" d="${ink}" fill="#000"/>
<path id="${id}-line" d="${line}" fill="none" stroke="#000" stroke-width="1"/>
</g>`
}

let art = `<g font-family="${serif}" fill="#000">
<text x="73" y="109" font-size="54" font-weight="bold" letter-spacing="6">配饰图谱</text>
<text x="345" y="108" font-family="${latin}" font-style="italic" font-size="31">Costume Accessories</text>
<text x="1724" y="107" text-anchor="end" font-size="34">咫台 <tspan font-family="${latin}" font-size="39">DiaStage</tspan></text>
<path d="M74 149L597 151 1726 150 1725 152 75 154ZM76 1208L1727 1206 1725 1210Z"/>
<path d="M76 456H1724M76 802H1724" stroke="#000" stroke-width=".85"/>`
let index = ''
rows.forEach(([title,english,items,box,scale,center,baseline,pivots],row)=>{
  assert.equal(items.length,8)
  index+=`<section><h2>${title}</h2><ol>`
  art+=`<g id="${english}">
<text x="76" y="${center-35}" font-family="${latin}" font-style="italic" font-size="22">${number(row)}</text>
<path d="M109 ${center-42}h54l-52 2Z"/>
<text x="75" y="${center+11}" font-size="34" font-weight="bold" letter-spacing="4">${title}</text>
<text x="76" y="${center+48}" font-family="${latin}" font-size="24" font-style="italic">${english}</text>`
  items.forEach((item,i)=>{
    const id=english[0]+number(i),cx=330+i*186
    // The sheet centers visible ink, while each file keeps its attachment point.
    const cy=center-pivots[i]*scale
    const group=drawing(item,id)
    const file=`${number(row)}-${title}/${id}-${item.name}.svg`
    files[file]=svg(item.name,box,group)
    index+=`<li><a href="${file}"><i>${id}</i>${item.name}</a></li>`
    art+=`<g transform="translate(${cx} ${cy}) scale(${scale})">${group}</g>
<text x="${cx}" y="${baseline}" text-anchor="middle" font-size="23" letter-spacing="1">${item.name}</text>`
  })
  art+='</g>'
  index+='</ol></section>'
})
files[sheet]=svg('咫台 DiaStage · 配饰图谱',[0,0,1800,1272],art+'</g>')
files['配饰索引.html']=`<!doctype html><html lang="zh-Hans"><meta charset="utf-8"><title>配饰索引 · 咫台 DiaStage</title>
<style>
body{max-width:54em;margin:5vh auto;padding:0 5%;font:17px/1.7 ${serif};color:#000;background:#fff}
header,main{display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid}
header{border-bottom-width:3px}main{padding:1em 0 1.6em;flex-wrap:wrap}section{min-width:10em}
ol{list-style:none;margin:0;padding:0}li{margin:.22em 0}i{font-family:${latin};margin-right:1em}
a{color:inherit;text-underline-offset:.25em}li a{text-decoration:none}a:hover{text-decoration:underline}
@media print{body{margin:0;font-size:11pt}footer a:after{content:'  ' attr(href);font:9pt ${latin}}footer a{display:block}}
</style>
<header><h1>配饰索引</h1><a href="${sheet}">查看配饰图谱</a><b>咫台 DiaStage</b></header>
<p>点击款名打开独立 SVG。每款的白底、白色轮廓、黑色块面和细线均可在矢量编辑器中分别调整。</p>
<main>${index}</main>
<footer><h2>款式参考</h2><p>线稿由咫台重新绘制。参考用户提供的款式图与 The Met 公开馆藏条目，未使用馆藏原图。</p>
<a href="https://www.metmuseum.org/art/collection/search/112706">高礼帽</a>　
<a href="https://www.metmuseum.org/art/collection/search/79077">衣领</a>　
<a href="https://www.metmuseum.org/art/collection/search/676065">领巾</a></footer></html>`

execFileSync('python',['-X','utf8','-c',`
import json,sys,zipfile,xml.etree.ElementTree as ET
files=json.load(sys.stdin)
for name,content in files.items():
    if name.endswith('.svg'):
        ET.fromstring(content)
with zipfile.ZipFile(sys.argv[1],'w',zipfile.ZIP_DEFLATED) as z:
    for name,content in files.items():
        z.writestr(name,content)
with zipfile.ZipFile(sys.argv[1]) as z:
    assert len(z.namelist())==26 and all(z.read(n).decode()==s for n,s in files.items())
`,path.join(output,'咫台-配饰线稿.zip')],{input:JSON.stringify(files)})
fs.writeFileSync(path.join(output,sheet),files[sheet])
assert.equal(fs.readFileSync(path.join(output,sheet),'utf8'),files[sheet])
console.log('24 editable drawings, sheet and index verified.')
