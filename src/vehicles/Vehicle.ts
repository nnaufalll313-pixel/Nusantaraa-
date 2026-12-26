import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
export type Kind='Mobil'|'Motor';
export class Vehicle{
  body:RAPIER.RigidBody;collider:RAPIER.Collider;group=new THREE.Group();private vc:RAPIER.DynamicRayCastVehicleController;private wheels:THREE.Group[]=[];private steer=0;
  constructor(public kind:Kind,scene:THREE.Scene,world:RAPIER.World,x:number,z:number){
    const car=kind==='Mobil',w=car?.9:.3,l=car?2:1;
    this.body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x,1.2,z).setAngularDamping(car?.5:2));
    this.collider=world.createCollider(RAPIER.ColliderDesc.cuboid(w,.3,l).setMass(car?900:180),this.body);
    this.vc=world.createVehicleController(this.body);this.vc.indexUpAxis=1;this.vc.setIndexForwardAxis=2;
    const std=(c:number,metalness=0,roughness=.6,emissive=0)=>new THREE.MeshStandardMaterial({color:c,metalness,roughness,emissive});
    const paint=std(car?0xc4161c:0x1653b8,.55,.22),dark=std(0x14171b,.3,.5),glass=std(0x0e1a24,.9,.05),chrome=std(0xd8dde2,1,.2),lamp=std(0xfff6d8,0,.3,0x776a40),tail=std(0xff2222,0,.3,0x550000),tyre=std(0x101012,0,.9);
    const add=(to:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,px:number,py:number,pz:number)=>{const o=new THREE.Mesh(g,m);o.position.set(px,py,pz);o.castShadow=true;to.add(o);return o};
    const box=(a:number,b:number,c:number,m:THREE.Material,px:number,py:number,pz:number)=>add(this.group,new THREE.BoxGeometry(a,b,c),m,px,py,pz);
    const side=(pts:number[][],width:number,m:THREE.Material)=>{const s=new THREE.Shape();pts.forEach(([pz,py],i)=>i?s.lineTo(pz,py):s.moveTo(pz,py));
      const g=new THREE.ExtrudeGeometry(s,{depth:width-.16,bevelThickness:.08,bevelSize:.08,bevelSegments:4});g.translate(0,0,-(width-.16)/2);g.rotateY(-Math.PI/2);add(this.group,g,m,0,0,0)};
    if(car){
      side([[-2.05,-.25],[2.05,-.25],[2.1,.1],[1.8,.28],[.8,.4],[-1.5,.45],[-2.05,.3]],1.8,paint);
      side([[-1.45,.45],[.85,.42],[.2,.95],[-1,.98]],1.55,glass);side([[-1.05,.95],[.22,.93],[0,1.04],[-.85,1.06]],1.6,paint);
      for(const s of[-1,1]){box(.4,.14,.08,lamp,s*.6,.12,2.16);box(.4,.12,.08,tail,s*.6,.22,-2.15);box(.22,.12,.16,paint,s*.98,.52,.7)}
      box(1.7,.2,.14,dark,0,-.18,2.13);box(1.7,.2,.14,dark,0,-.18,-2.12);box(.6,.16,.02,std(0xf4f4f4),0,-.18,2.21);box(.6,.16,.02,std(0xf4f4f4),0,-.18,-2.2);
    }else{
      side([[-.75,.12],[-.2,0],[.35,-.02],[.6,.3],[.3,.42],[0,.2],[-.75,.3]],.34,paint);
      box(.26,.12,.75,dark,0,.34,-.35);box(.24,.24,.4,chrome,0,-.1,.05);box(.11,.11,.8,chrome,.2,-.2,-.45);
      box(.1,.85,.1,chrome,0,.22,.68).rotation.x=-.35;box(.75,.06,.06,dark,0,.66,.52);box(.24,.2,.2,paint,0,.52,.66);box(.14,.1,.04,lamp,0,.52,.78);box(.14,.08,.04,tail,0,.25,-.78);
    }
    const offs=car?w:.02;
    [[-offs,l*.7],[offs,l*.7],[-offs,-l*.7],[offs,-l*.7]].forEach(([wx,wz],i)=>{
      this.vc.addWheel({x:car?wx:wx*11,y:-.1,z:wz},{x:0,y:-1,z:0},{x:-1,y:0,z:0},.35,.36);
      this.vc.setWheelSuspensionStiffness(i,26);this.vc.setWheelFrictionSlip(i,car?2.2:1.8);
      const g=new THREE.Group(),spin=new THREE.Group();g.add(spin);
      add(spin,new THREE.TorusGeometry(.26,.1,14,28).rotateY(Math.PI/2),tyre,0,0,0).scale.x=car?1.5:.7;
      add(spin,new THREE.CylinderGeometry(.19,.19,car?.24:.07,24).rotateZ(Math.PI/2),chrome,0,0,0);
      for(let n=0;n<3;n++)add(spin,new THREE.BoxGeometry(car?.26:.09,.34,.05),dark,0,0,0).rotation.x=n*Math.PI/3;
      g.visible=car||i%2===0;this.group.add(g);this.wheels.push(g)});
    scene.add(this.group);
  }
  get speed(){return this.vc.currentVehicleSpeed()}
  drive(gas:number,turn:number,handbrake:boolean,dt:number){
    const car=this.kind==='Mobil',v=this.speed;
    const braking=handbrake||(gas<0&&v>1)||(gas>0&&v<-1);
    this.steer+=(turn*.55/(1+Math.abs(v)*.05)-this.steer)*Math.min(1,dt*8);
    const force=braking?0:gas*(car?1800:420)*(Math.abs(v)>(car?38:30)?0:1);
    for(let i=0;i<4;i++){this.vc.setWheelEngineForce(i,i>1?force:0);this.vc.setWheelBrake(i,braking?(car?28:6):gas?0:(car?3:.8));this.vc.setWheelSteering(i,i<2?this.steer:0)}
    if(gas||turn)this.body.wakeUp();
    this.vc.updateVehicle(dt,undefined,undefined,c=>c.handle!==this.collider.handle);
  }
  sync(){
    if(this.kind==='Motor'){const r=this.body.rotation(),e=new THREE.Euler().setFromQuaternion(new THREE.Quaternion(r.x,r.y,r.z,r.w),'YXZ');e.z=0;this.body.setRotation(new THREE.Quaternion().setFromEuler(e),false)}
    this.group.position.copy(this.body.translation() as THREE.Vector3);this.group.quaternion.copy(this.body.rotation() as THREE.Quaternion);
    this.wheels.forEach((g,i)=>{const p=this.vc.wheelChassisConnectionPointCs(i)!;g.position.set(this.kind==='Motor'?0:p.x,p.y-(this.vc.wheelSuspensionLength(i)??.35),p.z);g.rotation.y=i<2?this.steer:0;g.children[0].rotation.x=this.vc.wheelRotation(i)??0});
  }
}
