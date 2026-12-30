"""Loads the CC0 MakeHuman base mesh and shapes it into an eight-year-old form.

The form is only a tailoring dummy: the exported character keeps the head and
neck, and everything below the collar is replaced by original winter clothing.
Coordinates returned are Blender style metres: X right-to-left, -Y forward, Z up.
"""
import json, os
import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); SRC=os.path.join(HERE,'makehuman')

def target(name,n):
    d=np.zeros((n,3))
    for line in open(os.path.join(SRC,name+'.target')):
        if line.strip() and line[0]!='#':
            i,*v=line.split(); d[int(i)]=[float(a) for a in v]
    return d

class Human: pass

def childlike(h,J):
    """Moves the adult-looking proportions of the source face towards an eight-year-old's: larger, slightly
    lower eyes, a small soft nose, full cheeks, a short round chin and a fuller mouth."""
    v=h.v; top=v[:,2]>1.0; g=lambda c,r:np.exp(-(((v-c)/np.array(r))**2).sum(1))*top
    eye={s:J[f'eye.{s}____head'].copy() for s in('L','R')}; ez=eye['L'][2]; mid=(J['oris01____tail']+J['oris05____tail'])/2; tip=v[top][np.argmin(v[top][:,1]+9*(np.abs(v[top][:,0])>.012)+9*(np.abs(v[top][:,2]-ez+.028)>.022))].copy()
    for s,m in(('L',1),('R',-1)):
        c=eye[s]; w=g(c+[0,-.006,0],(.024,.032,.020)); v+=(v-c)*np.array([.14,.14,.185])*w[:,None]
    v[:,2]-=.0030*(g([0,-.10,ez],(.060,.06,.024)))
    w=g(tip+[0,.006,.002],(.019,.020,.017)); v+=(v-(tip+[0,.022,.004]))*np.array([-.17,-.17,-.14])*w[:,None]; v[:,2]+=.0016*w
    w=g(tip+[0,.012,.022],(.010,.014,.016)); v[:,1]+=.0020*w                                  # a lower bridge
    for m in(1,-1):
        w=g([.041*m,-.098,ez-.036],(.021,.034,.021)); v[:,0]+=.0030*m*w; v[:,1]-=.0034*w; v[:,2]-=.0010*w
    chin=np.array([0,-.10,ez-.088]); w=g(chin,(.040,.05,.022)); v[:,2]+=.0042*w; v[:,0]*=1-.05*w; v[:,1]+=.0018*w
    w=g(mid,(.024,.024,.0125)); v+=(v-mid)*np.array([-.08,.05,.30])*w[:,None]
    w=g([0,-.11,ez+.052],(.055,.05,.026)); v[:,1]-=.0022*w                                     # rounder brow
def blink(h,p,side,c,r,upper,lower,amount=1.0):
    """Where points p near one eye go when its upper lid closes. upper/lower: lid edges as elevation by x."""
    q=p-c; x=np.clip(q[:,0]/r,-1.1,1.1); d=np.maximum(np.linalg.norm(q[:,1:],axis=1),1e-6); e=np.arctan2(q[:,2],-q[:,1]); u=np.interp(x,upper[0],upper[1]); l=np.interp(x,lower[0],lower[1]); full=np.linalg.norm(q,axis=1)
    top=1.35; f=np.where(e>=u,np.clip((top-e)/np.maximum(top-u,.05),0,1)**1.15,np.where(e>(u+l)/2,1,0)); f*=np.exp(-(np.maximum(full-r*1.10,0)/.0055)**2)*np.clip(1-np.abs(q[:,0]/(r*1.18))**5,0,1)*(q[:,1]<.002)
    a=(u-l+.035)*f*amount
    out=np.stack([q[:,0],-np.cos(e-a)*d,np.sin(e-a)*d],1); n=np.linalg.norm(out,axis=1); keep=np.maximum(n,np.where(f>.02,r+.0007,0)); return c+out*(keep/np.maximum(n,1e-9))[:,None]-p
def load(targets,height=1.28,young=True):
    V=[];UV=[];faces=[];fuv=[];groups=[];g=''
    for line in open(os.path.join(SRC,'base.obj')):
        p=line.split()
        if not p: continue
        if p[0]=='v': V.append([float(a) for a in p[1:4]])
        elif p[0]=='vt': UV.append([float(a) for a in p[1:3]])
        elif p[0]=='g': g=p[1]
        elif p[0]=='f':
            c=[a.split('/') for a in p[1:]]
            faces.append([int(a[0])-1 for a in c]); fuv.append([int(a[1])-1 for a in c]); groups.append(g)
    V=np.array(V)
    for name,w in targets.items(): V=V+w*target(name,len(V))
    h=Human(); h.groups=np.array(groups); h.faces=faces; h.fuv=fuv; h.uv=np.array(UV)
    body=np.unique([i for f,g in zip(faces,groups) if g=='body' for i in f])
    lo,hi=V[body,1].min(),V[body,1].max()
    s=height/(hi-lo)
    h.scale=s
    toworld=lambda P:np.stack([P[:,0]*s,-P[:,2]*s,(P[:,1]-lo)*s],1)
    h.toworld=toworld; h.v=toworld(V); h.body=body
    sk=json.load(open(os.path.join(SRC,'default.mhskel')))
    if young: childlike(h,{k:h.v[v].mean(0) for k,v in sk['joints'].items()})
    h.joints={k:h.v[v].mean(0) for k,v in sk['joints'].items()}
    h.bones={k:(h.joints[b['head']],h.joints[b['tail']],b['parent']) for k,b in sk['bones'].items()}
    h.weights=json.load(open(os.path.join(SRC,'default_weights.mhw')))['weights']
    return h

GIRL={'caucasian-female-child':.78,'caucasian-female-baby':.22,'mouth-corner-puller':.35}
BOY={'caucasian-male-child':.78,'caucasian-female-baby':.22,'mouth-corner-puller':.30}

def eyes(h):
    """Fits the high-poly eyes to the shaped head using the published binding."""
    V=[];UV=[];F=[];FU=[]
    for line in open(os.path.join(SRC,'high-poly.obj')):
        p=line.split()
        if not p: continue
        if p[0]=='v': V.append(p[1:4])
        elif p[0]=='vt': UV.append([float(a) for a in p[1:3]])
        elif p[0]=='f':
            c=[a.split('/') for a in p[1:]]; F.append([int(a[0])-1 for a in c]); FU.append([int(a[1])-1 for a in c])
    rows=[];on=False;sc={}
    for line in open(os.path.join(SRC,'high-poly.mhclo')):
        p=line.split()
        if p and p[0] in('x_scale','y_scale','z_scale'): sc[p[0][0]]=(int(p[1]),int(p[2]),float(p[3]))
        if on and len(p)==9: rows.append(p)
        elif on and len(p)==1: rows.append(p*3+['1','0','0','0','0','0'])
        if p and p[0]=='verts': on=True
    ax={'x':0,'y':2,'z':1}
    f={k:abs(h.v[a][ax[k]]-h.v[b][ax[k]])/d for k,(a,b,d) in sc.items()}
    out=[]
    for r in rows:
        i=[int(a) for a in r[:3]]; w=[float(a) for a in r[3:6]]; o=[float(a) for a in r[6:]]
        out.append(sum(h.v[a]*b for a,b in zip(i,w))+np.array([o[0]*f['x'],-o[2]*f['z'],o[1]*f['y']]))
    return np.array(out),F,np.array(UV),FU

def relax_lids(h,angle=8):
    """Lowers the upper lids a little: the source eyes are stretched wide open."""
    ev=eyes(h)[0]; r=np.ptp(ev[ev[:,0]>0][:,0])/2
    for s in(1,-1):
        k=ev[:,0]*s>0; c=np.array([(ev[k][:,0].max()+ev[k][:,0].min())/2,ev[k][:,1].min()+.0021+r,(ev[k][:,2].max()+ev[k][:,2].min())/2])
        i=h.body[h.v[h.body][:,2]>1.1]; p=h.v[i]-c; d=np.linalg.norm(p,axis=1); f=np.exp(-((d-r)/.0032)**2)*np.clip(p[:,2]/.004,0,1)*np.clip(1-(np.abs(p[:,0])/(r*1.05))**4,0,1)*(p[:,1]<0)
        a=np.radians(angle)*f; y,z=p[:,1]+0,p[:,2]+0; h.v[i,1]=c[1]+y*np.cos(a)-z*np.sin(a); h.v[i,2]=c[2]+y*np.sin(a)+z*np.cos(a)
