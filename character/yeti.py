"""Builds the yeti: a big, shy, round-bellied creature (character/yeti.blend and assets/yeti.glb).

An original model. Metres, Blender axes, nose towards -Y. One skin of joined tubes with painted colour and coat length,
like the other animals, plus eyes, lids, brows, a mouth with shape keys, and a striped scarf he found somewhere.
"""
import sys,os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import bpy,numpy as np,garments as G,textures as X
from mathutils.bvhtree import BVHTree
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; S=10; st=X.S; COAT=.105
SIDES=((1,'L'),(-1,'R'))
B={'hips':(None,(0,.01,.80)),'spine':('hips',(0,.02,1.04)),'chest':('spine',(0,.02,1.30)),'neck':('chest',(0,0,1.57)),'head':('neck',(0,-.02,1.66))}
for m,s in SIDES:
    B|={'upperarm'+s:('chest',(.335*m,.01,1.47)),'forearm'+s:('upperarm'+s,(.475*m,.02,1.10)),'hand'+s:('forearm'+s,(.535*m,-.03,.745)),'fingA'+s:('hand'+s,(.545*m,-.055,.625)),'fingB'+s:('hand'+s,(.545*m,.005,.625)),'thumb'+s:('hand'+s,(.505*m,-.095,.70)),
        'thigh'+s:('hips',(.175*m,.01,.74)),'shin'+s:('thigh'+s,(.195*m,-.025,.42)),'foot'+s:('shin'+s,(.20*m,.02,.115)),'lid'+s:('head',(.092*m,-.232,1.865)),'brow'+s:('head',(.092*m,-.25,1.935))}
B|={'belly':('spine',(0,-.05,.95)),'eyeL':('head',(.092,-.21,1.862)),'eyeR':('head',(-.092,-.21,1.862)),'scarfA':('chest',(.06,-.20,1.58)),'scarfB':('chest',(.115,-.19,1.57))}
NAMES=list(B); IX={n:i for i,n in enumerate(NAMES)}
def tube(p,r,w,n=60,up=(0,1.,0)):
    p=np.array(p,float); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; L/=L[-1]; t,C=G.spline(np.c_[L,p],n); _,R=G.spline(np.c_[L,r],n,t); T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]
    U=np.array(up)-T*(T@np.array(up))[:,None]; U/=np.linalg.norm(U,axis=1)[:,None]; W=np.zeros((n,len(NAMES)))
    for k,names in enumerate(w):
        names=(names,) if isinstance(names,str) else names
        for q in names: W[:,IX[q]]+=np.interp(t,L,[1.*(j==k) for j in range(len(p))])/len(names)
    return dict(C=C,R=np.maximum(R,.004),A=np.cross(U,T),B=U,T=T,W=W)
# He is modelled with his arms held out, so arm and side never grow together; they are lowered to rest afterwards.
TH=np.radians(50); PIV=np.array([.335,.01,1.47])
def turn(P,m,th): d=np.asarray(P,float)-PIV*[m,1,1]; c,s_=np.cos(th),np.sin(th); return np.stack([d[...,0]*c-m*d[...,2]*s_,d[...,1],m*d[...,0]*s_+d[...,2]*c],-1)+PIV*[m,1,1]
def lower(V):                                          # where each point is once the arms hang
    U=np.array(V)
    for m,_ in SIDES: d=np.asarray(V)-PIV*[m,1,1]; k=(d[:,0]*m*np.sin(TH)-d[:,2]*np.cos(TH)>.03)&(d[:,0]*m>-.02); U[k]=turn(V[k],m,-TH)
    return U
# x radius, y radius
tubes=[tube([(0,.0,.60),(0,-.01,.72),(0,-.045,.92),(0,-.03,1.14),(0,.01,1.34),(0,.02,1.50),(0,.0,1.63)],[(.20,.19),(.345,.315),(.425,.405),(.415,.365),(.375,.295),(.27,.215),(.19,.17)],['hips','hips',('hips','spine'),'spine','chest','chest','neck']),
 tube([(0,-.01,1.60),(0,-.03,1.72),(0,-.04,1.84),(0,-.03,1.96),(0,-.01,2.06)],[(.19,.18),(.262,.235),(.268,.245),(.215,.205),(.10,.10)],['head']*5),
 tube([(0,-.12,1.735),(0,-.215,1.735),(0,-.265,1.735)],[(.17,.115),(.148,.095),(.075,.05)],['head']*3,30,(0,0,1.))]
for m,s in SIDES:
    f=lambda *a:tuple((a[0]*m,*a[1:])); h=lambda *a:tuple(turn(np.array(f(*a)),m,TH))
    tubes.append(tube([f(.20,.02,1.44),h(.335,.01,1.47),h(.42,.02,1.29),h(.475,.02,1.10),h(.51,.0,.93),h(.535,-.03,.76)],[(.15,.15),(.165,.155),(.140,.135),(.122,.122),(.132,.128),(.092,.085)],['chest',('chest','upperarm'+s),'upperarm'+s,('upperarm'+s,'forearm'+s),'forearm'+s,('forearm'+s,'hand'+s)]))
    tubes.append(tube([h(.533,-.03,.77),h(.543,-.03,.70),h(.545,-.028,.62)],[(.060,.088),(.062,.112),(.046,.104)],['hand'+s]*3,24))
    for y,b,l in((-.105,'fingA',.150),(-.034,'fingA',.162),(.037,'fingB',.145)): tubes.append(tube([h(.545,y,.645),h(.548,y*1.08,.645-l*.5),h(.538,y*1.12,.645-l)],[(.031,.029),(.030,.026),(.023,.020)],['hand'+s,b+s,b+s],20))
    tubes.append(tube([h(.515,-.085,.735),h(.492,-.155,.700),h(.482,-.190,.650)],[(.038,.038),(.036,.036),(.026,.026)],['hand'+s,'thumb'+s,'thumb'+s],20))
    tubes.append(tube([f(.150,.01,.80),f(.180,.0,.62),f(.195,-.02,.42),f(.200,.01,.24),f(.200,.02,.10)],[(.185,.205),(.180,.195),(.145,.150),(.140,.145),(.115,.120)],['hips','thigh'+s,('thigh'+s,'shin'+s),'shin'+s,('shin'+s,'foot'+s)]))
    tubes.append(tube([f(.200,.115,.070),f(.200,.0,.085),f(.208,-.14,.072),f(.212,-.215,.055)],[(.085,.062),(.118,.085),(.130,.070),(.105,.050)],['foot'+s]*4,30,(0,0,1.)))
    for dx,dy,r in((-.082,-.225,.044),(-.022,-.262,.042),(.040,-.256,.039),(.092,-.222,.034)): tubes.append(tube([f(.212+dx*.8,dy+.08,.050),f(.212+dx,dy,.042)],[(r,r),(r,r*.95)],['foot'+s]*2,8,(0,0,1.)))
V=[];F=[];k=0;a=np.arange(28)*2*np.pi/28
for t in tubes:
    ring=t['C'][:,None]+t['A'][:,None]*(t['R'][:,:1]*np.sin(a))[...,None]+t['B'][:,None]*(t['R'][:,1:]*np.cos(a))[...,None]; nv=len(ring); cap=[t['C'][0]-t['T'][0]*t['R'][0].min()*.75,t['C'][-1]+t['T'][-1]*t['R'][-1].min()*.9]
    v=np.r_[ring.reshape(-1,3),cap]; f=G.outward(ring); f+=[[nv*28,(i+1)%28,i] for i in range(28)]+[[nv*28+1,(nv-1)*28+i,(nv-1)*28+(i+1)%28] for i in range(28)]; V.append(v*S); F+=[[i+k for i in q] for q in f]; k+=len(v)
o=G.mesh('b',np.concatenate(V),F); d=o.modifiers.new('r','REMESH'); d.mode='VOXEL'; d.voxel_size=.0085*S
q=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; V=np.array([v.co[:] for v in q.vertices])/S; F=np.array([p.vertices[:] for p in q.polygons]); bpy.data.objects.remove(o); print('skin',len(V))
def field(V):
    D=[];I=[]
    for t in tubes:
        best=np.full(len(V),1e9); at=np.zeros(len(V),int)
        for lo in range(0,len(V),4000):
            r=V[lo:lo+4000,None]-t['C'][None]; e=np.sqrt((np.einsum('ijk,jk->ij',r,t['A'])/t['R'][:,0])**2+(np.einsum('ijk,jk->ij',r,t['B'])/t['R'][:,1])**2+(np.einsum('ijk,jk->ij',r,t['T'])/t['R'].mean(1))**2); at[lo:lo+4000]=e.argmin(1); best[lo:lo+4000]=e.min(1)
        D.append(best);I.append(at)
    return np.array(D),np.array(I)
g=lambda V,c,r:np.exp(-(((V-np.array(c))/np.array(r))**2).sum(1)); pair=lambda V,c,r:g(V,c,r)+g(V,(-c[0],c[1],c[2]),r)
def handy(V): return np.clip(sum(st(.80,.73,V[:,2])*st(.40,.44,V[:,0]*m) for m,_ in SIDES),0,1)
def footy(V): return st(.125,.085,V[:,2])*st(-.02,-.09,V[:,1])
E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]),1),axis=0); deg=np.bincount(E.ravel(),minlength=len(V))[:,None]; soft=1-.88*np.maximum(handy(lower(V)),footy(V))
def smooth(V,w,n):
    for _ in range(n): A=np.zeros_like(V); np.add.at(A,E[:,0],V[E[:,1]]); np.add.at(A,E[:,1],V[E[:,0]]); V=V+(A/deg-V)*(w[:,None]*.6)
    return V
V=smooth(V,soft,34)
def normals(V,F):
    n=np.zeros_like(V); F=np.asarray(F)
    for a in range(1,F.shape[1]-1): c=np.cross(V[F[:,a]]-V[F[:,0]],V[F[:,a+1]]-V[F[:,0]]); [np.add.at(n,F[:,i],c) for i in(0,a,a+1)]
    return n/np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-12)
# Sockets, a heavy brow, round cheeks, pads on hands and feet.
N=normals(V,F); eye=(.092,-.236,1.862); front=st(-.05,-.14,V[:,1])
V=V+N*(-.020*pair(V,(eye[0],-.255,eye[2]),(.052,.06,.045))+.016*pair(V,(.088,-.25,1.935),(.075,.06,.026))+.020*pair(V,(.165,-.20,1.775),(.060,.07,.045))+.012*g(V,(0,-.28,1.64),(.09,.06,.03)))[:,None]
o=G.mesh('b',V*S,F); d=o.modifiers.new('t','TRIANGULATE'); d=o.modifiers.new('d','DECIMATE'); d.ratio=15500/(len(F)*2); d.use_symmetry=True; d.symmetry_axis='X'
q=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; V=np.array([v.co[:] for v in q.vertices])/S; F=np.array([p.vertices[:] for p in q.polygons]); bpy.data.objects.remove(o)
def rims(F): e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); u,c=np.unique(e,axis=0,return_counts=True); return u[c==1]
# The mirrored halves must meet: join whatever is open along the middle.
r_=rims(F); print('open edges',len(r_)); mid_=np.unique(r_); mid_=mid_[np.abs(V[mid_,0])<.02]; V[mid_,0]=0
for tol in(.004,.009,.016):
    r_=np.unique(rims(F)); to=np.arange(len(V))
    for i in r_:
        near_=[j for j in r_ if j<i and to[j]==j and np.linalg.norm(V[i]-V[j])<tol]
        if near_: to[i]=min(near_,key=lambda j:np.linalg.norm(V[i]-V[j]))
    F=to[F]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,2]!=F[:,0])]
print('still open',len(rims(F))); used=np.unique(F); ix_=np.full(len(V),-1); ix_[used]=np.arange(len(used)); V=V[used]; F=ix_[F]
N=normals(V,F); print('tris',len(F))
D,I=field(V); sc_=np.exp(-6*np.maximum(D-.80,0)); W=sum(sc_[i][:,None]*tubes[i]['W'][I[i]] for i in range(len(tubes)))
for m,s in SIDES:
    for n in NAMES:
        if n[-1]==s and n not in('hips',) and n[:-1] in('thigh','shin','foot'): W[:,IX[n]]*=st(-.03,.03,V[:,0]*m)
        if n[-1]==s and n[:-1] in('upperarm','forearm','hand','fingA','fingB','thumb'): W[:,IX[n]]*=st(.20,.36,V[:,0]*m)
soft_=.85*g(V,(0,-.40,.94),(.30,.24,.24)); W/=W.sum(1,keepdims=True); W*=(1-soft_)[:,None]; W[:,IX['belly']]+=soft_
W[W<.03*W.max(1,keepdims=True)]=0; W/=W.sum(1,keepdims=True); top=np.argsort(-W,1)[:,:4]; Z=np.zeros_like(W); np.put_along_axis(Z,top,np.take_along_axis(W,top,1),1); W=Z/Z.sum(1,keepdims=True)
lin=lambda c:((np.array(c)+.055)/1.055)**2.4
mix=lambda C,c,w:C*(1-np.clip(w,0,1)[:,None])+lin(c)*np.clip(w,0,1)[:,None]
U=lower(V); NU=np.array(N)
for m,_ in SIDES: k_=np.any(U!=V,1)&(V[:,0]*m>0); NU[k_]=turn(N[k_]+PIV*[m,1,1],m,-TH)-PIV*[m,1,1]
x,y,z=U.T; grain=.5+.5*np.sin(x*31+y*23)*np.sin(z*27+y*11+1.3); skin=(.47,.60,.70)
# ---- colour: snow white with a cold blue underside and tips of the limbs; bare slate-blue face, palms and toes ----
C=np.tile(lin((.90,.93,.965)),(len(V),1)); C=mix(C,(.70,.79,.89),.55*st(.1,-.7,NU[:,2])); C=mix(C,(.74,.82,.91),.35*grain); C=mix(C,(.66,.76,.88),.55*st(1.12,.80,z)*st(.38,.46,np.abs(x))); C=mix(C,(.68,.78,.89),.5*st(.45,.15,z)); C=mix(C,(.96,.97,.985),.7*g(V,(0,-.44,.98),(.26,.20,.30)))
mask=st(1.12,.92,np.sqrt((x/.205)**2+((z-1.795)/np.where(z>1.795,.155,.175))**2))*st(-.12,-.17,y)
mask=np.maximum(mask*st(.02,.05,np.hypot(x/1.15,(z-1.99)/.8)),0); palm=handy(U)*np.maximum(st(.25,-.15,NU[:,0]*np.sign(x)),st(.66,.60,z)); toes=st(-.205,-.225,y)*st(.12,.09,z); sole=st(-.6,-.85,NU[:,2])*st(.06,.03,z); bare=np.clip(mask+palm+toes+sole,0,1)
C=mix(C,skin,bare); C=mix(C,(.60,.72,.80),mask*g(V,(0,-.30,1.74),(.13,.10,.07))); C=mix(C,(.80,.56,.62),.55*pair(V,(.160,-.22,1.770),(.040,.09,.032))*mask); C=mix(C,(.34,.46,.57),.6*mask*pair(V,(eye[0],-.25,eye[2]),(.052,.08,.040))); C=mix(C,(.36,.47,.57),.7*(toes*st(.022,.012,np.abs(((np.abs(x)-.13)%.058)-.029))*0))
L=np.full(len(V),.055); L+=.030*st(1.15,.85,z)*st(.36,.44,np.abs(x))*st(.66,.74,z); L+=.028*st(.50,.22,z)*st(.07,.14,z); L+=.035*g(V,(0,0,2.06),(.10,.12,.07)); L+=.012*st(.3,-.5,NU[:,2]); L*=1-.35*st(1.60,1.72,z)*st(.0,-.1,y); L*=1-.55*handy(U); L*=1-.60*footy(U); L*=1-bare; L*=1-.72*st(.045,.02,np.abs(z-1.60))
# creases see less sky
tree=BVHTree.FromPolygons(V.tolist(),F.tolist()); rays=np.random.default_rng(4).normal(size=(36,3)); rays/=np.linalg.norm(rays,axis=1)[:,None]; sky=np.zeros(len(V))
for i in range(len(V)): d_=rays*np.sign(rays@N[i])[:,None]; w_=(d_@N[i])*(1+.7*d_[:,2]); o_=Vector(V[i]+N[i]*.003); sky[i]=sum(a for a,d3 in zip(w_,d_) if tree.ray_cast(o_,Vector(d3),.35)[0] is None)/w_.sum()
sky=np.nan_to_num(sky,nan=1.); Ed=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0); dg=np.bincount(Ed.ravel(),minlength=len(V))
for _ in range(3): a_=np.zeros(len(V)); np.add.at(a_,Ed[:,0],sky[Ed[:,1]]); np.add.at(a_,Ed[:,1],sky[Ed[:,0]]); sky=.4*sky+.6*a_/dg
C*=(.50+.54*np.clip(sky,0,1)**.8)[:,None]
def front_y(x,z): h=tree.ray_cast(Vector((x,-1.,z)),Vector((0,1.,0))); return h[0].y if h[0] else -.2
er=.040; ey=front_y(eye[0],eye[2])+er*.42
for m,s in SIDES: B['lid'+s]=('head',(m*eye[0],ey,eye[2])); B['eye'+s]=('head',(m*eye[0],ey,eye[2]))
ad=bpy.data.armatures.new('Rig'); rig=bpy.data.objects.new('Rig',ad); sc.collection.objects.link(rig); bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT')
for n,(p,h) in B.items(): e=ad.edit_bones.new(n); e.head=h; e.tail=np.array(h)+[0,0,.05]; e.parent=ad.edit_bones[p] if p else None
bpy.ops.object.mode_set(mode='OBJECT')
def one(w,count):
    W=np.zeros((count,len(NAMES)))
    for n,v in (w.items() if isinstance(w,dict) else ((w,1.),)): W[:,IX[n]]=v
    return W
def build(name,sets,rough,keys=None):
    V,N,C,L,W=[np.concatenate([np.asarray(s[i],float) for s in sets]) for i in(0,2,3,4,5)];F=[];k=0
    for s in sets: F+=(np.asarray(s[1])+k).tolist();k+=len(s[0])
    ob=G.mesh(name,V,F); m=ob.data; mt=bpy.data.materials.new(name); mt.use_nodes=True; mt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=rough; m.materials.append(mt); m.shade_smooth(); at=m.color_attributes.new('Color','FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.nan_to_num(np.clip(np.c_[C,L/COAT],0,.999)).astype(np.float32).ravel())
    if not keys: m.normals_split_custom_set_from_vertices(N.tolist())
    for k,n in enumerate(NAMES):
        ii=np.where(W[:,k]>.004)[0]
        if len(ii):
            gr=ob.vertex_groups.new(name=n)
            for i in ii: gr.add([int(i)],float(W[i,k]),'REPLACE')
    if keys:
        ob.shape_key_add(name='Basis')
        for n,P in keys.items():
            key=ob.shape_key_add(name=n)
            for i,p in enumerate(P): key.data[i].co=p
    ob.parent=rig; ob.modifiers.new('Armature','ARMATURE').object=rig; print(name,len(V),len(F))
for m,s in SIDES: wa=W[:,[IX[n+s] for n in('upperarm','forearm','hand','fingA','fingB','thumb')]].sum(1)[:,None]; V=V*(1-wa)+turn(V,m,-TH)*wa
N=normals(V,F); build('fur',[(V,F,N,C,L,W)],.95)
def ball(c,r,color,bone,seg=24,cut=1.):
    t=np.linspace(0,np.pi*cut,seg//2+1); a=np.arange(seg)*2*np.pi/seg; n=np.stack([np.sin(t)[:,None]*np.cos(a),np.sin(t)[:,None]*np.sin(a),np.repeat(np.cos(t)[:,None],seg,1)],2); Q=(n*r+np.array(c)).reshape(-1,3); return [Q,np.array(G.outward(Q.reshape(len(t),seg,3))),n.reshape(-1,3),np.tile(lin(color),(len(Q),1)),np.zeros(len(Q)),one(bone,len(Q))]
# ---- eyes: warm brown and wet; lids are half shells that swing down over them ----
E3=[(m*eye[0],ey,eye[2]) for m,_ in SIDES]; eyes=[]
for c,(m,_) in zip(E3,SIDES):
    e=ball(c,er,(.95,.95,.93),'eyeL' if m>0 else 'eyeR',84); o_=np.array([-.02*m,-1,.0]); o_/=np.linalg.norm(o_); f_=e[2]@o_; e[3]=mix(mix(mix(e[3],(.13,.07,.04),st(.76,.80,f_)),(.42,.24,.11),st(.82,.86,f_)),(.015,.012,.012),st(.925,.94,f_)); eyes.append(e)
build('eyes',eyes,.05)
lids=[]
for c,(m,s) in zip(E3,SIDES):
    t=np.linspace(0,np.pi,17); a=np.linspace(0,np.pi*.5,9); q=np.stack([np.cos(t)[:,None]*np.ones(9),-np.sin(t)[:,None]*np.cos(a)*1.0,np.sin(t)[:,None]*np.sin(a)],2); q2=np.stack([q[...,0],q[...,1]*np.cos(-1.15)-q[...,2]*np.sin(-1.15)*1.,q[...,1]*np.sin(-1.15)+q[...,2]*np.cos(-1.15)],2) # rests high, over the top of the eye
    Q=(q2*er*1.10+np.array(c)).reshape(-1,3); f=np.array(G.quads(17,9,False)); n=q2.reshape(-1,3); fn=normals(Q,f)
    if (fn*n).sum()<0: f=f[:,::-1]
    lids.append((Q,f,n,np.tile(lin((.42,.54,.65)),(len(Q),1)),np.zeros(len(Q)),one('lid'+s,len(Q)))); B['lid'+s]
build('lids',lids,.6)
brow=[]
for m,s in SIDES:
    p=[(m*x_,front_y(m*x_,z_)-.012,z_) for x_,z_ in((.040,1.930),(.075,1.945),(.110,1.945),(.145,1.925))]; Q=G.sweep(p,[(0,.012,.010),(.35,.021,.016),(.7,.019,.015),(1,.006,.005)],18,12,(0,0,1)); f=np.array(G.outward(Q)); q=Q.reshape(-1,3); brow.append((q,f,normals(q,f),np.tile(lin((.52,.62,.73)),(len(q),1)),np.zeros(len(q)),one('brow'+s,len(q))))
build('brows',brow,.95)
nose=ball((0,front_y(0,1.795)-.006,1.795),np.array([.050,.026,.031]),(.17,.23,.31),'head',24); build('nose',[nose],.32)
# ---- mouth: laid on the face, with keys for open, round and grin ----
def lips(wide,high,curl,drop,fr=.0):
    u=np.linspace(-1,1,25); v=np.linspace(0,1,7); P=[]
    for a_ in u:
        mid=1.700+curl*(a_*a_)-.004; h=high*np.sqrt(max(0,1-abs(a_)**2.4))+.0022
        for b_ in v: X_=a_*wide; Z_=mid+h*(1-drop)*(1-b_)-h*(1+drop)*b_*1.; P.append((X_,front_y(X_,Z_)-.0035,Z_))
    return np.array(P)
shapes={'Basis':lips(.100,.0035,.030,0),'open':lips(.092,.046,.026,.35),'round':lips(.034,.030,.0,.1),'grin':lips(.128,.016,.046,.1)}
Fm=[]
for i in range(24):
    for j in range(6): Fm.append([i*7+j,i*7+j+1,(i+1)*7+j+1,(i+1)*7+j])
Fm=np.array(Fm); q=shapes['Basis']
if normals(shapes['open'],Fm)[:,1].mean()>0: Fm=Fm[:,::-1]
v_=np.tile(np.linspace(0,1,7),25); u_=np.repeat(np.linspace(-1,1,25),7); Cm=mix(np.tile(lin((.16,.05,.07)),(len(q),1)),(.80,.36,.42),st(.62,.80,v_)*st(.72,.50,np.abs(u_)))   # the tongue lies at the bottom
build('mouth',[(q,Fm,normals(shapes['open'],Fm),Cm,np.zeros(len(q)),one('head',len(q)))],.45,{k:v for k,v in shapes.items() if k!='Basis'})
def teeth(P):
    out=[]
    for a_,up,r,l in((-.56,1,.0105,.030),(.56,1,.0105,.030),(-.30,0,.012,.012),(-.10,0,.0125,.013),(.10,0,.0125,.013),(.30,0,.012,.012)):
        i=int(round((a_+1)/2*24)); b=P[i*7+(6 if up else 0)]; d=np.array([0,-.12,1. if up else -1.]); n=np.array([0,-1.,0]); t=np.linspace(0,1,6); a=np.arange(8)*2*np.pi/8
        for t_ in t: rr=r*(np.sqrt(max(0,1-t_**2.2))+.06 if up else (1-.35*t_**4)); c=b+n*.0035+d*l*t_*(1 if up else 1); out.append(np.stack([c[0]+rr*np.cos(a),c[1]+rr*.55*np.sin(a),np.full(8,c[2])],1))
    return np.array(out)
T0=teeth(shapes['Basis']); hide=lambda P,q:P                                                     # upper teeth only show once the mouth opens
keysT={}
for k in('open','round','grin'): keysT[k]=teeth(shapes[k]).reshape(-1,3)
b0=T0.copy(); b0[12:]=b0[12:].mean(1,keepdims=True)+np.array([0,.02,0]); r_=keysT['round'].reshape(-1,8,3); r_[:]=r_.mean(1,keepdims=True)+np.array([0,.03,0]); keysT['round']=r_.reshape(-1,3)
ft=[]
for k in range(6):
    for i in range(5):
        for j in range(8): ft.append([k*48+i*8+j,k*48+i*8+(j+1)%8,k*48+(i+1)*8+(j+1)%8,k*48+(i+1)*8+j])
ft=np.array(ft); q=b0.reshape(-1,3); n_=normals(keysT['open'],ft); cc=np.repeat(keysT['open'].reshape(-1,48,3).mean(1),48,0); flip=((keysT['open']-cc)*n_).sum(1).reshape(-1,48).sum(1)<0
for k in range(6):
    if flip[k]: ft[k*40:(k+1)*40]=ft[k*40:(k+1)*40,::-1]
build('teeth',[(q,ft,normals(keysT['open'],ft),np.tile(lin((.95,.92,.84)),(len(q),1)),np.zeros(len(q)),one('head',len(q)))],.35,keysT)
# ---- scarf: knitted, striped, much too small for him ----
a=np.linspace(0,2*np.pi,73)[:-1]; ring=[]; hit=lambda d,z_:tree.ray_cast(Vector((0,0,z_))+Vector(d)*1.2,Vector(d)*-1)[0]
for q_ in a:
    d=np.array([np.sin(q_),-np.cos(q_),0]); c=np.array([d[0]*.272,d[1]*.262-.005,1.612+.012*np.sin(q_*3)-.030*np.cos(q_)]); ring.append([c+d*.046*np.cos(b_)*(1+.06*np.sin(b_*3+q_*36))+np.array([0,0,.060])*np.sin(b_)*(1+.05*np.sin(q_*36)) for b_ in np.arange(16)*2*np.pi/16])
Q=np.array(ring); q=Q.reshape(-1,3); f=np.array([[i*16+j,i*16+(j+1)%16,((i+1)%72)*16+(j+1)%16,((i+1)%72)*16+j] for i in range(72) for j in range(16)]); n=normals(q,f); cen=np.repeat(Q.mean(1),16,0)
if ((q-cen)*n).sum()<0: f=f[:,::-1]; n=-n
stripe=lambda t:np.where((np.floor(t)%2==0)[:,None],lin((.74,.13,.15)),lin((.93,.90,.82))); sets=[(q,f,n,stripe(np.repeat(np.arange(72)/6.,16)),np.zeros(len(q)),one({'neck':.6,'chest':.4},len(q)))]
for x0,x1,l,bn in((.055,.085,.40,'scarfA'),(.10,.150,.31,'scarfB')):
    p=[]
    for t in np.linspace(0,1,9): X_=x0+(x1-x0)*t; Z_=1.60-l*t; p.append((X_,front_y(X_,Z_)-.050-.012*np.sin(t*3.1),Z_))
    Q=G.sweep(p,[(0,.040,.018),(.2,.056,.016),(1,.062,.014)],40,14,(0,-1,0),.7); q=Q.reshape(-1,3); f=np.array(G.outward(Q)); sets.append((q,f,normals(q,f),stripe(np.repeat(np.linspace(0,l/.055,40),14)),np.zeros(len(q)),(lambda k:one({'chest':1.},len(q))*(1-k)+one(bn,len(q))*k)(np.repeat(np.clip(np.linspace(-.12,1.4,40),0,1),14)[:,None])))
build('scarf',sets,.95)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'yeti.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=os.path.join(HERE,'..','assets','yeti.glb'),export_yup=True,export_animations=False,export_morph=True,export_morph_normal=False,export_vertex_color='ACTIVE',export_all_vertex_colors=False)
