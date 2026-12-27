const watch=$('#watch'),original=$('#original'),swap=$('#swapCut')
const alternateCuts={
 'in-whose-name':'Two-minute trailer',
 'chance-the-rapper':'Los Angeles recap',
 'black-star-line-festival':'Festival film',
 'writings-on-the-wall':'Official trailer'
}
let extraSelected=false
function restoreFiles(){return Promise.resolve()}
function originalActions(p,extra=false){
 const m=p[6],linked=!!m.original&&!m.local&&!extra
 const feature=m.featureLabel||'music video'
 extraSelected=extra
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
 swap.classList.toggle('returning',extra)
 swap.querySelector('span').textContent=extra?(m.local?'Main film':'Full video'):m.extra.label
 swap.querySelector('time').textContent=extra?'':duration
}
function playSelection(p,key){
 if(!extraSelected)return player(p,key)
 const {cut,src}=p[6].extra
 player([...p.slice(0,6),{local:cut,fileUrl:src}],key)
}
function switchCut(){
 if(!active?.[6].extra)return
 const m=active[6],bounds=frame.getBoundingClientRect()
 originalActions(active,!extraSelected)
 const cut=extraSelected?m.extra.cut:m.local
 const [x,y]=extraSelected&&filmInsets[active[0]]||fullPicture
 ratio=cut ? cut[1]*(1-2*x)/(1-2*y) : 16/9
 $('#credit p').textContent=cut?.[0]||active[3]
 sizeScreen();slide(bounds)
 playSelection(active,++seq)
}
swap.onclick=switchCut
original.addEventListener('click',()=>current?.pause())
