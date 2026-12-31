import {drafts} from './drafts.ts'
import {lights} from './lights.ts'
import {picture} from './picture.ts'
import {days} from './days.ts'
import {face} from './face.ts'
import {prompts} from './prompts.ts'
import {score} from './score.ts'
picture();days();drafts();prompts();face();score();lights()

// The section in view is marked in the menu.
const links=new Map([...document.querySelectorAll<HTMLAnchorElement>('.form a[href^="#"]')].map(a=>[a.hash.slice(1),a]))
const seen=new IntersectionObserver(list=>{for(const e of list){const a=links.get(e.target.id)!;if(e.isIntersecting){a.setAttribute('aria-current','true');const n=a.parentElement!;n.scrollTo({left:a.offsetLeft-n.offsetLeft-60,behavior:'smooth'})}else a.removeAttribute('aria-current')}},{rootMargin:'-45% 0px -54% 0px'})
for(const id of links.keys())seen.observe(document.getElementById(id)!)
