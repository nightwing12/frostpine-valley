"""Builds bunny.blend and assets/bunny.glb: an original wild rabbit with groomed fur data."""
import sys,os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import bpy,bmesh,numpy as np,garments as G,textures as X
from motion import quat
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; S=10
PARTS=[('hips',(0,.070,.104),(.074,.100,.092)),('hips',(0,.020,.108),(.066,.090,.080)),('chest',(0,-.050,.100),(.056,.080,.070)),('chest',(0,-.092,.105),(.044,.050,.055)),('neck',(0,-.122,.148),(.037,.042,.046)),
 ('head',(0,-.156,.188),(.037,.050,.038)),('head',(0,-.198,.175),(.022,.026,.021)),('head',(0,-.140,.200),(.034,.036,.032)),('tail',(0,.168,.112),(.024,.028,.029))]
for m,s in((1,'L'),(-1,'R')):
    PARTS+=[('head',(.017*m,-.186,.170),(.020,.026,.020)),('thigh'+s,(.052*m,.066,.074),(.034,.070,.062)),('thigh'+s,(.054*m,.036,.052),(.026,.044,.036)),('hind'+s,(.052*m,.006,.014),(.0165,.060,.0135)),('hind'+s,(.052*m,.048,.020),(.017,.024,.018)),
      ('fore'+s,(.027*m,-.090,.066),(.019,.022,.042)),('fore'+s,(.027*m,-.096,.032),(.0125,.014,.030)),('paw'+s,(.027*m,-.108,.010),(.0135,.022,.0105))]
bm=bmesh.new()
for _,c,r in PARTS:
    for v in bmesh.ops.create_uvsphere(bm,u_segments=24,v_segments=16,radius=1)['verts']: v.co=[(c[i]+v.co[i]*r[i])*S for i in range(3)]
me=bpy.data.meshes.new('b'); bm.to_mesh(me); o=bpy.data.objects.new('b',me); sc.collection.objects.link(o)
for kind,kw in(('REMESH',dict(mode='VOXEL',voxel_size=.055)),('SMOOTH',dict(iterations=7,factor=.5)),('DECIMATE',dict(ratio=.42))):
    d=o.modifiers.new(kind,kind)
    for a,b in kw.items(): setattr(d,a,b)
q=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; V=np.array([v.co[:] for v in q.vertices])/S; F=[list(p.vertices) for p in q.polygons]; bpy.data.objects.remove(o)
B={'hips':(None,(0,.075,.105)),'chest':('hips',(0,-.030,.112)),'neck':('chest',(0,-.100,.130)),'head':('neck',(0,-.128,.168)),'tail':('hips',(0,.150,.110))}
for m,s in((1,'L'),(-1,'R')): B.update({'ear'+s:('head',(.015*m,-.128,.217)),'eartip'+s:('ear'+s,(.0225*m,-.104,.262)),'thigh'+s:('hips',(.052*m,.082,.088)),'hind'+s:('thigh'+s,(.052*m,.060,.022)),'fore'+s:('chest',(.027*m,-.080,.088)),'paw'+s:('fore'+s,(.027*m,-.099,.020))})
NAMES=list(B); IX={n:i for i,n in enumerate(NAMES)}
def weights(V):
    w=np.zeros((len(V),len(NAMES)))
    for n,c,r in PARTS:
        d=np.linalg.norm((V-c)/np.array(r),axis=1); np.maximum.at(w[:,IX[n]],np.arange(len(V)),np.exp(-np.maximum(d-.75,0)*4.2)**1.5)
    w[w<.06*w.max(1,keepdims=True)]=0; return w/w.sum(1,keepdims=True)
def norm(V,F):
    n=np.zeros_like(V)
    for f in F:
        for a in range(1,len(f)-1): c=np.cross(V[f[a]]-V[f[0]],V[f[a+1]]-V[f[0]]); [n.__setitem__(i,n[i]+c) for i in f]
    return n/np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-12)
N=norm(V,F); st=lambda a,b,x:X.S(a,b,x); g=lambda c,r:np.exp(-(((V-c)/np.array(r))**2).sum(1))
lin=lambda c:((np.array(c)+.055)/1.055)**2.4
brown,dark,white,buff=[lin(c) for c in((.56,.46,.36),(.36,.29,.23),(.95,.93,.90),(.74,.60,.45))]
mix=lambda C,c,w:C*(1-w[:,None])+c*w[:,None]
n1=np.sin(V[:,0]*90+V[:,1]*70)*np.sin(V[:,2]*110+1)*.5+.5
C=np.tile(brown,(len(V),1)); C=mix(C,dark,.55*st(.15,.21,V[:,2]+.25*np.abs(V[:,1]+.02))*st(.2,.9,N[:,2])); C=mix(C,buff,.75*g((0,-.105,.175),(.05,.03,.035))); C=mix(C,buff,.45*n1*st(.2,-.5,N[:,2]))
C=mix(C,white,st(-.25,-.75,N[:,2])*st(.02,.05,V[:,2])); C=mix(C,white,.92*g((0,-.196,.158),(.024,.026,.014)));
for m in(1,-1): C=mix(C,white,.65*g((.031*m,-.168,.196),(.013,.018,.016))); C=mix(C,buff,.8*g((.052*m,.0,.015),(.03,.08,.018))); C=mix(C,buff,.6*g((.027*m,-.105,.015),(.02,.03,.025)))
C=mix(C,white,g((0,.176,.100),(.028,.026,.030))*st(.3,-.4,N[:,2]-.6*N[:,1])); C=mix(C,dark,.5*g((0,.176,.135),(.02,.03,.014)))
L=.0165*np.ones(len(V)); L*=1-.72*st(-.12,-.18,V[:,1]); L*=1-.70*st(.040,.018,V[:,2]); L*=1+.75*g((0,.170,.112),(.035,.035,.035)); L*=1+.35*g((0,-.10,.10),(.05,.05,.06))
eyes=[(.0325*m,-.171,.1985) for m in(1,-1)]
for e in eyes: L*=1-.93*np.exp(-((np.linalg.norm(V-e,axis=1)-.004)/.0055).clip(0)**2)
L*=1-.95*g((0,-.223,.179),(.009,.008,.008)); C=mix(C,lin((.62,.42,.38)),.9*g((0,-.224,.181),(.007,.006,.005)))
AL=[(V,F,N,C,L,weights(V))]
for m,s in((1,'L'),(-1,'R')):
    # Leaf shaped ears: outside, edge and pink bowl in one closed strip.
    nv,nu=22,20; t=np.linspace(0,1,nv); w=.0205*np.sin(np.pi*np.clip(t*.80+.17,0,1))**.8*(1-t**7)+.0006; path=np.stack([m*(.014+.020*t-.004*t*t),-.128+.030*t+.022*t*t,.210+.098*t],1); T=np.gradient(path,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]
    out=np.tile([m*.55,-.83,.1],(nv,1)); out-=T*(out*T).sum(1)[:,None]; out/=np.linalg.norm(out,axis=1)[:,None]; A=np.cross(T,out); a=np.arange(nu)*2*np.pi/nu; c,sn=np.cos(a),np.sin(a); bowl=.55*w[:,None]*(c**2)
    P=path[:,None]+A[:,None]*(w[:,None]*c)[...,None]+out[:,None]*(bowl+.0019*sn*np.sqrt(1-.0*c*c))[...,None]; P[-1]=P[-1].mean(0); E=P.reshape(-1,3); Fe=G.quads(nv,nu); n=norm(E,Fe); d=(n*(E-np.repeat(P.mean(1),nu,0))).sum(1).mean(); 
    if d<0: Fe=[f[::-1] for f in Fe]; n=-n
    inner=(np.tile(sn,nv)>.15)&(np.tile(np.abs(c),nv)<.93); tt=np.repeat(t,nu); Ce=np.where(inner[:,None],lin((.80,.60,.54)),brown); Ce=mix(Ce,dark,.75*st(.70,.98,tt)*(~inner)); Le=np.where(inner,.0012,.0052)*(1-.3*tt)
    w2=np.zeros((len(E),len(NAMES))); k=st(.28,.68,tt); b0=st(.10,.0,tt); w2[:,IX['eartip'+s]]=k; w2[:,IX['ear'+s]]=(1-k)*(1-b0); w2[:,IX['head']]=(1-k)*b0; AL.append((E,Fe,n,Ce,Le,w2))
ad=bpy.data.armatures.new('BunnyRig'); rig=bpy.data.objects.new('BunnyRig',ad); sc.collection.objects.link(rig); bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT')
for n,(p,h) in B.items(): e=ad.edit_bones.new(n); e.head=h; e.tail=np.array(h)+[0,0,.03]; e.parent=ad.edit_bones[p] if p else None
bpy.ops.object.mode_set(mode='OBJECT')
def build(name,sets,rough,color=None):
    V=np.concatenate([s[0] for s in sets]);N=np.concatenate([s[2] for s in sets]);C=np.concatenate([s[3] for s in sets]);L=np.concatenate([s[4] for s in sets]);W=np.concatenate([s[5] for s in sets]);F=[];k=0
    for s in sets: F+=[[i+k for i in f] for f in s[1]];k+=len(s[0])
    ob=G.mesh(name,V,F); m=ob.data; mt=bpy.data.materials.new(name); mt.use_nodes=True; b=mt.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=rough
    if color is not None: b.inputs['Base Color'].default_value=(*color,1)
    m.materials.append(mt); m.shade_smooth(); at=m.color_attributes.new('Color','FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.c_[C,L/.03].astype(np.float32).ravel()); uv=m.uv_layers.new(name='UVMap'); li=np.empty(len(m.loops),int); m.loops.foreach_get('vertex_index',li); uv.data.foreach_set('uv',np.c_[L[li]/.03,0*li].astype(np.float32).ravel()); m.normals_split_custom_set_from_vertices(N.tolist())
    for k,n in enumerate(NAMES):
        ii=np.where(W[:,k]>.01)[0]
        if len(ii):
            gr=ob.vertex_groups.new(name=n)
            for i in ii: gr.add([int(i)],float(W[i,k]),'REPLACE')
    ob.parent=rig; ob.modifiers.new('Armature','ARMATURE').object=rig; print(name,len(V),sum(len(f)-2 for f in F))
build('fur',AL,.95)
def ball(c,r,seg=18):
    t=np.linspace(0,np.pi,seg//2+1); a=np.arange(seg)*2*np.pi/seg; n=np.stack([np.sin(t)[:,None]*np.cos(a),np.sin(t)[:,None]*np.sin(a),np.repeat(np.cos(t)[:,None],seg,1)],2); P=(n*r+c).reshape(-1,3); w=np.zeros((len(P),len(NAMES))); w[:,IX['head']]=1; F=G.outward(P.reshape(len(t),seg,3)); 
    return P,F,n.reshape(-1,3),np.ones((len(P),3)),np.zeros(len(P)),w
build('eyes',[ball(np.array(e)*[.93,1,1],np.array([.0085,.0092,.0092])) for e in eyes],.06,lin((.13,.075,.045)))
wh=[]
for m in(1,-1):
    for i in range(6):
        p=np.array([.012*m,-.212+.002*i,.168+.0022*i]); d=np.array([.9*m,-.12+.13*i,-.16+.09*i]); P=G.sweep([p,p+d*.018+[0,0,.001],p+d*.036,p+d*.052-[0,0,.003]],[(0,.00035,.00035),(1,.00008,.00008)],8,4); w=np.zeros((32,len(NAMES))); w[:,IX['head']]=1; wh.append((P.reshape(-1,3),G.outward(P),norm(P.reshape(-1,3),G.outward(P)),np.ones((32,3)),np.zeros(32),w))
build('whiskers',wh,.6,lin((.93,.92,.90)))
# ---- movement: glTF axes, +Z forward, positive X tips the nose down ----
Z0=lambda:{n:[0,0,0] for n in NAMES}
def both(p,k,x,y=0,z=0):
    for m,s in((1,'L'),(-1,'R')): p[k+s]=[x,y*m,z*m]
def sit(t):
    p=Z0(); a=2*np.pi*t; tw=max(0,np.sin(a*9))**2*(t%.5<.28); p['chest'][0]=-1+.8*np.sin(6*a); p['neck'][0]=-3+1.5*np.sin(2*a); p['head']=[2+2.2*tw,10*np.sin(a)+5*np.sin(2*a+1),0]; both(p,'ear',-6+4*np.sin(a),0,-3); p['earL'][1]=22*max(0,np.sin(2*a))**6; p['earR'][1]=-26*max(0,np.sin(2*a+2.4))**6; p['pos']=(0,.0008*np.sin(6*a),0); return p
def alert(t):
    p=Z0(); a=2*np.pi*t; p['hips'][0]=-34; p['chest'][0]=-14; p['neck'][0]=14; p['head']=[31+1.5*np.sin(4*a),5*np.sin(a),0]; both(p,'ear',8,0,2+1.5*np.sin(2*a)); both(p,'eartip',4); both(p,'thigh',33); both(p,'hind',1); both(p,'fore',34+3*np.sin(a)); both(p,'paw',26); p['pos']=(0,.018,-.018); return p
def groom(t):
    p=alert(t); a=2*np.pi*t; r=np.sin(6*a); p['head'][0]=48+5*r; p['neck'][0]=22; both(p,'fore',-34+15*r,0,-6); both(p,'paw',-30+10*r); p['foreR'][0]-=16*np.sin(6*a+1.2); both(p,'ear',-20,0,-4); return p
def curve(k): 
    x,y=np.array(k,float).T; return lambda t:float(np.interp(t,x,y))
def smooth(f): return lambda t:sum(f((t+d)%1)*w for d,w in zip((-.06,-.03,0,.03,.06),(.1,.22,.36,.22,.1)))
# One bound: hind push, stretched flight, forefeet land, hind feet swing past them.
hp=smooth(curve([(0,4),(.12,-13),(.30,-7),(.46,10),(.62,17),(.80,9),(1,4)])); hy=smooth(curve([(0,-.012),(.14,.012),(.30,.062),(.44,.050),(.58,.016),(.76,.022),(.9,-.006),(1,-.012)])); th=smooth(curve([(0,-6),(.14,48),(.30,64),(.46,30),(.62,-24),(.78,-40),(.90,-18),(1,-6)])); fo=smooth(curve([(0,0),(.14,46),(.30,58),(.46,16),(.62,-22),(.8,-6),(1,0)])); fr=smooth(curve([(0,12),(.14,-14),(.30,-58),(.44,-52),(.58,4),(.72,42),(.88,34),(1,12)])); pw=smooth(curve([(0,0),(.2,34),(.32,-10),(.46,-24),(.6,8),(.74,44),(.9,20),(1,0)])); ch=smooth(curve([(0,6),(.14,-9),(.3,-12),(.46,-2),(.64,10),(.8,13),(1,6)]))
def hop(t):
    p=Z0(); p['hips'][0]=hp(t); p['chest'][0]=ch(t); p['neck'][0]=-.5*(hp(t)+ch(t)); p['head'][0]=-.45*(hp(t)+ch(t)); both(p,'thigh',th(t)); both(p,'hind',fo(t)-hp(t)*.6); both(p,'fore',fr(t)); p['foreL'][0]+=8; both(p,'paw',pw(t)); both(p,'ear',-26+13*np.sin(2*np.pi*(t-.12)),0,-3); both(p,'eartip',-8+9*np.sin(2*np.pi*(t-.24))); p['tail'][0]=-22*np.sin(2*np.pi*(t-.1)); p['pos']=(0,hy(t),0); return p
rig.animation_data_create(); sc.render.fps=30
for pb in rig.pose.bones: pb.rotation_mode='QUATERNION'
for name,(sec,keys,fn) in {'sit':(8,120,sit),'alert':(4,32,alert),'groom':(4,96,groom),'hop':(1,30,hop)}.items():
    act=bpy.data.actions.new(name); rig.animation_data.action=act; prev={}
    for k in range(keys+1):
        p=fn((k%keys)/keys); fr_=k*sec*30/keys
        for n,a in p.items():
            pb=rig.pose.bones['hips' if n=='pos' else n]
            if n=='pos': pb.location=a; pb.keyframe_insert('location',frame=fr_); continue
            q=quat(*a); q=-q if n in prev and prev[n]@q<0 else q; prev[n]=q; pb.rotation_quaternion=q; pb.keyframe_insert('rotation_quaternion',frame=fr_)
    tr=rig.animation_data.nla_tracks.new(); tr.name=name; tr.strips.new(name,0,act); tr.mute=True; rig.animation_data.action=None
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'bunny.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=os.path.join(HERE,'..','assets','bunny.glb'),export_yup=True,export_animation_mode='NLA_TRACKS',export_force_sampling=False,export_vertex_color='ACTIVE',export_all_vertex_colors=False)
