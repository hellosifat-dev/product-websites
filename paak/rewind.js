// Both cassettes point to artist and label uploads. No media is fetched before a play request.
const archive=[
 ['Phiriye Dao','Miles','Prottasha','FmE9DQgdNm8','ফিরিয়ে দাও'],
 ['Haste Dekho','LRB · Ayub Bachchu','Capsule 500 mg','1d9mtKDp40s','হাসতে দেখো'],
 ['Nilanjana I','Nachiketa','Ei Besh Bhalo Achhi','RZt8UzEZ1a4','নীলাঞ্জনা'],
 ['Bela Bose','Anjan Dutt','Shunte Ki Chao','sVy0BxE0Jt4','বেলা বোস'],
 ['Neela','Miles','Prottasha','fzfbaTW6S7A','নীলা'],
 ['Taray Taray','Feelings · James','Nagar Baul','l1DRdW4IfV8','তারায় তারায়'],
 ['Obak Bhalobasha','Warfaze','Obak Bhalobasha','Qh_sxMN9UH8','অবাক ভালোবাসা'],
 ['Chaad Tara','Miles','Protisruti','tgUY1NQ30zw','চাঁদ তারা'],
 ['Pehla Nasha','Udit Narayan & Sadhana Sargam','Jo Jeeta Wohi Sikandar','1R8MGdgZDns','पहला नशा'],
 ['Tujhe Dekha Toh','Lata Mangeshkar & Kumar Sanu','Dilwale Dulhania Le Jayenge','cNV5hLSa9H8','तुझे देखा तो'],
 ['Kuch Kuch Hota Hai','Udit Narayan & Alka Yagnik','Kuch Kuch Hota Hai','1QdbY4hEubw','कुछ कुछ होता है'],
 ['Chaiyya Chaiyya','Sukhwinder Singh & Sapna Awasthi','Dil Se','9yGukg6SSZ4','छैया छैया'],
 ['Ek Ladki Ko Dekha','Kumar Sanu','1942 · A Love Story','H5sheEWfsOQ','एक लड़की को देखा'],
 ['Tip Tip Barsa Paani','Alka Yagnik & Udit Narayan','Mohra','Uc_dp9CoLGE','टिप टिप बरसा पानी'],
 ['In the Night No Control','Suneeta Rao','Khiladiyon Ka Khiladi','kZcoP5RNd1Q','इन द नाइट'],
 ['Do Dil Mil Rahe Hain','Kumar Sanu','Pardes','gmJW33derRY','दो दिल मिल रहे हैं']
].map(([title,artist,album,id,native],i)=>({title,artist,album,id,native,i}))
const names=['Bangla','Hindi','My tape']
function tape(c,i){
 const {g,box,grad,words,path,circle,shade,metal}=painter(c,800,505,1.6)
 const light='#fff3d8',ink='#191815',accent=i?'#b39efa':'#ff6126'
 box(1,1,798,504,32,grad(0,0,0,505,'#77746e','#2a2928','#100f0e'))
 box(2,3,796,490,30,grad(0,0,720,500,'#343231','#10100f','#282522'),'#908c82')
 for(let j=0;j<137;j++){
 let y=22+j*3.3
 box(9,y,782,1,0,'#ffffff22')
 }
 box(32,29,736,334,19,'#111','#56524e')
 box(39,36,722,320,14,light)
 box(56,53,71,71,8,ink)
 words(i?'B':'A',91,113,56,light,'56px Anton')
 words(i?'HINDI HITS':'BANGLA HITS',146,114,62,ink,'62px Anton','left')
 words('Paak®',729,91,45,ink,'bold 45px Arial','right')
 words('HIGH FIDELITY    /    90',728,116,15,ink,'bold 15px Arial','right')
 for(let j=0;j<6;j++)box(39,138+j*26,722,23,0,j%2?accent:ink)
 box(147,148,506,141,70,'#0c0c0c','#77726c')
 box(153,155,494,127,64,grad(0,155,0,282,'#494542','#24221e','#302d29'))
 box(301,178,198,80,8,grad(0,179,0,260,'#a69779','#e9ddc7','#c4bfa8'),'#0b0b0a')
 g.save();g.clip()
 for(let j=0;j<2;j++)for(let k=0;k<55;k++)circle(j?579:221,218,(j?138:161)-k, k%2?'#2c201d':'#322823')
 g.restore()
 for(let x of [221,579]){
 circle(x,218,56,'#111');circle(x,218,50,'#dbd0bc');circle(x,218,46,'#242321')
 for(let j=0;j<6;j++){g.save();g.translate(x,218);g.rotate(j*tau/6);box(-8,-48,16,18,3,light);g.restore()}
 }
 for(let j=0;j<9;j++)box(320+j*20,264,2,j%4?5:10,0,light)
 words(i?'BOMBAY   /   FILM SONGS':'DHAKA + KOLKATA   /   BAND & SOLO',63,334,18,ink,'bold 18px Arial','left')
 words('STEREO    ◉◉    08 TRACKS',735,334,18,ink,'bold 18px Arial','right')
 path('M119 494L148 388Q150 377 165 377H635Q650 377 652 388L681 494Z',grad(0,377,0,494,'#5c5953','#272623','#161514'),'#080808')
 for(let j=0;j<17;j++)box(156,393+j*5,488,1,0,'#ffffff14')
 for(let x of [203,276,524,597])circle(x,x===276||x===524?439:460,16,'#070706','#787570')
 for(let [x,y] of [[24,24],[776,24],[24,466],[776,466],[400,391]]){
 shade(2,1,2);circle(x,y,12,'#161615');shade();circle(x,y,9,metal(x,y,10))
 box(x-6,y-1,12,2,1,ink);box(x-1,y-6,2,12,1,ink)
 }
}
function setupRewind(){
 let side=0,saved=[],shown=[]
 const cinema=$('#cinema'),input=$('.search input'),rows=$('#trackRows')
 const ids=new Map(archive.map(t=>[t.id,t]))
 const parse=s=>[...new Set(s.split(',').map(id=>ids.get(id)).filter(Boolean))]
 try{saved=parse(localStorage.getItem('paak:mixtape')||'')}catch{}
 const shared=parse(new URL(location.href).searchParams.get('mix')||'')
 const groups=[archive.slice(0,8),archive.slice(8),saved]
 if(shared.length){
 groups.push(shared);names.push('Shared')
 const tab=document.createElement('button');tab.textContent='Shared';$('.tabs').append(tab)
 }
 function listen(tracks,title){
 if(!tracks.length)return
 audio.pause()
 const [first]=tracks
 $('#mixTitle').textContent=title
 const video=document.createElement('iframe')
 const options=new URLSearchParams({autoplay:'1',playsinline:'1',loop:'1',rel:'0',playlist:tracks.map(t=>t.id).join(',')})
 video.allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
 video.allowFullscreen=true;video.title='YouTube · '+title
 video.referrerPolicy='strict-origin-when-cross-origin'
 video.src='https://www.youtube-nocookie.com/embed/'+first.id+'?'+options
 $('#external').href='https://www.youtube.com/watch_videos?video_ids='+tracks.map(t=>t.id).join(',')
 if(!cinema.open)cinema.showModal()
 $('#screen').replaceChildren(video)
 const queue=$('.queue')
 queue.replaceChildren()
 tracks.forEach((track,n)=>{
 const row=document.createElement('div')
 const jump=document.createElement('button')
 jump.textContent=String(n+1).padStart(2,'0')+'    '+track.title
 jump.onclick=()=>listen([...tracks.slice(n),...tracks.slice(0,n)],title)
 const a=document.createElement('a')
 a.href='https://www.youtube.com/watch?v='+track.id
 a.target='_blank';a.rel='noopener';a.textContent='YouTube ↗'
 a.setAttribute('aria-label','Open '+track.title+' on YouTube')
 row.append(jump,a);queue.append(row)
 })
 queue.scrollTop=0;cinema.scrollTop=0
 }
 $('#stopMix').onclick=()=>cinema.close()
 cinema.onclose=()=>$('#screen').replaceChildren()
 cinema.onclick=e=>{const r=cinema.getBoundingClientRect();if(e.target===cinema&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))cinema.close()}
 function render(){
 const q=input.value.trim().toLowerCase()
 shown=groups[side].filter(t=>[t.title,t.artist,t.album,t.native].join(' ').toLowerCase().includes(q))
 $('#feedback').textContent=''
 all('.tabs button').forEach((b,i)=>b.setAttribute('aria-pressed',side===i))
 $('#saved').textContent='My tape ('+saved.length+')'
 $('#playSide').textContent='▶  Play '+(shown.length || '')+(shown.length===1?' song':' songs')
 $('#playSide').disabled=$('#share').disabled=!shown.length
 rows.replaceChildren()
 if(!shown.length){
 const empty=document.createElement('p')
 empty.textContent=q?'No matches. Try a different name.':'Your tape is empty. Use + beside a song on either side to save it here.'
 rows.append(empty);return
 }
 shown.forEach((t,n)=>{
 const row=document.createElement('div'),b=document.createElement('button'),add=document.createElement('button')
 const active=saved.includes(t)
 b.innerHTML='<small>'+String(n+1).padStart(2,'0')+'</small><div><strong>'+t.title+'</strong><span>'+t.artist+' · '+t.album+'</span></div>'
 b.onclick=()=>listen([...shown.slice(n),...shown.slice(0,n)],names[side])
 add.textContent=active?'✓':'+'
 add.setAttribute('aria-label',(active?'Remove ':'Save ')+t.title)
 add.setAttribute('aria-pressed',active)
 add.onclick=()=>{
 if(active)saved.splice(saved.indexOf(t),1);else saved.push(t)
 let persisted=true
 try{localStorage.setItem('paak:mixtape',saved.map(t=>t.id).join(','))}catch{persisted=false}
 render()
 $('#feedback').textContent=(active?'Removed ':'Added ')+t.title+(persisted?'':' · This visit only')
 rows.children[Math.min(n,rows.children.length-1)]?.lastElementChild?.focus({preventScroll:true})
 }
 row.append(b,add);rows.append(row)
 })
 }
 function select(i){side=i;input.value='';render()}
 all('.tabs button').forEach((b,i)=>b.onclick=()=>select(i))
 input.oninput=render
 $('#playSide').onclick=()=>listen(shown,names[side])
 $('#playAll').onclick=()=>listen(archive,'90s rewind')
 $('#shuffle').onclick=()=>{
 const queue=archive.slice()
 for(let i=queue.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]]}
 listen(queue,'Shuffled')
 }
 $('#saved').onclick=()=>select(2)
 $('#share').onclick=async()=>{
 const link=new URL(location.href)
 link.search='';link.searchParams.set('mix',shown.map(t=>t.id).join(','));link.hash='library'
 try{await navigator.clipboard.writeText(link.href);$('#feedback').textContent='Link copied · '+shown.length+' songs'}
 catch{const field=document.createElement('input');field.value=link.href;field.setAttribute('aria-label','Mixtape link');$('#feedback').replaceChildren(field);field.select()}
 }
 for(let i=0;i<2;i++){
 const item=document.createElement('article')
 item.innerHTML='<button class="cassette" aria-label="Play '+names[i]+' tape"><canvas></canvas><i></i><i></i></button><div><button>▶ &nbsp; Play '+names[i]+'</button><a href="#library">See tracks ↓</a></div>'
 tape(item.querySelector('canvas'),i)
 item.querySelectorAll('button').forEach(b=>b.onclick=()=>listen(groups[i],names[i]))
 item.querySelector('a').onclick=()=>select(i)
 $('.tapes').append(item)
 }
 select(shared.length?3:0)
 setupNotes()
}
function setupNotes(){
 const stories=[
 'A brass bell rings at the landing. The boatman pushes off with one foot, and for a few seconds the only sound is the wooden hull rubbing against a tyre.',
 'A downpour pins a dozen strangers under the same awning. Someone pours tea. A rickshaw rolls by with its hood up, bright red against the wet road.',
 'The platform clock clicks over. Each lit window frames a face for half a second, then the train slips out over the rooftops.'
 ]
 let n=0
 const picture=$('.storyPic canvas'),panel=$('#notes')
 function turn(j){
 n=(j+3)%3
 const t=cuts[n]
 panel.style.backgroundColor=t.color
 $('.notesCopy h2').textContent=t.place
 $('.notesCopy .edition span').textContent='0'+(n+1)
 $('.storyText strong').textContent=t.time+'   /   '+t.title+'   /   '+t.bpm+' BPM'
 $('.storyText p').textContent=stories[n]
 const {g,box,circle,path,words}=painter(picture,600,470)
 box(0,0,600,470,0,t.light)
 circle(n===1?175:410,154,99,t.color)
 if(n===0){
 for(let j=0;j<25;j++){const y=233+39*Math.sin(51*j);box(j*25,y,25,330-y,0,t.ink);box(j*25+7,y-18,3,28,0,t.ink)}
 box(0,278,600,192,0,t.color)
 for(let k=0;k<23;k++){g.lineWidth=2+k*.32;g.beginPath();for(let x=0;x<=600;x+=2)g.lineTo(x,277+k*9+Math.sin(x/27+k*.52)*7);g.strokeStyle=t.ink;g.stroke()}
 path('M33 302Q151 328 333 300L288 350H83Z M121 313L121 49L126 313Z M115 64Q44 202 107 273L6 249Z M134 76Q229 170 247 265L134 277Z',t.ink)
 for(let j=0;j<4;j++)path('M'+(275+j*27)+' '+(95-j*10)+'q8 -6 14 1q6 -11 13 -9q-10 4 -12 15Z',t.ink)
 }else if(n===1){
 for(let j=0;j<82;j++){g.save();g.translate(j*53%610,j*127%370-50);g.rotate(.48);box(0,0,3,44+j%7*7,2,t.ink);g.restore()}
 box(0,340,600,130,0,t.ink)
 for(let k=0;k<4;k++)for(let j=0;j<5;j++){g.beginPath();g.ellipse(k*147+73,375+k%2*60,j*23+9,j*5+2,0,0,tau);g.lineWidth=2;g.strokeStyle=t.color;g.stroke()}
 path('M184 242C178 402 407 402 400 242Z',t.light,t.ink);circle(417,281,35,null,t.ink);box(178,229,232,18,6,t.ink)
 for(let i=0;i<3;i++){g.lineWidth=9;path('M'+(235+i*47)+' 212c-44 -34 44 -53 4 -100',null,t.ink)}
 }else{
 for(let k=0;k<20;k++){let y=298+50*Math.cos(k*37);box(k*30,y,32,470-y,0,t.ink)
 for(let j=0;j<7;j++)box(k*30+5,y+12+j*22,11,7,0,j%3===0?t.light:t.color)}
 g.save();g.rotate(-.165);box(-100,266,800,33,0,t.ink);box(80,300,45,225,0,t.ink);box(471,300,45,225,0,t.ink)
 box(-30,166,558,95,17,t.ink);for(let j=0;j<10;j++)box(j*53,180,42,45,4,t.light)
 box(-5,235,526,9,0,t.color);g.restore()
 }
 words('PAAK   /   '+t.time,24,38,15,t.ink,'bold 15px Arial','left')
 if(!reduce.matches)picture.animate([{transform:'rotate(-5deg) translateX(-10%)'},{transform:'rotate(0)'}],{duration:420,easing:'ease-out'})
 }
 const buttons=all('.storyKeys button')
 buttons[0].onclick=()=>turn(n-1);buttons[1].onclick=()=>turn(n+1)
 buttons[2].onclick=()=>{load(n);play()}
 let x
 picture.ontouchstart=e=>x=e.touches[0].clientX
 picture.ontouchend=e=>{const dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>44)turn(n-Math.sign(dx))}
 turn(0)
}

