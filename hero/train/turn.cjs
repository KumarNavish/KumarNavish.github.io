// The paper page has no film mount. Print the rotation once for its CSS.
// Orthographic projection and spiral are the same ones as on the line.
const {chromium}=require('playwright'),sharp=require('sharp')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const page=await browser.newPage()
   await page.goto('http://127.0.0.1:'+(process.env.PORT||3469)+'/hero/hero.css')
   const size=512,count=25
   const data=await page.evaluate(async([size,count])=>{
     const {burin}=await import('/hero/burin.mjs')
     const {triangle}=await import('/hero/train/solids.mjs')
     const make=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
     const strip=make(size,size*count),ctx=strip.getContext('2d')
     const sheet=make(size),press=burin(sheet)
     for(let i=0;i<count;i++){
       const plane=make(700),g=plane.getContext('2d')
       const u=i/(count-1),t=u*u*(3-2*u)
       g.fillStyle='#f9f9f9';g.fillRect(0,0,700,700)
       g.translate(350+33*t,350)
       g.scale(1-.28*t,1-.28*t)
       g.translate(-350,-350)
       triangle(g,.252*t)
       press.begin(238,238)
       press.draw('spectral-bounds',{image:plane},{x:119,y:119,r:119,day:true})
       ctx.drawImage(sheet,0,i*size)
     }
     return strip.toDataURL().split(',')[1]
   },[size,count])
   const pixels=await sharp(Buffer.from(data,'base64')).ensureAlpha().raw().toBuffer()
   for(let i=0;i<pixels.length;i+=4){
     pixels[i]=23;pixels[i+1]=24;pixels[i+2]=44
     pixels[i+3]=Math.round(pixels[i+3]/17)*17
   }
   await sharp(pixels,{raw:{width:size,height:size*count,channels:4}}).webp({lossless:true,effort:5}).toFile('hero/figures/turn.webp')
 }finally{await browser.close()}
})()
