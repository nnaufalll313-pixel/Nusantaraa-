import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import {buildCity} from '../world/CityGenerator';
import {Vehicle} from '../vehicles/Vehicle';
import {Player} from '../player/Player';
import {ThirdPersonCamera} from '../camera/ThirdPersonCamera';
import {input} from '../ui/input';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {useHud} from '../ui/store';
export class Game{
  running=false;private keys=new Set<string>();private dead=false;private abort=new AbortController();
  constructor(private canvas:HTMLCanvasElement){}
  async init(){
    await RAPIER.init();if(this.dead)return;
    const mobile=matchMedia('(pointer: coarse)').matches;
    const renderer=new THREE.WebGLRenderer({canvas:this.canvas,antialias:true,powerPreference:'high-performance'});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    const scene=new THREE.Scene();scene.background=new THREE.Color(0x9cc9e8);scene.fog=new THREE.Fog(0x9cc9e8,60,220);
    scene.add(new THREE.HemisphereLight(0xdcefff,0x6a5c48,1));
    const sun=new THREE.DirectionalLight(0xffe2b0,2.2);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0003;sun.shadow.normalBias=.05;Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,far:200});scene.add(sun,sun.target);
    scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.45;
    const sky=document.createElement('canvas');sky.width=4;sky.height=256;const sc=sky.getContext('2d')!,gr=sc.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#2f77c4');gr.addColorStop(.55,'#cfe6f2');sc.fillStyle=gr;sc.fillRect(0,0,4,256);
    const skyTex=new THREE.CanvasTexture(sky);skyTex.colorSpace=THREE.SRGBColorSpace;scene.background=skyTex;
    const world=new RAPIER.World({x:0,y:-9.81,z:0});world.timestep=1/60;
    buildCity(scene,world);
    const vehicles=[new Vehicle('Mobil',scene,world,2.5,14),new Vehicle('Motor',scene,world,-2.5,10)];
    const player=new Player(scene,world),cam=new ThirdPersonCamera();
    let ride:Vehicle|null=null,use=false;const signal=this.abort.signal;
    addEventListener('keydown',e=>{if(e.code==='Space')e.preventDefault();if(e.code==='KeyE'&&!e.repeat&&this.running)use=true;this.keys.add(e.code)},{signal});
    addEventListener('keyup',e=>this.keys.delete(e.code),{signal});addEventListener('blur',()=>this.keys.clear(),{signal});
    const drag=new Map<number,[number,number]>();
    this.canvas.addEventListener('pointerdown',e=>{drag.set(e.pointerId,[e.clientX,e.clientY]);this.canvas.setPointerCapture(e.pointerId)},{signal});
    this.canvas.addEventListener('pointermove',e=>{const p=drag.get(e.pointerId);if(!p)return;cam.yaw-=(e.clientX-p[0])*.006;cam.pitch=THREE.MathUtils.clamp(cam.pitch+(e.clientY-p[1])*.004,-.1,1.2);drag.set(e.pointerId,[e.clientX,e.clientY])},{signal});
    for(const n of['pointerup','pointercancel'])this.canvas.addEventListener(n,e=>drag.delete((e as PointerEvent).pointerId),{signal});
    const resize=()=>{renderer.setSize(innerWidth,innerHeight,false);cam.camera.aspect=innerWidth/innerHeight;cam.camera.updateProjectionMatrix()};resize();addEventListener('resize',resize,{signal});
    const k=(c:string)=>this.keys.has(c)?1:0;
    const pos=(b:RAPIER.RigidBody)=>new THREE.Vector3().copy(b.translation() as THREE.Vector3);
    let last=performance.now(),acc=0,frames=0,since=last,ratio=Math.min(devicePixelRatio,2);
    renderer.setAnimationLoop(now=>{
      // turunkan resolusi bertahap bila HP tidak kuat
      frames++;if(now-since>3000){if(mobile&&this.running&&frames/(now-since)*1000<32&&ratio>1.1){ratio=Math.max(1.1,ratio-.25);renderer.setPixelRatio(ratio);resize()}frames=0;since=now}
      acc+=Math.min((now-last)/1000,.1);last=now;
      if(input.use){input.use=false;use=this.running}
      if(!this.running){acc=0;use=false;input.x=input.y=input.gas=0;input.brake=false}
      while(acc>=1/60){
        const dt=1/60;acc-=dt;
        const gas=k('KeyW')-k('KeyS')||(ride?input.gas:input.y),side=k('KeyA')-k('KeyD')||-input.x,brake=!!k('Space')||input.brake;
        if(input.reset){input.reset=false;if(ride){const p=ride.body.translation();ride.body.setTranslation({x:p.x,y:p.y+1,z:p.z},true);ride.body.setRotation({x:0,y:0,z:0,w:1},true);ride.body.setLinvel({x:0,y:0,z:0},true);ride.body.setAngvel({x:0,y:0,z:0},true)}}
        const near=vehicles.find(v=>pos(v.body).distanceTo(pos(player.body))<3.2);
        if(use){use=false;
          if(ride){if(Math.abs(ride.speed)<4){const out=new THREE.Vector3(2,.5,0).applyQuaternion(ride.group.quaternion).add(pos(ride.body));player.body.setTranslation(out,true);player.collider.setEnabled(true);player.group.visible=true;player.stand();ride=null}}
          else if(near){ride=near;player.collider.setEnabled(false);player.group.visible=near.kind==='Motor'}}
        vehicles.forEach(v=>v.drive(v===ride?gas:0,v===ride?side:0,v!==ride||brake,dt));
        if(!ride){const f=new THREE.Vector3(-Math.sin(cam.yaw),0,-Math.cos(cam.yaw)),r=new THREE.Vector3(-f.z,0,f.x);
          const move=f.multiplyScalar(gas).addScaledVector(r,-side);if(move.lengthSq()>1)move.normalize();
          player.update(move,!!(k('ShiftLeft')||k('ShiftRight'))||Math.hypot(input.x,input.y)>.95,brake,dt)}
        world.step();vehicles.forEach(v=>v.sync());if(ride?.kind==='Motor')player.sit(ride.group);
        const focus=ride?pos(ride.body):pos(player.body);
        if(ride){const fwd=new THREE.Vector3(0,0,1).applyQuaternion(ride.group.quaternion),want=Math.atan2(-fwd.x,-fwd.z),a=want-cam.yaw;if(Math.abs(ride.speed)>3)cam.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*dt*2}
        cam.update(world,focus,ride?8:5,ride?ride.body:player.body,dt);
        sun.position.copy(focus).add(new THREE.Vector3(30,60,20));sun.target.position.copy(focus);
        useHud.setState({speed:ride?Math.round(Math.abs(ride.speed)*3.6):0,mode:ride?ride.kind:'Jalan kaki',prompt:ride?'E: turun (pelankan dulu)':near?'E: naik '+near.kind.toLowerCase():''});
      }
      renderer.render(scene,cam.camera);
    });
    this.abort.signal.addEventListener('abort',()=>{renderer.setAnimationLoop(null);renderer.dispose();world.free()});
  }
  dispose(){this.dead=true;this.abort.abort()}
}
