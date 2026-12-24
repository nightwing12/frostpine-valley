"""Bakes one simulated garment to cache/: python cloth.py torso|sleeve|leg"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,numpy as np,human,garments as G
def run(which):
    bpy.ops.wm.read_factory_settings(use_empty=True); h=human.load(human.GIRL)
    if which=='leg':
        F=[f for f,g in zip(h.faces,h.groups) if g=='body' and .12<h.v[f][:,2].mean()<.75 and -.01<h.v[f][:,0].mean()<.2]
        P,r,Q=G.trouser((h.v,F))
    else: P,r,Q=getattr(G,which)()
    d=os.path.join(human.HERE,'cache'); os.makedirs(d,exist_ok=True); np.savez(os.path.join(d,which+'.npz'),P=Q,rows=r); print(which,np.abs(Q-P).max())
run(sys.argv[1])
