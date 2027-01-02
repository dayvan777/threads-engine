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
  # the sorting machine
  'chips_pour': (6, .6, 'Hundreds of heavy enamel and brass casino coins pouring down into a big wooden box, dense bright rattling cascade that settles at the end, close microphone, dry, no music, no voices'),
  'clinks': (7, .7, 'Single heavy metal coins dropped one at a time onto a pile of coins, eight separate short bright clinks with silence between them, close microphone, dry, no music'),
  'clicks': (3, .65, 'Dozens of metal coins snapping onto a strong magnet one after another in a quick burst, rapid dry metallic clicks, close microphone'),
  'trapdoor': (1.6, .65, 'Heavy brass trapdoor of a machine slides open fast: mechanical latch clack, then a short metal slide, dry, close'),
  'sign_flap': (1, .7, 'One metal sign plate flips down on its hinge and clacks into place, single sharp mechanical flap, dry'),
  'buzzer': (1, .65, 'One short low buzz of an old mechanical game show buzzer for a wrong answer, dry'),
  'ooh': (2.5, .55, 'Small studio audience of a game show gasps ooh in surprise, short, no words, no music'),
  'aww': (2.5, .55, 'Small studio audience of a game show goes aww in disappointment, short, no words, no music'),
  'snare_roll': (3, .6, 'Tight snare drum roll that grows louder for three seconds, tension, no cymbal, no music'),
  'jackpot': (4, .55, 'Old mechanical slot machine jackpot: fast bright bells ringing and coins, joyful, no voices, no music'),
  'coin_land': (2.5, .65, 'One huge heavy gold coin slams onto a thick wooden table: deep thud, then a bright metallic ring that wobbles and settles'),
  # the Earth's emergency brake
  'lever': (2, .65, 'Heavy cast iron lever of an old railway emergency brake is pulled down hard: a chain jerks tight, then one deep metallic clunk, close, no voices, no music'),
  'train_brake': (6, .6, 'Old steam train emergency braking, long screech of steel wheels on rails that slows down and gets lower until it stops, distant hiss of air, no voices, no music, no horn'),
  'chain': (2, .6, 'Heavy iron chain with a metal sign swinging and rattling gently for two seconds, close microphone, dry'),
  'glug': (1, .7, 'One single small object is swallowed by water: a short round glug plop bubble, close microphone, dry, no splash'),
  'plunge': (3.5, .6, 'One single big splash: a heavy diver drops into the sea, at once muffled underwater sound with a dense rush of rising bubbles that thins out, no voices, no music'),
  'deep': (9, .55, 'Deep ocean ambience far below the surface: very low rumble, slow soft bubbles, distant metallic groans of a submarine hull, no whale, no music'),
  'sonar': (3, .7, 'One single submarine sonar ping with a long underwater echo, clean, no other sounds'),
  'drain_away': (4, .6, 'A huge amount of water rushes away and drains off fast, leaving wet mud, deep roaring flow that thins out into trickles, no voices, no music'),
  'steps': (5, .65, 'One person in boots walks at an easy pace over dry gravel and small shells, ten clear crunchy footsteps, close microphone, dry, no wind'),
  'gasp': (1.6, .65, 'One sharp desperate gasp of breath of a person at very high altitude, close microphone, dry, no words'),
  'thin_wind': (7, .6, 'Thin cold whistling wind on top of a very high mountain, lonely, high pitched, steady, no voices, no music'),
  # the Earth as a music box
  'windup': (3, .65, 'Winding a big antique clockwork with a brass key: rapid loud ratchet clicks that run fast and then slow down to three last single clicks, close microphone, dry, no music'),
  'clockwork': (10, .6, 'Quiet clockwork of an antique music box running steadily: soft even ticking of small gears and a faint whirr, close microphone, dry, no melody, no music, no bells'),
  'latch': (1.2, .7, 'One small brass latch is released: a single crisp mechanical click with a short spring twang, close microphone, dry, no music'),
  'box_note': (5, .75, 'One single note plucked on the steel comb of an antique Swiss cylinder music box, one clear bell-like tone that rings out for five seconds, close microphone, dry, no melody, no other notes'),
  # the quiz, round 2
  'rewind': (1.6, .7, 'Old cassette tape player: a button is pressed, then the tape rewinds very fast with a high squealing chatter, then a hard stop click, close microphone, dry, no music, no voices'),
  'ratchet': (1.8, .7, 'A huge heavy iron dial is spun a quarter turn: fast deep ratchet clicks that slow down, then one solid metal clunk as it locks, close microphone, dry, no music'),
  'stamp_slam': (1.2, .7, 'One big rubber stamp slammed hard on paper on a wooden desk, single heavy dry thud with a short slap, close microphone, no echo, no music'),
  'ship_horn': (3.5, .65, 'One short deep blast of the horn of a huge cargo ship in a green valley, then a soft echo from the hills, no music, no voices'),
  'land_rise': (4, .6, 'A whole island rises out of the sea: a deep rumble of rock that swells, then a great mass of water pours off and splashes down, no voices, no music'),
  # the quiz, round 3
  'wave_in': (3.5, .6, 'One huge wave rushes in over dry sand and floods it: a deep swelling roar of water, then foaming wash all around, no voices, no music, no birds'),
  'whoosh': (1.5, .65, 'One single fast deep cinematic whoosh of air flying past, soft start, strong middle, soft end, no impact, no music'),
  'slot_thud': (2.2, .65, 'One gigantic stone block slams exactly into its slot in the ground: a single very deep heavy stone thud, then a short rattle of small gravel, no music'),
  'pop': (.6, .75, 'One single small dry cork pop, short and bright, close microphone, dry, no echo'),
  'key_press': (.6, .75, 'One single firm press of a big mechanical computer key, short deep clack, close microphone, dry, no echo'),
  'tile_clack': (.8, .7, 'One heavy wooden domino tile slammed down on a hard wooden table, single loud short sharp clack, close microphone, dry'),
  'marker': (.7, .7, 'One fast stroke of a thick felt marker across paper, short dry squeaky swish, close microphone, no other sounds'),
  # the eclipse on a departure board
  'flaps_big': (4, .7, 'Old Solari split-flap departure board in a railway station: the whole big board changes at once, hundreds of plastic flaps clattering fast in a dense flutter that thins out and stops after three seconds, close, dry, no voices, no music'),
  'flaps_line': (1.2, .75, 'One line of an old split-flap airport display changes: a quick burst of fluttering plastic flaps for half a second that stops with a last click, close microphone, dry, no voices, no music'),
  'moon_pass': (3, .6, 'A gigantic heavy object glides past extremely close: very deep swelling rumble and a massive slow whoosh from behind to the front, cinematic, no music, no voices'),
  'shadow_rush': (5, .6, 'A colossal shadow rushes over the land: low rumbling wind that keeps roaring fast and steady, like a jet of air over a desert, deep, no engine, no music, no voices'),
  'relay': (.8, .75, 'One single heavy electric contactor switches on a huge floodlight: one deep metallic clunk in a large hall, then silence, no hum, no music'),
  'touchdown': (2, .65, 'Airliner tyres touch the runway: one short high chirp of rubber with a deep thump, then a brief rumble that fades, no voices, no music'),
  'swoosh': (1.1, .7, 'One fast airy swoosh passes from left to right, bright hissing air, mid and high frequencies only, no bass, no rumble, no impact, no music'),
  'sand_wind': (4, .65, 'A strong dry gust of desert wind rushes past with hissing grains of sand, bright and airy, starts soft, strong in the middle, fades away, no rumble, no birds, no voices, no music'),
  'tyre_chirp': (.8, .8, 'One single very short high pitched squeal of rubber, an airplane tyre touches the runway, a quick bright chirp, dry, no engine, no rumble, no music'),
  'bullet_by': (1.5, .7, 'One single rifle bullet whizzes past very close to the ear, short supersonic crack and a falling whistle, no gunshot, no music'),
  'blade': (1.2, .7, 'One huge razor sharp blade slices through the air and through thick paper in a single fast stroke, clean metallic ring at the end, no music'),
  'awe': (4, .5, 'Large crowd outdoors in the distance gasps in awe all at once, some whispers of amazement, then falls quiet, natural, no clear words, no music'),
  'crickets': (8, .65, 'Loud field crickets chirping rhythmically on a warm summer night, several insects close to the microphone, bright high pitched chirps, steady, nothing else, no music'),
  'birds_rush': (2.5, .6, 'A small flock of startled birds takes off all at once and flies away overhead, many flapping wings, a few short calls, outdoors, no music'),
  'rope_snap': (1.2, .75, 'A thick tight rope snaps: one single extremely loud whip crack, then the loose end swishes away, dry, no creaking before, no voices, no music'),
  'joy_far': (4, .5, 'Large crowd outdoors in the distance bursts into cheers, clapping and whistling, happy, natural, no clear words, no music'),
  # the flight that lands last year
  'jet_by': (4, .6, 'A big passenger jet flies past very close from left to right: smooth powerful turbofan roar that swells, passes overhead with a falling pitch and fades away, no voices, no music'),
  'prop_by': (3, .65, 'A small twin engine propeller airplane flies past close: steady buzzing propeller drone that rises and falls in pitch as it passes, no voices, no music'),
  'page_tear': (1, .75, 'One page is torn off a tear-off wall calendar in a single quick pull: short crisp ripping of paper along the perforation, close microphone, dry, no other sounds'),
  'crumple': (1.2, .75, 'One sheet of thick paper is crumpled into a tight ball by hand in half a second: loud dry crackling crunch, close microphone, no voices, no music'),
  'rope_creak': (1.6, .7, 'A thick wet ship rope is pulled tight by a great force: one long rising creak and groan of straining fibres, close microphone, dry, no voices, no music'),
  'rooster': (2, .7, 'One single rooster crows once at dawn in a quiet tropical village, clear bright cock-a-doodle-doo, outdoors, no other birds, no music'),
  'page_flip': (.8, .75, 'One stiff cardboard ticket is flipped over quickly in the air, single short crisp paper flap, close microphone, dry'),
  # the lake that went down a 14-inch hole
  'whirlpool': (10, .6, 'Standing right next to a giant whirlpool that sucks a whole lake down a drain: deep swirling roar of rushing water with loud gurgling and slurping, steady and powerful, no voices, no music'),
  'cave_fall': (8, .6, 'A heavy waterfall crashes down into a deep underground salt mine: thundering water with a long cavernous echo, steady, no voices, no music'),
  'rig_groan': (2.5, .65, 'A huge steel oil derrick slowly leans over: one long tortured metal groan and creak getting louder, rivets popping, no voices, no music'),
  'rig_fall': (3, .6, 'A steel oil rig topples into a shallow lake: metal crashing and clanking, then one enormous splash and bubbling water, no voices, no music'),
  'drill_bore': (3, .6, 'A big rotary drill bores down through rock: steady fast mechanical grinding and rattling of a drill string, close, no voices, no music'),
  'drill_jam': (1.2, .7, 'A big drill suddenly jams in rock: the grinding stops with one hard metallic clunk and a short strained whine of the motor, no voices, no music'),
  'house_crash': (2.2, .65, 'A wooden house collapses and is swept away by water: splintering timber, cracking beams, breaking glass, no voices, no music'),
  'lift_up': (2.5, .65, 'An old mine cage elevator races up the shaft: one short bell, then rattling chains and a cable whirr rising in pitch, no voices, no music'),
  'boots_run': (3, .65, 'Many people in heavy boots run fast through an echoing underground tunnel, quick footsteps on gravel and shallow water, no voices, no music'),
  'barge_up': (1, .7, 'A big hollow steel barrel shoots up out of deep water and splashes down: one quick burst of bubbles and a hollow bonk with a splash, no music'),
  'bayou': (8, .6, 'Quiet Louisiana bayou in the morning: a few frogs, a few water birds, gently lapping water, calm, no voices, no music'),
  'scan_sweep': (1.6, .65, 'A futuristic body scanner sweeps slowly across: smooth rising electronic hum with a soft shimmer, clean, no voices, no music'),
  'rock_crack': (1.6, .7, 'Thick rock salt cracks under pressure: a series of sharp dry splitting cracks that spread away, small crumbs fall, echo of a mine, no voices, no music'),
  'lamp_flash': (.7, .75, 'Big industrial lamps in a mine tunnel switch on with one heavy electric clunk and a short buzz, echo, no music'),
  'mud_suck': (2, .65, 'The last water of a huge bathtub goes down the drain: one loud slurping gurgle that ends abruptly, close, no music'),
  'earth_slide': (3, .6, 'A wet river bank with trees slides into the water: crumbling earth, snapping roots and branches, heavy splashes, no voices, no music'),
  'pick_cave': (1, .7, 'One single hit of a steel pickaxe on rock salt deep in a mine, clear ringing with a short cave echo, no music'),
  # the fifty-second fall into the deepest hole on Earth
  'fall_wind': (20, .6, 'Falling down a very deep narrow shaft faster and faster: air rush that begins as a soft whistle and keeps growing into a roaring howl, one continuous crescendo, no voices, no music'),
  'sonic_boom': (3.5, .65, 'One huge sonic boom of a supersonic jet, a sharp double thunderclap with a long deep rolling echo, no voices, no music'),
  'ball_drop': (1, .7, 'A heavy bowling ball is released by a steel latch: one crisp metallic click and a short airy whoosh as it drops away, no music'),
  'ball_hit': (3.5, .65, 'A heavy ball smashes at enormous speed into solid rock at the bottom of a deep shaft: one gigantic crushing impact, debris, long dark echo, no voices, no music'),
  'magma': (10, .6, 'Deep hot rock inside the Earth: very low steady rumble with slow bubbling of molten lava and soft hissing, no voices, no music'),
  'whale_call': (4, .65, 'One long distant call of a big whale deep under water, dark and echoing, a few bubbles, no music'),
  'count_beep': (.5, .75, 'One single short clean digital countdown beep, dry, no echo, no music'),
  'gate_by': (.9, .65, 'Something rushes past the ear at very high speed in a stone tunnel: one short powerful airy whoosh with a low thump, no music'),
  'sizzle': (1.6, .65, 'Water drops hit red-hot rock: one loud steamy sizzle and hiss that fades quickly, no music'),
  # the wave without a sender (orphan)
  'wave_rise': (5, .6, 'A gigantic ocean wave rises up higher and higher right in front of the listener: deep swelling roar of water that grows and grows, no crash at the end, no voices, no music'),
  'wave_crash': (4, .65, 'One enormous tsunami wave breaks on a rocky coast: a single colossal thundering crash of water at the very beginning, then a long hiss of foam, no voices, no music'),
  'frost_creep': (2.5, .65, 'Frost and ice spread quickly over a wooden table: fine crackling, creaking and tinkling ice crystals, close microphone, no music'),
  'ice_burst': (1.5, .7, 'A thin sheet of ice bursts into many pieces: one bright sharp crack and glassy shards scattering, close microphone, no music'),
  'fog_forest': (9, .6, 'A dead forest in the fog at the edge of the sea: soft cold wind, one raven calls far away, an old dry trunk creaks, calm, no voices, no music'),
  'tide_in': (4, .6, 'Sea water quietly floods a forest floor: gurgling and lapping water that comes closer and rises, calm, no voices, no music'),
  'night_shore': (9, .6, 'A calm winter night at a small bay: very small waves lap on the sand, a fire crackles softly, an owl far away, no voices, no music'),
  'quake_house': (3, .65, 'A strong earthquake shakes a wooden house: deep rolling rumble, rattling planks and creaking beams, no voices, no music'),
  'fault_snap': (3, .65, 'Two gigantic plates of rock deep in the Earth suddenly snap apart: one colossal dry crack at the very beginning, then a deep thud and a long low rumble, no voices, no music'),
  'rock_strain': (3, .65, 'Enormous layers of rock bend slowly under growing pressure: deep groaning stone, creaks that get tighter and higher, rising tension, no voices, no music'),
  'cards_flip': (1.5, .7, 'A hundred small stiff paper cards flip over one after another extremely fast: a crisp fluttering cascade of paper, close microphone, no music'),
  'sneaker_step': (.6, .75, 'One single step of a rubber soled sneaker on a wooden floor: short soft dry tap, close microphone, no echo'),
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
