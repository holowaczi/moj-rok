// Obszary i cele wpisywane przy pierwszym uruchomieniu. Potem wszystko zmienia się w aplikacji.
const areas = [['zdrowie', 'Zdrowie i forma'], ['finanse', 'Finanse'], ['kariera', 'Praca i kariera'], ['nauka', 'Nauka i języki'], ['odpoczynek', 'Odpoczynek i głowa'], ['hobby', 'Hobby i twórczość']];
const goals = [
  ['kroki', '8000 kroków', 'zdrowie', 'day', 1], ['sen', '7–8 godzin snu', 'zdrowie', 'day', 1], ['woda', '2 litry wody', 'zdrowie', 'day', 1], ['jedzenie', 'Zdrowe jedzenie', 'zdrowie', 'day', 1],
  ['trening', 'Trening', 'zdrowie', 'week', 3], ['nauka', 'Sesja nauki', 'nauka', 'week', 3], ['hobby', 'Czas na hobby', 'hobby', 'week', 2], ['odpoczynek', 'Wieczór odpoczynku', 'odpoczynek', 'week', 1],
  ['oszczedzanie', 'Odłożona kwota', 'finanse', 'month', 1, 'val', 'zł'], ['kariera', 'Konkretny krok w karierze', 'kariera', 'month', 1], ['pomiar', 'Pomiar formy', 'zdrowie', 'month', 1],
];
export const seed = now => ({
  ...Object.fromEntries(areas.map(([id, name], i) => ['areas/' + id, { name, slot: i + 1, order: i + 1, main: i === 0 }])),
  ...Object.fromEntries(goals.map(([id, title, area, rhythm, per, mode = '', unit = ''], i) => ['habits/' + id, { title, area, rhythm, per, mode, unit, target: 0, created: now + i }])),
});
