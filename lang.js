// Language: #en or #th in the address, else the last choice, else Thai
(()=>{let l='';try{l=localStorage.getItem('dc-lab-lang')||''}catch{}const h=location.hash.slice(1);if(h==='en'||h==='th')l=h;window.LANG=l==='en'?'en':'th';
window.setLang=x=>{try{localStorage.setItem('dc-lab-lang',x)}catch{}location.hash=x;location.reload()};
if(LANG==='en'){document.documentElement.lang='en';document.documentElement.classList.add('wait')}})();
