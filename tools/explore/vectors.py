# Anlam vektorleri. python -I vectors.py <data/explore klasoru> <model klasoru>
# Model: minishlab/potion-multilingual-128M (MIT). Site sozcuk dagarcigina ve 96 boyuta indirgenir; model dosyasi siteye girmez.
import sys, json, base64, subprocess, os
import numpy as np
from safetensors.numpy import load_file
from tokenizers import Tokenizer
D, M = sys.argv[1], sys.argv[2]; DIM = 96; here = os.path.dirname(os.path.abspath(__file__))
E = next(iter(load_file(f'{M}/model.safetensors').values())).astype(np.float32); tk = Tokenizer.from_file(f'{M}/tokenizer.json').compile(); print('model', E.shape)
unit = lambda x: x / np.maximum(np.linalg.norm(x, axis=-1, keepdims=True), 1e-9)
def emb(ws):
    return unit(np.stack([E[e.ids].mean(0) if e.ids else np.zeros(E.shape[1], np.float32) for e in tk.encode_batch(ws, add_special_tokens=False)]))
whole = sorted(((i, w[1:]) for w, i in tk.get_vocab().items() if w.startswith('\u2581') and len(w) > 3 and w[1:].isalpha()))
i8 = lambda x: base64.b64encode(np.clip(np.round(unit(x) * 127 / np.abs(unit(x)).max(-1, keepdims=True)), -127, 127).astype(np.int8).tobytes()).decode()
for l in ['tr', 'en', 'ru', 'uz']:
    d = json.loads(subprocess.run(['node', f'{here}/vec-dump.mjs', D, l], capture_output=True, text=True, check=True).stdout)
    words, face, idf = d['words'], d['face'], np.array(d['idf'], np.float32); W = emb(face); mean = W.mean(0); C = W - mean
    _, _, Vt = np.linalg.svd(C, full_matrices=False); P = Vt[:DIM]; X = unit(C @ P.T)
    pos = {w: i for i, w in enumerate(words)}; docs = np.zeros((len(d['docs']), DIM), np.float32)
    for n, t in enumerate(d['docs']):
        for i, w in t: docs[n] += w * idf[i] * X[i]
    keep = [i for i, w in enumerate(words) if d['df'][i] >= 2 or d['must'][i]]
    # sitede gecmeyen ama ayni anlam alanindaki gunluk sozcukler (sorgular icin)
    cyr = lambda w: any('\u0400' <= c <= '\u04ff' for c in w); cand = [w.lower() for _, w in whole[:120000] if cyr(w) == (l == 'ru')]; cand = [w for w in dict.fromkeys(cand)]
    R = emb(cand); K = X[keep]; Q = unit((R - mean) @ P.T); best = np.concatenate([(Q[a:a + 4000] @ K.T).max(1) for a in range(0, len(Q), 4000)])
    full = np.concatenate([(R[a:a + 4000] @ W[keep].T).max(1) for a in range(0, len(R), 4000)]); add = [i for i in np.argsort(-full) if full[i] < .999][:6000]
    fold = json.loads(subprocess.run(['node', f'{here}/vec-dump.mjs', D, l, 'fold'], input=json.dumps([cand[i] for i in add]), capture_output=True, text=True, check=True).stdout)
    ex = [(w, i) for w, i in zip(fold, add) if w and w not in pos]; seen = set(); ex = [(w, i) for w, i in ex if not (w in seen or seen.add(w))][:3500]
    ws = [words[i] for i in keep] + [w for w, _ in ex]; V = np.concatenate([K, Q[[i for _, i in ex]]]); mid = float(np.median(idf[keep]))
    json.dump({'dim': DIM, 'model': 'potion-multilingual-128M', 'words': ws, 'idf': [round(float(x), 2) for x in idf[keep]] + [round(mid, 2)] * len(ex), 'data': i8(V)}, open(f'{D}/vec-{l}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    p = f'{D}/index-{l}.json'; ix = json.load(open(p)); e8 = [i8(v[None]) for v in docs]
    for x, e in zip(ix['docs'], e8): x['e'] = e
    json.dump(ix, open(p, 'w'), ensure_ascii=False, separators=(',', ':')); print(l, len(keep), 'sozcuk +', len(ex), 'ek ·', os.path.getsize(f'{D}/vec-{l}.json') // 1024, 'KB', flush=True)
