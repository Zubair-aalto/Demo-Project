"""Concept B v2: detailed procedural swan feather inside a frost 'bargain mark' ring."""
import math, random, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import make_covers as M
from PIL import Image, ImageDraw, ImageFilter

S=M.S; W,H=M.W,M.H

def detailed_feather(w, h, cx, top, bot, maxw, seed, angle):
    rnd=random.Random(seed)
    L=Image.new("RGBA",(w,h),(0,0,0,0)); d=ImageDraw.Draw(L)
    n=420
    # curved rachis (quill)
    spine=[]
    for i in range(n+1):
        t=i/n
        x=cx+ math.sin(t*math.pi*0.9)*maxw*0.35 - t*maxw*0.1
        y=top+(bot-top)*t
        spine.append((x,y))
    gaps={int(n*0.32):6, int(n*0.55):9, int(n*0.21):4}
    for side in (-1,1):
        skip=0
        for i in range(6, int(n*0.9), 1):
            t=i/n
            if i in gaps and side==(1 if i%2 else -1): skip=gaps[i]
            if skip>0: skip-=1; continue
            x,y=spine[i]
            prof=math.sin(math.pi*min(1,t*1.12))**0.6*(1-0.3*t)
            if t>0.8: prof*=max(0.05,(0.9-t)/0.1)
            bw=maxw*(0.55 if side<0 else 0.42)*prof*(0.92+0.16*rnd.random())
            # barb curves upward toward tip
            ex=x+side*bw; ey=y-bw*0.55-rnd.random()*6*S
            mx=x+side*bw*0.5; my=y-bw*0.12
            pts=M.bezier((x,y),(mx,my),(ex-side*bw*0.1,ey+bw*0.1),(ex,ey),8)
            shade=int(10+18*rnd.random()+ (25 if i%7==0 else 0))
            col=(shade, shade, shade+14, 255)
            d.line(pts, fill=col, width=max(1,int(1.6*S)))
            if rnd.random()<0.22:
                gx=int(170+70*rnd.random())
                d.line(pts[5:], fill=(gx, int(gx*0.78), int(gx*0.45), 230), width=max(1,S))
    # downy barbs at the base
    for i in range(int(n*0.88), n):
        x,y=spine[i]
        for k in range(3):
            a=rnd.uniform(-2.6,-0.5) if rnd.random()<0.5 else rnd.uniform(0.5,2.6)
            l=rnd.uniform(20,90)*S
            d.line([(x,y),(x+math.sin(a)*l, y-math.cos(a)*l*0.4+l*0.3)], fill=(40,40,56,160), width=max(1,S))
    d.line(spine[:int(n*0.97)], fill=(230,190,110,255), width=int(4*S))
    d.line(spine[int(n*0.86):], fill=(244,222,170,255), width=int(7*S))
    L=L.rotate(angle, center=(cx,(top+bot)/2), resample=Image.BICUBIC)
    return L

def concept_b2():
    w,h=W*S,H*S
    img=M.vgrad(w,h,[(0,(10,6,24)),(0.45,(30,16,52)),(1,(5,3,10))]).convert("RGBA")
    M.stars(img,700,11,maxr=1.8)
    img=Image.alpha_composite(img, M.aurora(w,h,31,4,200*S,700*S,[(80,220,170),(150,100,230)],110))
    cx,cy,R=w/2,h*0.43,540*S
    ring=Image.new("RGBA",(w,h),(0,0,0,0)); rd=ImageDraw.Draw(ring); rnd=random.Random(5)
    for k in range(4200):
        a=rnd.random()*6.283; rr=R+rnd.gauss(0,12*S)
        x,y=cx+math.cos(a)*rr, cy+math.sin(a)*rr
        Ln=rnd.random()*30*S+4*S; b=a+math.pi/2*rnd.choice([-1,1])+rnd.gauss(0,0.5)
        c=int(190+rnd.random()*65)
        rd.line([(x,y),(x+math.cos(b)*Ln,y+math.sin(b)*Ln)],fill=(c,min(255,c+10),255,190),width=max(1,S))
        if rnd.random()<0.08:
            for j in (-1,1):
                bb=b+j*0.9; l2=Ln*0.4
                mx,my=x+math.cos(b)*Ln*0.5, y+math.sin(b)*Ln*0.5
                rd.line([(mx,my),(mx+math.cos(bb)*l2,my+math.sin(bb)*l2)],fill=(220,230,255,170),width=max(1,S))
    img=Image.alpha_composite(img, ring.filter(ImageFilter.GaussianBlur(12*S))); img=Image.alpha_composite(img, ring)
    gl=Image.new("L",(w,h),0); ImageDraw.Draw(gl).ellipse([cx-420*S,cy-700*S,cx+420*S,cy+700*S],fill=200)
    gl=gl.filter(ImageFilter.GaussianBlur(160*S))
    gc=Image.new("RGBA",(w,h),(210,140,255,0)); gc.putalpha(gl.point(lambda v:v*120//255)); img.alpha_composite(gc)
    fe=detailed_feather(w,h,cx,cy-820*S,cy+600*S,330*S,9,-16)
    sh=fe.split()[3].filter(ImageFilter.GaussianBlur(20*S)); shl=Image.new("RGBA",(w,h),(0,0,0,0)); shl.putalpha(sh.point(lambda v:v*150//255))
    img.alpha_composite(shl,(14*S,22*S)); img.alpha_composite(fe)
    d=ImageDraw.Draw(img)
    for k in range(220):
        a=rnd.random()*6.283; rr=R+rnd.gauss(0,26*S)
        x,y=cx+math.cos(a)*rr, cy+math.sin(a)*rr; r=rnd.random()*3.2*S+S
        d.ellipse([x-r,y-r,x+r,y+r],fill=(255,218,150,230))
    M.frame(d,w,h,56,(196,160,214))
    w2=w
    M.plain_text(img,(w2/2,150*S),"SONGS OF THE BLACK RIVER · BOOK ONE",M.font(M.F_CIN,34,600),(214,200,232),spacing=4)
    by=h-520*S
    M.gold_text(img,(w2/2,by-300*S),"THE",M.font(M.F_CIN,80,700),spacing=22)
    M.gold_text(img,(w2/2,by-150*S),"FERRYMAN'S",M.font(M.F_DEC,150))
    M.gold_text(img,(w2/2,by+20*S),"BARGAIN",M.font(M.F_DEC,190))
    M.plain_text(img,(w2/2,by+170*S),"A DARK ROMANTASY",M.font(M.F_CIN,40,600),(226,206,236),spacing=10)
    M.plain_text(img,(w2/2,h-200*S),"AAVA HALLA",M.font(M.F_CIN,80,600),(240,230,210),spacing=16)
    return M.finish(img,"concept-B2-feather")

if __name__=="__main__":
    M.OUT=sys.argv[2]; M.FONTS=sys.argv[1]
    M.F_DEC=os.path.join(M.FONTS,"CinzelDecorative-Bold.ttf"); M.F_CIN=os.path.join(M.FONTS,"Cinzel[wght].ttf")
    concept_b2(); print("ok")
