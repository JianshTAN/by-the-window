(() => {
    'use strict'
    const root = document.documentElement
    const one = (s,ctx=document) => ctx.querySelector(s)
    const all = (s,ctx=document) => [...ctx.querySelectorAll(s)]
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const getNight = () => root.dataset.light === 'night'
    const home = one('#home')
    const work = one('#work')
    const stories = all('details.story',work)
    const reading = one('.read-all',work)
    const chapter = id => [...stories,...all('.stop',work)].find(el=>el.id===id)
    const mode = one('.mode')
    const language = one('.language')
    const invite = one('.invitation')
    const contact = one('#write-panel')
    const hello = one('.hello')
    const activity = one('.activity')
    const nightImage = one('.scene.night img')
    const dayImage = one('.scene.day img')
    const viewer = one('.viewer')
    const hourClock = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hourCycle:'h23',hour:'2-digit',minute:'2-digit'})
    let timer
    function shanghai(){
      clearTimeout(timer)
      if (document.hidden) return
      const current = new Date()
      const time = hourClock.format(current)
      const clock = one('.clock')
      const [h,m] = time.split(':').map(Number)
      clock.textContent = time
      clock.setAttribute('datetime', time)
      clock.setAttribute('aria-label', one('.local').title+' '+time)
      one('.hour').style.transform = `rotate(${h*30 + m/2}deg)`
      one('.minute').style.transform = `rotate(${m*6}deg)`
      timer = setTimeout(shanghai, 60200-current.getSeconds()*1000-current.getMilliseconds())
    }
    shanghai()
    document.addEventListener('visibilitychange',shanghai)
    window.addEventListener('pagehide',()=>clearTimeout(timer))
    window.addEventListener('pageshow', shanghai)

    function langLink(){
      const url = new URL(language.href)
      if (getNight()) url.searchParams.set('light','night')
      else url.searchParams.set('light','day')
      const id = location.hash.slice(1)
      url.hash = !contact.hidden && !contact.inert ? 'contact' :
        (id==='read'||chapter(id)) ? id : ''
      language.href = url.href
    }
    function updateLight(){
      const to = getNight() ? mode.dataset.day : mode.dataset.night
      mode.setAttribute('aria-label',to)
      mode.title = to
      one('meta[name=theme-color]').content = getNight() ? '#031939' : '#abd8ea'
      langLink()
    }
    function switchLight(next){
      if(next) root.dataset.light = 'night'
      else delete root.dataset.light
      const value = next?'night':'day'
      try{ localStorage.setItem('balcony.light.v1',value) } catch {}
      if(location.search.includes('light=')){
        const url = new URL(location.href)
        url.searchParams.set('light',value)
        try{ history.replaceState(history.state,'',url) }catch{}
      }
      updateLight()
      window.dispatchEvent(new CustomEvent('balconylight',{detail:next}))
    }
    // 用同一圆弧扫过字与画。用户切得很快时，立即结束上一帧。
    let reveal
    async function drawLight(next){
      if (!document.startViewTransition || reduced.matches || document.hidden) {
        switchLight(next)
        return
      }
      reveal?.skipTransition()
      const area=mode.getBoundingClientRect()
      const x=area.x+area.width/2, y=area.y+area.height/2
      const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))
      root.style.setProperty('--origin',x+'px '+y+'px')
      root.style.setProperty('--reach',Math.ceil(radius+3)+'px')
      mode.classList.toggle('under-pointer',mode.matches(':hover'))
      root.classList.add('sweep')
      const scene=document.startViewTransition(()=>{switchLight(next)})
      reveal=scene
      scene.ready.catch(()=>{})
      scene.finished.catch(()=>{}).then(()=>{
        if(reveal===scene){
          reveal=null
          root.classList.remove('sweep')
          mode.classList.remove('under-pointer')
        }
      })
      try{await scene.updateCallbackDone}catch{if(getNight()!==next)switchLight(next)}
    }
    mode.addEventListener('click',async()=>{
      if(mode.getAttribute('aria-busy')==='true') return
      const next = !getNight()
      const target = next?nightImage:dayImage
      mode.setAttribute('aria-busy','true')
      try{
        if(!target.complete || !target.naturalWidth) await target.decode()
        await drawLight(next)
        activity.textContent=''
      }catch {
        activity.classList.remove('sr')
        activity.textContent=activity.dataset.error
        setTimeout(()=>{activity.classList.add('sr');activity.textContent=''},3000)
      }finally{mode.removeAttribute('aria-busy')}
    })
    function imageMissing(){
      if(getNight())switchLight(false)
      mode.hidden=true
    }
    nightImage.addEventListener('error',imageMissing)
    if(nightImage.complete && !nightImage.naturalWidth) imageMissing()
    updateLight()

    // 保留浏览器的前进、后退和锚点。无脚本时邮件是标准 mailto 链接。
    const leave = one('.return')
    const address = one('.address')
    invite.href='#contact'
    invite.setAttribute('aria-controls','write-panel')
    function note(showContact,animate){
      if(showContact===(!contact.hidden&&!contact.inert))return
      const target=showContact?contact:hello
      home.setAttribute('aria-labelledby',showContact?'contact-heading':'hello')
      const outgoing=showContact?hello:contact
      const dx=showContact?1:-1
      for(const el of [target,outgoing]){
        if(el.getAnimations) for(const fx of el.getAnimations()) fx.cancel()
      }
      target.hidden=false
      target.inert=false
      target.removeAttribute('aria-hidden')
      outgoing.inert=true
      outgoing.setAttribute('aria-hidden','true')
      if(animate&&!reduced.matches&&target.animate){
        const exit=outgoing.animate([
          {opacity:1,transform:'translateX(0)'},
          {opacity:0,transform:`translateX(${-dx*6}px)`}
        ],{duration:84,easing:'ease-in',fill:'forwards'})
        exit.onfinish=()=>{
          if(outgoing.hasAttribute('inert'))outgoing.hidden=true
          exit.cancel()
        }
        target.animate([
          {opacity:0,transform:`translateX(${dx*7}px)`},
          {opacity:1,transform:'translateX(0)'}
        ],{duration:185,delay:84,easing:'cubic-bezier(.17,.76,.21,1)',fill:'backwards'})
      } else {
        outgoing.hidden=true
      }
      langLink()
    }
    const setFocus = el => el.focus({preventScroll:true})
    // 每段各自保留原生展开行为。整页阅读和单段链接都能直接打开。
    function readingState(){
      const full=stories.every(el=>el.open)
      reading.classList.toggle('full',full)
      one('span',reading).textContent=full?reading.dataset.collapse:reading.dataset.expand
    }
    function readAll(show){
      for(const story of stories)story.open=show
      readingState()
    }
    function setReadingHash(id){
      if(location.hash.slice(1)!==id){
        try{history.replaceState(history.state,'','#'+id)}catch{}
      }
      langLink()
    }
    if(stories.length){
      reading.hidden=false
      reading.addEventListener('click',()=>{
        const full=!stories.every(el=>el.open)
        readAll(full)
        setReadingHash(full?'read':'work')
      })
      for(const story of stories){
        story.addEventListener('toggle',readingState)
        // 原生触控、键盘的 click 都在 details 状态切换前触发。
        one('summary',story).addEventListener('click',()=>{
          const opening=!story.open
          setTimeout(()=>{
            if(story.open!==opening)return
            const opened=stories.filter(el=>el.open)
            setReadingHash(opened.length===stories.length?'read':
              opening ? story.id : opened.at(-1)?.id||'work')
          },0)
        })
      }
      readingState()
    }
    function locationChanged(first=false){
      const hash = location.hash.slice(1)
      const id = hash==='career' ? 'work' : (hash==='top'||hash==='about') ? 'home' : hash
      if(hash!==id){
        try{ history.replaceState(history.state,'','#'+id) }catch{}
      }
      const hadContact = !contact.hidden&&!contact.inert
      note(id==='contact',!first)
      const part=chapter(id)
      if(id==='read')readAll(true)
      if(part?.matches('.story'))part.open=true
      const destination=part || (id==='work'||id==='read' ? work : home)
      langLink()
      if(!first || id){
        destination.scrollIntoView({behavior:!first&&!reduced.matches?'smooth':'instant',block:'start'})
        if(!first)setFocus(part?one('summary',part):id==='contact'?address:destination===work?work:hadContact?invite:home)
      }
    }
    function goto(link,replace=false){
      const hash = link.hash
      try{
        if(location.hash!==hash) history[replace?'replaceState':'pushState']({fromLanding:true},'',hash)
        locationChanged()
      }catch{location.hash=hash}
    }
    function returnHome(){
      if(history.state?.fromLanding && location.hash==='#contact') history.back()
      else goto(leave,true)
    }
    for(const link of [invite,leave,one('.more'),one('.home-link'),one('.skip')]){
      link.addEventListener('click',event=>{
        if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return
        event.preventDefault()
        if(link===leave) returnHome()
        else goto(link)
      })
    }
    window.addEventListener('hashchange',()=>locationChanged())
    window.addEventListener('keydown',event=>{
      if(event.key==='Escape' && !viewer.open && !contact.hidden && !contact.inert && home.getBoundingClientRect().bottom>0) returnHome()
    })
    locationChanged(true)

    // 复制失败时选中真正可见的地址，保留键盘和系统复制能力。
    for(const button of all('.copy')){
      const area=button.closest('#write-panel,.afterword')
      const message=one('.notice',area)
      const link=one('a[href^="mailto:"]',area)
      const label=one('span',button)
      let clear
      button.addEventListener('click',async()=>{
        clearTimeout(clear)
        const mail=link.textContent.trim()
        let ok=false
        try{await navigator.clipboard.writeText(mail);ok=true}catch{
          const selection=window.getSelection()
          const range=document.createRange()
          range.selectNodeContents(link)
          selection.removeAllRanges()
          selection.addRange(range)
          try{ok=document.execCommand('copy')}catch{}
          if(ok)selection.removeAllRanges()
        }
        button.classList.toggle('ok',ok)
        label.textContent=ok?button.dataset.copied:button.dataset.label
        message.classList.toggle('sr',ok)
        message.textContent=ok?button.dataset.copied:button.dataset.manual
        clear=setTimeout(()=>{
          button.classList.remove('ok')
          label.textContent=button.dataset.label
          message.textContent=''
        },ok?2000:5500)
      })
    }

    // 原画以原生对话框集中查看。浏览器不支持时仍然可以直接打开图片。
    const prints = all('.print')
    let current=0,source,loadIndex=0
    const frame=one('.frame')
    const canvas=one('img',viewer)
    const caption=one('p',viewer)
    function paint(index,dir=0){
      const token=++loadIndex
      current=(index+prints.length)%prints.length
      const thumb=prints[current]
      const small=one('img',thumb)
      caption.textContent=thumb.dataset.location
      canvas.alt=small.alt
      canvas.src=small.src
      const full=new Image()
      full.onload=()=>{if(token===loadIndex)canvas.src=full.src}
      full.src=thumb.href
      if(dir && !reduced.matches && canvas.animate){
        canvas.animate([{opacity:.26,transform:`translateX(${dir*14}px)`},{opacity:1,transform:'none'}],{duration:285,easing:'cubic-bezier(.21,.82,.21,1)'})
      }
    }
    if(typeof viewer.showModal==='function'){
      prints.forEach((link,i)=>link.addEventListener('click',event=>{
        if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return
        event.preventDefault()
        source=link
        const start=one('.paper',link).getBoundingClientRect()
        // 触控打开时也让浏览器记住是哪枚邮票唤起了对话框。
        if(document.activeElement!==link)setFocus(link)
        viewer.showModal()
        paint(i)
        if(!reduced.matches&&frame.animate){
          const dest=canvas.getBoundingClientRect()
          const x=start.x+start.width/2-dest.x-dest.width/2
          const y=start.y+start.height/2-dest.y-dest.height/2
          canvas.animate([{transform:`translate(${x}px,${y}px) scale(${start.width/dest.width}) rotate(${i?3:-4}deg)`},{transform:'none'}],{duration:410,easing:'cubic-bezier(.18,.84,.18,1)'})
        }
      }))
      one('.prev').addEventListener('click',()=>paint(current-1,-1))
      one('.next').addEventListener('click',()=>paint(current+1,1))
      one('.close').addEventListener('click',()=>viewer.close())
      // 移动端短滑结束后，浏览器有时会略过下一次轻触合成的 click。
      // 仅在同一个按钮上短距离按下、松开时接管这次触控。键盘和鼠标仍走原生 click。
      for(const control of all('button',viewer)){
        let down=null
        control.addEventListener('touchstart',event=>{
          down=event.touches.length===1?event.touches[0]:null
        },{passive:true})
        control.addEventListener('touchcancel',()=>{down=null})
        control.addEventListener('touchend',event=>{
          const start=down
          down=null
          const end=event.changedTouches[0]
          if(!start||event.touches.length||!event.cancelable||start.identifier!==end.identifier)return
          if(Math.hypot(end.clientX-start.clientX,end.clientY-start.clientY)>12)return
          if(!control.contains(document.elementFromPoint(end.clientX,end.clientY)))return
          event.preventDefault()
          control.click()
        },{passive:false})
      }
      viewer.addEventListener('click',event=>{if(event.target===viewer)viewer.close()})
      viewer.addEventListener('close',()=>{
        if(viewer.open)return
        loadIndex++
        // close 是异步事件。若读者已按 Tab 进入正文，保留新的焦点。
        const focused=document.activeElement
        if(source && (!focused || focused===document.body || viewer.contains(focused)))setFocus(source)
        source=null
      })
      viewer.addEventListener('keydown',event=>{
        if(event.key==='ArrowLeft')paint(current-1,-1)
        if(event.key==='ArrowRight')paint(current+1,1)
      })
      let touch
      canvas.addEventListener('touchstart',ev=>{touch=ev.touches.length===1?ev.touches[0]:null},{passive:true})
      canvas.addEventListener('touchcancel',()=>{touch=null},{passive:true})
      canvas.addEventListener('touchend',ev=>{
        if(!touch||ev.touches.length)return
        const d=ev.changedTouches[0],dx=d.clientX-touch.clientX,dy=d.clientY-touch.clientY
        if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.6)paint(current+(dx<0?1:-1),dx<0?1:-1)
        touch=null
      },{passive:true})
    }
    root.classList.add('enhanced')
    requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.add('motion')))
  })()
