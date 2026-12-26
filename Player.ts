import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
export class Player{
  group=new THREE.Group();body:RAPIER.RigidBody;collider:RAPIER.Collider;private ctrl:RAPIER.KinematicCharacterController;private limbs:THREE.Group[]=[];private joints:THREE.Group[]=[];private vy=0;private phase=0;
  constructor(scene:THREE.Scene,world:RAPIER.World){
    this.body=world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(3,1,6));
    this.collider=world.createCollider(RAPIER.ColliderDesc.capsule(.5,.35),this.body);
    this.ctrl=world.createCharacterController(.02);this.ctrl.enableAutostep(.3,.2,true);this.ctrl.enableSnapToGround(.3);
    const mat=(c:number)=>new THREE.MeshStandardMaterial({color:c,roughness:.7});
    const skin=mat(0xc68d63),shirt=mat(0x1f6f8b),jeans=mat(0x2b3a55),shoe=mat(0x22201f),hair=mat(0x17110d),white=mat(0xf5f1ea),lip=mat(0x8a4b3c);
    const add=(to:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;to.add(o);return o};
    const cap=(r:number,h:number)=>new THREE.CapsuleGeometry(r,h,6,16),ball=(r:number)=>new THREE.SphereGeometry(r,24,18);
    add(this.group,cap(.19,.3),shirt,0,.3,0,1.15,1,.72);add(this.group,cap(.16,.08),jeans,0,.02,0,1.1,1,.75);
    add(this.group,cap(.065,.08),skin,0,.62,0);add(this.group,ball(.145),skin,0,.77,0,.95,1.12,1);
    add(this.group,new THREE.SphereGeometry(.156,24,14,0,Math.PI*2,0,1.55),hair,0,.8,-.012,1,1.1,1.05).rotation.x=-.3;
    for(const s of[-1,1]){add(this.group,ball(.022),white,s*.05,.79,.132,1.2,.8,.6);add(this.group,ball(.012),hair,s*.05,.79,.146);add(this.group,cap(.007,.035),hair,s*.052,.825,.137).rotation.z=Math.PI/2;add(this.group,ball(.035),skin,s*.14,.77,0,.5,1,.8)}
    add(this.group,ball(.022),skin,0,.75,.145,.8,1.2,1);add(this.group,cap(.008,.045),lip,0,.705,.13).rotation.z=Math.PI/2;
    const limb=(x:number,y:number,up:number,low:number,r:number,m1:THREE.Material,m2:THREE.Material,foot:boolean)=>{
      const a=new THREE.Group(),b=new THREE.Group();a.position.set(x,y,0);b.position.y=-up;
      add(a,cap(r,up-r),m1,0,-up/2,0);add(b,cap(r*.8,low-r),m2,0,-low/2,0);
      if(foot)add(b,cap(.065,.13),shoe,0,-low,.05,1,1,.8).rotation.x=Math.PI/2;else add(b,ball(.052),skin,0,-low-.02,0,.8,1.2,1);
      a.add(b);this.group.add(a);this.limbs.push(a);this.joints.push(b)};
    for(const s of[-1,1])limb(s*.11,-.02,.4,.38,.085,jeans,jeans,true);
    for(const s of[-1,1])limb(s*.285,.5,.29,.27,.062,shirt,skin,false);
    scene.add(this.group);
  }
  sit(v:THREE.Object3D){
    this.group.position.set(0,.45,-.28).applyQuaternion(v.quaternion).add(v.position);this.group.quaternion.copy(v.quaternion);
    this.limbs.forEach((l,i)=>{l.rotation.x=i<2?-1.35:-1;this.joints[i].rotation.x=i<2?1.35:-.3});
  }
  stand(){this.group.rotation.set(0,this.group.rotation.y,0)}
  update(move:THREE.Vector3,sprint:boolean,jump:boolean,dt:number){
    const speed=sprint?7.5:3.5,ground=this.ctrl.computedGrounded();
    this.vy=ground?(jump?5.5:-1):this.vy-14*dt;
    this.ctrl.computeColliderMovement(this.collider,{x:move.x*speed*dt,y:this.vy*dt,z:move.z*speed*dt});
    const d=this.ctrl.computedMovement(),p=this.body.translation();
    this.body.setNextKinematicTranslation({x:p.x+d.x,y:p.y+d.y,z:p.z+d.z});
    const moving=move.lengthSq()>0;
    if(moving){const t=Math.atan2(move.x,move.z),a=t-this.group.rotation.y;this.group.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*12)}
    this.phase+=dt*(moving?speed*2.2:2);
    const s=moving?Math.sin(this.phase)*(sprint?1:.6):Math.sin(this.phase)*.04;
    this.limbs.forEach((l,i)=>{const w=i===0||i===3?s:-s;l.rotation.x=w*(i<2?.8:.7);this.joints[i].rotation.x=i<2?Math.max(0,w)*1.1:moving?-(sprint?1.2:.35):-.08});
    this.group.position.copy(this.body.translation() as THREE.Vector3);
  }
}
