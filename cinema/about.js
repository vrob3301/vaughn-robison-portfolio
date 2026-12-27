const biography=$('#biography'),aboutLink=$('#about'),chapters=[...document.querySelectorAll('#chapters button')]
const bioPath=id=>id==='overview'?'/about':('/about#'+id)
let bioOrigin=null,bioVideo=null,bioSection=null
function bioLights(){
 const dark=document.body.classList.contains('dark')
 $('#bioTheme span').textContent=dark?'Lights on':'Lights off'
 $('#bioTheme').setAttribute('aria-pressed',String(dark))
}
$('#bioTheme').onclick=()=>{$('#theme').click();bioLights()}
function bioSectionForURL(){
 if(location.pathname==='/contact')return 'contact'
 if(location.pathname==='/publications')return 'publications'
 if(location.pathname==='/about')return chapters.find(b=>bioPath(b.dataset.chapter)===location.pathname+location.hash)?.dataset.chapter||'overview'
}
function displayBio(id){
 if(!biography.hidden&&bioSection===id)return
 const entering=biography.hidden
 if(entering){
   endPreview()
   bioVideo=current&&!current.paused?current:null
   if(bioVideo)bioVideo.pause()
   biography.hidden=false
   document.body.classList.add('isBio')
   for(const el of [$('#gallery'),viewer,index])el.inert=true

   menu.innerHTML='Index <span>+</span>';menu.setAttribute('aria-expanded','false')

   bioLights()
 }
 bioSection=id
 const isContact=id==='contact',isPress=id==='publications'
 const headline=isContact?'Contact':isPress?'Publications':'About'
 document.title=headline+' — Vaughn Robison'
 biography.setAttribute('aria-labelledby',isContact?'contactTitle':isPress?'pressTitle':'bioTitle')
 for(const link of [aboutLink,$('#contact')])link.removeAttribute('aria-current')
 if(!isPress)(isContact?$('#contact'):aboutLink).setAttribute('aria-current','page')
 $('#contactPage').hidden=!isContact;$('#pressPage').hidden=!isPress
 $('.bioLayout').hidden=isContact||isPress
 let selected=isContact?$('#contactPage'):isPress?$('#pressPage'):null
  for(const tab of chapters){
   const on=tab.dataset.chapter===id
   tab.setAttribute('aria-selected',String(on))
   tab.tabIndex=on?0:-1
   const panel=document.getElementById(tab.getAttribute('aria-controls'))
   panel.hidden=!on
   if(on)selected=panel
 }
 $('#bioFlow').scrollTop=0
 bioFades()
 if(!reduce.matches){
   if(entering)biography.animate([{opacity:.25},{opacity:1}],{duration:220,easing:'ease-out'})
   selected.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:300,easing:'cubic-bezier(.23,1,.32,1)'})

 }
}
function leaveBio(restore){
 if(biography.hidden)return
 biography.hidden=true
 document.body.classList.remove('isBio')
 aboutLink.removeAttribute('aria-current');$('#contact').removeAttribute('aria-current')
 viewer.inert=index.inert=false
 $('#gallery').inert=!!active
 menu.innerHTML=index.hidden?'Index <span>+</span>':'Close <span>×</span>'
 menu.setAttribute('aria-expanded',String(!index.hidden))
 document.title=active?active[1]+' — Vaughn Robison':'Vaughn Robison — Selected Work'
 if(restore){
   aboutLink.focus({preventScroll:true})
   if(bioVideo&&bioVideo===current&&active&&location.pathname==='/work/'+active[0])resume(bioVideo)
 }
 bioVideo=null;bioSection=null;bioOrigin=null
}
function exitBio(){
 if(bioOrigin!==null||history.state?.panelFrom){history.back();return}
 history.replaceState(null,'','/')
 syncLocation()
}
function replaceBio(){
 leaveBio(false)
 history.replaceState(null,'','/')
}
function selectChapter(tab){
 if(bioSection===tab.dataset.chapter)return
 history.replaceState(history.state,'',bioPath(tab.dataset.chapter))
 displayBio(tab.dataset.chapter)
}
for(const link of [aboutLink,$('#contact'),...document.querySelectorAll('[data-panel]')])link.onclick=e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
 e.preventDefault()
 const href=link.getAttribute('href')
 if(!biography.hidden&&location.pathname===href){exitBio();return}
 if(biography.hidden)bioOrigin=location.pathname
 if(link.dataset.panel)history.pushState({about:true,panelFrom:location.pathname},'',href)
 else history[biography.hidden?'pushState':'replaceState']({about:true},'',href)
 displayBio(bioSectionForURL())
 if(e.detail===0)$('#bioFlow').focus({preventScroll:true})
}
const copier=$('#copyMail')
let copyReset
copier.onclick=async()=>{
 const link=$('.inbox')
 try{
   await navigator.clipboard.writeText(link.textContent)
   copier.textContent='Copied'
 }catch{
   const range=document.createRange()
   range.selectNodeContents(link)
   const selection=window.getSelection()
   selection.removeAllRanges();selection.addRange(range)
   copier.textContent=document.execCommand('copy')?'Copied':'Email selected'
 }
 clearTimeout(copyReset);copyReset=setTimeout(()=>{copier.textContent='Copy email'},2200)
}
$('#bioBack').onclick=exitBio
for(const tab of chapters)tab.onclick=()=>selectChapter(tab)
$('#chapters').onkeydown=e=>{
 const i=chapters.indexOf(e.target)
 if(i<0||e.altKey||e.ctrlKey||e.metaKey)return
 const n=chapters.length,ordinal={ArrowLeft:i-1,ArrowUp:i-1,ArrowRight:i+1,ArrowDown:i+1,Home:0,End:n-1}[e.key]
 if(ordinal===undefined)return
 e.preventDefault()
 const tab=chapters[(ordinal+n)%n]
 selectChapter(tab);tab.focus({preventScroll:true})
}
const bioFlow=$('#bioFlow')
function bioFades(){
 if(biography.hidden)return
 bioFlow.classList.toggle('hasPrevious',bioFlow.scrollTop>1)
 bioFlow.classList.toggle('hasMore',bioFlow.scrollHeight-bioFlow.scrollTop-bioFlow.clientHeight>1)
}
bioFlow.addEventListener('scroll',bioFades,{passive:true})
const bioSizer=new ResizeObserver(bioFades)
bioSizer.observe(bioFlow)
bioSizer.observe($('.bioLayout'))
if(bioSectionForURL())displayBio(bioSectionForURL())
