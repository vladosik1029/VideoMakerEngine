import * as T from '../node_modules/three/build/three.module.js'
import {story} from './story.js'
export function story3D(timeline,build,{width=1080,height=1920,drawAd,late=true,storyboard}={}){
const W=width,H=height
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:false})
r.setSize(W,H);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.22
const scene=new T.Scene(),eye=new T.PerspectiveCamera(33,W/H,.05,60),V=(...v)=>new T.Vector3(...v),PI=Math.PI,{sin,cos,sqrt,exp}=Math
function add(p,m,x=0,y=0,z=0){p.add(m);m.position.set(x,y,z);return m}
const group=(p,...args)=>add(p,new T.Group(),...args)
const mat=(color,roughness=.69,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide})
const ball=new T.SphereGeometry(1,32,22),cube=new T.BoxGeometry()
function mesh(p,geo,c,...pos){let m=add(p,new T.Mesh(geo,c.isMaterial?c:mat(c)),...pos);m.castShadow=m.receiveShadow=true;return m}
function oval(p,c,x,y,z,a,b,d){let m=mesh(p,ball,c,x,y,z);m.scale.set(a,b,d);return m}
function block(p,c,x,y,z,a,b,d){let m=mesh(p,cube,c,x,y,z);m.scale.set(a,b,d);return m}
function tube(p,c,points,width,tip=.02,n=20){
 let path=new T.CatmullRomCurve3(points.map(q=>V(...q))),geo=new T.TubeGeometry(path,n,1,9,false),v=geo.attributes.position
 for(let i=0;i<=n;i++){let u=i/n,k=typeof width==='function'?width(u):width*(tip+(1-tip)*sin(PI*u)**.52),o=path.getPointAt(u)
 for(let j=0;j<=9;j++){let l=i*10+j,a=V().fromBufferAttribute(v,l).sub(o).multiplyScalar(k).add(o);v.setXYZ(l,a.x,a.y,a.z)}}
 geo.computeVertexNormals();geo.computeBoundingSphere();return mesh(p,geo,c)}
function surface(p,c,fn,u=80,v=48){
 let geo=new T.PlaneGeometry(1,1,u,v),q=geo.attributes.position
 for(let j=0;j<=v;j++)for(let i=0;i<=u;i++)q.setXYZ(j*(u+1)+i,...fn((.5-i/u)*2*PI,j/v))
 geo.computeVertexNormals();return mesh(p,geo,c)}
function lathe(p,c,pts,x,y,z){return mesh(p,new T.LatheGeometry(pts.map(a=>new T.Vector2(...a)),64),c,x,y,z)}
function align(m,a,b){m.position.copy(a);m.scale.y=a.distanceTo(b);m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())}

const sun=add(scene,new T.DirectionalLight(0xffe1c0,2.13),-4,6,5)
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-5,right:5,bottom:-4,top:7,near:.1,far:22});sun.shadow.normalBias=.014;sun.shadow.bias=-.00039
const fill=add(scene,new T.HemisphereLight(0xfafaff,0xffd0c3,1.35))
const rim=add(scene,new T.DirectionalLight(0xffbf79,3.55),3,5,-4)
const look=(x,y,z,tx,ty,tz,fov=33)=>{eye.position.set(x,y,z);eye.lookAt(tx,ty,tz);eye.fov=fov;eye.updateProjectionMatrix()}
const paint=(g)=>{if(r.getContext().isContextLost())throw Error('WebGL context lost');r.render(scene,eye);g.drawImage(r.domElement,0,0,1080,1920)}
function texture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
const E=(t,a,b)=>{let x=Math.min(1,Math.max(0,(t-a)/(b-a)));return x*x*(3-2*x)}
const kit={T,scene,eye,add,group,mat,mesh,oval,block,tube,surface,lathe,align,V,PI,sin,cos,sqrt,exp,look,paint,texture,sun,fill,rim,E}
const draw=build(kit)
return {...story(timeline,draw,{late,drawAd}),storyboard,dispose(){r.dispose()}}
}
