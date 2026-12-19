import struct,sys,math
d=open(sys.argv[1],'rb').read(); o=0; print(len(d),'octets')
while o<len(d):
    assert d[o:o+4]==b'TLW1',d[o:o+8]; o+=4
    n,unix,tp,pic,na,nm=struct.unpack_from('<IddfII',d,o); o+=struct.calcsize('<IddfII')
    A=[struct.unpack_from('<dfff',d,o+i*20) for i in range(na)]; o+=na*20
    M=[struct.unpack_from('<d9f',d,o+i*44) for i in range(nm)]; o+=nm*44
    g=[math.sqrt(x*x+y*y+z*z) for t,x,y,z in A]
    rot=[math.sqrt(m[4]**2+m[5]**2+m[6]**2) for m in M]
    dur=A[-1][0]-A[0][0]; 
    print(f"cand {n}: pic {pic:.1f} g, nA={na} ({na/dur:.0f} Hz sur {dur:.2f}s), nM={nm} ({nm/(M[-1][0]-M[0][0]):.0f} Hz), max g {max(g):.1f}, rot max {max(rot):.1f} rad/s ({max(rot)*57.3:.0f} deg/s), temps >3g: {sum(1 for x in g if x>3)/na*dur*1000:.0f} ms")
