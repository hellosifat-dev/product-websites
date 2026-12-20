// Paak's tabletop, drawn at twice the size of the original layout.
const cuts=[
 {title:'First Ferry',place:'Sadarghat',time:'05:40',bpm:96,seconds:20,color:'#ff571e',ink:'#191715',light:'#ffe7ae',story:'The first launch slips away from the steps. A low note rolls under the chords like a diesel engine. The little bells are the lights on the opposite bank.'},
 {title:'Tin Roof',place:'Dhanmondi',time:'14:10',bpm:120,seconds:16,color:'#d6e943',ink:'#132f23',light:'#f6f6d1',story:'It starts with two drops above the kitchen. By the time the kettle boils, the whole roof is playing sixteenth notes. Listen for the hats opening up at the end of each bar.'},
 {title:'Last Metro',place:'Agargaon',time:'21:55',bpm:80,seconds:24,color:'#9096fc',ink:'#201948',light:'#ffdbdf',story:'The doors close, the lights thin out and the carriage turns into a mirror. A slow electric piano phrase comes back twice, a little further away each time.'}
]
const tau=Math.PI*2
function painter(c,w,h=w,d=2){
 c.width=w*d;c.height=h*d
 const g=c.getContext('2d');g.scale(d,d)
 function paint(fill,stroke){if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.stroke()}}
 function box(x,y,a,b,r,f,s){g.beginPath();g.roundRect(x,y,a,b,r);paint(f,s)}
 function circle(x,y,r,f,s){g.beginPath();g.arc(x,y,r,0,tau);paint(f,s)}
 function path(str,f,s){const p=new Path2D(str);if(f){g.fillStyle=f;g.fill(p)}if(s){g.strokeStyle=s;g.stroke(p)}}
 function grad(x,y,u,v,...stops){const k=g.createLinearGradient(x,y,u,v);stops.forEach((s,i)=>k.addColorStop(i/(stops.length-1),s));return k}
 function words(t,x,y,size,col='#1d1511',face='bold '+size+'px Arial',align='center'){g.font=face;g.fillStyle=col;g.textAlign=align;g.fillText(t,x,y)}
 function shade(blur=0,dx=0,dy=0,color='#210b00a6'){g.shadowBlur=blur*d;g.shadowOffsetX=dx*d;g.shadowOffsetY=dy*d;g.shadowColor=color}
 function metal(x,y,r){return grad(x-r,y-r,x+r,y+r,'#565759','#dedcd2','#fffef8','#74726c','#c3bfb7','#5c5856','#18171a')}
 function cone(x,y,stops,offset=0){let k=g.createConicGradient(offset,x,y);stops.forEach((s,i)=>k.addColorStop(i/(stops.length-1),s));return k}
 function knob(x,y,r){
 shade(r*.24,r*.17,r*.39);circle(x,y,r+2,'#1a1512');shade()
 circle(x,y,r+1,metal(x,y,r));circle(x,y,r,'#262423')
 for(let i=0;i<100;i++){let a=i*tau/100;circle(x+Math.cos(a)*(r-1.5),y+Math.sin(a)*(r-1.5),.85,'#ddd9')}
 circle(x,y,r-3,'#484643')
 circle(x,y-1,r-4,cone(x,y,['#99958f','#fffef1','#c6c4c2','#93918d','#e1ded6','#fff','#aba8a5','#eae9de','#99958f']))
 circle(x,y-1,r-6,null,'#ffffff77')
 }
 return {g,box,circle,path,grad,words,shade,metal,cone,knob}
}
function drawDeck(c){
 const {g,box,circle,path,grad,words,shade,metal,cone,knob}=painter(c,800,654)
 box(0,0,800,654,36,grad(0,0,760,640,'#ffac6c','#ff571b','#ac2a08','#6b1506'))
 box(1,2,798,642,35,grad(0,0,70,650,'#ffbc87','#ff581a','#d63107','#9d2105'))
 box(3,3,793,633,33,grad(20,0,690,680,'#ff7839','#ff5817','#fe4d0f','#e53a05'),'#ff96634f')
 box(6,6,787,625,31,null,'#ffdcaf55')
 // Recessed platter with polished strobe ticks.
 shade(15,6,13);circle(319,311,297,'#181717');shade()
 circle(319,311,296,metal(319,311,296))
 circle(319,311,293,'#242323')
 for(let i=0;i<320;i++){
 g.save();g.translate(319,311);g.rotate(i*tau/320)
 box(-1.9,-292,3.7,5,1,'#cbc6ba');box(-1.4,-285,2.6,3,1,'#96948f');g.restore()
 }
 circle(319,311,281,'#060606','#b0aba5')
 for(const [x,y] of [[28,28],[770,28],[28,606],[771,605]]){
 circle(x,y,6,'#91220a');circle(x,y-1,5,metal(x,y,5));path('M'+(x-3)+' '+(y+1)+'l6 -2',null,'#202020')
 }
 // Bearing and arm cradle
 const x=691,y=123
 shade(10,4,8);circle(x,y,68,'#221714');shade()
 circle(x,y,66,metal(x,y,65));circle(x,y,63,'#171616')
 circle(x,y,57,'#373432','#66615c');circle(x,y,54,'#0b0b0a')
 for(let i=0;i<30;i++){let a=i*tau/30;circle(x+60*Math.sin(a),y+60*Math.cos(a),1.2,'#ddd')}
 box(651,247,74,33,11,metal(675,231,34),'#281b18')
 box(658,250,57,25,8,'#161517')
 knob(710,263,13)
 box(709,262,7,46,3,metal(712,276,6))
 box(706,294,13,27,5,'#242323')
 // A graduated pitch slider.
 box(743,367,10,123,5,'#b1300e','#ff7e45')
 box(744,369,7,119,3,'#32251d')
 for(let i=0;i<21;i++)box(758,371+i*5.7,i%5===0?14:7,1,0,'#3e200f')
 words('+',778,376,14);words('−',778,490,14);words('PITCH',750,355,10)
 words('PAAK',560,575,37,'#21160f','37px Anton')
 words('P–01   STEREO',560,592,10)
 knob(711,567,38)
 words('VOL',711,615,10)
 for(let i=0;i<=20;i++){g.save();g.translate(711,567);g.rotate((i-10)*.239);box(-.8,-47,1.6,i%5?4:7,0,'#43230f');g.restore()}
 knob(80,550,39)
 words('START / STOP',80,607,11)
 circle(126,517,6,'#752407');shade(5,0,0,'#fff');circle(126,516,3.7,'#ffe885');shade()
 box(153,573,84,27,5,'#732003')
 for(let i=0;i<2;i++){
 box(155+i*41,574,39,22,3,grad(0,574,0,596,'#6e6862','#252424','#100f0f'))
 words(i?'45':'33',174+i*41,590,13,'#fff9ed')
 }
}
function drawArm(c){
 const {g,box,circle,path,grad,knob,metal}=painter(c,214,600)
 g.translate(126,123)
 const steel=(x,w)=>grad(x,0,x+w,0,'#1a1717','#878685','#fbf8f1','#b4b0ac','#454447','#e2ddd6','#242324')
 box(-12,-108,24,193,4,steel(-12,24))
 box(-32,-108,64,64,7,steel(-32,64))
 for(let i=0;i<12;i++)box(-32,-103+i*4,64,1,0,'#15141488')
 box(-33,-63,66,14,2,'#1a1918')
 for(let i=0;i<15;i++)box(-29+i*4,-61,1,i%4?5:9,0,'#ece5db')
 const bend='M0 30V254 Q0 290 -17 313 L-55 366'
 g.lineJoin='round'
 for(const [w,col,dx] of [[20,'#1a1716',0],[17,'#888787',0],[13,'#cccac1',-1],[9,'#706f6c',2],[5,'#fffcf2',-4],[2,'#eeebe3',6]]){
 g.lineWidth=w;g.save();g.translate(dx,0);path(bend,null,col);g.restore()
 }
 box(-35,-28,70,61,10,steel(-35,70))
 knob(0,0,37);circle(0,0,26,'#1c1c1c');circle(0,0,22,'#393835');circle(0,0,19,metal(0,0,25))
 box(-14,38,28,44,4,steel(-14,28))
 box(-14,50,28,5,1,'#323131')
 g.translate(-52,359);g.rotate(.58)
 box(-13,-13,26,34,3,steel(-13,26))
 for(let i=0;i<5;i++)box(-13,-10+i*3,26,1,0,'#272524')
 box(-16,58,32,33,4,'#fa581b')
 box(-17,10,34,72,5,grad(-17,0,17,0,'#6c6b6a','#191717','#323130','#151414'),'#111')
 box(11,19,49,7,3,steel(11,49));box(49,17,18,11,5,'#171616')
 for(let i=0;i<3;i++)box(-11+i*8,23,5,32,2,'#080808')
 for(let x of [-9,9])circle(x,69,3.8,metal(x,69,4))
}
function vinyl(c){
 const {g,circle,cone}=painter(c,560,560,3)
 circle(280,280,280,'#090909')
 for(let i=0;i<470;i++){
 let r=278-i*.37,v=Math.floor(9+Math.random()*27+4*Math.sin(r*.5))
 if([263,219,169,118].some(t=>Math.abs(r-t)<2))v=7
 g.lineWidth=.45;circle(280,280,r,null,'rgb('+v+','+v+','+(v+1)+')')
 }
 for(let r of [279,272,268,264,221,217,171,167,120,116,103,98,95]){
 g.lineWidth=.8;circle(280,280,r,null,'#000');circle(280,280,r-1,null,'#ffffff29')
 }
 const k=g.createConicGradient(-.4,280,280)
 for(let i=0;i<2;i++)for(let [a,b] of [[0,0],[.09,.02],[.16,.15],[.18,.1],[.22,.32],[.25,.18],[.29,.12],[.38,0],[.63,0],[.73,.08],[.76,.028],[.88,0],[1,0]])k.addColorStop((i+a)/2,'rgba(229,226,216,'+b+')')
 circle(280,280,279,k)
}
function sleeve(c,i,title,label=false){
 const {g,box,circle,path,words}=painter(c,600,600,label?1:2)
 const {ink,color,light,place,time}=cuts[i]
 box(0,0,600,600,0,color)
 if(i===0){
 circle(352,310,147,light)
 for(let j=0;j<23;j++){
 let x=25*j,h=(Math.sin(j*5)+1.2)*25
 box(x,351-h,26,h+3,0,ink)
 if(j%4===0)box(x+14,303-h,2,49,0,ink)
 }
 for(let j=0;j<24;j++){
 g.lineWidth=3+j*.6;g.beginPath()
 for(let x=0;x<=600;x+=2)g.lineTo(x,352+j*13+Math.sin(x/49+j*.24)*(6+j*.62))
 g.strokeStyle=ink;g.stroke()
 }
 path('M117 365Q272 395 477 363L429 394L158 396Z M236 362Q244 329 275 328L343 328Q368 330 385 364Z M210 363L213 207L216 363Z M210 211Q163 299 208 343L117 328Z',ink)
 }else if(i===1){
 circle(293,358,200,light)
 for(let j=0;j<18;j++){g.save();g.translate(j*42-77,302+Math.sin(j*.5)*70);g.rotate(.42)
 box(-8,-69,16,124,8,ink);g.restore()}
 for(let j=0;j<12;j++){g.beginPath();g.ellipse(290,452,j*31+10,j*10+5,0,0,tau);g.lineWidth=6;g.strokeStyle=ink;g.stroke()}
 }else{
 circle(389,286,102,light)
 for(let j=0;j<12;j++){
 g.lineWidth=17;path('M-10 '+(563-j*25)+' Q300 '+(504-j*25)+' 389 350 T610 '+(242+j*23),null,ink)
 }}
 if(label){
 words('PAAK',300,171,118,ink,'118px Anton')
 words('STEREO     •     0'+(i+1),300,210,21,ink)
 }else{
 const name=title||cuts[i].title
 g.font='115px Anton';g.save();g.translate(28,135);g.scale(Math.min(1,540/g.measureText(name.toUpperCase()).width),1)
 words(name.toUpperCase(),0,0,115,ink,'115px Anton','left');g.restore()
 words('PAAK    /    0'+(i+1),30,34,18,ink,'bold 18px Arial','left')
 words(place.toUpperCase()+'    '+time,570,34,18,ink,'bold 18px Arial','right')
 box(20,536,560,44,0,light);words('DHAKA ON WAX     /     VOL. 01',35,565,19,ink,'bold 19px Arial','left')
 for(let j=0;j<32;j++)box(432+j*4,544,j%3?2:4,27,0,ink)
 }
 // Screen-print paper grain.
 const d=g.getImageData(0,0,c.width,c.height)
 for(let n=0;n<d.data.length;n+=4){let v=(Math.random()-.5)*32;for(let t=0;t<3;t++)d.data[n+t]+=v}
 g.putImageData(d,0,0)
}

