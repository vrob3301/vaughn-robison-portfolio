// Only the animation in view borrows the site player. Scrolling never moves
// focus or the page, and returning to a section restores its playhead.
const story=$('#gloria'),storyNav=$('#gloriaNav'),portraitRoad=matchMedia('(max-width: 760px) and (orientation: portrait)')
const artVersions=[
 ['cover',3000,'Original cover'],['credits',3000,'Cover with artist credits'],
 ['symbols',4096,'Symbols of the Nativity'],['board',6380,'Release artwork board'],
 ['feed',1080,'Instagram feed'],['story',1080,'Instagram Story'],['header',1500,'X header'],['channel',2560,'YouTube channel']
].map(([name,size,caption])=>({photo:'/art/gloria-'+name+'-'+size+'.jpg',caption}))
const gloriaChapters=storyNav.innerHTML
const cityChapters='<button data-to="g-cover">Tour poster</button><button data-to="cb-cities">City editions</button>'
const tourVersions=[
 ['tour-3000','Europe & UK · 2027'],['paris-1080','Paris · Élysée Montmartre'],['milan-1080','Milan · Fabrique'],['london-1080','London · O2 Academy Brixton']
].map(([name,caption])=>({photo:'/art/cb-europe-'+name+'.jpg',caption}))
let currentPiece='',artZoom,storySections=[]
// Count only the unobscured area for chapter selection and video autoplay.
function storyBounds(){
 const rect=story.getBoundingClientRect(),style=getComputedStyle(story.firstElementChild)
 const top=rect.top+parseFloat(style.paddingTop),bottom=rect.bottom-parseFloat(style.paddingBottom)
 return {top,bottom,height:bottom-top}
}
function storyNavState(){
 if(story.hidden)return
 const bounds=storyBounds(),mid=bounds.top+bounds.height*.41
 const last=story.scrollHeight-story.scrollTop-story.clientHeight<=2
 let id='g-cover'
 for(const section of storySections)if(section.getBoundingClientRect().top<mid)id=section.id
 for(const item of storyNav.children){
   if(item.dataset.to===(last?storySections.at(-1)?.id:id))item.setAttribute('aria-current','location')
   else item.removeAttribute('aria-current')
 }
 updatePiece(bounds)
}
let visiblePiece='',pieceTimes={},scrollFrame=0
function updatePiece(bounds){
 if(story.hidden||full()||!biography.hidden)return
 bounds??=storyBounds()
 let kind='',best=0
 if(!document.hidden&&!dialog.open){
   for(const slot of story.querySelectorAll('.g-screen')){
     const rect=slot.getBoundingClientRect()
     const amount=(Math.min(rect.bottom,bounds.bottom)-Math.max(rect.top,bounds.top))/Math.min(bounds.height,rect.height)
     const key=slot.classList.contains('g-motion')?'motion':'road'
     if(amount>best&&amount>=(visiblePiece===key ? .18 : .42)){best=amount;kind=key}
   }
 }
 if(visiblePiece===kind)return
 visiblePiece=kind
 if(!kind){current?.pause();return}
 if(currentPiece!==kind||!current)runPiece(kind)
 else if(!reduce.matches)resume(current)
}
function queueStory(){
 if(!story.hidden&&!scrollFrame)scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;storyNavState()})
}
story.addEventListener('scroll',queueStory,{passive:true})
story.addEventListener('blur',()=>story.classList.remove('entering'))
window.addEventListener('resize',queueStory)
document.addEventListener('visibilitychange',()=>{if(!story.hidden)updatePiece()})
dialog.addEventListener('close',queueStory)
reduce.addEventListener('change',()=>{
 if(story.hidden||!visiblePiece||!current)return
 if(reduce.matches)current.pause()
 else resume(current)
})
storyNav.onclick=e=>{
 const target=e.target.closest('[data-to]')
 if(!target)return
 const id=target.dataset.to,behavior=reduce.matches?'instant':'smooth'
 const slot=$('#'+id)?.querySelector('.g-screen')
 if(id==='g-cover')story.scrollTo({top:0,behavior})
 else if(slot)slot.scrollIntoView({behavior,block:'center'})
 else $('#'+id).scrollIntoView({behavior,block:'start'})
}
function openStory(p){
 clearPlayer()
 reading=false
 viewer.classList.remove('read')
 viewer.classList.add('feature','reveal')
 panel.hidden=true;story.hidden=false
 $('#notes').setAttribute('aria-expanded','false')
 const tour=p[6].caseStudy==='europe'
 story.setAttribute('aria-label',p[1])
 storyNav.innerHTML=tour?cityChapters:gloriaChapters
 story.replaceChildren($(tour?'#europeTemplate':'#gloriaTemplate').content.cloneNode(true))
 story.scrollTop=0
 story.classList.add('entering')
 story.focus({preventScroll:true})
 $('#g-next strong').textContent=follow(1)[1]
 $('#g-next').onclick=()=>navigate(1)
 storySections=[...storyNav.children].map(item=>$('#'+item.dataset.to))
 storyNavState()
 shots=tour?tourVersions:artVersions
 dialog.classList.add('artFull')
 artSize.disconnect()
 artSize.observe($('#frame .aperture'))
 for(const poster of story.querySelectorAll('.g-poster img'))artSize.observe(poster)
 for(const image of story.querySelectorAll('.g-picture img')){
   artSize.observe(image)
   setExhibit(image)
 }
 artSize.observe(artPhoto)
 if(!reduce.matches)story.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:325,easing:'cubic-bezier(.23,1,.32,1)'})
}
function endStory(){
 if(story.hidden)return
 if(dialog.open)dialog.close()
 dialog.classList.remove('artFull','inspection');$('#zoomArt').hidden=true
 artSize.disconnect()
 if(full())toggleFull()
 clearPlayer()
 $('#screenSpace').prepend(frame)
 viewer.classList.remove('feature')
 story.hidden=true;story.replaceChildren()
 storySections=[];currentPiece=visiblePiece='';pieceTimes={}
 cancelAnimationFrame(scrollFrame);scrollFrame=0
}
function runPiece(kind,changing=false){
 if(story.hidden)return
 if(current&&currentPiece)pieceTimes[currentPiece]=current.currentTime
 const position=pieceTimes[kind]||0
 const stop=visiblePiece!==kind||reduce.matches||(changing&&current?.paused)
 const wide=kind==='road'&&!portraitRoad.matches
 const stem=kind==='motion'?'motion':wide?'road':'road-mobile'
 const slot=$('.g-'+kind)
 currentPiece=kind
 for(const btn of story.querySelectorAll('.g-poster'))btn.hidden=btn.parentElement===slot
 slot.append(frame)
 const poster='/art/gloria-'+stem+'-poster.jpg'
 $('#frame .poster').src=poster;$('#frame .spill').src=poster
 $('#still').hidden=watch.hidden=true
 const title=kind==='road'?'The Road to Bethlehem':'Animated cover'
 const cut=[title,wide?16/9:9/16,false,kind==='road'?23:8]
 player(['gloria-'+stem,title,null,null,null,null,{local:cut}],++seq,{stop,position,poster,loop:true})
}
portraitRoad.addEventListener('change',()=>{if(!story.hidden&&currentPiece==='road')runPiece('road',true)})
story.onclick=e=>{
 const btn=e.target.closest('button')
 if(!btn)return
 if(btn.dataset.art){picture(Number(btn.dataset.art));updatePiece();return}
 if(btn.dataset.format){
   const id=btn.dataset.format,art=artVersions[id],el=$('#g-board'),img=el.querySelector('img')
   el.dataset.art=$('#g-enlarge').dataset.art=id
   el.setAttribute('aria-label','Enlarge '+art.caption)
   if(!img.dataset.board)img.dataset.board=img.srcset
   img.srcset=id==='3'?img.dataset.board:''
   img.src=id==='3'?'/art/gloria-board-2250.jpg':art.photo
   img.alt=art.caption
   for(const other of story.querySelectorAll('[data-format]'))other.setAttribute('aria-pressed',String(other===btn))
 }
}
const zoomArt=$('#zoomArt'),artFigure=$('#lightbox figure'),artPhoto=$('#lightbox img')
function fitArt(){
 dialog.classList.remove('inspection')
 zoomArt.hidden=story.hidden
 zoomArt.textContent='Zoom in +'
 artFigure.scrollLeft=artFigure.scrollTop=0
}
function inspectArt(e){
 if(story.hidden)return
 if(dialog.classList.contains('inspection')){fitArt();return}
 const rect=artPhoto.getBoundingClientRect(),click=e.target===artPhoto
 const x=click?(e.clientX-rect.left)/rect.width:.5,y=click?(e.clientY-rect.top)/rect.height:.5
 const width=Math.max(rect.width*1.6,Math.min(artPhoto.naturalWidth,Math.max(1820,rect.width*2.25)))
 dialog.style.setProperty('--zoom-art',width+'px')
 dialog.classList.add('inspection')
 zoomArt.textContent='Fit image −'
 artFigure.scrollLeft=artPhoto.offsetWidth*x-artFigure.clientWidth/2
 artFigure.scrollTop=artPhoto.offsetHeight*y-artFigure.clientHeight/2
}
zoomArt.onclick=artPhoto.onclick=inspectArt
dialog.addEventListener('close',fitArt)
artPhoto.addEventListener('pointerdown',e=>{
 if(!dialog.classList.contains('inspection')||e.pointerType!=='mouse')return
 e.preventDefault()
 artZoom={x:e.clientX,y:e.clientY,left:artFigure.scrollLeft,top:artFigure.scrollTop,moved:false}
 artPhoto.setPointerCapture(e.pointerId)
})
artPhoto.addEventListener('pointermove',e=>{
 if(!artZoom||!artPhoto.hasPointerCapture(e.pointerId))return
 if(Math.hypot(artZoom.x-e.clientX,artZoom.y-e.clientY)>4)artZoom.moved=true
 if(artZoom.moved){artFigure.scrollLeft=artZoom.left+artZoom.x-e.clientX;artFigure.scrollTop=artZoom.top+artZoom.y-e.clientY}
})
artPhoto.addEventListener('click',e=>{if(artZoom?.moved)e.stopImmediatePropagation();artZoom=null},true)
artPhoto.addEventListener('pointercancel',()=>artZoom=null)
