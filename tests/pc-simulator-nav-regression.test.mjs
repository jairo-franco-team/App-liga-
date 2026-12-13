import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const nav=readFileSync(new URL('../src/pc-unified-navigation-20261011.js',import.meta.url),'utf8');
test('Simulator is accessible through Datos without adding an eighth tab',()=>{const top=nav.match(/const NAV=\[([\s\S]*?)\];/)[1];assert.equal([...top.matchAll(/\['[^']+','[^']+'\]/g)].length,7);assert.ok(nav.includes("['Simulador de resultados','pc-simulator']"));assert.ok(nav.includes("if(r==='pc-simulator')"));assert.ok(nav.includes("ljpc:open-simulator"));});
