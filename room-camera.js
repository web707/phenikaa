import {Vector3,MathUtils} from 'three';

export function createRoomCameraLimit({floor,shell}) {
  const side=floor.width/2-.65;
  const end=floor.depth/2+8.85;
  const rake=1.34;
  const front=floor.depth/2-.12-rake*1.58;
  const roof=shell.height-5.15;
  const planes=[
    [new Vector3(1,0,0),side],[new Vector3(-1,0,0),side],
    [new Vector3(0,0,1),end],[new Vector3(0,0,-1),end],
    [new Vector3(0,-1,0),-1.06]
  ];
  // The rising end planes clear the seats and the roof planes follow the lower trusses.
  for(const z of [-1,1]){
    planes.push([new Vector3(0,-rake,z),front]);
    for(const x of [-1,1])planes.push([new Vector3(x*.075,1,z*.105),roof]);
  }
  const anchor=new Vector3(),direction=new Vector3();
  return (position,target,result)=>{
    // A look-at point may be on a wall or a mat. Start the boundary ray inside the room.
    anchor.set(
      MathUtils.clamp(target.x,-side+1.2,side-1.2),
      MathUtils.clamp(target.y,1.7,4.6),
      MathUtils.clamp(target.z,-floor.depth/2+.7,floor.depth/2-.7)
    );
    direction.subVectors(position,anchor);
    const distance=direction.length();
    if(distance<1e-6)return result.copy(anchor);
    direction.multiplyScalar(1/distance);
    let boundary=Infinity;
    for(const [normal,offset] of planes){
      const heading=normal.dot(direction);
      if(heading>1e-6)boundary=Math.min(boundary,(offset-normal.dot(anchor))/heading);
    }
    const easing=Math.min(1.15,boundary*.35);
    const softStart=boundary-easing;
    if(distance<=softStart)return result.copy(position);
    const easedDistance=boundary-easing*Math.exp(-(distance-softStart)/easing);
    return result.copy(anchor).addScaledVector(direction,easedDistance);
  };
}
