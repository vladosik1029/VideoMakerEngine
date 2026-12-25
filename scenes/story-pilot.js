// Visual sampler only. Historical timeline: https://www.cl.cam.ac.uk/coffee/qsf/timeline.html
import { story } from '../engine/story.js';
import { C, FONT } from '../engine/theme.js';

export const meta = { name:'story-pilot', style:'story', w:1080, h:1920, fps:30,
  markers:[2, 6, 12, 16] };
export const fallback = { duration:18, markers:{ ad:8, resume:10 } };

function pot(g, t, ink, glass, coffee) {
  const shape = (path, fill, stroke, width=12) => {
    const p = new Path2D(path);
    if (fill) { g.fillStyle=fill; g.fill(p); }
    if (stroke) { g.lineWidth=width; g.strokeStyle=stroke; g.stroke(p); }
  };
  g.lineJoin='round'; g.lineCap='round';
  for (let i=0;i<3;i++) {
    const x=-130+i*84, phase=((t*55+i*35)%110)/110;
    g.globalAlpha=.6*Math.sin(Math.PI*phase);
    shape('M'+x+' '+(-208-40*phase)+' c-42 -32 40 -48 5 -75',null,ink,13);
  }
  g.globalAlpha=1;
  shape('M130 -130 H230 Q327 -130 294 -35 L260 69 Q248 113 184 110',null,ink,44);
  shape('M-159 -138 L-266 -169 L-176 -65 C-207 30 -294 153 -162 200 Q-20 224 127 200 C245 179 198 61 147 -64 L147 -138 Z',glass,ink);
  const h=12+25*Math.sin(t*1.6);
  shape('M-179 53 Q-80 '+h+' -9 46 T167 42 Q224 174 107 181 Q-30 200 -151 177 Q-218 163 -179 53',coffee);
  shape('M-164 -165 H151 V-105 H-164 Z M-89 -164 Q-88 -226 10 -191 L17 -164',ink);
  shape('M-134 -65 Q-155 -6 -165 17 M-174 80 L-179 111',null,'#ffffffaa',17);
  for(let i=0;i<5;i++) {
    g.fillStyle=i<2?ink:glass;
    g.fillRect(66, -22+i*38, i%2?25:47,8);
  }
}

export function setup(T) {
  const storyboard=['Архив','От первого лица','Пауза','Плакат','Развязка'].map((v,i)=>[v,[2,6,9,12,16][i]]);
  return { storyboard, ...story(T,(g,t,clock)=>{
    const mode=Math.min(2,Math.floor(clock/4)), u=clock-4*mode;
    const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
    function label(s,y,size,c,font=FONT,x=510) {
      g.font='800 '+size+'px '+font;g.textAlign='center';g.fillStyle=c;g.fillText(s,x,y,830);
    }
    function carafe(x,y,k,...colors) {
      g.save();g.translate(x,y);g.scale(k,k);pot(g,clock,...colors);g.restore();
    }
    if(mode===0) {
      const light='#a8f3da';
      const glow=g.createRadialGradient(510,800,0,510,800,950);
      glow.addColorStop(0,'#265454');glow.addColorStop(1,'#040a12');
      box(0,0,1080,1920,glow);
      label('CAM  01    /    КЕМБРИДЖ    /    1991',320,34,light,'monospace');
      for (const x of [115,905]) for(const y of [435,1160]) {
        box(x,y,x<500?72:-72,5,light);box(x,y,5,y<500?72:-72,light);
      }
      if(u%1<.72) box(160,490,22,22,C.orange);
      carafe(489,858,1+u*.077,light,'#508987','#0a1e23');
      for(let y=0;y<1920;y+=6) box(0,y,1080,2,'#0002');
      label('За этим кофейником',1310,69,C.white);
      label('следил весь мир.',1402,76,light);
    } else if(mode===1) {
      box(0,0,1080,1920,'#294caa');
      for(let i=0;i<1920;i+=32) for(let j=0;j<1080;j+=32) box(j,i,3,3,'#ffffff44');
      label('Ты в Кембридже.',330,77,C.white);
      label('На дворе 1991-й.',423,75,'#ffde72');
      box(122,560,816,682,'#0d1943');box(100,536,816,682,'#eee9df');
      box(113,549,790,78,'#14255f'); label('XCoffee',603,44,C.white,'monospace',254);
      label('×',604,55,C.white,FONT,855);
      box(124,646,768,482,'#30313b');
      carafe(492,937,.82,'#e6e5e3','#999ba2','#24232a');
      label('Trojan Room',1191,40,C.ink,'monospace');
      g.save();g.translate(845-48*u,1150-42*u);
      const arrow=new Path2D('M0 0 L0 105 L29 78 L53 127 L76 116 L53 68 L94 68 Z');
      g.lineWidth=10;g.strokeStyle=C.ink;g.stroke(arrow);g.fillStyle=C.white;g.fill(arrow);g.restore();
      label('Пойдёшь за кофе?',1390,75,C.white);
    } else {
      box(0,0,1080,1920,C.cream);
      const reveal=u>=4;
      label(reveal?'В 1993 ГОДУ':'И ВСЁ ЭТО',327,48,C.ink);
      label(reveal?'В СЕТИ':'РАДИ КОФЕ',448,132,C.ink);
      g.fillStyle=C.orange;g.beginPath();g.arc(505,874,346+18*Math.sin(u*2),0,2*Math.PI);g.fill();
      g.save();g.translate(492,915);g.rotate(-.16+.1*Math.sin(u*2));
      carafe(0,0,1.14,C.ink,'#ffd3ab','#662d1d');g.restore();
      label(reveal?'Так появилась':'Лень было идти',1343,73,C.ink);
      label(reveal?'первая веб-камера.':'к пустому кофейнику.',1430,74,C.pink);
    }
  }) };
}
