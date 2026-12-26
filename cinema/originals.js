const watch=$('#watch'),original=$('#original')
function restoreFiles(){return Promise.resolve()}
function originalActions(p){
 const m=p[6],linked=!!m.original&&!m.local
 viewer.classList.toggle('linkOnly',linked)
 watch.hidden=!linked;original.hidden=!m.original||linked
 for(const el of [watch,original]){
   if(el.hidden)el.removeAttribute('href')
   else el.href=m.original
 }
 source.hidden=!original.hidden

}
original.addEventListener('click',()=>current?.pause())
