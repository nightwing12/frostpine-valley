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
def part(name,mat,V,F,uv,w,N=None,who='',occl=1.0):
    V=np.asarray(V,float).reshape(-1,3); parts.append(dict(name=name,mat=mat,V=V,F=F,uv=uv,w=w,N=normals(V,F) if N is None else N,who=who,occl=occl))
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
    S=fx(cloth['sleeve']['P']); grid('sleeve'+s,'shell',S,transfer(S,arm[1:],12,S.shape[:2]),(9,9),(2,2))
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
    path=G.smooth_path([(.050*m,.100,.965),(.062*m,.070,1.02),(.070*m,.010,1.048),(.074*m,-.055,1.02),(.080*m,-.13,.95),(.090*m,-.15,.88),(.112*m,-.13,.80),(.150*m,-.05,.755),(.140*m,.05,.745),(.090*m,.115,.748)],70)
    p,n=G.on_surface(jt,path,.0055); wd=np.interp(np.linspace(0,1,70),[0,.12,.5,.62,1],[.030,.040,.038,.022,.020]); rb=G.ribbon(p,n,wd,.0095); wr=transfer(rb,['spine','chest','clavicleL','clavicleR'],10,rb.shape[:2]).reshape(70,10,-1); e=np.clip(np.r_[1-np.arange(35)/9,(np.arange(35)-25)/9],0,1)[:,None,None]; pk=np.zeros(len(NAMES)); pk[IX['pack']]=1; wr=wr*(1-e)+pk*e; grid('harness','pack',rb,wr.reshape(-1,len(NAMES)),(16,16))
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
    part(who+'_head','skin_'+who,V,Fo,U,transfer(V,['neck','head','chest']),N,who)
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
    part(who+'_eyes','eye_'+who,np.array(V),Fo,np.array(U),rigid(len(V),'head'),np.array(Nn),who,.35)
    return F
def measure(hh):
    F=[f for f in body if hh.v[f][:,2].min()>neckline]; t=BVHTree.FromPolygons(hh.v.tolist(),F); j=hh.joints
    # The lip line is the deepest front profile point between nose and chin.
    ez=human.eyes(hh)[0][:,2].mean(); zs=np.linspace(ez-.066,ez-.048,60); y=np.array([(t.ray_cast(Vector((0,-.3,z)),Vector((0,1,0)))[0] or Vector((0,9,0)))[1] for z in zs]); d=y-(np.convolve(np.pad(y,12,'edge'),np.ones(25)/25,'valid')); hh.lipz=zs[int(np.argmax(d))]; hh.lipw=.0215; say('lip line',hh.lipz,'eye',ez); return t
gt=measure(h); btree=measure(b); hf=head(h,'girl',(.42,.60,.74),False); head(b,'boy',(.45,.40,.24),True)
say('heads')
crown,cuff,tip,axis=G.hat(btree); cr=rigid(crown.shape[0]*crown.shape[1],'head'); Lh=np.r_[0,np.cumsum(np.linalg.norm(np.diff(crown[:,0],axis=0),axis=1))]
grid('hat','knit',crown,cr,(9,9),(1,1),vv=Lh,who='boy'); grid('hatband','knitband',cuff,rigid(cuff.shape[0]*128,'head'),(9,9),(1,1),vv=np.r_[0,np.cumsum(np.linalg.norm(np.diff(cuff[:,0],axis=0),axis=1))],who='boy')
V,F=G.strand_spikes(tip+axis*.024,640,.036,.0009,R); part('pompom','yarn',V,F,V[:,:2]*20,rigid(len(V),'head'),None,'boy',.5)
# ---- hair: combed locks that follow the skull into the braids ----
ht=BVHTree.FromPolygons(h.v.tolist(),hf); hb=BVHTree.FromPolygons(b.v.tolist(),[f for f in body if b.v[f][:,2].min()>neckline]); org=np.array([0,-.030,1.195]); a0=np.array([1.,0,0]); bx=np.cross(axis,a0); bx=bx if bx[1]>0 else -bx
def scalp(tree,ang,down,lift):
    d=a0*np.sin(ang)+bx*np.cos(ang); o=org-axis*down; q=tree.ray_cast(Vector(o+d*.25),Vector(-d))[0]; q=np.array(q) if q else o+d*.07; return q+d*lift
def lock(name,who,pts,w,d,wt,nv=17,nu=7,end=.8):
    P=G.strand(pts,w,d,nv,nu,R,end=end); grid(name,'hair_'+who,P,wt(P),(26,9),(1,1),who=who,occl=.55)
# Girl: a full head of hair, centre parted and combed round into the braids.
SK=np.array([0,-.028,1.188])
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
        P=comb(p0*M,side*M,rd,.0040-.0012*under+R.normal(0,.0005)); P=np.concatenate([P,[root+R.normal(0,.0035,3)]])
        lock('hair','girl',P[[0,1,2,3,5,6,8,9,10,11,12]],.0100*R.uniform(.9,1.2),.0027,lambda P:rigid(P.shape[0]*P.shape[1],'head'),20,7)
    # Soft strands escape at the temples.
    for i in range(11):
        y0=-.082+.0045*i; q=np.array(ht.find_nearest(Vector((.066*m,y0,hairline(y0)+.004)))[0]); z=lambda k,dx,dy:np.array(ht.find_nearest(Vector((q[0],q[1]+dy,q[2]-k)))[0])+[.0035*m+dx*m,-.001,0]
        L=R.uniform(.022,.052); lock('wisp','girl',[q+[.002*m,0,.002],z(L*.35,.001,R.normal(0,.002)),z(L*.7,.002,R.normal(.002,.003)),z(L,.003,R.normal(.004,.004))],.0022*R.uniform(.5,1.2),.0011,lambda P:rigid(P.shape[0]*P.shape[1],'head'),14,6,.1)
    # Ear muff: plush over a padded shell.
    ear=h.v[[i for f in hf for i in f if h.v[i][0]*m>.0]]; ear=ear[np.argsort(-ear[:,0]*m)[:40]].mean(0); mc=ear+[.004*m,-.002,.002]
    V,F=G.strand_spikes(np.zeros(3),1150,.0375,.00095,R); part('muff','plush',V*[.52,1,1.04]+mc+[.004*m,0,0],F,V[:,:2]*20,rigid(len(V),'head'),None,'girl',.45)
    core=G.rounded([(-.031,.010,.012,0),(-.024,.0165,.024,0),(0,.0185,.0335,0),(.024,.0165,.024,0),(.031,.010,.012,0)],28,1,14)+mc; grid('muffcore','plush',core,rigid(core.shape[0]*28,'head'),(20,20),who='girl',occl=.5)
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
    for i,ang in enumerate(np.linspace(0,1.86,30)):
        for layer in range(2):
            g=(ang+R.normal(0,.03))*m; ln=np.interp(abs(g),[0,.9,1.35,1.6,1.9],[.036,.034,.012,.018,.026])*R.uniform(.8,1.1); p0=scalp(hb,g,-.016,.004); p1=scalp(hb,g,ln*.35,.0055+.002*layer); p2=scalp(hb,g+.05*m,ln*.75,.005+.002*layer); p3=scalp(hb,g+R.normal(.08,.05)*m,ln,.003)
            lock('hair','boy',[p0,p1,p2,p3],.0056*R.uniform(.7,1.2),.0026,lambda P:rigid(P.shape[0]*P.shape[1],'head'),11,6,.2)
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
SPEC={'shell':((.60,.13,.29),'nylon',None,.8),'trim':((.13,.12,.17),'cordura',None,.8),'trouser':((.215,.20,.29),'twill',None,.55),'knit':((.17,.60,.60),'knit','knit_c',.9),'knitband':((.93,.91,.86),'knit','knit_c',.9),'yarn':((.95,.93,.88),None,None,0),'plush':((.10,.10,.108),None,None,0),'fleece':((.17,.55,.56),'fleece','fleece_c',.6),'glove':((.15,.47,.49),'fleece','fleece_c',.45),'boot':((.36,.25,.19),'cordura',None,.6),'rubber':((.13,.125,.13),'rubber',None,.4),'pack':((.14,.30,.36),'cordura',None,.8),'metal':((.70,.70,.68),None,None,0),'skin_girl':(None,None,'skin_girl',0),'skin_boy':(None,None,'skin_boy',0),'eye_girl':(None,None,'eye_girl',0),'eye_boy':(None,None,'eye_boy',0),'hair_girl':(None,'hair','hair_c',.9),'hair_boy':(None,'hair','hairb_c',.9)}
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
        if p['mat'] not in('yarn','plush'): F+=[[i+o for i in q] for q in p['F']]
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
    uv=m.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv',U[li].astype(np.float32).ravel()); c=m.color_attributes.new('Color','FLOAT_COLOR','POINT'); c.data.foreach_set('color',np.c_[A,A,A,np.ones(len(A))].astype(np.float32).ravel()); m.normals_split_custom_set_from_vertices(N.tolist())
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
