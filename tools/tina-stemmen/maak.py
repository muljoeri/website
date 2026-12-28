#!/usr/bin/env python3
"""Maakt de stemmen van Tina Ballerina met Google Text-to-Speech.

    python3 tools/tina-stemmen/maak.py

Leest alle zinnen uit public_html/tina/teksten.js en schrijft ze als mp3 in
public_html/tina/stemmen-ai.js. Alleen nieuwe of veranderde zinnen worden
opnieuw gemaakt. Nodig: node, ffmpeg (met rubberband) en toegang tot
texttospeech.googleapis.com. De sleutel komt uit GOOGLE_TTS_KEY; in de
cloudomgeving zet de proxy hem er zelf bij. De sleutel hoort nooit in de code.
"""
import array
import base64
import concurrent.futures
import hashlib
import io
import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
import wave
from pathlib import Path

SPEL = Path(__file__).resolve().parents[2] / 'public_html' / 'tina'
UIT = SPEL / 'stemmen-ai.js'
STEM = 'nl-NL-Chirp3-HD-Leda'
EIGEN_STEM = {'balt': 'nl-NL-Chirp3-HD-Puck'}   # wie niet als Leda praat
VERSIE = 1   # ophogen om alles opnieuw te maken

# Per spreker: (halve tonen hoger of lager, spreeksnelheid).
SPREKERS = {
    'tina': (0, 0.95), 'verteller': (0, 0.92), 'balt': (0, 0.95), 'egel': (2, 0.95),
    'kikker': (-2.5, 0.95), 'mol': (-4, 0.92), 'maan': (-5, 0.85), 'uil': (-3.5, 0.85),
    'bijen': (5, 1.05),
}

# Bij de letters de klank, niet de letternaam: "muh", niet "em".
KLANKEN = {
    'M': ('Muh', 'mə'), 'S': ('Suh', 'sə'), 'K': ('Kuh', 'kə'), 'T': ('Tuh', 'tə'),
    'H': ('Huh', 'ɦə'), 'V': ('Vuh', 'və'), 'W': ('Wuh', 'ʋə'), 'B': ('Buh', 'bə'),
    'A': ('Aah', 'aː'), 'E': ('Eeh', 'eː'), 'U': ('Uh', 'ʏ'),
}

KOP = """// Gemaakt door tools/tina-stemmen/maak.py; niet met de hand aanpassen.
// Per zin: [seconden, kenmerk, mp3 in base64].
window.AI_STEMMEN = """


def teksten():
    code = ("const vm=require('vm'),fs=require('fs'),c={};vm.createContext(c);"
            "vm.runInContext(fs.readFileSync(process.argv[1],'utf8')+';this.T=TEKSTEN',c);"
            "console.log(JSON.stringify(c.T))")
    uit = subprocess.run(['node', '-e', code, str(SPEL / 'teksten.js')], check=True, capture_output=True, text=True)
    return json.loads(uit.stdout)


def bestaand():
    if not UIT.exists():
        return {}
    tekst = UIT.read_text(encoding='utf-8')
    return json.loads(tekst[tekst.index(KOP.splitlines()[-1]) + len(KOP.splitlines()[-1]):].rstrip().rstrip(';'))


def opdracht(zin_id, zin):
    """Wat we aan Google vragen, en hoe we het daarna bewerken."""
    tonen, snelheid = SPREKERS[zin['wie']]
    invoer = {'text': zin['tekst']}
    if zin_id.startswith('letter.'):
        letter, rest = zin['tekst'].split(' ', 1)
        woord, ipa = KLANKEN[letter]
        invoer = {
            'text': f'{woord} {rest}',
            'customPronunciations': {'pronunciations': [
                {'phrase': woord, 'phoneticEncoding': 'PHONETIC_ENCODING_IPA', 'pronunciation': ipa}]},
        }
    vraag = {
        'input': invoer,
        'voice': {'languageCode': 'nl-NL', 'name': EIGEN_STEM.get(zin['wie'], STEM)},
        'audioConfig': {'audioEncoding': 'LINEAR16', 'speakingRate': snelheid},
    }
    kenmerk = hashlib.sha1(json.dumps([VERSIE, vraag, tonen], sort_keys=True).encode()).hexdigest()[:10]
    return vraag, tonen, kenmerk


def google(vraag):
    koppen = {'Content-Type': 'application/json'}
    if os.environ.get('GOOGLE_TTS_KEY'):
        koppen['X-Goog-Api-Key'] = os.environ['GOOGLE_TTS_KEY']
    verzoek = urllib.request.Request('https://texttospeech.googleapis.com/v1/text:synthesize',
                                     data=json.dumps(vraag).encode(), headers=koppen)
    for poging in range(6):
        try:
            with urllib.request.urlopen(verzoek, timeout=90) as antwoord:
                return base64.b64decode(json.load(antwoord)['audioContent'])
        except urllib.error.HTTPError as fout:
            if fout.code not in (429, 500, 502, 503) or poging == 5:
                raise RuntimeError(f'HTTP {fout.code}: {fout.read().decode()[:300]}') from None
        except urllib.error.URLError:
            if poging == 5:
                raise
        time.sleep(2 ** poging)


def bewerk(wav, tonen, map_):
    """Stiltes eraf, toonhoogte verschuiven, even hard maken en als mp3 inpakken."""
    ruw, mid, mp3 = map_ / 'ruw.wav', map_ / 'mid.wav', map_ / 'uit.mp3'
    ruw.write_bytes(wav)
    rand = lambda drempel, rest: f'silenceremove=start_periods=1:start_threshold={drempel}dB:start_silence={rest}'
    filters = [rand(-40, 0.07), 'areverse', rand(-48, 0.12), 'areverse']
    if tonen:
        filters.append(f'rubberband=pitch={2 ** (tonen / 12):.5f}')
    ffmpeg = ['ffmpeg', '-loglevel', 'error', '-y']
    subprocess.run([*ffmpeg, '-i', str(ruw), '-af', ','.join(filters), '-ac', '1', '-ar', '24000',
                    '-c:a', 'pcm_s16le', str(mid)], check=True)
    with wave.open(io.BytesIO(mid.read_bytes())) as w:
        monsters = array.array('h', w.readframes(w.getnframes()))
    hard = [m for m in monsters if abs(m) > 500]   # de stiltes tellen niet mee
    if not hard:
        raise RuntimeError('geen geluid')
    gemiddeld = (sum(m * m for m in hard) / len(hard)) ** 0.5
    top = max(abs(m) for m in monsters)
    versterk = min(32768 * 10 ** (-18 / 20) / gemiddeld, 32768 * 10 ** (-1.5 / 20) / top)
    subprocess.run([*ffmpeg, '-i', str(mid), '-af', f'volume={versterk:.4f}', '-c:a', 'libmp3lame',
                    '-b:a', '40k', str(mp3)], check=True)
    return round(len(monsters) / 24000, 2), mp3.read_bytes()


def maak(zin_id, vraag, tonen, kenmerk):
    with tempfile.TemporaryDirectory() as map_:
        duur, mp3 = bewerk(google(vraag), tonen, Path(map_))
    return zin_id, [duur, kenmerk, base64.b64encode(mp3).decode()]


def main():
    oud = bestaand()
    klaar, te_doen = {}, []
    for zin_id, zin in teksten().items():
        vraag, tonen, kenmerk = opdracht(zin_id, zin)
        if zin_id in oud and oud[zin_id][1] == kenmerk:
            klaar[zin_id] = oud[zin_id]
        else:
            te_doen.append((zin_id, vraag, tonen, kenmerk))
    print(f'{len(klaar)} zinnen staan er al, {len(te_doen)} te maken')
    fouten = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        bezig = {pool.submit(maak, *taak): taak[0] for taak in te_doen}
        for f in concurrent.futures.as_completed(bezig):
            try:
                zin_id, inhoud = f.result()
                klaar[zin_id] = inhoud
            except Exception as fout:  # de rest wel afmaken
                fouten.append(f'{bezig[f]}: {fout}')
    regels = ',\n'.join(f'{json.dumps(k)}:{json.dumps(klaar[k])}' for k in teksten() if k in klaar)
    UIT.write_text(KOP + '{\n' + regels + '\n};\n', encoding='utf-8')
    seconden = sum(v[0] for v in klaar.values())
    print(f'{len(klaar)} zinnen, {seconden:.0f} seconden, {UIT.stat().st_size / 1e6:.1f} MB')
    if fouten:
        print('\n'.join(fouten))
        sys.exit(1)


if __name__ == '__main__':
    main()
