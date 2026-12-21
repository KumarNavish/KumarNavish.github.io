// Each comparison holds both states in the document. A switch shows one and hides the other.
export function mountComparisons(root){
 const controller=new AbortController();
 root.addEventListener('click',e=>{
  const button=e.target.closest('.switch button');
  if(!button)return;
  const figure=button.closest('figure'), choices=[...button.parentNode.children];
  const index=choices.indexOf(button);
  figure.dataset.state=index;
  for(const group of figure.querySelectorAll('.take, .pair strong, .sample')){
   const views=[...group.children].filter(el=>!el.classList.contains('shape'));
   views.forEach((el,i)=>el.hidden=i!==index);
  }
  choices.forEach(el=>el.setAttribute('aria-pressed',el===button));
 },{signal:controller.signal});
 return ()=>controller.abort();
}
