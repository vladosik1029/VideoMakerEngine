export function actor(K,parent,role){
const {T,group,mat,mesh,oval,block,tube,surface,lathe,align,V,PI,sin,cos,sqrt,exp,E}=K
const mom=role==='mom',friend=role==='friend'
const skin=mat(0xe9a07c),rose=mat(0xc67259),lip=mat(mom?0xb95250:0xac604c),hair=mat(mom?0x39212a:friend?0x7f4422:0x251d25,.52),lock=mat(0x512d2b,.54),ink=mat(0x281620),gold=mat(0xf6b858,.31,.43),dress=mat(mom?0xa73529:friend?0x233d57:0xe9eff5),trim=mat(0xf8bf80),white=mat(0xfff4e3)
let body=group(parent),head=group(body,0,2.95,0)
lathe(body,skin,[[.54,1.3],[.42,1.64],[.305,1.96],[.32,2.39]],0,0,0)
let blouse=lathe(body,dress,[[0,-.8],[.86,-.8],[.84,.3],[.96,1],[1.018,1.49],[.99,1.6],[.88,1.7],[.52,1.86],[.41,1.88],[.38,1.79]],0,0,0);blouse.scale.z=.63
if(mom)for(let d of [-1,1]){
 tube(body,trim,[[0,1.1,.607],[d*.25,1.52,.62],[d*.4,1.78,.31],[d*.38,1.87,0]],.021,1)
 for(let j=0;j<4;j++)tube(body,0x8c3028,[[d*(.43+.08*j),1.69,.42],[d*(.39+.08*j),1.32,.56-.041*j],[d*(.45+.06*j),.37,.46-.04*j]],.015)
}
for(let j=0;j<4;j++)oval(body,gold,0,1.01-.29*j,.609-.02*j,.047,.047,.022)
if(!mom){
 const navy=mat(0x19283e)
 for(let d of [-1,1]){
 const c=block(body,white,.218*d,1.615,.566,.328,.429,.117);c.rotation.z=d*.43;c.rotation.y=d*.39;c.rotation.x=-.44
 if(friend){tube(body,0x56372c,[[.75*d,1.68,-.4],[.81*d,1.74,0],[.73*d,1.34,.47],[.74*d,.45,.434],[.81*d,.23,-.27]],.079,1);block(body,0x9c5e28,d*.74,.97,.499,.16,.13,.062)}
 }
 oval(body,navy,0,1.39,.656,.134,.165,.082)
 lathe(body,navy,[[0,.03],[.154,.17],[.084,1.29]],0,0,.643).scale.z=.3
 if(friend)block(body,0x794725,0,.91,-.77,1.73,1.84,.59)
}
const ga=(x,y,a,b)=>exp(-((x/a)**2)-(y/b)**2)
function faceZ(x,y){return .806*sqrt(Math.max(0,1-(x/.79)**2-(y/1.055)**2))+.075*ga(x,y+.43,.39,.27)+.113*ga(x,y+.81,.32,.21)+.058*ga(Math.abs(x)-.39,y+.21,.205,.17)-.044*ga(Math.abs(x)-.284,y-.034,.19,.128)+.036*ga(x,y,.115,.35)}
surface(head,skin,(a,v)=>{let b=(v-.5)*PI,y=1.055*sin(b),x=.79*cos(b)*sin(a)*(1-(mom?.23:.117)*Math.max(0,-y));return [x,y,cos(a)>0?faceZ(x,y)*Math.min(1,cos(a)*8):.85*cos(b)*cos(a)]},128,90)
const eyes=[],brows=[]
for(let d of [-1,1]){
 oval(head,skin,.744*d,-.118,-.004,.126,.214,.122);oval(head,rose,.797*d,-.12,.069,.056,.125,.043)
 if(mom)oval(head,gold,.777*d,-.298,.066,.047,.047,.048)
 if(mom)oval(head,white,.78*d,-.381,.063,.055,.067,.055)
 let e=group(head,d*.297,.018,.718);e.rotation.y=d*.39;eyes.push(e)
 oval(e,white,0,0,0,.182,.087,.048)
 oval(e,0x704126,0,0,.044,.075,.079,.014)
 oval(e,ink,0,.003,.055,.044,.051,.009)
 oval(e,0xffffff,-.022,.031,.067,.017,.017,.005)
 tube(e,ink,[[-.17*d,-.015,.01],[-.103*d,.056,.048],[0,.081,.055],[.118*d,.058,.043],[.205*d,.031,.004]],.018)
 tube(e,rose,[[-.167*d,-.014,.011],[0,-.083,.024],[.177*d,.017,.012]],.009)
 let b=group(head,d*.297,.222,.706);b.rotation.y=d*.39;brows.push(b)
 tube(b,hair,[[-.181*d,-.037,.04],[-.08*d,.003,.042],[.045*d,.026,.032],[.154*d,.009,.001],[.228*d,-.041,-.028]],u=>.035*(1-u**2)*Math.min(1,12*u))
}
oval(head,skin,0,-.082,.785,.088,.22,.076).rotation.x=-.26
oval(head,skin,0,-.21,.843,.104,.076,.085)
for(let d of [-1,1]){oval(head,skin,d*.083,-.236,.807,.067,.054,.054);oval(head,0x9b5140,d*.073,-.264,.85,.026,.012,.013)}
const mouth=group(head,0,-.456,.8)
tube(mouth,lip,[[-.245,.054,-.074],[-.128,.014,-.015],[-.044,.021,.005],[0,.012,.01],[.044,.021,.005],[.128,.014,-.015],[.245,.054,-.074]],.028)
tube(mouth,mom?0xdf796a:0xc5795b,[[-.239,.049,-.074],[-.12,-.023,-.01],[0,-.05,0],[.12,-.023,-.01],[.239,.049,-.074]],.035)
tube(mouth,0x642e30,[[-.245,.055,-.07],[-.121,0,.014],[0,-.012,.03],[.121,0,.014],[.245,.055,-.07]],.012)
surface(head,hair,(a,v)=>{let b=(mom?-.72+1.23*Math.max(0,cos(a))**1.35:.08+.50*Math.max(0,cos(a))**.56)*(1-v)+v*PI/2;return [(mom?.87:.818)*cos(b)*sin(a),(mom?1.155:1.101)*sin(b),(mom?.939:.875)*cos(b)*cos(a)-.04]})
if(mom){oval(head,hair,.21,.949,-.43,.563,.454,.554)
for(let d of [-1,1]){
 for(let j=0;j<13;j++){let u=j/12
 tube(head,j%3?hair:lock,[[.15,.59+.48*u,.801-.39*u],[.15+d*.38,.55+.495*u,.71-.395*u],[d*(.696-.13*u),.345+.56*u,.501-.43*u],[d*(.821-.23*u),.123+.664*u,.151-.59*u],[d*.62,.235+.49*u,-.51],[.23,.89,-.64]],(.083+.022*sin(PI*u))*(1+.18*sin(16*u)))}
 tube(head,lock,[[d*.68,.48,.44],[d*.74,.172,.34],[d*.715,-.154,.315],[d*.77,-.32,.294],[d*.74,-.49,.292]],.027)
}
for(let i=0;i<11;i++){let a=2*PI*i/11;tube(head,i%3?hair:lock,[[.21,.89,-.1],[.21+.53*cos(a),1.005,-.43+.51*sin(a)],[.21+.41*cos(a+.4),1.29,-.43+.4*sin(a+.4)],[.21,1.39,-.43]],.09)}
}else{
 oval(head,hair,0,.751,-.1,.727,.383,.743)
 for(let j=0;j<21;j++){
 let x=(j-10)*.071,a=sin(j*3.721)
 tube(head,j%4?hair:mat(friend?0x92532a:0x36212b),[[x*.8+.09,1,-.28],[x*.85+.075,1.137-.61*x*x+.038*a,.212],[x,.907+.057*a-.42*x*x,.644-.54*x*x],[x-(friend?.047:.121),.49+.095*a+(friend?-.18:.21)*x,.798-.81*x*x]],u=>.146*(1-u**6)*(.9+.14*a))
 }
 for(let d of [-1,1])oval(head,hair,.734*d,.301,.019,.082,.278,.24)
}
const rig=group(body),cam=group(rig),steel=mat(0xbcc4c5,.32,.49),dark=mat(0x242739,.41,.26),lens=mat(0x122240,.2,.26)
function slab(w,h,z,d,c){let s=new T.Shape(),x=-w/2,y=-h/2,a=.085;s.moveTo(x+a,y);s.lineTo(-x-a,y);s.quadraticCurveTo(-x,y,-x,y+a);s.lineTo(-x,-y-a);s.quadraticCurveTo(-x,-y,-x-a,-y);s.lineTo(x+a,-y);s.quadraticCurveTo(x,-y,x,-y-a);s.lineTo(x,y+a);s.quadraticCurveTo(x,y,x+a,y);mesh(cam,new T.ExtrudeGeometry(s,{depth:d,bevelSegments:4,bevelSize:.014,bevelThickness:.014}),c,0,0,z)}
slab(1.43,.852,-.156,.309,steel);slab(1.439,.864,-.064,.024,dark);slab(1.414,.535,.154,.018,dark)
block(cam,dark,-.397,.342,.167,.305,.088,.035);block(cam,white,-.4,.344,.19,.261,.064,.018)
for(let i=0;i<5;i++)block(cam,steel,-.51+.055*i,.343,.201,.008,.063,.003)
oval(cam,dark,-.49,.429,0,.117,.037,.119);oval(cam,steel,-.49,.45,0,.096,.028,.09)
let barrel=group(cam,.117,-.049,.177),extend=group(barrel)
function ring(parent,rad,z,c,h){let m=mesh(parent,new T.CylinderGeometry(rad,rad,h,72),c,0,0,z);m.rotation.x=PI/2;return m}
ring(barrel,.36,.027,steel,.086);ring(barrel,.339,.067,dark,.082)
ring(extend,.305,.04,steel,.137);ring(extend,.288,.115,dark,.065);ring(extend,.257,.15,steel,.018);ring(extend,.243,.164,dark,.019);ring(extend,.183,.172,lens,.015)
oval(extend,0x15132a,0,0,.181,.14,.14,.031);oval(extend,0x5983b2,-.045,.04,.21,.041,.016,.005)
for(let i=0;i<60;i++){let a=i*PI/30;block(extend,0x65697a,.283*cos(a),.283*sin(a),.146,.008,.008,.013)}
const lamp=mat(0xf83118);oval(cam,lamp,.539,.299,.184,.032,.032,.019)
const arms=[]
function joint(c,a,b){let m=lathe(body,c,[[0,0],[a,0],[a*1.07,.24],[b,.93],[b,1],[0,1]],0,0,0);return m}
for(let d of [-1,1]){
 let hand=group(rig,.71*d,-.04,0)
 oval(hand,skin,.035*d,-.047,-.044,.162,.286,.232)
 for(let j=0;j<4;j++){
 if(d===-1&&j===0){
 const index=group(hand);index.name="index"
 tube(index,skin,[[-.093,.092,.03],[-.074,.34,.08],[.021,.504,.092],[.133,.562,.051],[.221,.563,.01]],.067,.87)
 oval(index,skin,.223,.56,.01,.062,.062,.061);oval(index,0xf6baa1,.222,.605,.022,.042,.016,.045);continue}
 let y=.158-.121*j,l=.208-.024*j
 tube(hand,skin,[[d*.126,y-.049,.015],[d*.091,y,.161],[d*.021,y+.011,.213],[-d*l*.46,y,.226],[-d*l,y-.019,.219]],.061,.83)
 oval(hand,skin,-d*l,y-.019,.219,.054,.052,.054);oval(hand,0xf6baa1,-d*(l-.026),y-.016,.264,.05,.033,.012)}
 let top=joint(dress,.206,.16),low=joint(mom?skin:dress,.157,.106),el=oval(body,mom?skin:dress,0,0,0,.151,.152,.151)
 oval(body,dress,d*.923,1.446,0,.214,.252,.209)
 let palm=group(body)
 oval(palm,skin,0,.111,0,.142,.197,.082)
 for(let j=0;j<4;j++){let x=(j-1.5)*.069,L=.38+.055*sin(j*1.35);tube(palm,skin,[[x,.19,0],[x*1.15,.317,.016],[x*1.42,L,.032],[x*1.47,L+.039,.065]],.038,.78);oval(palm,skin,x*1.47,L+.039,.065,.03,.03,.03)}
 tube(palm,skin,[[d*.076,.061,0],[d*.154,.144,.012],[d*.207,.216,.054]],.055,.79)
 arms.push({d,hand,top,low,el,palm})
}

const cavity=oval(mouth,0x4a1720,0,-.015,.009,.169,.049,.016)
const teeth=oval(mouth,white,0,-.009,.026,.117,.012,.007)
const getArm=d=>arms[d===-1?0:1]
function reach(d,wrist,rot=[0,0,0],pole=[.48*d,-1,.1],hide=false){
 const {hand,top,low,el,palm}=getArm(d)
 let s=V(.916*d,1.493,0),w=V(...wrist),mid=s.clone().lerp(w,.51),axis=w.clone().sub(s).normalize(),dir=V(...pole)
 dir.addScaledVector(axis,-dir.dot(axis)).normalize()
 mid.addScaledVector(dir,sqrt(Math.max(.022,1.12**2-.25*s.distanceToSquared(w))))
 align(top,s,mid);align(low,mid,w);el.position.copy(mid)
 palm.scale.setScalar(mom?1.09:1.26);palm.visible=!hide;palm.position.copy(w);palm.rotation.set(...rot)
}
function pose(t,{yaw=0,nod=0,tilt=0,gaze=0,smile=0,speak=0,brow=0,photo=false,shut=false}={}){
 let a=mom?1:friend?2:3,breathe=photo?0:sin(t*2.7+a),phase=(t+a*.756)%3.78,blink=photo?0:E(phase,.12,.19)-E(phase,.195,.32)
 head.rotation.set(nod+.015*breathe,yaw,tilt+.009*breathe)
 head.position.y=2.95+.014*breathe;head.scale.setScalar(mom?.915:.875)
 eyes.forEach((e,i)=>{e.scale.y=shut?.066:(1-.94*blink)*(1-.18*smile);for(let j of [1,2,3])e.children[j].position.x=(j===3?-.022:0)+gaze*.037})
 brows.forEach((b,i)=>{b.position.y=.217+.034*brow+.011*breathe*(i?1:.6);b.rotation.z=(i?-1:1)*brow*.096})
 mouth.scale.set((mom?.87:.76)+.19*smile-.074*speak,.8+.48*smile,1)
 mouth.children[1].position.y=-.087*speak;mouth.children[2].visible=speak<.13
 cavity.visible=speak>=.13;cavity.scale.y=.068*speak;cavity.position.y=-.034*speak;teeth.visible=speak>.46
 rig.visible=false
 for(let d of [-1,1])reach(d,[1.11*d,-.638,.2],[0,0,d*2.95])
}
function shoot(h,trigger){
 rig.visible=true
 rig.position.set(-.047-.07*h,1.27+1.59*h,1.38-.12*h+.12*sin(PI*h));rig.rotation.set(.19*(1-h),-.08*(1-h),.046*(1-h))
 extend.position.z=.011+.144*h;lamp.emissive.setHex(h>.8?0xff4433:0)
 rig.getObjectByName('index').position.y=-.018*trigger
 rig.updateMatrix()
 for(let {d,hand} of arms)reach(d,V(.033*d,-.193,-.02).add(hand.position).applyMatrix4(rig.matrix).toArray(),undefined,undefined,true)
}
return {body,head,cam,lamp,pose,reach,shoot}
}
