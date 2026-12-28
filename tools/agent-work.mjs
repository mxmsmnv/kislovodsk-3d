// Project-local scratch space. Only this tool's marked directories are disposable.
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const base = path.join(root, '.agent-work')
const marker = '.owner.json'
const protocol = 'kislovodsk-agent-work/1'
const runName = /^run-[a-zA-Z0-9]{6}$/
const slotName = /^[a-z][a-z0-9_-]{0,47}$/

function directory(dir, create = false) {
  if (create) {
    try { fs.mkdirSync(dir, { mode: 0o700 }) }
    catch (error) { if (error.code !== 'EEXIST') throw error }
  }
  const stat = fs.lstatSync(dir, { throwIfNoEntry: false })
  if (!stat) return false
  if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error('Expected a real directory: ' + dir)
  return true
}

function owner(dir) {
  try {
    if (!directory(dir)) return null
    const file = path.join(dir, marker)
    const stat = fs.lstatSync(file)
    if (!stat.isFile() || stat.size > 1024) return null
    const data = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (data.protocol !== protocol || data.root !== root || !Number.isSafeInteger(data.pid) ||
        data.pid < 1 || typeof data.id !== 'string' || !data.id) return null
    return data
  } catch { return null }
}

function mark(dir, data) {
  fs.writeFileSync(path.join(dir, marker), JSON.stringify(data), { flag: 'wx', mode: 0o600 })
}

function running(pid) {
  if (!Number.isSafeInteger(pid) || pid < 1) return true
  try { process.kill(pid, 0); return true }
  catch (error) { return error.code !== 'ESRCH' }
}

function inspect(remove, quiet = false) {
  if (!directory(base)) {
    if (!quiet) console.log('No managed workspace yet.')
    return
  }
  for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
    if (!entry.isDirectory() || !runName.test(entry.name)) continue
    const dir = path.join(base, entry.name)
    const data = owner(dir)
    if (!data || data.kind !== 'run' || data.name !== entry.name) continue
    // A crashed publisher can leave a previous result here. Preserve it.
    const active = running(data.pid) || (data.child && running(data.child))
    const backup = fs.existsSync(path.join(dir, 'previous'))
    let state = active ? 'active' : backup ? 'recovery' : 'abandoned'
    if (remove && !active && !backup) {
      fs.rmSync(dir, { recursive: true })
      state = 'removed'
    }
    if (!quiet) console.log(entry.name, state)
  }
  const latest = path.join(base, 'latest')
  if (!quiet && directory(latest)) {
    for (const name of fs.readdirSync(latest)) {
      if (slotName.test(name) && owner(path.join(latest, name))?.slot === name)
        console.log('latest/' + name)
    }
  }
}

function publish(dir, data, slot) {
  const latest = path.join(base, 'latest')
  directory(latest, true)
  const target = path.join(latest, slot)
  const result = path.join(dir, 'result')
  if (!directory(result) || !fs.readdirSync(result).length)
    throw new Error('No output in AI_OUTPUT_DIR. Previous result preserved.')
  const lock = path.join(base, 'publish-' + slot)
  fs.mkdirSync(lock, { mode: 0o700 })
  try {
    const previous = path.join(dir, 'previous')
    if (directory(target)) {
      const old = owner(target)
      if (old?.kind !== 'output' || old.slot !== slot)
        throw new Error('Refusing to replace unmarked directory: ' + target)
      fs.renameSync(target, previous)
    }
    try {
      mark(result, { ...data, kind: 'output', slot })
      fs.renameSync(result, target)
    } catch (error) {
      if (fs.existsSync(previous)) fs.renameSync(previous, target)
      throw error
    }
    fs.rmSync(previous, { recursive: true, force: true })
    console.log('Saved ' + path.relative(root, target))
  } finally { fs.rmdirSync(lock) }
}

async function run(args) {
  const slot = args[0] === '--keep' ? args.splice(0, 2)[1] : null
  if (slot !== null && (!slot || !slotName.test(slot))) throw new Error('Invalid output name')
  if (args.shift() !== '--' || !args.length) throw new Error('Usage: run [--keep name] -- command [args…]')
  inspect(true, true)
  directory(base, true)
  const dir = fs.mkdtempSync(path.join(base, 'run-'))
  const data = { protocol, root, kind: 'run', name: path.basename(dir), id: randomUUID(), pid: process.pid }
  try {
    mark(dir, data)
    const result = path.join(dir, 'result')
    const temp = path.join(dir, 'temp')
    const cache = path.join(dir, 'cache')
    for (const folder of [result, temp, cache]) directory(folder, true)
    const env = { ...process.env, AI_WORK_DIR: dir, AI_OUTPUT_DIR: result,
      TMPDIR: temp, TMP: temp, TEMP: temp, XDG_CACHE_HOME: cache,
      npm_config_cache: path.join(cache, 'npm'), PIP_CACHE_DIR: path.join(cache, 'pip'),
      RUFF_CACHE_DIR: path.join(cache, 'ruff'), PYTHONPYCACHEPREFIX: path.join(cache, 'python') }
    const child = spawn(args[0], args.slice(1), { cwd: root, env, stdio: 'inherit', shell: false })
    const done = new Promise((resolve, reject) => {
      child.once('error', reject)
      child.once('close', (code, signal) => resolve(code ?? (signal === 'SIGINT' ? 130 : 143)))
    })
    const forward = signal => child.kill(signal)
    for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, forward)
    try {
      if (child.pid) {
        data.child = child.pid
        fs.writeFileSync(path.join(dir, marker), JSON.stringify(data))
      }
      process.exitCode = await done
      if (process.exitCode === 0 && slot) publish(dir, data, slot)
    } finally {
      for (const signal of ['SIGINT', 'SIGTERM']) process.off(signal, forward)
    }
  } finally {
    if (owner(dir)?.id === data.id && !fs.existsSync(path.join(dir, 'previous')))
      fs.rmSync(dir, { recursive: true })
  }
}

const [action, ...args] = process.argv.slice(2)
try {
  if (action === 'run') await run(args)
  else if (action === 'status' && !args.length) inspect(false)
  else if (action === 'prune' && !args.length) inspect(true)
  else if (action === 'hook' && !args.length) {
    inspect(true, true)
    console.log('{}')
  } else throw new Error('Usage: agent-work.mjs status | prune | run [--keep name] -- command [args…]')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
