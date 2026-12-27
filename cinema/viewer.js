const viewer=$('#viewer'),frame=$('#frame'),panel=$('#sheet'),media=$('#player'),dialog=$('#lightbox'),source=$('#source')
let active=null,reading=false,libraryMode=false,place=0,shots=[],photoIndex=0,ratio=16/9,remembered=false,saveFocus,returnRect,seq=0
const esc=s=>String(s||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const seqList=()=>libraryMode?indexProjects:pjs
const follow=k=>{let order=seqList().filter(p=>!p[6].carouselOnly),i=order.findIndex(p=>p[0]===active[0]);return order[(i+k+order.length)%order.length]}
const videoOf=m=>m.local||m.original
function sizeScreen(){
 if(!active||active[6].caseStudy)return
 const box=$('#screenSpace'),mobile=matchMedia('(max-width:860px) and (orientation:portrait)').matches
 const widthLim=box.clientWidth*(mobile?.92:reading?1:.88),heightLim=mobile&&reading?Math.max(124,viewer.clientHeight*.31):box.clientHeight-(mobile?24:16)
 let width=Math.min(widthLim,heightLim*ratio)
 viewer.style.setProperty('--ratio',ratio)
 viewer.style.setProperty('--width',width+'px')
 viewer.style.setProperty('--mediaH',width/ratio+'px')
}
function slide(rect,instant=false){
 frame.getAnimations().forEach(a=>a.cancel())
 if(!rect||!rect.width||reduce.matches||instant)return
 let b=frame.getBoundingClientRect(),dx=rect.left+rect.width/2-b.left-b.width/2,dy=rect.top+rect.height/2-b.top-b.height/2
 frame.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+rect.width/b.width+','+rect.height/b.height+')'},{transform:'none'}],{duration:460,easing:'cubic-bezier(.23,1,.32,1)'})
}
function notes(on,instant=false){
 const old=frame.getBoundingClientRect()
 reading=on
 viewer.classList.toggle('read',on);panel.hidden=!on
 $('#notes span').textContent=on?(videoOf(active[6])?'Cinema':'Full view'):'Project info'
 $('#notes i').textContent=on?'⤢':'+'
 $('#notes').setAttribute('aria-expanded',on)
 sizeScreen();slide(old,instant)
}
//__PLAYER__
function details(p){
 const m=p[6],ctx=m.context
 const label=m.subtitle
 const cut=m.local?.[0]
 const extra=cut&&!m.fileUrl&&!m.additional&&cut!==label&&!label.toLowerCase().split(' · ').includes(cut.toLowerCase())?' · '+cut:''
 $('#info').innerHTML='<div class="kicker">'+esc(label+extra)+'</div><h1>'+esc(p[1])+'</h1><h2>'+esc(m.role)+'</h2>'+m.body.map(line=>'<p>'+esc(line)+'</p>').join('')+(ctx?pressCredit(ctx):'')+(m.link?'<a href="'+esc(m.link)+'" target="_blank" rel="noopener">'+esc(m.linkLabel||'Visit New Bible Belt')+' ↗</a>':'')
 shots=m.gallery.slice()
 if(m.stillRatio||!videoOf(m)||m.id==='yeezy-stem-player')shots.unshift({photo:m.cover,caption:p[1]})
 $('#galleryItems').innerHTML=shots.length>0&&(shots.length>1||videoOf(m))?'<h3 class="kicker">'+esc(m.galleryLabel||'Project images')+'</h3><div>'+shots.map((obj,i)=>'<button data-img="'+i+'" aria-label="Enlarge image '+(i+1)+'"><span class="exhibit"><img loading="lazy" src="'+obj.photo+'" alt="'+esc(obj.caption||p[1]+' · '+(i+1))+'"></span></button>').join('')+'</div>':''
 let n=follow(1)
 $('#upnext').innerHTML='<button><span class="thumb"><span class="surface"><img src="'+n[5]+'" alt=""></span></span><span><span class="kicker">Next project</span><strong>'+esc(n[1])+'</strong></span><span>→</span></button>'
 setExhibit($('#upnext img'))
 prepareArt()
 panel.scrollTop=0
}
function screen(p,origin,fromIndex=false,instant=false,viaHistory=false,preserve=false){
 // Standalone frames have no player, notes, gallery or project controls.
 if(p[6].carouselOnly){
   if(active)shut(true,true)
   showSlide(p,true)
   if(viaHistory)history.replaceState(null,'','/')
   if(fromIndex)planes[pjs.indexOf(p)].tick.focus({preventScroll:true})
   return
 }
 endPreview();endStory()
 const change=!!active,stay=preserve&&reading,key=++seq,m=p[6]
 if(!change){
   saveFocus=document.activeElement
   libraryMode=fromIndex
   place=index.scrollTop
   remembered=!viaHistory||!!history.state?.work
   returnRect=origin
 }
 if(!index.hidden)list(false)
 active=p
 $('#gallery').inert=true;document.body.classList.add('playing')
 viewer.hidden=false;viewer.classList.toggle('photo',!videoOf(m))
 const slug='/work/'+p[0]
 if(!viaHistory)history[change?'replaceState':'pushState']({work:p[0],fromIndex:libraryMode},'',slug)
 document.title=p[1]+' — Vaughn Robison'
 const still=!videoOf(m)&&!m.caseStudy
 ratio=m.local?.[1]||m.stillRatio||16/9
 if(!m.caseStudy){$('#frame .poster').src=m.cover;$('#frame .spill').src=m.cover}
 $('#still').hidden=!still
 $('#credit h1').textContent=p[1]
 $('#credit p').textContent=m.local?m.local[0]:p[3]
 $('#back').setAttribute('aria-label',libraryMode?'Back to project archive':mode==='orbit'?'Back to orbit':'Back to carousel')
 const order=seqList()
 source.textContent=String(order.indexOf(p)+1).padStart(2,'0')+'   /   '+String(order.length).padStart(2,'0')
 originalActions(p)
 if(m.caseStudy){openStory(p);return}
 details(p);notes(stay||still||(viaHistory&&new URLSearchParams(location.search).get('info')==='1'),true);sizeScreen()
 viewer.getBoundingClientRect();viewer.classList.add('reveal')
 if(!change)slide(fromIndex?null:origin,instant)
 else if(!reduce.matches&&!instant)frame.animate([{opacity:.28,transform:'scale(.97)'},{opacity:1,transform:'none'}],{duration:230,easing:'cubic-bezier(.23,1,.32,1)'})
 playSelection(p,key)
 if(!change&&!viaHistory)$('#back').focus({preventScroll:true})
}
function navigate(k){let n=follow(k);if(!libraryMode)pick(pjs.indexOf(n),true);screen(n,null,libraryMode,false,false,true)}
function shut(pop=false,forceHome=false){
 if(!active)return
 if(!pop&&!forceHome&&remembered){history.back();return}
 if(!pop)history.replaceState(null,'','/')
 if(dialog.open)dialog.close()
 if(full())toggleFull()
 const old=(active[6].caseStudy?$('.g-square'):frame).getBoundingClientRect(),start=active
 endStory()
 ++seq;active=null;clearPlayer()
 $('#gallery').inert=false;document.body.classList.remove('playing')
 viewer.classList.remove('reveal');viewer.hidden=true;document.title='Vaughn Robison — Selected Work'
 if(!forceHome&&libraryMode){list(true);index.scrollTop=place}
 else if(!forceHome){
   const i=pjs.indexOf(start)
   if(i>=0&&!reduce.matches&&!start[6].caseStudy){
    const target=planes[i].el.getBoundingClientRect(),ghost=new Image()
    ghost.src=start[5];ghost.alt=''
    Object.assign(ghost.style,{position:'fixed',pointerEvents:'none',left:old.left+'px',top:old.top+'px',width:old.width+'px',height:old.height+'px',zIndex:4,borderRadius:'7px',objectFit:'cover'})
    ghost.style.maskImage=windowMask(old.width,old.height)
    ghost.style.maskSize='100% 100%'
    document.body.append(ghost)
    const tr='translate('+(target.left-old.left+(target.width-old.width)/2)+'px,'+(target.top-old.top+(target.height-old.height)/2)+'px) scale('+target.width/old.width+','+target.height/old.height+')'
    ghost.animate([{opacity:1,transform:'none'},{opacity:0,transform:tr}],{duration:340,easing:'cubic-bezier(.23,1,.32,1)'}).finished.then(()=>ghost.remove())
   }
 }
 if(!forceHome&&libraryMode){
   const row=$('#rows [data-key="'+start[0]+'"]')
   row?.focus({preventScroll:true})
   if(row){
     const box=row.getBoundingClientRect(),top=$('#head').getBoundingClientRect().bottom
     // Centre the selected row in the space below the sticky filters.
     if(box.top<top||box.bottom>index.clientHeight)
       index.scrollTop+=box.top-top-(index.clientHeight-top-box.height)/2
   }
 }
 else if(saveFocus?.isConnected&&!forceHome)saveFocus.focus({preventScroll:true})
 request()
}
function syncLocation(){
 const bioRoute=bioSectionForURL()
 if(bioRoute){displayBio(bioRoute);return}
 leaveBio(true)
 const id=location.pathname.split('/')[2],p=projects.find(item=>item[0]===id)
 if(p&&location.pathname.startsWith('/work/')){
   if(active!==p){
     const fromIndex=!!history.state?.fromIndex&&indexProjects.includes(p)
     if(!fromIndex)pick(pjs.indexOf(p),true)
     screen(p,null,fromIndex,true,true)
   }
 }
 else if(active)shut(true)
}
function picture(i){
 if(!shots.length)return
 photoIndex=(i+shots.length)%shots.length;let image=shots[photoIndex]
 fitArt()
 $('#lightbox img').src=image.photo;$('#lightbox img').alt=image.caption||active[1]
 setExhibit($('#lightbox img'))
 $('#lightbox figcaption').textContent=image.caption||''
 $('#less').hidden=$('#more').hidden=shots.length<2
 if(!dialog.open)dialog.showModal()
}
$('#galleryItems').onclick=e=>{const btn=e.target.closest('button');if(btn)picture(+btn.dataset.img)}
$('#more').onclick=()=>picture(photoIndex+1);$('#less').onclick=()=>picture(photoIndex-1)
$('#dismiss').onclick=()=>dialog.close();$('#still').onclick=()=>picture(0)
$('#notes').onclick=e=>notes(!reading,!e.detail)
$('#back').onclick=()=>shut()
$('#nextFilm').onclick=$('#upnext').onclick=()=>navigate(1)
$('#previousFilm').onclick=()=>navigate(-1)
$('#rows').onclick=e=>{let a=e.target.closest('a');if(!a||e.metaKey||e.ctrlKey)return;e.preventDefault();screen(projects.find(p=>p[0]===a.dataset.key),a.getBoundingClientRect(),true,e.detail===0)}
window.addEventListener('popstate',syncLocation)
window.addEventListener('hashchange',syncLocation)
window.addEventListener('resize',sizeScreen)
window.addEventListener('pagehide',clearPlayer)
window.addEventListener('pageshow',e=>{if(e.persisted&&active){if(active[6].caseStudy)openStory(active);else playSelection(active,++seq)}})
