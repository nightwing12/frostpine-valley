"""Generated texture maps: skin painted in 3D space, eyes, hair and tiling fabrics."""
import bpy, os, numpy as np
def fft_noise(n,lo,hi,seed):
    r=np.random.default_rng(seed); f=np.fft.fft2(r.normal(size=(n,n))); k=np.hypot(*np.meshgrid(np.fft.fftfreq(n)*n,np.fft.fftfreq(n)*n)); f*=np.exp(-(k/hi)**2)*(1-np.exp(-(k/lo)**2)); x=np.real(np.fft.ifft2(f)); return x/x.std()
def normal(H,strength):
    dx=(np.roll(H,-1,1)-np.roll(H,1,1))*strength; dy=(np.roll(H,-1,0)-np.roll(H,1,0))*strength
    N=np.stack([-dx,-dy,np.ones_like(H)],2); N/=np.linalg.norm(N,axis=2)[...,None]; return N*.5+.5
def image(name,A,data=False,folder=None,fmt='PNG'):
    """A is row 0 = bottom, 0..1 display values."""
    h,w=A.shape[:2]; A=np.clip(A,0,1); A=np.repeat(A[...,None],3,2) if A.ndim==2 else A; al=A.shape[2]==4
    im=bpy.data.images.new(name,w,h,alpha=al,is_data=data); px=np.ones((h,w,4),np.float32); px[...,:A.shape[2]]=A; im.pixels.foreach_set(px.ravel()); im.update()
    os.makedirs(folder,exist_ok=True); im.filepath_raw=os.path.join(folder,name+('.png' if fmt=='PNG' else '.jpg')); im.file_format=fmt; im.save(quality=84); im.pack(); return im
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))

def fabrics():
    n=512; y,x=np.mgrid[0:n,0:n]/n; tau=2*np.pi; out={}
    weave=lambda c:np.where((np.floor(x*c)+np.floor(y*c))%2==0,np.abs(np.sin(tau*c*x/2)),np.abs(np.sin(tau*c*y/2)))
    grid=lambda c,w:np.maximum(S(1-w,1,np.abs(np.cos(np.pi*c*x))),S(1-w,1,np.abs(np.cos(np.pi*c*y))))
    crease=lambda lo,hi,q:1-np.clip(np.abs(fft_noise(n,lo,hi,q))*1.5,0,1); H=.10*weave(128)+.05*grid(32,.03)+.16*fft_noise(n,8,26,31)+.50*fft_noise(n,2,9,32); out['nylon']=(normal(H,1.0),.68+.045*fft_noise(n,2,30,2)-.05*crease(2,7,1)**2) # soft crumpled shell
    twill=np.abs(np.sin(np.pi*64*(x+y)))*.6+.3*np.abs(np.sin(np.pi*128*(x-y))); H=twill+.16*fft_noise(n,3,18,3); out['twill']=(normal(H,1.2),.78+.04*fft_noise(n,2,40,4))
    out['cordura']=(normal(weave(64)+.2*fft_noise(n,8,60,5),2.0),.72+.05*fft_noise(n,2,40,6))
    # Stockinette: columns of slanted, plump yarn loops.
    c,r=16,20; u=(x*c)%1; v=y*r; a=np.abs(u-.5)*2; loop=(v-a*.62)%1; leg=np.clip(np.sin(np.pi*np.clip(a,.02,1)),0,1)**.55; H=leg*(.42+.58*np.sin(np.pi*loop)**.6)+.05*np.sin(tau*(v*5+a*6)); H*=S(0,.10,a)*S(0,.12,1-a)*.6+.4
    out['knit']=(normal(H+.03*fft_noise(n,40,160,7),6.5),.90+0*H); knit=.58+.42*np.clip(H,0,1)
    f=fft_noise(n,14,120,8)*.6+fft_noise(n,5,24,9)*.5; out['fleece']=(normal(f,.8),.96+0*f); fleece=.86+.07*f
    h=fft_noise(n,20,110,10); out['rubber']=(normal(h,.25),.62+.05*fft_noise(n,2,25,11))
    return out,dict(knit=knit,fleece=fleece)

def hair(n=512):
    r=np.random.default_rng(12); x=r.normal(size=n); f=np.fft.rfft(x); k=np.arange(len(f)); fine=np.fft.irfft(f*np.exp(-(k/150)**2)*(1-np.exp(-(k/10)**2)),n); wide=np.fft.irfft(f*np.exp(-(k/16)**2)*(k>1),n)
    y=np.arange(n)/n; H=np.zeros((n,n)); W=np.zeros((n,n))
    for j in range(n):
        s=2*np.sin(2*np.pi*y[j])+1.4*np.sin(4*np.pi*y[j]+1); H[j]=np.interp((np.arange(n)+s)%n,np.arange(n),fine,period=n); W[j]=np.interp((np.arange(n)+s*2)%n,np.arange(n),wide,period=n)
    H/=H.std(); W/=W.std(); t=np.clip(.50+.13*H+.12*W,0,1)[...,None]
    dark=np.array([.44,.335,.235]); mid=np.array([.68,.555,.41]); lite=np.array([.85,.745,.585]); C=np.where(t<.5,dark+(mid-dark)*t*2,mid+(lite-mid)*(t*2-1)); return C,normal(H,.55)

def eye(path,iris):
    im=bpy.data.images.load(path); w,h=im.size; A=np.empty(w*h*4,np.float32); im.pixels.foreach_get(A); A=A.reshape(h,w,4)[...,:3]
    y,x=np.mgrid[0:h,0:w]
    for cx,cy in((722,h-305),(297,h-727)):
        d=np.hypot(x-cx,y-cy); L=A.max(2); t=np.clip(L*1.75,0,1)[...,None]; ring=S(118,92,d)[...,None]
        col=(np.array([.09,.13,.17])+(np.array(iris)-.05)*t*1.05)*(.22+.78*ring)+.07*S(75,40,d)[...,None]*np.array([.9,.75,.4])*t; pupil=S(41,35,d)[...,None]; col=col*(1-pupil)+.012*pupil
        m=S(120,112,d)[...,None]; A=A*(1-m)+col*m
        white=(1-m)*S(330,200,d)[...,None]; A=A*(1-white*.45)+np.array([.93,.92,.92])*white*.45
    bpy.data.images.remove(im); return A[::2,::2]

def raster(uv,tris,attr,n):
    """Interpolates per-corner attributes into UV space, with a dilated border."""
    out=np.zeros((n,n,attr.shape[-1])); hit=np.zeros((n,n),bool)
    for t,(q,a) in enumerate(zip(uv[tris]*n-.5,attr)):
        lo=np.maximum(np.floor(q.min(0)).astype(int),0); hi=np.minimum(np.ceil(q.max(0)).astype(int),n-1)
        if (hi<lo).any(): continue
        X,Y=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1)); (x0,y0),(x1,y1),(x2,y2)=q; D=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
        if abs(D)<1e-9: continue
        l0=((y1-y2)*(X-x2)+(x2-x1)*(Y-y2))/D; l1=((y2-y0)*(X-x2)+(x0-x2)*(Y-y2))/D; l2=1-l0-l1; m=(l0>-.02)&(l1>-.02)&(l2>-.02)
        out[Y[m],X[m]]=l0[m][:,None]*a[0]+l1[m][:,None]*a[1]+l2[m][:,None]*a[2]; hit[Y[m],X[m]]=True
    for _ in range(10):
        for ax,s in((0,1),(0,-1),(1,1),(1,-1)):
            new=np.roll(hit,s,ax)&~hit; out[new]=np.roll(out,s,ax)[new]; hit|=new
    return out,hit

def skin(P,hit,eyes,boy=False,lip=None):
    """P: texture-space positions. Paints fair, cold-flushed skin."""
    x,y,z=P[...,0],P[...,1],P[...,2]; n=len(x); ax=np.abs(x); g=lambda cx,cy,cz,rx,ry,rz:np.exp(-(((ax-cx)/rx)**2+((y-cy)/ry)**2+((z-cz)/rz)**2))
    C=np.ones((n,n,3))*np.array([.850,.665,.560]); red=np.array([.80,.40,.345]); mix=lambda C,c,w:C*(1-w[...,None])+np.array(c)*w[...,None]
    eyz=eyes[2]; front=S(-.02,-.07,y)
    C=mix(C,red,.40*g(.043,-.095,eyz-.034,.022,.05,.017)); C=mix(C,red,.40*g(0,-.135,eyz-.030,.012,.022,.011)); C=mix(C,red,.12*g(0,-.118,eyz-.077,.018,.03,.011)); C=mix(C,red,.36*S(.066,.076,ax)*S(.07,-.02,y)*S(eyz-.045,eyz-.02,z))
    C=mix(C,[.80,.58,.53],.10*g(eyes[0],-.10,eyz-.013,.015,.04,.006)); C=mix(C,[.72,.47,.42],.16*g(eyes[0],-.10,eyz,.0185,.03,.0085))
    w=fft_noise(n,4,26,20)*.010+fft_noise(n,40,200,21)*.007; C=C*(1+w[...,None]*np.array([.7,1.0,1.1]))
    fr=fft_noise(n,60,130,22); C=mix(C,[.72,.48,.34],.42*S(1.75,2.8,fr)*front*np.exp(-((z-eyz+.024)/.013)**2)*S(.058,.040,ax))
    if lip is not None: C=mix(C,[.735,.345,.325] if not boy else [.72,.40,.355],np.clip(lip,0,1)*.88)
    # Fine brow hairs follow an arch, thinner towards the temple.
    t=np.clip((ax-.0105)/.036,-.2,1.2); arch=eyz+.0185+.0050*np.sin(np.clip(t,0,1)*2.2)-.0022*t; width=.0036*(1-.62*np.clip(t,0,1))*(1.25 if boy else 1); d=(z-arch)/width; hairs=.55+.45*np.sin((ax*1900+(z-arch)*1500*(1-t)+fft_noise(n,20,90,23)*1.1))
    C=mix(C,[.33,.235,.17] if boy else [.56,.43,.31],np.exp(-d**2*1.3)*S(-.03,.10,t)*S(1.05,.85,t)*front*(.42+.36*hairs)*(.62 if boy else .50))
    # Lash line where the lids meet the eyeball.
    e=np.sqrt((ax-eyes[0])**2+(y-eyes[1])**2+(z-eyes[2])**2)-eyes[3]; C=mix(C,[.13,.075,.06],.80*S(.0013,.0004,e)*S(eyz-.002,eyz+.002,z)*front); C=mix(C,[.50,.30,.25],.30*S(.0014,.0005,e)*S(eyz+.002,eyz-.002,z)*front)
    return C
