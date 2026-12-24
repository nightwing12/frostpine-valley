"""Hand-authored movement, driven by published-shape child gait curves.

Angles are degrees in glTF space (Y up, +Z forward, +X character left).
Positive X rotation tips forward / swings a hanging limb back.
"""
import numpy as np
D=np.pi/180
def quat(x=0,y=0,z=0,order='YXZ'):
    q=np.array([1.,0,0,0]); a=dict(X=x,Y=y,Z=z)
    for k in order:
        h=a[k]*D/2; r=np.array([np.cos(h),0,0,0]); r['XYZ'.index(k)+1]=np.sin(h); w,X,Y,Z=q; A,B,C,E=r
        q=np.array([w*A-X*B-Y*C-Z*E,w*B+X*A+Y*E-Z*C,w*C-X*E+Y*A+Z*B,w*E+X*C-Y*B+Z*A])
    return q
def cyc(points):
    """Periodic smooth curve through (phase, value) knots."""
    p=np.array(points,float); x=np.r_[p[-1,0]-1,p[:,0],p[0,0]+1]; y=np.r_[p[-1,1],p[:,1],p[0,1]]
    u=np.arange(256)/256; v=np.interp(u,x,y,period=None); f=np.fft.rfft(v); f*=np.exp(-(np.arange(len(f))/9.)**2); c=np.fft.irfft(f,256)
    return lambda t:np.interp(np.asarray(t)%1,np.r_[u,1],np.r_[c,c[0]])
# Phase 0 is heel strike.
WALK=dict(hip=cyc([(0,31),(.12,26),(.3,5),(.5,-18),(.62,-8),(.75,21),(.87,35),(.95,33)]),knee=cyc([(0,5),(.14,19),(.3,10),(.42,7),(.52,18),(.63,46),(.73,63),(.85,34),(.95,6)]),ank=cyc([(0,1),(.07,-6),(.2,3),(.42,10),(.52,2),(.62,-17),(.75,-3),(.86,2)]),toe=cyc([(0,8),(.1,0),(.42,2),(.56,26),(.64,12),(.8,4)]))
RUN=dict(hip=cyc([(0,34),(.12,26),(.28,-2),(.4,-17),(.5,-8),(.65,28),(.78,46),(.9,42)]),knee=cyc([(0,16),(.14,40),(.3,22),(.38,18),(.5,58),(.62,96),(.75,82),(.88,34),(.95,17)]),ank=cyc([(0,4),(.15,20),(.3,4),(.4,-22),(.55,-10),(.75,2),(.9,5)]),toe=cyc([(0,4),(.25,4),(.37,24),(.46,8),(.7,2)]))
DEEP=dict(hip=cyc([(0,48),(.15,36),(.35,12),(.52,-6),(.62,16),(.75,64),(.88,72),(.96,56)]),knee=cyc([(0,30),(.15,30),(.35,16),(.5,18),(.6,62),(.72,98),(.84,82),(.95,42)]),ank=cyc([(0,4),(.2,8),(.45,10),(.58,-12),(.75,6),(.9,8)]),toe=cyc([(0,2),(.5,14),(.6,6),(.8,0)]))
SP=9.0;               # brings the A-stance legs under the hips
AD=39.0               # lowers the fitting-pose arms
def base():
    p={}
    for s,k in((1,'L'),(-1,'R')):
        p['thigh'+k]=(0,0,-SP*.42*s); p['shin'+k]=(0,0,-SP*.10*s); p['foot'+k]=(0,6*s,SP*.52*s); p['toe'+k]=(0,0,0)
        p['clavicle'+k]=(0,0,-3*s); p['upperarm'+k]=(4,0,-(AD-12)*s); p['forearm'+k]=(24,-8*s,-9*s); p['hand'+k]=(14,0,-5*s)
    p.update(hips=(0,0,0),spine=(1,0,0),chest=(-1,0,0),neck=(3,0,0),head=(-3,0,0)); return p
def add(p,k,x=0,y=0,z=0): a=p[k]; p[k]=(a[0]+x,a[1]+y,a[2]+z)
def gait(g,t,lean,arm,elbow,twist,bobA,sway,phase=.0,spread=0,head=1.):
    p=base(); tau=2*np.pi
    for s,k,o in((1,'L',0),(-1,'R',.5)):
        u=t+o; add(p,'thigh'+k,-g['hip'](u)); add(p,'shin'+k,g['knee'](u)); add(p,'foot'+k,-g['ank'](u)); add(p,'toe'+k,-g['toe'](u))
        # Arms trail the opposite leg by a few percent of the cycle.
        w=np.cos(tau*(u-.04)); add(p,'upperarm'+k,arm[0]+arm[1]*w,0,spread*s); add(p,'forearm'+k,-elbow[0]+elbow[1]*np.cos(tau*(u-.10)),0,0); add(p,'hand'+k,5*np.cos(tau*(u-.16))); add(p,'clavicle'+k,0,-3*w*s,0)
    c=np.cos(tau*t); s1=np.sin(tau*t)
    # Pelvis: rotation with the lead leg, drop on the swing side, lateral weight transfer.
    add(p,'hips',lean*.35,-twist*.55*c,2.6*np.sin(tau*(t-.03))); add(p,'spine',lean*.35,twist*.6*c,-1.7*np.sin(tau*(t-.03))); add(p,'chest',lean*.30+1.2*np.cos(2*tau*(t-.08)),twist*.75*c,-1.2*s1)
    add(p,'neck',-lean*.35,-twist*.35*c,.3*s1); add(p,'head',-lean*.55*head-1.4*np.cos(2*tau*(t-.14)),-twist*.45*c,.5*s1)
    p['pos']=(sway*np.sin(tau*(t-.02)),-bobA*np.cos(2*tau*(t-phase)),0); return p
def idle(t):
    p=base(); b=np.sin(2*np.pi*3*t); w=np.sin(2*np.pi*t)
    add(p,'chest',-1.5*b); add(p,'spine',.4*b,1.5*w,-1.3*w); add(p,'hips',0,-1.2*w,2.2*w); add(p,'neck',.5*b); add(p,'head',.6*b+1.6*np.sin(2*np.pi*(2*t+.2)),8*np.sin(2*np.pi*(t+.12))+4*np.sin(2*np.pi*(2*t+.4)),1.6*np.sin(2*np.pi*t+1))
    for s,k in((1,'L'),(-1,'R')):
        add(p,'clavicle'+k,0,0,1.0*b*s); add(p,'upperarm'+k,1.4*b,0,(.8*b)*s); add(p,'forearm'+k,-14-2*np.sin(2*np.pi*(t+.1*s))); add(p,'thigh'+k,-3-2*w*s,0,-2.2*w); add(p,'shin'+k,6+3*w*s); add(p,'foot'+k,-3-1*w*s,0,2.2*w*.5)
    p['pos']=(.013*w,-.004+.0016*b,0); return p
def ice(t):
    """Low, wide stance with small corrective arm circles."""
    p=base(); a=2*np.pi*t; w=np.sin(a); v=np.sin(2*a+.7)
    add(p,'hips',6,3*w,2.5*v); add(p,'spine',5,2*w,-3.5*w); add(p,'chest',3,-4*w,-2.5*v); add(p,'head',-12,2*w,2.5*w)
    for s,k in((1,'L'),(-1,'R')):
        add(p,'thigh'+k,-28-5*w*s,0,8*s); add(p,'shin'+k,41+6*w*s); add(p,'foot'+k,-13-1*w*s,4*s,-8*s)
        add(p,'upperarm'+k,-10+9*np.sin(a+s),0,(40+13*np.sin(a*2+1.4*s))*s); add(p,'forearm'+k,-20+8*np.cos(a+s),0,9*s); add(p,'hand'+k,0,0,14*s)
    p['pos']=(.016*w,-.052+.006*v,-.01); return p
def ride(t):
    p=base(); a=2*np.pi*t; j=np.sin(3*a)+.5*np.sin(5*a+1)
    add(p,'hips',-24); add(p,'spine',14+.8*j); add(p,'chest',13+1.0*j,0,1.2*np.sin(2*a)); add(p,'neck',4); add(p,'head',-9-1.2*j,3*np.sin(a))
    for s,k in((1,'L'),(-1,'R')):
        add(p,'thigh'+k,-66+1.2*j,0,7*s); add(p,'shin'+k,38+2*j*s); add(p,'foot'+k,-2+1.5*j,8*s); add(p,'upperarm'+k,-4+1.5*j,0,15*s); add(p,'forearm'+k,-24,0,-4*s); add(p,'hand'+k,-4)
    p['pos']=(0,.004*j,0); return p
def push(t):
    """Chest-deep in powder: reach, plant both hands, press up, wriggle a knee through."""
    p=base(); a=2*np.pi*t; e=.5-.5*np.cos(a); w=np.sin(a)
    add(p,'hips',4+9*e,5*w,3*w); add(p,'spine',5+8*e,-3*w); add(p,'chest',4+8*e,-6*w,2*w); add(p,'neck',-6-3*e); add(p,'head',-12-10*e,4*w)
    for s,k in((1,'L'),(-1,'R')):
        q=.5-.5*np.cos(a+.5*s); add(p,'clavicle'+k,0,0,8*s*(1-q)); add(p,'upperarm'+k,-66+30*q,0,(34-8*q)*s); add(p,'forearm'+k,-38+24*q,0,0); add(p,'hand'+k,-28*q,0,0)
        h=max(0,np.sin(a*1+(0 if s>0 else np.pi))); add(p,'thigh'+k,-10-44*h); add(p,'shin'+k,18+52*h); add(p,'foot'+k,-8)
    p['pos']=(.012*w,.02*e,0); return p
def wait(t):
    """Stuck: arms resting on the snow, looking around for a way out."""
    p=base(); a=2*np.pi*t; b=np.sin(3*a); add(p,'chest',3-1.5*b); add(p,'head',-12+3*np.sin(2*a),20*np.sin(a),0)
    for s,k in((1,'L'),(-1,'R')): add(p,'clavicle'+k,0,0,9*s); add(p,'upperarm'+k,-38+3*np.sin(a+s),0,45*s); add(p,'forearm'+k,-34,0,0); add(p,'thigh'+k,-9*(s>0)); add(p,'shin'+k,14*(s>0))
    p['pos']=(0,0,0); return p
CLIPS={ # name: (seconds, keys, pose)
 'idle':(6.0,48,idle),
 'walk':(1.0,32,lambda t:gait(WALK,t,4,(3,17),(9,9),7,.0135,.013,.04)),
 'run':(1.0,32,lambda t:gait(RUN,t,12,(6,33),(72,15),11,.026,.007,.30)),
 'deep':(1.0,32,lambda t:gait(DEEP,t,13,(0,20),(26,10),9,.020,.024,.05,spread=22)),
 'ice':(3.2,40,ice),'ride':(2.4,48,ride),'push':(1.3,32,push),'wait':(4.0,40,wait)}
