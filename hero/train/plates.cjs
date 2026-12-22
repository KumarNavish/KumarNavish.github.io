const {chromium}=require('playwright'),sharp=require('sharp')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage()
 await p.goto('http://127.0.0.1:'+(process.env.PORT||3469)+'/hero/hero.css')
 for(const mode of process.argv.length>2?process.argv.slice(2):['desk','phone','wide']){
 const data=await p.evaluate(async mode=>{
  const {engrave}=await import('/hero/engraving.mjs')
  const {layout}=await import('/hero/line-layout.mjs')
  const page=layout(mode),canvas=document.createElement('canvas')
  canvas.width=page.W*2;canvas.height=page.H*2
  const art=await engrave(canvas);art.draw(page)
  const data=canvas.toDataURL().split(',')[1]
  art.dispose()
  return data
 },mode)
 await sharp(Buffer.from(data,'base64')).webp({quality:91,alphaQuality:95,effort:4}).toFile('hero/line-'+mode+'.webp')
 console.log(mode)
 }
 }finally{await b.close()}
})()
