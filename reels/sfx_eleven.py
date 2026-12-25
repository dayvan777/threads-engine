"""Real sound effects from ElevenLabs, made once and kept in sfx/<name>.mp3 for every later reel.
usage: python3 sfx_eleven.py            makes the ones that are missing (about 40 credits a second)
The API key is not read here: the network proxy adds it to requests to api.elevenlabs.io."""
import json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
SFX = {   # name: (seconds, how closely to follow the text, text)
  'fireworks': (9, .55, 'Big city fireworks show heard from below: deep booming shells bursting one after another, crackling and sizzling sparks, wide outdoor stereo, no voices, no music'),
  'fireworks_far': (6, .55, 'Fireworks finale far away across the water: many soft muffled booms and faint crackle in quick succession, no voices, no music'),
  'firework_one': (4, .6, 'One single small firework rocket: a thin whistle going up, one lonely small pop, then silence, outdoors at night'),
  'cheer': (8, .5, 'Huge crowd in a city square bursts into cheering, whistling and party horns at the stroke of midnight on New Year\'s Eve, no words, no music'),
  'waves': (11, .55, 'Small waves breaking on a remote coral beach at night with steady light wind, lonely and calm, no birds, no people, no music'),
  'scratch_stop': (1.2, .7, 'Vinyl record needle scratch, music stops abruptly, one short comic scratch'),
  'bell': (7, .6, 'One single toll of a huge old tower bell like Big Ben, deep bronze strike with a long ringing decay, no music'),
  'tick': (4, .65, 'Slow loud ticking of an old wall clock in a silent room, one tick each second, close microphone, dry'),
}
def make(n):
    d, inf, text = SFX[n]; p = f'sfx/{n}.mp3'
    if os.path.exists(p): return f'{n}: kept'
    r = urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_192', data=json.dumps({'text': text, 'duration_seconds': d, 'prompt_influence': inf}).encode(), headers={'Content-Type': 'application/json', 'xi-api-key': 'proxy-injected'})
    try: b = urllib.request.urlopen(r, timeout=120).read()
    except urllib.error.HTTPError as e:
        if e.code not in (400, 403): return f'{n}: {e.code} {e.read()[:200]}'
        r.full_url = r.full_url.replace('_192', '_128'); b = urllib.request.urlopen(r, timeout=120).read()
    open(p, 'wb').write(b); return f'{n}: {len(b)} bytes'
if __name__ == '__main__':
    with ThreadPoolExecutor(3) as ex: print('\n'.join(ex.map(make, sys.argv[1:] or SFX)))
