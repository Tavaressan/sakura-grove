# blender -b --factory-startup --python preview.py -- <gerador> <saida> [vistas]
import sys, os, runpy, math, bpy, time
from mathutils import Vector
sys.dont_write_bytecode=True
ch,out,*rest=sys.argv[sys.argv.index("--")+1:]
want=rest[0].split(",") if rest else None
sys.argv=[sys.argv[0],"--"]
t0=time.time()
runpy.run_path(ch+"/build_character.py",run_name="__main__")
print("BUILD",round(time.time()-t0,1))
import animation as A
arm=next(o for o in bpy.data.objects if o.type=="ARMATURE"); hat=bpy.data.objects["HatMesh"]
sc=bpy.context.scene; sc.render.engine="BLENDER_EEVEE"; sc.eevee.taa_render_samples=24
sc.view_settings.view_transform="Standard"; w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True
bg=next(n for n in w.node_tree.nodes if n.type=="BACKGROUND"); bg.inputs[0].default_value=(.62,.66,.62,1); bg.inputs[1].default_value=.55
for loc,p,s in (((-2.5,-3,3.4),190,1.0),((2.8,-2,2.0),35,2.5),((.5,3,3),110,1.2)):
    l=bpy.data.lights.new("l","AREA"); l.energy,l.size=p,s; o=bpy.data.objects.new("l",l); o.location=loc
    o.rotation_euler=(Vector((0,0,1.2))-Vector(loc)).to_track_quat("-Z","Y").to_euler(); sc.collection.objects.link(o)
cam=bpy.data.objects.new("c",bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera=cam; cam.data.lens=85
def SHUT(k=1.0):
    q=A.Pose(); q.lids(k); return q
IDLE=lambda:A.idle(0.0); LOOK=lambda:A.look_at_sakura(2.6); REST=lambda:A.Pose()
# nome: (pose, graus, alvo, dist, tamanho, chapeu, subida)
V={"face":(REST,0,(0,0,1.60),.95,(700,760),1,0),"face34":(REST,38,(0,0,1.60),.95,(700,760),1,0),"prof":(REST,90,(0,0,1.60),.95,(700,760),1,0),
"nohat":(REST,0,(0,0,1.63),.95,(700,760),0,0),"nohat34":(REST,38,(0,0,1.63),.95,(700,760),0,.15),"nohatprof":(REST,90,(0,0,1.63),.95,(700,760),0,0),"nohatback":(REST,160,(0,0,1.63),.95,(700,760),0,.1),
"chest":(REST,0,(0,0,1.36),1.35,(760,760),1,0),"chest34":(REST,35,(0,0,1.36),1.35,(760,760),1,0),
"front":(IDLE,0,(0,0,.92),5,(480,860),1,0),"q":(IDLE,40,(0,0,.92),5,(480,860),1,0),"side":(IDLE,90,(0,0,.92),5,(480,860),1,0),"back":(IDLE,180,(0,0,.92),5,(480,860),1,0),"backq":(IDLE,150,(0,0,1.2),2.6,(760,860),1,.3),
"c1":(LOOK,82,(0,-.12,1.42),2.1,(900,800),1,.05),"lookl":(LOOK,-50,(0,-.1,1.42),2.1,(800,800),1,0),
"handup":(LOOK,82,(0,-.27,1.52),.62,(700,760),1,0),"handup2":(LOOK,-60,(0,-.27,1.52),.62,(700,760),1,0),"hand":(IDLE,90,(0,-.07,.84),.75,(600,700),1,0),"hand2":(IDLE,0,(-.24,-.07,.84),.75,(600,700),1,0),
"grab":(lambda:A.lying_down(1.55),-40,(0,0,1.5),2.0,(700,700),1,0),"grabback":(lambda:A.lying_down(1.55),215,(0,0,1.45),2.0,(700,700),1,.2),
"elbow":(LOOK,-75,(.15,-.1,1.25),1.1,(700,700),1,0),"elbowin":(LOOK,60,(.15,-.15,1.25),1.0,(700,700),1,0),"sit":(lambda:A.lying_down(5.0),60,(0,.4,.35),2.8,(700,700),1,.4),"lie":(lambda:A.lying_down(9.0),70,(0,.6,.2),2.8,(900,600),1,1.3),
"tie":(REST,0,(0,-.05,1.43),.42,(760,760),1,0),"tie34":(REST,40,(0,-.05,1.43),.42,(760,760),1,.05),"tieside":(REST,80,(0,-.05,1.43),.42,(760,760),1,0),
"shut":(SHUT,0,(0,0,1.63),.45,(760,500),1,0),"half":(lambda:SHUT(.28),0,(0,0,1.63),.45,(760,500),1,0),"tielow":(REST,0,(0,-.05,1.23),.5,(760,760),1,0),"tielow34":(REST,35,(0,-.05,1.23),.5,(760,760),1,.1),
"ear":(REST,90,(0,.01,1.61),.36,(700,760),1,0),"ear34":(REST,50,(-.06,.0,1.61),.36,(700,760),1,0),"earback":(REST,140,(-.06,.02,1.61),.36,(700,760),1,0),"earfront":(REST,0,(-.06,.0,1.61),.36,(700,760),1,0),
"shoe":(REST,50,(0,-.06,.08),.95,(760,520),1,.35),"hat":(REST,-50,(0,0,1.74),.95,(760,560),1,.3)}
for n,(pose,deg,tg,d,size,h,rise) in V.items():
    if want and n not in want: continue
    A.apply(arm,pose()); bpy.context.view_layer.update()
    a=math.radians(deg); T=Vector(tg); cam.location=T+Vector((-math.sin(a)*d,-math.cos(a)*d,rise)); cam.data.clip_start=.02
    cam.rotation_euler=(T-cam.location).to_track_quat("-Z","Y").to_euler(); sc.render.resolution_x,sc.render.resolution_y=size
    hat.hide_render=not h; sc.render.filepath=f"{out}/{n}.png"; bpy.ops.render.render(write_still=True)
print("ALL",round(time.time()-t0,1))
