import { notices } from './licenses'

// Both fonts share the SIL OFL 1.1 text in notices. Include both copyright headers.
const penCopyright='Copyright 2018 The Ma Shan Zheng Project Authors (https://github.com/googlefonts/mashanzheng)'

export async function cardFonts(offline:boolean){
  const rules=Array.from(document.styleSheets).flatMap(sheet=>{
    if(sheet.href&&new URL(sheet.href).origin!==location.origin)return []
    return Array.from(sheet.cssRules).filter((r):r is CSSFontFaceRule=>r instanceof CSSFontFaceRule)
  })
  const faces=await Promise.all(['DiaRole','DiaPen'].map(async family=>{
    const rule=rules.find(r=>r.style.fontFamily.replace(/["']/g,'')===family)!
    if(offline)return rule.cssText
    const url=rule.style.getPropertyValue('src').match(/url\(["']?([^"')]+)/)![1]!
    const response=await fetch(new URL(url,rule.parentStyleSheet?.href||location.href))
    if(!response.ok)throw new Error('无法读取角色卡字体')
    const blob=await response.blob()
    const data=await new Promise<string>((resolve,reject)=>{
      const reader=new FileReader()
      reader.onload=()=>resolve(String(reader.result))
      reader.onerror=()=>reject(reader.error)
      reader.readAsDataURL(blob)
    })
    return rule.cssText.replace(url,data)
  }))
  return '/* '+penCopyright+'\n\n'+notices+' */\n'+faces.join('\n')
}
