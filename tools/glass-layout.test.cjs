'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const M = require('../web/glass-model.js');

const saveLoad = (db, en = false) => M.parse(JSON.stringify(db), en);
const close = (actual, expected, what) =>
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) < 1e-7,
    `${what}: expected ${expected}, got ${actual}`);

test('new English and Persian layouts have distinct localized defaults and independent widget styles', () => {
  const fa = M.layout(), en = M.layout({}, true);
  assert.notEqual(M.key, M.live);
  assert.equal(fa.name, 'دسکتاپ من');
  assert.equal(en.name, 'My desktop');
  assert.equal(fa.jalali, true);
  assert.equal(en.jalali, false);
  assert.deepEqual(fa.on, ['clock', 'calendar', 'stats']);
  assert.deepEqual(Object.keys(en.items), M.ids);
  en.items.stats.opacity = 0;
  assert.equal(fa.items.stats.opacity, M.base.opacity);
  assert.equal(en.items.clock.opacity, M.base.opacity);
});

test('invalid saved settings recover to a single usable localized layout', () => {
  for (const raw of [null, undefined, '', '{', 'null', '[]', '{}', '{"list":{}}', '{"list":[]}']) {
    assert.deepEqual(M.parse(raw, true), {current: 0, list: [M.layout({}, true)]});
  }
  const restored = saveLoad({current: 1, list: [null, {name: 'کار'}, 3]});
  assert.deepEqual(restored.list, [M.layout(), M.layout({name: 'کار'}), M.layout()]);
  assert.equal(restored.current, 1);
});

test('profile index is an integer inside the stored list and empty desktops stay empty', () => {
  const list = [{name: 'Work'}, {name: 'Focus'}, {name: 'Present', on: []}];
  for (const [current, expected] of [[-1,0], [1.7,1], [42,2], ['2',0], [null,0], [undefined,0]]) {
    const result = saveLoad({current, list});
    assert.equal(result.current, expected);
    assert.deepEqual(result.list[2].on, []);
  }
});

test('saving as a new profile copies hidden widget settings without cross-profile mutations', () => {
  const original = M.layout({name: 'کار', note: 'جلسه ساعت ۱۰', on: ['clock'], items: {note: {tone: '#cf0123'}}});
  const copy = M.layout(original);
  copy.name = 'Study';
  copy.items.clock.x = 1;
  copy.items.note.tone = '#abcdef';
  copy.on.push('note');
  assert.deepEqual(original.on, ['clock']);
  assert.equal(original.items.note.tone, '#cf0123');
  assert.notEqual(original.items.clock.x, 1);
  const db = {current: 1, list: [original, copy]};
  assert.deepEqual(saveLoad(db, true), db);
  assert.deepEqual(saveLoad(saveLoad(db, true), false), db);
});

test('visible content survives a wallpaper round trip and a language switch', () => {
  const current = M.layout({
    name: 'شب', note: 'یک\nدو', on: M.ids, zone1: 'Asia/Famagusta', zone2: 'America/New_York',
    jalali: false, analog: true, h12: true,
    items: {calendar: {x: 0.63, y: 1, frame: false, blur: 0, opacity: 0, tone: '#00aEf8',
      halo: 0, curve: 0, font: 3, scale: 165}}
  });
  const live = JSON.parse(JSON.stringify(M.snapshot(current, [1, 0, 0, 4, 3, 5], false)));
  assert.deepEqual(live.counts, [1, 0, 0, 4, 3, 5]);
  assert.equal(Object.hasOwn(live.current, 'name'), false);
  assert.deepEqual(M.layout(live.current, true), {...current, name: 'My desktop'});
  assert.equal(current.items.calendar.opacity, 0);
  assert.equal(current.items.calendar.frame, false);
  assert.equal(current.items.calendar.tone, '#00aEf8');
  assert.equal(current.jalali, false);
  assert.equal(current.note, 'یک\nدو');
});

test('wallpaper snapshots omit hidden private data and reject invalid folder counts', () => {
  const profile = M.layout({name: 'Sensitive', note: 'Private memo', on: ['clock']});
  const hidden = M.snapshot(profile, [400, 0, 0, 0, 0, 0], true);
  assert.doesNotMatch(JSON.stringify(hidden), /Sensitive|Private memo/);
  assert.equal(hidden.counts, null);
  assert.equal(hidden.partial, false);
  profile.on.push('note', 'shelf');
  const visible = M.snapshot(profile, [400, 0, 0, 0, 0, 0], true);
  assert.equal(visible.current.note, 'Private memo');
  assert.equal(visible.partial, true);
  for (const counts of [null, [], [1,2,3,4,5,390], [-1,0,0,0,0,0], [1,0,0,0,0,'path']]) {
    const invalid = M.snapshot(profile, counts, true);
    assert.equal(invalid.counts, null);
    assert.equal(invalid.partial, false);
  }
});

// Exercise the actual startup and event handlers in memory. No real WebView2
// profile, native folder picker, system readings or persistent timers.
const script = readFileSync(require.resolve('../web/glass.js'), 'utf8');
const key = 'living-desk.v1';
function startGlass(store, wall = false) {
  const panes = [], notices = [], samples = [], reads = [], controls = {};
  const noop = () => {};
  function element() {
    return {
      style: {setProperty: noop}, classList: {toggle: noop}, dataset: {}, events: {},
      append: child => panes.push(child), replaceChildren: noop, setAttribute: noop,
      closest() {return this}, querySelector() {return this}, contains: () => false,
      addEventListener(type, cb) {this.events[type] = cb}, focus: noop,
      clientWidth: 1280, clientHeight: 720
    };
  }
  const $ = id => controls[id] ??= element();
  const observer = class {observe() {}};
  const events = {}, localStorage = {
    getItem(k) {reads.push(k); return store.get(k) ?? null},
    setItem(k, v) {store.set(k, v)}, removeItem(k) {store.delete(k)}
  };
  runInNewContext(script, {
    window: {GlassModel: M}, document: {documentElement: element(), createElement: element, addEventListener: noop},
    $, key, wall, localStorage, S: {lang: 'en'}, host: null, full: false,
    addEventListener(type, cb) {events[type] = cb}, setInterval: noop, tip: noop, ico: () => '',
    MutationObserver: observer, ResizeObserver: observer, notify: msg => notices.push(msg),
    bridge(type, data) {if (type === 'glassStats') samples.push(data.value)}
  });
  return {
    samples, notices, reads, localStorage,
    visible: () => panes.filter(el => !el.hidden).map(el => el.dataset.pane),
    open: () => $('#glassOpen').onclick(),
    click: id => $('#glassPanel').events.click({target: {closest: () => ({id, dataset: {}})}}),
    sync: () => events.storage({key: M.live})
  };
}

test('fresh install keeps all three defaults after a scene change and restart', () => {
  const store = new Map(), studio = startGlass(store);
  const defaults = ['clock', 'calendar', 'stats'];
  assert.deepEqual(studio.visible(), defaults);
  assert.deepEqual(studio.samples, [true]);
  assert.deepEqual(startGlass(store, true).visible(), defaults);
  store.set(key, JSON.stringify({scene: 'riff', lang: 'en'}));
  assert.deepEqual(startGlass(store).visible(), defaults);
});

test('upgrade waits for Widgets across restarts, then preserves an intentional Hide all', () => {
  const old = JSON.stringify({scene: 'riff', lang: 'en', level: 4, remain: 12345, signal: 'lime'});
  const store = new Map([[key, old]]);
  const first = startGlass(store), studio = startGlass(store), wall = startGlass(store, true);
  assert.deepEqual(first.visible(), []);
  assert.deepEqual(studio.visible(), []);
  assert.deepEqual(studio.samples, [false]);
  assert.deepEqual(wall.visible(), []);
  assert.deepEqual(wall.reads, [M.live]);
  assert.equal(store.has(M.key), false);
  studio.open();
  wall.sync();
  assert.deepEqual(studio.visible(), ['clock', 'calendar', 'stats']);
  assert.deepEqual(studio.samples, [false, true]);
  assert.deepEqual(wall.visible(), studio.visible());
  studio.click('glassHide');
  studio.click('glassDone');
  wall.sync();
  assert.deepEqual(studio.samples, [false, true, false]);
  assert.deepEqual(wall.visible(), []);
  const restart = startGlass(store);
  restart.open();
  assert.deepEqual(restart.visible(), []);
  assert.deepEqual(restart.samples, [false]);
  assert.equal(store.get(key), old);
});

test('denied storage access cannot trigger automatic system readings', () => {
  const denied = () => {throw new Error('unavailable')};
  const store = {get: denied, set: denied, delete: denied};
  const studio = startGlass(store);
  assert.deepEqual(studio.visible(), []);
  assert.deepEqual(studio.samples, [false]);
  assert.deepEqual(startGlass(store, true).visible(), []);
  assert.match(studio.notices.at(-1), /could not be saved/);
});

test('storage failure clears stale wallpaper content and never reports a successful save', () => {
  const profile = M.layout({on: ['note'], note: 'Visible memo'});
  const store = new Map([[key, '{}'], [M.key, JSON.stringify({current: 0, list: [profile]})]]);
  const studio = startGlass(store), wall = startGlass(store, true);
  assert.deepEqual(wall.visible(), ['note']);
  studio.open();
  studio.localStorage.setItem = () => {throw new Error('quota')};
  studio.click('glassHide');
  studio.click('glassDone');
  wall.sync();
  assert.deepEqual(wall.visible(), []);
  assert.equal(store.has(M.live), false);
  assert.match(studio.notices.at(-1), /could not be saved/);
});

test('only recognized widgets and supported time zones survive validation', () => {
  const result = M.layout({
    on: ['stats', 'clock', 'stats', 'constructor', '__proto__', null],
    items: {unknown: {x: 1}}, zone1: 'Invalid/Zone', zone2: 99,
    h12: 'false', analog: 1, jalali: 'false'
  });
  assert.deepEqual(result.on, ['clock', 'stats']);
  assert.equal(Object.hasOwn(result.items, 'unknown'), false);
  assert.equal(result.zone1, 'Europe/London');
  assert.equal(result.zone2, 'Asia/Tehran');
  assert.deepEqual([result.h12, result.analog, result.jalali], [false, false, true]);
  for (const zone of M.zones) {
    assert.equal(M.layout({zone1: zone}).zone1, zone);
    assert.doesNotThrow(() => new Intl.DateTimeFormat('en', {timeZone: zone}).format(0));
  }
});

test('unsafe text controls, blank names and overlong labels are normalized without losing Persian text', () => {
  const result = M.layout({name: '  \u202eکار\u0000\u2069  ', note: 'صبح\nشب\u0007'});
  assert.equal(result.name, 'کار');
  assert.equal(result.note, 'صبح\nشب');
  assert.equal(M.layout({name: '   '}, true).name, 'My desktop');
  assert.equal(M.layout({name: 'ع'.repeat(60)}).name.length, 32);
  assert.equal(M.layout({note: 'a'.repeat(300)}).note.length, 300);
  assert.equal(M.layout({note:'س'.repeat(17000)}).note.length,16000);
  assert.equal(M.safeText({}, 10), '');
});

test('only the selected note appears in the passive wallpaper, even with multiple layouts',()=>{
 const legacy=M.layout({on:['note'],note:'متن\nقدیمی'});
 assert.equal(legacy.notes[0].text,legacy.note);
 const layout=M.layout({...legacy,notes:[...legacy.notes,{id:'work',text:'Jobs'},{id:'work',text:'duplicate'}],noteId:'work'});
 assert.equal(new Set(layout.notes.map(n=>n.id)).size,3);
 assert.equal(layout.note,'Jobs');
 assert.equal(layout.direct,true);
 const raw=JSON.stringify(M.snapshot(layout));
 assert.ok(raw.includes('Jobs'));assert.doesNotMatch(raw,/قدیمی|duplicate|noteId|notes/);
 const copy=M.layout(layout);copy.notes[0].text='Changed';
 assert.notEqual(copy.notes[0].text,layout.notes[0].text);
});
test('resize looks for space without moving other widgets or changing dimensions',()=>{
 const layout=M.layout({on:M.ids,items:{note:{width:350,height:240}}});
 const {note,...others}=structuredClone(layout.items);
 M.makeRoom(layout,'note');
 const pos=id=>M.position(id,layout.items[id],1280,720);
 const a=pos('note');
 assert.equal(a.w,350);assert.equal(a.h,240);
 for(const [id,before] of Object.entries(others)){
  assert.deepEqual(layout.items[id],before);
  const b=pos(id);assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y);
 }
});
test('tidy clears overlaps without changing sizes and rolls back a crowded layout',()=>{
 const p=M.layout({on:M.ids,items:{note:{width:350,height:240}}});
 for(const a of Object.values(p.items))a.x=a.y=0.8;
 assert.equal(M.tidy(p),true);
 assert.equal(p.items.note.height,240);
 const boxes=[];
 for(const id of M.ids){
  const {x,y,w,h,k}=M.position(id,p.items[id],1280,720);
  for(const b of boxes)assert.ok(x+w*k<=b.x||b.x+b.w<=x||y+h*k<=b.y||b.y+b.h<=y);
  boxes.push({x,y,w:w*k,h:h*k});
 }
 for(const a of Object.values(p.items))Object.assign(a,{width:1200,height:680});
 const copy=structuredClone(p);assert.equal(M.tidy(p),false);assert.deepEqual(p,copy);
 const c=M.position('clock',{width:220,height:154,scale:100,x:0,y:0},1280,720);
 close(c.w*c.k,220,'independent width');close(c.h*c.k,154,'independent height');
});
test('styles and coordinates clamp to limits, reject malformed values and round discrete controls', () => {
  const item = config => M.layout({items: {clock: config}}).items.clock;
  const lo = {opacity:0, blur:0, halo:0, curve:0, font:0, scale:65, x:0, y:0};
  const hi = {opacity:95, blur:34, halo:100, curve:54, font:3, scale:165, x:1, y:1};
  for (const [key, min] of Object.entries(lo)) {
    assert.equal(item({[key]: -100})[key], min);
    assert.equal(item({[key]: 500})[key], hi[key]);
    for (const bad of [false, null, NaN, Infinity, '10', {}]) {
      assert.equal(item({[key]: bad})[key], item({})[key], key);
    }
  }
  assert.equal(item({opacity: 35.6}).opacity, 36);
  assert.equal(item({x: 0.45}).x, 0.45);
  for (const tone of ['red', '#zzz', '#ffffff00', 'url(test)', null]) {
    assert.equal(item({tone}).tone, M.base.tone);
  }
});

test('reference scene reproduces designed coordinates and widgets do not overlap at the default size', () => {
  const profile = M.layout({on: M.ids}), placed = [];
  for (const id of M.ids) {
    const [x,y,w,h] = M.geometry[id];
    const p = M.position(id, profile.items[id], 1280, 720);
    close(p.x, x, id + ' x');
    close(p.y, y, id + ' y');
    assert.deepEqual([p.k,p.w,p.h], [1,w,h]);
    for (const q of placed) {
      assert.ok(x+w <= q.x || q.x+q.w <= x || y+h <= q.y || q.y+q.h <= y, id + ' overlaps ' + q.id);
    }
    placed.push({id,x,y,w,h});
  }
});

test('each scaled widget stays inside every viewport and position survives resize and drag normalization', () => {
  for (const [width,height] of [[1280,720], [1920,1080], [2560,1080], [3840,2160], [1080,1920],
           [1024,768], [720,300], [400,840], [320,180], [1,1], [0,0]]) {
    for (const id of M.ids) {
      for (const scale of [65,100,165]) {
        for (const [x,y] of [[0,0],[1,1],[0.2,0.87],[0.78,0.11]]) {
          const item = {x,y,scale};
          const p = M.position(id, item, width, height);
          const name = `${id} ${scale}% ${width}×${height}`;
          assert.ok(p.x >= 0 && p.y >= 0 && p.k >= 0, name);
          assert.ok(p.x+p.w*p.k <= width+1e-7 && p.y+p.h*p.k <= height+1e-7, name);
          if (width > 4 && height > 4) {
            assert.ok(p.k > 0, name);
            close(p.x/p.ax, x, name + ' x');
            close(p.y/p.ay, y, name + ' y');
          }
          if (x === 1) close(p.x+p.w*p.k, width, name + ' right');
          if (y === 1) close(p.y+p.h*p.k, height, name + ' bottom');
          assert.deepEqual(item, {x,y,scale});
        }
      }
    }
  }
});
