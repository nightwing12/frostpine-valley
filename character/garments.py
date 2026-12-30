"""Original winter clothing cut around the tailoring form (metres, Blender axes).

Every garment is a structured grid P[row, column] so seams, UVs and level of
detail stay aligned. The padded pieces are inflated with Blender's cloth solver
while their stitched rows are held, which produces real puckers and folds.
"""
import bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

def spline(knots,n,t=None):
    """Monotone-ish Catmull-Rom interpolation of knot rows, first column is the parameter."""
    K=np.array(knots,float); x=K[:,0]; Y=K[:,1:]
    t=np.linspace(x[0],x[-1],n) if t is None else t
    m=np.gradient(Y,x,axis=0)
    i=np.clip(np.searchsorted(x,t)-1,0,len(x)-2); h=(x[i+1]-x[i])[:,None]; s=((t-x[i])[:,None])/h
    return t,(2*s**3-3*s**2+1)*Y[i]+(s**3-2*s**2+s)*h*m[i]+(-2*s**3+3*s**2)*Y[i+1]+(s**3-s**2)*h*m[i+1]

def outline(nu,power=1.0):
    a=np.arange(nu)*2*np.pi/nu; f=lambda v:np.sign(v)*np.abs(v)**power
    return f(np.sin(a)),f(np.cos(a))          # column 0 = back, nu/2 = front

def loft(knots,nv,nu,power=.9):
    """knots: z, half width, half depth, centre y"""
    z,r=spline(knots,nv); s,c=outline(nu,power)
    return np.stack([r[:,0:1]*s,r[:,2:3]+r[:,1:2]*c,np.repeat(z[:,None],nu,1)],2)

def sweep(path,radii,nv,nu,up=(0,1,0),power=1.0):
    path=np.array(path,float); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))]; L/=L[-1]
    t,C=spline(np.c_[L,path],nv); _,R=spline(np.array(radii,float),nv,t)
    T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]
    B=np.array(up,float)-T*(T@np.array(up,float))[:,None]; B/=np.linalg.norm(B,axis=1)[:,None]
    A=np.cross(B,T); s,c=outline(nu,power)
    return C[:,None]+A[:,None]*(R[:,0:1]*s)[...,None]+B[:,None]*(R[:,1:2]*c)[...,None]

def quads(nv,nu,closed=True,flip=False):
    F=[]
    for j in range(nv-1):
        for i in range(nu if closed else nu-1):
            k=(i+1)%nu; q=[j*nu+i,j*nu+k,(j+1)*nu+k,(j+1)*nu+i]; F.append(q[::-1] if flip else q)
    return F

def mesh(name,verts,faces):
    m=bpy.data.meshes.new(name); m.from_pydata(np.asarray(verts).reshape(-1,3).tolist(),[],[list(map(int,f)) for f in faces]); m.update()
    o=bpy.data.objects.new(name,m); bpy.context.scene.collection.objects.link(o); return o

def outward(P,closed=True):
    """Face list oriented away from the grid's centre line."""
    F=quads(*P.shape[:2],closed); V=P.reshape(-1,3); q=np.array(F); c=P.mean(1)
    n=np.cross(V[q[:,1]]-V[q[:,0]],V[q[:,2]]-V[q[:,0]]); d=V[q].mean(1)-c[q[:,0]//P.shape[1]]
    return F if (n*d).sum()>0 else [f[::-1] for f in F]

def simulate(P,pin,shrink,pressure,frames=26,collider=None,bend=.4,gravity=0,stiff=12,mass=.18):
    """Runs the cloth solver on a grid; pin is a 0..1 hold weight per row/vertex."""
    S=10.0                                    # solver behaves better near metre scale
    sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=frames; sc.gravity=(0,0,-9.8*gravity); sc.use_gravity=gravity>0
    o=mesh('cloth',P*S,outward(P)); g=o.vertex_groups.new(name='pin'); W=np.broadcast_to(pin,P.shape[:2]).reshape(-1)
    for i,w in enumerate(W):
        if w>0: g.add([i],float(w),'REPLACE')
    extra=[]
    if collider is not None:
        c=mesh('form',collider[0]*S,collider[1]); c.modifiers.new('hit','COLLISION'); c.collision.thickness_outer=.03; extra.append(c)
    m=o.modifiers.new('cloth','CLOTH'); s=m.settings
    s.quality=6; s.mass=mass; s.tension_stiffness=s.compression_stiffness=stiff; s.shear_stiffness=stiff*.5; s.bending_stiffness=bend
    s.air_damping=2; s.tension_damping=s.compression_damping=10; s.bending_damping=1
    s.vertex_group_mass='pin'; s.pin_stiffness=1; s.shrink_min=-shrink
    if pressure: s.use_pressure=True; s.uniform_pressure_force=pressure
    m.collision_settings.use_collision=collider is not None; m.collision_settings.distance_min=.02
    m.point_cache.frame_start=1; m.point_cache.frame_end=frames
    for f in range(1,frames+1): sc.frame_set(f); bpy.context.view_layer.update()
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); q=np.empty(len(e.data.vertices)*3); e.data.vertices.foreach_get('co',q)
    out=q.reshape(P.shape)/S
    for x in [o]+extra: bpy.data.objects.remove(x)
    assert np.isfinite(out).all() and np.abs(out-P).max()<.12,('cloth diverged',np.abs(out-P).max())
    return out

def seam_rows(nv,count,first=0,last=None):
    last=nv-1 if last is None else last
    return np.round(np.linspace(first,last,count+1)).astype(int)

def pins(nv,nu,rows,soft=0):
    w=np.zeros((nv,nu)); w[rows]=1
    return w

# ---- pieces -------------------------------------------------------------
TORSO=[(.566,.156,.124,-.022),(.60,.160,.128,-.022),(.66,.157,.126,-.022),(.74,.145,.117,-.024),(.82,.138,.109,-.026),(.90,.142,.106,-.022),(.95,.138,.100,-.018),(.985,.122,.092,-.014),(1.012,.102,.083,-.010),(1.034,.083,.074,-.010),(1.05,.071,.069,-.013)]
SLEEVE=[(.066,-.010,.985),(.118,-.009,.962),(.186,-.005,.912),(.246,-.004,.846),(.290,-.062,.803),(.331,-.124,.766)]
LEG=[(.070,-.022,.72),(.079,-.026,.62),(.095,-.034,.48),(.112,-.038,.341),(.127,-.024,.21),(.140,-.012,.085)]

def torso():
    nv,nu=127,192; P=loft(TORSO,nv,nu,.86); rows=seam_rows(nv,7)
    pin=pins(nv,nu,rows); pin[-1]=1; f=nu//2; pin[:,f-3:f+4]=1        # zip placket
    return P,rows,simulate(P,pin,.17,1.6)

def sleeve():
    nv,nu=113,96; P=sweep(SLEEVE,[(0,.046,.052),(.2,.055,.060),(.5,.054,.057),(.75,.049,.050),(1,.040,.041)],nv,nu)
    rows=seam_rows(nv,7); return P,rows,simulate(P,pins(nv,nu,rows),.17,1.6)

def trouser(form):
    nv,nu=141,104; P=sweep(LEG,[(0,.068,.084),(.17,.070,.084),(.4,.070,.074),(.62,.062,.064),(.82,.061,.063),(1,.063,.068)],nv,nu)
    rng=np.random.default_rng(4); a=np.arange(nu)*2*np.pi/nu; z=np.linspace(0,1,nv)[:,None]
    P=P+0
    c=P.mean(1,keepdims=True); bump=sum(rng.normal()*np.sin(rng.integers(1,5)*a+rng.uniform(8,45)*z+rng.uniform(0,6)) for _ in range(14))
    P=c+(P-c)*(1+.008*bump)[...,None]
    pin=pins(nv,nu,[0,1,*range(nv-9,nv)]); return P,np.array([0,nv-1]),simulate(P,pin,.10,.25,34,form,bend=1.6,gravity=.5)

def boot():
    nv,nu=58,72; k=[(-.016,.150,.042,.93),(-.012,.160,.050,1.0),(.004,.164,.053,1.03),(.018,.164,.053,1.03),(.021,.158,.050,.99),(.036,.155,.050,.99),(.052,.138,.049,.96),(.068,.108,.049,.92),(.084,.080,.047,.84),(.10,.066,.045,.80),(.118,.058,.043,.80)]
    z,r=spline(k,nv); a=np.arange(nu)*2*np.pi/nu; P=np.zeros((nv,nu,3))
    for j in range(nv):
        toe,heel,w=r[j]; c=np.cos(a); s=np.sin(a); y=np.where(c>0,heel*np.abs(c)**.8,-toe*np.abs(c)**.92)
        u=np.clip((heel-y)/(heel+toe),0,1); half=.036+.012*np.exp(-((u-.70)/.24)**2)-.003*np.exp(-((u-.42)/.13)**2)
        P[j]=np.stack([.142+w*half*np.sign(s)*np.abs(s)**.80,y,np.full(nu,z[j])],1)
        P[j,:,2]+=.007*np.clip((-y-.10)/.06,0,1)**2*(1 if z[j]<.03 else 0)   # toe spring
    return P

def ray_profile(tree,origin,A,B,N,heights,nu,offset,harm=5):
    """Radii of the head around a tilted axis, low-pass filtered."""
    a=np.arange(nu)*2*np.pi/nu; R=[]
    for h in heights:
        o=origin+N*h; r=np.array([ (tree.ray_cast(Vector(o+(A*np.sin(t)+B*np.cos(t))*.25),Vector(-(A*np.sin(t)+B*np.cos(t))))[3] or .25) for t in a]); r=.25-r
        F=np.fft.rfft(r); F[harm:]=0; R.append(np.fft.irfft(F,nu)+offset)
    return a,np.array(R)

def hat(head_tree,nu=128):
    tilt=np.radians(17); N=np.array([0,np.sin(tilt),np.cos(tilt)]); A=np.array([1.,0,0]); B=np.cross(N,A)      # B points backwards
    B=B if B[1]>0 else -B; o=np.array([0,-.030,1.195]); H=np.linspace(0,.052,7)
    a,R=ray_profile(head_tree,o,A,B,N,H,nu,.0065)
    ring=lambda r,h:o+N*h+(A*np.sin(a)[:,None]+B*np.cos(a)[:,None])*r[:,None]
    base=R[0]; top=R[-1]; rows=[]
    n=54
    for j in range(n):
        s=j/(n-1); h=.012+s*.112
        q=np.clip((s-.28)/.72,0,1); k=(1-q**2.35)**.55
        r=(base+(top-base)*min(1,h/.052))*k+.003*np.sin(3*a+5*s)*k*(s>.3)
        rows.append(ring(np.maximum(r,.0015),h)+np.array([0,.012*q**2,0]))
    crown=np.array(rows)
    prof=[(.000,.0010),(-.004,.004),(-.004,.009),(.000,.0125),(.012,.0135),(.026,.0135),(.038,.0125),(.043,.009),(.044,.003),(.042,-.002)]
    t=np.linspace(0,1,len(prof)); _,pr=spline(np.c_[t,np.array(prof)],26)
    cuff=[]
    for h,e in pr:
        r=base+(top-base)*np.clip(h/.052,0,1)+e; cuff.append(ring(r*(1+.0085*np.cos(32*a)*(e>.006)),h))
    return crown,np.array(cuff),crown[-1].mean(0),N

def strand_spikes(center,n,length,radius,rng,bias=None):
    V=[];F=[]
    for i in range(n):
        z=1-2*(i+.5)/n; t=i*2.39996; d=np.array([np.sqrt(1-z*z)*np.cos(t),np.sqrt(1-z*z)*np.sin(t),z])+rng.normal(0,.16,3); d/=np.linalg.norm(d)
        s=np.cross(d,[.3,.5,.8]); s/=np.linalg.norm(s); b=np.cross(d,s); L=length*rng.uniform(.86,1.05); bend=rng.normal(0,.004,3); k=len(V)
        for u,w in((.25,1),(.72,1.35),(1,.55)):
            for g in range(3): V.append(center+d*L*u+bend*u*u+radius*w*(s*np.cos(g*2.094)+b*np.sin(g*2.094)))
        for q in(0,3):
            for g in range(3): e=(g+1)%3; F.append([k+q+g,k+q+e,k+q+3+e,k+q+3+g])
        F.append([k+6,k+7,k+8])
    return np.array(V),F

def ribbon(points,normals,width,thick,power=.5,nu=10):
    """Rounded webbing that lies on a surface."""
    C=np.array(points); N=np.array(normals); T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]
    S=np.cross(T,N); S/=np.linalg.norm(S,axis=1)[:,None]; N=np.cross(S,T); s,c=outline(nu,power); w=np.broadcast_to(width,len(C))
    return C[:,None]+S[:,None]*(w[:,None]*.5*s)[...,None]+N[:,None]*((thick*.5)*c)[None,:,None]

def on_surface(tree,pts,lift):
    P=[];N=[]
    for p in pts:
        q,n,_,_=tree.find_nearest(Vector(p)); d=Vector(p)-q; n=n if n.dot(Vector(p)-Vector((0,-.02,p[2])))>0 else -n
        P.append(np.array(q)+np.array(n)*lift); N.append(np.array(n))
    P=np.array(P);N=np.array(N); H=P+0
    for _ in range(6):
        P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4; N[1:-1]=(N[:-2]+2*N[1:-1]+N[2:])/4
    N/=np.linalg.norm(N,axis=1)[:,None]
    # Webbing bridges the quilting: rise to a smoothed envelope of the padding.
    e=((H-P)*N).sum(1); m=np.array([max(e[max(0,i-5):i+6].max(),0) for i in range(len(e))]); m=np.convolve(np.pad(m,4,'edge'),np.ones(9)/9,'valid')
    return P+N*(m*.8)[:,None],N

def smooth_path(knots,n):
    K=np.array(knots,float); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(K,axis=0),axis=1))]; return spline(np.c_[L/L[-1],K],n)[1]

def collar():
    """Stand-up collar: outside, rounded rim and lining in one strip."""
    k=[(0,1.018,.090,.086,-.010),(.22,1.045,.080,.083,-.014),(.42,1.072,.077,.083,-.020),(.50,1.080,.073,.079,-.021),(.56,1.076,.067,.073,-.021),(1,1.035,.058,.062,-.016)]
    t,r=spline(k,34); s,c=outline(120,.95); P=np.stack([r[:,1:2]*s,r[:,3:4]+r[:,2:3]*c,r[:,0:1]+.012*(c>-2)*c*np.clip((r[:,0:1]-1.02)/.05,0,1)],2)
    return P
def gaiter():
    k=[(0,1.045,.060,.066,-.022),(.3,1.078,.063,.071,-.028),(.55,1.094,.062,.071,-.030),(.72,1.099,.056,.065,-.030),(.85,1.093,.050,.058,-.029),(1,1.06,.046,.052,-.020)]
    t,r=spline(k,30); s,c=outline(96); a=np.arange(96)*2*np.pi/96
    fold=.0022*np.sin(5*a+14*t[:,None])+.0016*np.sin(9*a-22*t[:,None])
    return np.stack([(r[:,1:2]+fold)*s,r[:,3:4]+(r[:,2:3]+fold)*c,r[:,0:1]+.010*c+.002*np.sin(3*a+1)],2)
def rounded(knots,nu,power,nv,front=None):
    """Soft box with closed ends; knots: z, half width, half depth, centre y."""
    P=loft(knots,nv,nu,power); return np.concatenate([P[:1]*0+P[0].mean(0),P,P[-1:]*0+P[-1].mean(0)])
def backpack():
    y=.146
    main=rounded([(.722,.066,.022,y-.006),(.727,.084,.040,y-.004),(.742,.096,.051,y),(.79,.101,.057,y+.003),(.86,.101,.056,y+.002),(.92,.096,.051,y-.002),(.957,.085,.042,y-.008),(.975,.066,.029,y-.014),(.981,.044,.014,y-.018)],96,.55,72)
    pocket=rounded([(.745,.050,.010,y+.050),(.749,.066,.020,y+.053),(.765,.074,.026,y+.055),(.81,.076,.027,y+.056),(.845,.072,.024,y+.054),(.858,.060,.015,y+.050),(.862,.040,.006,y+.046)],80,.5,40)
    r=np.random.default_rng(8)
    for P,a in((main,.0035),(pocket,.0025)):
        x=P[...,0];z=P[...,2]; d=sum(r.normal()*np.sin(r.uniform(-60,60)*x+r.uniform(20,75)*z+r.uniform(0,6)) for _ in range(9)); P[1:-1,:,1]+=(a*.45*d)[1:-1]*(P[1:-1,:,1]>y)
    return main,pocket
def hand(h,side):
    """Insulated glove: relaxed anatomical hand, inflated and re-surfaced."""
    v=h.v.copy(); e='.L' if side>0 else '.R'
    def rot(bone,members,angle,axis):
        nonlocal v
        o=np.array([ (h.joints[bone+e+'____head']) ])[0]; c,s=np.cos(angle),np.sin(angle); w=np.zeros(len(v))
        for m in members:
            for i,x in h.weights[m+e]: w[i]+=x
        w=np.clip(w,0,1)[:,None]; p=v-o; k=axis/np.linalg.norm(axis); q=p*c+np.cross(k,p)*s+k*(p@k)[:,None]*(1-c); v=v+(q-p)*w
    J=lambda b,t='head':h.joints[b+e+'____'+t]
    across=J('finger2-1')-J('finger5-1')
    for f,a in((2,.40),(3,.50),(4,.56),(5,.58)):
        for j in(3,2,1): rot(f'finger{f}-{j}',[f'finger{f}-{m}' for m in range(j,4)],-a*side,across)
    m=set(i for b,ws in h.weights.items() if b.endswith(e) and b.startswith(('wrist','finger','metacarpal')) for i,w in ws if w>.35)
    F=[f for f,g in zip(h.faces,h.groups) if g=='body' and all(i in m for i in f)]
    use=sorted({i for f in F for i in f}); ix={a:b for b,a in enumerate(use)}
    o=mesh('hand',v[use]*10,[[ix[i] for i in f] for f in F])
    import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.holes_fill(bm,edges=[x for x in bm.edges if x.is_boundary],sides=0); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
    for kind,kw in(('SUBSURF',dict(levels=1)),('DISPLACE',dict(strength=.052,mid_level=0)),('REMESH',dict(mode='VOXEL',voxel_size=.026)),('SMOOTH',dict(iterations=9,factor=.5)),('DECIMATE',dict(ratio=.22))):
        d=o.modifiers.new(kind,kind)
        for a,b in kw.items(): setattr(d,a,b)
    q=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; V=np.array([x.co[:] for x in q.vertices])/10; F=[list(p.vertices) for p in q.polygons]; bpy.data.objects.remove(o)
    return V,F
def cuff():
    a=np.array(SLEEVE[-2]);b=np.array(SLEEVE[-1]);d=(b-a)/np.linalg.norm(b-a)
    return sweep([b-d*.030,b-d*.010,b+d*.012,b+d*.028],[(0,.0335,.0345),(.2,.0345,.0355),(.5,.0350,.0360),(.62,.0325,.0335),(.8,.0305,.0305),(1,.029,.027)],30,56)

# ---- hair ---------------------------------------------------------------
def strand(path,w,d,nv,nu,rng,groove=.07,up=(0,1,0),end=.8):
    P=sweep(path,[(0,w*.62,d*.45),(.16,w,d),(.5,w,d),(.8,w*(.45+.55*end),d*(.45+.55*end)),(1,w*end,d*end)],nv,nu,up); c=P.mean(1,keepdims=True); a=np.arange(nu)*2*np.pi/nu
    return c+(P-c)*(1+groove*np.cos(5*a+rng.uniform(0,6)+np.linspace(0,2.5,nv)[:,None]))[...,None]
def braid(path,side,rng,turns=5.2,r=.0118):
    n=88; C=smooth_path(path,n); T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]
    N=np.array([.25*side,1,.1])-T*(T@np.array([.25*side,1,.1]))[:,None]; N/=np.linalg.norm(N,axis=1)[:,None]; S=np.cross(T,N); u=np.linspace(0,1,n); size=1-.36*u**1.6; out=[]
    for k in range(3):
        a=2*np.pi*(turns*u+k/3); Q=C+S*(np.sin(a)*r*.98*size)[:,None]+N*(np.sin(2*a)*r*.56*size)[:,None]
        P=sweep(Q,[(0,r*.86,r*.74),(1,r*.86*.64,r*.74*.64)],n,11,(.1,1,.2)); c=P.mean(1,keepdims=True); g=np.arange(11)*2*np.pi/11
        out.append(c+(P-c)*(1+.022*np.cos(5*g+k+u[:,None]*9))[...,None])
    return out,C,N
def tuft(p,direction,length,radius,n,rng):
    out=[];d=np.array(direction,float);d/=np.linalg.norm(d); s=np.cross(d,[0,1,.1]);s/=np.linalg.norm(s);b=np.cross(d,s)
    for i in range(n):
        a=i*2.4;q=np.sqrt((i+.5)/n);o=(s*np.cos(a)+b*np.sin(a))*q; L=length*rng.uniform(.75,1.05)
        out.append(sweep([p+o*radius*.5,p+d*L*.35+o*radius*1.15,p+d*L*.75+o*radius*.8+rng.normal(0,.002,3),p+d*L+o*radius*.3],[(0,.0042,.0036),(.5,.0046,.0038),(1,.0006,.0005)],9,7))
    return out
