// Illustrations for the three study modes
function drawing(index) {
 const shapes=[
 `<g transform="rotate(13 64 54)">
 <rect x="34" y="13" width="62" height="76" rx="9" fill="#b3a5ff" stroke="#8471ee" stroke-width="2"/>
 <rect x="27" y="19" width="62" height="76" rx="9" fill="#dcd5ff" stroke="#8471ee" stroke-width="2"/></g>
 <g transform="rotate(-12 48 59)">
 <rect x="20" y="23" width="62" height="76" rx="9" fill="#faf9ff" stroke="#7155e1" stroke-width="2.3"/>
 <rect x="30" y="34" width="42" height="27" rx="5" fill="#816ced"/>
 <path d="m44 47 5 5 10-11" stroke="white" fill="none" stroke-width="3.2"/>
 <path d="M33 73h35M33 81h23" stroke="#b09bff" stroke-width="4"/></g>
 <path d="M16 8v12M10 14h12M98 82v10M93 87h10" stroke="#947dfc" stroke-width="2.5"/>`,
 `<g transform="rotate(-9 56 60)">
 <ellipse cx="57" cy="82" rx="48" ry="20" fill="#a0e9dd" stroke="#27a997" stroke-width="2"/>
 <ellipse cx="57" cy="80" rx="37" ry="13" fill="none" stroke="white" stroke-width="2" stroke-dasharray="6 5"/>
 <ellipse cx="57" cy="79" rx="23" ry="7" fill="#fff" stroke="#37ad9b" stroke-width="2"/>
 <path d="M42 79V12" stroke="#197b70" stroke-width="3.5"/>
 <path d="M43 14C62 3 75 29 99 16L88 35l11 14C78 62 61 36 43 47Z" fill="#3ec3aa" stroke="#178f80" stroke-width="2.2"/>
 <path d="M44 21c16-9 31 13 43 6" fill="none" stroke="#9bf1db" stroke-width="3"/>
 <path d="m56 30 5 6 10-10" stroke="white" stroke-width="3" fill="none"/></g>
 <path d="M16 29v12M10 35h12M100 58v10M95 63h10" stroke="#39bfa7" stroke-width="2.5"/>`,
 `<g transform="rotate(9 52 60)">
 <rect x="20" y="18" width="66" height="83" rx="8" fill="#ffd6a9" stroke="#e28c42" stroke-width="2"/>
 <rect x="16" y="13" width="66" height="83" rx="8" fill="#fffbf6" stroke="#ee9c54" stroke-width="2.2"/>
 <path d="M29 9v10m13-10v10M55 9v10M68 9v10" stroke="#df873e" stroke-width="4"/>
 <path d="M29 36h36M29 48h29M29 60h18M29 72h14" stroke="#ffca91" stroke-width="4"/></g>
 <g transform="rotate(35 82 54)">
 <path d="M73 21q0-5 5-5h8q5 0 5 5v59l-9 15-9-15Z" fill="#ffba65" stroke="#d87e32" stroke-width="2.3"/>
 <path d="M74 29h16M78 34v43" stroke="#ffebd4" stroke-width="3"/>
 <path d="M74 80h16l-8 13Z" fill="#ffeedb"/>
 <path d="m79 89 3 6 3-6Z" fill="#b76422" stroke="#b76422" stroke-width="2"/></g>
 <path d="M101 7v12M95 13h12M98 83v10M93 88h10" stroke="#f4a052" stroke-width="2.5"/>`
 ]
 return `<svg class="art" viewBox="0 0 116 112" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${shapes[index]}</svg>`
}
function landscape(){
 const el=document.querySelector('#waves')
 if(!el)return
 const c=el.getContext('2d')
 c.scale(2,2)
 const glow=c.createLinearGradient(0,0,740,0)
 ;['#625ce000','#7167ec','#afa5ff','#7361ff','#5de2ff'].forEach((a,i)=>glow.addColorStop(i/4,a))
 c.strokeStyle=glow
 const pt=(x,i)=>[x,162+i*2.7-108*Math.exp(-(((x-345-i*6)/110)**2))-64*Math.exp(-(((x-702+i*1.6)/78)**2))+16*Math.sin(x/61+i/11)]
 for(let i=0;i<55;i++){
  c.beginPath()
  c.lineWidth=i%6===0?1.25:.72
  c.globalAlpha=.72-i/130
  for(let x=0;x<=744;x+=3)c.lineTo(...pt(x,i))
  c.stroke()
 }
 for(let x=0;x<850;x+=15){
  c.beginPath()
  c.lineWidth=.85
  c.globalAlpha=.43
  for(let i=0;i<55;i++)c.lineTo(...pt(x-i*1.7,i))
  c.stroke()
 }
 for(const [x,i] of [[255,3],[363,0],[304,19],[427,21],[615,9],[687,0],[652,26],[490,37]]){
  c.globalAlpha=1
  c.fillStyle='#efeaff'
  c.shadowBlur=15
  c.shadowColor='#9ce1ff'
  c.beginPath()
  c.arc(...pt(x,i),2.6,0,Math.PI*2)
  c.fill()
 }
}
