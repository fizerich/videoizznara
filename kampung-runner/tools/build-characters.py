"""Bina watak budak berangka (GLB) daripada aset CC0 MakeHuman/MPFB2.

python3 tools/build-characters.py <mpfb/data> <makehuman_system_assets> assets/

Badan di bawah pakaian dibuang: hanya kepala, leher, lengan & tangan yang kekal.
Rangka dieksport tanpa putaran rehat supaya animasi larian boleh dibuat dengan kod.
"""
import sys, re, json, gzip, io, struct, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

DATA, SYS, OUT = sys.argv[1:4]
BONES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r']
PARENT = [None, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 0, 17, 18]

def obj(path):
    v, t, f, g, grp = [], [], [], [], ''
    for l in open(path, encoding='utf8', errors='ignore'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': v.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': t.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': grp = p[1] if len(p) > 1 else ''
        elif p[0] == 'f': f.append([tuple(int(x) - 1 if x else 0 for x in (q.split('/') + ['1'])[:2]) for q in p[1:]]); g.append(grp)
    return np.array(v), np.array(t), f, g

BV, BT, BF, BG = obj(f'{DATA}/3dobjs/base.obj')
CUBE = {}
for f, g in zip(BF, BG):
    if g.startswith('joint-'): CUBE.setdefault(g, set()).update(a for a, _ in f)
RIG = json.load(open(f'{DATA}/rigs/standard/rig.game_engine.json')); RIG = RIG.get('bones', RIG)
WJ = json.load(open(f'{DATA}/rigs/standard/weights.game_engine.json'))['weights']
W = np.zeros((len(BV), len(BONES)))
for b, lst in WJ.items():
    k = b
    if k == 'Root': continue
    while k not in BONES: k = RIG[k]['parent']
    for i, w in lst: W[i, BONES.index(k)] += w
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)

def target(V, name, k):
    for l in gzip.open(f'{DATA}/targets/{name}.target.gz', 'rt'):
        p = l.split()
        if len(p) == 4 and p[0][0] != '#': V[int(p[0])] += k * np.array([float(x) for x in p[1:]])

def body(sex, extra=()):
    V = BV.copy()
    for age, k in (('child', .58), ('baby', .42)):
        target(V, f'macrodetails/asian-{sex}-{age}', k); target(V, f'macrodetails/universal-male-{age}-averagemuscle-averageweight', k)
    for n, k in extra: target(V, n, k)
    return V

def fit(V, name):
    d = os.path.dirname(f'{SYS}/{name}'); sc = [1, 1, 1]; rows = []; dele = set(); mode = ''
    for l in open(f'{SYS}/{name}.mhclo', encoding='utf8', errors='ignore'):
        p = l.split()
        if not p or p[0][0] == '#': continue
        if p[0] in ('x_scale', 'y_scale', 'z_scale'):
            ax = 'xyz'.index(p[0][0]); sc[ax] = abs(V[int(p[1]), ax] - V[int(p[2]), ax]) / float(p[3])
        elif p[0] == 'verts': mode = 'v'
        elif p[0] == 'delete_verts': mode = 'd'
        elif p[0] == 'obj_file': of = p[1]
        elif mode == 'v' and re.match(r'^\d+$', p[0]): rows.append(p)
        elif mode == 'd':
            i = 0
            while i < len(p):
                a = int(p[i])
                if i + 1 < len(p) and p[i + 1] == '-': dele.update(range(a, int(p[i + 2]) + 1)); i += 3
                else: dele.add(a); i += 1
    P = np.zeros((len(rows), 3)); Q = np.zeros((len(rows), len(BONES)))
    for i, p in enumerate(rows):
        if len(p) == 1: P[i] = V[int(p[0])]; Q[i] = W[int(p[0])]
        else:
            a = [int(x) for x in p[:3]]; w = np.array([float(x) for x in p[3:6]]); o = np.array([float(x) for x in p[6:9]]) * sc
            P[i] = w @ V[a] + o; Q[i] = np.maximum(w, 0) @ W[a]
    Q /= np.maximum(Q.sum(1, keepdims=True), 1e-9)
    _, T, F, _ = obj(f'{d}/{of}'); return P, T, F, Q, dele

def normals(P, F):
    N = np.zeros_like(P)
    for f in F:
        i = [a for a, _ in f]
        for k in range(1, len(i) - 1): n = np.cross(P[i[k]] - P[i[0]], P[i[k + 1]] - P[i[0]]); N[[i[0], i[k], i[k + 1]]] += n
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)

def prim(P, T, F, Q, N=None):
    """Pecahkan ikut (bucu, uv) unik dan segi tigakan."""
    N = normals(P, F) if N is None else N; key = {}; idx = []
    for f in F:
        c = [key.setdefault(x, len(key)) for x in f]
        for k in range(1, len(c) - 1): idx += [c[0], c[k], c[k + 1]]
    v = np.array([a for a, _ in key]); t = np.array([b for _, b in key])
    q = Q[v]; j = np.argsort(-q, 1)[:, :4]; w = np.take_along_axis(q, j, 1); w /= w.sum(1, keepdims=True)
    uv = T[t].copy(); uv[:, 1] = 1 - uv[:, 1]
    flip = np.array([-1, 1, -1])  # MakeHuman menghadap +z, permainan berlari ke -z
    return dict(P=(P[v] * flip / 10), N=N[v] * flip, UV=uv, J=j, W=w, I=np.array(idx))

def hijab(V, faces, cloth):
    """Tudung: salinan kulit kepala/leher/dada atas yang dikembang dan dilicinkan."""
    jp = lambda n: V[list(CUBE[n])].mean(0)
    head, neck = jp('joint-head'), jp('joint-neck'); top = V[[a for f in faces for a, _ in f], 1].max()
    N = normals(V, faces); hb, nb = BONES.index('head'), BONES.index('neck_01')
    eye = (jp('joint-l-eye') + jp('joint-r-eye')) / 2; low = eye[1] - (top - eye[1]) * 0.98 - .45
    chin = eye[1] - (top - eye[1]) * 0.98
    # bukaan muka berbentuk bujur
    def face_hole(p): return p[2] > head[2] + .12 and (p[0] / .5) ** 2 + ((p[1] - (eye[1] - .24)) / .74) ** 2 < 1
    use = [f for f in faces if all(V[a, 1] > low and abs(V[a, 0]) < (.62 if V[a, 1] < chin else 1.1) for a, _ in f) and not all(face_hole(V[a]) for a, _ in f)
           and np.mean([W[a, [BONES.index(b) for b in ('upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r')]].sum() for a, _ in f]) < .5]
    ids = sorted({a for f in use for a, _ in f}); m = {a: i for i, a in enumerate(ids)}
    P = V[ids].copy(); n = N[ids]; F = [[(m[a], m[a]) for a, _ in f] for f in use]
    nb_ = [set() for _ in ids]; edge = {}
    for f in F:
        c = [a for a, _ in f]
        for i in range(len(c)): a, b = c[i], c[(i + 1) % len(c)]; nb_[a].add(b); nb_[b].add(a); e = (min(a, b), max(a, b)); edge[e] = edge.get(e, 0) + 1
    rim = {x for e, k in edge.items() if k == 1 for x in e}
    hole = np.array([i in rim and P[i, 1] > chin - .2 for i in range(len(ids))])
    P += n * np.where(hole, .06, .17)[:, None]
    # kepala -> bentuk bujur licin (telinga & rambut di dalam)
    hc = np.array([0, eye[1] + .12, (head[2] + V[ids][:, 2].min()) / 2 + .32]); up = V[ids][V[ids][:, 1] > eye[1] + .45]; ell = np.array([np.abs(up[:, 0]).max() + .16, top - hc[1] + .16, hc[2] - V[ids][:, 2].min() + .16])
    for i in range(len(P)):
        if not hole[i] and P[i, 1] > chin + .35:
            d = (P[i] - hc) / ell; r = np.linalg.norm(d); e = hc + (P[i] - hc) / max(r, 1e-6); near = max(0, 1 - np.linalg.norm(P[hole] - P[i], axis=1).min() / .35); P[i] = e * (1 - near * .6) + P[i] * near * .6
    A = [np.array(sorted(x)) for x in nb_]
    for it in range(26):
        Q = P.copy()
        for i, a in enumerate(A):
            if i in rim: 
                r = [b for b in a if b in rim]
                if len(r) >= 2: Q[i] = P[i] * .5 + P[r].mean(0) * .5
            else: Q[i] = P[i] * .35 + P[a].mean(0) * .65
        P = Q
    P += normals(P, F) * np.where(hole, .05, .14)[:, None]
    T = np.stack([np.arctan2(P[:, 0], P[:, 2]) / 3.1416 * 2, P[:, 1] / 3], 1)
    Q = W[ids].copy(); y = P[:, 1]; h = np.clip((y - (chin - .4)) / .5, 0, 1)[:, None]; I = np.eye(len(BONES)); Q = I[hb] * h + I[nb] * (1 - h)
    # kain dari dagu ke bahu & dada: grid bersih di luar baju, jatuh lurus
    A_, V_ = 48, 14; ax = np.array([0, 0, neck[2] + .12]); C = np.vstack([cloth, V[sorted({a for f in faces for a, _ in f})]]); C = C[np.abs(C[:, 0]) < 1.5]; d = C - ax; th, rad = np.arctan2(d[:, 0], d[:, 2]), np.hypot(d[:, 0], d[:, 2]); G = np.zeros((V_, A_, 3))
    ytop = chin + .12
    for j in range(A_):
        t = -np.pi + 2 * np.pi * j / A_; f = abs(np.cos(t)); hem = neck[1] - .32 - 1.05 * f ** 1.3; near = np.abs((th - t + np.pi) % (2 * np.pi) - np.pi) < .2
        for i in range(V_):
            u = i / (V_ - 1); y = ytop + (hem - ytop) * u; m_ = near & (C[:, 1] > y - .06) & (C[:, 1] < chin - .15); G[i, j] = [t, y, max(.56 + .42 * u, (rad[m_].max() if m_.any() else 0) + .1)]
    for _ in range(10): r_ = G[..., 2]; q_ = np.pad(r_, ((1, 1), (0, 0)), 'edge'); G[..., 2] = np.maximum(r_ * .4 + .2 * (np.roll(r_, 1, 1) + np.roll(r_, -1, 1)) + .1 * (q_[2:] + q_[:-2]), 0)
    G[..., 2] += .05 + .035 * np.sin(G[..., 0] * 7) * np.linspace(0, 1, V_)[:, None]; G[0, :, 2] -= .12
    g = np.stack([ax[0] + np.sin(G[..., 0]) * G[..., 2], G[..., 1], ax[2] + np.cos(G[..., 0]) * G[..., 2]], -1).reshape(-1, 3); n0 = len(P)
    F = F + [[(n0 + a, n0 + a) for a in (i * A_ + j, (i + 1) * A_ + j, (i + 1) * A_ + (j + 1) % A_, i * A_ + (j + 1) % A_)] for i in range(V_ - 1) for j in range(A_)]
    k = np.repeat(np.linspace(0, 1, V_), A_)[:, None]; Q = np.vstack([Q, I[nb] * (1 - k) * .9 + I[hb] * (1 - k) * .1 + I[BONES.index('spine_03')] * k]); P = np.vstack([P, g]); T = np.vstack([T, np.stack([G[..., 0] / 3.1416 * 2, G[..., 1] / 3], -1).reshape(-1, 2)])
    return P, T, F, Q, face_hole

def webp(im, q=82): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); return b.getvalue()

def recolor(im, col, mask, base=None):
    a = np.asarray(im.convert('RGB')).astype(float); L = a @ [.3, .59, .11]; m = mask > .5; ref = base or np.percentile(L[m], 60)
    out = np.array(col, float) * (L / ref)[..., None] ** .85; return a * (1 - mask[..., None]) + np.clip(out, 0, 255) * mask[..., None]

def uvmask(size, T, F, sel):
    im = Image.new('L', (size, size)); d = ImageDraw.Draw(im)
    for f, s in zip(F, sel):
        if s: d.polygon([(T[t][0] * size, (1 - T[t][1]) * size) for _, t in f], fill=255, outline=255)
    return im

def glb(path, prims, joints, mats, images):
    buf = bytearray(); views, acc = [], []
    def view(b, tgt=None):
        while len(buf) % 4: buf.append(0)
        views.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(b), **({'target': tgt} if tgt else {})}); buf.extend(b); return len(views) - 1
    def ac(arr, ct, ty, tgt=None, norm=False, mm=False):
        x = {'bufferView': view(arr.tobytes(), tgt), 'componentType': ct, 'count': len(arr), 'type': ty}
        if norm: x['normalized'] = True
        if mm: x['min'], x['max'] = arr.min(0).tolist(), arr.max(0).tolist()
        acc.append(x); return len(acc) - 1
    ps = []
    for p, m in prims:
        n8 = np.zeros((len(p['N']), 4), np.int8); n8[:, :3] = np.round(p['N'] * 127); w8 = np.round(p['W'] * 255).astype(int); w8[:, 0] += 255 - w8.sum(1)
        n = {'bufferView': view(n8.tobytes(), 34962), 'componentType': 5120, 'count': len(n8), 'type': 'VEC3', 'normalized': True}; views[-1]['byteStride'] = 4; acc.append(n); ni = len(acc) - 1
        ps.append({'attributes': {'POSITION': ac(p['P'].astype('<f4'), 5126, 'VEC3', 34962, mm=True), 'NORMAL': ni, 'TEXCOORD_0': ac(p['UV'].astype('<f4'), 5126, 'VEC2', 34962), 'JOINTS_0': ac(p['J'].astype(np.uint8), 5121, 'VEC4', 34962), 'WEIGHTS_0': ac(w8.astype(np.uint8), 5121, 'VEC4', 34962, True)}, 'indices': ac(p['I'].astype('<u4' if p['I'].max() > 65535 else '<u2'), 5125 if p['I'].max() > 65535 else 5123, 'SCALAR', 34963), 'material': m})
    nodes = []
    for i, b in enumerate(BONES):
        par = joints[PARENT[i]] if PARENT[i] is not None else np.zeros(3); n = {'name': b, 'translation': (joints[i] - par).tolist()}; ch = [k for k, q in enumerate(PARENT) if q == i]
        if ch: n['children'] = ch
        nodes.append(n)
    ib = np.tile(np.eye(4, dtype='<f4'), (len(BONES), 1, 1)); ib[:, 3, :3] = -np.array(joints)
    skin = {'joints': list(range(len(BONES))), 'inverseBindMatrices': ac(ib.reshape(-1, 16).astype('<f4'), 5126, 'MAT4')}
    nodes.append({'name': 'mesh', 'mesh': 0, 'skin': 0}); imgs = [{'bufferView': view(b), 'mimeType': 'image/webp'} for b in images]
    while len(buf) % 4: buf.append(0)
    j = {'asset': {'version': '2.0', 'copyright': 'CC0: MakeHuman / MPFB2 assets'}, 'extensionsUsed': ['EXT_texture_webp'], 'scene': 0, 'scenes': [{'nodes': [0, len(BONES)]}], 'nodes': nodes, 'meshes': [{'primitives': ps}], 'skins': [skin], 'materials': mats, 'images': imgs, 'samplers': [{'wrapS': 10497, 'wrapT': 10497}], 'textures': [{'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': i}}} for i in range(len(imgs))], 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(buf)}]}
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(buf)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf)); print(path, round(os.path.getsize(path) / 1024), 'KB', sum(len(p['I']) // 3 for p, _ in prims), 'segi tiga')

def mat(name, tex, rough=.8, alpha=None, double=False):
    m = {'name': name, 'pbrMetallicRoughness': {'baseColorTexture': {'index': tex}, 'roughnessFactor': rough, 'metallicFactor': 0}}
    if alpha: m['alphaMode'], m['alphaCutoff'] = 'MASK', alpha
    if double: m['doubleSided'] = True
    return m

def build(name, sex, suit, skin, tone, top, bottom, scarf=None, number=None):
    u = 'expression/units/asian/'; smile = [(u + 'mouth-corner-puller', .42)] + [(f'{u}eyebrows-{x}-inner-up', .3) for x in ('left', 'right')] + [(f'{u}eyebrows-{x}-up', .3) for x in ('left', 'right')]
    V = body(sex, smile); bf = [f for f, g in zip(BF, BG) if g == 'body']
    cl = fit(V, f'clothes/{suit}/{suit}'); sh = fit(V, 'clothes/shoes05/shoes05'); hidden = {i for i in cl[4] | sh[4] if W[i, BONES.index('neck_01')] < .12}
    ok = np.array([W[i, [BONES.index(b) for b in ('head', 'neck_01', 'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r')]].sum() > .5 for i in range(len(V))])
    nk = V[list(CUBE['joint-neck'])].mean(0); ring = {i for i in range(len(V)) if V[i, 1] > nk[1] - .42 and abs(V[i, 0]) < .5}
    keep = [f for f in bf if all(a in ring or (ok[a] and a not in hidden) for a, _ in f)]
    N = normals(V, bf); prims, imgs, mats = [], [], []
    def add(p, im, *a, **k): imgs.append(im); mats.append(mat(a[0], len(imgs) - 1, *a[1:], **k)); prims.append((p, len(mats) - 1))
    if scarf: # kulit di bawah tudung dibuang
        hj = hijab(V, bf, cl[0]); hd = [BONES.index('head'), BONES.index('neck_01')]; grow = lambda p: abs(p[0]) < .56 and hj[4](np.array([p[0] * .86, p[1], p[2] + .3])) or hj[4](p)
        full = keep; keep = [f for f in keep if np.mean([W[a, hd].sum() for a, _ in f]) < .5 or any(grow(V[a]) for a, _ in f)]
        kept = {id(f) for f in keep}; under = [f for f in full if id(f) not in kept and all(abs(V[a, 0]) < .7 for a, _ in f)]  # lapisan dalam tudung menutup celah
    s = Image.open(skin).convert('RGB').resize((1024, 1024), Image.LANCZOS); s = Image.blend(s, s.filter(ImageFilter.GaussianBlur(4)), .6); s = Image.fromarray(np.clip(np.asarray(s) * np.array(tone), 0, 255).astype(np.uint8))
    add(prim(V, BT, keep, W, N), webp(s), 'kulit', .62)
    # baju & seluar
    P, T, F, Q, _ = cl; d = Image.open(f'{SYS}/clothes/{suit}/{suit}_diffuse.png').convert('RGB'); ao = Image.open(f'{SYS}/clothes/{suit}/{suit}_ao.png').convert('L').resize(d.size)
    waist = V[list(CUBE['joint-pelvis'])].mean(0)[1]
    hsv = np.asarray(d.convert('HSV')).astype(float); up = [np.mean([P[a, 1] for a, _ in f]) > waist - (.55 if scarf else .1) for f in F]
    mt = np.asarray(uvmask(d.size[0], T, F, up).filter(ImageFilter.GaussianBlur(1))).astype(float) / 255
    a = recolor(d, top, mt); a = recolor(Image.fromarray(a.astype(np.uint8)), bottom, 1 - mt) if bottom else a
    # licinkan logo asal di dada
    d2 = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); hue = hsv[..., 0]; logo = ((np.abs(hue - np.median(hue[mt > .5])) > 14) | (hsv[..., 1] < 70)) & (mt > .5)
    lm = Image.fromarray((logo * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(3)); flat = Image.new('RGB', d2.size, tuple(top)); d2 = Image.composite(Image.blend(d2.filter(ImageFilter.GaussianBlur(24)), flat, .5), d2, lm)
    if number:
        c = V[list(CUBE['joint-spine-2'])].mean(0); Z = d2.size[0]; ov = Image.new('L', (512, 512)); ImageDraw.Draw(ov).text((256, 256), number, font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 330), fill=255, anchor='mm'); ov = np.asarray(ov).astype(float) / 255; px = np.asarray(d2).astype(float).copy(); wide = 1.75
        for f in F:
            if P[[x for x, _ in f]].mean(0)[2] > c[2] - .1: continue
            for k in range(1, len(f) - 1):
                q = [f[0], f[k], f[k + 1]]; A = np.array([[T[t][0] * Z, (1 - T[t][1]) * Z] for _, t in q]); B = P[[x for x, _ in q]]; lo, hi = np.floor(A.min(0)).astype(int) - 1, np.ceil(A.max(0)).astype(int) + 2
                M = np.vstack([A.T, np.ones(3)]); 
                if abs(np.linalg.det(M)) < 1e-6: continue
                gx, gy = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1])); w = np.linalg.solve(M, np.stack([gx.ravel(), gy.ravel(), np.ones(gx.size)])); ok_ = (w > -.03).all(0); pos = w.T @ B
                u, v = (.5 - pos[:, 0] / wide) * 512, (.5 - (pos[:, 1] - c[1] - .1) / wide) * 512; ok_ &= (u >= 0) & (u < 511) & (v >= 0) & (v < 511); ix, iy = gx.ravel()[ok_] % Z, gy.ravel()[ok_] % Z; al = ov[v[ok_].astype(int), u[ok_].astype(int)][:, None] * .93; px[iy, ix] = px[iy, ix] * (1 - al) + 245 * al
        d2 = Image.fromarray(px.astype(np.uint8))
    d2 = Image.fromarray((np.asarray(d2) * (np.asarray(ao).astype(float)[..., None] / 255 * .75 + .25)).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS); add(prim(P, T, F, Q), webp(d2), 'baju', .88)
    P, T, F, Q, _ = sh; add(prim(P, T, F, Q), webp(Image.open(f'{SYS}/clothes/shoes05/shoes05_diffuse.png').convert('RGB').resize((512, 512), Image.LANCZOS)), 'kasut', .7)
    P, T, F, Q, _ = fit(V, 'eyes/low-poly/low-poly'); add(prim(P, T, F, Q), webp(Image.open(f'{SYS}/eyes/materials/brown_eye.png').convert('RGB').resize((256, 256))), 'mata', .15)
    P, T, F, Q, _ = fit(V, 'eyebrows/eyebrow001/eyebrow001'); eb = np.asarray(Image.open(f'{SYS}/eyebrows/eyebrow001/eyebrow001.png').convert('RGBA').resize((256, 256))).copy(); eb[..., :3] = (74, 50, 38); add(prim(P, T, F, Q), webp(Image.fromarray(eb)), 'kening', .9, alpha=.35, double=True)
    if scarf:
        P, T, F, Q, _ = hj; m_ = sorted({a for f in under for a, _ in f}); at = {a: len(P) + i for i, a in enumerate(m_)}; F = F + [[(at[a], at[a]) for a, _ in f] for f in under]; P = np.vstack([P, V[m_] - N[m_] * .03]); Q = np.vstack([Q, W[m_]]); T = np.vstack([T, V[m_][:, :2] / 3]); rng = np.random.default_rng(3); g = np.full((128, 128, 3), scarf, float) * (1 + rng.normal(0, .025, (128, 128, 1))); add(prim(P, T, F, Q), webp(Image.fromarray(np.clip(g, 0, 255).astype(np.uint8))), 'tudung', .9, double=True)
    else:
        P, T, F, Q, _ = fit(V, 'hair/short02/short02'); h = Image.open(f'{SYS}/hair/short02/short02_diffuse.png').convert('RGBA').resize((1024, 1024), Image.LANCZOS); x = np.asarray(h).astype(float); L = x[..., :3].mean(-1, keepdims=True); x[..., :3] = np.array([46, 34, 28]) * (L / max(1, L[x[..., 3] > 128].mean())); add(prim(P, T, F, Q), webp(Image.fromarray(np.clip(x, 0, 255).astype(np.uint8))), 'rambut', .55, alpha=.4, double=True)
    J = [V[list(CUBE[RIG[b]['head']['cube_name']])].mean(0) * [-1, 1, -1] / 10 for b in BONES]; low = min(p['P'][:, 1].min() for p, _ in prims)
    for p, _ in prims: p['P'][:, 1] -= low
    J = [j - [0, low, 0] for j in J]; glb(f'{OUT}/{name}.glb', prims, J, mats, imgs)

SK = f'{SYS}/skins'
AM, AF = f'{SK}/young_asian_male/young_lightskinned_male_diffuse3.png', f'{SK}/young_asian_female/young_lightskinned_female_diffuse3.png'
T_ = (.94, .83, .76)
build('awang-kampung', 'male', 'male_casualsuit04', AM, T_, (36, 92, 190), None, number='10')
build('awang-gigi', 'male', 'male_casualsuit04', AM, T_, (125, 18, 52), None, number='10')
build('melur', 'female', 'male_casualsuit02', AF, (.98, .88, .82), (226, 120, 146), (52, 58, 84), scarf=(238, 196, 204))
