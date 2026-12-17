export function mountReading(main){
 const controller=new AbortController(),{signal}=controller;
 const desk=main.querySelector('.desk'), picker=desk.querySelector('select');
 const links=[...desk.querySelectorAll('[data-note]')], studies=[...desk.querySelectorAll('[data-study]')];
 function select(id){
  if(!studies.some(el=>el.dataset.study===id))id='replay';
  picker.value=id;
  links.forEach(link=>{
   const active=link.dataset.note===id;
   if(active&&link.closest('details'))link.closest('details').open=true;
   link.setAttribute('aria-current',active?'page':'false');
  });
  studies.forEach(el=>el.hidden=el.dataset.study!==id);
 }
 picker.addEventListener('change',()=>{location.hash='project/'+picker.value;},{signal});
 desk.addEventListener('click',e=>{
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
 },{signal});
 select(location.hash.startsWith('#project/')?location.hash.slice(9):'replay');
 return {select,dispose(){controller.abort();}};
}
