"""Builds the four-legged wildlife: deer, elk, moose, fox, squirrel and the dog (character/*.blend and assets/*.glb).

Run with one species name; every one is an original model with its own proportions. Metres, Blender axes, nose towards -Y. Bodies are smooth tubes joined
into one skin; colour and coat length are painted per vertex; the game solves the legs, so no clips are stored.
"""
import sys,os; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import bpy,numpy as np,garments as G,textures as X
KIND=sys.argv[-1]; bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; S=10
st=X.S
# Paths are (y,z); radii are (half width, half height). Legs list x as well: hip, stifle, hock, fetlock, toe.
SPEC=dict(
deer=dict(voxel=.0078,tris=11000,coat=.030,
 torso=([(.51,.80),(.42,.80),(.24,.765),(0,.74),(-.22,.745),(-.37,.775),(-.46,.81)],[(.05,.07),(.122,.150),(.142,.176),(.154,.192),(.143,.200),(.108,.172),(.06,.10)]),
 neck=([(-.31,.79),(-.42,.885),(-.52,1.01),(-.595,1.125),(-.635,1.20)],[(.100,.165),(.080,.120),(.064,.090),(.055,.072),(.046,.056)]),
 head=([(-.59,1.195),(-.655,1.207),(-.725,1.180),(-.795,1.140),(-.855,1.104),(-.895,1.080)],[(.044,.052),(.056,.064),(.049,.057),(.034,.042),(.028,.034),(.020,.023)]),
 hind=([(.075,.37,.80),(.100,.205,.622),(.085,.455,.392),(.085,.435,.112),(.085,.392,.022)],[(.078,.182),(.058,.126),(.0235,.040),(.0185,.0225),(.0150,.0170)],(.039,.071),(.0148,.0192)),
 fore=([(.080,-.300,.71),(.090,-.215,.560),(.080,-.243,.335),(.080,-.243,.100),(.080,-.284,.022)],[(.052,.116),(.039,.070),(.0225,.0270),(.0170,.0200),(.0145,.0160)],(.0255,.036),(.0138,.0170)),
 tail=([(.49,.87),(.545,.835),(.575,.765),(.585,.69)],[(.022,.018),(.032,.018),(.030,.015),(.010,.006)]),
 ear=((.038,-.632,1.243),(.66,.30,.62),.172,.043),eye=(-.703,1.203,.0185),hoof=(.0175,.052,.038)),
elk=dict(voxel=.0118,tris=12000,coat=.085,
 torso=([(.775,1.15),(.63,1.18),(.36,1.13),(.02,1.10),(-.34,1.12),(-.58,1.165),(-.72,1.20)],[(.045,.065),(.172,.212),(.208,.262),(.225,.292),(.210,.312),(.160,.265),(.09,.15)]),
 neck=([(-.49,1.19),(-.65,1.315),(-.78,1.48),(-.875,1.64),(-.925,1.735)],[(.150,.255),(.122,.195),(.098,.146),(.083,.114),(.068,.086)]),
 head=([(-.855,1.728),(-.955,1.745),(-1.065,1.702),(-1.175,1.645),(-1.275,1.590),(-1.335,1.552)],[(.066,.080),(.081,.097),(.071,.086),(.055,.069),(.049,.057),(.036,.040)]),
 hind=([(.105,.54,1.18),(.138,.312,.915),(.118,.665,.580),(.118,.635,.165),(.118,.572,.032)],[(.114,.262),(.081,.182),(.0335,.057),(.0275,.0330),(.0215,.0250)],(.055,.100),(.0212,.0280)),
 fore=([(.112,-.450,1.06),(.130,-.330,.830),(.116,-.365,.490),(.116,-.365,.150),(.116,-.424,.032)],[(.074,.172),(.056,.101),(.0330,.0395),(.0250,.0295),(.0210,.0235)],(.0365,.052),(.0200,.0250)),
 tail=([(.74,1.255),(.785,1.215),(.805,1.150),(.808,1.10)],[(.026,.022),(.030,.022),(.024,.018),(.008,.006)]),
 ear=((.058,-.925,1.800),(.72,.34,.58),.215,.052),eye=(-1.030,1.738,.0235),hoof=(.0275,.082,.058)),
moose=dict(voxel=.0098,tris=17500,coat=.070,
 torso=([(.93,1.27),(.80,1.30),(.50,1.28),(.10,1.30),(-.33,1.37),(-.66,1.385),(-.86,1.38)],[(.08,.13),(.215,.275),(.250,.335),(.275,.385),(.262,.440),(.200,.360),(.12,.21)]),
 neck=([(-.58,1.43),(-.79,1.49),(-.97,1.575),(-1.09,1.645)],[(.175,.310),(.140,.235),(.118,.185),(.098,.142)]),
 head=([(-1.03,1.645),(-1.15,1.665),(-1.29,1.590),(-1.43,1.490),(-1.56,1.392),(-1.67,1.300),(-1.725,1.232)],[(.088,.110),(.104,.130),(.090,.112),(.076,.094),(.083,.104),(.081,.096),(.050,.052)]),
 hind=([(.130,.66,1.32),(.162,.400,1.045),(.142,.805,.675),(.142,.765,.200),(.142,.690,.042)],[(.126,.272),(.090,.190),(.0450,.074),(.0385,.0470),(.0310,.0360)],(.062,.112),(.0290,.0400)),
 fore=([(.150,-.550,1.22),(.165,-.400,.970),(.146,-.445,.560),(.146,-.445,.185),(.146,-.520,.042)],[(.092,.212),(.066,.122),(.0500,.0580),(.0385,.0450),(.0310,.0360)],(.052,.080),(.0285,.0370)),
 tail=([(.92,1.42),(.965,1.385),(.985,1.33),(.985,1.29)],[(.028,.022),(.028,.022),(.022,.016),(.008,.006)]),
 bell=([(-1.10,1.50),(-1.11,1.39),(-1.105,1.27),(-1.10,1.15)],[(.040,.105),(.036,.085),(.029,.058),(.015,.024)]),
 ear=((.078,-1.085,1.745),(.74,.42,.52),.245,.058),eye=(-1.245,1.668,.0235),hoof=(.036,.112,.078)),
fox=dict(voxel=.0033,tris=8500,coat=.066,
 torso=([(.225,.315),(.18,.315),(.09,.302),(0,.294),(-.10,.294),(-.175,.307),(-.215,.32)],[(.03,.035),(.052,.062),(.058,.068),(.060,.072),(.061,.079),(.050,.070),(.03,.045)]),
 neck=([(-.155,.315),(-.20,.350),(-.24,.385),(-.265,.410)],[(.048,.065),(.043,.053),(.038,.045),(.034,.038)]),
 head=([(-.245,.415),(-.275,.425),(-.31,.415),(-.345,.399),(-.385,.383),(-.405,.377)],[(.034,.035),(.044,.040),(.036,.034),(.0205,.0225),(.0130,.0145),(.0085,.0095)]),
 hind=([(.032,.165,.315),(.044,.095,.232),(.036,.215,.138),(.036,.205,.036),(.036,.170,.013)],[(.032,.064),(.024,.043),(.0100,.0150),(.0100,.0115),(.0120,.0105)],(.0145,.025),(.0088,.0108)),
 fore=([(.035,-.135,.275),(.038,-.10,.215),(.035,-.115,.125),(.035,-.115,.031),(.035,-.146,.013)],[(.022,.045),(.0160,.0250),(.0110,.0125),(.0100,.0110),(.0120,.0105)],(.0130,.017),(.0092,.0104)),
 tail=([(.205,.335),(.30,.300),(.42,.232),(.54,.185)],[(.020,.020),(.036,.036),(.045,.045),(.014,.014)]),
 ear=((.030,-.262,.452),(.36,.10,.92),.060,.0275),eye=(-.318,.4265,.0098)),
dog=dict(voxel=.0052,tris=11000,coat=.058,
 torso=([(.355,.505),(.29,.505),(.15,.485),(0,.465),(-.16,.460),(-.28,.478),(-.345,.505)],[(.045,.055),(.086,.102),(.090,.108),(.098,.124),(.102,.142),(.086,.125),(.05,.08)]),
 neck=([(-.24,.505),(-.32,.580),(-.385,.650),(-.42,.692)],[(.084,.118),(.078,.096),(.070,.080),(.062,.066)]),
 head=([(-.385,.705),(-.440,.724),(-.500,.710),(-.560,.680),(-.622,.660),(-.652,.651)],[(.058,.060),(.076,.070),(.064,.060),(.041,.043),(.0315,.033),(.0215,.023)]),
 hind=([(.055,.265,.50),(.074,.155,.365),(.062,.335,.205),(.062,.320,.055),(.062,.268,.020)],[(.054,.106),(.041,.070),(.0185,.027),(.0190,.0205),(.0250,.0190)],(.026,.041),(.0170,.0200)),
 fore=([(.060,-.215,.440),(.066,-.155,.335),(.060,-.182,.195),(.060,-.182,.048),(.060,-.230,.020)],[(.039,.074),(.028,.041),(.0210,.0235),(.0190,.0205),(.0255,.0190)],(.0235,.030),(.0182,.0195)),
 tail=([(.330,.545),(.430,.615),(.445,.715),(.355,.775),(.255,.735)],[(.028,.028),(.038,.038),(.044,.044),(.040,.040),(.016,.016)]),
 ear=((.046,-.418,.778),(.30,.10,.95),.088,.036),eye=(-.518,.733,.0135)),
squirrel=dict(voxel=.00125,tris=6500,coat=.034,
 torso=([(.060,.045),(.045,.052),(.02,.060),(-.01,.058),(-.035,.054),(-.05,.054),(-.06,.056)],[(.012,.014),(.024,.028),(.027,.032),(.024,.028),(.020,.023),(.017,.020),(.012,.014)]),
 neck=([(-.045,.057),(-.056,.064),(-.066,.071),(-.072,.076)],[(.016,.019),(.0155,.017),(.015,.016),(.0145,.0155)]),
 head=([(-.066,.078),(-.076,.082),(-.086,.080),(-.096,.075),(-.104,.071),(-.109,.069)],[(.0145,.015),(.0165,.0165),(.0145,.0145),(.0100,.0102),(.0068,.0072),(.0038,.0042)]),
 hind=([(.017,.042,.050),(.023,.018,.036),(.021,.050,.018),(.021,.036,.0075),(.021,.010,.0050)],[(.013,.022),(.0100,.0155),(.0050,.0064),(.0045,.0046),(.0050,.0042)],(.0065,.010),(.0044,.0048)),
 fore=([(.014,-.038,.046),(.017,-.028,.032),(.015,-.034,.018),(.015,-.036,.0075),(.015,-.050,.0050)],[(.008,.013),(.0062,.0082),(.0045,.0052),(.0041,.0043),(.0047,.0040)],(.0050,.0062),(.0041,.0043)),
 tail=([(.052,.048),(.086,.066),(.086,.112),(.058,.150),(.050,.185)],[(.009,.010),(.019,.016),(.024,.019),(.022,.017),(.010,.009)]),
 ear=((.0112,-.068,.0975),(.42,.25,.87),.0150,.0078),eye=(-.0875,.0852,.0044)))
P=SPEC[KIND]
# Build, judged against photographs of the living animals: torso, neck, head, head length, legs, tail.
BUILD=dict(deer=(1.06,1.30,1.17,.92,1.12,1.1),elk=(1.08,1.30,1.17,.90,1.14,1.1),moose=(1.05,1.15,1.15,.97,1.13,1.1),fox=(1.10,1.26,1.16,.86,1.16,1.25),squirrel=(1.12,1.20,1.24,.84,1.10,1.25),dog=(1.12,1.34,1.30,.90,1.36,1.25))[KIND]
grow=lambda part,k:(part[0],[(a*k,b*k) for a,b in part[1]])
P['torso']=grow(P['torso'],BUILD[0]); P['neck']=grow(P['neck'],BUILD[1]); P['tail']=grow(P['tail'],BUILD[5]); q0_=np.array(P['head'][0][1]); near=lambda q:tuple(q0_+(np.array(q)-q0_)*BUILD[3]) if q[0]<q0_[0] else q
P['head']=([near(q) for q in P['head'][0]],[(a*BUILD[2],b*BUILD[2]) for a,b in P['head'][1]]); P['eye']=(*near(P['eye'][:2]),P['eye'][2])
for k_ in('hind','fore'): p_,r_,m_,c_=P[k_]; P[k_]=(p_,[(a*BUILD[4],b*BUILD[4]) for a,b in r_],tuple(v*BUILD[4] for v in m_),tuple(v*BUILD[4] for v in c_))
COAT=P['coat']; SIDES=((1,'L'),(-1,'R'))
def tube(path,radii,bones,n=64,x=0):
    """Smooth tube with a skin weight for every station along it."""
    p=np.array([(x,*q) if len(q)==2 else q for q in path],float); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; L/=L[-1]
    t,C=G.spline(np.c_[L,p],n); _,R=G.spline(np.c_[L,radii],n,t); R=np.maximum(R,.003); T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]
    up=np.array([0,0,1.]) if abs(p[-1]-p[0])[1]>abs(p[-1]-p[0])[2]*.8 else np.array([0,1.,0]); up=np.array([0,-.75,.66]) if bones[0]=='neckA' else up
    B=up-T*(T@up)[:,None]; B/=np.linalg.norm(B,axis=1)[:,None]; W=np.array([np.interp(t,L,[1.*(b==name) for b in bones]) for name in NAMES]).T
    return dict(C=C,R=R,A=np.cross(B,T),B=B,T=T,W=W,end=np.r_[1,np.ones(n-2),1])
def leg(kind,m):
    p,r,mid,can=P[kind]; p=[(a*m,b,c) for a,b,c in p]; mix=lambda i,k:tuple(np.array(p[i])*(1-k)+np.array(p[i+1])*k)
    s='L' if m>0 else 'R'; b=('thigh','shin','cannon','foot') if kind=='hind' else ('arm','fore','pastern','paw')
    q=[p[0],mix(0,.5),p[1],mix(1,.42),p[2],mix(2,.22),mix(2,.75),p[3],mix(3,.6),p[4]]; rr=[r[0],tuple((np.array(r[0])*.62+np.array(r[1])*.45)),r[1],mid,r[2],can,can,r[3],r[4],tuple(np.array(r[4])*.95)]
    q[1]=tuple(np.array(q[1])+[0,(.018 if kind=='hind' else .0)*S/10,0])
    w=[b[0],b[0],None,b[1],None,b[2],b[2],None,b[3],b[3]]; return q,rr,w,[x+s for x in b],s
J=dict(hips=P['torso'][0][1],spine=P['torso'][0][3],chest=P['torso'][0][4],neckA=P['neck'][0][0],neckB=P['neck'][0][2] if len(P['neck'][0])>4 else P['neck'][0][1],head=P['head'][0][0],jaw=tuple(np.array(P['head'][0][1])-[0,P['head'][1][1][1]*.45]),tail=P['tail'][0][0])
B={'hips':(None,(0,*J['hips'])),'spine':('hips',(0,*J['spine'])),'chest':('spine',(0,*J['chest'])),'neckA':('chest',(0,*J['neckA'])),'neckB':('neckA',(0,*J['neckB'])),'head':('neckB',(0,*J['head'])),'jaw':('head',(0,*J['jaw'])),'tail':('hips',(0,*J['tail'])),'tailtip':('tail',(0,*P['tail'][0][1]))}
for m,s in SIDES:
    e=P['ear'][0]; B['ear'+s]=('head',(e[0]*m,e[1],e[2]))
    for kind,names,par in(('hind',('thigh','shin','cannon','foot'),'hips'),('fore',('arm','fore','pastern','paw'),'chest')):
        for i,n in enumerate(names): a=P[kind][0][i]; B[n+s]=(par if i==0 else names[i-1]+s,(a[0]*m,a[1],a[2]))
NAMES=list(B); IX={n:i for i,n in enumerate(NAMES)}
tubes=[]
n=len(P['neck'][0]); tubes+=[tube(*P['torso'],['hips','hips','hips','spine','chest','chest','chest']),tube(*P['neck'],['neckA','neckA','neckB','neckB','head'] if n==5 else ['neckA','neckB','neckB','head']),tube(*P['head'],['head']*len(P['head'][0])),tube(*P['tail'],['tail','tail','tailtip','tailtip','tailtip'][:len(P['tail'][0])])]
if 'bell' in P: tubes.append(tube(*P['bell'],['neckB']*4))
for m,s in SIDES:
    for kind in('hind','fore'):
        q,rr,w,b,_=leg(kind,m); t=tube(q,rr,['hips']*len(q),90); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.array(q),axis=0),axis=1))]; L/=L[-1]; u=np.linspace(0,1,90); W=np.zeros((90,len(NAMES))); names=[None if a is None else a+s for a in w]
        for k,nm in enumerate(names):
            if nm: W[:,IX[nm]]+=np.interp(u,L,[1.*(j==k) + (.5 if names[j] is None and abs(j-k)==1 else 0) for j in range(len(q))])
        t['W']=W/W.sum(1,keepdims=True); tubes.append(t)
# ---- one skin ----
V=[];F=[];k=0; a=np.arange(28)*2*np.pi/28
for t in tubes:
    ring=t['C'][:,None]+t['A'][:,None]*(t['R'][:,:1]*np.sin(a))[...,None]+t['B'][:,None]*(t['R'][:,1:]*np.cos(a))[...,None]; nv=len(ring); caps=np.array([t['C'][0]-t['T'][0]*t['R'][0].min()*.7,t['C'][-1]+t['T'][-1]*t['R'][-1].min()*.7])
    v=np.r_[ring.reshape(-1,3),caps]; f=G.outward(ring); f+=[[nv*28,(i+1)%28,i] for i in range(28)]+[[nv*28+1,(nv-1)*28+i,(nv-1)*28+(i+1)%28] for i in range(28)]; V.append(v*S); F+=[[i+k for i in q] for q in f]; k+=len(v)
o=G.mesh('b',np.concatenate(V),F)
d=o.modifiers.new('r','REMESH'); d.mode='VOXEL'; d.voxel_size=P['voxel']*S
q=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; V=np.array([v.co[:] for v in q.vertices])/S; F=np.array([p.vertices[:] for p in q.polygons]); bpy.data.objects.remove(o)
def field(V):
    """Distance to every tube in units of its own radius, with the nearest station."""
    D=[];I=[]
    for t in tubes:
        best=np.full(len(V),1e9); at=np.zeros(len(V),int)
        for lo in range(0,len(V),4000):
            r=V[lo:lo+4000,None]-t['C'][None]; e=np.sqrt((np.einsum('ijk,jk->ij',r,t['A'])/t['R'][:,0])**2+(np.einsum('ijk,jk->ij',r,t['B'])/t['R'][:,1])**2+(np.einsum('ijk,jk->ij',r,t['T'])/t['R'].mean(1))**2); at[lo:lo+4000]=e.argmin(1); best[lo:lo+4000]=e.min(1)
        D.append(best);I.append(at)
    return np.array(D),np.array(I)
E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]),1),axis=0); deg=np.bincount(E.ravel(),minlength=len(V))[:,None]
D,_=field(V); thin=st(1.6,1.0,D[5 if 'bell' in P else 4:].min(0))*st(.62,.50,V[:,2]/P['torso'][0][3][1]); headish=st(1.35,1.0,D[2]); keep=1-np.maximum(.86*thin,.72*headish)
def smooth(V,w,n):
    for _ in range(n):
        A=np.zeros_like(V); np.add.at(A,E[:,0],V[E[:,1]]); np.add.at(A,E[:,1],V[E[:,0]]); V=V+(A/deg-V)*(w[:,None]*.6)
    return V
V=smooth(V,keep,26 if KIND!='moose' else 60); V=smooth(V,np.full(len(V),.8),3)
def normals(V,F):
    n=np.zeros_like(V); F=np.asarray(F)
    for a in range(1,F.shape[1]-1):
        c=np.cross(V[F[:,a]]-V[F[:,0]],V[F[:,a+1]]-V[F[:,0]]); [np.add.at(n,F[:,i],c) for i in(0,a,a+1)]
    return n/np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-12)
g=lambda V,c,r:np.exp(-(((V-np.array(c))/np.array(r))**2).sum(1))
def pair(V,c,r): return g(V,c,r)+g(V,(-c[0],c[1],c[2]),r)
# Muscle and bone under the coat: shoulder blade, haunch, flank hollow, ribs, brow, cheek and nostril.
N=normals(V,F); u=P['torso'][1][3][1]/.192; hp,hk=P['hind'][0][0],P['hind'][0][1]; sh,el=P['fore'][0][0],P['fore'][0][1]; w=P['torso'][1][3][0]; mid=P['torso'][0][3]; ey=P['eye']; hd=[np.array(q) for q in P['head'][0]]; hr=P['head'][1]
bump=.011*u*pair(V,(w*.9,sh[1]+.02*u,sh[2]+.06*u),(.08*u,.075*u,.12*u))-(.009 if KIND!='elk' else .003)*u*pair(V,(w*.95,sh[1]+.135*u,sh[2]+.05*u),(.08*u,.035*u,.14*u))+.012*u*pair(V,(w*.85,hp[1]-.02*u,hp[2]-.03*u),(.08*u,.10*u,.11*u))-(.016 if KIND!='elk' else .006)*u*pair(V,(w*.95,hp[1]-.185*u,mid[1]+.02*u),(.09*u,.055*u,.10*u))
bump+=(.0006 if KIND in('deer','elk') else .0)*u*np.sin(V[:,1]/u*95+V[:,2]/u*30)*pair(V,(w,-.05*u,mid[1]),(.09*u,.14*u,.10*u))
q=lambda i,k=0:hd[i]*(1-k)+hd[min(i+1,len(hd)-1)]*k
bump+=.006*u*pair(V,(hr[2][0]*.9,ey[0]+.012*u,ey[1]+.018*u),(.02*u,.022*u,.011*u))-.006*u*pair(V,(hr[2][0]*.95,ey[0]-.03*u,ey[1]-.012*u),(.018*u,.022*u,.014*u))+.005*u*pair(V,(hr[1][0]*.95,ey[0]+.035*u,ey[1]-.05*u),(.02*u,.035*u,.028*u))
tip=hd[-1]; no=(hr[-1][0]*.62,tip[0]-hr[-1][0]*.55,tip[1]+hr[-1][1]*.35); bump-=(.007 if KIND!='moose' else .020)*u*pair(V,no,(.0085*u,.0085*u,.0065*u))*(1 if KIND!='moose' else .8)
if KIND=='moose':
    bump+=.055*g(V,(0,-.36,1.80),(.16,.24,.14))+.014*g(V,(0,-1.52,1.50),(.10,.13,.07))
    bump+=.010*pair(V,(.07,-1.665,1.30),(.05,.040,.045))-.012*pair(V,(.095,-1.50,1.335),(.05,.075,.028))+.009*g(V,(0,-1.60,1.205),(.07,.06,.030))+.010*pair(V,(.11,-1.22,1.53),(.05,.085,.055))
    fk,hk_,ff,hf=[P[a][0][b] for a,b in(('fore',2),('hind',2),('fore',3),('hind',3))]
    # Flat, square knees; a hock drawn up into its point; the tendon standing clear of the bone; round fetlocks.
    bump+=.011*pair(V,(fk[0],fk[1]-.055,fk[2]+.012),(.042,.030,.050))+.008*pair(V,(fk[0]+.045,fk[1],fk[2]),(.022,.050,.045))+.007*pair(V,(fk[0]-.045,fk[1],fk[2]),(.022,.050,.045))+.012*pair(V,(fk[0],fk[1]+.060,fk[2]+.030),(.030,.026,.034))-.006*pair(V,(fk[0],fk[1]-.04,fk[2]-.085),(.05,.05,.026))
    bump+=.026*pair(V,(hk_[0],hk_[1]+.075,hk_[2]+.055),(.034,.034,.050))+.008*pair(V,(hk_[0]+.045,hk_[1]-.01,hk_[2]),(.022,.055,.050))+.007*pair(V,(hk_[0]-.045,hk_[1]-.01,hk_[2]),(.022,.055,.050))
    for a_,z0,z1 in((fk,fk[2]-.10,ff[2]+.06),(hk_,hk_[2]-.10,hf[2]+.06)): bump-=.0065*st(z0+.03,z0-.03,V[:,2])*st(z1-.03,z1+.03,V[:,2])*st(.55,.95,np.abs(N[:,0]))*np.exp(-((V[:,1]-(a_[1]+.012))/.013)**2)
    for a_ in(ff,hf): bump+=.009*pair(V,(a_[0],a_[1]+.030,a_[2]),(.040,.030,.032))
if KIND in('deer','elk'): bump+=.026*u*g(V,(0,sh[1]+.0*u,mid[1]+P['torso'][1][3][1]+.03*u),(.075*u,.15*u,.10*u))-.012*u*g(V,(0,hp[1]-.02*u,mid[1]+P['torso'][1][3][1]),(.12*u,.13*u,.09*u))
V=V+N*bump[:,None]*1.35
def comma(V):
    """How deep inside a moose nostril a point is: 1 in the middle, 0 at the rim."""
    a=(V[:,1]+1.668)*.80-(V[:,2]-1.300)*.60; b=(V[:,1]+1.668)*.60+(V[:,2]-1.300)*.80; return np.sqrt((a/.040)**2+((b-9*a*a)/.019)**2)+(np.abs(V[:,0])<.03)*9
if KIND=='moose': k_=comma(V); N=normals(V,F); V=V+N*(-.030*st(1.05,.35,k_)+.010*np.exp(-((k_-1.45)/.36)**2))[:,None]
o=G.mesh('b',V*S,F); d=o.modifiers.new('t','TRIANGULATE'); d=o.modifiers.new('d','DECIMATE'); d.ratio=P['tris']/(len(F)*2); d.use_symmetry=True; d.symmetry_axis='X'
q_=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; V=np.array([v.co[:] for v in q_.vertices])/S; F=np.array([p.vertices[:] for p in q_.polygons]); bpy.data.objects.remove(o); N=normals(V,F)
D,I=field(V); score=np.exp(-5*np.maximum(D-.85,0)); W=sum(score[i][:,None]*tubes[i]['W'][I[i]] for i in range(len(tubes)))
for m,s in SIDES:                                     # left and right legs never pull on each other
    for n in NAMES:
        if n[-1]==s and n[:-1] in('thigh','shin','cannon','foot','arm','fore','pastern','paw'): W[:,IX[n]]*=st(-.02*u,.02*u,V[:,0]*m)
axis=np.interp(V[:,1],[h[0] for h in hd[::-1]],[h[1] for h in hd[::-1]]); jaw=st(-.12*u*.1,-.30*hr[3][1],V[:,2]-axis)*st(hd[1][0],hd[3][0],V[:,1])*st(1.5,1.1,D[2])*.85; W[:,IX['jaw']]+=W[:,IX['head']]*jaw; W[:,IX['head']]*=1-jaw
W[W<.03*W.max(1,keepdims=True)]=0; W/=W.sum(1,keepdims=True); top=np.argsort(-W,1)[:,:4]; Z=np.zeros_like(W); np.put_along_axis(Z,top,np.take_along_axis(W,top,1),1); W=Z/Z.sum(1,keepdims=True)
# ---- coat: colour and length ----
lin=lambda c:((np.array(c)+.055)/1.055)**2.4
mix=lambda C,c,w:C*(1-np.clip(w,0,1)[:,None])+lin(c)*np.clip(w,0,1)[:,None] if isinstance(c,tuple) else C*(1-np.clip(w,0,1)[:,None])+c*np.clip(w,0,1)[:,None]
y,z=V[:,1],V[:,2]; nz=N[:,2]; back=mid[1]+P['torso'][1][3][1]; belly=mid[1]-P['torso'][1][3][1]; legz=st(belly*1.02,belly*.80,z); low=st(P['hind'][0][2][2]*1.15,P['hind'][0][2][2]*.8,z); onhead=st(1.5,1.15,D[2]); onneck=st(1.7,1.1,D[1])*(1-onhead); rump=P['torso'][0][0][0]; inner=st(-.2,-.75,N[:,0]*np.sign(V[:,0]))*legz
grain=.5+.5*np.sin(V[:,0]*61/u+y*47/u)*np.sin(z*53/u+y*23/u+1.3); T3=D[3]; ontail=st(1.45,1.1,T3); tip2=hd[-2]; snout=st(1,0,np.hypot(y-tip[0],z-tip[1])/(.085*u)); muzzle=lambda r:st(1.15,.75,np.sqrt(((y-(tip[0]+.012*u))/(r*u))**2+((z-tip[1])/(r*u))**2)); eyes=lambda r:np.maximum(st(1.2,.6,np.hypot(y-ey[0],z-ey[1])/(r*u)),0)*onhead*st(.2,.5,np.abs(N[:,0]))
if KIND=='deer':
    C=np.tile(lin((.53,.45,.37)),(len(V),1)); C=mix(C,(.38,.32,.26),.65*st(.15,.95,nz)*st(.72,.92,z)); C=mix(C,(.60,.52,.43),.35*grain); C=mix(C,(.56,.47,.37),.5*legz); C=mix(C,(.93,.91,.87),st(-.35,-.85,nz)*st(.60,.70,z)*st(-.28,-.18,y)*(1-onneck)); C=mix(C,(.90,.87,.82),.85*inner*st(.36,.48,z))
    C=mix(C,(.95,.94,.92),st(.455,.50,y)*st(.52,.62,z)*st(.15,.6,N[:,1])*st(.11,.07,np.abs(V[:,0]))); C=mix(C,(.94,.92,.88),1.0*g(V,(0,-.665,1.085),(.050,.045,.050))); C=mix(C,(.86,.83,.78),.7*onneck*st(.35,.8,-nz)*st(.95,1.12,z))
    C=mix(C,(.34,.28,.23),.75*onhead*st(.35,.9,nz)*st(-.80,-.70,y)); C=mix(C,(.90,.88,.85),.85*eyes(.034)); C=mix(C,(.92,.90,.87),onhead*st(.030,.018,np.abs(y+.842+.35*(z-1.1)))); C=mix(C,(.92,.90,.87),onhead*st(-.35,-.8,nz)*st(-.86,-.80,y)); C=mix(C,(.40,.31,.23),.9*ontail*st(.2,.7,N[:,1])); C=mix(C,(.97,.96,.95),ontail*st(.35,-.1,N[:,1]))
    L=np.full(len(V),.019); L+=.008*onneck; L+=.011*ontail+.006*st(-.4,-.9,nz)*(1-legz); L*=1-.70*legz; L*=1-.62*onhead
elif KIND=='elk':
    C=np.tile(lin((.70,.60,.47)),(len(V),1)); C=mix(C,(.79,.70,.57),.4*grain*st(-.2,.5,nz)); C=mix(C,(.50,.42,.33),.55*st(.3,-.5,nz)); C=mix(C,(.27,.20,.155),st(.40,-.10,nz)*st(1.0,.86,z)*.8); C=mix(C,(.27,.205,.16),.92*legz); C=mix(C,(.42,.33,.25),.5*low)
    neckness=np.clip(onneck+st(-.50,-.68,y),0,1); C=mix(C,(.235,.165,.12),.96*neckness*st(-.30,-.52,y)); C=mix(C,(.20,.14,.105),.6*neckness*st(.2,-.7,nz)); C=mix(C,(.30,.215,.16),.92*onhead); C=mix(C,(.41,.31,.23),.5*onhead*st(.3,.9,nz)*st(-1.02,-1.12,y)); C=mix(C,(.45,.35,.27),.6*eyes(.036))
    edge=np.sqrt(((y-.74)/.135)**2+((z-1.20)/.215)**2+(V[:,0]/.19)**2); C=mix(C,(.24,.18,.14),.75*st(1.28,1.08,edge)*st(.45,.6,y)*.6); C=mix(C,(.88,.80,.65),st(1.24,.84,edge)); C=mix(C,(.88,.79,.63),ontail)
    L=np.full(len(V),.024); L+=.052*neckness*st(.55,-.35,nz)*st(-.42,-.62,y)*st(-.98,-.86,y)+.016*neckness; L*=1-.72*legz; L*=1-.68*onhead; L=np.maximum(L,.0055)
elif KIND=='fox':
    C=np.tile(lin((.74,.40,.17)),(len(V),1)); C=mix(C,(.56,.27,.12),.6*st(.2,.95,nz)); C=mix(C,(.83,.56,.32),.35*grain*st(.6,-.2,nz)); C=mix(C,(.93,.90,.86),st(-.3,-.85,nz)*st(.225,.25,z)*(1-ontail)); front=st(-.13,-.20,y); C=mix(C,(.95,.93,.90),front*st(-.02,-.55,nz)*(1-onhead)); C=mix(C,(.10,.08,.075),np.where(y<0,st(.225,.13,z),st(.165,.09,z))*(1-ontail))
    C=mix(C,(.96,.95,.93),onhead*st(.004,-.010,z-axis)*st(-.255,-.285,y)); C=mix(C,(.30,.17,.10),.55*eyes(.060)*st(-.30,-.335,y)); C=mix(C,(.62,.32,.14),.45*ontail*grain); C=mix(C,(.16,.11,.09),.35*ontail*st(.38,.47,y)); C=mix(C,(.97,.96,.94),ontail*st(.468,.492,y))
    C=mix(C,(.50,.40,.31),.55*st(.02,.16,y)*st(.1,.9,nz)); L=np.full(len(V),.030); L+=.016*st(-.03,-.17,y)*(1-onhead)*st(.5,-.4,nz)+.036*ontail*st(.21,.30,y); L=np.where(onhead>.5,np.maximum(.016+.022*st(-.285,-.262,y)*st(.02,-.02,z-axis),.0),L); L*=1-.80*st(.22,.14,z)*(1-ontail); L*=1-.66*onhead*st(-.27,-.33,y); L*=1-.25*onhead
elif KIND=='dog':
    # A young husky: slate saddle, white below, a white face with a dark cap and brow, a plumed tail.
    side_=st(-.45,.15,nz); C=np.tile(lin((.95,.94,.92)),(len(V),1)); top_=np.clip(side_*st(belly+.02,mid[1]+.02,z)*(1-legz),0,1)*(1-onhead)*(1-ontail); C=mix(C,(.44,.44,.47),top_); C=mix(C,(.17,.175,.20),top_*st(mid[1]+.02,back-.02,z)); C=mix(C,(.62,.60,.58),.35*grain*top_)
    C=mix(C,(.30,.31,.34),.75*st(.34,.27,z)*0); C=mix(C,(.40,.40,.43),.7*np.maximum(st(.10,.0,np.abs(z-.40)),0)*st(.05,.075,np.abs(V[:,0]))*st(-.1,.5,np.abs(N[:,0]))*(1-onhead)*(1-ontail)*st(.30,.36,z))
    cap=onhead*st(ey[1]-.012,ey[1]+.026,z+.35*(np.abs(V[:,0])-.03))*st(-.565,-.525,y); C=mix(C,(.155,.16,.185),cap); C=mix(C,(.155,.16,.185),onhead*st(.052,.070,np.abs(V[:,0]))*st(ey[1]-.05,ey[1]-.01,z)*st(-.50,-.46,y)); C=mix(C,(.155,.16,.185),.85*onhead*st(.012,.004,np.abs(V[:,0]))*st(-.60,-.54,y)*st(.2,.6,nz))
    C=mix(C,(.97,.96,.95),pair(V,(.026,ey[0]-.004,ey[1]+.026),(.016,.022,.011))*1.2); C=mix(C,(.17,.175,.20),onneck*st(.0,.6,nz)*(1-onhead)); C=mix(C,(.20,.205,.23),ontail*st(.65,.2,np.hypot(y-.36,z-.70)/.10)*0+ontail*st(-.1,.5,N[:,1]*.6+nz*.5)*.9)
    L=np.full(len(V),.026); L+=.012*st(-.05,-.22,y)*(1-onhead)*st(.6,-.4,nz)+.030*ontail*st(.55,.62,z); L*=1-.58*st(.30,.14,z)*(1-ontail); L*=1-.58*onhead; L*=1-.35*onhead*st(-.50,-.56,y); L*=1-.75*st(.040,.012,np.abs((z-.604)*.72+(y+.338)*-.70))*st(1.7,1.2,D[1])
elif KIND=='squirrel':
    C=np.tile(lin((.47,.39,.32)),(len(V),1)); C=mix(C,(.55,.36,.22),.55*st(.3,.95,nz)); C=mix(C,(.62,.42,.27),.6*legz); C=mix(C,(.38,.32,.27),.35*grain); C=mix(C,(.95,.93,.90),st(-.1,-.7,nz)*(1-ontail)); C=mix(C,(.94,.91,.87),onhead*st(.0,-.005,z-axis+.002)); C=mix(C,(.95,.92,.87),.95*eyes(.050)); C=mix(C,(.56,.36,.20),.9*ontail); C=mix(C,(.17,.13,.10),.7*ontail*st(.45,.95,np.abs(N[:,0]))); C=mix(C,(.62,.36,.20),.6*st(.022,.012,z)*(1-ontail))
    L=np.full(len(V),.0062); L+=.0150*ontail*st(.050,.080,z); L*=1-.70*st(.028,.012,z)*(1-ontail); L*=1-.55*onhead
else:
    C=np.tile(lin((.215,.165,.135)),(len(V),1)); C=mix(C,(.43,.32,.23),.72*st(-.05,.75,nz)*st(-1.0,-.6,y)*(.75+.25*grain)); C=mix(C,(.30,.24,.20),.30*grain); C=mix(C,(.135,.105,.09),.6*st(-.1,-.8,nz)*(1-legz)); C=mix(C,(.40,.35,.30),.55*legz); C=mix(C,(.57,.52,.46),.85*st(.86,.62,z)); C=mix(C,(.62,.57,.51),.6*inner)
    C=mix(C,(.255,.195,.155),.8*onhead); C=mix(C,(.40,.325,.27),.62*onhead*st(-1.42,-1.62,y)); C=mix(C,(.13,.10,.085),.7*eyes(.024)); C=mix(C,(.13,.10,.085),.7*st(1.6,1.1,D[4]))
    L=np.full(len(V),.036); L+=.028*st(.2,.9,nz)*st(-.05,-.35,y)*st(-1.1,-.7,y); L-=.014*st(1.7,1.0,D[4])*(1+.6*st(1.36,1.20,z))+.012*onneck; L*=1-.74*legz; L*=1-.60*onhead; L=np.maximum(L,.011)
nose=muzzle({'deer':.030,'elk':.034,'moose':.022,'fox':.034,'squirrel':.013,'dog':.036}[KIND])*st(-.25,.25,z-tip[1]+.012*u+.0*y) if KIND!='moose' else .8*g(V,(0,tip[0]-.02,tip[1]+.05),(.022,.03,.035)); nose=nose*onhead*st(.02,-.01,y-(tip[0]+.028*u))
hole=np.clip(pair(V,no,(.0095*u,.010*u,.0075*u))*1.3,0,1); mouth=onhead*st(.0052*u,.002*u,np.abs(z-(np.interp(y,[tip[0],hd[-3][0]],[tip[1]-.35*hr[-1][1],hd[-3][1]-.55*hr[-3][1]]))))*st(hd[-3][0]+.01*u,hd[-3][0]-.02*u,y)*st(.3,.0,nz)
C=mix(C,(.085,.075,.075),nose*(.95 if KIND!='moose' else .6)); hole=st(1.1,.6,comma(V)) if KIND=='moose' else hole; C=mix(C,(.035,.03,.03),hole); C=mix(C,(.12,.10,.09),.75*mouth); L*=1-.95*np.clip(nose+hole,0,1); L*=1-.5*mouth
# Creases and hollows see less sky: bake that softly into the colour.
from mathutils.bvhtree import BVHTree
from mathutils import Vector
tree=BVHTree.FromPolygons(V.tolist(),F.tolist()); rays=np.random.default_rng(4).normal(size=(40,3)); rays/=np.linalg.norm(rays,axis=1)[:,None]; sky=np.zeros(len(V)); reach_=.45*u
for i in range(len(V)):
    d_=rays*np.sign(rays@N[i])[:,None]; w_=(d_@N[i])*(1+.7*d_[:,2]); o_=Vector(V[i]+N[i]*.003*u); sky[i]=sum(a for a,d3 in zip(w_,d_) if tree.ray_cast(o_,Vector(d3),reach_)[0] is None)/w_.sum()
sky=np.nan_to_num(sky,nan=1.)
Ed=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0); dg=np.bincount(Ed.ravel(),minlength=len(V))
for _ in range(3): a_=np.zeros(len(V)); np.add.at(a_,Ed[:,0],sky[Ed[:,1]]); np.add.at(a_,Ed[:,1],sky[Ed[:,0]]); sky=.4*sky+.6*a_/dg
C=C*(.42+.62*np.clip(sky,0,1)**.8)[:,None]
# ---- eyes sit just proud of the socket ----
def side(yy,zz): i=np.hypot(y-yy,z-zz)<.022*u; return V[i,0].max()
ex=side(ey[0],ey[1]); er=ey[2]; eyeat=[(m*(ex-er*.52),ey[0],ey[1]) for m,_ in SIDES]
for e in eyeat: k_=np.linalg.norm(V-e,axis=1)/er; C=mix(C,(.06,.045,.04),st(1.55,1.12,k_) if KIND not in('fox','dog') else st(2.0,1.25,k_)); L*=1-.97*(st(1.9,1.2,k_) if KIND!='fox' else st(2.6,1.7,k_))
sets=[(V,F,N,C,L,W)]
def one(n,count): w=np.zeros((count,len(NAMES))); w[:,IX[n]]=1; return w
# Leaf ears: outside, rim and pale bowl in one closed strip.
base,axis_,EL,EW=P['ear']
for m,s in SIDES:
    nv,nu=24,20; t=np.linspace(0,1,nv); T0=np.array([axis_[0]*m,axis_[1],axis_[2]]); T0/=np.linalg.norm(T0); bend=np.array([-.10*m,.02,.16])*EL; c0=np.array([base[0]*m,base[1],base[2]])-T0*EL*.06; path=c0+T0*(t*EL)[:,None]+bend*((t**2)[:,None]); T=np.gradient(path,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]
    wd=EW*(np.sin(np.pi*np.clip(t*.79+.17,0,1))**.75*(1-t**7) if KIND not in('fox','dog') else 1.12*(1-t**1.35)**.85*st(-.35,.12,t))+.002*u; out=np.tile([m*.38,-.86,-.10],(nv,1)); out-=T*(out*T).sum(1)[:,None]; out/=np.linalg.norm(out,axis=1)[:,None]; A=np.cross(T,out); a=np.arange(nu)*2*np.pi/nu; c,sn=np.cos(a),np.sin(a); bowl=.72*wd[:,None]*c**2
    Q=path[:,None]+A[:,None]*(wd[:,None]*c)[...,None]+out[:,None]*(bowl+.0035*u*sn)[...,None]; Q[-1]=Q[-1].mean(0); E_=Q.reshape(-1,3); Fe=np.array(G.quads(nv,nu)); n=normals(E_,Fe)
    if (n*(E_-np.repeat(Q.mean(1),nu,0))).sum(1).mean()<0: Fe=Fe[:,::-1]; n=-n
    Fe=np.r_[Fe[:,[0,1,2]],Fe[:,[0,2,3]]]
    inn=(np.tile(sn,nv)>.1); tt=np.repeat(t,nu); cc=np.tile(np.abs(c),nv); outc,rim,inc={'deer':((.42,.35,.29),(.20,.165,.14),(.88,.84,.79)),'elk':((.33,.24,.18),(.16,.115,.09),(.66,.57,.46)),'moose':((.25,.19,.155),(.13,.10,.085),(.44,.38,.33)),'fox':((.13,.10,.09),(.09,.07,.065),(.86,.80,.72)),'squirrel':((.45,.35,.28),(.28,.20,.15),(.74,.62,.52)),'dog':((.15,.155,.18),(.12,.12,.135),(.90,.84,.80))}[KIND]
    Ce=np.where(inn[:,None],lin(inc),lin(outc)); Ce=mix(Ce,rim,.85*st(.78,.99,tt)); Ce=mix(Ce,rim,.6*st(.86,1,cc)); Ce=mix(Ce,(.30,.22,.19),.55*inn*st(.5,.1,cc)*st(.75,.3,tt)); Le=np.where(inn,.010*u*st(.25,.8,cc)+.0015,.0060*u)*(1-.4*tt); b0=st(.12,.0,tt); we=np.zeros((len(E_),len(NAMES))); we[:,IX['ear'+s]]=1-b0; we[:,IX['head']]=b0; sets.append((E_,Fe,n,Ce,Le,we))
ad=bpy.data.armatures.new('Rig'); rig=bpy.data.objects.new('Rig',ad); sc.collection.objects.link(rig); bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT')
for n,(p,h) in B.items(): e=ad.edit_bones.new(n); e.head=h; e.tail=np.array(h)+[0,0,.05]; e.parent=ad.edit_bones[p] if p else None
bpy.ops.object.mode_set(mode='OBJECT')
def build(name,sets,rough):
    V,N,C,L,W=[np.concatenate([s[i] for s in sets]) for i in(0,2,3,4,5)];F=[];k=0
    for s in sets: F+=(np.asarray(s[1])+k).tolist();k+=len(s[0])
    ob=G.mesh(name,V,F); m=ob.data; mt=bpy.data.materials.new(name); mt.use_nodes=True; b=mt.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=rough; m.materials.append(mt); m.shade_smooth(); at=m.color_attributes.new('Color','FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.nan_to_num(np.clip(np.c_[C,L/COAT],0,.999)).astype(np.float32).ravel()); m.normals_split_custom_set_from_vertices(N.tolist())
    for k,n in enumerate(NAMES):
        ii=np.where(W[:,k]>.004)[0]
        if len(ii):
            gr=ob.vertex_groups.new(name=n)
            for i in ii: gr.add([int(i)],float(W[i,k]),'REPLACE')
    ob.parent=rig; ob.modifiers.new('Armature','ARMATURE').object=rig; print(name,len(V),sum(len(f)-2 for f in F))
build('fur',sets,.95)
def ball(c,r,color,seg=20):
    t=np.linspace(0,np.pi,seg//2+1); a=np.arange(seg)*2*np.pi/seg; n=np.stack([np.sin(t)[:,None]*np.cos(a),np.sin(t)[:,None]*np.sin(a),np.repeat(np.cos(t)[:,None],seg,1)],2); Q=(n*r+c).reshape(-1,3); return Q,np.array(G.outward(Q.reshape(len(t),seg,3))),n.reshape(-1,3),np.tile(lin(color),(len(Q),1)),np.zeros(len(Q)),one('head',len(Q))
if KIND=='dog': build('nose',[ball(np.array([0,tip[0]-hr[-1][0]*.62,tip[1]+hr[-1][1]*.38]),np.array([.0195,.0135,.0145]),(.075,.07,.075),20)],.32)
eyes_=[ball(np.array(e),np.array([.93,1.06,1])*er,{'fox':(.60,.34,.09),'dog':(.42,.66,.86)}.get(KIND,(.075,.048,.036)),48 if KIND in('fox','dog') else 20) for e in eyeat]
if KIND in('fox','dog'):                              # amber iris, dark rim and an upright pupil
    for (m,_),e in zip(SIDES,eyes_):
        o_=np.array([m*.80,-.58,.12]); o_/=np.linalg.norm(o_); n_=e[2]; f_=n_@o_; s_=np.cross(o_,[0,0,1]); s_/=np.linalg.norm(s_); a_=np.hypot((n_@s_)*(1.5 if KIND=='fox' else 1),n_@np.cross(s_,o_)); e[3][:]=mix(mix(e[3],(.05,.035,.03),st(.80,.68,f_)),(.02,.018,.018),(st(.42,.34,a_) if KIND=='fox' else st(.60,.52,a_))*(f_>0))
build('eyes',eyes_,.05)
# ---- cloven hooves: two curved toes each ----
hoof=[]; hw,hl,hh=P.get('hoof',(0,0,0))
for m,s in SIDES if hw else ():
    for kind,b in(('hind','foot'),('fore','paw')):
        f,t=[np.array(v)*[m,1,1] for v in P[kind][0][3:5]]
        for k in(1,-1):
            c=t+[k*hw*.54,0,0]; rows=[]; r=P[kind][1][4]
            if KIND=='moose': hoof.append((*ball(f+[k*.022,P[kind][1][3][1]-.003,-.034],np.array([.011,.011,.022]),(.115,.095,.08),10)[:5],one(b+s,60)))
            for i,h in enumerate(np.linspace(0,1,8)):
                ln=hl*(.50*(1-h)+.30*h); cy=c[1]-hl*.30*(1-h)**1.3+hl*.08*h; a=np.arange(16)*2*np.pi/16; fr=np.sin(a); x=np.cos(a)*hw*.50*(1-.10*h)*(1-.50*np.clip(-fr,0,1)**2*(1-h*.5)); rows.append(np.stack([c[0]+x-k*hw*.16*np.clip(-fr,0,1)*(1-h),cy+fr*ln,np.full(16,h*hh)],1))
            Q=np.array(rows); Q=np.concatenate([Q[:1]*0+Q[0].mean(0),Q,Q[-1:]*0+Q[-1].mean(0)]); q0=Q.reshape(-1,3); Fh=np.array(G.outward(Q)); hoof.append((q0,Fh,normals(q0,Fh),np.tile(lin((.115,.095,.08)),(len(q0),1))*(.75+.5*np.repeat(np.linspace(0,1,len(Q)),16))[:,None],np.zeros(len(q0)),one(b+s,len(q0))))
if KIND=='dog':                                       # a red collar with a brass tag
    c0=np.array([0,-.342,.600]); d_=np.array([0,-.70,.72]); d_/=np.linalg.norm(d_); s_=np.array([1.,0,0]); f_=np.cross(d_,s_); a=np.arange(40)*2*np.pi/40; pts=c0+s_*(np.cos(a)*.103)[:,None]+f_*(np.sin(a)*.119)[:,None]; out_=s_*(np.cos(a))[:,None]+f_*(np.sin(a))[:,None]
    Q=np.array([[p+o_*x_+d_*y_ for x_,y_ in((.004,-.013),(.004,.013),(-.004,.013),(-.004,-.013))] for p,o_ in zip(pts,out_)]); q0=Q.reshape(-1,3); fc=np.array([[i*4+j,i*4+(j+1)%4,((i+1)%40)*4+(j+1)%4,((i+1)%40)*4+j] for i in range(40) for j in range(4)]); nn=normals(q0,fc)
    if ((q0-c0)*nn).sum(1)[::4].mean()<0: fc=fc[:,::-1]; nn=normals(q0,fc)
    w_=one('neckA',160)*.5+one('neckB',160)*.5; low_=pts[pts[:,2].argmin()]; tag=ball(low_+np.array([0,-.012,-.024]),np.array([.019,.005,.019]),(.86,.62,.22),16)
    build('collar',[(q0,fc,nn,np.tile(lin((.74,.10,.10)),(160,1)),np.zeros(160),w_),(*tag[:5],one('neckA',len(tag[0]))*.5+one('neckB',len(tag[0]))*.5)],.45)
if KIND in('fox','squirrel','dog'):
    wh=[]; nz_=hd[-2]; ln=.052*u if KIND!='squirrel' else .021
    for m in(1,-1):
        for i in range(5):
            p=np.array([hr[-2][0]*.8*m,nz_[0]+.004*i*u,nz_[1]+.004*u*(i-2)]); d_=np.array([.92*m,.10+.12*i,-.18+.12*i]); Q=G.sweep([p,p+d_*ln*.7,p+d_*ln*1.4,p+d_*ln*2-[0,0,.12*ln]],[(0,.0012*u,.0012*u),(1,.0003*u,.0003*u)],7,4); q0=Q.reshape(-1,3); f_=np.array(G.outward(Q)); wh.append((q0,f_,normals(q0,f_),np.tile(lin((.12,.10,.09)),(28,1)),np.zeros(28),one('head',28)))
    build('whiskers',wh,.6)
if hoof: build('hoof',hoof,.55)
# ---- antlers ----
horn=[]
def beam(p,r,nv=34,nu=12,light=.0):
    p=np.array(p,float); L_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; L_/=L_[-1]; Q=G.sweep(p,np.c_[np.linspace(0,1,len(r)),r,r],nv,nu,up=(0,.6,.8)); t=np.linspace(0,1,nv); a=np.arange(nu)*2*np.pi/nu; c=Q.mean(1,keepdims=True)
    rad=np.linalg.norm(Q-c,axis=2,keepdims=True); Q=c+(Q-c)*(1+(.085*np.sin(a*3+t[:,None]*9)+.05*np.sin(a*5-t[:,None]*31))*(1-t[:,None]))[...,None]; q0=Q.reshape(-1,3); f=np.array(G.outward(Q)); tt=np.repeat(np.clip(t+light,0,1),nu); C=mix(np.tile(lin((.36,.27,.19)),(len(q0),1)),(.74,.66,.53),.85*st(.45,1,tt)); C*=(.80+.35*(.5+.5*np.sin(np.tile(a,nv)*3+tt*9)))[:,None]; horn.append((q0,f,normals(q0,f),C,np.zeros(len(q0)),one('head',len(q0))))
def curve(p,t): p=np.array(p,float); L_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; return G.spline(np.c_[L_/L_[-1],p],2,np.array([t,t]))[1][0]
def tines(main,r,list_,m):
    for t,d,ln,rr in list_: o_=curve(main,t); d=np.array(d,float)*[m,1,1]; d/=np.linalg.norm(d); beam([o_-d*rr*.4,o_+d*ln*.35,o_+d*ln*.7+np.array([-.05*m,.0,.10])*ln*.5,o_+d*ln+np.array([-.10*m,-.02,.22])*ln*.6],[rr*1.15,rr*.86,rr*.55,.0022*u],16,9,.35)
for m,s in SIDES:
    if KIND=='deer':
        M=[(.027*m,-.640,1.245),(.040*m,-.628,1.292),(.092*m,-.590,1.372),(.165*m,-.600,1.440),(.205*m,-.670,1.482),(.198*m,-.758,1.508),(.158*m,-.835,1.530)]; beam(M,[.0155,.0140,.0125,.0118,.0105,.0080,.0028],44); beam([(.027*m,-.640,1.262),(.029*m,-.638,1.272)],[.0195,.0185],4)
        tines(M,0,[(.16,(.05,-.45,.9),.075,.0075),(.44,(.10,.10,1),.190,.0092),(.63,(.05,.12,1),.155,.0084),(.80,(-.10,.10,1),.085,.0066)],m)
    elif KIND=='elk':
        M=[(.042*m,-.905,1.805),(.075*m,-.880,1.890),(.190*m,-.760,2.080),(.340*m,-.560,2.270),(.430*m,-.330,2.450),(.420*m,-.120,2.640),(.350*m,.010,2.800)]; beam(M,[.0310,.0285,.0265,.0250,.0225,.0165,.0045],60,14); beam([(.042*m,-.907,1.822),(.050*m,-.900,1.845)],[.039,.037],4)
        tines(M,0,[(.055,(.25,-1,.10),.33,.0160),(.115,(.55,-1,.25),.33,.0155),(.33,(.40,-1,.40),.27,.0140),(.57,(.30,-.75,.85),.40,.0165),(.76,(.10,-.75,.95),.24,.0120),(.88,(.05,.85,.55),.17,.0100)],m)
    elif KIND=='moose':
        solid=[]                                      # solid bone: a stout beam, a scooped palm, a brow palm in front and blunt, upcurved points, fused into one
        def seal(Q):                                  # closed at both ends and facing outwards, so the pieces fuse
            nv,nu=Q.shape[:2]; q=np.r_[Q.reshape(-1,3),Q[:1].mean(1),Q[-1:].mean(1)]; f=np.array([[i*nu+j,i*nu+(j+1)%nu,(i+1)*nu+(j+1)%nu,(i+1)*nu+j] for i in range(nv-1) for j in range(nu)]); t=np.r_[f[:,[0,1,2]],f[:,[0,2,3]],[[nv*nu,(j+1)%nu,j] for j in range(nu)],[[nv*nu+1,(nv-1)*nu+j,(nv-1)*nu+(j+1)%nu] for j in range(nu)]]
            c=q-q.mean(0); solid.append((q,t if np.einsum('ij,ij->i',c[t[:,0]],np.cross(c[t[:,1]],c[t[:,2]])).sum()>0 else t[:,::-1]))
        def rod(p,r,nv=26,nu=14):
            p=np.array(p,float); L_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; L_/=L_[-1]; Q=G.sweep(p,np.c_[np.linspace(0,1,len(r)),r,r],nv,nu,up=(0,.6,.8)); e=np.sin(np.clip((1-np.linspace(0,1,nv))*9,0,1)*np.pi/2)[:,None,None]; c=Q.mean(1,keepdims=True); Q=c+(Q-c)*e; seal(Q)
        def palm(axis,wide,thick,face,points,cup):
            t,C_=G.spline(np.c_[np.linspace(0,1,len(axis)),np.array(axis,float)*[m,1,1]],40); w_=np.interp(t,np.linspace(0,1,len(wide)),wide); w_=np.convolve(np.pad(w_,4,'edge'),np.ones(9)/9,'valid')*np.sin(np.clip((1-t)*4.5,0,1)*np.pi/2)**.6; h_=np.interp(t,[0,1],thick); T_=np.gradient(C_,axis=0); T_/=np.linalg.norm(T_,axis=1)[:,None]
            n_=np.array(face,float)*[m,1,1]-T_*(T_@(np.array(face,float)*[m,1,1]))[:,None]; n_/=np.linalg.norm(n_,axis=1)[:,None]; e_=np.cross(T_,n_)*m; a=np.arange(36)*2*np.pi/36; x=w_[:,None]*np.cos(a); y_=cup*x**2+h_[:,None]*np.sign(np.sin(a))*np.abs(np.sin(a))**.8*np.minimum(1,w_[:,None]/h_[:,None]/1.6)
            Q=C_[:,None]+e_[:,None]*x[...,None]+n_[:,None]*y_[...,None]; seal(Q)
            for at,side_,along,up_,ln,rr in points:
                i=int(at*39); o_=C_[i]+e_[i]*side_*w_[i]*.80+n_[i]*cup*(w_[i]*.8)**2; d=e_[i]*side_*(1-abs(along)*.5)+T_[i]*along; d/=np.linalg.norm(d); rod([o_-d*.05,o_+d*ln*.30+n_[i]*ln*up_*.06,o_+d*ln*.68+n_[i]*ln*up_*.30,o_+d*ln*.94+n_[i]*ln*up_*.72],[rr*1.75,rr*1.18,rr*.86,rr*.50])
        rod([(.066*m,-1.100,1.725),(.150*m,-1.085,1.800),(.265*m,-1.055,1.838),(.400*m,-1.010,1.880)],[.042,.036,.037,.046]); rod([(.076*m,-1.102,1.752),(.100*m,-1.098,1.768)],[.056,.050],12)
        palm([(.330,-1.035,1.862),(.460,-.960,1.930),(.585,-.830,2.055),(.670,-.670,2.200),(.700,-.500,2.335)],[.050,.125,.165,.150,.085],(.023,.014),(-.62,-.12,.60),[(.20,1,-.25,.9,.20,.021),(.38,1,-.05,.9,.215,.021),(.55,1,.10,.9,.205,.020),(.71,1,.30,.8,.185,.019),(.86,1,.62,.7,.165,.018),(.985,.45,1.6,.5,.125,.018),(.90,-1,.95,.5,.085,.016)],1.15)
        palm([(.290,-1.060,1.850),(.330,-1.170,1.868),(.350,-1.270,1.900),(.345,-1.350,1.945)],[.036,.062,.074,.046],(.023,.015),(-.20,.30,.93),[(.62,1,.95,.8,.170,.018),(.96,.4,1.5,.8,.175,.018),(.80,-1,.95,.8,.150,.017)],1.2)
        vv=[];ff_=[];k=0
        for q,f in solid: vv.append(q*S); ff_+=[[int(i)+k for i in a] for a in f]; k+=len(q)
        ob=G.mesh('a',np.concatenate(vv),ff_); d=ob.modifiers.new('r','REMESH'); d.mode='VOXEL'; d.voxel_size=.0062*S; d=ob.modifiers.new('s','SMOOTH'); d.factor=.5; d.iterations=9; d=ob.modifiers.new('t','TRIANGULATE'); d=ob.modifiers.new('d','DECIMATE'); d.ratio=.17
        q_=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; q0=np.array([v.co[:] for v in q_.vertices])/S; f=np.array([p.vertices[:] for p in q_.polygons]); bpy.data.objects.remove(ob); n=normals(q0,f); print('antler',len(f))
        bone=BVHTree.FromPolygons(q0.tolist(),f.tolist()); fat=np.array([(bone.ray_cast(Vector(a-b*.002),Vector(-b),.2)[3] or .02) for a,b in zip(q0,n)]); far=np.linalg.norm(q0-np.array([.07*m,-1.1,1.74]),axis=1); vein=.5+.5*np.sin(far*95+4*np.sin(q0[:,1]*21)+3*np.sin(q0[:,2]*17))
        C=np.tile(lin((.47,.36,.255)),(len(q0),1)); C=mix(C,(.30,.215,.15),.75*st(.36,.05,far)); C=mix(C,(.36,.265,.185),.38*vein*st(.25,.4,far)*st(.95,.6,far)); C=mix(C,(.80,.72,.59),.80*st(.034,.016,fat)*st(.25,.5,far)); C=mix(C,(.83,.76,.64),.6*st(.80,1.05,far)); horn.append((q0,f,n,C,np.zeros(len(q0)),one('head',len(q0))))
if horn: build('antlers',horn,.62)
rig['coat']=COAT; bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,KIND+'.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=os.path.join(HERE,'..','assets',KIND+'.glb'),export_yup=True,export_animations=False,export_vertex_color='ACTIVE',export_all_vertex_colors=False)
