// The hall is drawn three times a picture: mirrored in the floor, as it is, and what belongs after
// the lens. three.js would work out anew each time where its thousand objects stand.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Group,Object3D,PerspectiveCamera,Scene} from 'three'

const draw=/private draw\([\s\S]*?\n  \}\n/.exec(readFileSync('src/ending/credits.ts','utf8'))[0]

test('the hall works out once a picture where everything stands',()=>{
  const placed=draw.indexOf('scene.updateMatrixWorld()'),off=draw.indexOf('scene.matrixWorldAutoUpdate=false'),on=draw.indexOf('scene.matrixWorldAutoUpdate=true')
  const passes=['hall.reflect(',...Array(2).fill('r.render(scene,c)')].reduce((all,s)=>[...all,draw.indexOf(s,(all.at(-1)??0)+1)],[])
  assert.ok(placed>0&&off>placed,'placed before it is switched off')
  for(const at of passes)assert.ok(at>off&&at<on,'each of the three passes lies in between')
  assert.equal(draw.split('scene.updateMatrixWorld()').length,2)
})

test('nothing moves in the hall between its passes',()=>{
  const between=draw.slice(draw.indexOf('scene.matrixWorldAutoUpdate=false'),draw.indexOf('scene.matrixWorldAutoUpdate=true'))
  assert.doesNotMatch(between,/\.(update|follow|lead|add|remove|lookAt)\(|\.visible=|\.position\.(set|copy)|\.matrix\./)
})

test('three.js leaves the places alone while the switch is off, and takes them up again',()=>{
  const scene=new Scene(),group=new Group(),thing=new Object3D(),camera=new PerspectiveCamera()
  scene.add(group);group.add(thing,camera);group.position.x=2;thing.position.x=1
  scene.updateMatrixWorld();assert.equal(thing.matrixWorld.elements[12],3)
  const pass=()=>{if(scene.matrixWorldAutoUpdate===true)scene.updateMatrixWorld()}
  assert.match(readFileSync('node_modules/three/src/renderers/WebGLRenderer.js','utf8'),/if \( scene\.matrixWorldAutoUpdate === true \) scene\.updateMatrixWorld\(\);/)
  scene.matrixWorldAutoUpdate=false;let times=0;thing.updateMatrix=()=>{times++;Object3D.prototype.updateMatrix.call(thing)}
  pass();pass();pass();assert.equal(times,0)
  scene.matrixWorldAutoUpdate=true;thing.position.x=5;pass();assert.equal(times,1);assert.equal(thing.matrixWorld.elements[12],7)
})
