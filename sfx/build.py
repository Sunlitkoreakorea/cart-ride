"""받아 둔 CC0 녹음(README 표)을 잘라 sfx.wav 와 구간표 sfx.js, 이어지는 소리 loop_*.mp3 를 만든다. 사용: python build.py <sfx-assets 폴더> <snowman/sfx 폴더>"""
import subprocess, sys, wave, json, pathlib, shutil, re, numpy as np
from scipy.signal import butter, sosfilt
SR = 32000; A, S, here = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), pathlib.Path(__file__).parent
fs = lambda n: A / 'fs' / f'{n}.mp3'; ken = lambda n: next(A.glob(f'x/*/Audio/{n}.ogg')); old = json.loads(re.search(r'SFX = (\{.*?\});', (S / 'sfx.js').read_text(encoding='utf-8')).group(1))
# 이름: [(파일, 시작, 길이)], 저음 자르기, 크기
CUT = {'clack': ([(fs('clack/0'), 0, .2), (fs('clack/1'), 0, .25), (fs('clack/2'), 0, .2)], 150, .35), 'land': ([(fs('crash/1'), 0, .8), (fs('clang/2'), 0, .7)], 60, 1.6), 'smash': ([(fs('crash/0'), 0, 2.2), (fs('crash/2'), 0, 1.8)], 40, 4),
  'boost': ([(fs('rocket/1'), 0, 1.3)], 60, 2.4), 'whoosh': ([(fs('whoosh2/0'), 0, .5), (fs('whoosh/0'), 0, .6)], 80, .8), 'bonk': ([(fs('bonk/0'), 0, .6), (fs('thud/3'), 0, .4)], 60, 1), 'fall': ([(fs('whistle/2'), 0, 1.2)], 100, 1), 'scream': ([(fs('scream/1'), 0, 1.1), (fs('scream/2'), 0, 1.3)], 120, 1.1),
  'yay': ([(fs('p2_yay/1'), 0, 1.9), (fs('crowd/0'), 0, 4)], 100, 2.4), 'tada': ([(fs('tada/0'), 0, 1.7)], 80, 2.2), 'win': ([(fs('fanfare/2'), 0, 3.3)], 80, 3), 'cp': ([(fs('ding/1'), 0, 1.3)], 200, 1), 'press': ([(fs('crash/2'), 0, 1.1)], 35, 2.6), 'boom': ([(fs('explosion/1'), 0, 3), ], 25, 5), 'fuse': ([(fs('fuse/0'), 0, 1.6)], 200, 1),
  'steam': ([(fs('steam/0'), 0, 1.2)], 150, .8), 'splash': ([(fs('splash/0'), 0, 2)], 60, 2.2), 'jump': ([(fs('boing/3'), 0, .4)], 100, .6), 'boing': ([(fs('boing/0'), 0, 1)], 80, 1.1), 'laugh': ([(fs('p_laughc/1'), 0, 2), (fs('laugh/1'), 0, 1.6)], 120, 1.3), 'pop': ([(fs('pop/2'), 0, .15)], 100, .5), 'chomp': ([(fs('slam/1'), 0, .9)], 50, 2), 'honk': ([(fs('p_clownhorn/2'), 0, 1.2)], 80, 1.6),
  'zap': ([(fs('zap/1'), 0, .7)], 150, 1), 'click': ([(ken('click_001'), 0, .12)], 100, .3), 'step': ([(ken('footstep00'), 0, .3), (ken('footstep01'), 0, .3), (ken('footstep02'), 0, .3), (ken('footstep03'), 0, .3)], 80, .3), 'bell': ([(fs('ding/0'), 0, .5)], 250, .6), 'party': ([(fs('p2_party/0'), 0, 1.6)], 120, 1.3),
  'horn': ([(S / 'sfx.wav', *old['horn'][0])], 60, 3.4), 'rumble': ([(S / 'sfx.wav', *old['rumble'][0])], 25, 4), 'collapse': ([(S / 'sfx.wav', *q) for q in old['collapse']], 40, 3)}
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
out, tab, pos = [], {}, 0
for name, (src, hp, e) in CUT.items():
    for f, t, d in src:
        x = load(f)[int(t * SR):int((t + d + 1) * SR)]; x = sosfilt(butter(2, hp, 'high', fs=SR, output='sos'), x); on = int(np.argmax(np.abs(x) > .1 * np.abs(x).max())); s = x[max(0, on - 60):][:int(d * SR)].copy(); n = min(60, len(s)); s[:n] *= np.linspace(0, 1, n); k = int(len(s) * .3); s[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2
        g = np.sqrt(e * 9 / ((s ** 2).sum() / SR * 1000)); s = np.tanh(s * g); s *= min(1, .97 / np.abs(s).max()); tab.setdefault(name, []).append([round(pos / SR, 4), round(len(s) / SR, 4)]); out += [s, np.zeros(SR // 25)]; pos += len(s) + SR // 25
y = np.concatenate(out)
with wave.open(str(here / 'sfx.wav'), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype('<i2').tobytes())
loops = json.loads(re.search(r'LOOPS = (\{.*?\});', (S / 'sfx.js').read_text(encoding='utf-8')).group(1))
for n in ['roll', 'wind', 'slide']: shutil.copy(S / f'loop_{n}.mp3', here / f'loop_{n}.mp3')
(here / 'sfx.js').write_text('// build.py 가 만든 구간표 [시작, 길이] (초)\nexport const SFX = ' + json.dumps(tab) + ';\nexport const LOOPS = ' + json.dumps({n: loops[n] for n in ['roll', 'wind', 'slide']}) + ';\n', encoding='utf-8'); print(round(len(y) / SR, 1), 's', {k: len(v) for k, v in tab.items()})
