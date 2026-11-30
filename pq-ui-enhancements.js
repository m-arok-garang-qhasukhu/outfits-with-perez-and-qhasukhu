(function(){
 const icons={
  email:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 7 9-7"/></svg>',
  password:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg>',
  name:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>'
 };
 function fieldKind(input){
  if(input.type==='email'||input.autocomplete==='email'||/email/i.test(input.id||''))return 'email';
  if(input.type==='password')return 'password';
  if(input.autocomplete==='name'||/fullname|customername|tailorcustomername|checkoutname|deliveryprofilename/i.test(input.id||''))return 'name';
  return '';
 }
 function decorateFields(){
  document.querySelectorAll('label').forEach(label=>{
   const input=label.querySelector('input,textarea');
   if(!input||input.dataset.pqIconDone)return;
   const kind=fieldKind(input);if(!kind)return;
   input.dataset.pqIconDone='1';
   const existingWrap=input.closest('.password-wrap');
   let wrap=existingWrap;
   if(!wrap){wrap=document.createElement('span');wrap.className='pq-field-icon-wrap';input.parentNode.insertBefore(wrap,input);wrap.append(input);}
   const icon=document.createElement('span');icon.className='pq-field-icon pq-field-icon-'+kind;icon.innerHTML=icons[kind];icon.setAttribute('aria-hidden','true');wrap.append(icon);
  });
 }
 function attachProgress(formId,title){
  const form=document.getElementById(formId);if(!form||form.dataset.pqProgressDone)return;
  form.dataset.pqProgressDone='1';
  const panel=document.createElement('div');panel.className='pq-form-progress';panel.innerHTML='<div class="pq-progress-top"><span>'+title+'</span><strong>0% complete</strong></div><div class="pq-progress-track" role="progressbar" aria-label="'+title+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div><small>Complete the required fields to continue.</small>';
  const heading=form.querySelector('h4')||form.querySelector('h3')||form.firstElementChild;
  if(heading)heading.insertAdjacentElement('afterend',panel);else form.prepend(panel);
  const required=()=>[...form.querySelectorAll('input[required],select[required],textarea[required]')].filter(el=>!el.disabled&&!el.closest('[hidden]'));
  const update=()=>{
   const fields=required(),done=fields.filter(el=>el.type==='checkbox'?el.checked:String(el.value||'').trim().length>0).length;
   const percent=fields.length?Math.round(done/fields.length*100):0;
   panel.querySelector('strong').textContent=percent+'% complete';
   const track=panel.querySelector('.pq-progress-track');track.setAttribute('aria-valuenow',String(percent));track.querySelector('span').style.width=percent+'%';
   panel.querySelector('small').textContent=percent===100?'All required details are complete. Ready to submit.':(fields.length-done)+' required '+(fields.length-done===1?'field':'fields')+' remaining.';
  };
  form.addEventListener('input',update);form.addEventListener('change',update);
  new MutationObserver(mutations=>{if(mutations.some(mutation=>!panel.contains(mutation.target)))update();}).observe(form,{childList:true,subtree:true,attributes:true,attributeFilter:['required','disabled','hidden']});
  update();
 }
 function updateNotificationBadge(count){
  const navButton=document.querySelector('[data-customer-page="notifications"]');
  if(navButton){
   let badge=navButton.querySelector('.pq-notification-badge');
   if(!badge){badge=document.createElement('span');badge.className='pq-notification-badge';badge.setAttribute('aria-label','Unread notifications');navButton.append(badge);}
   const n=Number(count)||0;badge.textContent=n>99?'99+':String(n);badge.hidden=n<1;
  }
  const headingCount=document.getElementById('customerUnreadCount');
  if(headingCount){const n=Number(count)||0;headingCount.textContent=n+' unread';headingCount.classList.toggle('has-unread',n>0);}
 }
 window.PQUI={decorateFields,updateNotificationBadge};
 document.addEventListener('DOMContentLoaded',()=>{
  decorateFields();attachProgress('checkoutForm','Checkout progress');attachProgress('tailoringForm','Request progress');attachProgress('faqQuestionForm','FAQ question progress');
 });
})();