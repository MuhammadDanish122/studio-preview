# Generates Relay icons locally (no external assets).
from PIL import Image, ImageDraw
BG=(7,8,12); MINT=(110,242,208); CARD=(18,21,29)
def mark(size, scale, rounded):
    S=size*4
    im=Image.new("RGBA",(S,S),BG+(255,))
    d=ImageDraw.Draw(im)
    if rounded:
        m=Image.new("L",(S,S),0); ImageDraw.Draw(m).rounded_rectangle([0,0,S-1,S-1],radius=int(S*0.22),fill=255)
        bg=Image.new("RGBA",(S,S),(0,0,0,0)); bg.paste(im,(0,0),m); im=bg; d=ImageDraw.Draw(im)
    # soft mint glow
    g=Image.new("RGBA",(S,S),(0,0,0,0)); gd=ImageDraw.Draw(g)
    cx=cy=S/2
    gd.ellipse([cx-S*.34*scale/0.7,cy-S*.34*scale/0.7,cx+S*.34*scale/0.7,cy+S*.34*scale/0.7],fill=MINT+(34,))
    im=Image.alpha_composite(im,g); d=ImageDraw.Draw(im)
    # shield
    w=S*0.50*scale/0.7; h=S*0.58*scale/0.7
    x0=cx-w/2; y0=cy-h/2
    pts=[(cx,y0),(x0+w,y0+h*0.16),(x0+w,y0+h*0.52),(cx+w*0.30,y0+h*0.86),(cx,y0+h),(cx-w*0.30,y0+h*0.86),(x0,y0+h*0.52),(x0,y0+h*0.16)]
    d.polygon(pts,fill=CARD); 
    d.line(pts[1:]+[pts[0],pts[1],pts[2]],fill=MINT,width=int(S*0.028),joint="curve")
    # relay mark: two nodes joined by an arrow (hand-off)
    r=w*0.085; lw=int(S*0.03)
    ax,ay=cx-w*0.20,cy+h*0.0; bx,by=cx+w*0.20,cy+h*0.0
    d.line([(ax,ay),(bx,by)],fill=MINT,width=lw)
    d.ellipse([ax-r*1.5,ay-r*1.5,ax+r*1.5,ay+r*1.5],fill=MINT)
    d.line([(bx-w*0.11,by-h*0.085),(bx,by),(bx-w*0.11,by+h*0.085)],fill=MINT,width=lw,joint="curve")
    # lock-ish dot below (trust cue)
    return im.resize((size,size),Image.LANCZOS)
mark(512,0.70,True).save("icon-512.png")
mark(192,0.70,True).save("icon-192.png")
mark(512,0.52,False).save("icon-maskable-512.png")   # full-bleed, content inside safe zone
mark(180,0.62,False).convert("RGB").save("apple-touch-icon.png")  # iOS applies its own rounding
mark(32,0.80,True).save("favicon-32.png")
