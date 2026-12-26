import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
export class ThirdPersonCamera{
  camera=new THREE.PerspectiveCamera(60,1,.1,500);yaw=Math.PI;pitch=.3;private look=new THREE.Vector3();
  update(world:RAPIER.World,target:THREE.Vector3,dist:number,skip:RAPIER.RigidBody,dt:number){
    this.look.lerp(target.clone().setY(target.y+1),Math.min(1,dt*15));
    const dir=new THREE.Vector3(Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch),Math.cos(this.yaw)*Math.cos(this.pitch));
    const hit=world.castRay(new RAPIER.Ray(this.look,dir),dist,true,undefined,undefined,undefined,skip);
    const d=hit?Math.max(.8,hit.timeOfImpact-.3):dist;
    this.camera.position.copy(this.look).addScaledVector(dir,d);this.camera.lookAt(this.look);
  }
}
