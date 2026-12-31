"""Importer ou extraire les bruitages mono PCM 16 bits, sans dépendance."""
import argparse
import base64
import json
from pathlib import Path
import wave

bank = Path(__file__).resolve().parents[1] / 'public' / 'sons.js'
names = ['engine', 'rolling', 'lift', 'dieselIdle', 'dieselPull', 'floor', 'rack', 'drop',
         'pain',
         *(kind + str(i) for kind in ('steel', 'wood') for i in range(6))]
prefix = '// PCM mono 24 kHz · scripts/sons.py\nconst warehousePCM='
rate = 24000


def pack(directory):
    sounds = {}
    for name in names:
        path = directory / (name + '.wav')
        with wave.open(str(path), 'rb') as sound:
            if sound.getparams()[:3] != (1, 2, rate) or not sound.getnframes():
                raise ValueError(f'{path} doit être en PCM mono 16 bits à {rate} Hz')
            sounds[name] = base64.b64encode(sound.readframes(sound.getnframes())).decode('ascii')
    bank.write_text(prefix + json.dumps(sounds, indent=2) + '\n', encoding='utf8')


def unpack(directory):
    sounds = json.loads(bank.read_text(encoding='utf8').removeprefix(prefix))
    directory.mkdir(parents=True, exist_ok=True)
    for name in names:
        with wave.open(str(directory / (name + '.wav')), 'wb') as sound:
            sound.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
            sound.writeframes(base64.b64decode(sounds[name], validate=True))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['extraire', 'importer'])
    parser.add_argument('dossier', type=Path)
    parser.add_argument('--pieton', action='store_true', help='Bruitages à pied en 48 kHz')
    args = parser.parse_args()
    if args.pieton:
        bank = bank.with_name('sons-pieton.js')
        names = [*(kind + str(i) for kind, count in [('walk', 4), ('run', 6), ('ratchet', 4)]
                   for i in range(count)), 'stretch', 'filmSnap', 'pant',
                 'jackLand', 'jackRoll', 'jackPump0', 'jackPump1', 'jackPump2', 'jackValve',
                 'jackEffort', 'jackPuff', 'jackEffortF', 'jackPuffF', 'pantF']
        prefix = '// PCM mono 48 kHz · scripts/sons.py --pieton\nconst pedestrianPCM='
        rate = 48000
    (unpack if args.action == 'extraire' else pack)(args.dossier)
