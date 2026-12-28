"""Modèles originaux de Quai 07. blender -b -t 2 -P scripts/modeles_blender.py

Une maille par pivot, niveau de détail et finition. Les coordonnées sont
celles du jeu (m, Y vers le haut, +X vers les fourches). Chaque origine
est le pivot de son parent dans jeu.js. Aucun déplacement de la physique.
"""
from collections import defaultdict
from math import cos, sin, tau, radians
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = 'METRIC'
batches = defaultdict(lambda: defaultdict(lambda: ([], [])))
sides = (-1, 1)


def add(key, verts, faces, bevel=0):
    v, f = batches[key][bevel]
    start = len(v)
    v.extend((x, -z, y) for x, y, z in verts)
    f.extend(tuple(start + i for i in face) for face in faces)


def prism(key, path, center, width, bevel=0, axis=2):
    """Extrusion dans la direction X, Y ou Z, points du contour dans le plan restant."""
    n = len(path)
    verts = []
    for side in sides:
        for a,b in path:
            p = [a,b]
            p.insert(axis, center + side * width / 2)
            verts.append(p)
    faces = [list(range(n)), list(range(n, 2*n))]
    faces.extend((i, (i+1)%n, (i+1)%n+n, i+n) for i in range(n))
    add(key, verts, faces, bevel)


def box(key, x,y,z, w,h,d, bevel=0):
    prism(key, [(x+w*i/2,y+h*j/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],z,d,bevel)


def tube(key, points, radius, facets=10, loop=False):
    """Axe courbe et section circulaire, avec ou sans variation de diamètre."""
    path = list(map(Vector, points))
    v, f = [], []
    n = len(path)
    for i,p in enumerate(path):
        a = path[i-1] if i or loop else p
        b = path[(i+1)%n] if i<n-1 or loop else p
        t = (b-a).normalized()
        if not i:
            u = t.orthogonal().normalized()
        w = t.cross(u).normalized()
        u = w.cross(t).normalized()
        r = radius[i] if isinstance(radius,list) else radius
        for j in range(facets):
            v.append(p+r*(u*cos(j*tau/facets)+w*sin(j*tau/facets)))
            if i or loop:
                k = i*facets
                l = ((i-1)%n)*facets
                q = (j+1)%facets
                f.append((k+j,k+q,l+q,l+j))
    if not loop:
        f.extend([list(range(facets)),list(range((n-1)*facets,n*facets))])
    add(key,v,f)


def pin(key, x,y,z, radius, height, axis=1, facets=12):
    a,b = [x,y,z],[x,y,z]
    a[axis] -= height/2
    b[axis] += height/2
    tube(key,[a,b],radius,facets)


def rim(key, x,y,z,r,thick, count=36, facets=6):
    tube(key,[(x+r*cos(a*tau/count),y+r*sin(a*tau/count),z) for a in range(count)],thick,facets,True)


def steering():
    # Volant trois branches gainé, branches évidées et pommeau déporté.
    rim('wheel_rubber',0,0,0,.164,.0205,56,10)
    rim('wheel_steel',0,0,-.013,.177,.0028,48,5)
    for k in range(3):
        a = k*tau/3
        def spoke(finish, path, z, depth, bevel):
            profile = [(x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)) for x,y in path]
            prism('wheel_'+finish,profile,z,depth,bevel)
        spoke('resin',[(-.045,-.027),(-.024,-.115),(-.039,-.149),(-.023,-.163),
                       (.023,-.163),(.039,-.149),(.024,-.115),(.045,-.027)],0,.037,.006)
        spoke('metal',[(-.026,-.044),(-.013,-.133),(.013,-.133),(.026,-.044)],.019,.008,.002)
        spoke('rubber',[(-.014,-.064),(-.006,-.113),(.006,-.113),(.014,-.064)],.023,.004,.0015)
        for t in (.056,.125):
            pin('wheel_steel',t*sin(a),-t*cos(a),.024,.004,.004,2,6)
    pin('wheel_resin',0,0,.004,.065,.057,2,32)
    rim('wheel_metal',0,0,.031,.057,.0035,32)
    pin('wheel_rubber',0,0,.035,.052,.016,2,32)
    rim('wheel_trim',0,0,.043,.039,.0022,32)
    # Trois barrettes du badge de la machine.
    for i in (-1,0,1):
        a = i*.016
        prism('wheel_trim',[(a-.012,-.015),(a-.002,-.015),(a+.012,.015),(a+.002,.015)],.044,.003,.0008)
    box('wheel_trim',0,.164,0,.022,.048,.048,.005)
    pin('wheel_metal',-.132,.097,.024,.014,.066,2,16)
    tube('wheel_rubber',[(-.132,.097,z) for z in (.036,.045,.071,.085,.089)],
         [.021,.031,.031,.024,.016],20)
    rim('wheel_trim',-.132,.097,.075,.029,.0022,20)
    pin('wheel_resin',-.132,.097,.089,.015,.004,2,16)
    rim('wheelFar_rubber',0,0,0,.164,.021,20,5)
    pin('wheelFar_rubber',0,0,0,.059,.046,2,10)
    for i in range(3):
        a=i*tau/3
        tube('wheelFar_rubber',[(0,0,0),(.16*sin(a),-.16*cos(a),0)],.017,4)


def controls():
    # Boîtier étanche à coins coupés et casquette. Le vrai LCD reste à Z=29 mm.
    prism('cluster_resin',[(-.186,-.073),(-.157,-.103),(.157,-.103),(.186,-.073),
                           (.186,.071),(.158,.099),(-.158,.099),(-.186,.071)],-.006,.06,.008)
    box('cluster_rubber',0,0,.022,.322,.16,.012,.005)
    for s in sides:
        box('cluster_metal',0,.077*s,.029,.313,.005,.006,.001)
        box('cluster_steel',.157*s,0,.029,.006,.15,.008,.001)
        box('cluster_amber',.177*s,0,.023,.007,.09,.005,.002)
        for t in sides:
            pin('cluster_metal',.166*s,.067*t,.025,.006,.006,2,8)
            pin('cluster_rubber',.166*s,.067*t,.028,.0027,.002,2,6)
        for i in range(4):
            box('cluster_rubber',s*(.084+i*.016),-.088,.025,.01,.006,.005,.0015)
    box('cluster_steel',0,.089,.04,.339,.017,.066,.005)
    box('cluster_amber',0,-.09,.025,.075,.004,.003,.001)
    # Pupitre de levage à embase moulée et soufflets à cinq plis.
    prism('levers_resin',[(.155,.91),(.341,.91),(.341,1.033),(.288,1.083),(.156,1.083)],
          .488,.17,.016)
    box('levers_steel',.229,1.082,.488,.118,.015,.159,.006)
    for i,z in enumerate([.45,.526]):
        pin('levers_rubber',.225,1.09,z,.035,.009,1,16)
        heights = [1.093+j*.006 for j in range(11)]
        tube('levers_rubber',[(.225,y,z) for y in heights],
             [.031-j*.0016+.004*(j%2) for j in range(11)],16)
        pin('levers_chrome',.225,1.19,z,.011,.086,1,12)
        pin('levers_metal',.225,1.155,z,.017,.013,1,12)
        tube('levers_rubber',[(.225,y,z) for y in (1.197,1.212,1.234,1.263,1.271)],
             [.016,.024,.035,.034,.027],20)
        pin('levers_amber' if not i else 'levers_metal',.225,1.257,z,.035,.011,1,20)
        pin('levers_amber' if not i else 'levers_resin',.225,1.272,z,.027,.006,1,20)
        for y in (1.227,1.235,1.243):
            pin('levers_resin',.225,y,z,.035,.003,1,20)
        # Gravure de commande sur le dessus.
        for s in sides:
            prism('levers_rubber',[(.225-.006,z+s*.003),(.225+.006,z+s*.003),
                                   (.225,z+s*.015)],1.2754,.001,axis=1)
    for s in sides:
        # Sorties d'air, encastrées dans la face supérieure du tableau.
        z=s*.205
        box('levers_rubber',.484,.956,z,.091,.022,.333,.007)
        for i in range(9):
            box('levers_steel',.485,.968,z+(i-4)*.034,.071,.006,.011,.002)
    # Bloc de trois commutateurs à bascule côté volant, deux repères de position.
    box('levers_rubber',.298,.966,-.406,.113,.052,.14,.009)
    for i in range(3):
        z=-.457+.05*i
        prism('levers_resin',[(.257,.99),(.338,.99),(.338,1.016),(.257,1.002)],z,.038,.003)
        box('levers_amber' if i==0 else 'levers_metal',.325,1.014,z,.008,.003,.022)
    pin('levers_rubber',.346,.962,0,.036,.034,1,16)
    pin('levers_red',.346,.99,0,.028,.03,1,16)
    pin('levers_red',.346,1.005,0,.034,.012,1,16)


def lifting():
    for s in sides:
        z = s*.305
        # Dessus porteur horizontal, bout aminci par-dessous. La longueur,
        # la largeur et la hauteur correspondent aux deux boîtes de Cannon.
        path=[(0,0),(1.36,0),(1.36,-.021),(1.312,-.034),(.98,-.074),(.77,-.08),(0,-.08)]
        prism('tines_blade',path,z,.115,.004)
        prism('tinesFar_blade',path,z,.115)
        # Talon, dos de fourche forgé, verrou et doigt de positionnement.
        back=[(-.082,.52),(.006,.52),(.006,.05),(.026,.017),(.054,0),
              (.007,-.08),(-.038,-.071),(-.072,-.042),(-.082,0)]
        prism('carriage_steel',back,z,.115,.007)
        box('carriage_metal',-.082,.225,z,.071,.149,.143,.009)
        box('carriage_steel',-.047,.507,z,.159,.069,.147,.009)
        pin('carriage_metal',-.068,.552,z,.021,.039,1,10)
        box('carriage_amber',-.045,.576,z,.094,.018,.039,.006)
        for y in (.194,.26):
            pin('carriage_metal',-.124,y,z,.017,.024,0,6)
        for side in sides:
            # Galets de guidage et cordons au pied des renforts.
            pin('carriage_metal',-.127,.417,z+side*.043,.044,.024,2,14)
            tube('carriage_metal',[(-.084,.057,z+side*.054),(-.084,.15,z+side*.054)],.006,6)
        box('carriageFar_steel',-.032,.219,z,.083,.589,.115)
        # Profilés en C et patins polis. Deux montants étroits côté conducteur
        # laissent la même fenêtre de visée que les glissières de la phase 5.
        for key,offset,w in [('mid',.364,.033),('top',.33,.031)]:
            p=s*offset
            box(key+'_steel',.97,1.14,p,.096,2.24,w,.004)
            box(key+'_metal',.917,1.14,p,.013,2.234,w*.7,.0025)
            for y in (.077,2.173):
                box(key+'_metal',.965,y,p,.111,.063,w+.006,.003)
        for key,offset,w in [('midOuter',.33,.105),('topOuter',.23,.095)]:
            p=s*offset
            box(key+'_steel',.969,1.14,p,w,2.24,w*.55,.005)
            for side in sides:
                box(key+'_metal',.96+side*.042,1.14,p,.019,2.24,w,.004)
            box(key+'Far_steel',.96,1.14,p,w,2.24,w)
        p=.44*s
        # Montant porteur, ailes et plat de frottement.
        box('frame_frame',.98,1.16,p,.13,2.26,.096,.008)
        for dx in (-.058,.058):
            box('frame_frame',.98+dx,1.16,p,.023,2.26,.12,.005)
        box('frame_metal',1.052,1.16,p,.008,2.23,.063,.002)
        box('frameFar_frame',.98,1.16,p,.13,2.26,.12)
        # Le fût est fixe. La tige monte avec le deuxième étage, y compris
        # à course maximale. Les embouts et la chape suivent le même pivot.
        p=.402*s
        pin('frame_steel',.835,.76,p,.034,1.37,1,16)
        pin('ram_chrome',.835,1.099,p,.018,2.144,1,16)
        pin('pump_blue',.835,.76,p,.038,1.128,1,16)
        for y in (.2,1.315):
            pin('pump_metal',.835,y,p,.041,.035,1,12)
        for y in (.128,.61,1.367,1.428):
            pin('frame_metal',.835,y,p,.041,.025,1,16)
        pin('frame_rubber',.835,1.45,p,.029,.015,1,16)
        pin('ram_steel',.835,2.165,p,.031,.072,1,16)
        box('ram_steel',.897,2.19,p,.171,.048,.047,.006)
        pin('ram_metal',.835,2.19,p,.016,.075,2,8)
        # Retour d'huile, colliers, coude serti et flexible.
        h=s*.498
        tube('frame_rubber',[(.897,.125,p),(.856,.125,h),(.838,.143,h),
             (.838,.198,h),(.838,1.232,h),(.837,1.268,h),(.835,1.282,s*.48),
             (.835,1.282,s*.424)],.011,9)
        for y in (.186,.74,1.225):
            pin('frame_metal',.838,y,h,.016,.043,1,8)
        pin('frame_metal',.835,1.282,s*.454,.018,.052,2,6)
        # Chaînes à rouleaux de part et d'autre du champ de vision.
        c=s*.46
        box('frame_rubber',.886,1.14,c,.021,2.057,.029)
        for j in range(31):
            y=.142+j*.065
            box('chain_steel',.87,y,c,.015,.055,.032)
            pin('chain_metal',.86,y+.019,c,.007,.012,0,6)
        pin('frame_steel',.91,2.162,c,.068,.052,2,18)
        pin('frame_metal',.91,2.162,c,.026,.067,2,8)
        for y in (.245,1.205,1.94):
            box('frame_frame',.9,y,c,.085,.047,.091,.005)
            pin('frame_metal',.851,y,c,.012,.014,0,6)
        box('frame_trim',.902,1.19,s*.506,.033,2.01,.007,.002)
        box('frameFar_metal',.842,1.155,p,.044,2.14,.044)
    box('carriage_frame',-.063,.23,0,.098,.127,1.04,.012)
    box('carriageFar_steel',-.063,.23,0,.098,.127,1.04)
    for y in (.176,.282):
        box('carriage_metal',-.117,y,0,.014,.017,1.016,.004)
    for j in range(-5,6):
        box('carriage_steel',-.115,.23,j*.086,.014,.044,.038,.004)
    box('cap_frame',.97,2.22,0,.12,.10,.78,.011)
    box('cap_metal',.913,2.183,0,.019,.016,.72,.003)
    box('capFar_frame',.97,2.22,0,.12,.10,.78)


def depot():
    # Sabots pliés et bandes de sécurité, un modèle partagé par les montants.
    prism('foot_guard',[(-.075,-.075),(.075,-.075),(.075,.054),(.055,.075),
                        (-.055,.075),(-.075,.054)],.26,.446,.002,1)
    for s in sides:
        pin('foot_metal',s*.051,.44,.077,.01,.009,2,6)
        box('foot_guard',s*.061,.079,.053,.019,.052,.059)
    # Agrafes de retenue des lisses. Les deux têtes sont placées au-dessus
    # et au-dessous du pion carré déjà présent sur chaque connecteur.
    for s in sides:
        pin('lock_metal',0,.068*s,.013,.017,.018,2,6)
    prism('lock_steel',[(-.054,-.082),(-.038,-.092),(-.038,.088),
                        (-.046,.102),(-.054,.102)],.013,.018)
    # Capot électrique de quai, bouton d'arrêt et gaine vers le linteau.
    box('dock_steel',1.866,1.62,.26,.192,.342,.102,.016)
    box('dock_metal',1.866,1.62,.314,.162,.31,.015,.005)
    pin('dock_amber',1.866,1.55,.33,.063,.018,2,20)
    pin('dock_red',1.866,1.55,.356,.041,.049,2,16)
    pin('dock_red',1.866,1.55,.379,.052,.019,2,20)
    for y in (1.66,1.719):
        pin('dock_steel',1.866,y,.329,.024,.021,2,12)
    tube('dock_steel',[(1.866,1.784,.26),(1.866,2.84,.26),(1.866,2.873,.23),
                       (1.866,2.901,.194)],.014,8)
    for y in (1.823,2.273,2.76):
        box('dock_metal',1.866,y,.247,.067,.028,.065,.004)
    for s in sides:
        box('dock_steel',s*1.748,1.51,.161,.032,2.964,.092,.008)
        box('dock_metal',s*1.726,1.51,.186,.018,2.946,.042,.004)
        box('dock_steel',s*1.86,.098,.264,.245,.113,.154,.016)
        # Poignées de manœuvre à hauteur de taille, en coordonnées du panneau.
        x=s*1.133
        box('handle_steel',x,0,.039,.287,.095,.017,.007)
        tube('handle_metal',[(x-.098,0,.043),(x-.098,0,.088),(x+.098,0,.088),(x+.098,0,.043)],.011,8)
        # Flasques de protection et cerclages des réglettes suspendues.
        box('light_steel',s*1.867,0,0,.043,.144,.364)
        box('light_steel',0,-.004,.17*s,3.737,.124,.021)
        for i in (-1,1):
            box('light_metal',s*1.62,.056,i*.138,.061,.092,.044)


def bake():
    # Appliquer les chanfreins avant de réunir les pièces par finition.
    for name,groups in batches.items():
        data=bpy.data.meshes.new(name)
        bm=bmesh.new()
        for radius,(verts,faces) in groups.items():
            piece=bpy.data.meshes.new('part')
            piece.from_pydata(verts,[],faces)
            part=bmesh.new()
            part.from_mesh(piece)
            bmesh.ops.recalc_face_normals(part,faces=list(part.faces))
            if radius:
                bmesh.ops.bevel(part,geom=list(part.edges),offset=radius,segments=2 if radius>=.005 else 1,
                                 affect='EDGES',clamp_overlap=True)
            part.to_mesh(piece)
            part.free()
            bm.from_mesh(piece)
            bpy.data.meshes.remove(piece)
        bm.to_mesh(data)
        bm.free()
        data.update()
        for f in data.polygons:
            f.use_smooth=True
        data.set_sharp_from_angle(angle=radians(55))
        uv=data.uv_layers.new()
        for f in data.polygons:
            axis=max(range(3),key=lambda i: abs(f.normal[i]))
            axes=[i for i in range(3) if i!=axis]
            for i in f.loop_indices:
                p=data.vertices[data.loops[i].vertex_index].co
                uv.data[i].uv=(p[axes[0]]*1.8,p[axes[1]]*1.8)
        obj=bpy.data.objects.new(name,data)
        bpy.context.collection.objects.link(obj)
        mod=obj.modifiers.new('Normales pondérées','WEIGHTED_NORMAL')
        mod.keep_sharp=True
    target=Path(__file__).resolve().parents[1]/'public/modeles/quai07.glb'
    bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',export_apply=True,
                              export_yup=True,export_materials='NONE',export_animations=False,
                              export_cameras=False,export_lights=False)


steering()
controls()
lifting()
depot()
bake()
