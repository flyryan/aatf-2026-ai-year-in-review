import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import {credentials} from '../tools/publish-film.mjs'

// The film check between the two sign-ins takes minutes. GitHub gives up on
// the idle connection, and the second sign-in only finds out once it has asked.
test('a release can sign in again after a long film check',async t=>{
  let signedIn=0,hungUp=0
  const server=createServer(connection=>{
    let used=false
    connection.on('error',()=>{})
    connection.on('data',()=>{
      if(used){hungUp++;connection.end();return}
      used=true
      const body=JSON.stringify({value:'token-'+ ++signedIn})
      connection.write('HTTP/1.1 200 OK\r\nContent-Length: '+body.length+'\r\n\r\n'+body)
    })
  }).listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  process.env.ACTIONS_ID_TOKEN_REQUEST_URL='http://127.0.0.1:'+server.address().port+'/token?api=1'
  process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN='test'
  t.mock.method(console,'log',()=>{})
  assert.deepEqual(await credentials(),{Authorization:'Bearer token-1'})
  await delay(50)
  assert.deepEqual(await credentials(),{Authorization:'Bearer token-2'})
  assert.equal(hungUp,1)
})
