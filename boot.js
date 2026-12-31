// Loads the program in the chosen language
(()=>{const show=()=>document.documentElement.classList.remove('wait'),load=(l,end)=>{if(!l.length)return end?.();const s=document.createElement('script');s.src=l[0];s.onload=()=>load(l.slice(1),end);s.onerror=()=>{show();if(l[0].includes('.en.'))load(['circuit.js','app.js'])};document.body.append(s)};
if(window.LANG!=='en')return load(['circuit.js','app.js']);
load(['body.en.js'],()=>{const t=document.createElement('template');t.innerHTML=EN.html;document.title=EN.title;document.getElementById('dlg').remove();document.getElementById('stage').replaceWith(t.content);show();load(['circuit.js','app.en.js'])})})();
