import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'map-agent-test-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  fs.mkdirSync(path.join(root, 'tools'))
  const script = path.join(root, 'tools', 'agent-work.mjs')
  fs.copyFileSync(new URL('../tools/agent-work.mjs', import.meta.url), script)
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' })
  const command = code => [process.execPath, '-e', code]
  return { root, run, command, base: path.join(root, '.agent-work') }
}

test('Temporary builds and common caches are isolated and removed even on failure', t => {
  const { run, command, base } = fixture(t)
  const work = command(`
    const fs = require('node:fs'), p = require('node:path')
    for (const key of ['TMPDIR','XDG_CACHE_HOME','npm_config_cache','RUFF_CACHE_DIR','PIP_CACHE_DIR','PYTHONPYCACHEPREFIX','AI_OUTPUT_DIR']) {
      const dir = process.env[key]
      if (!dir.startsWith(process.env.AI_WORK_DIR + p.sep)) process.exit(1)
      fs.mkdirSync(dir, {recursive:true})
      fs.writeFileSync(p.join(dir,'test'),'scratch')
    }
  `)
  assert.equal(run('run','--', ...work).status, 0)
  assert.deepEqual(fs.readdirSync(base), [])
  assert.equal(run('run','--', ...command(work[2]+';process.exit(7)')).status, 7)
  assert.deepEqual(fs.readdirSync(base), [])
  assert.notEqual(run('run','--','missing-map-tool').status, 0)
  assert.deepEqual(fs.readdirSync(base), [])
})

test('Only the last successful build per name remains, including after failures', t => {
  const { run, command, base } = fixture(t)
  const save = (name, file) => run('run','--keep',name,'--',...command(
    'require("node:fs").writeFileSync(process.env.AI_OUTPUT_DIR+"/"+process.argv[1],"ok")'),file)
  assert.equal(save('preview','old').status, 0)
  assert.equal(save('reports','report').status, 0)
  assert.equal(save('preview','new').status, 0)
  assert.equal(run('run','--keep','preview','--',...command('process.exit(3)')).status, 3)
  assert.notEqual(run('run','--keep','preview','--',...command('')).status, 0)
  assert.notEqual(save('../outside','file').status, 0)
  const latest = path.join(base, 'latest')
  assert.deepEqual(fs.readdirSync(path.join(latest, 'preview')).sort(), ['.owner.json','new'])
  assert.ok(fs.existsSync(path.join(latest, 'reports','report')))
  assert.deepEqual(fs.readdirSync(base), ['latest'])
  fs.mkdirSync(path.join(latest, 'manual'))
  assert.notEqual(save('manual','new').status, 0)
  assert.deepEqual(fs.readdirSync(path.join(latest, 'manual')), [])
})

test('Cleanup skips active tasks, unmarked folders, recovery copies and symlinks', t => {
  const { root, run, base } = fixture(t)
  fs.mkdirSync(base)
  const build = (name,pid,child) => {
    const dir = path.join(base, name)
    fs.mkdirSync(dir)
    fs.writeFileSync(path.join(dir,'.owner.json'),JSON.stringify({
      protocol:'kislovodsk-agent-work/1',root:root+path.sep,kind:'run',name,pid,child,id:name
    }))
    return dir
  }
  const dead = 2147483647
  const abandoned = build('run-a12345', dead)
  const active = build('run-b12345', process.pid)
  const child = build('run-c12345', dead, process.pid)
  const recovery = build('run-d12345', dead)
  fs.mkdirSync(path.join(recovery,'previous'))
  const manual = path.join(base, 'run-e12345')
  fs.mkdirSync(manual)
  const original = path.join(root,'source')
  fs.writeFileSync(original, 'keep')
  fs.symlinkSync(original, path.join(abandoned,'link'))
  assert.match(run('status').stdout, /abandoned/)
  assert.ok(fs.existsSync(abandoned))
  assert.equal(run('hook').stdout.trim(),'{}')
  assert.ok(!fs.existsSync(abandoned))
  for (const dir of [active,child,recovery,manual]) assert.ok(fs.existsSync(dir))
  assert.equal(fs.readFileSync(original,'utf8'),'keep')
  assert.equal(run('prune').status,0)
})

test('A linked scratch directory cannot redirect cleanup outside the worktree', t => {
  const { root, run, base } = fixture(t)
  const external = path.join(root,'external')
  fs.mkdirSync(external)
  fs.symlinkSync(external,base,'dir')
  assert.notEqual(run('prune').status, 0)
  assert.notEqual(run('run','--',process.execPath,'-e','').status, 0)
  assert.deepEqual(fs.readdirSync(external),[])
})
