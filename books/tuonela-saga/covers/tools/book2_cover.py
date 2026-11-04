"""Book 2 cover: iron key of Pohjola with a swan feather in its bow, ring of golden Sampo shards, icy teal night."""
import math, random, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import make_covers as M
from feather_b2 import detailed_feather
from PIL import Image, ImageDraw, ImageFilter
S=M.S; W,H=M.W,M.H

def iron_key(w,h,cx,cy,scale):
    L=Image.new("RGBA",(w,h),(0,0,0,0)); d=ImageDraw.Draw(L)
    iron=(26,30,38,255); edge=(222,182,104,255)
    R=230*scale; r=150*scale; by=cy-520*scale
    d.ellipse([cx-R,by-R,cx+R,by+R],fill=iron,outline=edge,width=int(5*S))
    d.ellipse([cx-r,by-r,cx+r,by+r],fill=(0,0,0,0),outline=edge,width=int(4*S))
    # cut hole
    hole=Image.new("L",(w,h),0); ImageDraw.Draw(hole).ellipse([cx-r+4*S,by-r+4*S,cx+r-4*S,by+r-4*S],fill=255)
    a=L.split()[3]; a=Image.composite(Image.new("L",(w,h),0),a,hole); L.putalpha(a)
    d=ImageDraw.Draw(L)
    # ornamental nubs on bow
    for k in range(12):
        ang=k/12*6.283; x=cx+math.cos(ang)*(R+14*scale); y=by+math.sin(ang)*(R+14*scale)
        d.ellipse([x-16*scale,y-16*scale,x+16*scale,y+16*scale],fill=iron,outline=edge,width=int(3*S))
    # collar
    d.rectangle([cx-70*scale,by+R-10*scale,cx+70*scale,by+R+40*scale],fill=iron,outline=edge,width=int(4*S))
    # shaft
    top=by+R+40*scale; bot=cy+470*scale
    d.rectangle([cx-38*scale,top,cx+38*scale,bot],fill=iron,outline=edge,width=int(4*S))
    for y0 in (top+120*scale, top+260*scale):
        d.rectangle([cx-56*scale,y0,cx+56*scale,y0+26*scale],fill=iron,outline=edge,width=int(3*S))
    # bit (teeth)
    bx=cx+38*scale
    pts=[(bx,bot-300*scale),(bx+200*scale,bot-300*scale),(bx+200*scale,bot-220*scale),(bx+120*scale,bot-220*scale),(bx+120*scale,bot-170*scale),(bx+200*scale,bot-170*scale),(bx+200*scale,bot-60*scale),(bx+90*scale,bot-60*scale),(bx+90*scale,bot),(bx,bot)]
    d.polygon(pts,fill=iron,outline=edge)
    d.line(pts+[pts[0]],fill=edge,width=int(4*S))
    return L,(cx,by,r)

def cover():
    w,h=W*S,H*S
    img=M.vgrad(w,h,[(0,(3,14,22)),(0.45,(8,40,52)),(1,(2,8,12))]).convert("RGBA")
    M.stars(img,800,41,maxr=1.8)
    img=Image.alpha_composite(img,M.aurora(w,h,51,5,180*S,760*S,[(60,230,170),(40,170,210),(120,110,230)],130))
    cx,cy=w/2,h*0.42; R=560*S
    rnd=random.Random(7)
    # glow
    gl=Image.new("L",(w,h),0); ImageDraw.Draw(gl).ellipse([cx-460*S,cy-760*S,cx+460*S,cy+760*S],fill=200)
    gl=gl.filter(ImageFilter.GaussianBlur(170*S)); gc=Image.new("RGBA",(w,h),(90,220,210,0)); gc.putalpha(gl.point(lambda v:v*110//255)); img.alpha_composite(gc)
    # ring of golden shards
    ring=Image.new("RGBA",(w,h),(0,0,0,0)); rd=ImageDraw.Draw(ring)
    for k in range(64):
        a0=k/64*6.283+rnd.uniform(-0.02,0.02); da=6.283/64*rnd.uniform(0.55,0.85)
        r0=R+rnd.gauss(0,10*S); th=rnd.uniform(16,34)*S
        pts=[(cx+math.cos(a0)*(r0-th),cy+math.sin(a0)*(r0-th)),(cx+math.cos(a0+da)*(r0-th*0.6),cy+math.sin(a0+da)*(r0-th*0.6)),
             (cx+math.cos(a0+da*0.9)*(r0+th),cy+math.sin(a0+da*0.9)*(r0+th)),(cx+math.cos(a0+0.1*da)*(r0+th*0.8),cy+math.sin(a0+0.1*da)*(r0+th*0.8))]
        g=int(170+rnd.random()*80)
        rd.polygon(pts,fill=(g,int(g*0.74),int(g*0.38),235))
    img=Image.alpha_composite(img,ring.filter(ImageFilter.GaussianBlur(14*S))); img=Image.alpha_composite(img,ring)
    key,(kx,ky,kr)=iron_key(w,h,cx,cy,1.0*S)
    sh=key.split()[3].filter(ImageFilter.GaussianBlur(22*S)); shl=Image.new("RGBA",(w,h),(0,0,0,0)); shl.putalpha(sh.point(lambda v:v*170//255))
    img.alpha_composite(shl,(14*S,22*S)); img.alpha_composite(key)
    # small feather inside the bow
    fe=detailed_feather(w,h,kx,ky-kr*0.85,ky+kr*0.85,kr*0.45,3,-20)
    img.alpha_composite(fe)
    d=ImageDraw.Draw(img)
    for k in range(180):
        a=rnd.random()*6.283; rr=R+rnd.gauss(0,34*S); x,y=cx+math.cos(a)*rr,cy+math.sin(a)*rr; r=rnd.random()*3*S+S
        d.ellipse([x-r,y-r,x+r,y+r],fill=(255,222,150,220))
    M.frame(d,w,h,56,(150,206,200))
    M.plain_text(img,(w/2,150*S),"SONGS OF THE BLACK RIVER · BOOK TWO",M.font(M.F_CIN,34,600),(196,226,222),spacing=4)
    by=h-520*S
    M.gold_text(img,(w/2,by-300*S),"THE",M.font(M.F_CIN,80,700),spacing=22)
    M.gold_text(img,(w/2,by-150*S),"SWAN'S",M.font(M.F_DEC,170))
    M.gold_text(img,(w/2,by+20*S),"LAMENT",M.font(M.F_DEC,190))
    M.plain_text(img,(w/2,by+170*S),"A DARK ROMANTASY",M.font(M.F_CIN,40,600),(206,232,228),spacing=10)
    M.plain_text(img,(w/2,h-200*S),"AAVA HALLA",M.font(M.F_CIN,80,600),(240,230,210),spacing=16)
    return M.finish(img,"book2-swans-lament")

if __name__=="__main__":
    cover(); print("ok")
