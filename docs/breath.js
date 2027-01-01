// The city takes seconds to assemble. Long work is written as a generator
// that yields between small pieces. At the start of the map the pieces are
// spread over many short tasks, so the page keeps painting and answering.
const pause=30
let since=-Infinity,timed=-Infinity,wake=[]
// Messages wait less than timers and arrive on time in a background tab. A
// timer now and then makes sure that drawing and input are never starved.
const channel=typeof MessageChannel==='undefined'?null:new MessageChannel()
if(channel){
 channel.port1.onmessage=()=>{const next=wake;wake=[];for(const resume of next)resume()}
 channel.port1.unref?.()
}
const now=()=>performance.now()
function rest(){
 return new Promise(resolve=>{
  const resume=()=>{since=now();resolve()}
  const late=now()-timed>120&&!globalThis.document?.hidden
  if(channel&&!late){
   channel.port1.ref?.()
   wake.push(()=>{channel.port1.unref?.();resume()})
   channel.port2.postMessage(0)
  }else setTimeout(()=>{timed=now();resume()},0)
 })
}

// Lets the page work if this stretch has already lasted long enough.
export function breathe(){return now()-since<pause?undefined:rest()}

// Runs a generator in short stretches and returns its result.
export async function spread(steps){
 for(;;){
  const {done,value}=steps.next()
  if(done)return value
  if(now()-since>=pause)await rest()
 }
}

// Runs the same generator at once, for tests and small scenes.
export function drain(steps){
 for(;;){
  const {done,value}=steps.next()
  if(done)return value
 }
}
