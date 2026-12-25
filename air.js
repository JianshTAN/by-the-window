// 额外的透明画层只画飞燕和萤火。插画本身无位移、扭曲或逐像素采样。
  (() => {
    'use strict'
    const home=document.querySelector('.landing')
    const canvas=document.querySelector('#air')
    const cat=document.querySelector('.cat')
    const info=home.querySelector('.activity')
    const natural=home.querySelector('.day img')
    const reduced=matchMedia('(prefers-reduced-motion: reduce)')
    const pen=canvas.getContext('2d')
    if(!pen) return
    const tau=2*Math.PI
    const cos=Math.cos, sin=Math.sin
    const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n))
    let w,h,portrait,headX,headY,floorY
    let key=0,timer=0,answer=0,seeing=true,automatic=0
    function clear(){
      cancelAnimationFrame(key)
      clearTimeout(timer)
      clearTimeout(automatic)
      key=timer=automatic=0
      pen.clearRect(0,0,w||0,h||0)
    }
    function place(){
      if(!natural.naturalWidth || !natural.complete) { cat.hidden=true;return }
      clear()
      w=home.clientWidth
      h=home.clientHeight
      const ratio=natural.naturalWidth/natural.naturalHeight
      const width=Math.max(w,h*ratio), height=width/ratio
      const alignment=getComputedStyle(natural).objectPosition.split(' ').map(n=>parseFloat(n)/100)
      const x=(w-width)*alignment[0], y=(h-height)*alignment[1]
      portrait=ratio<1
      const tablet=ratio>.65 && portrait
      const [left,top,bw,bh,roof]=tablet?[.674,.626,.156,.196,.728]:portrait?[.568,.749,.17,.13,.803]:[.676,.497,.114,.285,.648]
      headX=x+width*(left+bw*.24)
      headY=y+height*(top+bh*.13)
      floorY=y+height*roof
      const p=Math.max(0,x+width*left), q=Math.max(0,y+height*top)
      Object.assign(cat.style,{left:p+'px',top:q+'px',width:Math.min(width*bw,w-p-3)+'px',height:Math.min(height*bh,h-q-3)+'px'})
      cat.hidden=(p>w-44||q>h-44||headY>=h)
    }

    // 翅尖、腕、肩分别投影。外翼比内翼迟半拍收起，改变转弯时的倾角。
    function swallow(x,y,angle,scale,stroke,bank,alpha){
      pen.save()
      pen.translate(x,y)
      pen.rotate(angle)
      pen.scale(scale,scale)
      pen.globalAlpha=alpha
      pen.fillStyle='#123b52'
      pen.beginPath()
      pen.moveTo(6.8,0)
      pen.quadraticCurveTo(5,-.48,4.1,-1.22)
      pen.quadraticCurveTo(1.1,-2.1,-3.35,-.58)
      pen.lineTo(-9.1,-2.7)
      pen.lineTo(-5.6,.12)
      pen.lineTo(-8.9,2.65)
      pen.lineTo(-3.35,.65)
      pen.quadraticCurveTo(2,2.2,4.1,1.02)
      pen.closePath()
      for(const side of [-1,1]){
        const a=stroke+bank*side
        const b=stroke*.91+bank*side+.29
        const elbowX=3.75-Math.max(0,-stroke)
        const elbowY=side*6.3*cos(a)-1.95*sin(a)
        const tipX=-5.5+sin(a)*2
        const tipY=elbowY+side*9.3*cos(b)-3.9*sin(b)
        pen.moveTo(3,side*.6)
        pen.quadraticCurveTo(elbowX+1.35,elbowY*.75,elbowX,elbowY)
        pen.quadraticCurveTo(elbowX-.5,elbowY*.55+tipY*.45,tipX,tipY)
        pen.quadraticCurveTo(.2,elbowY,-.65,elbowY*.86)
        pen.lineTo(-2.75,side*.5)
        pen.closePath()
      }
      pen.fill()
      pen.restore()
    }

    function flock(t){
      for(let n=0;n<4;n++){
        const a=(t-n*.29)/(3.12+n*.075)
        if(a<0 || a>1) continue
        const drift=.48*sin(6*a+n)
        const span=portrait?.53:.44
        const offset=portrait?.044:.055
        const x=headX-(offset+span*a)*w+8*cos(n+4*a)
        const y=floorY-h*((portrait?.055:.07)+a*(portrait?.156:.34)+.072*sin(a*6.8+n*.25)+n*.017)+n*1.2
        const visible=clamp(a*7)*clamp((1-a)*3.8)
        const projected=(.84-.092*n)*(.7+.34*sin(a*3.14))*clamp(w/1120,.67,1.5)
        const phase=t*tau*(3.1+n*.15)+n*2.4
        const sweep=sin(phase)*.99*(.22+.78*clamp(1.4+1.7*cos(a*13+n)))
        const angle=Math.PI+Math.atan2(h*((portrait?.156:.34)+.49*cos(a*6.8+n*.25)),w*span)
        swallow(x,y,angle,projected,sweep,.31+drift,visible*(.78-.042*n))
      }
    }
    // 萤火只绘制一次光晕纹理，逐帧只合成不同透明度与大小的实例。
    const sprite=document.createElement('canvas')
    sprite.width=sprite.height=64
    {
      const texture=sprite.getContext('2d')
      const halo=texture.createRadialGradient(32,32,0,32,32,32)
      halo.addColorStop(0,'rgba(255,247,169,1)')
      halo.addColorStop(.14,'rgba(255,215,94,.87)')
      halo.addColorStop(.42,'rgba(255,182,57,.3)')
      halo.addColorStop(1,'rgba(255,178,44,0)')
      texture.fillStyle=halo
      texture.fillRect(0,0,64,64)
      texture.beginPath()
      texture.arc(32,32,4.5,0,tau)
      texture.fillStyle='#fffed3'
      texture.fill()
    }
    function glow(x,y,r,luminance){
      pen.globalAlpha=luminance
      pen.drawImage(sprite,x-7*r,y-7*r,14*r,14*r)
    }
    function fireflies(t){
      pen.save()
      for (let i=1;i<=26;i++){
        const age=(t-1.32*(.5+.5*sin(i*2.4)))/3.1
        if(age<=0||age>=1)continue
        const phase=i*23.1
        const size=(.88+.62*(sin(i*2)+1))*clamp(w/1150,.68,1.28)
        const glint=(.69+.31*cos(i+t*4.7))*clamp(age*5)*clamp((1-age)*3.1)
        const originX=headX+(portrait?.34:.32)*w*sin(phase)
        const originY=headY+h*(.10+.19*sin(phase*1.37))
        const x=originX+sin(t*(.9+.25*cos(i))+phase)*w*.041-age*w*.07+6*cos(phase+3*t)
        const y=originY-h*(portrait?.12:.25)*age+sin(phase+2.34*t)*h*.019+4*sin(phase+3*t)
        glow(x,y,size,glint)
      }
      pen.restore()
    }
    function play(explicit){
      clear()
      if(!seeing || document.hidden || cat.hidden)return
      const stars=document.documentElement.dataset.light==='night'
      if(explicit){
        cat.classList.add('active')
        info.textContent=stars?cat.dataset.stars:cat.dataset.sun
        clearTimeout(answer)
        answer=setTimeout(()=>{cat.classList.remove('active');info.textContent=''},1550)
      }
      if(reduced.matches && !explicit)return
      const scale=Math.min(1.75,devicePixelRatio||1,2048/Math.max(w,h))
      const wc=Math.ceil(w*scale), hc=Math.ceil(h*scale)
      if(canvas.width!==wc||canvas.height!==hc){canvas.width=wc;canvas.height=hc}
      pen.setTransform(scale,0,0,scale,0,0)
      const draw=stars?fireflies:flock
      if(reduced.matches){draw(1.95);timer=setTimeout(clear,2400);return}
      let epoch=performance.now()
      function tick(now){
        const age=(now-epoch)*.001
        if(age>=4.46||document.hidden||!seeing){clear();return}
        pen.clearRect(0,0,w,h)
        draw(age)
        key=requestAnimationFrame(tick)
      }
      key=requestAnimationFrame(tick)
    }
    cat.addEventListener('click',()=>play(true))
    window.addEventListener('balconylight',()=>{
      clear()
      if(!reduced.matches) automatic=setTimeout(()=>play(false),610)
    })
    if(reduced.addEventListener)reduced.addEventListener('change',clear)
    document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()})
    if('IntersectionObserver' in window){
      new IntersectionObserver(entries=>{
        seeing=entries[0].isIntersecting
        if(!seeing)clear()
      }).observe(home)
    }
    if('ResizeObserver' in window)new ResizeObserver(place).observe(home)
    else window.addEventListener('resize',place)
    natural.addEventListener('load',place)
    natural.addEventListener('error',()=>{cat.hidden=true;clear()})
    if(natural.complete)place()
  })()
