"""Three more states of the learned face, as one contact sheet: two plates out of register, a saved answer read at
another temperature, and a vote of three. A reference for the films. python3 -B hero/train/states.py sheet.jpg
Needs numpy, scipy and pillow."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter,zoom
B=str(Path(__file__).resolve().parents[1])+'/'
P=np.frombuffer(open(B+'exposure.bin','rb').read(),'u1').reshape(160,140)/255.
h=640;w=560;y,x=np.mgrid[0:h,0:w];X=np.stack([(x+.5)/h-.5*w/h,(y+.5)/h-.5],-1) # isotropic, height units, centred
cream=np.array([246,238,220.]);red=np.array([224,69,43.]);night=np.array([28,33,53.])
def alpha(Q,Y):
    u,v=Y[...,0],Y[...,1];H,W=Q.shape
    p=map_coordinates(Q,[np.clip((v+.5)*H-.5,0,H-1),np.clip((u*H/W+.5)*W-.5,0,W-1)],order=1)
    r=np.hypot(u,v);t=r*106-np.arctan2(v,u)/(2*np.pi);d=abs(t-np.rint(t));gx=106/h*(abs(u)+abs(v))/(r+1e-9)
    s=np.clip(.5+(.46*np.clip(p,0,1)**.8-d)/gx,0,1);q=np.clip((np.hypot(u*H/W,v)-.346)/.164,0,1);return s*(1-q*q*(3-2*q))
def comp(*L):
    I=np.broadcast_to(night,(h,w,3)).copy()
    for c,a in L:I=I*(1-a[...,None])+c*a[...,None]
    return Image.fromarray(I.clip(0,255).astype('u1'))
# --- drift. stored x -> now x+move(x). Hers and the rest move differently.
rng=np.random.default_rng(3);mv=lambda p,o:p@(np.array([[.02,.10],[-.10,.02]]) if o else np.array([[-.05,-.13],[.13,-.05]])).T+(np.array([-.05,.02]) if o else np.array([.12,.05]))
nh=60;a=(rng.random((nh,2))-.5)*[.8,.9];b=(rng.random((600,2))-.5)*[1,1.1];pts=np.vstack([a,b]);D=np.vstack([mv(a,1)+rng.normal(size=(nh,2))*.008,mv(b,0)+rng.normal(size=(600,2))*.008]);lab=np.r_[np.ones(nh),np.zeros(600)]
if '--arrows' in sys.argv:
    # Only the 660 measurements travel with the page. First 60 belong to her.
    np.column_stack([pts,D]).astype('<f4').tofile(B+'arrows.bin')
    sys.exit()
def fit(weights):
    W=weights/weights.sum();m=W@pts;S=((pts-m)*W[:,None]).T@(pts-m)+1e-4*np.eye(2);return W@D,m,np.linalg.solve(S,((pts-m)*W[:,None]).T@D)
def allp(x):d0,m,Bm=fit(np.ones(660));return d0+(x-m)@Bm
def ownp(x):d0,m,Bm=fit(lab+1e-9);return d0+(x-m)@Bm
gy,gx=np.mgrid[-.8:.8:41j,-.8:.8:41j];G=np.stack([gx,gy],-1).reshape(-1,2)
def table(l):
    out=[]
    for g in G:
        d0,m,Bm=fit((lab if l else 1)*np.exp(-((pts-g)**2).sum(1)/(2*.07**2))+1e-12);out.append(d0+(g-m)@Bm)
    return np.array(out).reshape(41,41,2)
NT=table(0);OT=table(1)
def interp(T):
    return lambda x:np.stack([map_coordinates(T[...,k],[(x[...,1]+.8)/1.6*40,(x[...,0]+.8)/1.6*40],order=1,mode='nearest') for k in(0,1)],-1)
# choose view so that the CURRENT her is upright & centred: screen y -> now-position n(y)=stored0+mv
At=np.array([[.02,.10],[-.10,.02]]);M=np.eye(2)+At;tv=np.array([-.05,.02])
now=lambda s:s@M.T+tv            # her frame -> now space
def plate(pred):                 # where would a plate point appear, in her frame? invert x+pred(x)=now(s)
    N=now(X);xk=N.copy()
    for _ in range(40):xk=N-pred(xk)
    return xk
full=np.ones(1)
A0=alpha(P,X);S=[]
g=(np.random.default_rng(1).random((4000,2))-.5)*[.75,.85]
for name,pr in [('left behind',lambda x:x*0),('all',allp),('nearest',interp(NT)),('own',ownp),('own+near',interp(OT))]:
    print(name,round(float(np.linalg.norm(pr(g)-mv(g,1),axis=1).mean()),4))
    S.append(comp((red,alpha(P,plate(pr))),(cream,A0)))
S.append(comp((cream,A0),(red,alpha(P,plate(interp(NT)))*.95)))
# --- cache
def temp(tone,a,d):
    m=(2/3)*tone
    F=d**(1-a)*m**a
    return np.minimum(1,1.5*F/((1-m)**a+F))
half=np.arange(140)<70
C=[]
for a_ in(1.,1.12,1.45,.9,.7):
    Q=np.where(half[None],temp(P,a_,2),temp(P,a_,1e5));C.append(comp((cream,alpha(Q,X))))
# --- vote
H,W=128,112;T=zoom(P,(H/160,W/140),order=1)>.5;n=H*W
def vote(s,seed=0):
    r=np.random.default_rng(seed);perm=r.permutation(n);e=np.zeros((3,n),bool);nb=int(round(s*n));best,worst=perm[:nb],perm[nb:]
    k=len(best);tr=int(.1*k);e[:,best[:tr]]=1;rest=best[tr:];m=int(.3*k)
    for j in range(3):e[j,rest[j*m:(j+1)*m]]=1
    k=len(worst);m=int(.2*k)
    for j,(p,q) in enumerate([(0,1),(1,2),(2,0)]):e[p,worst[j*m:(j+1)*m]]=1;e[q,worst[j*m:(j+1)*m]]=1
    return e
pic=lambda er:np.where((T.ravel()^er).reshape(H,W),.95,.04)
V=[];e=vote(1.);V.append(comp((cream,alpha(pic(e[0]),X))))
for s in(0,.35,.7,1.):
    e=vote(s);print('vote',s,(1-e.mean(1)).round(3),round(1-(e.sum(0)>1).mean(),3));V.append(comp((cream,alpha(pic(e.sum(0)>1),X))))
rows=[S,C,V];O=Image.new('RGB',(6*400,3*457))
for j,R in enumerate(rows):
    for i,im in enumerate(R):O.paste(im.resize((400,457),1),(i*400,j*457))
O.save(sys.argv[1],quality=88)
