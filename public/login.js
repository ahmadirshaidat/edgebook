'use strict';
document.querySelector('#login-form').addEventListener('submit',async event=>{
 event.preventDefault();const form=event.currentTarget,button=form.querySelector('button'),status=document.querySelector('#login-status');button.disabled=true;status.textContent='Checking…';
 try{const response=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:form.elements.password.value})});const data=await response.json();if(!response.ok)throw Error(data.error);form.reset();location.replace('/');}catch(error){status.textContent=error.message||'Sign-in failed. Try again.';}finally{button.disabled=false;}
});
