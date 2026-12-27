// Finds in the sources whatever holds a painted canvas, a bitmap or a texture of
// one for longer than a frame, and says whether kept.ts hears of it.
import ts from 'typescript'
import {readdirSync,readFileSync} from 'node:fs'
import path from 'node:path'

const painted=new Set(['HTMLCanvasElement','OffscreenCanvas','CanvasRenderingContext2D','OffscreenCanvasRenderingContext2D',
  'ImageBitmap','CanvasTexture','WebGLRenderTarget'])
const registers=new Set(['emptied','guard','painted','shown'])
// Naming one isn't enough: it is written to, emptied, or every one of its parts is taken.
const lets=new Set(['clear','close','delete','dispose','fill','reset','splice','relabel','invalidate','forEach'])
function gone(n){
  let at=n;while(ts.isPropertyAccessExpression(at.parent)&&at.parent.name===at||ts.isNonNullExpression(at.parent))at=at.parent
  for(let p=at.parent;p;at=p,p=p.parent){
    if(ts.isPropertyAccessExpression(p)&&p.expression===at){if(ts.isCallExpression(p.parent)&&p.parent.expression===p&&lets.has(p.name.text))return true;continue}
    if(ts.isElementAccessExpression(p)&&p.expression===at||ts.isNonNullExpression(p)||ts.isArrayLiteralExpression(p)||ts.isSpreadElement(p))continue
    if(ts.isBinaryExpression(p))return p.left===at&&p.operatorToken.kind>=ts.SyntaxKind.FirstAssignment&&p.operatorToken.kind<=ts.SyntaxKind.LastAssignment
    return ts.isForOfStatement(p)&&p.expression===at
  }
  return false
}
const func=n=>ts.isFunctionLike(n)&&!!n.body

export function keepers(root,skip=()=>false){
  const base=path.join(root,'src'),names=readdirSync(base,{recursive:true}).filter(f=>f.endsWith('.ts')&&!f.endsWith('.d.ts')&&!skip(f))
  const {config}=ts.readConfigFile(path.join(root,'tsconfig.json'),f=>readFileSync(f,'utf8'))
  const {options}=ts.convertCompilerOptionsFromJson(config.compilerOptions,root)
  const program=ts.createProgram(names.map(f=>path.join(base,f)),options),types=program.getTypeChecker(),found=[]
  // Whether something of this type can hold one. A class of our own answers for its own fields.
  const memo=new Map()
  function holds(type,depth=0){
    if(depth>5)return false
    if(memo.has(type))return memo.get(type)
    memo.set(type,false)
    const answer=(()=>{
      if(type.isUnionOrIntersection())return type.types.some(t=>holds(t,depth+1))
      const name=type.symbol?.name
      if(painted.has(name))return true
      const args=types.getTypeArguments?.(type)??[]
      if(name==='WeakMap')return holds(args[1],depth+1)
      if(['Map','Array','ReadonlyArray','Set','Promise','ReadonlyMap'].includes(name)||types.isTupleType(type)||types.isArrayType(type))return args.some(t=>holds(t,depth+1))
      if(!(type.flags&ts.TypeFlags.Object)||type.getCallSignatures().length||!type.symbol)return false
      const from=type.symbol.declarations??[]
      if(type.isClass()||from.some(d=>ts.isClassLike(d))||!from.some(d=>d.getSourceFile().fileName.startsWith(base)))return false
      return type.getProperties().some(p=>{
        const d=p.valueDeclaration??p.declarations?.[0]
        return d&&!ts.isMethodDeclaration(d)&&!ts.isMethodSignature(d)&&holds(types.getTypeOfSymbolAtLocation(p,d),depth+1)
      })
    })()
    memo.set(type,answer);return answer
  }
  const heard=new Map(),every=[],strong=[]
  const ours=n=>{let s=types.getSymbolAtLocation(n);if(s?.flags&ts.SymbolFlags.Alias)s=types.getAliasedSymbol(s);return s?.declarations?.some(d=>d.getSourceFile().fileName.endsWith('/overture/kept.ts'))}
  for(const file of names){
    const source=program.getSourceFile(path.join(base,file)),own=[]
    // All that is named in what kept.ts is given, and in the functions that it calls. `by`: who gives
    // it. What is said inside a function is only said once somebody calls that.
    const reach=(node,by,seen=new Set())=>{
      (function look(n){
        if(ts.isIdentifier(n)||ts.isPrivateIdentifier(n)){
          let s=types.getSymbolAtLocation(n)
          if(n.parent&&ts.isShorthandPropertyAssignment(n.parent))s=types.getShorthandAssignmentValueSymbol(n.parent)
          if(s&&s.flags&ts.SymbolFlags.Alias)s=types.getAliasedSymbol(s)
          if(s&&gone(n))heard.set(s,[...heard.get(s)??[],by])
          if(s&&!seen.has(s)){
            seen.add(s)
            for(const d of s.declarations??[])if(names.includes(path.relative(base,d.getSourceFile().fileName))){
              if(func(d))reach(d.body,by,seen)
              else if(ts.isVariableDeclaration(d)&&d.initializer&&func(d.initializer))reach(d.initializer.body,by,seen)
              else if(ts.isPropertyDeclaration(d)&&d.initializer&&func(d.initializer))reach(d.initializer.body,by,seen)
            }
          }
        }
        ts.forEachChild(n,look)
      })(node)
    }
    const inside=n=>{for(let p=n.parent;p;p=p.parent)if(func(p)||ts.isClassStaticBlockDeclaration(p))return p}
    function visit(n){
      if(ts.isCallExpression(n)&&ts.isIdentifier(n.expression)&&registers.has(n.expression.text)&&ours(n.expression))
{
        for(const a of n.arguments)reach(a,{file,late:!!inside(n)})
        if(n.expression.text==='emptied'&&/\bthis\b/.test(n.arguments[0].getText()))strong.push(file+':'+(source.getLineAndCharacterOfPosition(n.getStart()).line+1))
      }
      if(ts.isPropertyDeclaration(n)||ts.isParameter(n)&&ts.isParameterPropertyDeclaration(n,n.parent))own.push([n,'field'])
      if(ts.isVariableDeclaration(n)&&ts.isIdentifier(n.name)){
        const home=inside(n)
        if(!home)own.push([n,'module'])
        else if(captured(n,home))own.push([n,'closure'])
      }
      ts.forEachChild(n,visit)
    }
    // A variable of a function lives on if a function inside writes to it, and that one is given away.
    function captured(d,home){
      const s=types.getSymbolAtLocation(d.name);let written=false
      ts.forEachChild(home.body,function look(n){
        if(ts.isIdentifier(n)&&n.text===d.name.text&&types.getSymbolAtLocation(n)===s&&inside(n)!==home){
          const p=n.parent
          if(ts.isBinaryExpression(p)&&p.left===n&&p.operatorToken.kind>=ts.SyntaxKind.FirstAssignment&&p.operatorToken.kind<=ts.SyntaxKind.LastAssignment)written=true
          if(ts.isPropertyAccessExpression(p)&&p.expression===n&&['set','push'].includes(p.name.text))written=true
        }
        ts.forEachChild(n,look)
      })
      if(written)return true
      // Or if the function hands out others that read it.
      let out=types.getSignatureFromDeclaration(home)?.getReturnType()
      // What is made in steps comes at the end of them.
      if(out?.symbol?.name==='Generator')out=types.getTypeArguments(out)[1]
      if(!out||out.getCallSignatures().length===0&&!out.getProperties().some(p=>p.declarations?.some(x=>x.getSourceFile()===source&&inside(x)===home&&
        (ts.isMethodDeclaration(x)||ts.isGetAccessorDeclaration(x)||ts.isPropertyAssignment(x)&&func(x.initializer)||ts.isShorthandPropertyAssignment(x)))))return false
      let read=false
      ts.forEachChild(home.body,function look(n){
        if(ts.isIdentifier(n)&&n.text===d.name.text&&types.getSymbolAtLocation(n)===s&&inside(n)!==home)read=true
        ts.forEachChild(n,look)
      })
      return read
    }
    visit(source);every.push([file,source,own])
  }
  for(const [file,source,own] of every){
    const inside=n=>{for(let p=n.parent;p;p=p.parent)if(func(p)||ts.isClassStaticBlockDeclaration(p))return p}
    for(const [n,how] of own){
      const s=types.getSymbolAtLocation(n.name);if(!s)continue
      if(!holds(types.getTypeOfSymbolAtLocation(s,n)))continue
      const home=how==='field'?n.parent.name?.text??n.parent.parent?.name?.text:how==='closure'?inside(n).name?.text:''
      // Of what a file keeps for itself it has to say so itself, or while everything loads. Another file may
      // never be asked for: somebody jumps to the end, and the desk before it is never built.
      const sure=heard.get(s)?.some(by=>how!=='module'||!by.late||by.file===file)
      found.push({file,name:(home?home+'.':'')+n.name.getText(),how,heard:!!sure,line:source.getLineAndCharacterOfPosition(n.getStart()).line+1})
    }
  }
  return Object.assign(found,{strong})
}
