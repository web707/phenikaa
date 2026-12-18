import * as T from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {buildExterior,buildInterior} from './model.js';
import {createRoomCameraLimit} from './room-camera.js';

const $ = (selector) => document.querySelector(selector);
const viewButtons = [...document.querySelectorAll('[data-view]')];
const format = new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2});
const num = n => format.format(n);
const pair = (w,d) => `${num(w)} × ${num(d)} m`;
const v = values => new T.Vector3(...values);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const phoneLayout=matchMedia('(max-width:760px), (pointer:coarse) and (max-width:1000px) and (max-height:560px)');
const viewer=$('.viewer');
const fullButton=$('#full');
let previousScroll=0;

$('#reference').addEventListener('click',()=>$('#photos').showModal());

function updateExpandedButton(){
  const expanded=document.fullscreenElement===viewer||viewer.classList.contains('viewer-expanded');
  const label=expanded?'Thu nhỏ khung xem':'Mở rộng khung xem';
  fullButton.setAttribute('aria-pressed',String(expanded));
  fullButton.setAttribute('aria-label',label);
  fullButton.title=label;
  fullButton.textContent=expanded?'×':'⛶';
}

function setExpandedFallback(expanded){
  if(expanded)previousScroll=window.scrollY;
  viewer.classList.toggle('viewer-expanded',expanded);
  document.documentElement.classList.toggle('viewer-open',expanded);
  if(!expanded)window.scrollTo({top:previousScroll,behavior:'instant'});
  updateExpandedButton();
}

fullButton.addEventListener('click',async()=>{
  if(document.fullscreenElement===viewer){
    await document.exitFullscreen();return;
  }
  if(viewer.classList.contains('viewer-expanded')){
    setExpandedFallback(false);return;
  }
  if(document.fullscreenEnabled&&viewer.requestFullscreen){
    try{await viewer.requestFullscreen();return;}
    catch{ /* Use the page-sized viewer if the browser denies native fullscreen. */ }
  }
  setExpandedFallback(true);
});
document.addEventListener('fullscreenchange',updateExpandedButton);
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&viewer.classList.contains('viewer-expanded'))setExpandedFallback(false);
});

function revealViewer(){
  if(!phoneLayout.matches||document.fullscreenElement||viewer.classList.contains('viewer-expanded'))return;
  const box=viewer.getBoundingClientRect();
  const visibleHeight=window.visualViewport?.height??window.innerHeight;
  if(box.top<0||box.bottom>visibleHeight){
    viewer.scrollIntoView({block:'start',behavior:reducedMotion.matches?'instant':'smooth'});
  }
}

async function start() {
  const api = await fetch('./api/arena.json');
  if(!api.ok)throw new Error(`API HTTP ${api.status}`);
  const data = await api.json();
  const mount = $('#canvas');
  const renderer = new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.23;
  mount.append(renderer.domElement);

  const {room,ceiling,mats,delegates}=buildInterior(data);
  const exterior=buildExterior(data.shell);
  const scene=new T.Scene();
  const sky=new T.HemisphereLight(0xfff7e4,0xe3d8c3,2.12);
  const sun=new T.DirectionalLight(0xffeed6,2.1);
  sun.position.set(-24,43,29);
  const fill=new T.DirectionalLight(0xddeeff,.45);
  fill.position.set(15,11,-23);
  scene.add(room,exterior,sky,sun,fill);

  const camera=new T.PerspectiveCamera(52,1,.24,330);
  const orbitCamera=camera.clone();
  const controls=new OrbitControls(orbitCamera,renderer.domElement);
  const limitRoomPosition=createRoomCameraLimit(data);
  controls.enableDamping=true;
  controls.dampingFactor=.18;
  controls.zoomSpeed=.72;controls.rotateSpeed=.48;controls.panSpeed=.45;
  const title=$('#view-title');
  const stairView=$('#stair-view');
  const buttonSets=[];
  const pins=[];
  const viewPresets={
    arena:{title:'Toàn cảnh sân đấu',pos:[.35,10.3,21.3],target:[0,1,-2.6]},
    stands:{title:'Nhìn từ khán đài',pos:[-17.2,6.6,18.45],target:[2,1,-2]},
    top:{title:'Mặt bằng ba thảm',pos:[0,42.6,.43],target:[0,0,0]},
    outside:{title:'Mặt tiền nhà thi đấu',pos:[11.5,8.8,69],target:[0,7,4]}
  };
  const stairPresets={
    tunnel:{title:'Cầu thang và lối giữa',pos:[0,1.75,-8],target:[0,3.55,15]},
    backdrop:{title:'Cầu thang phía backdrop',pos:[0,1.75,8],target:[0,3.55,-15]},
    side:{title:'Hai cầu thang khán đài bên',pos:[1.2,1.75,0],target:[-23,3.6,0]}
  };
  let active='arena',selected=null,animation=null,width=0,height=0,pixelRatio=0;
  let dirty=true,snapFrame=true,previousTime=0;
  const desiredPosition=new T.Vector3(),displayTarget=new T.Vector3();
  const poseOffset=new T.Vector3(),safeTarget=new T.Vector3();

  function toggleHighlight(id){
    selected=id;
    for(const {id:itemId,elements} of buttonSets){
      for(const button of elements){
        button.classList.toggle('active',id===itemId);
        button.setAttribute('aria-pressed',String(id===itemId));
      }
    }
  }

  function resize(){
    const w=mount.clientWidth,h=mount.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(devicePixelRatio,1.5,Math.sqrt(1_720_000/(w*h)));
    if(ratio!==pixelRatio){renderer.setPixelRatio(ratio);pixelRatio=ratio;}
    if(w!==width||h!==height){renderer.setSize(w,h,false);width=w;height=h;}
    camera.aspect=width/height;
    const baseFov=active==='stairs'&&stairView.value!=='side'?65:55;
    const portraitFov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(35))/camera.aspect));
    camera.fov=active==='top'?46:phoneLayout.matches?
      Math.max(baseFov,Math.min(96,portraitFov)):camera.aspect<.95?72:baseFov;
    camera.updateProjectionMatrix();
    orbitCamera.aspect=camera.aspect;orbitCamera.fov=camera.fov;orbitCamera.updateProjectionMatrix();
    dirty=true;
  }

  function move(pos,target,animate=true){
    // Consume the remaining gesture momentum before placing the orbit at a preset.
    controls.enableDamping=false;
    controls.update();
    controls.enableDamping=true;
    if(!animate||reducedMotion.matches){
      controls.cursor.copy(target);
      orbitCamera.position.copy(pos);controls.target.copy(target);controls.update();
      animation=null;snapFrame=true;dirty=true;
      return;
    }
    const from=new T.Spherical().setFromVector3(camera.position.clone().sub(displayTarget));
    const to=new T.Spherical().setFromVector3(pos.clone().sub(target));
    const turn=T.MathUtils.euclideanModulo(to.theta-from.theta+Math.PI,Math.PI*2)-Math.PI;
    to.theta=from.theta+turn;
    animation={begin:performance.now(),from,to,target,look:displayTarget.clone()};
  }

  function currentPreset(){
    return active==='stairs'?stairPresets[stairView.value]:viewPresets[active];
  }

  function constrainPan(){
    if(active==='outside'||active==='stairs')return;
    const target=controls.target;
    const x=data.floor.width/2-3,z=data.floor.depth/2-1.7;
    safeTarget.set(T.MathUtils.clamp(target.x,-x,x),
      active==='top'?0:T.MathUtils.clamp(target.y,.24,5.6),
      T.MathUtils.clamp(target.z,-z,z));
    if(safeTarget.equals(target))return;
    orbitCamera.position.add(poseOffset.subVectors(safeTarget,target));
    target.copy(safeTarget);
  }

  function showView(key,animate=true){
    const group=view=>['outside','top','stairs'].includes(view)?view:'room';
    const outside=key==='outside', top=key==='top', stairs=key==='stairs';
    const changed=group(key)!==group(active);
    active=key;
    room.visible=!outside;exterior.visible=outside;
    ceiling.visible=key!=='top';
    scene.background=new T.Color(outside?0x9ebfd4:0xc5c3b6);
    scene.fog=outside?new T.Fog(0x9ebfd4,120,265):null;
    sun.intensity=outside?2.35:1.1;
    toggleHighlight(null);
    stairView.hidden=key!=='stairs';
    viewButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===key)));
    const preset=currentPreset();
    title.textContent=key==='top'&&!mats.visible?'Mặt bằng sân đấu':preset.title;
    resize();
    const pos=v(preset.pos), target=v(preset.target);
    if(top){
      const halfTan=Math.tan(T.MathUtils.degToRad(camera.fov/2));
      pos.y=Math.max(data.floor.depth*.57,data.floor.width*.56/camera.aspect)/halfTan;
    }
    if(outside&&camera.aspect<.95)pos.z=Math.max(pos.z,66/camera.aspect);
    const bearing=Math.atan2(pos.x-target.x,pos.z-target.z);
    controls.minPolarAngle=top ? .005 : .18;
    controls.maxPolarAngle=top ? .31 : outside ? Math.PI*.496 : Math.PI*.556;
    controls.minAzimuthAngle=stairs?bearing-.99:-Infinity;
    controls.maxAzimuthAngle=stairs?bearing+.99:Infinity;
    controls.minDistance=outside?32:top?Math.max(14,pos.y*.44):stairs?5:3.5;
    controls.maxDistance=outside?Math.max(159,pos.z*1.25):top?pos.y*1.9:stairs?35:41;
    controls.maxTargetRadius=outside?20:top?8:stairs?2.5:7.5;
    controls.enablePan=!stairs;
    move(pos,target,animate&&!changed);
  }

  function focusMat(mat){
    const jump=['outside','top','stairs'].includes(active);
    if(jump)showView('arena',false);
    $('#mats-toggle').checked=true;mats.visible=true;
    controls.minDistance=3.5;
    dirty=true;
    toggleHighlight(mat.id);
    title.textContent=`Góc nhìn thảm ${String(mat.id).padStart(2,'0')}`;
    move(v([mat.x-4.2,3.65,mat.z+9.6]),v([mat.x,.3,mat.z-1.25]),!jump);
    revealViewer();
  }

  function focusEquipment(item){
    const jump=['outside','top','stairs'].includes(active);
    if(jump)showView('arena',false);
    const table=item.id==='protectors';
    controls.minDistance=table?1.65:1.27;
    toggleHighlight(item.id);
    title.textContent=item.label;
    const position=table?[item.x+1.28,2.48,item.z+2.35]:[item.x+.5,1.51,item.z+1.06];
    move(v(position),v([item.x,table ? .77 : .24,item.z]),!jump);
    revealViewer();
  }

  function layoutPosition(element,item){
    element.style.left=`${50+100*item.x/data.floor.width}%`;
    element.style.top=`${50+100*item.z/data.floor.depth}%`;
  }

  $('#plan').style.aspectRatio=`${data.floor.width}/${data.floor.depth}`;
  for(const mat of data.mats){
    const id=String(mat.id).padStart(2,'0');
    const plan=document.createElement('button');
    plan.textContent=id;plan.setAttribute('aria-label',`Xem thảm ${id}`);
    layoutPosition(plan,mat);
    plan.style.width=`${100*mat.size/data.floor.width}%`;
    plan.style.height=`${100*mat.size/data.floor.depth}%`;
    $('#plan').append(plan);
    const row=document.createElement('button');
    const numTag=document.createElement('b'), size=document.createElement('small');
    numTag.textContent=id;size.textContent=pair(mat.size,mat.size);
    row.append(numTag,`Thảm ${id}`,size);
    $('#mat-list').append(row);
    const pin=document.createElement('button');
    pin.className='pin';pin.textContent=id;pin.setAttribute('aria-label',`Xem thảm ${id}`);
    $('#labels').append(pin);
    const elements=[plan,row,pin];
    elements.forEach(b=>b.addEventListener('click',()=>focusMat(mat)));
    buttonSets.push({id:mat.id,elements});
    pins.push({pin,point:v([mat.x,.46,mat.z]),mat:true});
  }
  const equipment=data.equipment??[];
  $('#equipment').hidden=equipment.length===0;
  for(const item of equipment){
    const table=item.id==='protectors',short=table?'Giáp':'Cân';
    const plan=document.createElement('button');
    plan.className='equipment-marker';plan.textContent=short;
    plan.setAttribute('aria-label',`Xem ${item.label.toLowerCase()}`);
    layoutPosition(plan,item);$('#plan').append(plan);
    const row=document.createElement('button'), icon=document.createElement('span');
    icon.className=table?'protectors-swatch':'scale-swatch';icon.setAttribute('aria-hidden','true');
    row.append(icon,item.label);$('#equipment-list').append(row);
    const pin=document.createElement('button');
    pin.className='pin equipment-pin';pin.textContent=short;
    pin.setAttribute('aria-label',`Xem ${item.label.toLowerCase()}`);
    $('#labels').append(pin);
    const elements=[plan,row,pin];
    elements.forEach(button=>button.addEventListener('click',()=>focusEquipment(item)));
    buttonSets.push({id:item.id,elements});
    pins.push({pin,point:v([item.x,table?1.16:.38,item.z]),mat:false});
  }
  for(const [name,value] of [
    ['Sân gỗ',pair(data.floor.width,data.floor.depth)],
    ['Vỏ nhà',pair(data.shell.width,data.shell.depth)],
    ['Cao đến đỉnh mái',`${num(data.shell.height)} m`]
  ]){
    const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=name;dd.textContent=value;row.append(dt,dd);$('#stats').append(row);
  }

  $('#mats-toggle').addEventListener('change',event=>{
    mats.visible=event.target.checked;
    dirty=true;
    if(!mats.visible){
      pins.forEach(({pin,mat})=>{if(mat)pin.hidden=true;});
      if(typeof selected!=='string'){
        toggleHighlight(null);
        title.textContent=active==='top'?'Mặt bằng sân đấu':currentPreset().title;
      }
    }else if(active==='top'){
      title.textContent=viewPresets.top.title;
    }
  });
  $('#delegates-toggle').addEventListener('change',event=>{
    delegates.visible=event.target.checked;
    dirty=true;
  });
  stairView.addEventListener('change',()=>showView('stairs',false));
  $('#reset').addEventListener('click',()=>showView(active,false));
  viewButtons.forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
  controls.addEventListener('start',()=>{animation=null;});
  controls.addEventListener('change',()=>{dirty=true;});
  const observer=new ResizeObserver(()=>{
    resize();
    if(active==='top'&&!animation&&selected===null)showView('top',false);
  });
  observer.observe(mount);
  const initialView=new URLSearchParams(location.search).get('goc')==='cau-thang'?'stairs':'arena';
  showView(initialView,false);
  const screen=new T.Vector3(), local=new T.Vector3();
  renderer.setAnimationLoop(time=>{
    const elapsed=previousTime?Math.min(.07,(time-previousTime)/1000):1/60;
    previousTime=time;
    if(animation){
      const raw=Math.min(1,Math.max(0,(time-animation.begin)/550));
      const progress=raw*raw*(3-2*raw);
      const blend=(a,b)=>T.MathUtils.lerp(a,b,progress);
      poseOffset.setFromSphericalCoords(blend(animation.from.radius,animation.to.radius),
        blend(animation.from.phi,animation.to.phi),blend(animation.from.theta,animation.to.theta));
      controls.target.lerpVectors(animation.look,animation.target,progress);
      controls.cursor.copy(controls.target);
      orbitCamera.position.copy(controls.target).add(poseOffset);
      dirty=true;
      if(raw===1)animation=null;
    }
    controls.update(elapsed);
    constrainPan();
    if(active==='top'||active==='outside')desiredPosition.copy(orbitCamera.position);
    else limitRoomPosition(orbitCamera.position,controls.target,desiredPosition);
    const moving=camera.position.distanceToSquared(desiredPosition)>1e-6||
      displayTarget.distanceToSquared(controls.target)>1e-6;
    if(!dirty&&!moving)return;
    const weight=snapFrame||!moving||reducedMotion.matches?1:1-Math.exp(-elapsed*27);
    camera.position.lerp(desiredPosition,weight);
    displayTarget.lerp(controls.target,weight);
    camera.lookAt(displayTarget);
    snapFrame=false;dirty=false;
    renderer.render(scene,camera);
    for(const {pin,point,mat} of pins){
      screen.copy(point).project(camera);
      local.copy(point).applyMatrix4(camera.matrixWorldInverse);
      const x=(screen.x*.5+.5)*width,y=(.5-screen.y*.5)*height;
      const atPlanEdge=active==='top'&&!mat;
      const labelY=atPlanEdge?Math.min(y,height-83):y;
      pin.hidden=active==='stairs'||!room.visible||typeof selected==='string'||
        (mat&&!mats.visible)||local.z>=0||x<25||x>width-25||y<50||y>height-(atPlanEdge?16:56);
      if(!pin.hidden)pin.style.transform=`translate3d(${x}px,${labelY}px,0) translate(-50%,-50%)`;
    }
  });
  $('#loading').hidden=true;
}

start().catch(error=>{
  console.error(error);
  $('#loading').textContent='Không khởi động được mô hình. Hãy mở bằng open-web.cmd và dùng trình duyệt có WebGL.';
});
