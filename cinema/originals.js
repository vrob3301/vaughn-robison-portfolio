const watch=$('#watch'),original=$('#original'),swap=$('#swapCut')
const alternateCuts={
 'writings-on-the-wall':'Official trailer'
}
const tourCuts=$('#tourCuts')
let extraSelected=null
function listFilms(m,selected){
 tourCuts.hidden=!m.additional
 if(!m.additional){tourCuts.replaceChildren();return}
 const options=[null,m.extra,m.additional]
 // Keep keyboard focus when changing cuts in the same project.
 if(!tourCuts.childElementCount){
   for(const option of options){
     const cut=option?.cut||m.local
     const button=document.createElement('button'),duration=document.createElement('time')
     duration.textContent=timeCode(Math.round(cut[3]))
     button.append(cut[0],duration)
     button.onclick=()=>switchCut(option)
     tourCuts.append(button)
   }
 }
 options.forEach((option,i)=>tourCuts.children[i].setAttribute('aria-pressed',String(option===selected)))
}
function restoreFiles(){return Promise.resolve()}
function originalActions(p,extra=null){
 const m=p[6],linked=!!m.original&&!m.local&&!extra
 const feature=m.featureLabel||'music video'
 extraSelected=extra
 listFilms(m,extra)
 viewer.classList.toggle('linkOnly',linked)
 watch.hidden=!linked
 watch.querySelector('b').textContent='Watch '+feature
 // Keep alternate releases in the project notes, outside the cinema controls.
 original.hidden=!m.local||!m.original
 if(!original.hidden){
   const provider=m.original.includes('vimeo.com')?'Vimeo':'YouTube'
   original.textContent=(alternateCuts[p[0]]||'View on '+provider)+' ↗'
 }
 for(const el of [watch,original]){
   if(el.hidden)el.removeAttribute('href')
   else el.href=m.original
 }
 source.hidden=!!m.extra
 swap.hidden=!m.extra
 if(!m.extra)return
 const duration=timeCode(Math.round(m.extra.cut[3]))
 const action=extra?'Return to '+feature:'Play '+m.extra.cut[0]+' · '+duration
 swap.setAttribute('aria-label',action)
 swap.title=action
 swap.classList.toggle('returning',!!extra)
 swap.querySelector('span').textContent=extra?(m.additional?'LA recap':m.local?'Main film':'Full video'):m.extra.label
 swap.querySelector('time').textContent=extra?'':duration
}
function playSelection(p,key){
 if(!extraSelected)return player(p,key)
 const {cut,src}=extraSelected
 player([...p.slice(0,6),{local:cut,fileUrl:src}],key)
}
function switchCut(target){
 if(!active?.[6].extra||target===extraSelected)return
 const m=active[6],bounds=frame.getBoundingClientRect()
 originalActions(active,target)
 const cut=target?.cut||m.local
 const [x,y]=extraSelected&&filmInsets[active[0]]||fullPicture
 ratio=cut ? cut[1]*(1-2*x)/(1-2*y) : 16/9
 $('#credit p').textContent=cut?.[0]||active[3]
 sizeScreen();slide(bounds)
 playSelection(active,++seq)
}
swap.onclick=()=>switchCut(extraSelected?null:active[6].extra)
original.addEventListener('click',()=>current?.pause())
