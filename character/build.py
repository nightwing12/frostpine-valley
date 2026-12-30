"""Builds child.blend and assets/child.glb.  Run cloth.py first (see README)."""
import sys,os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import bpy,time,numpy as np,human,garments as G,textures as X,motion
from mathutils import Vector,Quaternion
from mathutils.bvhtree import BVHTree
T0=time.time(); say=lambda *a:print(f'[{time.time()-T0:5.1f}s]',*a,flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; R=np.random.default_rng(3); TEX=os.path.join(HERE,'textures')
h=human.load(human.GIRL); b=human.load(human.BOY); b.v=b.v+(h.joints['head____head']-b.joints['head____head']); b.joints={k:v+(h.joints['head____head']-b.joints['head____head']) for k,v in b.joints.items()}; body=[f for f,g in zip(h.faces,h.groups) if g=='body']; J=h.joints
for q in(h,b): human.relax_lids(q)
cloth={k:np.load(os.path.join(HERE,'cache',k+'.npz')) for k in('torso','sleeve','leg')}
mir=lambda P:P*np.array([-1.,1,1]); parts=[]

# ---- skeleton: every joint keeps world axes, which exports as identity rests ----
LAST=['L','R']; B={'hips':(None,(J['upperleg01.L____head']+J['upperleg01.R____head'])/2+[0,0,.012])}
B['spine']=('hips',J['spine04____head']); B['chest']=('spine',J['spine02____head']); B['neck']=('chest',J['neck01____head']); B['head']=('neck',J['head____head'])
for s in LAST:
    j=lambda n:J[f'{n}.{s}____head']
    B['clavicle'+s]=('chest',j('clavicle')); B['upperarm'+s]=('clavicle'+s,j('upperarm01')); B['forearm'+s]=('upperarm'+s,j('lowerarm01')); B['hand'+s]=('forearm'+s,j('wrist'))
    B['thigh'+s]=('hips',j('upperleg01')); B['shin'+s]=('thigh'+s,j('lowerleg01')); B['foot'+s]=('shin'+s,j('foot')); B['toe'+s]=('foot'+s,np.array([j('foot')[0],-.100,.012]))
def eyeball(hh,m):
    ev=human.eyes(hh)[0]; k=ev[ev[:,0]*m>0]; r=np.ptp(k[:,0])/2; return np.array([(k[:,0].max()+k[:,0].min())/2,k[:,1].min()+.0021+r,(k[:,2].max()+k[:,2].min())/2]),r
for s,m in(('L',1),('R',-1)): B['eye'+s]=('head',eyeball(h,m)[0])
B['pack']=('chest',np.array([0,.09,.93])); BR=[(.047,.036,1.118),(.066,.066,1.088),(.088,.096,1.045),(.104,.110,.98),(.111,.113,.92),(.113,.111,.865)]
for s,m in(('L',1),('R',-1)):
    prev='head'
    for i,k in enumerate((0,2,3,4)): n=f'braid{i}{s}'; B[n]=(prev,np.array(BR[k])*[m,1,1]); prev=n
NAMES=list(B); IX={n:i for i,n in enumerate(NAMES)}
def simple(n):
    s=n[-1] if n[-2]=='.' else ''; k=n[:-2] if s else n
    for a,c in(('upperarm','upperarm'),('shoulder','clavicle'),('lowerarm','forearm'),('wrist','hand'),('finger','hand'),('metacarpal','hand'),('clavicle','clavicle'),('upperleg','thigh'),('lowerleg','shin'),('foot','foot'),('toe','toe')):
        if k.startswith(a): return c+s
    if k in('root','spine05','pelvis'): return 'hips'
    if k in('spine04','spine03'): return 'spine'
    if k in('spine02','spine01','breast'): return 'chest'
    return 'neck' if k.startswith('neck') else 'head'
W=np.zeros((len(h.v),len(NAMES)))
for n,ws in h.weights.items():
    k=IX[simple(n)]
    for i,w in ws: W[i,k]+=w
W/=np.maximum(W.sum(1,keepdims=True),1e-9)

def transfer(P,allow,smooth=0,grid=None,closed=True):
    """Inverse-distance blend from the anatomical weights, then relaxed over the grid."""
    keep=[IX[a] for a in allow]; w=W[:,keep]; src=np.array([i for i in h.body if w[i].sum()>.6]); q=P.reshape(-1,3); out=np.zeros((len(q),len(NAMES)))
    for a in range(0,len(q),1500):
        d=((q[a:a+1500,None]-h.v[src][None])**2).sum(2); k=np.argpartition(d,14,1)[:,:14]; e=np.take_along_axis(d,k,1); g=1/(e+1e-5)**1.5; out[a:a+1500][:,keep]=np.einsum('ij,ijk->ik',g,w[src[k]])
    if grid:
        o=out.reshape(*grid,-1)
        for _ in range(smooth):
            o=(np.roll(o,1,1)+2*o+np.roll(o,-1,1))/4; o[1:-1]=(o[:-2]+2*o[1:-1]+o[2:])/4
        out=o.reshape(len(q),-1)
    return out/out.sum(1,keepdims=True)
def rigid(n,name): w=np.zeros((n,len(NAMES))); w[:,IX[name]]=1; return w

def normals(V,F):
    q=np.array([f if len(f)==4 else [*f,f[-1]] for f in F]); n=np.cross(V[q[:,2]]-V[q[:,0]],V[q[:,3]]-V[q[:,1]]); o=np.zeros_like(V)
    for c in range(4): np.add.at(o,q[:,c],n)
    return o/np.maximum(np.linalg.norm(o,axis=1)[:,None],1e-12)
def part(name,mat,V,F,uv,w,N=None,who='',occl=1.0,keys=None,cov=None):
    V=np.asarray(V,float).reshape(-1,3); parts.append(dict(name=name,mat=mat,V=V,F=F,uv=uv,w=w,N=normals(V,F) if N is None else N,who=who,occl=occl,keys=keys or {},cov=np.ones(len(V)) if cov is None else np.asarray(cov,float)))
def grid(name,mat,P,w,tile=(8,8),step=(1,1),who='',vv=None,flip=False,occl=1.0):
    """Adds a closed grid; uv is metric so weave density stays physical. Normals come from the full resolution."""
    nv,nu=P.shape[:2]; F=G.outward(P); n=normals(P.reshape(-1,3),F).reshape(P.shape); js=np.unique(np.r_[np.arange(0,nv,step[0]),nv-1]); iS=np.arange(0,nu,step[1]); m=len(iS)
    per=np.linalg.norm(P-np.roll(P,1,1),axis=2).sum(1).mean(); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P.mean(1),axis=0),axis=1))] if vv is None else vv
    if L[-1]<1e-4: L=np.arange(nv)*.004
    cu=max(1,round(per*tile[0])); wrap=np.r_[iS,0]; V=P[js][:,wrap]; N=n[js][:,wrap]; U=np.stack(np.broadcast_arrays((np.r_[iS,nu]/nu*cu)[None],(L[js]*tile[1])[:,None]),2)
    wg=w.reshape(nv,nu,-1)[js][:,wrap].reshape(-1,len(NAMES)); f=G.quads(len(js),m+1,False); a=F[0]; b0=G.quads(nv,nu)[0]
    if list(a)!=list(b0): f=[q[::-1] for q in f]
    part(name,mat,V.reshape(-1,3),f,U.reshape(-1,2),wg,N.reshape(-1,3),who,occl)
def box_uv(V,N,t):
    a=np.abs(N).argmax(1); return np.where((a==0)[:,None],V[:,[1,2]],np.where((a==1)[:,None],V[:,[0,2]],V[:,[0,1]]))*t

# ---- jacket ----
TOR=['hips','spine','chest','clavicleL','clavicleR','upperarmL','upperarmR','neck']; Tq=cloth['torso']['P']; r0=cloth['torso']['rows']
wt=transfer(Tq,['hips','spine','chest','clavicleL','clavicleR','neck'],16,Tq.shape[:2]); hem=np.clip((.66-Tq[...,2])/.10,0,1).reshape(-1)*.34
# The pack's straps squash the padding under them, on the body and over the shoulders.
def strap_path(m): return G.smooth_path([(.050*m,.100,.965),(.060*m,.070,1.02),(.066*m,.012,1.046),(.070*m,-.055,1.02),(.076*m,-.13,.95),(.086*m,-.15,.88),(.108*m,-.13,.80),(.150*m,-.05,.755),(.140*m,.05,.745),(.090*m,.115,.748)],70)
STRAPW=np.interp(np.linspace(0,1,70),[0,.12,.5,.62,1],[.030,.038,.036,.022,.020]); STRAPS={}
soft=Tq.copy()
for _ in range(26): soft=(np.roll(soft,1,1)+2*soft+np.roll(soft,-1,1))/4; soft[1:-1]=(soft[:-2]+2*soft[1:-1]+soft[2:])/4
stree=BVHTree.FromPolygons(np.concatenate([soft.reshape(-1,3),G.collar().reshape(-1,3)]).tolist(),G.outward(soft)+[[i+soft[...,0].size for i in q] for q in G.outward(G.collar())])
for m in(1,-1):
    p,n=G.on_surface(stree,strap_path(m),.0015); 
    for _ in range(8): p[1:-1]=(p[:-2]+2*p[1:-1]+p[2:])/4
    STRAPS[m]=(p,n)
def press(P,ms=(1,-1),deep=.0055):
    q=P.reshape(-1,3).copy()
    for m in ms:
        p,n=STRAPS[m]; d=((q[:,None]-p[None])**2).sum(2); k=d.argmin(1); r=q-p[k]; t=np.gradient(p,axis=0)[k]; t/=np.linalg.norm(t,axis=1)[:,None]; high=(r*n[k]).sum(1); flat=r-n[k]*high[:,None]; lat=np.linalg.norm(flat-t*(flat*t).sum(1)[:,None],axis=1); along=np.abs((flat*t).sum(1)); w=STRAPW[k]*.5
        f=np.clip(1-(lat-w-.001)/.016,0,1); f=f*f*(3-2*f)*(along<.012)*(np.abs(high)<.05); over=high+deep; q-=n[k]*(np.maximum(over,0)*f)[:,None]
    return q.reshape(P.shape)
Tq=press(Tq)
side=np.clip(Tq[...,0].reshape(-1)/.05,-1,1); front=np.clip(.6-Tq[...,1].reshape(-1)/.12*.5,.2,1); wt*=(1-hem*front)[:,None]; wt[:,IX['thighL']]+=hem*front*(.5+.5*side); wt[:,IX['thighR']]+=hem*front*(.5-.5*side)
grid('jacket','shell',Tq,wt,(9,9),(2,2)); jtree=BVHTree.FromPolygons(Tq.reshape(-1,3).tolist(),G.outward(Tq))
Cq=G.collar(); grid('collar','shell',Cq,transfer(Cq,['chest','neck'],10,Cq.shape[:2]),(9,9),(1,2))
Gq=G.gaiter(); grid('gaiter','fleece',Gq,transfer(Gq,['chest','neck'],10,Gq.shape[:2]),(14,14),(1,1))
f=Tq.shape[1]//2; line=Tq[2:-4,f]; top=Cq[8:17,60]; zl=np.concatenate([line[::4],top[2:]]); zl=G.smooth_path(zl,90); nz=np.tile([0,-1.,.02],(90,1))
wz=lambda P:transfer(P,['hips','spine','chest','neck'],6,P.shape[:2])
Z=G.ribbon(zl+[0,-.002,0],nz,.020,.005,.6); grid('placket','trim',Z,wz(Z),(16,16))
Z=G.ribbon(zl+[0,-.0052,0],nz,.0055,.0030,.8); grid('zip','metal',Z,wz(Z),(30,30))
pull=G.ribbon(G.smooth_path([zl[-4]+[0,-.008,0],zl[-4]+[0,-.010,-.012],zl[-4]+[0,-.009,-.028]],8),np.tile([0,-1.,0],(8,1)),.006,.0025); grid('pull','metal',pull,rigid(pull.shape[0]*10,'chest'))
hemP=G.loft([(.560,.153,.121,-.022),(.566,.1585,.1265,-.022),(.580,.1585,.1265,-.022),(.587,.154,.122,-.022)],12,96,.86); w=transfer(hemP,['hips','spine'],4,hemP.shape[:2]); q=.34*np.clip(.6-hemP[...,1].reshape(-1)/.24,.2,1); sd=np.clip(hemP[...,0].reshape(-1)/.05,-1,1); w*=(1-q)[:,None]; w[:,IX['thighL']]+=q*(.5+.5*sd); w[:,IX['thighR']]+=q*(.5-.5*sd); grid('hem','trim',hemP,w,(16,16))
for s,m in(('L',1),('R',-1)):
    fx=(lambda P:P) if m>0 else mir; arm=['chest','clavicle'+s,'upperarm'+s,'forearm'+s,'hand'+s]
    S=press(fx(cloth['sleeve']['P']),(m,)); grid('sleeve'+s,'shell',S,transfer(S,arm[1:],12,S.shape[:2]),(9,9),(2,2))
    # Sleeve crown is tacked to the shoulder of the torso.
    L=fx(cloth['leg']['P']); wl=transfer(L,['hips','thigh'+s,'shin'+s,'foot'+s],16,L.shape[:2]).reshape(*L.shape[:2],-1); lo=np.clip((np.linspace(0,1,L.shape[0])-.80)/.2,0,1)[:,None]
    ft=wl[...,IX['foot'+s]]*.55; wl[...,IX['foot'+s]]-=ft; wl[...,IX['shin'+s]]+=ft; grid('trouser'+s,'trouser',L,wl.reshape(-1,len(NAMES)),(7,7),(2,2))
    c=fx(G.cuff()); wc=transfer(c,['forearm'+s,'hand'+s],6,c.shape[:2]); grid('gauntlet'+s,'glove',c,wc,(14,14),(1,2))
    V,F=G.hand(h,m); N=normals(V,F); part('glove'+s,'glove',V,F,box_uv(V,N,14),transfer(V,['forearm'+s,'hand'+s]),N)
    # Boots: upper, rubber foxing, lugged outsole, strap, cuff.
    P=G.boot(); P=fx(P); wb=np.zeros((P.shape[0]*P.shape[1],len(NAMES))); ty=np.clip((-.088-P[...,1].reshape(-1))/.030,0,1); ty=ty*ty*(3-2*ty); wb[:,IX['toe'+s]]=ty; wb[:,IX['foot'+s]]=1-ty; wb=wb.reshape(*P.shape[:2],-1)
    cut=int(np.argmax(P[:,0,2]>.0195)); up=np.concatenate([P[cut:]]); grid('boot'+s,'boot',up,wb[cut:].reshape(-1,len(NAMES)),(10,10),(1,1))
    c0=P[0].mean(0); close=np.concatenate([(c0+(P[0]-c0)*k)[None] for k in(.02,.5,.9)]+[P[:cut+2]]); wd=np.concatenate([np.repeat(wb[:1],3,0),wb[:cut+2]]); th=np.arange(P.shape[1]); lug=np.where(th%6<3,.0022,0.); close[4:7]+= ((close[4:7]-close[4:7].mean(1,keepdims=True))/.09*lug[None,:,None]); grid('sole'+s,'rubber',close,wd.reshape(-1,len(NAMES)),(10,10),(1,1))
    k=int(np.argmax(P[:,0,2]>.058)); 
    for off,wide,mt in((0,.016,'trim'),(9,.013,'trim')):
        ring=P[min(k+off,P.shape[0]-3)]; cc=ring.mean(0); n=(ring-cc)*[1,1,0]; n/=np.linalg.norm(n,axis=1)[:,None]; half=slice(P.shape[1]//4-4,3*P.shape[1]//4+5); pts=ring[half]+n[half]*.0018+[0,0,.004*0]; rb=G.ribbon(pts,n[half]+[0,0,.55],wide,.0032); wr=np.zeros((rb.shape[0]*rb.shape[1],len(NAMES))); ty=np.clip((-.088-rb[...,1].reshape(-1))/.03,0,1); wr[:,IX['toe'+s]]=ty; wr[:,IX['foot'+s]]=1-ty; grid(f'strap{off}{s}',mt,rb,wr,(20,20))
say('clothes')
# ---- backpack, straps cut to the jacket surface ----
main,pocket=G.backpack(); grid('pack','pack',main,rigid(main.shape[0]*96,'pack'),(9,9),(1,2)); grid('pocket','pack',pocket,rigid(pocket.shape[0]*80,'pack'),(9,9),(1,2))
def piping(src,z,r,mt,lift=.0008,span=None):
    row=src[int(np.argmin(np.abs(src[1:-1,:,2].mean(1)-z)))+1]; m=row.shape[0]; ids=np.arange(m) if span is None else np.arange(-span,span+1)%m
    p=row[ids]; c=row.mean(0); n=(p-c); n[:,2]=0; n/=np.linalg.norm(n,axis=1)[:,None]; P=G.sweep(p+n*lift,[(0,r,r),(.5,r,r),(1,r,r)],len(p),6,(0,0,1)); grid('piping',mt,P,rigid(P.shape[0]*6,'pack'),(30,30))
piping(main,.925,.0032,'trim',span=36); piping(pocket,.842,.0026,'metal',span=26); piping(main,.738,.0034,'trim',span=36)
hp=G.sweep(G.smooth_path([(-.022,.112,.976),(-.018,.114,.998),(.018,.114,.998),(.022,.112,.976)],16),[(0,.0055,.0028),(.5,.0055,.0028),(1,.0055,.0028)],16,8,(0,1,0)); grid('handle','trim',hp,rigid(hp.shape[0]*8,'pack'),(30,30))
tab=G.ribbon([(.034,.206,.842),(.034,.210,.834),(.034,.209,.818)],np.tile([0,1.,0],(3,1)),.006,.003); grid('tab','metal',tab,rigid(30,'pack'))
alltree=lambda:BVHTree.FromPolygons(np.concatenate([Tq.reshape(-1,3),Cq.reshape(-1,3)]).tolist(),G.outward(Tq)+[[i+Tq[...,0].size for i in q] for q in G.outward(Cq)]); jt=alltree()
for m in(1,-1):
    (p,n),wd=STRAPS[m],STRAPW; rb=G.ribbon(p+n*.0012,n,wd,.0085); wr=transfer(rb,['spine','chest','clavicleL','clavicleR'],10,rb.shape[:2]).reshape(70,10,-1); e=np.clip(np.r_[1-np.arange(35)/9,(np.arange(35)-25)/9],0,1)[:,None,None]; pk=np.zeros(len(NAMES)); pk[IX['pack']]=1; wr=wr*(1-e)+pk*e; grid('harness','pack',rb,wr.reshape(-1,len(NAMES)),(16,16))
    i=40; bk=G.ribbon(p[i-3:i+4]+n[i-3:i+4]*.006,n[i-3:i+4],.030,.006); grid('buckle','rubber',bk,wr[i-3:i+4].reshape(-1,len(NAMES)))
say('pack')

# ---- heads ----
neckline=1.052
def head(hh,who,iris,boy):
    F=[f for f in body if hh.v[f][:,2].min()>neckline]; keep=[k for k,(f,g) in enumerate(zip(hh.faces,hh.groups)) if g=='body' and hh.v[f][:,2].min()>neckline]
    pair={}; V=[];U=[];src=[];Fo=[]; used=np.unique([i for k in keep for i in hh.fuv[k]]); lo=hh.uv[used].min(0); span=(hh.uv[used].max(0)-lo).max()*1.02
    for k in keep:
        q=[]
        for a,c in zip(hh.faces[k],hh.fuv[k]):
            if (a,c) not in pair: pair[a,c]=len(V); V.append(hh.v[a]); U.append((hh.uv[c]-lo)/span+.008); src.append(a)
            q.append(pair[a,c])
        Fo.append(q)
    V=np.array(V);U=np.array(U)*.985; n0=normals(hh.v,F); N=n0[src]
    # Lip region from the mouth-corner joints and the lip muscle weights.
    lw=np.zeros(len(hh.v))
    for n in('oris01','oris02','oris05','oris06','oris03.L','oris03.R','oris07.L','oris07.R','oris04.L','oris04.R','oris06.L','oris06.R'):
        for i,x in hh.weights.get(n,[]): lw[i]+=x
    mouth=(hh.joints['oris03.L____tail']+hh.joints['oris03.R____tail']+hh.joints['oris01____tail']+hh.joints['oris05____tail'])/4
    LID={}; btree=BVHTree.FromPolygons(hh.v.tolist(),F); ev_,ef_,_,_=human.eyes(hh); etree=BVHTree.FromPolygons(ev_.tolist(),ef_); ray=lambda t,x,z:(lambda o:np.array(o) if o else None)(t.ray_cast(Vector((x,-.3,z)),Vector((0,1,0)))[0])
    for m in(1,-1):
        c,rr=eyeball(hh,m); xs=np.linspace(-1,1,61); zs=np.linspace(-.016,.016,161); got=[]
        for x in xs:
            open_=[]
            for z in zs:
                a,b_=ray(etree,c[0]+x*rr,c[2]+z),ray(btree,c[0]+x*rr,c[2]+z); open_.append(a is not None and (b_ is None or a[1]<b_[1]))
            k=np.where(open_)[0]
            if len(k)<2: continue
            el=lambda i:(lambda q:np.arctan2(zs[i],-(q[1]-c[1])))(ray(etree,c[0]+x*rr,c[2]+zs[i])); edge=lambda i:(lambda q:q if q is not None else ray(etree,c[0]+x*rr,c[2]+zs[i]))(ray(btree,c[0]+x*rr,c[2]+zs[min(max(i,0),160)]))
            got.append((x,el(k[-1]),el(k[0]),edge(k[-1]+3),edge(k[0]-3)))
        xo=np.array([g[0] for g in got]); LID[m]=dict(c=c,r=rr,xs=xo,up=(xo,np.array([g[1] for g in got])),lo=(xo,np.array([g[2] for g in got])),ru=np.array([g[3] for g in got]),rl=np.array([g[4] for g in got]))
        say(who,'lids',m,'open x',xo.min().round(2),xo.max().round(2),'width mm',(np.ptp(xo)*rr*1000).round(1),'height mm',((LID[m]['ru']-LID[m]['rl'])[:,2].max()*1000).round(1),'radius',(rr*1000).round(1))
    def shut(P):
        P=np.asarray(P); D=np.zeros_like(P)
        for m in(1,-1):
            q=LID[m]; k=np.where(P[:,0]*m>0)[0]; D[k]=human.blink(hh,P[k],m,q['c'],q['r'],q['up'],q['lo'])
        return D
    ev,ef,euv,efu=human.eyes(hh); k=ev[:,0]>0; ec=(ev[k].max(0)+ev[k].min(0))/2; ec=np.array([ec[0],ev[k][:,1].min()+.0021+(np.ptp(ev[k][:,0])/2),ec[2]]); rad=np.ptp(ev[k][:,0])/2
    say(who,'eye',ec.round(4),rad.round(4),'mouth',mouth.round(4),{n:hh.joints[n+'____tail'].round(4).tolist() for n in('oris01','oris05','oris03.L')})
    fresh=lambda n:(lambda f:os.path.exists(f) and os.path.getmtime(f)>max(os.path.getmtime(os.path.join(HERE,x)) for x in('textures.py','human.py')))(os.path.join(TEX,n+'.jpg'))
    def cached(n): i=bpy.data.images.load(os.path.join(TEX,n+'.jpg')); i.name=n; i.pack()
    tri=np.array([t for q in Fo for t in((q[0],q[1],q[2]),(q[0],q[2],q[3] if len(q)>3 else q[2]))]); hot=fresh('skin_'+who) and fresh('eye_'+who)
    if not hot:
     A=np.concatenate([V,N],1); im,hit=X.raster(U,tri,A[tri],1024); P=im[...,:3]
     x,z=np.abs(P[...,0]),P[...,2]; hw=hh.lipw; t=np.clip(x/hw,0,1); line=hh.lipz+.0030*t**2; upper=line+(.0056*(1-t**2.2))*(1-.16*np.exp(-(x/.0028)**2)); lower=line-.0072*(1-t**2.4); s=.0011
     lip=X.S(-s,s,upper-z)*X.S(-s,s,z-lower)*X.S(1.03,.93,x/hw)*(P[...,1]<-.075); lip=lip*(.85+.15*X.fft_noise(1024,60,200,5)); seam=np.exp(-((z-line)/.0008)**2)*X.S(1.06,.96,x/hw)*(P[...,1]<-.075)
     C=X.skin(P,hit,(ec[0],ec[1],ec[2],rad),boy,lip); C=C*(1-seam[...,None]*.55)+np.array([.30,.11,.10])*seam[...,None]*.55
     X.image('skin_'+who,C,folder=TEX,fmt='JPEG')
    else: cached('skin_'+who)
    pull=human.target('mouth-corner-puller',len(hh.v)); grin=np.stack([pull[:,0],-pull[:,2],pull[:,1]],1)*hh.scale*.95; ez0=ec[2]
    for m in(1,-1): w=np.exp(-(((hh.v-[.040*m,-.10,ez0-.030])/[.018,.03,.014])**2).sum(1)); grin+=w[:,None]*np.array([.0012*m,-.0018,.0022])
    part(who+'_head','skin_'+who,V,Fo,U,transfer(V,['neck','head','chest']),N,who,keys={'blink':shut(V),'smile':grin[src]})
    # Lashes and brow hairs, one by one. Lashes ride on the lid when it closes.
    LV=[];LF=[];LK=[]
    def hair(store,root,d1,d2,L,rad,seg=3):
        V_,F_,K_=store; a=np.cross(d1,[.2,.3,.9]); a/=np.linalg.norm(a); b_=np.cross(d1,a); k0=sum(len(x) for x in V_); pts=[]
        for u in np.linspace(0,1,seg+1):
            c=root+L*(d1*u+(d2-d1)*u*u*.5)
            for g in range(3): pts.append(c+rad*(1-.88*u)*(a*np.cos(g*2.094)+b_*np.sin(g*2.094)))
        V_.append(np.array(pts)); K_.append(np.repeat(root[None],len(pts),0))
        for q in range(seg):
            for g in range(3): e=(g+1)%3; F_.append([k0+q*3+g,k0+q*3+e,k0+q*3+3+e,k0+q*3+3+g])
    lash=([],[],[]); unit=lambda d:np.array(d)/np.linalg.norm(d)
    for m in(1,-1):
        q=LID[m]
        for n_,edge,L0,lift,rad in((62 if not boy else 46,'ru',.0072 if not boy else .0054,.62,.00017),(26,'rl',.0026,-.55,.00010)):
            for t in np.linspace(.02,.98,n_):
                t=np.clip(t+R.normal(0,.006),0,1); x=np.interp(t,[0,1],[q['xs'][0],q['xs'][-1]]); root=np.array([np.interp(x,q['xs'],q[edge][:,c]) for c in range(3)]); out=x*m; L=L0*(.62+.42*np.clip((out+.6)/1.4,0,1)+.1*R.normal())*(1-.5*max(0,-out-.55)); fan=.70*x+R.normal(0,.07)
                hair(lash,root+[0,-.0002,0],unit([fan,-1,lift*.25]),unit([fan*1.5,-.62,lift*1.7]),max(L,.001),rad)
    LV=np.concatenate(lash[0]); rt=np.concatenate(lash[2]); D=shut(rt); up_=np.zeros(len(LV),bool); 
    for m in(1,-1): q=LID[m]; k=rt[:,0]*m>0; up_[k]=rt[k][:,2]>np.interp((rt[k][:,0]-q['c'][0])/q['r'],q['xs'],(q['ru'][:,2]+q['rl'][:,2])/2)
    # Upper lashes swing with the lid: turn them about the eye by the angle their root travels.
    K=np.zeros_like(LV)
    for m in(1,-1):
        c=LID[m]['c']; k=np.where((rt[:,0]*m>0)&up_)[0]; a0_=np.arctan2(rt[k][:,2]-c[2],-(rt[k][:,1]-c[1])); q=rt[k]+D[k]; a1_=np.arctan2(q[:,2]-c[2],-(q[:,1]-c[1])); a=(a0_-a1_)*.86; w=LV[k]-rt[k]; e=np.arctan2(w[:,2],-w[:,1])-a; d=np.linalg.norm(w[:,1:],axis=1); K[k]=q+np.stack([w[:,0],-np.cos(e)*d,np.sin(e)*d],1)-LV[k]
    part(who+'_lashes','lash_'+who,LV,lash[1],LV[:,:2]*20,rigid(len(LV),'head'),None,who,0,keys={'blink':K,'smile':K*0})
    brow=([],[],[]); eyz=ec[2]
    for m in(1,-1):
        for i in range(170 if boy else 135):
            t=np.clip(R.beta(1.15,1.35),0,1); ax=.0105+.036*t; arch=eyz+.0185+.0050*np.sin(t*2.2)-.0022*t; wid=.0034*(1-.70*t)*(1.2 if boy else 1); z0=arch+R.normal(0,.55)*wid; o,nn,_,_=btree.ray_cast(Vector((ax*m,-.3,z0)),Vector((0,1,0)))
            if not o: continue
            nn=np.array(nn); nn=nn if nn[1]<0 else -nn; way=np.array([m*(.30+.75*t),0,.62*(1-t)**1.6-.26*t+.35*(arch-z0)/wid*.5+R.normal(0,.12)]); way-=nn*(way@nn); way=unit(way); hair(brow,np.array(o)-nn*.0002,unit(way+nn*.20),unit(way-nn*.10),.0062*R.uniform(.7,1.15),.00015 if boy else .00013,2)
    BV=np.concatenate(brow[0]); part(who+'_brows','brow_'+who,BV,brow[1],BV[:,:2]*20,rigid(len(BV),'head'),None,who,0,keys={'blink':BV*0,'smile':BV*0+[0,0,.0006]})
    if hot: cached('eye_'+who)
    else: X.image('eye_'+who,X.eye(os.path.join(human.SRC,'brown_eye.png'),iris),folder=TEX,fmt='JPEG')
    par=list(range(len(ev)))
    def fd(a):
        while par[a]!=a:a=par[a]
        return a
    for q in ef:
        for a in q[1:]:par[fd(a)]=fd(q[0])
    size=np.bincount([fd(i) for i in range(len(ev))],minlength=len(ev)); use=[k for k,q in enumerate(ef) if size[fd(q[0])]==276]
    n=normals(ev,[ef[k] for k in use]); pair={};V=[];U=[];Nn=[];Fo=[]
    for k in use:
        q=[]
        for a,c in zip(ef[k],efu[k]):
            if(a,c) not in pair: pair[a,c]=len(V);V.append(ev[a]);U.append(euv[c]);Nn.append(n[a])
            q.append(pair[a,c])
        Fo.append(q)
    V=np.array(V); we=np.zeros((len(V),len(NAMES))); we[V[:,0]>0,IX['eyeL']]=1; we[V[:,0]<=0,IX['eyeR']]=1; part(who+'_eyes','eye_'+who,V,Fo,np.array(U),we,np.array(Nn),who,.35)
    return F
def measure(hh):
    F=[f for f in body if hh.v[f][:,2].min()>neckline]; t=BVHTree.FromPolygons(hh.v.tolist(),F); j=hh.joints
    # The lip line is the deepest front profile point between nose and chin.
    ez=human.eyes(hh)[0][:,2].mean(); zs=np.linspace(ez-.066,ez-.048,60); y=np.array([(t.ray_cast(Vector((0,-.3,z)),Vector((0,1,0)))[0] or Vector((0,9,0)))[1] for z in zs]); d=y-(np.convolve(np.pad(y,12,'edge'),np.ones(25)/25,'valid')); hh.lipz=zs[int(np.argmax(d))]; hh.lipw=.0215; say('lip line',hh.lipz,'eye',ez); return t
gt=measure(h); btree=measure(b); hf=head(h,'girl',(.42,.60,.74),False); head(b,'boy',(.45,.40,.24),True)
say('heads')
crown,cuff,tip,axis=G.hat(btree); cr=rigid(crown.shape[0]*crown.shape[1],'head'); Lh=np.r_[0,np.cumsum(np.linalg.norm(np.diff(crown[:,0],axis=0),axis=1))]
grid('hat','knit',crown,cr,(9,9),(1,1),vv=Lh,who='boy'); grid('hatband','knitband',cuff,rigid(cuff.shape[0]*128,'head'),(9,9),(1,1),vv=np.r_[0,np.cumsum(np.linalg.norm(np.diff(cuff[:,0],axis=0),axis=1))],who='boy')
pom=G.rounded([(-.0215,.006,.006,0),(-.0165,.0150,.0150,0),(0,.0225,.0225,0),(.0165,.0150,.0150,0),(.0215,.006,.006,0)],28,1,16)+tip+axis*.021; grid('pompom','fluff',pom,rigid(pom.shape[0]*28,'head'),(20,20),who='boy',occl=.4)
# ---- hair: combed locks that follow the skull into the braids ----
ht=BVHTree.FromPolygons(h.v.tolist(),hf); hb=BVHTree.FromPolygons(b.v.tolist(),[f for f in body if b.v[f][:,2].min()>neckline]); SK=np.array([0,-.028,1.188]); org=np.array([0,-.030,1.195]); a0=np.array([1.,0,0]); bx=np.cross(axis,a0); bx=bx if bx[1]>0 else -bx
def scalp(tree,ang,down,lift):
    d=a0*np.sin(ang)+bx*np.cos(ang); o=org-axis*down; q=tree.ray_cast(Vector(o+d*.25),Vector(-d))[0]; q=np.array(q) if q else o+d*.07; return q+d*lift
def card(who,pts,w,nv,bulge,tip=.8,wt=None):
    """A thin ribbon of hair lying on the skull. cov tells the game how closely hairs stand: thin at edges and tip."""
    C=G.smooth_path(pts,nv); T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=C-SK; N-=T*(N*T).sum(1)[:,None]; N/=np.linalg.norm(N,axis=1)[:,None]; S=np.cross(T,N); u=np.linspace(0,1,nv); ww=w*np.interp(u,[0,.12,.7,1],[.7,1,1,.45+.55*tip]); P=[];NN=[];U=[];K=[]
    off=R.uniform(0,40); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]
    for a,x in enumerate((-.5,-.18,.18,.5)):
        P.append(C+S*(ww*x)[:,None]+N*(bulge*(1-4*x*x))); n=N+S*x*.75; NN.append(n/np.linalg.norm(n,axis=1)[:,None]); U.append(np.c_[np.full(nv,off+w*x*26),L*9]); K.append((0.06 if a in(0,3) else 1.)*np.interp(u,[0,.06,.40 if tip<.3 else .72,1],[.55,1,1,tip]))
    P=np.stack(P,1).reshape(-1,3); F=[]
    for q in range(nv-1):
        for a in range(3): b=q*4+a; F.append([b,b+1,b+5,b+4])
    f=np.array(F[len(F)//2]); n=np.cross(P[f[1]]-P[f[0]],P[f[3]]-P[f[0]]); N_=np.stack(NN,1).reshape(-1,3)
    if n@N_[f[0]]<0: F=[q[::-1] for q in F]
    part('card','hair_'+who,P,F,np.stack(U,1).reshape(-1,2),rigid(len(P),'head') if wt is None else wt(P),N_,who,.75,cov=np.stack(K,1).reshape(-1))
def lock(name,who,pts,w,d,wt,nv=17,nu=7,end=.8):
    P=G.strand(pts,w,d,nv,nu,R,end=end); grid(name,'hair_'+who,P,wt(P),(26,9),(1,1),who=who,occl=.55)
# Girl: a full head of hair, centre parted and combed round into the braids.
def skull(d,lift):
    d=d/np.linalg.norm(d); q=ht.ray_cast(Vector(SK+d*.3),Vector(-d))[0]; return (np.linalg.norm(np.array(q)-SK) if q else .08)+lift
def comb(p0,p1,p2,lift,n=12):
    """Arc over the skull through three directions, with ear bumps smoothed away."""
    t=np.linspace(0,1,n)[:,None]; D=np.array(p0)*(1-t)**2+2*np.array(p1)*t*(1-t)*1.25+np.array(p2)*t**2; D/=np.linalg.norm(D,axis=1)[:,None]
    r=np.array([skull(d,lift) for d in D]); r=np.minimum(r,.112); k=np.pad(r,3,'edge'); r=np.convolve(k,np.array([1,2,3,4,3,2,1])/16,'valid'); return SK+D*r[:,None]
hairline=lambda y:np.interp(y,[-.13,-.095,-.075,-.050,-.028,-.010,.012,.05],[1.236,1.232,1.219,1.204,1.176,1.150,1.128,1.098])
capF=[f for f in hf if all(h.v[i][2]>hairline(h.v[i][1])-.004 for i in f)]; use=sorted({i for f in capF for i in f}); ix={a:k for k,a in enumerate(use)}; cv=h.v[use]; cn=normals(h.v,hf)[use]; edge=np.clip((cv[:,2]-hairline(cv[:,1]))/.014,0,1)
cap=cv+cn*(.0002+.0034*edge)[:,None]; F=[[ix[i] for i in f] for f in capF]; part('cap','hair_girl',cap,F,np.c_[cap[:,1]*26,np.abs(cap[:,0])*9],rigid(len(cap),'head'),None,'girl',.8)
for m,s in((1,'L'),(-1,'R')):
    root=np.array(BR[0])*[m,1,1]; rd=(root+[0,-.004,.010]-SK); rd/=np.linalg.norm(rd); M=np.array([m,1,1])
    for i in range(62):
        p=(i%44)/43 if i<44 else (i-43.5)/18.5; under=i>=44; p=np.clip(p+R.normal(0,.008),0,1); a=np.interp(p,[0,1],[np.radians(30),np.radians(208)])       # along the parting, brow to nape
        p0=np.array([.010+.05*under,-np.cos(a),np.sin(a)]); side=np.array([1.0,-.62+1.25*p,.52-.55*p])
        if p>.55: side=side*(1-(p-.55)/.45)+np.array([.50,.95,-.15])*((p-.55)/.45)
        P=comb(p0*M,side*M,rd,.0026-.0010*under+R.normal(0,.0004)); P=np.concatenate([P,[root+R.normal(0,.0035,3)]])
        card('girl',P[[0,1,2,3,5,6,8,9,10,11,12]],.0155*R.uniform(.9,1.2),18,.0006)
    # Finer locks lie over them, a few of them not quite in line, and single hairs stand off.
    for i in range(330):
        fly=i>=250; p=R.uniform(0,1); a=np.interp(p,[0,1],[np.radians(27),np.radians(208)]); start=R.uniform(0,.10)
        p0=np.array([.012+start*.6,-np.cos(a),np.sin(a)]); side=np.array([1.0,-.62+1.25*p,.52-.55*p])+R.normal(0,.022 if not fly else .10,3)
        if p>.55: side=side*(1-(p-.55)/.45)+np.array([.50,.95,-.15])*((p-.55)/.45)
        end=rd+R.normal(0,.05 if not fly else .16,3)*[1,1,1]; P=comb(p0*M,side*M,end,.0038+abs(R.normal(0,.0011 if not fly else .0034))); q=None if fly else [root+R.normal(0,.006,3)]
        P=P if q is None else np.concatenate([P,q]); P=P[:R.integers(7,len(P)+1)] if fly else P
        card('girl',P,(.0052*R.uniform(.6,1.5)) if not fly else .0011,16 if not fly else 12,.0004,tip=.55 if not fly else .1)
    # A soft, side-swept fringe breaks up the hairline.
    for i in range(64):
        t=R.uniform(0,1)**.8; x0=.002+.010*R.uniform(0,1); y0=np.interp(t,[0,1],[-.100,-.070]); z0=hairline(y0)+.016; L=R.uniform(.55,1.05); far=np.array([.050+.018*R.uniform(-.3,1),-.098+.040*t,1.206-.030*L-.012*t]); mid=np.array([.022+.018*L,-.122+.012*t,1.238-.006*t-.006*L])
        pts=[]
        for u in np.linspace(0,1,9):
            q=np.array([x0,y0,z0])*(1-u)**2+2*u*(1-u)*mid+far*u*u; o=np.array(ht.find_nearest(Vector(q*[m,1,1]))[0]); n=o-SK; n/=np.linalg.norm(n); pts.append(o+n*(.0036+.0035*np.sin(np.pi*u)*R.uniform(.5,1.2)+.0012*u))
        card('girl',np.array(pts),.0036*R.uniform(.5,1.6),14,.0003,tip=.05)
    # Short new hairs in the middle of the forehead, falling to either side.
    for i in range(22):
        x0=R.uniform(-.004,.016); y0=-.099; L=R.uniform(.016,.040); lean=R.uniform(.25,1.1); pts=[]
        for u in np.linspace(0,1,7): o=np.array(ht.find_nearest(Vector(((x0+lean*L*u*u*.9)*m,y0-.004,hairline(y0)+.012-L*u*(1-.25*u))))[0]); n=o-SK; n/=np.linalg.norm(n); pts.append(o+n*(.0024+.0040*np.sin(np.pi*min(1,u*.8))*R.uniform(.5,1.2)))
        card('girl',np.array(pts),.0026*R.uniform(.5,1.5),11,.0002,tip=.03)
    # Wisps at the temples and nape.
    for i in range(26):
        nape=i>=16; y0=R.uniform(.02,.05) if nape else R.uniform(-.084,-.040); q=np.array(ht.find_nearest(Vector((.066*m if not nape else .04*m,y0,hairline(y0)+.004)))[0]); L=R.uniform(.016,.046); curl=R.normal(0,.004); pts=[q+[.0025*m,0,.004]]
        for k in(.3,.6,.85,1): o=np.array(ht.find_nearest(Vector((q[0],q[1]+curl*k*2,q[2]-L*k)))[0]); n=o-SK; n[2]*=.3; n/=np.linalg.norm(n); pts.append(o+n*(.0028+.0035*k*k*R.uniform(.4,1.3)))
        card('girl',np.array(pts),.0021*R.uniform(.5,1.4),10,.0002,tip=.05)
    # Ear muff: plush over a padded shell.
    ear=h.v[[i for f in hf for i in f if h.v[i][0]*m>.0]]; ear=ear[np.argsort(-ear[:,0]*m)[:40]].mean(0); mc=ear+[.004*m,-.002,.002]
    core=G.rounded([(-.031,.010,.012,0),(-.024,.0165,.024,0),(0,.0185,.0335,0),(.024,.0165,.024,0),(.031,.010,.012,0)],28,1,14)+mc; grid('muffcore','fluff',core,rigid(core.shape[0]*28,'head'),(20,20),who='girl',occl=.5)
    if m>0: muff=mc
ang=np.linspace(-1,1,41)*np.radians(98); BP=[]
for a in ang:
    d=np.array([np.sin(a),(muff[1]+.004-SK[1])*4,np.cos(a)]); d/=np.linalg.norm(d); BP.append(SK+d*min(skull(d,.0165),.122))
BP=np.array(BP); k=np.pad(BP,((4,4),(0,0)),'edge'); BP=np.stack([np.convolve(k[:,c],np.ones(9)/9,'valid') for c in range(3)],1); nb=BP-SK; nb/=np.linalg.norm(nb,axis=1)[:,None]
BP[:,0]=np.where(np.abs(ang)>1.35,np.sign(ang)*np.maximum(np.abs(BP[:,0]),abs(muff[0])+.010),BP[:,0]); bnd=G.ribbon(BP,nb,.017,.0065,.6); grid('muffband','plush',bnd,rigid(bnd.shape[0]*10,'head'),(20,20),who='girl')
for m,s in((1,'L'),(-1,'R')):
    chain=[f'braid{i}{s}' for i in range(4)]; zs=[B[c][1][2] for c in chain]
    def wbr(P):
        z=P[...,2].reshape(-1); w=np.zeros((len(z),len(NAMES)))
        for i,c in enumerate(chain): w[:,IX[c]]=np.interp(z,[zs[i+1]-.0 if i<3 else -1,zs[i] if i<3 else zs[3],zs[i-1] if i else 9],[0 if i<3 else 1,1,0 if i else 1])
        return w/w.sum(1,keepdims=True)
    ps,Cc,Nc=G.braid([tuple(np.array(p)*[m,1,1]) for p in BR],m,R)
    for P in ps: grid('braid','hair_girl',P,wbr(P),(26,9),(1,1),who='girl',occl=.9)
    d=Cc[-1]-Cc[-6]
    for P in G.tuft(Cc[-1]-d*.2,d,.062,.0085,30,R): grid('tail','hair_girl',P,wbr(P),(26,9),who='girl',occl=.6)
    e=G.sweep([Cc[-1]-d*1.1,Cc[-1]+d*.1],[(0,.0088,.0078),(.5,.0098,.0088),(1,.0088,.0078)],7,16); grid('band','trim',e,wbr(e),(30,30),who='girl')
    # Boy: short layered hair showing below the hat.
    for i,ang in enumerate(np.linspace(0,1.9,46)):
        for layer in range(4):
            g=(ang+R.normal(0,.04))*m; ln=np.interp(abs(g),[0,.9,1.35,1.6,1.9],[.040,.038,.017,.024,.030])*R.uniform(.7,1.15); sw=R.normal(.10,.07)*m
            pts=[scalp(hb,g+sw*k*k,-.018+(ln+.018)*k,.0030+.0012*layer+.0045*np.sin(np.pi*k*.75)*R.uniform(.5,1.2)) for k in(0,.25,.5,.75,1)]
            card('boy',np.array(pts),.0068*R.uniform(.5,1.4),11,.0004,tip=.05)
say('hair')

# ---- materials ----
fab,extra=X.fabrics(); IM={}
for k,(n,r) in fab.items():
    IM[k+'_n']=X.image(k+'_n',n,True,TEX,'JPEG'); orm=np.stack([np.ones_like(r),np.clip(r,0,1),np.zeros_like(r)],2); IM[k+'_r']=X.image(k+'_r',orm,True,TEX,'JPEG')
for k,v in extra.items(): IM[k+'_c']=X.image(k+'_c',v,False,TEX,'JPEG')
hc,hn=X.hair(); IM['hair_n']=X.image('hair_n',hn,True,TEX,'JPEG'); IM['hair_c']=X.image('hair_c',hc,False,TEX,'JPEG')
g=hc.mean(2,keepdims=True); IM['hairb_c']=X.image('hairb_c',np.clip(np.array([.33,.21,.13])*(.25+1.15*g),0,1),False,TEX,'JPEG')
for k in('skin_girl','skin_boy','eye_girl','eye_boy'): IM[k]=bpy.data.images[k]
lin=lambda c:tuple(((np.array(c)+.055)/1.055)**2.4)
SPEC={'shell':((.60,.13,.29),'nylon',None,.8),'trim':((.13,.12,.17),'cordura',None,.8),'trouser':((.215,.20,.29),'twill',None,.55),'knit':((.17,.60,.60),'knit','knit_c',.9),'knitband':((.93,.91,.86),'knit','knit_c',.9),'fluff':((.93,.90,.84),None,None,0),'lash_girl':((.15,.095,.07),None,None,0),'lash_boy':((.12,.075,.055),None,None,0),'brow_girl':((.50,.37,.24),None,None,0),'brow_boy':((.24,.155,.10),None,None,0),'plush':((.10,.10,.108),None,None,0),'fleece':((.17,.55,.56),'fleece','fleece_c',.6),'glove':((.15,.47,.49),'fleece','fleece_c',.45),'boot':((.36,.25,.19),'cordura',None,.6),'rubber':((.13,.125,.13),'rubber',None,.4),'pack':((.14,.30,.36),'cordura',None,.8),'metal':((.70,.70,.68),None,None,0),'skin_girl':(None,None,'skin_girl',0),'skin_boy':(None,None,'skin_boy',0),'eye_girl':(None,None,'eye_girl',0),'eye_boy':(None,None,'eye_boy',0),'hair_girl':(None,'hair','hair_c',.9),'hair_boy':(None,'hair','hairb_c',.9)}
MAT={}
for name,(col,nm,cm,ns) in SPEC.items():
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; bs=nt.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value={'yarn':.95,'plush':.9,'metal':.35}.get(name,.52 if 'skin' in name else .12 if 'eye' in name else .46 if 'hair' in name else .8); bs.inputs['Metallic'].default_value=.8 if name=='metal' else 0
    tx=lambda k,data:(lambda n:(setattr(n,'image',IM[k]),n)[1])(nt.nodes.new('ShaderNodeTexImage'))
    if cm and col:
        a=tx(cm,0); mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs['Factor'].default_value=1; nt.links.new(a.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(*lin(col),1); nt.links.new(mx.outputs[2],bs.inputs['Base Color'])
    elif cm: nt.links.new(tx(cm,0).outputs[0],bs.inputs['Base Color'])
    else: bs.inputs['Base Color'].default_value=(*lin(col),1)
    if nm:
        a=tx(nm+'_n',1); n=nt.nodes.new('ShaderNodeNormalMap'); n.inputs['Strength'].default_value=ns; nt.links.new(a.outputs[0],n.inputs['Color']); nt.links.new(n.outputs[0],bs.inputs['Normal'])
        if nm+'_r' in IM: a=tx(nm+'_r',1); sp=nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(a.outputs[0],sp.inputs[0]); nt.links.new(sp.outputs[1],bs.inputs['Roughness'])
    MAT[name]=m
say('materials')
# ---- ambient occlusion per vertex, per character ----
dirs=np.array([[np.sqrt(1-z*z)*np.cos(i*2.39996),np.sqrt(1-z*z)*np.sin(i*2.39996),z] for i,z in enumerate((np.arange(18)+.5)/18)])
def occlusion(who):
    ps=[p for p in parts if p['who'] in('',who)]; V=np.concatenate([p['V'] for p in ps]); F=[];o=0
    for p in ps:
        if p['mat'][:4] not in('fluf','lash','brow','plus') and p['name']!='card': F+=[[i+o for i in q] for q in p['F']]
        o+=len(p['V'])
    t=BVHTree.FromPolygons(V.tolist(),F)
    for p in ps:
        if p['who']=='' and who=='boy': continue
        n=p['N']; u=np.cross(n,[.31,.52,.79]); u/=np.linalg.norm(u,axis=1)[:,None]; v=np.cross(n,u); acc=np.zeros(len(n)); O=p['V']+n*.0022
        for d in dirs:
            D=u*d[0]+v*d[1]+n*d[2]
            for i in range(len(n)):
                k=t.ray_cast(Vector(O[i]),Vector(D[i]),.10)[3]
                if k is not None: acc[i]+=d[2]*(1-k/.10)**.6
        p['ao']=1-np.clip(acc/dirs[:,2].sum(),0,.75)*p['occl']*(.72 if p['mat']=='shell' else 1)
occlusion('girl'); occlusion('boy'); say('occlusion')

# ---- armature ----
ad=bpy.data.armatures.new('ExplorerRig'); rig=bpy.data.objects.new('ExplorerRig',ad); sc.collection.objects.link(rig); bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT')
for n,(p,o) in B.items():
    e=ad.edit_bones.new(n); e.head=o; e.tail=np.array(o)+[0,0,.05]; e.roll=0
    if p: e.parent=ad.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
def build(key,ps):
    who,mat=key; V=np.concatenate([p['V'] for p in ps]); N=np.concatenate([p['N'] for p in ps]); U=np.concatenate([p['uv'] for p in ps]); A=np.concatenate([p['ao'] for p in ps]); w=np.concatenate([p['w'] for p in ps]); F=[];o=0
    for p in ps: F+=[[i+o for i in q] for q in p['F']]; o+=len(p['V'])
    ob=G.mesh((who+'_' if who else '')+mat.replace('_girl','').replace('_boy',''),V,F); m=ob.data; m.materials.append(MAT[mat]); m.shade_smooth(); li=np.empty(len(m.loops),int); m.loops.foreach_get('vertex_index',li)
    uv=m.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv',U[li].astype(np.float32).ravel()); c=m.color_attributes.new('Color','FLOAT_COLOR','POINT'); cv_=np.concatenate([p['cov'] for p in ps]); c.data.foreach_set('color',np.c_[A,A,A,cv_].astype(np.float32).ravel()); m.normals_split_custom_set_from_vertices(N.tolist())
    names_=sorted({k for p in ps for k in p['keys']})
    if names_:
        ob.shape_key_add(name='Basis',from_mix=False)
        for k in names_: q=ob.shape_key_add(name=k,from_mix=False); q.data.foreach_set('co',(V+np.concatenate([p['keys'].get(k,np.zeros_like(p['V'])) for p in ps])).astype(np.float32).ravel())
    top=np.argsort(-w,1)[:,:4]
    for k,n in enumerate(NAMES):
        x=np.where((top==k).any(1)&(w[:,k]>.004))[0]
        if len(x):
            g=ob.vertex_groups.new(name=n)
            for i in x: g.add([int(i)],float(w[i,k]),'REPLACE')
    ob.parent=rig; ob.modifiers.new('Armature','ARMATURE').object=rig; return len(F),sum(len(f)-2 for f in F)
groups={}
for p in parts: groups.setdefault((p['who'],p['mat']),[]).append(p)
tris={k:build(k,v)[1] for k,v in groups.items()}; say('triangles shared',sum(v for k,v in tris.items() if not k[0]),'girl',sum(v for k,v in tris.items() if k[0]=='girl'),'boy',sum(v for k,v in tris.items() if k[0]=='boy')); print(tris)

# ---- animation clips ----
rig.animation_data_create(); FPS=30; sc.render.fps=FPS
for pb in rig.pose.bones: pb.rotation_mode='QUATERNION'
for name,(sec,keys,pose) in motion.CLIPS.items():
    act=bpy.data.actions.new(name); rig.animation_data.action=act; prev={}
    for k in range(keys+1):
        p=pose((k%keys)/keys); fr=k*sec*FPS/keys
        for n,a in p.items():
            if n=='pos': pb=rig.pose.bones['hips']; pb.location=(a[0],a[1],a[2]); pb.keyframe_insert('location',frame=fr); continue
            q=motion.quat(*a); 
            if n in prev and prev[n]@q<0: q=-q
            prev[n]=q; pb=rig.pose.bones[n]; pb.rotation_quaternion=q; pb.keyframe_insert('rotation_quaternion',frame=fr)
    tr=rig.animation_data.nla_tracks.new(); tr.name=name; tr.strips.new(name,0,act); tr.mute=True; rig.animation_data.action=None
for pb in rig.pose.bones: pb.rotation_quaternion=(1,0,0,0); pb.location=(0,0,0)
say('clips')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'child.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=os.path.join(HERE,'..','assets','child.glb'),export_yup=True,export_animation_mode='NLA_TRACKS',export_force_sampling=False,export_optimize_animation_size=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_image_format='AUTO',export_tangents=False,export_skins=True,export_def_bones=False)
say('exported',round(os.path.getsize(os.path.join(HERE,'..','assets','child.glb'))/1e6,2),'MB')
