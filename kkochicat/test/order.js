// First order only. No game save, identifiers, ads, or submission from this page.
'use strict'
const firstOrder = (() => {
  const grid = [1,4,0,1,3, 2,0,2,4,0, 3,4,3,1,2, 0,1,2,0,4, 2,3,4,1,3]
  const tickets = ['024','123','014']
  const prices = [12,10,12]
  const guide = [6,7,8,13,12,17,18,23,22]
  function inspect(path) {
    if (path.length > 9 || new Set(path).size !== path.length) return null
    const sold = []
    let part = []
    for (let n=0; n<path.length; n++) {
      const i=path[n], j=path[n-1]
      if (!Number.isInteger(i) || i<0 || i>24) return null
      if (n && Math.abs(i%5-j%5)+Math.abs(Math.floor(i/5)-Math.floor(j/5)) !== 1) return null
      part.push(grid[i])
      const possible = tickets.findIndex((order,k) =>
        !sold.includes(k) && part.every(x=>order.includes(x)) && new Set(part).size===part.length)
      if (possible < 0) return null
      if (part.length===3) {sold.push(possible); part=[]}
    }
    const coins = sold.reduce((sum,i)=>sum+prices[i], [0,0,8,22][sold.length])
    return {sold,coins}
  }
  // A fast horizontal or vertical swipe can cross several tiles between events.
  function stroke(from,to) {
    if(from===to) return []
    if(from<0 || (from%5!==to%5 && Math.floor(from/5)!==Math.floor(to/5))) return [to]
    const step=Math.sign(to-from)*(from%5===to%5?5:1)
    return Array.from({length:(to-from)/step},(_,n)=>from+(n+1)*step)
  }
  return {grid,tickets,prices,guide,inspect,stroke}
})()
if (typeof module !== 'undefined') module.exports=firstOrder
else setupPractice()

function setupPractice(){
  const dialog=document.getElementById('practice')
  if (!dialog || !dialog.showModal || !window.PointerEvent) return
  const find=selector=>dialog.querySelector(selector)
  const board=find('.board'), orders=find('.orders'), output=find('output')
  const {grid,tickets,prices,guide,inspect}=firstOrder
  const colors=['#ffcf50','#79efce','#ffa1c9']
  let path=[], tw=false, pointer=null, lastTouch=-1
  const t=(ko,zh)=>tw?zh:ko
  const money=n=>n+t('냥',' 兩')
  const name=id=>t(['소시지','표고','옥수수','피망','새우'],['香腸','香菇','玉米','青椒','鮮蝦'])[id]
  const art=id=>{
    const el=document.createElement('span')
    el.className='ingredient'
    el.style.setProperty('--x',id%3*50+'%')
    el.style.setProperty('--y',Math.floor(id/3)*100+'%')
    return el
  }
  function show(){
    const {coins,sold}=inspect(path)
    const onGuide=path.every((v,i)=>v===guide[i])
    Array.from(board.children).forEach((b,i)=>{
      const idx=path.indexOf(i), next=onGuide && guide[path.length]===i
      b.classList.toggle('chosen',idx>=0)
      b.classList.toggle('next',next)
      b.setAttribute('aria-pressed',String(idx>=0))
      b.setAttribute('aria-label',name(grid[i])+' '+(Math.floor(i/5)+1)+'-'+(i%5+1)+(next?t(' 다음 칸',' 下一格'):''))
      if (idx>=0 || next) {
        const step=next?path.length:idx
        b.dataset.step=step+1
        b.style.setProperty('--tone',colors[Math.floor(step/3)])
      } else delete b.dataset.step
    })
    Array.from(orders.children).forEach((el,i)=>{
      const pos=sold.indexOf(i)
      el.classList.toggle('done',pos>=0)
      el.style.setProperty('--tone',colors[pos]||'')
      el.lastChild.textContent=(pos>=0?'✓ ':'')+money(prices[i])
    })
    const count=path.length
    const total=t(sold.length+'꼬치 · '+money(coins),sold.length+' 串 · '+money(coins))
    output.textContent=!count?t('1번 소시지부터 이어 보세요.','從標示 1 的香腸開始。')
      :count===9?total+t('! 목표까지 1냥','！還差 1 兩')
      :count%3===0?total+t('! 더 이어 볼까요?','！再連一串？')
      :t('다음 꼬치까지 '+(3-count%3)+'칸','再連 '+(3-count%3)+' 格就能完成一串')
  }
  function select(i){
    if (i===path[path.length-1]) return
    if (path.length>1 && i===path[path.length-2]) path.pop()
    else if (inspect([...path,i])) path.push(i)
    else {
      output.textContent=path.length===9?t('세 주문 완성!','三張訂單都完成了！'):t('주문에 맞는 옆 칸을 골라 주세요.','請選相鄰且符合訂單的食材。')
      return
    }
    show()
  }
  for(const [i,id] of grid.entries()){
    const cell=document.createElement('button')
    cell.type='button'
    cell.className='cell'
    cell.dataset.index=i
    cell.append(art(id))
    cell.onclick=e=>{if(!e.detail) select(i)}
    board.append(cell)
  }
  function touch(e){
    if (pointer!==e.pointerId) return
    const cell=document.elementFromPoint(e.clientX,e.clientY)?.closest('.cell')
    if(!cell || !board.contains(cell)) return
    const i=Number(cell.dataset.index)
    for (const idx of firstOrder.stroke(lastTouch,i)) select(idx)
    lastTouch=i
  }
  board.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0) return
    pointer=e.pointerId
    lastTouch=-1
    board.setPointerCapture(pointer)
    touch(e)
  }
  board.onpointermove=touch
  board.onpointerup=e=>{if(pointer===e.pointerId){touch(e);pointer=null}}
  board.onpointercancel=board.onlostpointercapture=e=>{if(pointer===e.pointerId)pointer=null}
  find('#exit').onclick=()=>dialog.close()
  find('#again').onclick=()=>{path=[];show()}
  for(const start of document.querySelectorAll('.try')){
    start.hidden=false
    start.onclick=()=>{
      const section=start.closest('section')
      tw=section.id==='tw'
      dialog.lang=tw?'zh-Hant':'ko'
      const apply=section.querySelector('.cta')
      find('.cta').href=apply.href
      find('.cta').textContent=apply.textContent
      find('#practice-title').textContent=t('첫 주문 · 세 칸씩 잇기','第一張訂單 · 每三格一串')
      find('#exit').setAttribute('aria-label',t('체험 닫기','關閉試玩'))
      find('#again').textContent=t('다시 잇기','重來')
      find('#practice-note').textContent=t('상하좌우로 밀거나 한 칸씩 누르세요. 세 칸마다 주문 하나가 완성돼요. 첫 수만 연습하는 화면이에요. Play 테스트 참여로 집계되지 않아요.','上下左右滑動或逐格點選，每三格完成一張訂單。網頁僅示範一次連線，不計入 Google Play 測試。')
      board.setAttribute('aria-label',t('재료 선택','選擇食材'))
      orders.replaceChildren()
      for(const ticket of tickets){
        const card=document.createElement('div'), icons=document.createElement('div')
        card.className='order'
        icons.setAttribute('role','img')
        icons.setAttribute('aria-label',Array.from(ticket,name).join(', '))
        icons.append(...Array.from(ticket,art))
        card.append(icons,document.createElement('span'))
        orders.append(card)
      }
      path=[]
      show()
      dialog.showModal()
      dialog.scrollTop=0
    }
  }
}
