import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
export const BLOCK=40;
export function buildCity(scene:THREE.Scene,world:RAPIER.World){
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const mat=(c:number,map?:THREE.Texture)=>new THREE.MeshStandardMaterial({color:c,map,roughness:.85});
  const mesh=(g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;scene.add(o);return o};
  const solid=(x:number,y:number,z:number,w:number,h:number,d:number)=>world.createCollider(RAPIER.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z));
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material)=>{mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z);solid(x,y,z,w,h,d)};
  const canvasTex=(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d')!);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
  const noise=(base:string,n:number,rep:number,extra?:(c:CanvasRenderingContext2D)=>void)=>{const t=canvasTex(256,256,c=>{c.fillStyle=base;c.fillRect(0,0,256,256);for(let i=0;i<n;i++){c.fillStyle=rnd()<.5?'#0002':'#fff2';c.fillRect(rnd()*256,rnd()*256,2,2)}extra?.(c)});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=8;return t};
  const windows=canvasTex(256,256,c=>{c.fillStyle='#d9dde0';c.fillRect(0,0,256,256);for(let x=10;x<256;x+=50)for(let y=10;y<256;y+=42){const g=c.createLinearGradient(x,y,x+38,y+30);g.addColorStop(0,'#8fc0dc');g.addColorStop(1,'#1f3a4d');c.fillStyle=g;c.fillRect(x,y,38,30);c.fillStyle='#fff8';c.fillRect(x+18,y,2,30)}});
  const house=noise('#eeeae2',2500,1,c=>{c.fillStyle='#5d3a24';c.fillRect(104,120,48,136);c.fillStyle='#e8b54a';c.fillRect(140,188,6,6);for(const x of[24,172]){c.fillStyle='#6b442b';c.fillRect(x,130,60,66);c.fillStyle='#34566b';c.fillRect(x+6,136,22,54);c.fillRect(x+32,136,22,54)}c.fillStyle='#0003';c.fillRect(0,236,256,20)});
  const tiles=noise('#c8552f',600,3,c=>{c.strokeStyle='#0005';c.lineWidth=3;for(let y=0;y<256;y+=24){c.beginPath();c.moveTo(0,y);c.lineTo(256,y);c.stroke();for(let x=(y/24%2)*16;x<256;x+=32)c.strokeRect(x,y,2,24)}});
  const sign=(text:string,bg:string,x:number,z:number)=>{const t=canvasTex(512,128,c=>{c.fillStyle=bg;c.fillRect(0,0,512,128);c.fillStyle='#fff';c.font='bold 54px Arial';c.textAlign='center';c.fillText(text,256,82)});mesh(new THREE.PlaneGeometry(8,2),new THREE.MeshStandardMaterial({map:t,side:THREE.DoubleSide}),x,3.6,z)};
  mesh(new THREE.BoxGeometry(260,1,260),mat(0xffffff,noise('#628a48',9000,60)),0,-.5,0);solid(0,-.5,0,260,1,260);
  const asphalt=mat(0xffffff,noise('#45474b',7000,8)),line=mat(0xf4f4ee),walk=mat(0xffffff,noise('#b7b1a5',2000,10,c=>{c.strokeStyle='#0004';for(let i=0;i<256;i+=64){c.strokeRect(i,0,64,256);c.strokeRect(0,i,256,64)}}));
  for(let i=-2;i<=2;i++){const p=i*BLOCK;
    mesh(new THREE.BoxGeometry(10,.04,200),asphalt,p,.02,0);mesh(new THREE.BoxGeometry(200,.04,10),asphalt,0,.025,p);
    for(let k=-96;k<=96;k+=6){mesh(new THREE.BoxGeometry(.2,.02,3),line,p,.06,k);mesh(new THREE.BoxGeometry(3,.02,.2),line,k,.065,p)}}
  const roof=mat(0xffffff,tiles),wall=[0xf1e3c6,0x9fc6c0,0xf0b7a0,0xd7dde2].map(c=>mat(c,house)),glass=[0xbcd3e0,0xe0d3bc].map(c=>mat(c,windows));
  for(let gx=-2;gx<2;gx++)for(let gz=-2;gz<2;gz++){
    const cx=(gx+.5)*BLOCK,cz=(gz+.5)*BLOCK,city=gx>=0&&gz<0;
    mesh(new THREE.BoxGeometry(30,.1,30),walk,cx,.05,cz);
    for(const dx of[-8,8])for(const dz of[-8,8]){
      if(city){const h=14+rnd()*22;box(cx+dx,h/2,cz+dz,11,h,11,glass[rnd()*2|0])}
      else{const h=3.5+rnd()*2;box(cx+dx,h/2,cz+dz,9,h,9,wall[rnd()*4|0]);
        mesh(new THREE.ConeGeometry(7.4,2.6,4),roof,cx+dx,h+1.3,cz+dz).rotation.y=Math.PI/4}}
  }
  sign('WARUNG MADURA 24 JAM','#c62828',-28,-7.3);sign('WARUNG KOPI','#5d4037',12,32.7);sign('BENGKEL JAYA','#1565c0',-12,12.7);
  box(60,4,60,12,8,12,mat(0xf5f1e6));mesh(new THREE.SphereGeometry(5,24,12,0,Math.PI*2,0,Math.PI/2),mat(0x2e8b6f),60,8,60);box(68,7,54,2,14,2,mat(0xf5f1e6));
  const trunk=mat(0x7a5a3a),leaf=mat(0x2f7d3b);
  for(let i=-90;i<=90;i+=13)for(const s of[-6.5,6.5]){if(Math.abs(((i%BLOCK)+BLOCK)%BLOCK-BLOCK/2)>13)continue;box(s,2,i,.4,4,.4,trunk);mesh(new THREE.IcosahedronGeometry(1.5,3),leaf,s,4.6,i);for(const[a,b,d]of[[1,-.3,.4],[-.9,-.2,-.5],[.1,.9,0]])mesh(new THREE.IcosahedronGeometry(1,2),leaf,s+a,4.6+b,i+d)}
}
