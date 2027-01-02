// Tee Line : le numéro d'une carte (1er janv. 2027, demande de francois). Chaque partie garde celui de la carte sur laquelle elle a été jouée (parties.carte) :
// une carte corrigée plus tard ne la rend plus incompréhensible. C'est le numéro que git donne au fichier (ses 12 premiers signes), calculé sur ce que le téléphone
// a vraiment lu : « git cat-file -p <numéro> », dans le dépôt, rend cette carte-là, même des années après. Rien d'autre à ranger ni à tenir à jour.
// SHA-1 écrit ici : celui du navigateur n'existe que sur une adresse sûre, et celle de l'app iPhone n'en est pas une à coup sûr.
export function numeroCarte(octets){
  const tete=new TextEncoder().encode(`blob ${octets.length}\0`),n=tete.length+octets.length,m=new Uint8Array((n+9+63>>6)*64);
  m.set(tete);m.set(octets,tete.length);m[n]=128;
  const v=new DataView(m.buffer),w=new Int32Array(80);v.setUint32(m.length-8,Math.floor(n/2**29));v.setUint32(m.length-4,n*8>>>0);
  let a0=0x67452301,b0=0xefcdab89|0,c0=0x98badcfe|0,d0=0x10325476,e0=0xc3d2e1f0|0;
  for(let p=0;p<m.length;p+=64){
    for(let i=0;i<16;i++)w[i]=v.getInt32(p+i*4);
    for(let i=16;i<80;i++){const x=w[i-3]^w[i-8]^w[i-14]^w[i-16];w[i]=x<<1|x>>>31;}
    let a=a0,b=b0,c=c0,d=d0,e=e0;
    for(let i=0;i<80;i++){
      const f=i<20?(b&c|~b&d)+0x5a827999:i<40?(b^c^d)+0x6ed9eba1:i<60?(b&c|b&d|c&d)+0x8f1bbcdc:(b^c^d)+0xca62c1d6,t=(a<<5|a>>>27)+f+e+w[i]|0;
      e=d;d=c;c=b<<30|b>>>2;b=a;a=t;}
    a0=a0+a|0;b0=b0+b|0;c0=c0+c|0;d0=d0+d|0;e0=e0+e|0;}
  return [a0,b0].map(x=>(x>>>0).toString(16).padStart(8,'0')).join('').slice(0,12);
}
