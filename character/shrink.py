"""Compresses the models for download: assets/*.glb becomes assets/*.glb.gz. Run after build.py, bunny.py or deer.py."""
import json,struct,gzip,os,io,numpy as np
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets')
# Vertex data is rounded well below what can be seen, so it compresses; nothing is removed.
STEP={'POSITION':2**-15,'NORMAL':2**-8,'TANGENT':2**-7,'TEXCOORD_0':2**-13,'WEIGHTS_0':2**-9,'COLOR_0':2**-9}
def glb(name):
    b=open(os.path.join(A,name),'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); d=bytearray(b[28+n:]); bv=j['bufferViews']; step={}
    for m in j['meshes']:
        for p in m['primitives']:
            for k,i in p['attributes'].items():
                if k in STEP: step[i]=STEP[k]
    for a in j.get('animations',[]):
        for s in a['samplers']: step[s['output']]=2**-14; step[s['input']]=2**-14
    for i,s in step.items():
        a=j['accessors'][i]
        if a['componentType']!=5126: continue
        c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]; v=bv[a['bufferView']]; assert not v.get('byteStride') or v['byteStride']==4*c; o=v.get('byteOffset',0)+a.get('byteOffset',0)
        x=np.frombuffer(bytes(d[o:o+a['count']*c*4]),'<f4'); x=np.round(x/s)*s
        if s==STEP['WEIGHTS_0'] and c==4 and i in [p['attributes'].get('WEIGHTS_0') for m in j['meshes'] for p in m['primitives']]: x=x.reshape(-1,4); x=(x/x.sum(1,keepdims=True)).ravel()
        d[o:o+len(x)*4]=x.astype('<f4').tobytes()
        if 'min' in a: a['min']=x.reshape(-1,c).min(0).tolist(); a['max']=x.reshape(-1,c).max(0).tolist()
    t=json.dumps(j,separators=(',',':')).encode(); t+=b' '*(-len(t)%4); out=struct.pack('<III',0x46546C67,2,28+len(t)+len(d))+struct.pack('<II',len(t),0x4E4F534A)+t+struct.pack('<II',len(d),0x4E4942)+bytes(d)
    return gzip.compress(out,9,mtime=0)
for n in('child','bunny','deer','elk','moose','fox','squirrel','dog','yeti'):
    z=glb(n+'.glb'); open(os.path.join(A,n+'.glb.gz'),'wb').write(z); print(n,len(z))
