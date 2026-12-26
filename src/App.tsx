import {useEffect,useRef,useState} from 'react';
import {Game} from './core/Game';
import {Touch} from './ui/Touch';
import {useHud} from './ui/store';
const screen_=window.screen.orientation;
export default function App(){
  const [screen,setScreen]=useState<'menu'|'play'|'pause'>('menu');
  const canvas=useRef<HTMLCanvasElement>(null),game=useRef<Game|null>(null);
  const hud=useHud();
  useEffect(()=>{const g=new Game(canvas.current!);game.current=g;g.init().catch(e=>alert('Gagal memuat: '+e));
    const esc=(e:KeyboardEvent)=>{if(e.code==='Escape')setScreen(s=>s==='play'?'pause':s==='pause'?'play':s)};
    addEventListener('keydown',esc);return()=>{removeEventListener('keydown',esc);g.dispose()}},[]);
  useEffect(()=>{if(game.current)game.current.running=screen==='play'},[screen]);
  return <>
    <canvas ref={canvas}/>
    <div className="rotate">Putar HP ke posisi mendatar.</div>
    {screen==='play'&&<Touch pause={()=>setScreen('pause')}/>}
    {screen!=='play'&&<div className="menu">
      <h1>Nusantara<br/>Street Legends</h1>
      <button onClick={()=>{if(matchMedia('(pointer: coarse)').matches)document.documentElement.requestFullscreen?.().then(()=>(screen_ as any).lock?.('landscape')).catch(()=>{});setScreen('play')}}>{screen==='menu'?'Mulai bermain':'Lanjutkan'}</button>
      {screen==='pause'&&<button onClick={()=>location.reload()}>Menu utama</button>}
      <p>WASD gerak, Shift lari, Spasi lompat / rem tangan, E naik-turun kendaraan, geser mouse untuk kamera, Esc jeda.</p>
    </div>}
    {screen==='play'&&<div className="hud">
      <div className="plate">{hud.mode}</div>
      {hud.prompt&&<div className="prompt">{hud.prompt}</div>}
      <div className="speed">{hud.speed}<small> km/jam</small></div>
    </div>}
  </>;
}
