const watch=$('#watch'),original=$('#original'),swap=$('#swapCut'),moreCut=$('#moreCut')
let extraSelected=false
function restoreFiles(){return Promise.resolve()}
function originalActions(p,extra=false){
 const m=p[6],linked=!!m.original&&!m.local&&!extra
 const feature=m.featureLabel||'music video'
 extraSelected=extra
 viewer.classList.toggle('linkOnly',linked)
 watch.hidden=!linked
 original.hidden=!m.original||linked||!!m.extra
 watch.querySelector('b').textContent='Watch '+feature
 for(const el of [watch,original]){
   if(el.hidden)el.removeAttribute('href')
   else el.href=m.original
 }
 source.hidden=!original.hidden||!!m.extra
 swap.hidden=moreCut.hidden=!m.extra
 if(!m.extra)return
 const duration=timeCode(Math.round(m.extra.cut[3]))
 const title=feature[0].toUpperCase()+feature.slice(1)
 const action=extra?'Return to '+feature:'Play '+m.extra.cut[0]+' · '+duration
 for(const btn of [swap,moreCut]){
   btn.setAttribute('aria-label',action)
   btn.title=action
   btn.classList.toggle('returning',extra)
 }
 swap.querySelector('span').textContent=extra?'Back to film':m.extra.label
 swap.querySelector('time').textContent=extra?'':duration
 moreCut.querySelector('span').textContent=extra?title:m.extra.cut[0]
 moreCut.querySelector('time').textContent=extra?'':duration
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
swap.onclick=moreCut.onclick=switchCut
original.addEventListener('click',()=>current?.pause())
