'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', process.env.JUEGO || '', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const bloque = html.split('/* PARTIDA:inicio */')[1].split('/* PARTIDA:fin */')[0], estado = html.match(/^ {2}s=(\{x:0,.*?\});empiezaRecord\(\)/m)[1];
function abre(disco, lleno) {
  const M = function () { this.position = { set() {} }; };
  return new Function('disco', 'lleno', 'M', `let pid=1,s,pups=[],recu=[],viaje=0,intro=0,anterior=0,tOla=0,olaAct=0,bgGame=null,contada=false;const Date={now:()=>++pid+Math.random()},BOSS=[1,2,3,4],CLIMAS=[{noche:0,lluvia:0},{noche:0,lluvia:1},{noche:.5,lluvia:0},{noche:1,lluvia:0}],CL={},THREE={Mesh:M},pupGeo=0,pupMats={},sc={add(){}},
    localStorage={getItem:k=>disco[k]??null,setItem(k,v){if(lleno)throw 1;disco[k]=v},removeItem(k){delete disco[k]}};
    const reset=()=>{pups=[];recu=[];s=${estado}},spawn=(t,r,hp,x,y,z,vz)=>s.foes.push({t,r,hp,max:hp,x,y,z,y0:y,vz,ph:9,amp:9,cd:9,bn:0,s0:9,m:{}}),sueltaRecurso=(id,x,y,z)=>recu.push({id,x,y,z,m:{}});reset();
    ${bloque};return{guardaPartida,leePartida,cargaPartida,cierraPartida,reset,s:()=>s,CL,pon:o=>Object.assign(s,o),pups:()=>pups,recu:()=>recu,mundo:()=>({viaje,anterior,contada}),ponMundo:(v,a,p,r)=>{viaje=v;anterior=a;pups=p;recu=r}}`)(disco, lleno, M);
}
const llena = p => {
  const roca = { t: 'roca', n: 1, hay: { ura: 31, pec: 24 } };
  p.pon({ hp: 47.5, lv: 3, level: 6, wl: 1, left: 5, score: 7430, kills: 212, chat: 233, shield: 2, amp: true, av: { alas: true }, mej: { casco: 2, alas: 1, canones: 3, motores: 0, escudo: 2, cabina: 1 }, mat: { al: 41, ur: 17 }, hab: { rayos: true }, usos: { oscura: 2 }, rec: { oscura: 3.5 }, inv: [roca, { t: 'ura', n: 55 }], eb: [{ m: {} }],
    foes: [{ t: 'martillo', r: 3.4, hp: 64, max: 100, x: 5, y: 2, z: -60, y0: 1, vz: 9, ph: 2, amp: 3, cd: 1, bn: 2, s0: 1, m: { malla: 1 } }, { t: 'raya', hp: 0, m: {} }] });
  p.ponMundo(.6, 9000, [{ tipo: 'heal', x: 1, y: 2, z: 3, vx: 0, vy: -2, vz: 0, t: 5, m: {} }], [{ id: 'roca', x: 1, y: 1, z: -50, m: {} }]);
};
test('guardar, cerrar y abrir devuelve la partida entera', () => {
  const disco = {}, a = abre(disco); llena(a); assert.equal(a.guardaPartida(), true); const antes = disco.partida;
  const b = abre(disco); b.cargaPartida(b.leePartida());
  for (const k of Object.keys(a.s())) if (!['foes', 'bul', 'eb', 'bm'].includes(k)) assert.deepEqual(b.s()[k], a.s()[k], k);
  const f = b.s().foes; assert.equal(f.length, 1, 'los enemigos muertos no vuelven'); assert.deepEqual([f[0].t, f[0].hp, f[0].max, f[0].z, f[0].cd], ['martillo', 64, 100, -60, 1]);
  assert.equal(b.pups()[0].tipo, 'heal'); assert.equal(b.recu()[0].id, 'roca'); assert.deepEqual(b.mundo(), { viaje: .6, anterior: 9000, contada: true }); assert.equal(b.CL.noche, .5); assert.deepEqual(b.s().eb, []);
  assert.doesNotMatch(antes, /malla/, 'no se guardan modelos 3D'); b.guardaPartida(); assert.equal(disco.partida, antes, 'volver a guardar da lo mismo');
});
test('una partida guardada sin datos más nuevos se completa con los de partida nueva', () => {
  const disco = {}, a = abre(disco); llena(a); a.guardaPartida(); const d = JSON.parse(disco.partida); delete d.s.inv; delete d.s.mej.cabina; disco.partida = JSON.stringify(d);
  const b = abre(disco); b.cargaPartida(b.leePartida()); assert.deepEqual(b.s().inv, []); assert.equal(b.s().mej.cabina, 0); assert.equal(b.s().mej.canones, 3);
});
test('sin partida, rota o con la nave destruida no hay nada que continuar', () => {
  for (const v of [undefined, '', '{', '{}', 'null', '{"v":1}', '{"v":2,"s":{"hp":9,"lv":1},"foes":[]}', '{"v":1,"s":{"hp":0,"lv":1},"foes":[]}', '{"v":1,"s":{"hp":9,"lv":7},"foes":[]}']) assert.equal(abre(v === undefined ? {} : { partida: v }).leePartida(), null, v);
  const p = abre({}); p.pon({ over: true }); assert.equal(p.guardaPartida(), false); assert.equal(abre({}, true).guardaPartida(), false, 'avisa si no hay sitio');
});
test('ganar retira la partida guardada de ese piloto, no la de otro', () => {
  const disco = {}, p = abre(disco); p.guardaPartida(); p.reset(); p.cierraPartida(); assert.ok(disco.partida); p.cargaPartida(p.leePartida()); p.cierraPartida(); assert.equal(disco.partida, undefined);
  assert.match(html, /s\.won=w;if\(w\)cierraPartida\(\)/);
});
test('los botones están donde toca', () => {
  assert.match(html, /id="paGu">Guardar partida</); assert.match(html, /#pa\.inicio #paMat,#pa\.inicio #paGu\{display:none\}/); assert.match(html, /Continuar exterminio<small>/); assert.match(html, /#pa\.inicio #paSeg:not\(\[hidden\]\)\{display:block\}/);
});
