function resetTurnstile(){window.pqTurnstileToken='';if(window.turnstile?.reset)window.turnstile.reset();}
const $=id=>document.getElementById(id);
const supa=()=>window.OPQ_CLOUD?.ready&&window.OPQ_SUPABASE?window.OPQ_SUPABASE:null;
let mode='signin';
let passwordRecoveryMode=false;
const accountRedirectUrl=()=>new URL('/account.html?password-reset=1',location.origin).toString();
function showPasswordReset(message=''){ $('authCard').classList.remove('hidden');$('ordersCard').classList.add('hidden');$('authForm').classList.add('hidden');$('resetPasswordForm').classList.remove('hidden');$('authHeading').textContent='Reset your password';$('resetPasswordMessage').textContent=message; }
const labels={pending:'Pending review',confirmed:'Confirmed',awaiting_payment:'Awaiting payment',in_progress:'In progress / tailoring',ready:'Ready for collection',out_for_delivery:'Out for delivery',delivered:'Delivered',cancelled:'Cancelled'};
const money=n=>window.PQCurrency?.format(n) || ('KSh '+Number(n||0).toLocaleString('en-KE'));
function setMode(next){mode=next;$('authHeading').textContent=mode==='signup'?'Create your account':'Sign in to your account';$('authSubmit').textContent=mode==='signup'?'Create account':'Sign in';$('toggleMode').textContent=mode==='signup'?'I already have an account':'Create an account';$('forgotPasswordButton').classList.toggle('hidden',mode!=='signin');$('signupPasswordGuidance').classList.toggle('hidden',mode!=='signup');['nameWrap','phoneWrap','regionWrap','confirmPasswordWrap'].forEach(id=>$(id).classList.toggle('hidden',mode!=='signup'));['fullName','accountPhone','accountRegion','confirmPassword'].forEach(id=>$(id).required=mode==='signup');if(mode!=='signup')$('confirmPassword').value='';$('password').autocomplete=mode==='signup'?'new-password':'current-password';updatePasswordGuidance('password','signupPasswordGuidance');}
$('toggleMode').onclick=()=>setMode(mode==='signin'?'signup':'signin');
$('forgotPasswordButton').onclick=async()=>{const db=supa(),email=$('email').value.trim();if(!db){$('authMessage').textContent='The store connection is unavailable. Please try again later.';return}if(!email){$('authMessage').textContent='Enter your account email address first.';$('email').focus();return}const captchaToken=window.pqTurnstileToken;if(!captchaToken){$('authMessage').textContent='Please complete the security check before requesting a password reset.';return}const button=$('forgotPasswordButton');button.disabled=true;$('authMessage').textContent='Sending password reset email…';try{const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:accountRedirectUrl(),captchaToken});if(error)throw error;$('authMessage').textContent='If an account exists for that email, a password reset link will be sent. Check your inbox and spam folder.';}catch(err){$('authMessage').textContent=err.message||'Could not request a password reset.'}finally{button.disabled=false;resetTurnstile()}};
$('resetPasswordForm').onsubmit=async e=>{e.preventDefault();const db=supa(),password=$('newPassword').value,confirm=$('newPasswordConfirm').value;if(!db){$('resetPasswordMessage').textContent='The store connection is unavailable. Please try again later.';return}if(!strongPassword(password)){$('resetPasswordMessage').textContent='Your password does not meet all the security requirements. Please check the list above.';return}if(password!==confirm){$('resetPasswordMessage').textContent='The passwords do not match.';return}const button=$('saveNewPassword');button.disabled=true;$('resetPasswordMessage').textContent='Updating your password…';try{const {error}=await db.auth.updateUser({password});if(error)throw error;passwordRecoveryMode=false;$('resetPasswordForm').classList.add('hidden');$('authForm').classList.remove('hidden');$('resetPasswordMessage').textContent='';$('authMessage').textContent='Your password has been updated successfully. You are now signed in.';history.replaceState(null,'',location.pathname);await loadAccount();}catch(err){$('resetPasswordMessage').textContent=err.message||'Could not update your password.'}finally{button.disabled=false}};
$('cancelPasswordReset').onclick=()=>{passwordRecoveryMode=false;$('resetPasswordForm').classList.add('hidden');$('authForm').classList.remove('hidden');setMode('signin');$('authMessage').textContent='You can now sign in with your existing password.';history.replaceState(null,'',location.pathname)};
 // Customer-only password visibility controls. The admin sign-in form is intentionally unchanged.
 function attachPasswordToggle(inputId,buttonId){const field=$(inputId),button=$(buttonId);if(!field||!button)return;button.onclick=()=>{const reveal=field.type==='password';field.type=reveal?'text':'password';button.setAttribute('aria-pressed',String(reveal));button.setAttribute('aria-label',reveal?'Hide password':'Show password');button.title=reveal?'Hide password':'Show password';button.textContent=reveal?'🙈':'👁️';};}
 [['password','togglePasswordVisibility'],['confirmPassword','toggleConfirmPasswordVisibility'],['newPassword','toggleNewPasswordVisibility'],['newPasswordConfirm','toggleNewPasswordConfirmVisibility']].forEach(([inputId,buttonId])=>attachPasswordToggle(inputId,buttonId));
 function passwordRules(value){return {length:value.length>=8,upper:/[A-Z]/.test(value),lower:/[a-z]/.test(value),number:/[0-9]/.test(value),special:/[^A-Za-z0-9]/.test(value)};}
 function updatePasswordGuidance(inputId,guidanceId){const input=$(inputId),panel=$(guidanceId);if(!input||!panel)return;const rules=passwordRules(input.value);panel.querySelectorAll('[data-rule]').forEach(item=>item.classList.toggle('met',!!rules[item.dataset.rule]));}
 function strongPassword(value){return Object.values(passwordRules(value)).every(Boolean);}
 $('password').addEventListener('input',()=>updatePasswordGuidance('password','signupPasswordGuidance'));
 $('newPassword').addEventListener('input',()=>updatePasswordGuidance('newPassword','resetPasswordGuidance'));
$('authForm').onsubmit=async e=>{e.preventDefault();const db=supa();if(!db){$('authMessage').textContent='The store connection is unavailable. Please try again later.';return}
 const email=$('email').value.trim(),password=$('password').value,captchaToken=window.pqTurnstileToken;if(!captchaToken){$('authMessage').textContent='Please complete the security check before continuing.';return}
 $('authSubmit').disabled=true;$('authMessage').textContent='Please wait…';
 try{
  if(mode==='signup'){
   const name=$('fullName').value.trim(),phone=$('accountPhone').value.trim(),region=$('accountRegion').value,confirmPassword=$('confirmPassword').value;if(name.length<2)throw new Error('Please enter your full name.');if(!strongPassword(password))throw new Error('Choose a stronger password using at least 8 characters, a capital letter, a small letter, a number and a special character such as @ or #.');if(phone.replace(/[^0-9]/g,'').length<7)throw new Error('Please enter a valid phone number, including its country code where possible.');if(!region)throw new Error('Please choose your region / country.');if(password!==confirmPassword)throw new Error('Your passwords do not match. Please check both fields.');
  const redirectTo=new URL('/account.html',location.origin);
redirectTo.searchParams.set('auth','confirmed');const {data,error}=await db.auth.signUp({email,password,options:{data:{full_name:name,phone,region},emailRedirectTo:redirectTo.toString(),captchaToken}});if(error)throw error;
   if(data.session){const p=new URLSearchParams(location.search);if(p.get('return')==='checkout'){location.href='index.html?checkout=1';return}$('authMessage').textContent='Account created. Loading your orders…';await loadAccount()}
   else $('authMessage').textContent='Account created. Check your email to confirm your address, then sign in.';
  }else{
   const {error}=await db.auth.signInWithPassword({email,password,options:{captchaToken}});if(error)throw error;
   const p=new URLSearchParams(location.search);if(p.get('return')==='checkout'){location.href='index.html?checkout=1';return}
   await loadAccount();
  }
 }catch(err){$('authMessage').textContent=err.message||'Could not authenticate.'}
 finally{$('authSubmit').disabled=false;resetTurnstile()}
};

function ensureCustomerDashboardTools(){
 if($('customerOverview'))return;
 const host=$('ordersMessage');if(!host)return;
 const panel=document.createElement('section');panel.id='customerOverview';panel.className='customer-overview';
 panel.innerHTML='<div class="customer-overview-heading"><div><strong>Your account at a glance</strong><small>Track your orders and tailoring in one place.</small></div><span class="overview-updated" id="customerOverviewUpdated">Live account summary</span></div><div class="customer-stat-grid"><div class="customer-stat"><small>Active orders</small><strong id="customerActiveOrders">—</strong></div><div class="customer-stat"><small>Tailoring in progress</small><strong id="customerActiveTailoring">—</strong></div><div class="customer-stat"><small>Completed orders</small><strong id="customerCompletedOrders">—</strong></div><div class="customer-stat"><small>Archived records</small><strong id="customerArchivedRecords">—</strong></div></div><nav class="customer-quick-links" aria-label="Account shortcuts"><a href="#ordersList">My orders</a><a href="#tailoringList">Tailoring requests</a><a href="#archivedOrdersList">Archived orders</a><a href="#archivedTailoringList">Archived tailoring</a></nav>';
 host.parentNode.insertBefore(panel,host);
 const reviews=document.createElement('section');reviews.id='customerReviewsPanel';reviews.className='customer-review-history';
 reviews.innerHTML='<h3>Your submitted reviews</h3><div id="customerReviewsList"><p class="muted">Checking your review history…</p></div>';
 host.parentNode.insertBefore(reviews,host);
 const reviewStyle=document.createElement('style');reviewStyle.id='customer-review-history-style';reviewStyle.textContent='.customer-review-history{background:#fff;border:1px solid #c7d9eb;border-radius:12px;padding:16px;margin:14px 0 20px}.customer-review-history h3{margin:0 0 12px;color:#193f65}.review-status-card{background:#f7faff;border:1px solid #d2e0ee;border-left:4px solid #781f3a;border-radius:9px;padding:12px;margin:10px 0}.review-status-top{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.review-status-top strong{color:#193f65;font-size:13px}.review-status-pill{display:inline-block;border-radius:20px;padding:5px 9px;font-size:10px;font-weight:800}.review-status-pill.pending{background:#fff1d6;color:#805400}.review-status-pill.published{background:#e5f5eb;color:#17633a}.review-status-card p{font-size:12px;color:#465d74;margin:8px 0}.review-status-card small{font-size:10px;color:#667b90}.review-status-copy{white-space:pre-wrap}';
 document.head.appendChild(reviewStyle);
 const style=document.createElement('style');style.id='customer-dashboard-tools-style';style.textContent='.customer-overview{background:#f4f9ff;border:1px solid #b8d0e8;border-radius:13px;padding:18px;margin:16px 0 22px}.customer-overview-heading{display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap}.customer-overview-heading strong{display:block;color:#193f65;font-size:16px}.customer-overview-heading small,.overview-updated{display:block;color:#536b84;font-size:11px;margin-top:4px}.customer-stat-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:15px 0}.customer-stat{background:#fff;border:1px solid #c7d9eb;border-radius:9px;padding:12px}.customer-stat small{display:block;color:#536b84;font-size:11px}.customer-stat strong{display:block;color:#781f3a;font-size:25px;margin-top:4px}.customer-quick-links{display:flex;gap:8px;flex-wrap:wrap}.customer-quick-links a{color:#24527e;background:#e7f1fb;border:1px solid #c3d8ec;border-radius:20px;padding:7px 11px;text-decoration:none;font-size:11px;font-weight:700}.customer-progress{margin:13px 0 16px;padding:12px;background:#f5f9fe;border-radius:9px;border:1px solid #d7e5f2}.customer-progress-label{font-size:11px;color:#536b84;font-weight:700;margin-bottom:9px}.customer-progress-track{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}.customer-progress-step{height:6px;border-radius:9px;background:#d9e4ef}.customer-progress-step.done{background:#24527e}.customer-progress-step.current{background:#781f3a}.customer-progress-caption{font-size:10px;color:#536b84;margin-top:7px}.customer-progress.cancelled .customer-progress-caption{color:#a3263d;font-weight:700}@media(max-width:650px){.customer-stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.customer-overview{padding:13px}.customer-progress{padding:10px}}';
 document.head.appendChild(style);
}
function ensureCustomerProfilePanel(){
 const overview=$('customerOverview');if(!overview||$('customerProfilePanel'))return;
 const panel=document.createElement('section');panel.id='customerProfilePanel';panel.className='customer-profile-panel';
 panel.innerHTML='<div class="customer-profile-avatar-wrap"><div class="customer-profile-avatar" id="customerProfileAvatarFallback" aria-hidden="true">P&Q</div><img id="customerProfileAvatar" class="customer-profile-avatar hidden" alt="Your profile photo"></div><div class="customer-profile-details"><strong id="customerProfileName">Your profile</strong><small id="customerProfileEmail"></small><p>Personalise your account with a profile photo. Only you can manage your photo.</p><div class="customer-profile-actions"><label class="customer-profile-upload" for="customerProfilePhotoInput">Choose photo</label><input id="customerProfilePhotoInput" type="file" accept="image/jpeg,image/png,image/webp" hidden><button id="customerProfileRemovePhoto" type="button" class="customer-profile-remove hidden">Remove photo</button></div><small id="customerProfilePhotoStatus" role="status" aria-live="polite"></small></div>';
 const style=document.createElement('style');style.id='customer-profile-panel-style';style.textContent='.customer-profile-panel{display:flex;align-items:center;gap:16px;margin:0 0 18px;padding:16px;background:#fff;border:1px solid #c7d9eb;border-radius:12px}.customer-profile-avatar-wrap{flex:0 0 76px;width:76px;height:76px}.customer-profile-avatar{width:76px;height:76px;border-radius:50%;object-fit:cover;display:grid;place-items:center;background:#e7f1fb;border:2px solid #b8d0e8;color:#193f65;font-size:22px;font-weight:800}.customer-profile-details{min-width:0}.customer-profile-details>strong{display:block;color:#193f65;font-size:15px}.customer-profile-details>small{display:block;color:#536b84;font-size:11px;overflow-wrap:anywhere}.customer-profile-details p{margin:5px 0 9px;color:#536b84;font-size:11px}.customer-profile-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.customer-profile-upload,.customer-profile-remove{display:inline-flex;align-items:center;justify-content:center;min-height:36px;padding:8px 12px;border:1px solid #b8cde2;border-radius:8px;background:#f2f7fc;color:#24527e;font-size:11px;font-weight:800;cursor:pointer}.customer-profile-remove{background:#fff5f7;border-color:#d9aab8;color:#781f3a}.customer-profile-panel #customerProfilePhotoStatus{margin-top:7px;color:#536b84;font-size:10px}@media(max-width:480px){.customer-profile-panel{align-items:flex-start;padding:12px;gap:12px}.customer-profile-avatar-wrap,.customer-profile-avatar{width:62px;height:62px}.customer-profile-avatar-wrap{flex-basis:62px}.customer-profile-avatar{font-size:18px}}';
 document.head.appendChild(style);overview.insertBefore(panel,overview.firstChild);
 const input=$('customerProfilePhotoInput');
 if(input&&!input.dataset.bound){input.dataset.bound='1';input.addEventListener('change',uploadCustomerProfilePhoto);}
 const remove=$('customerProfileRemovePhoto');
 if(remove&&!remove.dataset.bound){remove.dataset.bound='1';remove.addEventListener('click',removeCustomerProfilePhoto);}
}
function customerProfileInitials(user){
 const name=String(user?.user_metadata?.full_name||user?.user_metadata?.name||user?.email||'P&Q').trim();
 return name.split(/\\s+/).filter(Boolean).slice(0,2).map(part=>part[0].toUpperCase()).join('')||'P&Q';
}
async function loadCustomerProfile(db,user){
 ensureCustomerProfilePanel();if(!$('customerProfilePanel'))return;
 $('customerProfileName').textContent=user.user_metadata?.full_name||user.user_metadata?.name||'Your profile';
 $('customerProfileEmail').textContent=user.email||'';
 $('customerProfileAvatarFallback').textContent=customerProfileInitials(user);
 const path=user.user_metadata?.avatar_path;
 const img=$('customerProfileAvatar'),fallback=$('customerProfileAvatarFallback'),remove=$('customerProfileRemovePhoto');
 if(path){
  const {data,error}=await db.storage.from('customer-avatars').createSignedUrl(path,3600);
  if(!error&&data?.signedUrl){img.src=data.signedUrl;img.classList.remove('hidden');fallback.classList.add('hidden');remove.classList.remove('hidden');}
  else{$('customerProfilePhotoStatus').textContent='Your saved photo could not be loaded. You can upload it again.';img.classList.add('hidden');fallback.classList.remove('hidden');remove.classList.remove('hidden');}
 }else{img.removeAttribute('src');img.classList.add('hidden');fallback.classList.remove('hidden');remove.classList.add('hidden');}
}

function ensureCustomerDeliveryAddressPanel(){
 if($('customerDeliveryAddressPanel'))return;const overview=$('customerOverview');if(!overview)return;
 const panel=document.createElement('section');panel.id='customerDeliveryAddressPanel';panel.className='account-card customer-delivery-profile';
 panel.innerHTML='<h2>My delivery address</h2><p class="muted">Save your details once. P&Q will use them to prefill product checkout and custom tailoring requests. Update them whenever you move.</p><form id="customerDeliveryAddressForm"><div class="account-grid"><label class="account-field">Full name<input id="deliveryProfileName" required maxlength="120" autocomplete="name"></label><label class="account-field">Phone number<input id="deliveryProfilePhone" required maxlength="30" autocomplete="tel"></label><label class="account-field">Country<select id="deliveryProfileCountry" required><option>Kenya</option><option>Uganda</option><option>South Sudan</option><option>Rwanda</option><option>Burundi</option><option>Tanzania</option></select></label><label class="account-field">County / region<input id="deliveryProfileRegion" maxlength="100" placeholder="e.g. Nairobi County"></label><label class="account-field">Town / city<input id="deliveryProfileCity" maxlength="100" required placeholder="e.g. Nairobi"></label><label class="account-field">Estate / neighbourhood<input id="deliveryProfileNeighbourhood" maxlength="120" placeholder="e.g. Kilimani"></label><label class="account-field" style="grid-column:1/-1">Street, building and house number<input id="deliveryProfileStreet" maxlength="180" required placeholder="Street, building name, house / apartment number"></label><label class="account-field" style="grid-column:1/-1">Additional delivery directions<textarea id="deliveryProfileInstructions" rows="2" maxlength="300" placeholder="Landmarks, gate instructions or rider directions"></textarea></label></div><div class="account-actions"><button class="btn btn-dark" id="saveDeliveryProfile" type="submit">Save delivery address</button></div><p id="deliveryProfileMessage" class="muted" role="status" aria-live="polite"></p></form>';
 const style=document.createElement('style');style.textContent='.customer-delivery-profile{border-left:4px solid #781f3a!important}.customer-delivery-profile h2{margin-top:0}.customer-delivery-profile .account-grid{margin-top:14px}';document.head.appendChild(style);overview.insertAdjacentElement('afterend',panel);
 panel.querySelector('#customerDeliveryAddressForm').addEventListener('submit',saveCustomerDeliveryProfile);
}
function formatCustomerDeliveryAddress(profile=window.customerDeliveryProfile){if(!profile)return '';return [profile.street_address,profile.neighbourhood,profile.city,profile.region,profile.country,profile.delivery_instructions?'Delivery directions: '+profile.delivery_instructions:''].filter(Boolean).join(', ').slice(0,800);}
function ensureCustomerTailoringAddressField(){
 const form=$('tailoringForm'),notes=$('tailorNotes');if(!form||$('tailorDeliveryAddress'))return;
 const panel=document.createElement('div');panel.className='tailor-delivery-address-panel';panel.innerHTML='<label for="tailorDeliveryAddress"><strong>Delivery address for this tailoring request</strong><textarea id="tailorDeliveryAddress" rows="3" maxlength="800" placeholder="Your saved delivery address will appear here. You can edit it for this request."></textarea></label><small>Copied from My delivery address. You can adjust it for this request without changing your saved profile.</small>';
 const style=document.createElement('style');style.textContent='.tailor-delivery-address-panel{margin:14px 0;padding:13px;border:1px solid #c7d9eb;border-left:4px solid #781f3a;border-radius:10px;background:#f7faff}.tailor-delivery-address-panel label{display:block;color:#193f65;font-size:13px}.tailor-delivery-address-panel textarea{display:block;width:100%;box-sizing:border-box;margin-top:7px;padding:10px;border:1px solid #bdcddd;border-radius:8px;font:inherit;min-height:76px}.tailor-delivery-address-panel small{display:block;margin-top:6px;color:#536b84;font-size:11px}';document.head.appendChild(style);
 if(notes){const anchor=notes.closest('label')||notes.parentElement;anchor.insertAdjacentElement('afterend',panel);}else{const submit=$('tailorSubmit');if(submit)submit.parentElement.insertAdjacentElement('beforebegin',panel);else form.append(panel);}
}
function customerDeliveryAddressText(profile=window.customerDeliveryProfile){const field=$('tailorDeliveryAddress');return (field?.value||formatCustomerDeliveryAddress(profile)).trim().slice(0,800);}
async function loadCustomerDeliveryProfile(db,user){
 ensureCustomerDeliveryAddressPanel();ensureCustomerTailoringAddressField();if(!$('customerDeliveryAddressPanel'))return;
 const status=$('deliveryProfileMessage');const {data,error}=await db.from('customer_delivery_profiles').select('*').eq('user_id',user.id).maybeSingle();
 if(error){status.textContent='Delivery profile is not available yet. Please apply the P&Q Development database update first.';return;}
 const p=data||{user_id:user.id,full_name:user.user_metadata?.full_name||'',phone:user.user_metadata?.phone||'',country:user.user_metadata?.region||'Kenya',region:'',city:'',neighbourhood:'',street_address:'',delivery_instructions:''};window.customerDeliveryProfile=p;
 const values={deliveryProfileName:p.full_name,deliveryProfilePhone:p.phone,deliveryProfileCountry:p.country||'Kenya',deliveryProfileRegion:p.region,deliveryProfileCity:p.city,deliveryProfileNeighbourhood:p.neighbourhood,deliveryProfileStreet:p.street_address,deliveryProfileInstructions:p.delivery_instructions};
 Object.entries(values).forEach(([id,value])=>{if($(id))$(id).value=value||'';});
 if($('tailorCustomerName')&&!$('tailorCustomerName').value)$('tailorCustomerName').value=p.full_name||'';
 if($('tailorCustomerPhone')&&!$('tailorCustomerPhone').value)$('tailorCustomerPhone').value=p.phone||'';
 if($('tailorCountry'))$('tailorCountry').value=p.country||'Kenya';if($('tailorDeliveryAddress')&&!$('tailorDeliveryAddress').value)$('tailorDeliveryAddress').value=formatCustomerDeliveryAddress(p);
 status.textContent=data?'Your saved delivery details are ready to use.':'Add your delivery details and save them here before your first order or tailoring request.';
}
async function saveCustomerDeliveryProfile(event){
 event.preventDefault();const db=supa(),button=$('saveDeliveryProfile'),status=$('deliveryProfileMessage');if(!db)return;
 const {data:{user},error:userError}=await db.auth.getUser();if(userError||!user){status.textContent='Please sign in again to save your delivery address.';return;}
 const profile={user_id:user.id,full_name:$('deliveryProfileName').value.trim(),phone:$('deliveryProfilePhone').value.trim(),country:$('deliveryProfileCountry').value,region:$('deliveryProfileRegion').value.trim(),city:$('deliveryProfileCity').value.trim(),neighbourhood:$('deliveryProfileNeighbourhood').value.trim(),street_address:$('deliveryProfileStreet').value.trim(),delivery_instructions:$('deliveryProfileInstructions').value.trim(),updated_at:new Date().toISOString()};
 if(profile.full_name.length<2||profile.phone.replace(/[^0-9]/g,'').length<7||profile.city.length<2||profile.street_address.length<3){status.textContent='Please complete your name, valid phone number, town/city and street/building details.';return;}
 button.disabled=true;button.textContent='Saving…';status.textContent='';
 try{const {error}=await db.from('customer_delivery_profiles').upsert(profile,{onConflict:'user_id'});if(error)throw error;window.customerDeliveryProfile=profile;if($('tailorCustomerName'))$('tailorCustomerName').value=profile.full_name;if($('tailorCustomerPhone'))$('tailorCustomerPhone').value=profile.phone;if($('tailorCountry'))$('tailorCountry').value=profile.country;if($('tailorDeliveryAddress'))$('tailorDeliveryAddress').value=formatCustomerDeliveryAddress(profile);status.textContent='Delivery address saved. It will be prefilled for your next order and tailoring request.';}
 catch(error){status.textContent='Could not save your delivery address: '+(error.message||'Please try again.');}
 finally{button.disabled=false;button.textContent='Save delivery address';}
}

async function uploadCustomerProfilePhoto(event){
 const input=event.currentTarget,file=input.files?.[0],db=supa();if(!file)return;
 const status=$('customerProfilePhotoStatus'),button=$('customerProfileRemovePhoto');
 if(!db){status.textContent='The store connection is unavailable. Please try again.';input.value='';return;}
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)){status.textContent='Please choose a JPG, PNG or WEBP image.';input.value='';return;}
 if(file.size>3*1024*1024){status.textContent='Please choose an image smaller than 3 MB.';input.value='';return;}
 input.disabled=true;if(button)button.disabled=true;status.textContent='Uploading your photo…';
 try{
  const {data:{user},error:userError}=await db.auth.getUser();if(userError)throw userError;if(!user)throw new Error('Please sign in again to update your profile photo.');
  const path=user.id+'/avatar';
  const {error:uploadError}=await db.storage.from('customer-avatars').upload(path,file,{upsert:true,cacheControl:'3600',contentType:file.type});if(uploadError)throw uploadError;
  const {data,error:updateError}=await db.auth.updateUser({data:{avatar_path:path}});if(updateError)throw updateError;
  await loadCustomerProfile(db,data.user||user);status.textContent='Your profile photo has been updated.';
 }catch(error){status.textContent=error.message||'Could not upload your profile photo.';}
 finally{input.disabled=false;if(button)button.disabled=false;input.value='';}
}
async function removeCustomerProfilePhoto(){
 const db=supa(),button=$('customerProfileRemovePhoto'),status=$('customerProfilePhotoStatus');if(!db)return;
 button.disabled=true;status.textContent='Removing your photo…';
 try{
  const {data:{user},error:userError}=await db.auth.getUser();if(userError)throw userError;if(!user)throw new Error('Please sign in again.');
  const path=user.user_metadata?.avatar_path;
  if(path){const {error}=await db.storage.from('customer-avatars').remove([path]);if(error)throw error;}
  const {data,error}=await db.auth.updateUser({data:{avatar_path:null}});if(error)throw error;
  await loadCustomerProfile(db,data.user||user);status.textContent='Your profile photo has been removed.';
 }catch(error){status.textContent=error.message||'Could not remove your profile photo.';}
 finally{button.disabled=false;}
}
function ensureCustomerDashboardNavigation(){
 if($('customerDashboardNav'))return;
 const host=$('ordersCard');if(!host)return;
 const style=document.createElement('style');style.id='customer-dashboard-pages-style';
 style.textContent='.customer-dashboard-nav{display:flex;gap:8px;overflow-x:auto;padding:12px 0 16px;margin:8px 0 18px;border-bottom:1px solid #b8d0e8;scrollbar-width:thin}.customer-dashboard-nav button,.customer-subpage-nav button{flex:0 0 auto;border:1px solid #b8d0e8;border-radius:8px;padding:10px 15px;background:transparent;color:#193f65;font-size:12px;font-weight:700;cursor:pointer}.customer-dashboard-nav button.active,.customer-subpage-nav button.active{background:#193f65;color:#fff;border-color:#193f65}.customer-dashboard-page{min-width:0}.customer-dashboard-page[hidden],.customer-subpage[hidden]{display:none!important}.customer-dashboard-page>.account-card{margin-top:0}.customer-subpage-nav{display:flex;gap:8px;overflow-x:auto;padding:10px 0 14px;margin:8px 0 14px;border-bottom:1px solid #b8d0e8}.customer-subpage h3{margin:8px 0 12px}.customer-tailoring-tools{margin:14px 0 12px}.customer-tailoring-tools label{display:block;font-size:12px;font-weight:700;color:#193f65}.customer-tailoring-tools input{width:100%;box-sizing:border-box;margin-top:6px;padding:11px 44px 11px 12px;border:1px solid #b8cde2;border-radius:8px;background:#fff;color:#193f65}.customer-account-guide{margin-top:16px;padding:13px 15px;border:1px solid #c7d9eb;border-radius:9px;background:#fff}.customer-account-guide strong{color:#193f65}.customer-account-guide p{margin:6px 0 0;color:#536b84;font-size:11px;line-height:1.6}@media(max-width:650px){.customer-dashboard-nav{margin-left:-2px;margin-right:-2px}.customer-dashboard-nav button,.customer-subpage-nav button{padding:9px 12px}}';
 document.head.appendChild(style);
 const nav=document.createElement('nav');nav.id='customerDashboardNav';nav.className='customer-dashboard-nav';nav.setAttribute('aria-label','Your account pages');
 const pages=[{id:'overview',label:'Overview'},{id:'notifications',label:'Notifications'},{id:'orders',label:'My orders'},{id:'tailoring',label:'Tailoring'},{id:'reviews',label:'My reviews'}];
 const requestedHash=location.hash.replace(/^#/,'');
 const initialPage=['ordersList','archivedOrdersList','customerOrderSearch'].includes(requestedHash)?'orders':['tailoringList','archivedTailoringList','tailoringCard'].includes(requestedHash)?'tailoring':pages.some(p=>p.id===requestedHash)?requestedHash:'overview';
 const wrappers={};
 pages.forEach(page=>{
  const button=document.createElement('button');button.type='button';button.textContent=page.label;button.dataset.customerPage=page.id;button.classList.toggle('active',page.id===initialPage);button.setAttribute('aria-current',page.id===initialPage?'page':'false');nav.append(button);
  const wrapper=document.createElement('section');wrapper.className='customer-dashboard-page';wrapper.dataset.customerPageContent=page.id;wrapper.hidden=page.id!==initialPage;wrappers[page.id]=wrapper;
 });
 const header=host.querySelector('.order-top');header?.after(nav);
 const pagesHost=document.createElement('div');pagesHost.id='customerDashboardPages';nav.after(pagesHost);
 Object.values(wrappers).forEach(w=>pagesHost.append(w));
 const move=(selector,target)=>{const node=selector.startsWith('#')?$(selector.slice(1)):host.querySelector(selector);if(node&&target)target.append(node);return node;};
 move('#customerOverview',wrappers.overview);move('#ordersMessage',wrappers.overview);
 move('#customerNotifications',wrappers.notifications);
 const orderTools=move('.customer-order-tools',wrappers.orders);
 const orderList=move('#ordersList',null),orderEmpty=move('#customerOrderFilterEmpty',null);
 const orderArchive=host.querySelector(':scope > .archive-block');
 const orderTabs=document.createElement('nav');orderTabs.className='customer-subpage-nav';orderTabs.setAttribute('aria-label','Order records');
 orderTabs.innerHTML='<button type="button" class="active" data-customer-subpage="orders-active">Active orders <span id="customerActiveOrderTabCount"></span></button><button type="button" data-customer-subpage="orders-archived">Archived orders <span id="customerArchivedOrderTabCount"></span></button>';
 const activeOrders=document.createElement('section');activeOrders.className='customer-subpage';activeOrders.dataset.customerSubpageContent='orders-active';
 const archivedOrders=document.createElement('section');archivedOrders.className='customer-subpage';archivedOrders.dataset.customerSubpageContent='orders-archived';archivedOrders.hidden=true;
 archivedOrders.innerHTML='<h3>Archived orders</h3><p class="muted">Search your archived orders by reference, product, payment or status. You can restore them whenever you need to.</p><label class="archive-search-label" for="customerArchivedOrderSearch">Search archived orders<span class="dashboard-search-control"><input id="customerArchivedOrderSearch" type="search" placeholder="Order reference, product or payment"><button type="button" class="dashboard-search-button" id="customerArchivedOrderSearchButton" aria-label="Search archived orders" title="Search">🔍</button></span></label>';
 if(orderList)activeOrders.append(orderList);if(orderEmpty)activeOrders.append(orderEmpty);
 if(orderArchive){const archiveList=orderArchive.querySelector('#archivedOrdersList');if(archiveList)archivedOrders.append(archiveList);orderArchive.remove();}
 wrappers.orders.append(orderTabs,activeOrders,archivedOrders);
 $('customerArchivedOrderSearch')?.addEventListener('input',applyCustomerOrderFilters);
 $('customerArchivedOrderSearchButton')?.addEventListener('click',()=>{applyCustomerOrderFilters();$('customerArchivedOrderSearch')?.focus();});
 const activateSubpage=(container,key)=>{
  if(!container)return;
  container.querySelectorAll('[data-customer-subpage]').forEach(b=>b.classList.toggle('active',b.dataset.customerSubpage===key));
  container.querySelectorAll('[data-customer-subpage-content]').forEach(p=>p.hidden=p.dataset.customerSubpageContent!==key);
 };
 orderTabs.addEventListener('click',event=>{const b=event.target.closest('[data-customer-subpage]');if(b)activateSubpage(wrappers.orders,b.dataset.customerSubpage);});
 const tailoringCard=move('#tailoringCard',wrappers.tailoring);
 if(tailoringCard){
  const form=tailoringCard.querySelector('#tailoringForm');
  const activeHeading=[...tailoringCard.querySelectorAll('h3')].find(x=>x.textContent.toLowerCase().includes('active tailoring'));
  const activeList=tailoringCard.querySelector('#tailoringList');
  const archiveBlock=tailoringCard.querySelector('.archive-block');
  const archivedList=tailoringCard.querySelector('#archivedTailoringList');
  const tools=document.createElement('div');tools.className='customer-tailoring-tools';
  tools.innerHTML='<label for="customerTailoringSearch">Search tailoring requests<span class="dashboard-search-control"><input id="customerTailoringSearch" type="search" placeholder="Reference, garment, fabric or status"><button type="button" class="dashboard-search-button" id="customerTailoringSearchButton" aria-label="Search tailoring requests" title="Search">🔍</button></span></label>';
  const tabs=document.createElement('nav');tabs.className='customer-subpage-nav';tabs.setAttribute('aria-label','Tailoring request records');
  tabs.innerHTML='<button type="button" class="active" data-customer-subpage="tailoring-active">Active requests <span id="customerActiveTailoringTabCount"></span></button><button type="button" data-customer-subpage="tailoring-archived">Archived requests <span id="customerArchivedTailoringTabCount"></span></button>';
  const activePanel=document.createElement('section');activePanel.className='customer-subpage';activePanel.dataset.customerSubpageContent='tailoring-active';
  const archivedPanel=document.createElement('section');archivedPanel.className='customer-subpage';archivedPanel.dataset.customerSubpageContent='tailoring-archived';archivedPanel.hidden=true;
  archivedPanel.innerHTML='<h3>Archived tailoring requests</h3><p class="muted">Completed requests you archive are kept here for reference. You can restore them whenever you need to.</p>';
  if(activeHeading)activePanel.append(activeHeading);if(activeList)activePanel.append(activeList);
  if(archiveBlock){if(archivedList)archivedPanel.append(archivedList);archiveBlock.remove();}
  const insertAfter=form||tailoringCard.querySelector('h2');
  if(insertAfter)insertAfter.after(tools,tabs,activePanel,archivedPanel);else tailoringCard.append(tools,tabs,activePanel,archivedPanel);
  tabs.addEventListener('click',event=>{const b=event.target.closest('[data-customer-subpage]');if(b)activateSubpage(tailoringCard,b.dataset.customerSubpage);});
  const archiveSearchWrap=document.createElement('div');archiveSearchWrap.className='customer-tailoring-tools customer-archive-search';
  archiveSearchWrap.innerHTML='<label for="customerArchivedTailoringSearch">Search archived tailoring requests<span class="dashboard-search-control"><input id="customerArchivedTailoringSearch" type="search" placeholder="Reference, garment, fabric or status"><button type="button" class="dashboard-search-button" id="customerArchivedTailoringSearchButton" aria-label="Search archived tailoring requests" title="Search">🔍</button></span></label>';
  archivedPanel.insertBefore(archiveSearchWrap,archivedPanel.querySelector('h3')?.nextSibling||archivedPanel.firstChild);
  const search=$('customerTailoringSearch'),archiveSearch=$('customerArchivedTailoringSearch');
  const filterList=(list,q)=>{if(!list)return;[...list.querySelectorAll('.account-order')].forEach(card=>{const searchable=((card.dataset.tailoringSearch||'')+' '+card.textContent).toLowerCase();card.classList.toggle('hidden',!!q&&!searchable.includes(q));});};
  const runActiveSearch=()=>filterList(activeList,(search?.value||'').trim().toLowerCase());
  const runArchiveSearch=()=>filterList(archivedList,(archiveSearch?.value||'').trim().toLowerCase());
  search?.addEventListener('input',runActiveSearch);archiveSearch?.addEventListener('input',runArchiveSearch);
  $('customerTailoringSearchButton')?.addEventListener('click',()=>{runActiveSearch();search?.focus();});
  $('customerArchivedTailoringSearchButton')?.addEventListener('click',()=>{runArchiveSearch();archiveSearch?.focus();});
 }
 move('#customerReviewsPanel',wrappers.reviews);
 nav.addEventListener('click',event=>{
  const button=event.target.closest('button[data-customer-page]');if(!button)return;
  const selected=button.dataset.customerPage;
  nav.querySelectorAll('button[data-customer-page]').forEach(b=>{const active=b===button;b.classList.toggle('active',active);b.setAttribute('aria-current',active?'page':'false')});
  Object.entries(wrappers).forEach(([id,wrapper])=>wrapper.hidden=id!==selected);
  history.replaceState(null,'','#'+(selected==='tailoring'?'tailoringCard':selected==='orders'?'ordersList':selected));
 });
 pagesHost.addEventListener('click',event=>{
  const link=event.target.closest('a[href^="#"]');if(!link)return;
  const target=link.getAttribute('href').slice(1);
  const pageId=['tailoringList','archivedTailoringList','tailoringCard'].includes(target)?'tailoring':['ordersList','archivedOrdersList'].includes(target)?'orders':null;
  if(!pageId)return;event.preventDefault();nav.querySelector('button[data-customer-page="'+pageId+'"]')?.click();
  if(target==='archivedOrdersList')activateSubpage(wrappers.orders,'orders-archived');
  if(target==='archivedTailoringList')activateSubpage(tailoringCard,'tailoring-archived');
 });
 if(requestedHash==='archivedOrdersList')activateSubpage(wrappers.orders,'orders-archived');
 if(requestedHash==='archivedTailoringList')activateSubpage(tailoringCard,'tailoring-archived');
 const guide=document.createElement('section');guide.className='customer-account-guide';guide.innerHTML='<strong>Using your account</strong><p>Use the tabs above to move between Overview, Notifications, My orders, Tailoring and My reviews. In My orders and Tailoring, switch between Active and Archived to view each list separately. Each list has its own search field, so you can quickly find an active or archived record by reference, product, garment, fabric or status. Archived records can be restored from their Archived tab.</p>';
 wrappers.overview.append(guide);
}
function updateCustomerOverview(orders=[],tailoring=[]){
 const activeOrders=orders.filter(o=>!o.archived_at&&!['delivered','cancelled'].includes(o.status)).length;
 const completedOrders=orders.filter(o=>o.status==='delivered').length;
 const activeTailoring=tailoring.filter(r=>!r.customer_archived_at&&!['completed','declined'].includes(r.status)).length;
 const archivedRecords=orders.filter(o=>o.archived_at).length+tailoring.filter(r=>r.customer_archived_at).length;
 const put=(id,value)=>{const el=$(id);if(el)el.textContent=String(value);};
 put('customerActiveOrders',activeOrders);put('customerActiveTailoring',activeTailoring);put('customerCompletedOrders',completedOrders);put('customerArchivedRecords',archivedRecords);
 const updated=$('customerOverviewUpdated');if(updated)updated.textContent='Updated '+new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
}
function customerOrderProgress(status){
 const stages=['Order received','Confirmed','In production','Ready','Completed'];
 const orderStages={pending:0,confirmed:1,awaiting_payment:1,in_progress:2,processing:2,ready:3,out_for_delivery:3,delivered:4};
 if(status==='cancelled')return '<div class="customer-progress cancelled"><div class="customer-progress-label">Order progress</div><div class="customer-progress-caption">This order was cancelled. Contact P&Q if you need help.</div></div>';
 const current=orderStages[status]??0;
 return '<div class="customer-progress"><div class="customer-progress-label">Order progress</div><div class="customer-progress-track">'+stages.map((x,i)=>'<span class="customer-progress-step '+(i<current?'done':i===current?'current':'')+'" title="'+x+'"></span>').join('')+'</div><div class="customer-progress-caption">'+stages[current]+'</div></div>';
}
function customerTailoringProgress(status){
 const stages=['Request received','Review & quotation','Approval / deposit','Making your outfit','Completed'];
 const map={submitted:0,under_review:1,awaiting_measurements:1,quoted:1,approved:2,deposit_pending:2,in_progress:3,ready:3,completed:4,declined:0};
 if(status==='declined')return '<div class="customer-progress cancelled"><div class="customer-progress-label">Tailoring progress</div><div class="customer-progress-caption">This request was declined. Please contact P&Q for clarification.</div></div>';
 const current=map[status]??0;
 return '<div class="customer-progress"><div class="customer-progress-label">Tailoring progress</div><div class="customer-progress-track">'+stages.map((x,i)=>'<span class="customer-progress-step '+(i<current?'done':i===current?'current':'')+'" title="'+x+'"></span>').join('')+'</div><div class="customer-progress-caption">'+stages[current]+'</div></div>';
}


async function refreshCustomerReviewStatuses(){
 const db=supa();if(!db)return false;
 const {data,error}=await db.rpc('get_my_review_statuses');
 if(error){window.customerReviewStatusError=error.message;window.customerReviewStatuses={};window.customerReviewStatusRows=[];renderCustomerReviewHistory();return false;}
 window.customerReviewStatusError='';window.customerReviewStatusRows=data||[];
 window.customerReviewStatuses=Object.fromEntries(window.customerReviewStatusRows.map(r=>[(r.review_type==='product'?'product:':'tailoring:')+(r.order_item_id||r.tailoring_request_id),r]));
 renderCustomerReviewHistory();return true;
}
function reviewStatusMarkup(r,includeText=false){
 const type=r.review_type==='tailoring'?'Tailoring review':'Product review';
 const state=r.is_approved?'Published':'Awaiting approval';
 const date=r.created_at?new Date(r.created_at).toLocaleString():'Just submitted';
 const rating=Math.max(0,Math.min(5,Number(r.rating)||0));
  const stars='<span class="review-status-stars" aria-label="'+rating+' out of 5 stars">'+Array.from({length:5},(_,i)=>'<span class="'+(i<rating?'is-filled':'')+'">★</span>').join('')+'</span>';
  return '<div class="review-status-card"><div class="review-status-top"><strong>'+type+' · '+escapeHtml(r.subject||'Your purchase')+'</strong><span class="review-status-pill '+(r.is_approved?'published':'pending')+'">'+state+'</span></div><p class="review-status-rating">'+stars+' <span>'+rating+'/5</span></p>'+(includeText?'<p class="review-status-copy">'+escapeHtml(r.review_text||'')+'</p>':'')+'<small>Submitted '+escapeHtml(date)+'</small></div>';
}
function renderCustomerReviewHistory(){
 const host=$('customerReviewsList');if(!host)return;
 if(window.customerReviewStatusError){host.innerHTML='<p class="muted">We could not securely check your review history. Please refresh the page before submitting another review. ('+escapeHtml(window.customerReviewStatusError)+')</p>';return;}
 const rows=window.customerReviewStatusRows||[];
 host.innerHTML=rows.length?rows.map(r=>reviewStatusMarkup(r,true)).join(''):'<p class="muted">You have not submitted any reviews yet. Eligible purchases will show a review option below.</p>';
}
function renderProductReviewForItem(item){
 const existing=window.customerReviewStatuses?.['product:'+item.id];
 if(existing)return reviewStatusMarkup(existing);
 if(window.customerReviewStatusError)return '<p class="review-feedback">Review status could not be checked. Refresh the page before trying again.</p>';
 return '<div class="review-form"><label>Review '+escapeHtml(item.product_name)+' <select id="rating-'+item.id+'"><option value=5>5 stars</option><option value=4>4 stars</option><option value=3>3 stars</option><option value=2>2 stars</option><option value=1>1 star</option></select></label><textarea id="review-'+item.id+'" rows=2 placeholder="Share your experience (5–1200 characters)"></textarea><button type="button" onclick="submitReview(\''+item.id+'\')">Submit verified review</button></div>';
}
function renderTailoringReviewForRequest(id){
 const existing=window.customerReviewStatuses?.['tailoring:'+id];
 if(existing)return reviewStatusMarkup(existing);
 if(window.customerReviewStatusError)return '<p class="review-feedback">Review status could not be checked. Refresh the page before trying again.</p>';
 return '<div class="review-form"><label>Rate your tailoring experience <select id="tailoring-rating-'+id+'"><option value="5">5 stars</option><option value="4">4 stars</option><option value="3">3 stars</option><option value="2">2 stars</option><option value="1">1 star</option></select></label><textarea id="tailoring-review-'+id+'" rows="2" placeholder="Share your tailoring experience (5–1200 characters)"></textarea><button type="button" data-request-id="'+id+'" onclick="submitTailoringReview(this.dataset.requestId)">Submit verified review</button></div>';
}

let customerNotificationsOffset=0;
let customerNotificationsHasMore=false;
let customerNotificationsRows=[];
let customerNotificationsUnreadCount=0;
const CUSTOMER_NOTIFICATIONS_PAGE_SIZE=40;
function renderCustomerNotifications(){
 const host=$('customerNotificationsList');if(!host)return;
 const rows=customerNotificationsRows;
 host.innerHTML=rows.length?rows.map(n=>'<article class="customer-notification '+(!n.read_at?'unread':'')+'"><div><strong>'+escapeHtml(n.title)+'</strong><p>'+escapeHtml(n.message)+'</p><small>'+new Date(n.created_at).toLocaleString()+'</small></div>'+(!n.read_at?'<button type="button" data-notification-id="'+escapeHtml(n.id)+'">Mark as read</button>':'<small>Read</small>')+'</article>').join(''):'<p class="muted">You’re all caught up. New order and tailoring updates will appear here.</p>';
 host.querySelectorAll('[data-notification-id]').forEach(button=>button.addEventListener('click',()=>window.markCustomerNotificationRead(button.dataset.notificationId)));
 const more=$('loadOlderCustomerNotifications');if(more)more.hidden=!customerNotificationsHasMore;
 const markAll=$('markAllNotificationsRead');if(markAll)markAll.disabled=customerNotificationsUnreadCount===0;
 if(window.PQUI?.updateNotificationBadge)window.PQUI.updateNotificationBadge(customerNotificationsUnreadCount);
 else {const count=$('customerUnreadCount');if(count)count.textContent=customerNotificationsUnreadCount+' unread';}
}
function ensureOlderNotificationsButton(){
 const host=$('customerNotificationsList');if(!host)return null;
 let button=$('loadOlderCustomerNotifications');
 if(!button){
  button=document.createElement('button');button.id='loadOlderCustomerNotifications';button.type='button';button.className='btn';button.textContent='Load older notifications';button.style.margin='8px 0 4px';button.hidden=true;
  host.insertAdjacentElement('afterend',button);
  button.addEventListener('click',loadMoreCustomerNotifications);
 }
 return button;
}
async function loadCustomerNotifications(db=supa()){
 const host=$('customerNotificationsList');if(!host||!db)return;
 customerNotificationsOffset=0;customerNotificationsRows=[];customerNotificationsHasMore=false;
 host.innerHTML='<p class="muted">Checking for updates…</p>';
 ensureOlderNotificationsButton();
 const [page,unreadResult]=await Promise.all([
  db.from('customer_notifications').select('id,title,message,record_type,record_id,created_at,read_at').order('created_at',{ascending:false}).range(0,CUSTOMER_NOTIFICATIONS_PAGE_SIZE-1),
  db.from('customer_notifications').select('id',{count:'exact',head:true}).is('read_at',null)
 ]);
 if(page.error){host.innerHTML='<p class="muted">Notifications could not be loaded: '+escapeHtml(page.error.message)+'</p>';return;}
 customerNotificationsRows=page.data||[];
 customerNotificationsOffset=customerNotificationsRows.length;
 customerNotificationsHasMore=customerNotificationsRows.length===CUSTOMER_NOTIFICATIONS_PAGE_SIZE;
 customerNotificationsUnreadCount=unreadResult.error?customerNotificationsRows.filter(n=>!n.read_at).length:Number(unreadResult.count||0);
 renderCustomerNotifications();
}
async function loadMoreCustomerNotifications(){
 const db=supa();if(!db||!customerNotificationsHasMore)return;
 const button=$('loadOlderCustomerNotifications');if(button){button.disabled=true;button.textContent='Loading…';}
 try{
  const from=customerNotificationsOffset,to=from+CUSTOMER_NOTIFICATIONS_PAGE_SIZE-1;
  const {data,error}=await db.from('customer_notifications').select('id,title,message,record_type,record_id,created_at,read_at').order('created_at',{ascending:false}).range(from,to);
  if(error)throw error;
  const next=data||[];customerNotificationsRows.push(...next);customerNotificationsOffset+=next.length;customerNotificationsHasMore=next.length===CUSTOMER_NOTIFICATIONS_PAGE_SIZE;
  renderCustomerNotifications();
 }catch(error){
  const host=$('customerNotificationsList');if(host)host.insertAdjacentHTML('beforeend','<p class="muted">Older notifications could not be loaded: '+escapeHtml(error.message)+'</p>');
 }finally{if(button){button.disabled=false;button.textContent='Load older notifications';}}
}
window.markCustomerNotificationRead=async id=>{
 const db=supa();if(!db)return;
 const {error}=await db.rpc('mark_my_customer_notification_read',{p_notification_id:id});
 if(error){$('customerNotificationsList').insertAdjacentHTML('afterbegin','<p class="muted">Could not update notification: '+escapeHtml(error.message)+'</p>');return;}
 await loadCustomerNotifications(db);
};
const markAllNotificationsButton=$('markAllNotificationsRead');
if(markAllNotificationsButton)markAllNotificationsButton.onclick=async()=>{
 const db=supa();if(!db)return;
 markAllNotificationsButton.disabled=true;markAllNotificationsButton.textContent='Updating…';
 try{const {error}=await db.rpc('mark_all_my_customer_notifications_read');if(error)throw error;await loadCustomerNotifications(db);}
 catch(e){$('customerNotificationsList').insertAdjacentHTML('afterbegin','<p class="muted">Could not update notifications: '+escapeHtml(e.message)+'</p>');}
 finally{markAllNotificationsButton.textContent='Mark all as read';}
};
async function loadAccount(){
 const db=supa();if(!db)return;
 const {data:{session},error:sessionError}=await db.auth.getSession();if(sessionError)throw sessionError;
 if(passwordRecoveryMode){showPasswordReset();return}
 if(!session){$('authCard').classList.remove('hidden');$('ordersCard').classList.add('hidden');return}
 const savedName=session.user.user_metadata?.full_name||session.user.user_metadata?.name||'';if($('tailorCustomerName')&&!$('tailorCustomerName').value)$('tailorCustomerName').value=savedName;
 $('authCard').classList.add('hidden');$('ordersCard').classList.remove('hidden');ensureCustomerDashboardTools();ensureCustomerProfilePanel();ensureCustomerDashboardNavigation();await loadCustomerProfile(db,session.user);await loadCustomerDeliveryProfile(db,session.user);$('ordersMessage').textContent='Loading your orders…';
 const orders=[];const batchSize=500;
 for(let from=0;;from+=batchSize){const {data:batch,error}=await db.from('orders').select('id,customer_name,status,payment_status,total_kes,created_at,archived_at,cancellation_status,cancellation_admin_note,order_items(id,product_id,product_name,quantity,size,unit_price_kes)').order('created_at',{ascending:false}).range(from,from+batchSize-1);if(error){$('ordersMessage').textContent='Could not load your orders: '+error.message;return;}orders.push(...(batch||[]));if(!batch||batch.length<batchSize)break;}
 window.customerOrdersCache=orders;await loadCustomerNotifications(db);await refreshCustomerReviewStatuses();const active=orders.filter(o=>!o.archived_at),archived=orders.filter(o=>o.archived_at);updateCustomerOverview(orders,window.customerTailoringCache||[]);
 $('ordersMessage').textContent=active.length+' active order(s); '+archived.length+' archived. Delivered and Cancelled orders can be archived.';
 $('ordersList').innerHTML=active.map(o=>{const ref=String(o.id).slice(0,8).toUpperCase();const stage=labels[o.status]||String(o.status).replaceAll('_',' ');const items=(o.order_items||[]).map(i=>`${escapeHtml(i.product_name)}${i.size?' · Size '+escapeHtml(i.size):''} × ${i.quantity} — ${money(i.unit_price_kes*i.quantity)}`).join('<br>')||'Items unavailable';return `<article class="account-order" data-order-status="${escapeHtml(o.status)}" data-order-search="${escapeHtml([ref,o.customer_name||'',o.payment_status||'',(o.order_items||[]).map(i=>i.product_name).join(' ')].join(' '))}"><div class="order-top"><strong>Order #${ref}</strong><span class="order-stage">${escapeHtml(stage)}</span></div>${customerOrderProgress(o.status)}<p class="muted">Placed ${new Date(o.created_at).toLocaleString()} · Payment: ${escapeHtml(o.payment_status)}</p><div class="order-items">${items}</div><p><strong>Total: ${money(o.total_kes)}</strong></p>${customerWhatsAppButton(o.customer_name||savedName,'#'+ref,'Order')}${['pending','confirmed','awaiting_payment'].includes(o.status)&&!['requested','approved'].includes(o.cancellation_status)?`<button class="btn" type="button" onclick="requestCancellation('${o.id}')">Request cancellation</button>`:''}${o.cancellation_status==='requested'? `<p class="muted">Cancellation request pending admin review. <button type="button" onclick="withdrawCancellation('${o.id}')">Withdraw request</button></p>`:''}${o.cancellation_status==='rejected'?`<p class="muted">Cancellation request declined: ${escapeHtml(o.cancellation_admin_note||'Please contact support.')}</p>`:''}${o.cancellation_status==='approved'?`<p class="muted">Cancellation approved. Any refund or deposit return is handled separately.</p>`:''}${['in_progress','processing','ready','out_for_delivery'].includes(o.status)?`<p class="muted">For a cancellation or change at this stage, please contact support for an individual review.</p>`:''}${o.status==='delivered'?(o.order_items||[]).map(i=>renderProductReviewForItem(i)).join(''):''}${['delivered','cancelled'].includes(o.status)?`<button class="btn archive-action" type="button" onclick="archiveOwnOrder('${o.id}')">Archive order</button>`:''}${o.status==='cancelled'&&o.cancellation_status==='approved'?`<button class="btn customer-delete-order" type="button" onclick="deleteOwnApprovedOrder('${o.id}')">Permanently delete order</button>`:''}</article>`}).join('')||'<p class="muted">No active orders. Check your archived orders below if you have archived any.</p>';
 const archivedOrdersBox=$('archivedOrdersList');
 if(archivedOrdersBox) archivedOrdersBox.innerHTML=archived.map(o=>`<article class="account-order"><div class="order-top"><strong>Order #${String(o.id).slice(0,8).toUpperCase()}</strong><span class="order-stage">${escapeHtml(labels[o.status]||o.status)}</span></div><p class="muted">Placed ${new Date(o.created_at).toLocaleString()} · Archived ${new Date(o.archived_at).toLocaleString()}</p><p><strong>Total: ${money(o.total_kes)}</strong></p>${customerWhatsAppButton(o.customer_name||savedName,'#'+String(o.id).slice(0,8).toUpperCase(),'Order')}${o.status==='cancelled'&&o.cancellation_status==='approved'?`<button class="btn customer-delete-order" type="button" onclick="deleteOwnApprovedOrder('${o.id}')">Permanently delete order</button>`:''}<button class="btn" type="button" onclick="restoreOwnOrder('${o.id}')">Restore order</button></article>`).join('')||'<p class="muted">No archived orders.</p>';
 await loadTailoring(db);
}
function escapeHtml(v=''){return String(v).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
function customerWhatsAppButton(name,reference,kind='Order'){const message='Hello! P & Q, thanks for contacting me.\nCustomer: '+String(name||'Customer')+'\n'+kind+': '+String(reference||'');const href='https://wa.me/254799281744?text='+encodeURIComponent(message);return '<a class="btn customer-whatsapp" href="'+href+'" target="_blank" rel="noopener noreferrer">Open WhatsApp</a>';}

function applyCustomerOrderFilters(){
 const list=$('ordersList');if(!list)return;const query=($('customerOrderSearch')?.value||'').trim().toLowerCase();const status=$('customerOrderStatus')?.value||'';const cards=[...list.querySelectorAll('[data-order-status]')];let shown=0;
 cards.forEach(card=>{const matchesText=!query||(card.dataset.orderSearch||'').toLowerCase().includes(query);const matchesStatus=!status||card.dataset.orderStatus===status;const visible=matchesText&&matchesStatus;card.classList.toggle('hidden',!visible);if(visible)shown++;});
 const archivedQuery=($('customerArchivedOrderSearch')?.value||'').trim().toLowerCase();const archived=[...($('archivedOrdersList')?.querySelectorAll('.account-order')||[])];archived.forEach(card=>card.classList.toggle('hidden',!!archivedQuery&&!card.textContent.toLowerCase().includes(archivedQuery)));
 const empty=$('customerOrderFilterEmpty');if(empty)empty.classList.toggle('hidden',shown!==0||cards.length===0);const count=$('customerOrderFilterCount');if(count)count.textContent='Showing '+shown+' of '+cards.length+' active order(s).';
}
$('customerOrderSearch')?.addEventListener('input',applyCustomerOrderFilters);
document.querySelectorAll('.dashboard-search-button[data-search-target="customerOrderSearch"]').forEach(button=>button.addEventListener('click',()=>{const input=$('customerOrderSearch');if(!input)return;applyCustomerOrderFilters();input.focus();}));
$('customerOrderStatus')?.addEventListener('change',applyCustomerOrderFilters);
$('customerArchivedOrderSearch')?.addEventListener('input',applyCustomerOrderFilters);
$('customerArchivedOrderSearchButton')?.addEventListener('click',()=>{applyCustomerOrderFilters();$('customerArchivedOrderSearch')?.focus();});
$('refreshCustomerAccount').onclick=async()=>{const button=$('refreshCustomerAccount');if(!button||button.disabled)return;button.disabled=true;button.textContent='Refreshing…';try{await loadAccount();$('ordersMessage').textContent+=' Last refreshed '+new Date().toLocaleTimeString()+'.';}catch(e){$('ordersMessage').textContent='Could not refresh your account: '+e.message;}finally{button.disabled=false;button.textContent='↻ Refresh status';}};
$('signOut').onclick=async()=>{const db=supa();if(db)await db.auth.signOut();$('ordersCard').classList.add('hidden');$('authCard').classList.remove('hidden');$('authMessage').textContent='You have signed out.'};
(async()=>{const db=supa();if(!db){$('authMessage').textContent='Store connection unavailable. Please contact the store.';return}
  const params=new URLSearchParams(location.search),hashParams=new URLSearchParams(location.hash.replace(/^#/,''));passwordRecoveryMode=params.get('type')==='recovery'||params.get('password-reset')==='1'||hashParams.get('type')==='recovery';
  db.auth.onAuthStateChange((event,session)=>{if(event==='PASSWORD_RECOVERY'){passwordRecoveryMode=true;showPasswordReset();}else if(session&&!passwordRecoveryMode)setTimeout(()=>loadAccount(),0);else if(!session){$('ordersCard').classList.add('hidden');$('authCard').classList.remove('hidden')}});
  await loadAccount();
 if(params.get('auth')==='confirmed'){const {data:{session:confirmedSession}}=await db.auth.getSession();if(confirmedSession){$('ordersMessage').textContent='Email confirmed successfully. Your account is ready.';}else{$('authMessage').textContent='Your email has been confirmed. Please sign in to continue.';}}if(params.get('return')==='checkout')$('authMessage').textContent='Sign in or create an account to continue checkout. After signing in, return to your bag and submit your order.';
})();


const measurementSets={
 Suit:[['Neck circumference','neck','Wrap tape around the base of the neck; leave room for one finger.'],['Shoulder width','shoulders','Measure straight across the back from the edge of one shoulder to the other.'],['Chest circumference','chest','Wrap tape around the fullest part of the chest, under the arms; keep it level.'],['Natural waist','waist','Measure around the natural waistline, usually just above the navel.'],['Seat / hip circumference','hips','Measure around the fullest part of the seat and hips.'],['Jacket length','jacket_length','Measure from the base of the back of the neck down to the desired jacket hem.'],['Sleeve length','sleeve','Measure from the shoulder edge, over a slightly bent elbow, to the wrist bone.'],['Bicep circumference','bicep','Measure around the fullest part of the upper arm with the arm relaxed.'],['Wrist circumference','wrist','Measure around the wrist bone.'],['Trouser waist','trouser_waist','Measure where you intend the trousers to sit.'],['Trouser inseam','inseam','Measure from the crotch seam down the inside leg to the desired hem.'],['Trouser outseam','outseam','Measure from the top of the waistband down the outside leg to the hem.'],['Thigh circumference','thigh','Measure around the fullest part of the upper thigh.']],
 Blazer:[['Neck circumference','neck','Around the base of the neck; leave room for one finger.'],['Shoulder width','shoulders','Across the back from shoulder edge to shoulder edge.'],['Chest circumference','chest','Around the fullest chest, under the arms, tape level.'],['Natural waist','waist','Around the natural waistline, just above the navel.'],['Jacket length','jacket_length','From the base of the back of the neck to the desired hem.'],['Sleeve length','sleeve','From shoulder edge over a slightly bent elbow to wrist bone.'],['Bicep circumference','bicep','Around the fullest upper arm, relaxed.'],['Wrist circumference','wrist','Around the wrist bone.']],
 Shirt:[['Neck circumference','neck','Around the base of the neck; allow one finger of ease.'],['Shoulder width','shoulders','Across the back from shoulder edge to shoulder edge.'],['Chest circumference','chest','Around the fullest chest, under the arms, tape level.'],['Waist circumference','waist','Around the natural waistline.'],['Shirt length','shirt_length','From the highest shoulder point beside the neck down to the desired shirt hem.'],['Sleeve length','sleeve','From shoulder edge to wrist bone, arm slightly bent.'],['Bicep circumference','bicep','Around the fullest upper arm.'],['Wrist circumference','wrist','Around the wrist bone.']],
 Dress:[['Bust circumference','bust','Around the fullest part of the bust; keep tape level.'],['Under-bust circumference','under_bust','Around the ribcage directly beneath the bust.'],['Natural waist','waist','Around the narrowest part of the torso, usually above the navel.'],['Hip circumference','hips','Around the fullest part of the hips and seat.'],['Shoulder width','shoulders','Across the back from shoulder edge to shoulder edge.'],['Shoulder to bust point','shoulder_bust','From the shoulder point beside the neck down to the bust apex.'],['Shoulder to waist','shoulder_waist','From the shoulder point beside the neck down to the natural waist.'],['Sleeve length','sleeve','From shoulder edge to the desired sleeve end.'],['Dress length','dress_length','From the shoulder point beside the neck down to the desired hem.']],
 'Clergy wear':[['Neck circumference','neck','Around the base of the neck; allow one finger of ease.'],['Shoulder width','shoulders','Across the back from shoulder edge to shoulder edge.'],['Chest circumference','chest','Around the fullest chest, under the arms.'],['Natural waist','waist','Around the natural waistline.'],['Hip circumference','hips','Around the fullest part of the hips/seat.'],['Sleeve length','sleeve','From shoulder edge over a slightly bent elbow to wrist bone.'],['Garment length','garment_length','From the base of the back of the neck to the required hem.']],
 'Traditional wear':[['Shoulder width','shoulders','Across the back from shoulder edge to shoulder edge.'],['Chest circumference','chest','Around the fullest chest, under the arms.'],['Natural waist','waist','Around the natural waistline.'],['Hip circumference','hips','Around the fullest part of the hips/seat.'],['Sleeve length','sleeve','From shoulder edge to the desired sleeve end.'],['Garment length','garment_length','From the shoulder or base of neck to the required hem.']],
 Other:[['Shoulder width','shoulders','Across the back from shoulder edge to shoulder edge.'],['Chest circumference','chest','Around the fullest chest, under the arms.'],['Waist circumference','waist','Around the natural waistline.'],['Hip circumference','hips','Around the fullest part of the hips/seat.'],['Sleeve length','sleeve','From shoulder edge to the desired sleeve end.'],['Garment length','garment_length','From the shoulder or base of neck to the required hem.']]
};
function renderMeasurementFields(values={}){const wrap=$('measurementFields');if(!wrap)return;const garment=$('tailorGarment')?.value||'',fields=measurementSets[garment]||measurementSets.Other;wrap.innerHTML=fields.map(([label,key,help])=>'<label class="measurement-field"><strong>'+label+'</strong><small>'+help+'</small><input inputmode="decimal" type="number" min="0" step="0.1" id="measure-'+key+'" placeholder="Enter '+($('measurementUnit')?.value||'cm')+'"></label>').join('');$('measurementHelpNote').textContent=(garment?'For '+garment+': ':'General guide shown below. Choose a garment above for its exact measurement list. ')+ 'Use a soft tape and keep it level. Enter each number in '+($('measurementUnit')?.value||'cm')+'. Do not pull the tape tight. Leave unsure fields blank and request tailor assistance.';Object.entries(values).forEach(([key,value])=>{const el=$('measure-'+key);if(el)el.value=value;});}
function collectMeasurementValues(){const unit=$('measurementUnit')?.value||'cm',fields=measurementSets[$('tailorGarment')?.value]||[];const lines=fields.map(([label,key])=>{const el=$('measure-'+key);return el&&el.value.trim()?label+': '+el.value.trim()+' '+unit:''}).filter(Boolean);if($('needMeasurementHelp')?.checked)lines.push('Customer requests tailor assistance with measurements.');const extra=$('measurementOtherNotes')?.value.trim();if(extra)lines.push('Additional notes: '+extra);return lines.join('\n');}
function loadMeasurementValues(raw){renderMeasurementFields();const values={},remaining=[];String(raw||'').split(/\n/).forEach(line=>{const m=line.match(/^([^:]+):\s*([0-9.]+)\s*(cm|in)?$/i);if(!m){if(line.trim()&&!/requests tailor assistance/i.test(line))remaining.push(line);return;}const field=(measurementSets[$('tailorGarment').value]||[]).find(([label])=>label.toLowerCase()===m[1].toLowerCase());if(field){values[field[1]]=m[2];if(m[3])$('measurementUnit').value=m[3].toLowerCase();}else remaining.push(line);});renderMeasurementFields(values);if($('measurementOtherNotes'))$('measurementOtherNotes').value=remaining.join('\n');if(/requests tailor assistance/i.test(raw))$('needMeasurementHelp').checked=true;}
$('tailorGarment')?.addEventListener('change',()=>{const values={};Object.values(measurementSets).flat().forEach(([,key])=>{const el=$('measure-'+key);if(el&&el.value)values[key]=el.value;});renderMeasurementFields(values);});
$('measurementUnit')?.addEventListener('change',()=>{const values={};Object.values(measurementSets).flat().forEach(([,key])=>{const el=$('measure-'+key);if(el&&el.value)values[key]=el.value;});renderMeasurementFields(values);});
renderMeasurementFields();

const statusText={delivered:'Delivered',submitted:'Submitted',under_review:'Under review',awaiting_measurements:'Awaiting measurements',quoted:'Quoted',approved:'Approved',deposit_pending:'Deposit pending',in_progress:'In progress',ready:'Ready',completed:'Completed',declined:'Declined'};
let editingTailoringId=null, existingReferenceImage='', removeExistingImage=false;
function resetTailoringEditor(){editingTailoringId=null;existingReferenceImage='';removeExistingImage=false;$('tailoringForm').reset();$('tailorTerms').required=true;$('tailorTerms').closest('.terms-check')?.classList.remove('hidden');if($('tailorDeliveryAddress'))$('tailorDeliveryAddress').value=formatCustomerDeliveryAddress();renderMeasurementFields();$('tailorSubmit').textContent='Submit tailoring request';$('tailorCancelEdit')?.classList.add('hidden');$('tailorRemoveImage')?.classList.add('hidden');$('tailorImageStatus').textContent='';}
window.cancelTailoringEdit=()=>{resetTailoringEditor();$('tailorMessage').textContent='Editing cancelled.';};
window.editTailoringRequest=async id=>{
 const db=supa();if(!db)return;$('tailorMessage').textContent='Loading request…';
 try{const {data:r,error}=await db.from('tailoring_requests').select('*').eq('id',id).single();if(error)throw error;
 if(!['submitted','under_review','awaiting_measurements'].includes(r.status))throw new Error('This request has progressed too far for online editing. Please contact the store.');
 editingTailoringId=r.id;existingReferenceImage=r.reference_image_url||'';removeExistingImage=false;$('tailorTerms').required=false;$('tailorTerms').closest('.terms-check')?.classList.add('hidden');
 $('tailorGarment').value=r.garment_type||'';$('tailorCountry').value=r.country||'Kenya';$('tailorFabric').value=r.fabric||'';$('tailorColour').value=r.colour||'';$('tailorDate').value=r.desired_completion_date||'';$('tailorStyle').value=r.style_preferences||'';loadMeasurementValues(r.measurements||'');$('tailorNotes').value=r.special_instructions||'';$('tailorCustomerName').value=r.customer_name||'';$('tailorCustomerPhone').value=r.customer_phone||'';ensureCustomerTailoringAddressField();if($('tailorDeliveryAddress'))$('tailorDeliveryAddress').value=r.delivery_address||formatCustomerDeliveryAddress();$('tailorImage').value='';
 $('tailorImageStatus').textContent=existingReferenceImage?'A private reference image is attached. You can keep it, replace it, or remove it.':'No reference image attached.';
 $('tailorSubmit').textContent='Save corrections';$('tailorCancelEdit').classList.remove('hidden');$('tailorRemoveImage').classList.toggle('hidden',!existingReferenceImage);$('tailorMessage').textContent='Editing '+r.reference_code+'. Your reference number will stay the same.';$('tailoringForm').scrollIntoView({behavior:'smooth',block:'start'});
 }catch(e){$('tailorMessage').textContent='Could not open request: '+e.message;}
};
window.removeTailoringImage=()=>{if(!editingTailoringId||!existingReferenceImage)return;removeExistingImage=true;$('tailorImageStatus').textContent='The existing private image will be removed when you save corrections.';$('tailorRemoveImage').classList.add('hidden');};
async function loadTailoring(db=supa()){
 if(!db)return;const box=$('tailoringList'),archivedBox=$('archivedTailoringList');if(!box)return;
 const data=[];const batchSize=500;
 for(let from=0;;from+=batchSize){const {data:batch,error}=await db.from('tailoring_requests').select('id,reference_code,customer_name,garment_type,country,fabric,colour,desired_completion_date,status,deposit_status,deposit_percent,balance_percent,quoted_amount_kes,created_at,admin_note,customer_updated_at,reference_image_url,customer_message,customer_message_sent_at,customer_archived_at').order('created_at',{ascending:false}).range(from,from+batchSize-1);if(error){box.textContent='Could not load tailoring requests: '+error.message;return;}data.push(...(batch||[]));if(!batch||batch.length<batchSize)break;}
 const card=r=>{const quote=r.quoted_amount_kes===null||r.quoted_amount_kes===undefined?null:Number(r.quoted_amount_kes),depositRate=Number(r.deposit_percent??30),balanceRate=Number(r.balance_percent??70),quoteBlock=quote===null?'':'<div class="tailoring-quote"><b>Agreed tailoring quotation</b><div class="tailoring-quote-total">'+money(quote)+'</div><div class="tailoring-quote-breakdown"><span>Deposit ('+depositRate+'%) <strong>'+money(quote*depositRate/100)+'</strong></span><span>Balance ('+balanceRate+'%) <strong>'+money(quote*balanceRate/100)+'</strong></span></div><small>Amounts are displayed in your selected currency for reference. P&Q records the agreed quotation and payment amount in KES; please follow the team’s payment instructions.</small><button class="tailoring-quote-print" type="button" onclick="printTailoringQuotation(\''+r.id+'\')">Print / Save quotation</button></div>';return '<article class="account-order" data-tailoring-search="'+escapeHtml([r.reference_code,r.garment_type,r.country,r.fabric,r.colour,r.status,r.deposit_status].join(' '))+'"><b>'+escapeHtml(r.reference_code)+' · '+escapeHtml(r.garment_type)+'</b><p class="muted">'+escapeHtml(r.country)+' · '+(statusText[r.status]||escapeHtml(r.status))+' · Deposit: '+escapeHtml(r.deposit_status)+' (30% / balance 70%)</p>'+quoteBlock+customerTailoringProgress(r.status)+(r.customer_updated_at?'<p class="muted">You corrected this request on '+new Date(r.customer_updated_at).toLocaleString()+'.</p>':'')+(r.reference_image_url?'<p class="muted">Private reference image attached.</p>':'')+(r.admin_note?'<p class="muted">Store note: '+escapeHtml(r.admin_note)+'</p>':'')+(r.customer_message_sent_at&&r.customer_message?'<div class="customer-coordination"><b>Message from the P&Q team</b><p>'+escapeHtml(r.customer_message)+'</p><small>Sent '+new Date(r.customer_message_sent_at).toLocaleString()+'</small></div>':'')+customerWhatsAppButton($('tailorCustomerName')?.value||'Customer',r.reference_code,'Tailoring reference')+(['completed'].includes(r.status)?renderTailoringReviewForRequest(r.id):'')+(r.customer_archived_at?'<p class="muted">Archived '+new Date(r.customer_archived_at).toLocaleString()+'. This record remains available for your reference.</p><button class="btn" type="button" onclick="restoreTailoringRequestOwn(\''+r.id+'\')">Restore request</button>':(['completed','delivered'].includes(r.status)?'<button class="btn archive-action" type="button" onclick="archiveTailoringRequest(\''+r.id+'\')">Archive completed request</button>':''))+(['submitted','under_review','awaiting_measurements'].includes(r.status)&&!r.customer_archived_at?'<button class="btn" type="button" onclick="editTailoringRequest(\''+r.id+'\')">Edit request</button>':'')+'</article>';}
 window.customerTailoringCache=data;updateCustomerOverview(window.customerOrdersCache||[],data);const active=data.filter(r=>!r.customer_archived_at),archived=data.filter(r=>r.customer_archived_at);
 box.innerHTML=active.length?active.map(card).join(''):'No active tailoring requests yet.';
 if(archivedBox)archivedBox.innerHTML=archived.length?archived.map(card).join(''):'No archived requests yet.';
 const setCount=(id,value)=>{const el=$(id);if(el)el.textContent=' ('+value+')';};
 setCount('customerActiveOrderTabCount',(window.customerOrdersCache||[]).filter(o=>!o.archived_at).length);setCount('customerArchivedOrderTabCount',(window.customerOrdersCache||[]).filter(o=>!!o.archived_at).length);
 setCount('customerActiveTailoringTabCount',active.length);setCount('customerArchivedTailoringTabCount',archived.length);
 $('customerTailoringSearch')?.dispatchEvent(new Event('input'));$('customerArchivedTailoringSearch')?.dispatchEvent(new Event('input'));
}
window.printTailoringQuotation=id=>{const r=(window.customerTailoringCache||[]).find(item=>String(item.id)===String(id));if(!r||r.quoted_amount_kes===null||r.quoted_amount_kes===undefined){alert('This request does not have an agreed quotation yet.');return;}const quote=Number(r.quoted_amount_kes),depositRate=Number(r.deposit_percent??30),balanceRate=Number(r.balance_percent??70),deposit=quote*depositRate/100,balance=quote*balanceRate/100;const safe=escapeHtml;const date=value=>value?new Date(value).toLocaleDateString('en-KE',{year:'numeric',month:'long',day:'numeric'}):'—';const popup=window.open('','_blank','width=900,height=750');if(!popup){alert('Please allow pop-ups for this site to print or save your quotation.');return;}const documentHtml='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P&Q Tailoring Quotation - '+safe(r.reference_code)+'</title><style>*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#172b43;margin:0;background:#f3f6fa}.sheet{max-width:800px;margin:32px auto;padding:42px;background:#fff;border:1px solid #d8e1eb}.brand{background:#142b4a;color:#fff;padding:25px 28px;border-bottom:5px solid #76243d}.brand h1{margin:0 0 6px;font-family:Georgia,serif;font-size:27px}.brand p{margin:0;color:#e7edf5;font-size:12px;letter-spacing:.06em}.meta{display:flex;justify-content:space-between;gap:20px;margin:28px 0}.meta h2{margin:0 0 8px;color:#76243d;font-size:22px}.muted{color:#64748b;font-size:12px;line-height:1.6}.details{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:20px 0}.detail{padding:13px;background:#f5f8fc;border:1px solid #e0e8f0;border-radius:7px}.detail span{display:block;color:#64748b;font-size:10px;text-transform:uppercase;letter-spacing:.06em;margin-bottom:5px}.detail strong{font-size:13px}.total{margin:24px 0;padding:22px;background:#f8f3f5;border-left:5px solid #76243d}.total span{display:block;color:#64748b;font-size:11px;text-transform:uppercase;letter-spacing:.07em}.total strong{display:block;margin-top:7px;color:#76243d;font-size:30px}.breakdown{width:100%;border-collapse:collapse;margin:18px 0}.breakdown th,.breakdown td{padding:14px;border-bottom:1px solid #e0e8f0;text-align:left}.breakdown th{background:#f5f8fc;color:#294967;font-size:11px}.breakdown td:last-child{text-align:right;font-weight:700}.note{margin-top:26px;padding:16px;background:#f5f8fc;border-radius:7px;font-size:12px;line-height:1.7}.footer{margin-top:34px;padding-top:16px;border-top:1px solid #d8e1eb;color:#64748b;font-size:11px;line-height:1.7}.actions{text-align:right;margin:0 auto 20px;max-width:800px}.actions button{background:#76243d;color:#fff;border:0;border-radius:6px;padding:11px 18px;font-weight:700;cursor:pointer}@media(max-width:600px){.sheet{margin:0;padding:20px}.meta{display:block}.details{grid-template-columns:1fr}.actions{padding:12px}}@media print{body{background:#fff}.sheet{margin:0 auto;border:0;padding:24px;max-width:none}.actions{display:none}@page{size:A4;margin:12mm}}</style></head><body><div class="actions"><button onclick="window.print()">Print / Save as PDF</button></div><main class="sheet"><header class="brand"><h1>OUTFITS WITH PEREZ &amp; QHASUKHU</h1><p>TAILORING • STYLE • CRAFT</p></header><section class="meta"><div><h2>Tailoring quotation</h2><div class="muted">A summary of your agreed custom tailoring price</div></div><div class="muted"><strong>Reference:</strong> '+safe(r.reference_code)+'<br><strong>Issued:</strong> '+date(new Date().toISOString())+'</div></section><section class="details"><div class="detail"><span>Customer</span><strong>'+safe(r.customer_name||'Customer')+'</strong></div><div class="detail"><span>Garment</span><strong>'+safe(r.garment_type||'Custom tailoring')+'</strong></div><div class="detail"><span>Country</span><strong>'+safe(r.country||'—')+'</strong></div><div class="detail"><span>Request date</span><strong>'+date(r.created_at)+'</strong></div><div class="detail"><span>Fabric preference</span><strong>'+safe(r.fabric||'Not specified')+'</strong></div><div class="detail"><span>Preferred colour</span><strong>'+safe(r.colour||'Not specified')+'</strong></div><div class="detail"><span>Desired completion</span><strong>'+date(r.desired_completion_date)+'</strong></div><div class="detail"><span>Request status</span><strong>'+safe((statusText[r.status]||r.status||'').replaceAll('_',' '))+'</strong></div></section><section class="total"><span>Agreed quotation total</span><strong>'+money(quote)+'</strong></section><table class="breakdown"><thead><tr><th>Payment stage</th><th>Rate</th><th>Displayed amount</th></tr></thead><tbody><tr><td>Deposit</td><td>'+depositRate+'%</td><td>'+money(deposit)+'</td></tr><tr><td>Remaining balance</td><td>'+balanceRate+'%</td><td>'+money(balance)+'</td></tr><tr><th>Total agreed price</th><th>100%</th><th>'+money(quote)+'</th></tr></tbody></table><div class="note"><strong>Payment note</strong><br>The figures are displayed in your selected currency for reference. The agreed quotation and amount payable remain recorded in KES. Please follow the payment instructions provided directly by the P&amp;Q team. This document is a quotation summary, not a payment receipt.</div><footer class="footer"><strong>Outfits with Perez &amp; Qhasukhu</strong><br>For assistance, contact us on 0799281744 or 0721 292981.<br>Thank you for choosing P&amp;Q.</footer></main></body></html>';popup.document.open();popup.document.write(documentHtml);popup.document.close();popup.focus();popup.print();};
window.archiveTailoringRequest=async id=>{if(!confirm('Archive this completed or delivered request? It will remain saved and visible in your archived list.'))return;try{const {error}=await supa().rpc('archive_own_delivered_tailoring_request',{p_request_id:id});if(error)throw error;await loadTailoring();$('tailorMessage').textContent='Delivered request archived. Your record has not been deleted.';}catch(e){$('tailorMessage').textContent='Could not archive request: '+e.message}};

$('tailoringForm')?.addEventListener('submit',async e=>{
 e.preventDefault();const db=supa(),btn=$('tailorSubmit'),msg=$('tailorMessage');if(!db){msg.textContent='Store connection unavailable.';return;}btn.disabled=true;msg.textContent=editingTailoringId?'Saving corrections…':'Submitting…';let uploadedPath='';
 try{
  if(!editingTailoringId&&!$('tailorTerms').checked)throw new Error('Please accept the Terms & Policies before submitting.');const file=$('tailorImage').files[0];let imageUrl=editingTailoringId?(removeExistingImage?'':existingReferenceImage):'';
  if(file){if(file.size>6*1024*1024)throw new Error('Please use an image smaller than 6 MB.');if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Use a JPG, PNG or WebP image.');
   const {data:{session}}=await db.auth.getSession();if(!session)throw new Error('Please sign in again.');const ext=file.type==='image/jpeg'?'jpg':file.type.split('/')[1];uploadedPath=session.user.id+'/'+crypto.randomUUID()+'.'+ext;
   const {error}=await db.storage.from('tailoring-references').upload(uploadedPath,file,{contentType:file.type,upsert:false});if(error)throw error;imageUrl=uploadedPath;
  }
  const fields={p_garment_type:$('tailorGarment').value,p_fabric:$('tailorFabric').value.trim(),p_colour:$('tailorColour').value.trim(),p_style_preferences:$('tailorStyle').value.trim(),p_measurements:collectMeasurementValues(),p_reference_image_url:imageUrl,p_special_instructions:$('tailorNotes').value.trim(),p_desired_completion_date:$('tailorDate').value||null,p_country:$('tailorCountry').value};
  if(editingTailoringId){
   const {data,error}=await db.rpc('update_customer_tailoring_request_with_address',{p_request_id:editingTailoringId,...fields,p_customer_name:$('tailorCustomerName').value.trim(),p_customer_phone:$('tailorCustomerPhone').value.trim(),p_delivery_address:customerDeliveryAddressText()});if(error)throw error;
   const oldPath=data?.old_reference_image_url;if(oldPath&&oldPath!==imageUrl){const {error:removeError}=await db.storage.from('tailoring-references').remove([oldPath]);if(removeError)msg.textContent='Corrections saved, but the old private image could not be removed. Please contact the store.';}
   if(!msg.textContent.startsWith('Corrections saved'))msg.textContent='Corrections saved for '+data.reference_code+'. Your original request and reference number are unchanged.';
   resetTailoringEditor();
  }else{
   const {data,error}=await db.rpc('submit_tailoring_request_with_contact_and_address',{...fields,p_customer_name:$('tailorCustomerName').value.trim(),p_customer_phone:$('tailorCustomerPhone').value.trim(),p_delivery_address:customerDeliveryAddressText(),p_terms_accepted:$('tailorTerms').checked});if(error)throw error;
   const ref=data.reference_code;const waText='Hello Outfits with Perez & Qhasukhu. I have submitted a custom tailoring request. Reference: '+ref+'. Customer: '+$('tailorCustomerName').value.trim()+'. Phone: '+$('tailorCustomerPhone').value.trim()+'. Garment: '+$('tailorGarment').value+'. Country: '+$('tailorCountry').value+'. Please guide me on the next steps.';
   msg.innerHTML='Request submitted. Your reference is <strong>'+escapeHtml(ref)+'</strong>. The team will review it before confirming price, timing or deposit. <a href="https://wa.me/254799281744?text='+encodeURIComponent(waText)+'" target="_blank" rel="noopener">Continue on WhatsApp</a>';$('tailoringForm').reset();
  }
  await loadTailoring(db);
 }catch(err){if(uploadedPath)await db.storage.from('tailoring-references').remove([uploadedPath]);msg.textContent='Could not save request: '+err.message;}finally{btn.disabled=false;}
});
window.archiveOwnOrder=async id=>{if(!confirm('Archive this delivered or cancelled order? It will remain saved and can be restored.'))return;try{const {error}=await supa().rpc('archive_own_order',{p_order_id:id});if(error)throw error;await loadAccount();}catch(e){$('ordersMessage').textContent='Could not archive order: '+e.message}};
window.restoreOwnOrder=async id=>{try{const {error}=await supa().rpc('restore_own_order',{p_order_id:id});if(error)throw error;await loadAccount();}catch(e){$('ordersMessage').textContent='Could not restore order: '+e.message}};
window.restoreTailoringRequestOwn=async id=>{try{const {error}=await supa().rpc('restore_own_archived_tailoring_request',{p_request_id:id});if(error)throw error;await loadTailoring();}catch(e){$('tailorMessage').textContent='Could not restore request: '+e.message}};
window.deleteOwnApprovedOrder=async id=>{if(!confirm('Permanently delete this order? This cannot be undone. P&Q will retain a limited cancellation audit record, but the order and its items will be removed from your account.'))return;try{const {error}=await supa().rpc('delete_own_approved_cancelled_order',{p_order_id:id});if(error)throw error;await loadAccount();$('ordersMessage').textContent='The approved cancelled order was permanently deleted.';}catch(e){$('ordersMessage').textContent='Could not delete order: '+e.message}};
window.requestCancellation=async id=>{const reason=prompt('Why would you like to cancel this order?');if(reason===null)return;try{const {error}=await supa().rpc('request_order_cancellation',{p_order_id:id,p_reason:reason});if(error)throw error;await loadAccount();}catch(e){alert(e.message)}};
window.withdrawCancellation=async id=>{try{const {error}=await supa().rpc('withdraw_order_cancellation',{p_order_id:id});if(error)throw error;await loadAccount();}catch(e){alert(e.message)}};
window.submitReview=async id=>{const box=$('review-'+id),button=box?.parentElement?.querySelector('button'),rating=Number($('rating-'+id)?.value),review=box?.value.trim()||'';try{if(!supa())throw new Error('Store connection is unavailable.');if(review.length<5||review.length>1200)throw new Error('Please write between 5 and 1,200 characters.');if(!Number.isInteger(rating)||rating<1||rating>5)throw new Error('Choose a rating from 1 to 5 stars.');if(button)button.disabled=true;const {error}=await supa().rpc('submit_verified_product_review',{p_order_item_id:id,p_rating:rating,p_review_text:review});if(error)throw error;await refreshCustomerReviewStatuses();const form=box.closest('.review-form');form.innerHTML=reviewStatusMarkup(window.customerReviewStatuses?.['product:'+id]||{review_type:'product',subject:'Purchased product',rating,review_text:review,is_approved:false,created_at:new Date().toISOString()});}catch(e){const form=box?.closest('.review-form');let note=form?.querySelector('.review-feedback');if(!note&&form){note=document.createElement('p');note.className='review-feedback';form.append(note);}if(note)note.textContent='Review not submitted: '+e.message;else alert(e.message);if(button)button.disabled=false;}};
window.addEventListener('pq:currency-rates-updated',()=>{if(typeof loadAccount==='function')loadAccount().catch(console.error);});
window.submitTailoringReview=async id=>{const box=$('tailoring-review-'+id),form=box?.closest('.review-form'),button=form?.querySelector('button'),rating=Number($('tailoring-rating-'+id)?.value),review=box?.value.trim()||'';try{if(!supa())throw new Error('Store connection is unavailable.');if(review.length<5||review.length>1200)throw new Error('Please write between 5 and 1,200 characters.');if(!Number.isInteger(rating)||rating<1||rating>5)throw new Error('Choose a rating from 1 to 5 stars.');if(button)button.disabled=true;const {error}=await supa().rpc('submit_verified_tailoring_review',{p_tailoring_request_id:id,p_rating:rating,p_review_text:review});if(error)throw error;await refreshCustomerReviewStatuses();form.innerHTML=reviewStatusMarkup(window.customerReviewStatuses?.['tailoring:'+id]||{review_type:'tailoring',subject:'Custom tailoring',rating,review_text:review,is_approved:false,created_at:new Date().toISOString()});}catch(e){let note=form?.querySelector('.review-feedback');if(!note&&form){note=document.createElement('p');note.className='review-feedback';form.append(note);}if(note)note.textContent='Review not submitted: '+e.message;if(button)button.disabled=false;}};
