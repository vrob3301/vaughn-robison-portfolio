const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto'),esbuild=require('esbuild')
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
const screens=JSON.parse(read('screens.json')),logos=JSON.parse(read('logos.json'))
const publicPath=path.join(__dirname,'../public')
const output=(file,content)=>fs.writeFileSync(path.join(publicPath,file),content)
// Reassemble full-resolution films that exceed the repository's per-file limit.
function assembleFilm(slug,folder=slug){
 const manifest=JSON.parse(read(folder+'/parts.json'))
 const full=path.join(publicPath,'films',slug+'.mp4')
 const hash=crypto.createHash('sha256')
 const tmp=full+'.partial'
 try{
  const fd=fs.openSync(tmp,'w')
  try{
   for(let i=0;i<manifest.count;i++){
    const part=fs.readFileSync(path.join(__dirname,folder,String(i).padStart(2,'0')+'.part'))
    hash.update(part)
    fs.writeFileSync(fd,part)
   }
  }finally{fs.closeSync(fd)}
  if(hash.digest('hex')!==manifest.sha256)throw new Error('Incomplete film: '+slug)
  fs.renameSync(tmp,full)
 }finally{fs.rmSync(tmp,{force:true})}
}
assembleFilm('same-drugs-doc','documentary')
assembleFilm('yah-know')
assembleFilm('paris-fashion-week')
assembleFilm('hip-hop-nation')
assembleFilm('black-star-line-festival')
async function build(){
 const sharp=require('sharp')
 await require('./reactions.cjs')(sharp,path.join(publicPath,'art'))
 for(const p of screens){
  const m=p[6]
  if(!m.local&&!m.original&&!m.caseStudy){
   const {width,height}=await sharp(path.join(publicPath,m.cover)).metadata()
   m.stillRatio=width/height
  }
  const files=[p[5],m.cover,...m.gallery.map(shot=>shot.photo)]
  for(const alt of [m.extra,m.additional].filter(Boolean)){
   if(!(m.original||m.local)||!alt.src.startsWith('/films/')||!alt.cut?.[3])throw Error('Invalid additional video for '+p[0])
   files.push(alt.src)
  }
  if(m.local)files.push('/films/'+p[0]+'.mp4')
  if(m.local||m.hoverPreview)files.push('/films/'+p[0]+'-preview.mp4')
  for(const f of files)if(!fs.existsSync(path.join(publicPath,f)))throw Error(f)
 }
 const coverageSource=esbuild.transformSync(read('../data/publications.ts'),{format:'cjs',loader:'ts'}).code
 const exportsFile=path.join(__dirname,'coverage.generated.cjs')
 fs.writeFileSync(exportsFile,coverageSource)
 const {publications}=require(exportsFile)
 fs.unlinkSync(exportsFile)
 const esc=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
 const coverage=publications.map(x=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(x.url)+'"><span>'+esc(x.outlet)+'</span><strong>'+esc(x.title)+'</strong><time>'+esc(x.date)+'</time></a>').join('')
 const marks=JSON.parse(read('../data/brands.json')).map(brand=>{
  if(!fs.existsSync(path.join(publicPath,brand.asset)))throw Error(brand.asset)
  const label=esc(brand.name+' · '+brand.context)
  const mark='<img src="'+esc(brand.asset)+'" loading="lazy" alt="'+esc(brand.name)+'" height="'+brand.height+'">'
  return brand.href?'<a href="'+esc(brand.href)+'" title="'+label+'" aria-label="'+label+'">'+mark+'</a>':'<span title="'+label+'">'+mark+'</span>'
 }).join('')
 const feature=read('gloria/story.html')+read('europe/story.html').replace('__ROLLING__',logos['Rolling Stone Italia'].png)
 const viewer=read('viewer.html').replace('__STORY__',()=>feature).replace('__CONTROLS__',()=>read('transport.html'))
 const shell=read('shell.html').replace('__PROJECT__',()=>viewer).replace('__BIO__',()=>read('about.html').replace('__MARKS__',()=>marks).replace('__COVERAGE__',()=>coverage)).replace('__TOTAL__',screens.length)
 const styles=['stage','viewer','native','originals','media-soft','gloria/story','europe/story','about','contact'].map(name=>read(name+'.css')).join('\n')+'\n#biography{--cross:url(/art/tau.png)}'
 const code=read('native.js').replace('//__VIEWER__',()=>read('viewer.js')+'\n'+read('gloria/story.js')+'\n'+read('about.js')).replace('//__PLAYER__',()=>read('media-soft.js')+'\n'+read('player.js')+'\n'+read('originals.js')).replace('//__PREVIEW__',()=>read('preview.js'))
 const bundle=esbuild.buildSync({stdin:{contents:'const projects='+JSON.stringify(screens)+';const pressMarks='+JSON.stringify(logos)+';\n'+code,resolveDir:__dirname},platform:'browser',target:'safari16',bundle:true,minify:true,write:false}).outputFiles[0].text
 const tag=crypto.createHash('sha256').update(bundle+shell+styles).digest('hex').slice(0,12)
 output('cinema-'+tag+'.js',bundle)
 output('cinema-'+tag+'.css',styles)
 fs.writeFileSync(path.join(__dirname,'shell.generated.json'),JSON.stringify({shell,tag}))
 console.log('Cinema prepared',tag,screens.length,'projects')
}
build().catch(err=>{console.error(err);process.exitCode=1})
