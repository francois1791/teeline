
P='ios/App/App/public/index.html';s=open(P,encoding='utf-8').read();i=s.rindex('</body>')
J="""<script type="module">setTimeout(async()=>{try{localStorage.setItem('tee.profil',JSON.stringify({id:'x',pseudo:'Camille'}));const C=await import('./cartepartie.js'),P=[5,3,5,4,3,4,4,3,4,4,4,3,4,3,4,5,3,4],S=[4,4,6,5,2,4,4,3,5,5,5,3,6,3,5,6,2,4];
C.ouvrir(C.donnees({golf:'Le Phare',debut:'2026-12-18T09:00:00',fin:'2026-12-18T13:05:00',long:240,trous:P.map((p,i)=>({n:i+1,par:p,s:S[i]}))}),document.querySelector('.acctBtn'));}catch(e){document.body.append('CARTE RATEE '+e);}},6000)</script>"""
open(P,'w',encoding='utf-8').write(s[:i]+J+s[i:])
