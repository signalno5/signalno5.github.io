// Weapons, people, chapters. All names are invented; the guns are named after Philippine winds and weather.
export const WPN = {
  pistol: { name: 'Habagat .45', cls: 'Sidearm', dmg: 36, rpm: 380, auto: false, mag: 12, res: 999, spread: 1.5, ads: .35, kick: 1.5, side: .5, reload: 1.35, zoom: 1.2, range: 34, move: 1.03, snd: [180, .5, 1], hip: [.125, -.135, -.44] },
  smg: { name: 'Buhawi 9', cls: 'Submachine gun', dmg: 22, rpm: 840, auto: true, mag: 32, res: 192, spread: 2.5, ads: .9, kick: .62, side: .5, reload: 1.75, zoom: 1.28, range: 28, move: 1.05, snd: [210, .42, .85], hip: [.135, -.165, -.42] },
  carbine: { name: 'Amihan 5', cls: 'Carbine', dmg: 31, rpm: 660, auto: true, mag: 30, res: 180, spread: 2.2, ads: .42, kick: .82, side: .42, reload: 2.05, zoom: 1.42, range: 60, move: 1, snd: [140, .62, 1.1], hip: [.14, -.17, -.42] },
  shotgun: { name: 'Lindol 12', cls: 'Pump shotgun', dmg: 14, pellets: 9, rpm: 72, auto: false, mag: 7, res: 49, spread: 4.6, ads: 3.4, kick: 4.6, side: 1, reload: .52, shells: true, pump: true, zoom: 1.2, range: 15, move: .98, snd: [95, 1, 1.5], hip: [.135, -.16, -.42] },
  dmr: { name: 'Kidlat 7', cls: 'Marksman rifle', dmg: 82, rpm: 200, auto: false, mag: 10, res: 60, spread: 4.2, ads: .04, kick: 3, side: .6, reload: 2.4, zoom: 3.8, scope: true, range: 120, move: .95, snd: [105, .95, 1.4], hip: [.14, -.18, -.40] },
  lmg: { name: 'Kulog 60', cls: 'Light machine gun', dmg: 33, rpm: 580, auto: true, mag: 75, res: 225, spread: 3.3, ads: .8, kick: .95, side: .7, reload: 3.5, zoom: 1.32, range: 60, move: .88, snd: [115, .75, 1.25], hip: [.145, -.185, -.42] },
};
export const HERO = {
  maya: { name: 'Maya', job: 'Nurse and radio operator', gun: 'carbine', hp: 100, spd: 1, regen: 1.9, sleeve: '#234b52', tag: 'Heals almost twice as fast. The one voice everybody still hears.', bird: 'sparrow' },
  tikling: { name: 'Tikling', job: 'Motorcycle courier', gun: 'smg', hp: 90, spd: 1.14, regen: 1, sleeve: '#d2571e', tag: 'Fastest on foot. Knows every short cut in the poblacion.', bird: 'rail' },
  lawin: { name: 'Lawin', job: 'Retired scout, now a farmer', gun: 'dmr', hp: 95, spd: 1, regen: 1, head: 1.35, sleeve: '#5a5e42', tag: 'Steadier aim and harder headshots.', bird: 'hawk' },
  dulungan: { name: 'Dulungan', job: 'Lineman, thirty years on the poles', gun: 'shotgun', hp: 140, spd: .93, regen: .9, sleeve: '#3a4147', tag: 'Takes far more punishment. Carries five grenades.', bird: 'hornbill', nades: 5 },
};
export const FOE = {
  uwak: { hp: 82, gun: 'smg', spd: 3.5, acc: 1, burst: [3, 6], pts: 100, scale: 1 },
  uwak2: { body: 'uwak', hp: 88, gun: 'carbine', spd: 3.3, acc: 1.15, burst: [2, 5], pts: 120, scale: 1.02 },
  uwak3: { body: 'uwak', hp: 92, gun: 'shotgun', spd: 3.9, acc: 1.1, burst: [1, 1], pts: 130, scale: 1, rush: true },
  gunner: { hp: 230, gun: 'lmg', spd: 2.3, acc: .85, burst: [8, 16], pts: 300, scale: 1.06, armor: .8 },
  sniper: { hp: 74, gun: 'dmr', spd: 2.9, acc: 1.5, burst: [1, 1], pts: 220, scale: 1, far: true },
  boss: { hp: 2300, gun: 'lmg', spd: 2.7, acc: 1, burst: [14, 26], pts: 3000, scale: 1.16, armor: .72, boss: true },
};
// Five difficulties, called the way the weather bureau calls a storm.
export const DIFF = [
  { n: 1, name: 'Signal No. 1', hint: 'Light wind. For a first try.', dmg: .26, acc: .5, react: 1.75, hp: .8, max: 4 },
  { n: 2, name: 'Signal No. 2', hint: 'A fair fight.', dmg: .46, acc: .7, react: 1.25, hp: .95, max: 6 },
  { n: 3, name: 'Signal No. 3', hint: 'They flank and they do not miss much.', dmg: .7, acc: .92, react: .95, hp: 1, max: 7 },
  { n: 4, name: 'Signal No. 4', hint: 'Stay behind cover.', dmg: .95, acc: 1.15, react: .7, hp: 1.12, max: 8 },
  { n: 5, name: 'Signal No. 5', hint: 'Few will still be standing.', dmg: 1.25, acc: 1.4, react: .48, hp: 1.25, max: 10 },
];
// Akeanon lines are Mr. Tolentino's own sentences from the public Akeanon collection, word for word.
export const BARK = {
  spot: [['Siin ka ga adto?', 'Where are you going?'], ['Sin-o do tawo sa baeay?', 'Who is at home?'], ['Akon da.', 'This is mine.']],
  hit: [['Tabang!', 'Help!'], ['Ginalibutan nanda ako!', 'They are surrounding me!']],
  win: [['Kompleto pa do tanan.', 'Everything is still complete.'], ['Tama tanan.', 'All correct.']],
  low: [['Indi mahadlok.', 'Do not be afraid.'], ['Pagkalma.', 'Stay calm.']],
  miss: [['Owa ka man gatan-aw.', 'You are not even looking.']],
  die: [['Samit it uman.', 'Try again.'], ['Kun magsaea ka, samit it uman.', 'If you make a mistake, try again.'], ['Kinahangean mo magpahuway.', 'You need to rest.']],
};
BARK.spot[1] = ['Bukon it among baeay da.', 'This is not my house.'];
const A = (who, akl, en) => ({ who, akl, en });
export const CH = [
  { id: 'street', title: 'The eye', place: 'XIX Martyrs Street', time: '4:52 PM', storm: 0, start: [-53, 0, 29, -Math.PI / 2],
    brief: 'Super Typhoon Harabas is overhead and the eye has just reached Kalibo. For about an hour there is no wind. The town is in the evacuation center at the church, and the Uwak, a gang in crow masks, have come out to empty it.',
    steps: [
      { say: [A('maya', 'Naghueaw eun do uean.', 'The rain has stopped.'), A('maya', 'Buligan ta eo kada isaea.', 'Let us help one another.')], go: [-35, 30, 5], text: 'Walk up XIX Martyrs Street', ally: 1 },
      { foes: [['uwak', -19, 28], ['uwak', -16, 32], ['uwak', -21, 35.2]], kill: 1, text: 'Clear the first checkpoint', say: [A('foe', 'Siin ka ga adto?', 'Where are you going?')] },
      { go: [-6, 29, 5], text: 'Push past the jeepney', foes: [['uwak', -1, 31], ['uwak3', -6, 40], ['uwak2', 3, 26.8]] },
      { kill: 1, text: 'Clear the street', foes: [['uwak', 8, 33], ['uwak2', 12, 28]] },
      { use: 'tricycle', at: [9, 27.6], text: 'Take the radio from the green tricycle', say: [A('maya', 'Sa siin do masakit?', 'Where does it hurt?')] },
      { waves: 2, size: 4, text: 'Hold the street while the radio connects', say: [A('maya', 'May paabot nga bagyo.', 'A storm is coming.')] },
    ], end: [A('maya', 'Ro simbahan hay sa kilid it plasa.', 'The church is beside the plaza.')] },
  { id: 'plaza', title: 'Lights for the plaza', place: 'Pastrana Park', time: '5:08 PM', storm: 0, start: [3, 0, 29, 0],
    brief: 'The evacuees have no light, no pump and no radio. Three relief generators sit in the park, and the Uwak want all three. Get them running before dark.',
    steps: [
      { say: [A('dulungan', 'Owa it kuryente!', 'There is no electricity!'), A('dulungan', 'Kaya ko obrahon dun.', 'I can do that.')], go: [1, 16, 6], text: 'Enter Pastrana Park', foes: [['uwak', -5, 5], ['uwak2', 6, 2], ['uwak', 1, -8]], ally: 2 },
      { gen: 2, text: 'Start the south generator', foes: [['uwak', 15, 12], ['uwak3', 20, 5]] },
      { gen: 0, text: 'Start the bandstand generator', foes: [['uwak2', -24, 8], ['gunner', -21, -3], ['uwak', -10, -6]] },
      { gen: 1, text: 'Start the east generator', foes: [['uwak', 24, -12], ['sniper', 26, -20], ['uwak2', 12, -16]], say: [A('tikling', 'Mas mayad imaw magbasa makaron kaysa dati.', '')] },
      { lights: 1, waves: 3, size: 5, text: 'Defend the generators', say: [A('dulungan', 'Tapos eun do atong obra.', 'Our work is finished.')], hold: [0, 0, 26] },
    ], end: [A('maya', 'Euwas eon ro tanan?', 'Is everyone safe?')] },
  { id: 'mall', title: 'Galeria Agahon', place: 'The abandoned mall', time: '5:31 PM', storm: 0, lights: 1, start: [36, 0, 27, Math.PI],
    brief: 'The town’s medicine never reached the church. The Uwak keep it in the old mall that closed in 2009. Four boxes, two floors, no lights. Your torch turns on by itself.',
    steps: [
      { say: [A('maya', 'Magdaea it tubi, pagkaon, ag mga bueong.', 'Bring water, food and medicine.')], go: [36, 44, 4], text: 'Enter the mall', foes: [['uwak', 33, 37], ['uwak2', 40, 38]], ally: 1 },
      { say: [A('lawin', 'Madueom eot a.', 'It is already dark.')], collect: 1, text: 'Find the medicine boxes', foes: [['uwak', 28, 57], ['uwak3', 13, 60], ['uwak2', 46, 60], ['uwak', 52, 55], ['gunner', 32, 70], ['uwak2', 18, 58, 4.8], ['sniper', 32, 74.6, 4.8], ['uwak', 52, 68, 4.8], ['uwak3', 12, 73, 4.8], ['uwak', 45, 50, 4.8]] },
      { kill: 1, text: 'Clear the building', say: [A('maya', 'Kompleto pa do tanan.', 'Everything is still complete.')] },
    ], end: [A('lawin', 'Nakapanaw na sanda.', 'They have already left.')] },
  { id: 'king', title: 'Haring Uwak', place: 'The atrium', time: '5:47 PM', storm: .25, lights: 1, start: [36, 0, 43, Math.PI],
    brief: 'The man in the golden mask waits under the skylight. He is armoured, he is loud and he does not like to be hurried. Shoot when he stops to reload.',
    steps: [
      { go: [32, 50, 5], text: 'Walk into the atrium', say: [A('foe', 'Akon da.', 'This is mine.')] },
      { boss: 1, foes: [['boss', 32, 68.4], ['uwak', 22, 64], ['uwak2', 42, 64]], text: 'Bring down Haring Uwak', say: [A('dulungan', 'Bukon dun it matuod.', 'That is not true.')] },
      { go: [36, 37, 4], text: 'Get out of the mall', say: [A('tikling', 'Diretso lang.', 'Go straight ahead.'), A('maya', 'Mabaskog ro hangin.', 'The wind is strong.')] },
    ], end: [A('maya', 'Nag abot ro bagyo.', 'The storm has arrived.')] },
  { id: 'wall', title: 'The wind comes back', place: 'Arch. Reyes Street', time: '6:02 PM', storm: 1, lights: 1, start: [35.5, 0, 22, 0],
    brief: 'The eye has passed. The back wall of Harabas is on Kalibo and what is left of the Uwak want the church. Carry the medicine across the plaza and keep the doors shut until everyone is inside.',
    steps: [
      { say: [A('maya', 'Mag adto eagi sa evacuation center makaron.', 'Go to the evacuation center now.'), A('lawin', 'Madanlog ro daean.', 'The road is slippery.')], go: [1, -31, 6], text: 'Carry the medicine to the church', foes: [['uwak2', 20, 8], ['uwak', 12, -4], ['uwak', 4, -20], ['gunner', -4, -14]], ally: 2 },
      { survive: 120, size: 6, text: 'Hold the church doors', hold: [0, -34, 16], say: [A('dulungan', 'Magkuob, magpanago, ag magkapyot.', 'Bend down, take cover and hold on.')] },
      { go: [0, -43.5, 3], text: 'Get inside', say: [A('maya', 'Sueod.', 'Come in.')] },
    ], end: [A('maya', 'Euwas eon ro tanan?', 'Is everyone safe?'), A('tikling', 'Maging maayos man do tanan.', 'Everything will be all right.'), A('maya', 'Gina kabugae namon, Akeanon kami.', 'We are proud to be Akeanon.')] },
];
CH[1].steps[3].say = [A('tikling', 'Diretso lang.', 'Go straight ahead.')];
CH[0].steps[4].say = [A('maya', 'Kun magsaea ka, samit it uman.', 'If you make a mistake, try again.')];
export const MODES = {
  tdm: { name: 'Team battle', line: 'Rescue against Uwak, four to a side. First to 30.', goal: 30 },
  dom: { name: 'Three posts', line: 'Hold the bandstand, the jeepney and the atrium. First to 150.', goal: 150 },
  ffa: { name: 'Every bird alone', line: 'No teams. First to 20.', goal: 20 },
  wave: { name: 'Eyewall', line: 'They come in waves and they do not stop. How long can you last?', goal: 0 },
};
export const POSTS = [{ n: 'A', name: 'Bandstand', x: -16, z: 11 }, { n: 'B', name: 'Jeepney', x: 36, z: -10 }, { n: 'C', name: 'Atrium', x: 32, z: 56 }];
export const SPAWN = { a: [[-52, 29], [-50, 31.5], [-37, -44], [-34, 40], [-52, -29]], b: [[50, -29], [52, -31], [36, -44], [47, 45], [52, 78], [50, 30]], any: [[-52, 30], [-37, -44], [-35, 50], [52, -30], [36, -44], [20, 78], [52, 60], [0, -40], [-26, 50], [51, 30], [4, 70], [-48, -30]] };
