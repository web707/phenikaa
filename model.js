import * as T from 'three';

const V = (x,y,z) => new T.Vector3(x,y,z);
const material = (color, roughness=.85) => new T.MeshStandardMaterial({color,roughness});
const ivory = material(0xebe1ca);
const step = material(0x9b9b8e);
const stairTread = material(0x68716d);
const steel = material(0x5b6360,.61);
const rail = material(0xa4adab,.45);
const glass = material(0x53696d,.2);
const dark = material(0x343d3a);
const champagne = material(0xb29a66,.43);
const aisleMark = material(0xd8ab42);
const whiteLine = new T.MeshBasicMaterial({color:0xfaf0cf});
const redLine = new T.MeshBasicMaterial({color:0xc17252});
const unit = new T.BoxGeometry(1,1,1);

function box(parent, mat, x,y,z, w,h,d) {
  const mesh = new T.Mesh(unit, mat);
  mesh.position.set(x,y,z);
  mesh.scale.set(w,h,d);
  parent.add(mesh);
  return mesh;
}

class Batch {
  constructor() { this.items=[]; this.obj=new T.Object3D(); }
  box(x,y,z,w,h,d,angle=0) {
    this.obj.position.set(x,y,z); this.obj.rotation.set(0,angle,0); this.obj.scale.set(w,h,d);
    this.obj.updateMatrix(); this.items.push(this.obj.matrix.clone());
  }
  beam(a,b,width) {
    this.obj.position.copy(a).lerp(b,.5);
    this.obj.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());
    this.obj.scale.set(width,a.distanceTo(b),width);
    this.obj.updateMatrix(); this.items.push(this.obj.matrix.clone());
  }
  add(parent, mat, geometry=unit) {
    if (!this.items.length) return;
    const mesh=new T.InstancedMesh(geometry,mat,this.items.length);
    this.items.forEach((m,i)=>mesh.setMatrixAt(i,m));
    parent.add(mesh);
  }
}

function canvasTexture(width,height,paint) {
  const canvas = document.createElement('canvas');
  canvas.width=width; canvas.height=height;
  paint(canvas.getContext('2d'),width,height);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=8;
  return texture;
}

function wood() {
  let seed=441;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const texture=canvasTexture(2048,1024,(c,w,h)=>{
    for(let y=0;y<h;y+=8){
      for(let x=-Math.round(random()*220);x<w;){
        const len=105+random()*175, shade=random();
        c.fillStyle=`hsl(${33+shade*5} 64% ${58+shade*9}%)`;
        c.fillRect(x,y,len+1,8);
        c.fillStyle='#61351d1e'; c.fillRect(x,y,len,1); c.fillRect(x,y,1,8);
        for(let i=0;i<4;i++){
          c.fillStyle=i%2?'#fff0c92b':'#a460291e';
          c.fillRect(x+random()*len,y+random()*8,random()*70,.55);
        }
        x+=len;
      }
    }
  });
  texture.center.set(.5,.5);texture.rotation=Math.PI/2;
  return texture;
}

function sign(parent, text, x,y,z,w,h,angle=0,bg='#122d58') {
  const texture=canvasTexture(1024,160,(c,ww,hh)=>{
    c.fillStyle=bg;c.fillRect(0,0,ww,hh);
    c.fillStyle='#fff3dc'; c.textAlign='center';c.textBaseline='middle';
    c.font='bold 60px Segoe UI, sans-serif';c.fillText(text,ww/2,hh/2,ww*.94);
  });
  const face = new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));
  face.position.set(x,y,z);face.rotation.y=angle;parent.add(face);
}

function lines(parent,f) {
  const w=f.width,d=f.depth;
  const guide=new Batch(), red=new Batch();
  const horizontal=(b,x,z,n)=>b.box(x,.015,z,n,.008,.035);
  const vertical=(b,x,z,n)=>b.box(x,.015,z,.035,.008,n);
  for(const z of [-d*.435,d*.435]) horizontal(guide,0,z,w*.91);
  for(const x of [-w*.455,0,w*.455]) vertical(guide,x,0,d*.87);
  for(const x of [-w*.304,0,w*.304]) {
    for(const a of [-5.65,-4.9,4.9,5.65]) vertical(guide,x+a,0,d*.75);
    for(const z of [-.375,-.318,-.16,.16,.318,.375]) horizontal(guide,x,z*d,11.3);
  }
  const circle=(cx,cz,r,a,b)=>{
    for(let i=0;i<64;i++){
      const a1=a+(b-a)*i/64,a2=a+(b-a)*(i+1)/64;
      red.beam(V(cx+Math.cos(a1)*r,.016,cz+Math.sin(a1)*r),V(cx+Math.cos(a2)*r,.016,cz+Math.sin(a2)*r),.025);
    }
  };
  circle(0,0,2,0,Math.PI*2);
  circle(-w*.39,0,5.6,-Math.PI/2,Math.PI/2);
  circle(w*.39,0,5.6,Math.PI/2,Math.PI*1.5);
  guide.add(parent,whiteLine); red.add(parent,redLine);
}

function createMat(mat) {
  const g=new T.Group(), s=mat.size;
  g.position.set(mat.x,.026,mat.z);
  box(g,material(0x741f33),0,.022,0,s,.044,s);
  const tex=canvasTexture(1024,1024,(c,w,h)=>{
    c.fillStyle='#ea5775';c.fillRect(0,0,w,h);
    function octagon(inset,clr){
      const r=w/2-inset, k=r*(Math.SQRT2-1);
      const polygon=[[-k,-r],[k,-r],[r,-k],[r,k],[k,r],[-k,r],[-r,k],[-r,-k]];
      c.beginPath(); polygon.forEach(([x,y],i)=>i?c.lineTo(w/2+x,h/2+y):c.moveTo(w/2+x,h/2+y));
      c.closePath();c.fillStyle=clr;c.fill();
    }
    octagon(83,'#ffda49');octagon(141,'#1986ca');
    c.fillStyle='#ea5775';c.fillRect(407,407,210,210);
    for(let j=0;j<12;j++)for(let i=0;i<12;i++){
      c.fillStyle=(i*19+j*7)%5<2?'#07174509':'#ffe5aa0a';
      c.fillRect(i*w/12,j*h/12,w/12,h/12);
      c.strokeStyle='#39294a28';c.lineWidth=1.2;c.strokeRect(i*w/12,j*h/12,w/12,h/12);
    }
    c.fillStyle='#ffe08a';c.font='bold 43px Segoe UI';c.textAlign='center';
    c.fillText(String(mat.id),w/2,527);c.fillText(String(mat.id),w/2,h-23);
  });
  const face=new T.Mesh(new T.PlaneGeometry(s,s),new T.MeshStandardMaterial({map:tex,roughness:.88}));
  face.rotation.x=-Math.PI/2;face.position.y=.055;g.add(face);
  return g;
}

function railing(batch,cap,a,b,spacing=1.13) {
  cap.beam(a.clone().add(V(0,.94,0)),b.clone().add(V(0,.94,0)),.047);
  for(const y of [.22,.43,.65])batch.beam(a.clone().add(V(0,y,0)),b.clone().add(V(0,y,0)),.021);
  const segments=Math.max(1,Math.ceil(a.distanceTo(b)/spacing));
  for(let i=0;i<=segments;i++){
    const foot=a.clone().lerp(b,i/segments);
    batch.beam(foot,foot.clone().add(V(0,.94,0)),.031);
  }
}

function accessStair(parent,center,height,directions) {
  const stair=new T.Group();
  stair.name=directions.length===2?'Cầu thang hai vế':'Cầu thang một vế';
  stair.position.x=center;
  const edges=new Batch(), bodies=new Batch(), rails=new Batch(), caps=new Batch();
  const landing=1.57, depth=1.18, run=2.72, steps=8;
  bodies.box(0,height/2,.55,landing,height,depth);
  edges.box(0,height+.019,.55,landing+.04,.038,depth+.035);
  railing(rails,caps,V(-landing/2,height,1.12),V(landing/2,height,1.12));
  for(const dir of directions){
    const start=dir*landing/2;
    for(let i=0;i<steps;i++){
      const heightAtStep=height*(steps-i-1)/steps;
      const x=start+dir*(i+.5)*run/steps;
      if(heightAtStep>0)bodies.box(x,heightAtStep/2,.55,run/steps+.008,heightAtStep,depth);
      edges.box(x,heightAtStep+.019,.55,run/steps+.022,.038,depth+.043);
    }
    for(const z of [.025,1.12]){
      railing(rails,caps,V(start,height,z),V(start+dir*run,0,z),1.1);
    }
  }
  edges.add(stair,stairTread);bodies.add(stair,ivory);rails.add(stair,rail);caps.add(stair,champagne);
  parent.add(stair);
}

function guardDeck(parent,ranges,height,z) {
  const rails=new Batch(),caps=new Batch();
  ranges.forEach(([a,b])=>railing(rails,caps,V(a,height,z),V(b,height,z),1.46));
  rails.add(parent,rail);caps.add(parent,champagne);
}

function seat(batch,x,y,z) {
  batch.box(x,y+.095,z,.49,.112,.43);
  batch.box(x,y+.25,z-.18,.478,.32,.104);
}

function portalTexture() {
  return canvasTexture(192,160,(ctx,w,h)=>{
    const wash=ctx.createLinearGradient(0,0,0,h);
    for(const [stop,color] of [[0,'#f6fcfb'],[.5,'#e3f1dc'],[.7,'#c2d9a9'],[1,'#ecdfca']])wash.addColorStop(stop,color);
    ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
    for(let i=0;i<9;i++){
      ctx.fillStyle=i%2?'#adbf8e80':'#c9d9ad';
      ctx.beginPath();ctx.ellipse(i*24,87+(i%3)*6,19,14+(i%4)*3,0,0,Math.PI*2);ctx.fill();
    }
    ctx.fillStyle='#faf9e9';ctx.fillRect(0,119,w,11);
  });
}

function corridor(parent,light,x,z,width) {
  box(parent,ivory,x,2.73,z,width,1.08,.38);
  for(const side of [-1,1])box(parent,ivory,x+side*(width/2-.19),1.24,z-.78,.38,2.48,2.0);
  const outside=new T.Mesh(new T.PlaneGeometry(width-.68,2.4),light);
  outside.position.set(x,1.21,z-1.78);parent.add(outside);
  box(parent,material(0x508875),x,2.49,z+.2,.32,.103,.03);
}

function windowBay(parent,x,y,z,w,h) {
  box(parent,dark,x,y,z,w,h,.13);
  box(parent,glass,x,y,z+.071,w-.13,h-.13,.04);
  box(parent,material(0x97b2b7,.32),x,y-.08,z+.096,w-.19,h*.52,.025);
  for(const divider of [-.285,.285])box(parent,dark,x+w*divider,y,z+.119,.045,h,.031);
  for(const divider of [-.26,.31])box(parent,dark,x,y+h*divider,z+.117,w,.041,.035);
}

function standSideWall(parent,x,frontHeight,backHeight,depth) {
  const profile=new T.Shape();
  profile.moveTo(.08,0);profile.lineTo(.08,frontHeight);
  profile.lineTo(-depth,backHeight);profile.lineTo(-depth,0);profile.closePath();
  const wall=new T.Mesh(new T.ExtrudeGeometry(profile,{depth:.23,bevelEnabled:false}),ivory);
  wall.rotation.y=-Math.PI/2;
  wall.position.x=x+.115;
  parent.add(wall);
}

function grandstand(parent,floor,side,light) {
  const g=new T.Group(), tunnel=side===1, half=floor.width/2-3.6;
  const deck=1.3, stairsX=half*.70, portal=2.56;
  g.name=tunnel?'Khán đài chính có lối giữa':'Khán đài chính phía backdrop';
  g.position.z=side*(floor.depth/2+1.9);g.rotation.y=tunnel?Math.PI:0;
  parent.add(g);
  const steps=new Batch(), risers=new Batch(), seats=[new Batch(),new Batch()], markers=new Batch();
  const frontSections=tunnel?[[-half,-portal],[portal,half]]:[[-half,half]];
  frontSections.forEach(([a,b])=>box(g,ivory,(a+b)/2,deck/2,-.31,b-a,deck,.65));
  const frontRailBreaks=tunnel?
    [[-half,-stairsX-.79],[-stairsX+.79,-portal],[portal,stairsX-.79],[stairsX+.79,half]]:
    [[-half,-stairsX-.79],[-stairsX+.79,stairsX-.79],[stairsX+.79,half]];
  guardDeck(g,frontRailBreaks,deck,.03);
  accessStair(g,-stairsX,deck,tunnel?[-1,1]:[-1]);
  accessStair(g,stairsX,deck,tunnel?[-1,1]:[1]);
  if(tunnel){
    corridor(g,light,0,-.13,portal*2);
    guardDeck(g,[[-portal,portal]],2.56,-.18);
  }
  const aisleX=half*.58;
  for(let row=0;row<13;row++){
    const y=deck+row*.477,z=-.76-row*.69-(row>5?.58:0);
    const edge=half-row*.285, opening=tunnel&&row<4?portal:0;
    for(const [a,b] of opening?[[-edge,-opening],[opening,edge]]:[[-edge,edge]]){
      steps.box((a+b)/2,y/2,z,b-a,y,.695);
    }
    if(row===5){
      for(const [a,b] of [[-edge,-aisleX-.7],[-aisleX+.7,-.72],[.72,aisleX-.7],[aisleX+.7,edge]]){
        risers.box((a+b)/2,y+.12,z-.49,b-a,.24,.43);
      }
    }
    for(let n=-34;n<=34;n++){
      const x=n*.526;
      if(Math.abs(x)>edge-.27||Math.abs(x)<Math.max(.75,opening+.24)||Math.abs(Math.abs(x)-aisleX)<.68)continue;
      if(row!==6)seat(seats[[4,5,11,12].includes(row)?1:0],x,y,z);
    }
    for(const x of [-aisleX,0,aisleX]){
      if(x===0&&opening)continue;
      steps.box(x,y-.101,z+.32,1.25,.205,.356);
      markers.box(x-.42,y-.081,z+.501,.126,.043,.012);
    }
  }
  for(const signX of [-1,1]){
    standSideWall(g,signX*(half+.12),1.85,5.05,6.16);
    const x=signX*(half+3.39);
    corridor(g,light,x,-2.35,5.66);
    box(g,ivory,x,4.35,-2.93,5.7,.41,1.98);
    box(g,ivory,x,7.85,-2.4,5.7,1.22,1.13);
    box(g,ivory,x-signX*2.91,4.32,-2.48,.34,8.64,2.45);
    windowBay(g,x-signX*.69,5.74,-3.64,2.29,1.57);
    box(g,dark,x+signX*1.44,5.41,-3.48,.96,2.24,.12);
    guardDeck(g,[[x-2.82,x+2.82]],4.56,-1.97);
  }
  if(!tunnel){
    for(const x of [-5.01,5.01])sign(g,'Welcome to PHENIKAA',x,.72,.024,4.75,1.06,0,'#5f818b');
  }
  steps.add(g,step);risers.add(g,dark);markers.add(g,aisleMark);
  return {g,seats};
}

function sideStand(parent,floor,side) {
  const g=new T.Group(), half=floor.depth/2-1.02, deck=1.07, entry=half*.62;
  g.name=side===1?'Khán đài bên phải':'Khán đài bên trái';
  g.position.x=side*(floor.width/2+1.29);g.rotation.y=-side*Math.PI/2;
  parent.add(g);
  const steps=new Batch(),seats=[new Batch(),new Batch()];
  box(g,ivory,0,deck/2,-.36,half*2,deck,.73);
  for(const x of [-half,half])standSideWall(g,x,1.7,3.1,3.25);
  accessStair(g,-entry,deck,[-1,1]);
  accessStair(g,entry,deck,[-1,1]);
  guardDeck(g,[[-half,-entry-.79],[-entry+.79,entry-.79],[entry+.79,half]],deck,.03);
  box(g,ivory,0,2.24,-3.73,2*half,4.48,.44);
  box(g,ivory,0,4.45,-1.86,2*half+1.22,.36,4.33);
  box(g,ivory,0,6.51,-.02,2*half+1.58,3.78,.65);
  for(let window=-2;window<=2;window++)windowBay(g,window*(half*.38),6.53,.32,half*.293,1.69);
  const pipeMat=material(0x963a2b);
  box(g,pipeMat,0,4.15,-.85,2*half-.4,.071,.088);
  for(let i=-2;i<=2;i++){
    if(i<2)box(g,ivory,(i+.5)*half*.38,2.46,-3.06,.21,3.7,1.18);
  }
  for(let row=0;row<5;row++){
    const y=deck+row*.27,z=-.72-row*.59;
    steps.box(0,y/2,z,2*half-.5,y,.61);
    for(let n=-24;n<=24;n++){
      const x=n*.462;
      if(Math.abs(Math.abs(x)-entry)>.62)seat(seats[row>2?1:0],x,y,z);
    }
  }
  steps.add(g,step);
  return {g,seats};
}

function stands(parent,floor) {
  const light=new T.MeshBasicMaterial({map:portalTexture()});
  const blue=material(0x1746a8,.44),red=material(0xc42529,.43);
  for(const side of [-1,1]){
    for(const {g,seats:[blueSeats,redSeats]} of [grandstand(parent,floor,side,light),sideStand(parent,floor,side)]){
      blueSeats.add(g,blue);
      redSeats.add(g,red);
    }
  }
}

function delegateArea(parent,setup) {
  const area=new T.Group();
  area.name='Backdrop and six delegate tables';
  const {backdrop,tableRow}=setup;
  const navy=material(0x152c50), cloth=material(0x223c64), blue=material(0x334d70);
  const white=material(0xfaf5e6), gold=material(0xc79b5c);
  const centerY=.48+backdrop.height/2;
  box(area,navy,backdrop.x,centerY,backdrop.z,backdrop.width,backdrop.height,.14);
  for(const side of [-1,1]){
    box(area,navy,backdrop.x+side*(backdrop.width/2-.38),.25,backdrop.z,.105,.5,.12);
    box(area,gold,backdrop.x,centerY+side*(backdrop.height/2-.08),backdrop.z+.079,backdrop.width-.24,.028,.025);
  }
  sign(area,'ĐẠI HỌC PHENIKAA',backdrop.x,centerY,backdrop.z+.076,backdrop.width-.35,backdrop.height-.2,0,'#152c50');

  const {x,z,count,width,depth,gap}=tableRow;
  for(let i=0;i<count;i++){
    const table=new T.Group();
    table.name=`Bàn đại biểu ${i+1}`;
    table.position.set(x+(i-(count-1)/2)*(width+gap),0,z);
    box(table,blue,0,.754,0,width,.056,depth);
    box(table,cloth,0,.385,depth/2-.025,width-.028,.7,.05);
    box(table,gold,0,.704,depth/2,width-.04,.019,.012);
    for(const side of [-1,1]){
      box(table,cloth,side*(width/2-.041),.385,0,.052,.7,depth-.04);
      box(table,white,side*.44,.8,.01,.36,.045,.124).rotation.x=-.29;
      const chairZ=-depth/2-.26;
      box(table,navy,side*.44,.441,chairZ,.41,.067,.42);
      box(table,navy,side*.44,.688,chairZ-.182,.408,.452,.085);
      for(const leg of [-1,1]){
        box(table,steel,side*.44+leg*.148,.225,chairZ-.14,.024,.45,.024);
        box(table,steel,side*.44+leg*.148,.225,chairZ+.14,.024,.45,.024);
      }
    }
    area.add(table);
  }
  parent.add(area);
  return area;
}

function protectorOutline() {
  const outline=new T.Shape();
  outline.moveTo(-.42,-.12);
  outline.quadraticCurveTo(-.44,-.25,-.37,-.25);
  outline.lineTo(-.19,-.25);
  outline.quadraticCurveTo(-.11,-.25,-.075,-.32);
  outline.quadraticCurveTo(0,-.38,.075,-.32);
  outline.quadraticCurveTo(.11,-.25,.19,-.25);
  outline.lineTo(.37,-.25);
  outline.quadraticCurveTo(.45,-.25,.43,-.12);
  outline.lineTo(.42,.03);
  outline.quadraticCurveTo(.41,.11,.31,.11);
  outline.quadraticCurveTo(.14,.08,.16,.21);
  outline.quadraticCurveTo(.185,.36,.09,.36);
  outline.quadraticCurveTo(.042,.366,.05,.24);
  outline.quadraticCurveTo(.036,.177,0,.177);
  outline.quadraticCurveTo(-.036,.177,-.05,.24);
  outline.quadraticCurveTo(-.042,.366,-.09,.36);
  outline.quadraticCurveTo(-.185,.36,-.16,.21);
  outline.quadraticCurveTo(-.14,.08,-.31,.11);
  outline.quadraticCurveTo(-.41,.11,-.42,.03);
  outline.closePath();
  return outline;
}

function protectorSurface(color) {
  return canvasTexture(384,320,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,w,h);
    grad.addColorStop(0,color);grad.addColorStop(1,'#151827');
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    c.fillStyle=color;c.fillRect(w*.15,h*.13,w*.7,h*.91);
    c.fillStyle='#eee9db';c.fillRect(w*.28,0,w*.44,h*.27);
    for(const side of [1,-1]){
      const x=w*(.5+side*.19);
      for(let row=0;row<5;row++){
        for(let col=-1;col<=1;col++){
          c.fillStyle='#f3ede1cc';
          c.beginPath();c.arc(x+col*15+(row%2?4:0),h*.39+row*20,5.7,0,Math.PI*2);c.fill();
        }
      }
      for(let y=h*.52;y<h*.81;y+=h*.12){
        c.fillStyle='#222428';c.fillRect(w*(side===1?.83:.025),y,w*.145,12);
      }
    }
    for(let i=2;i<9;i++){
      c.strokeStyle='#ffffff34';c.beginPath();
      c.moveTo(w*.17,h*i/9);c.lineTo(w*.83,h*i/9);c.stroke();
    }
  });
}

function bodyProtectors(parent,x,color) {
  const outline=protectorOutline();
  const padding=new T.ExtrudeGeometry(outline,{depth:.034,bevelEnabled:true,bevelThickness:.008,bevelSize:.009,bevelSegments:2});
  const face=new T.ShapeGeometry(outline);
  const points=face.getAttribute('position'),uv=face.getAttribute('uv');
  for(let i=0;i<points.count;i++)uv.setXY(i,(points.getX(i)+.44)/.88,(points.getY(i)+.35)/.72);
  const fabric=new T.MeshStandardMaterial({map:protectorSurface(color),roughness:.82});
  for(let i=0;i<2;i++){
    const piece=new T.Group();
    piece.position.set(x+i*.06,.771+i*.057,(i-.5)*.085);
    piece.rotation.y=(i-.5)*.19;
    const trim=new T.Mesh(padding,dark);
    trim.rotation.x=-Math.PI/2;piece.add(trim);
    const cover=new T.Mesh(face,fabric);
    cover.rotation.x=-Math.PI/2;cover.position.y=.046;cover.scale.set(.96,.96,1);
    piece.add(cover);parent.add(piece);
  }
}

function roundedPlate(parent,mat,x,y,z,w,d,h,r) {
  const shape=new T.Shape(),a=w/2,b=d/2;
  shape.moveTo(-a+r,-b);shape.lineTo(a-r,-b);shape.quadraticCurveTo(a,-b,a,-b+r);
  shape.lineTo(a,b-r);shape.quadraticCurveTo(a,b,a-r,b);
  shape.lineTo(-a+r,b);shape.quadraticCurveTo(-a,b,-a,b-r);
  shape.lineTo(-a,-b+r);shape.quadraticCurveTo(-a,-b,-a+r,-b);
  const mesh=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}),mat);
  mesh.position.set(x,y,z);mesh.rotation.x=-Math.PI/2;parent.add(mesh);
}

function arenaEquipment(parent,items) {
  const station=new T.Group();station.name='Khu thiết bị Taekwondo';
  const blue=material(0x1d3851),steelLeg=material(0x535d62,.54);
  for(const item of items){
    const g=new T.Group(),{width:w,depth:d}=item;
    g.position.set(item.x,0,item.z);
    g.name=item.label;
    if(item.id==='protectors'){
      box(g,material(0xe5d7bf),0,.734,0,w,.059,d);
      for(const x of [-1,1])for(const z of [-1,1]){
        box(g,steelLeg,x*(w/2-.12),.35,z*(d/2-.11),.045,.70,.045);
      }
      box(g,blue,0,.71,d/2,w,.096,.028);
      box(g,blue,0,.59,d/2-.009,w-.06,.19,.022);
      box(g,blue,0,.781,0,.021,.035,d*.92);
      bodyProtectors(g,-.55,'#c82f40');bodyProtectors(g,.55,'#185ab8');
      sign(g,'GIÁP ĐỎ',-w/4,.58,d*.5+.004,.72,.145,0,'#a62738');
      sign(g,'GIÁP XANH',w/4,.58,d*.5+.004,.72,.145,0,'#17519c');
    }else{
      roundedPlate(g,material(0x17191d,.34),0,.003,0,w,d,.034,.038);
      const electrode=new T.MeshStandardMaterial({color:0xb9c3c7,metalness:.47,roughness:.43});
      for(const x of [-.29,.29])for(const z of [-.25,.26]){
        roundedPlate(g,electrode,w*x,.037,d*z,w*.21,d*.30,.002,.011);
      }
      const display=canvasTexture(192,100,(c,ww,hh)=>{
        c.fillStyle='#303f40';c.fillRect(0,0,ww,hh);
        c.fillStyle='#d5ecdd';c.font='bold 48px monospace';c.textAlign='center';c.fillText('0.0',ww/2,56);
        c.font='22px monospace';c.fillText('kg',ww/2,83);
      });
      const lcd=new T.Mesh(new T.PlaneGeometry(w*.32,d*.22),new T.MeshBasicMaterial({map:display}));
      lcd.position.set(0,.039,-d*.32);lcd.rotation.x=-Math.PI/2;g.add(lcd);
    }
    station.add(g);
  }
  parent.add(station);
}

function createRoof(w,d,height){
  const roof=new T.Group(), rib=new Batch(), lower=new Batch(), purlins=new Batch(), fittings=new Batch(), bulbs=new Batch(), pipes=new Batch();
  const rx=26.4,rz=24.8,drop=Math.min(w,d)*.178;
  const profile=(x,z)=>height-1.8-drop*(1-(1-(x/rx)**2)*(1-(z/rz)**2));
  const top=(i,j)=>V(i*3.3,profile(i*3.3,j*3.1),j*3.1);
  const bottom=(i,j)=>V((i+.5)*3.3,profile((i+.5)*3.3,(j+.5)*3.1)-1.32,(j+.5)*3.1);
  const liner=new T.BufferGeometry(), verts=[],ids=[];
  for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++) verts.push(...top(i,j).toArray());
  for(let i=0;i<16;i++)for(let j=0;j<16;j++){
    const a=i*17+j;ids.push(a,a+1,a+17,a+17,a+1,a+18);
  }
  liner.setAttribute('position',new T.Float32BufferAttribute(verts,3));liner.setIndex(ids);liner.computeVertexNormals();
  roof.add(new T.Mesh(liner,new T.MeshStandardMaterial({color:0xb8b2a3,roughness:.86,side:T.DoubleSide})));
  for(let i=-40;i<=40;i++){
    const x=i*.66;
    for(let j=-8;j<8;j++){
      purlins.beam(V(x,profile(x,j*3.1)-.07,j*3.1),
        V(x,profile(x,(j+1)*3.1)-.07,(j+1)*3.1),.058);
    }
  }
  for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
    if(i<8)rib.beam(top(i,j),top(i+1,j),.071);
    if(j<8)rib.beam(top(i,j),top(i,j+1),.071);
    if(i===8||j===8)continue;
    const b=bottom(i,j);
    for(const [di,dj] of [[0,0],[0,1],[1,0],[1,1]])rib.beam(b,top(i+di,j+dj),.058);
    if(i<7)lower.beam(b,bottom(i+1,j),.098);
    if(j<7)lower.beam(b,bottom(i,j+1),.098);
    if(i%2===0&&j%2===0) {
      fittings.box(b.x,b.y-.16,b.z,.13,.32,.13);
      fittings.box(b.x,b.y-.29,b.z,.73,.10,.73);
      bulbs.box(b.x,b.y-.398,b.z,.67,.12,.67);
    }
    if((i===-6||i===5)&&j<7){
      pipes.beam(b.clone().add(V(0,-.25,0)),bottom(i,j+1).add(V(0,-.25,0)),.08);
    }
  }
  const truss=material(0x353b37,.6);
  rib.add(roof,truss);lower.add(roof,truss);purlins.add(roof,material(0x807a6b,.69));
  fittings.add(roof,dark);pipes.add(roof,material(0x954039));
  bulbs.add(roof,new T.MeshBasicMaterial({color:0xfff5d1}));
  return roof;
}

export function buildInterior(data) {
  const room=new T.Group(), ceiling=createRoof(data.floor.width,data.shell.depth*.56,data.shell.height), floor=data.floor;
  room.add(ceiling);
  box(room,ivory,0,-.36,0,floor.width+13,.6,floor.depth+25);
  box(room,ivory,0,5.85,-floor.depth/2-11.4,floor.width+10,11.7,.65);
  box(room,ivory,0,5.85,floor.depth/2+11.4,floor.width+10,11.7,.65);
  box(room,ivory,-floor.width/2-5.8,5.7,0,.6,11.4,floor.depth+23);
  box(room,ivory,floor.width/2+5.8,5.7,0,.6,11.4,floor.depth+23);
  const boards = new T.Mesh(new T.PlaneGeometry(floor.width,floor.depth),new T.MeshStandardMaterial({map:wood(),roughness:.53}));
  boards.rotation.x=-Math.PI/2;room.add(boards);
  lines(room,floor);
  stands(room,floor);
  const delegates=data.delegates?delegateArea(room,data.delegates):new T.Group();
  arenaEquipment(room,data.equipment??[]);
  const mats=new T.Group();data.mats.forEach(mat=>mats.add(createMat(mat)));room.add(mats);
  return {room,ceiling,mats,delegates};
}

function curvedPanel(panels,profile,a0,a1,t0,t1,mat) {
  if(!panels.has(mat))panels.set(mat,{points:[],indices:[]});
  const {points,indices}=panels.get(mat);
  const offset=points.length/3,n=5,m=3;
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    points.push(...profile(a0+(a1-a0)*i/n,t0+(t1-t0)*j/m).toArray());
  }
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const a=offset+i*(m+1)+j;indices.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1);
  }
}

export function buildExterior(shell){
  const g=new T.Group(), bleachers=new Batch(), white=new Batch(), red=new Batch(), mullions=new Batch(), paving=new Batch();
  const rx=shell.width/2,rz=shell.depth/2;
  const domeColors=[0xd5d2bd,0xd6d5c5,0xcdcdbb,0xdddacd,0xd2d2c3,0xd8d8cb].map(color=>new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.87}));
  const substrate=new T.MeshStandardMaterial({color:0x9c9b8b,side:T.DoubleSide,roughness:.9});
  const point=(a,r,y)=>V(rx*r*Math.sin(a),y,rz*r*Math.cos(a));
  const offset=a=>.5+.5*Math.cos(a*8);
  const edge=a=>8.6+2.5*Math.pow(offset(a),1.65);
  const dome=(a,t)=>{
    return point(a,Math.cos(t*Math.PI*.5),edge(a)+(shell.height-edge(a))*Math.sin(t*Math.PI/2));
  };
  const belt=(a,t)=>point(a,1-.065*(1-t)**2,3.2+1.8*offset(a)+(edge(a)-3.2-1.8*offset(a))*t);
  const backing=(a,t)=>{const p=belt(a,t);p.x*=.96;p.z*=.96;return p;};
  const skirt=(a,t)=>point(a,.84+.101*t,3.2+1.8*offset(a)-.52*Math.sin(t*Math.PI/2));
  const glassWall=new T.MeshStandardMaterial({color:0x343b39,side:T.DoubleSide,roughness:.68});
  const collar=new T.MeshStandardMaterial({color:0xd4d1bd,side:T.DoubleSide,roughness:.85});
  const panels=new Map();
  const lower=(angle,t)=>dome(angle,t).add(V(0,-.08,0));
  for(let i=0;i<72;i++){
    const a=i/72*2*Math.PI,b=(i+1)/72*2*Math.PI;
    curvedPanel(panels,backing,a,b,0,1,glassWall);curvedPanel(panels,skirt,a,b,0,1,collar);
    for(let j=0;j<7;j++){
      curvedPanel(panels,lower,a,b,j/7,(j+1)/7,substrate);
      curvedPanel(panels,dome,a+.00065,b-.00065,j/7+.001,(j+1)/7-.001,domeColors[(i*13+j*17+i*j)%domeColors.length]);
    }
  }
  for(const [mat,{points,indices}] of panels){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    g.add(new T.Mesh(geometry,mat));
  }
  for(let i=0;i<238;i++){
    const a=i/238*2*Math.PI,b=(i+1)/238*2*Math.PI, batch=(Math.floor((a+.16)*5.8)%2===1||Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<.14)?red:white;
    for(let j=0;j<6;j++)batch.beam(belt(a,j/6),belt(a,(j+1)/6),.24);
    for(const t of [.04,.37,.68,.98])mullions.beam(backing(a,t),backing(b,t),.12);
  }
  for(let i=0;i<44;i++){
    const a=i/44*2*Math.PI, p=point(a,.86,0), y=3.45+1.5*offset(a);
    if(Math.abs(p.x)>9||p.z<0)bleachers.box(p.x,y/2,p.z,.75,y,.75,a);
  }
  const entranceZ=rz*.855;
  box(g,dark,0,2.45,entranceZ-1.1,15,4.9,.5);
  for(let i=-4;i<=4;i++)box(g,glass,i*1.54,2.35,entranceZ-.75,1.34,3.89,.14);
  for(let j=0;j<9;j++)bleachers.box(0,.13+j*.13,entranceZ+3.8-j*.48,16,.26+j*.26,.51);
  sign(g,'PHENIKAA UNIVERSITY',0,4.29,entranceZ-.57,10.3,.57);
  const colors=[0x3685aa,0x292a29,0xd45545,0xf0b83b,0x36845d];
  [[-4.5,9.3],[0,9.3],[4.5,9.3],[-2.26,7.12],[2.26,7.12]].forEach(([x,y],i)=>{
    const ring=new T.Mesh(new T.TorusGeometry(1.94,.165,10,48),material(colors[i],.46));
    ring.position.set(x,y,rz+.38);g.add(ring);
  });
  box(g,ivory,0,shell.height+.47,-2,1.58,.94,1.6);
  white.add(g,material(0xddd8c8));red.add(g,material(0xb73a2e));mullions.add(g,steel);bleachers.add(g,ivory);

  const slab=new T.Mesh(new T.PlaneGeometry(225,225),material(0x939b96));
  slab.rotation.x=-Math.PI/2;slab.position.y=-.07;g.add(slab);
  for(let x=-55;x<55;x+=2.2)paving.box(x,-.047,5,.013,.015,100);
  for(let z=-44;z<61;z+=1.2)paving.box(0,-.045,z,110,.013,.015);
  paving.add(g,material(0x7e8881));
  const hedgeMat=material(0x3d6949), trim=material(0x6b7770);
  for(const s of [-1,1]){
    box(g,trim,s*21,.28,rz*.84,19,.56,3.15);
    box(g,hedgeMat,s*21,.67,rz*.84,18.4,.53,2.8);
    for(let i=0;i<36;i++){
      const leaf=new T.Mesh(new T.IcosahedronGeometry(.62+(i%5)*.086,1),hedgeMat);
      leaf.position.set(s*(12.4+i*.48),.83+(i%4)*.1,rz*.84+Math.sin(i*15)*.71);g.add(leaf);
    }
    for(let i=0;i<5;i++){
      const x=s*(39+i*1.8),z=24-i*9;
      box(g,material(0x695d47),x,1.65,z,.35,3.3,.36);
      const tree=new T.Mesh(new T.IcosahedronGeometry(2.15+(i%3)*.5,2),material(i%2?0x406c4b:0x577846));
      tree.position.set(x,4.3+i%2,z);tree.scale.y=1.19;g.add(tree);
    }
  }
  return g;
}
