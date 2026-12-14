import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const nav=read('src/pc-unified-navigation-20261011.js'),sim=read('src/pc-uefa-18-references-20261012.js');
test('PC simulator owns a top-level tab; Gaming and Datos remain available in Más',()=>{assert.ok(nav.includes("const PC_NAV="));assert.ok(nav.includes("['Simulador','pc-simulator']"));assert.ok(nav.includes("const items=PC_NAV.map"));assert.ok(nav.includes("['Gaming','Datos'].map"));assert.ok(nav.includes("['Simulador de resultados','pc-simulator']"));assert.ok(nav.includes("if(r==='pc-simulator')"));assert.ok(nav.includes("pc-standings?simulator=1"));assert.ok(sim.includes("route()==='pc-simulator'?simulation()"));assert.ok(sim.includes("ljpc:open-simulator"));});
