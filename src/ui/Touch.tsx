import {useRef,useState,type PointerEvent} from 'react';
import {input} from './input';
import {useHud} from './store';
export function Touch({pause}:{pause:()=>void}){
  const [k,setK]=useState({x:0,y:0}),id=useRef<number|null>(null);
  const driving=useHud(s=>s.mode)!=='Jalan kaki',prompt=useHud(s=>s.prompt);
  const move=(e:PointerEvent<HTMLDivElement>)=>{if(id.current!==e.pointerId)return;const r=e.currentTarget.getBoundingClientRect();
    let x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1;const n=Math.max(1,Math.hypot(x,y));x/=n;y/=n;input.x=x;input.y=-y;setK({x,y})};
  const stop=(e:PointerEvent)=>{if(id.current!==e.pointerId)return;id.current=null;input.x=input.y=0;setK({x:0,y:0})};
  const hold=(set:(on:boolean)=>void)=>({onPointerDown:(e:PointerEvent<HTMLButtonElement>)=>{e.currentTarget.setPointerCapture(e.pointerId);set(true)},onPointerUp:()=>set(false),onPointerCancel:()=>set(false),onLostPointerCapture:()=>set(false)});
  return <div className="touch">
    <div className="stick" onPointerDown={e=>{id.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);move(e)}} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop}>
      <i style={{transform:`translate(${k.x*40}px,${k.y*40}px)`}}/></div>
    <div className="pad">
      {driving&&<button {...hold(v=>{input.gas=v?1:0})}>Gas</button>}
      {driving&&<button {...hold(v=>{input.gas=v?-1:0})}>Rem / mundur</button>}
      <button {...hold(v=>{input.brake=v})}>{driving?'Rem tangan':'Lompat'}</button>
      {(driving||prompt)&&<button onPointerDown={()=>{input.use=true}}>{driving?'Turun':'Naik'}</button>}
      {driving&&<button onPointerDown={()=>{input.reset=true}}>Balikkan</button>}
    </div>
    <button className="pause" onClick={pause}>Jeda</button>
  </div>;
}
