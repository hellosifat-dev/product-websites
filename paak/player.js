const $=s=>document.querySelector(s),all=s=>document.querySelectorAll(s)
const audio=$('audio'),rig=$('.rig'),stage=$('.stage'),disc=$('.disc'),arm=$('#arm')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const mobile=matchMedia('(max-width:960px)')
let index=0,spin=0,angle=-2.5,speed=1,art=0,drag=null,scrollProgress=0
let frame=0,last=0,opening=0,seen=true
const clamp=x=>Math.max(0,Math.min(x,1)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const clock=t=>'0:'+String(Math.floor(t)).padStart(2,'0')
const playIcon='M6 3L21 12L6 21Z',pauseIcon='M5 4H10V20H5ZM14 4H19V20H14Z'
const img=cuts.map(()=>document.createElement('canvas'))
function copyArt(c,i){
 c.width=c.height=200
 c.getContext('2d').drawImage(img[i],0,0,200,200)
}
let pitch=1
const fader=$('#pitch'),volume=$('#volume')
fader.oninput=()=>{
 pitch=1+Number(fader.value)/100
 audio.playbackRate=speed*pitch
 $('#slider').style.top=(65.5-Number(fader.value)*.86)+'%'
 fader.setAttribute('aria-valuetext',fader.value+' percent')
}
fader.ondblclick=()=>{fader.value=0;fader.oninput()}
function mute(value){
 audio.muted=value
 $('.sound span').textContent=value?'Sound off':'Sound on'
 $('.sound').setAttribute('aria-pressed',value)
}
volume.oninput=()=>{
 audio.volume=volume.value/100
 mute(!audio.volume)
 $('#dial').style.transform='rotate('+(volume.value-50)*2.72+'deg)'
}
volume.oninput()
function display(){
 const t=cuts[index],on=!audio.paused
 $('.now strong').textContent=$('.mini a').textContent=$('.closeup h2').textContent=t.title
 $('.now small').textContent=t.place+' · '+t.time
 $('.closeup span').textContent='0'+(index+1)+' / 03     —     '+t.place+' · '+t.time
 $('.closeup p').textContent=t.story
 $('#duration').textContent=clock(t.seconds)
 $('.listen').textContent=on?'Pause track':'Play track'
 document.body.classList.toggle('playing',on)
 all('.play').forEach(b=>{b.setAttribute('aria-label',on?'Pause':'Play');b.querySelector('path').setAttribute('d',on?pauseIcon:playIcon)})
 all('.shelf button').forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
 $('.mini').classList.toggle('show',scrollProgress>.95&&(on||audio.currentTime>0))
 wake()
}
function load(i){
 index=(i+3)%3
 audio.src='sound/'+index+'.mp3'
 audio.preservesPitch=false;audio.playbackRate=speed*pitch
 copyArt($('#small'),index);copyArt($('#thumb'),index);sleeve($('#label'),index,'',true)
 spin=0
 display();progress()
}
async function play(){
 try{audio.playbackRate=speed*pitch;await audio.play()}catch(e){if(e.name!=='AbortError')$('.now small').textContent='Tap to retry'}
}
function toggle(){audio.paused?play():audio.pause()}
function choose(i){let wasOn=!audio.paused;load(i);if(wasOn)play()}
all('.play,#power,.listen').forEach(b=>b.onclick=toggle)
all('[data-next]').forEach(b=>b.onclick=()=>choose(index+1))
all('[data-prev]').forEach(b=>b.onclick=()=>choose(index-1))
audio.onplay=audio.onpause=display
audio.onended=()=>{load(index+1);play()}
$('.sound').onclick=()=>{
 if(audio.volume===0){volume.value=80;volume.oninput()}else mute(!audio.muted)
}
all('#speed,#rpm').forEach(b=>b.onclick=()=>{
 speed=speed===1?1.35:1
 audio.preservesPitch=false;audio.playbackRate=speed*pitch
 $('#rpm').textContent=speed===1?'33⅓ RPM':'45 RPM'
 $('#speed').style.background='radial-gradient(circle at '+(speed===1?25:75)+'% 20%,#ffdf71 2%,transparent 9%)'
})
const seek=$('.seek input'),wave=$('#wave')
// Amplitude envelope of each stereo master.
const bars=[[86,42,21,20,26,75,47,67,37,63,47,72,37,22,19,24,55,41,60,37,56,71,83,42,22,14,21,70,47,74,39,58,39,100,56,22,22,27,88,60,85,49,63,78,86,43,23,20,26,75,48,67,38,62,47,73,37,22,20,25,54,42,60,36,57,70,83,42,23,14,22,70,47,74,37,58,39,100,56,23,23,27,89,60,84,49,63,78],[94,38,77,59,56,77,15,65,69,58,35,100,42,80,59,55,80,26,63,82,56,78,100,46,74,53,55,67,30,61,77,55,34,92,40,78,54,60,72,29,63,81,52,80,94,39,76,59,56,77,14,65,69,58,35,100,42,80,58,54,80,26,63,81,57,79,100,47,73,53,54,67,30,61,77,55,34,93,40,78,54,59,72,29,63,83,54,80],[93,46,22,14,96,43,36,74,62,34,22,87,42,22,15,89,47,28,61,70,34,68,100,44,23,16,80,44,38,64,64,33,21,96,41,23,17,80,45,37,69,56,28,61,93,45,22,14,97,43,36,74,63,35,22,87,42,23,15,88,47,28,61,68,33,68,100,44,24,15,80,44,39,64,62,35,22,96,41,24,18,80,44,37,69,55,28,61]]
function progress(){
 const t=audio.currentTime,f=t/cuts[index].seconds
 $('#elapsed').textContent=clock(t)
 seek.value=f*1000;seek.setAttribute('aria-valuetext',clock(t))
 const g=wave.getContext('2d')
 g.clearRect(0,0,704,88)
 for(let i=0;i<88;i++){
 const v=bars[index][i]/100
 g.fillStyle=i/88<f?'#ed4813':'#191815'
 g.fillRect(i*8,44-v*35,4,v*70)
 }
}
wave.width=704;wave.height=88
audio.ontimeupdate=progress
function seekTo(f){audio.currentTime=clamp(f)*cuts[index].seconds;progress();wake()}
seek.oninput=()=>seekTo(seek.value/1000)
disc.onpointerdown=e=>{
 drag={x:e.clientX,y:e.clientY,t:audio.currentTime,spin,moved:false}
 disc.setPointerCapture(e.pointerId)
}
disc.onpointermove=e=>{
 if(!drag)return
 const dx=e.clientX-drag.x
 if(!drag.moved&&Math.abs(dx)<6)return
 drag.moved=true;spin=drag.spin+dx*1.7
 seekTo(drag.t/cuts[index].seconds+dx/disc.clientWidth)
}
disc.onpointerup=()=>{if(drag&&!drag.moved)toggle();drag=null;wake()}
disc.onpointercancel=()=>{drag=null;wake()}
function wake(){if(!frame&&!document.hidden)frame=requestAnimationFrame(animate)}
function animate(now){
 frame=0
 const dt=Math.min(65,now-last);last=now
 let p=scrollProgress
 let intro=opening&&!reduce.matches?1-ease((now-opening)/890):0
 let aim=(!audio.paused||p>.13)?(15+18*audio.currentTime/cuts[index].seconds):-2.5
 if(reduce.matches)angle=aim
 else angle+=(aim-angle)*(1-Math.exp(-dt/155))
 arm.style.transform='translateZ(6px) rotate('+angle+'deg)'
 if(!reduce.matches&&!audio.paused&&!drag&&seen)spin=(spin+dt*.2*speed*pitch)%360
 $('#label').style.transform='rotate('+(spin-intro*120)+'deg)'
 let zoom=reduce.matches?0:ease((p-.09)/.8)
 rig.style.transform='translate(-50%,-50%) translate('+(mobile.matches?zoom*8:zoom*40)+'%,'+(mobile.matches?-zoom*65:zoom*8)+'%) rotate('+(intro*8-zoom*26)+'deg) scale('+(1-intro*.11+zoom*(mobile.matches?1.1:1.25))+')'
 if(intro||Math.abs(aim-angle)>.05||(!reduce.matches&&!audio.paused&&seen))wake()
}
function scrollScene(){
 let p=scrollProgress=clamp(-$('.journey').getBoundingClientRect().top/($('.journey').offsetHeight-stage.offsetHeight))
 const f=ease((p-.06)/.31),z=ease((p-.27)/.48)
 for(const el of all('.intro,.transport,.edge')){
 el.style.opacity=1-f;el.inert=f>.88
 }
 $('.closeup').style.opacity=z;$('.closeup').inert=z<.6
 $('.closeup').style.pointerEvents=z>.6?'auto':'none'
 stage.style.setProperty('--dim',ease((p-.12)/.55))
 $('.mini').classList.toggle('show',p>.95&&(!audio.paused||audio.currentTime>0))
 wake()
}
addEventListener('scroll',scrollScene,{passive:true});addEventListener('resize',scrollScene)
document.addEventListener('visibilitychange',()=>{last=performance.now();wake()})
new IntersectionObserver(([e])=>{seen=e.isIntersecting;wake()}).observe(stage)
function printCover(){
 const c=$('#print')
 sleeve(c,art,$('#caption').value.trim())
 $('.print').style.setProperty('--swatch',cuts[art].color)
 all('.palette button').forEach((b,i)=>b.setAttribute('aria-pressed',i===art))
 $('output').textContent=''
}
$('#caption').oninput=printCover
$('form').onsubmit=e=>{
 e.preventDefault()
 const link=document.createElement('a')
 link.download='paak-'+(art+1)+'.png';link.href=$('#print').toDataURL();link.click()
 $('output').textContent='Your 1200 × 1200 PNG is ready.'
}
function menu(open){
 $('nav').classList.toggle('open',open);$('.menu').setAttribute('aria-expanded',open)
 $('.menu').textContent=open?'Close':'Menu'
 document.body.style.overflow=open?'hidden':''
}
$('.menu').onclick=()=>menu(!$('nav').classList.contains('open'))
$('nav').onclick=()=>menu(false)
document.onkeydown=e=>{if(e.key==='Escape')menu(false)}
$('[data-about]').onclick=()=>$('dialog').showModal()
all('dialog:not(#cinema) a,.dismiss').forEach(b=>b.onclick=()=>$('dialog').close())
function start(){
 drawDeck($('#base'));drawArm(arm);vinyl($('#vinyl'))
 cuts.forEach((t,i)=>{
 sleeve(img[i],i)
 const b=document.createElement('button')
 b.style.setProperty('--swatch',t.color)
 b.innerHTML='<strong>'+t.title+'</strong><small>'+t.place+' · '+t.time+' · '+t.bpm+' BPM</small>'
 b.prepend(img[i]);b.onclick=()=>{load(i);play();scrollTo(0,0)}
 $('.shelf').append(b)
 const dot=document.createElement('button')
 dot.type='button';dot.style.setProperty('--swatch',t.color);dot.setAttribute('aria-label',t.title+' artwork')
 dot.onclick=()=>{if($('#caption').value===cuts[art].title)$('#caption').value=t.title;art=i;printCover()}
 $('.palette').append(dot)
 })
 try{if(!sessionStorage.paak){opening=performance.now();sessionStorage.paak='1'}}catch{}
 printCover();load(0);scrollScene()
 setupRewind()
}
document.fonts.load('40px Anton').catch(()=>{}).then(start)

