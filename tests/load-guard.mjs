import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../docs/load-guard.js',import.meta.url),'utf8')
const box={module:{exports:{}}};box.globalThis=box
runInNewContext(source,box)
const {nextPause,network,words}=box.module.exports

test('Reloads stop after three attempts and start again after ten minutes',()=>{
 let saved=null,waits=[]
 for(let now=0,next;(next=nextPause(saved,now));now+=9000){waits.push(next.wait);saved={count:next.count,at:now}}
 assert.deepEqual(waits,[1000,3000,8000])
 assert.equal(nextPause(saved,saved.at+1000),null)
 assert.equal(nextPause(saved,saved.at+600001).count,1)
})
test('Only network failures reload the page',()=>{
 for(const text of ['Failed to fetch','Load failed','NetworkError when attempting','city.json','ridges.bin?v=1'])assert.ok(network(Error(text)),text)
 for(const text of ['x is not a function','Out of memory'])assert.ok(!network(Error(text)),text)
})
test('Every language has all the messages',()=>{
 for(const list of Object.values(words))assert.ok(list.length===6&&list.every(Boolean))
})
test('The guard runs before the modules',()=>{
 const html=readFileSync(new URL('../docs/index.html',import.meta.url),'utf8')
 assert.ok(html.indexOf('src="load-guard.js')>0&&html.indexOf('src="load-guard.js')<html.indexOf('type="module" src="scene.js'))
})
