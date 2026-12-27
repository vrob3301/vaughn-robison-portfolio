// One texture for the carousel, index and cinema. The uncropped
// screenshots remain available separately in the lightbox.
module.exports=async function reactions(sharp,art){
 const path=require('node:path')
 const row=async (name,top)=>sharp(path.join(art,'watching-'+name+'.png'))
   .resize({width:1504})
   .extract({left:0,top,width:1504,height:320}).png().toBuffer()
 await sharp({create:{width:1504,height:640,channels:3,background:'#000'}})
  .composite([{input:await row('ye',84),left:0,top:0},{input:await row('joe',39),left:0,top:320}])
  .jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile(path.join(art,'ye-and-joe.jpg'))
}
