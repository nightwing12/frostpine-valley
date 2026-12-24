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

def load(targets,height=1.28):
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

def relax_lids(h,angle=9):
    """Lowers the upper lids a little: the source eyes are stretched wide open."""
    ev=eyes(h)[0]; r=np.ptp(ev[ev[:,0]>0][:,0])/2
    for s in(1,-1):
        k=ev[:,0]*s>0; c=np.array([(ev[k][:,0].max()+ev[k][:,0].min())/2,ev[k][:,1].min()+.0021+r,(ev[k][:,2].max()+ev[k][:,2].min())/2])
        i=h.body[h.v[h.body][:,2]>1.1]; p=h.v[i]-c; d=np.linalg.norm(p,axis=1); f=np.exp(-((d-r)/.0032)**2)*np.clip(p[:,2]/.004,0,1)*np.clip(1-(np.abs(p[:,0])/(r*1.05))**4,0,1)*(p[:,1]<0)
        a=np.radians(angle)*f; y,z=p[:,1]+0,p[:,2]+0; h.v[i,1]=c[1]+y*np.cos(a)-z*np.sin(a); h.v[i,2]=c[2]+y*np.sin(a)+z*np.cos(a)
