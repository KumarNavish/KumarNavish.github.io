// From the repository root with a local static server on PORT.
const {chromium}=require('playwright'),sharp=require('sharp')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
 const page=await browser.newPage()
 await page.goto('http://127.0.0.1:'+(process.env.PORT||3469)+'/hero/hero.css')
 const ids=await page.evaluate(async()=>{
   const {burin,sequence,plate}=await import('/hero/burin.mjs')
   const sheet=document.createElement('canvas')
   sheet.width=sheet.height=700
   const tool=burin(sheet)
   window.impression=async(id,day,diameter,t)=>{
     const art=await plate(id)
     tool.begin(diameter,diameter)
     tool.draw(id,art(t),{x:diameter/2,y:diameter/2,r:diameter/2,day})
     return sheet.toDataURL().split(',')[1]
   }
   return sequence
 })
 for(const id of process.argv.length>2?process.argv.slice(2):ids)for(const suffix of (ids.slice(-4).includes(id)?['-day','','-resolved']:['-day',''])){
   const day=suffix==='-day'
   const data=await page.evaluate(([id,day,t])=>impression(id,day,day?238:224,t),[id,day,+(suffix==='-resolved')])
   const pixels=await sharp(Buffer.from(data,'base64')).ensureAlpha().raw().toBuffer()
   for(let i=0;i<pixels.length;i+=4){
     const red=!day&&pixels[i+1]<153
     pixels[i]=day?23:red?224:246;pixels[i+1]=day?24:red?69:238;pixels[i+2]=day?44:red?43:220
     const step=day?17:85;pixels[i+3]=Math.round(pixels[i+3]/step)*step
   }
   const path='hero/figures/print-'+id+suffix+'.webp'
   await sharp(pixels,{raw:{width:700,height:700,channels:4}}).webp({lossless:true,effort:4}).toFile(path)
   console.log(path)
 }
 }finally{await browser.close()}
})()
