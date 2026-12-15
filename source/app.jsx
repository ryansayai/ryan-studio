import React,{useEffect,useState as use,useRef,createContext,useContext} from 'react'
import {createRoot} from 'react-dom/client'
import {LayoutDashboard,Lightbulb,CalendarDays,PanelsTopLeft,PanelLeft,Clapperboard,FlaskConical,FolderOpen,Settings2,Sun,Moon,Search,Plus,ArrowUpRight,ArrowRight,ChevronLeft,ChevronRight,ChevronDown,ChevronUp,Check,Clock3,CheckCircle2,Circle,Bell,Sparkles,Upload,Download,RefreshCw,X,LoaderCircle,Copy,FileText,Database,ExternalLink,Monitor,Menu,Trash2,GripVertical,WandSparkles,Layers3,SquarePen,ChartNoAxesCombined,Heart,MessageCircle,Share2,Bookmark,Play,UserRoundPlus,ListChecks,RotateCcw,Send} from 'lucide-react'

const PF=['抖音','视频号','小红书','B站']
const stages=['选题','写稿中','待录制','剪辑中','待审核','待发布','待核实','已发布','暂放','归档']
const defaultLines=['AI 与效率','深度教程','产品实测']
const nav=[
  ['工作空间',['home','今日工作台',LayoutDashboard],['ideas','选题库',Lightbulb],['production','制作看板',PanelsTopLeft],['plan','发布排期',CalendarDays]],
  ['分析与研究',['posts','作品库',Clapperboard],['stats','数据分析',ChartNoAxesCombined],['lab','创作实验室',FlaskConical]],
  ['创作工具',['ai','AI 助手',Sparkles],['library','对标与素材',FolderOpen],['sync','数据接入',Database]]
]
const pages=nav.flatMap(a=>a.slice(1)).concat([['settings','工作台设置',Settings2],['tasks','任务清单',ListChecks]])
const id=()=>crypto.randomUUID(),local=d=>new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10),today=()=>local(new Date()),offset=(s,n)=>{let d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return local(d)},md=s=>s?s.slice(5,10).replace('-','/'):'未排期'
const fmt=(v,n=1)=>v==null||v===''?'—':(+v).toLocaleString('en-US',{maximumFractionDigits:n}),percent=v=>v==null?'—':fmt(v*100)+'%',ratio=(n,d)=>n!=null&&d?n/d:null,med=arr=>{let a=arr.filter(x=>x!=null).sort((x,y)=>x-y),l=a.length;return l?(a[(l-1)>>1]+a[l>>1])/2:null}
const sum=(a,k)=>a.some(x=>x[k]!=null)?a.reduce((n,p)=>n+(+p[k]||0),0):null
const active=t=>!['暂放','归档','已发布'].includes(t.stage),prio=t=>({'★':0,'○':1,'△':2}[t.prio]??3),priority=t=>({'高':0,'中':1,'低':2}[t.priority]??3)
const sortIdeas=(a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||prio(a)-prio(b),sortTasks=(a,b)=>Number(a.done)-Number(b.done)||priority(a)-priority(b)||(a.date||'9999').localeCompare(b.date||'9999')
const hasCC=p=>String(p.source||'').startsWith('ChatCut'),older=p=>hasCC(p)?p.priorMetrics:null
const fanBase=p=>older(p)?.fans!=null?older(p).plays:p.plays,fanRate=p=>ratio(p.fans,fanBase(p))
const byDate=(a,b)=>b.date.localeCompare(a.date)
const matches=(r,q)=>!q||[r.title,r.ccTitle,r.id,r.line,r.note,r.judgment,r.file,r.platform,r.category,r.script,r.topic,r.method].join(' ').toLowerCase().includes(q.trim().toLowerCase())
const getProfile=d=>({studio:'Ryan Studio',creator:'创作者',tagline:'个人自媒体工作台',lines:defaultLines,chatcutAccounts:[],demo:false,...(d?.profile||{})})
const getLines=d=>{let l=getProfile(d).lines;return Array.isArray(l)&&l.length?l:defaultLines}
const newTopic=(title='',line=defaultLines[0])=>({id:'T-'+id().slice(0,6).toUpperCase(),title,line,stage:'选题',status:'没写',prio:'○',date:''})
const newTask=(title='',topic='')=>({id:id(),title,topic,priority:'中',date:today(),done:false})
const newNote=(kind='对标研究')=>({id:id(),kind,title:'',note:'',state:kind==='创作实验'?'待验证':'收藏'})
const newPost=(t,pf=PF[0])=>({id:id(),group:t?.id||id(),topic:t?.id||'',title:t?.title||'',platform:pf,date:today(),data_asof:today(),history:[],source:'手动记录'})
const op=(part,item,remove=false)=>({part,item,remove})
const call=async(url,body)=>{let r=await fetch('/api/'+url,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json','X-Ryan':'1'},body:JSON.stringify(body)});if(!r.ok){let x=await r.json().catch(()=>null);throw Error(x?.detail||'请求失败，请检查本地服务。')}return r.json()}
const C=createContext(),ctx=()=>useContext(C)

function Btn({icon:I,children,onClick,cl='',...rest}){return <button type="button" className={'btn '+cl+(!children?' icon':'')} onClick={onClick} {...rest}>{I&&<I size={16}/>}{children}</button>}
function Tag({children,tone=''}){return <span className={'tag '+tone}>{children}</span>}
const tone=s=>({'待录制':'orange','待审核':'violet','写稿中':'blue','待发布':'green','已发布':'green','待核实':'orange','高':'red','中':'orange','低':'blue','剪辑中':'blue','验证中':'blue','已完成':'green'}[s]||'')
function Pick({value,onChange,options,cl='',...rest}){return <label className={'pick '+cl}><select value={value||''} onChange={e=>onChange(e.target.value)} {...rest}>{options.map(v=>Array.isArray(v)?<option value={v[0]} key={v[0]}>{v[1]}</option>:<option key={v}>{v}</option>)}</select><ChevronDown size={14}/></label>}
function Seg({items,value,change}){return <div className="seg">{items.map(x=><button key={x} className={x===value?'selected':''} onClick={()=>change(x)}>{x}</button>)}</div>}
function Empty({children='暂无记录',action}){return <div className="empty"><Layers3 size={27}/><span>{children}</span>{action}</div>}
function Picon({p}){return <span className={'platform pf'+PF.indexOf(p)} title={p}>{p==='抖音'?<svg viewBox="0 0 24 24" width="17" height="17"><path fill="currentColor" d="M14 3h3c0 2.6 1.9 4 4.5 4.3v3.2c-1.7 0-3.4-.7-4.5-1.6v6.6a6 6 0 1 1-7-6v3.4a2.8 2.8 0 1 0 3.6 2.6V3Z"/></svg>:p==='视频号'?'∞':p==='小红书'?'小红书':'B'}</span>}
function SearchBox({value,set,placeholder='搜索标题或编号'}){return <label className="search"><Search size={16}/><input value={value} onChange={e=>set(e.target.value)} placeholder={placeholder}/>{value&&<button onClick={()=>set('')}><X size={15}/></button>}</label>}
function Header({title,sub,children}){return <div className="heading"><div><h1>{title}</h1>{sub&&<p>{sub}</p>}</div><div className="row">{children}</div></div>}
function CardTitle({children,action}){return <div className="cardTitle"><h2>{children}</h2>{action}</div>}
function More({page,children='查看全部'}){const {go}=ctx();return <button className="textbtn" onClick={()=>go(page)}>{children}<ChevronRight size={14}/></button>}

function TaskRow({t,mini=false}){
  const {edit,save}=ctx()
  return <div className={'task '+(t.done?'done':'')}>
    <button className="check" aria-label={t.done?'取消完成':'标记完成'} onClick={()=>save([op('tasks',{...t,done:!t.done})],t.done?'任务已恢复':'已完成一项任务')}>{t.done?<CheckCircle2 size={18}/>:<Circle size={18}/>}</button>
    <button className="grow clip" onClick={()=>edit('tasks',t)}><b>{t.title}</b>{!mini&&<small>{t.note}</small>}</button>
    {!mini&&<small>{t.topic}</small>}
    {!mini&&<small className={t.date&&t.date<today()&&!t.done?'warn':''}>{md(t.date)}</small>}
    <Tag tone={tone(t.priority)}>{t.priority}优先</Tag>
  </div>
}

function Tasks(){
  const {d,edit}=ctx(),[view,set]=use('全部')
  let a=d.tasks.filter(x=>view==='全部'||x.done===(view==='已完成')).sort(sortTasks)
  return <>
    <Header title="任务清单" sub={'还有 '+d.tasks.filter(t=>!t.done).length+' 项待完成'}>
      <Btn icon={Plus} cl="primary" onClick={()=>edit('tasks',newTask())}>新建任务</Btn>
    </Header>
    <div className="card pad">
      <Seg items={['全部','待处理','已完成']} value={view} change={set}/>
      {a.map(t=><TaskRow t={t} key={t.id}/>)}
      {!a.length&&<Empty/>}
    </div>
  </>
}

function Home(){
  const {d,edit,go,save,reset}=ctx()
  const prof=getProfile(d),lines=getLines(d)
  let tasks=[...d.tasks].sort(sortTasks),f=tasks.find(t=>!t.done),topic=d.topics.find(x=>x.id===f?.topic),done=tasks.filter(t=>t.done).length
  let dt=new Date(),hh=dt.getHours(),greet=hh<6?'夜深了':hh<12?'早上好':hh<18?'下午好':'晚上好'
  return <>
    <Header title={<>{greet}，<strong>{prof.creator}</strong></>} sub={dt.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'})+'　·　'+(tasks.length>done?'还有 '+(tasks.length-done)+' 项待办':'今天的任务已完成')}>
      <Btn icon={Upload} onClick={()=>go('sync')}>导入数据</Btn>
      <Btn icon={Plus} cl="primary" onClick={()=>edit('topics',newTopic('',lines[0]))}>新建选题</Btn>
    </Header>
    {prof.demo&&<div className="info between" style={{marginBottom:18,flexWrap:'wrap'}}>
      <span><b>演示模式</b> · 当前展示的是内置示例数据，熟悉功能后可一键清空并配置你的账号。</span>
      <div className="row">
        <Btn cl="flat" onClick={()=>go('settings')}>自定义品牌与内容线</Btn>
        <Btn onClick={()=>reset('empty')}>清空演示数据</Btn>
      </div>
    </div>}
    <div className="duo lead">
      <section className="focus"><div className="focusinner">
        <span className="eyebrow"><i/> {f?'优先处理':'今日任务已完成'}{f?.date&&<span className="duedate"><Clock3 size={13}/>{f.date===today()?'今天':md(f.date)}</span>}</span>
        <h2>{f?.title||'准备下一个选题'}</h2>
        <p>{f?.note||'从选题库里选一个想讲的故事。'}</p>
        <div className="row">
          <Btn cl="bright" onClick={()=>topic?edit('topics',topic):f?edit('tasks',f):go('ideas')}>{topic?'查看选题':f?'任务详情':'打开选题库'}<ArrowRight size={15}/></Btn>
          {f&&<Btn cl="glass" icon={Check} onClick={()=>save([op('tasks',{...f,done:true})],'任务已完成')}>完成</Btn>}
        </div>
      </div></section>
      <section className="card miniTasks">
        <CardTitle action={<Btn cl="flat" icon={Plus} title="添加任务" onClick={()=>edit('tasks',newTask())}/>}>任务清单 <small>{done} / {tasks.length}</small></CardTitle>
        {tasks.slice(0,4).map(t=><TaskRow key={t.id} t={t} mini/>)}
        {!tasks.length&&<Empty/>}
        <div className="taskFooter"><div className="progress"><i style={{width:(done/(tasks.length||1)*100)+'%'}}/></div><More page="tasks"/></div>
      </section>
    </div>
    <Analytics home/>
  </>
}

const baseMetrics=[['plays','累计播放',Play,'#6896ff'],['fans','作品涨粉',UserRoundPlus,'#49d3b1'],['favs','累计收藏',Bookmark,'#b296ff'],['w5','5 秒完播中位',Clock3,'#ffa765']]
function pathFor(a,w,h,pad=0,maximum=0){let mx=maximum||Math.max(1,...a),xs=a.map((v,i)=>[a.length===1?w/2:pad+i*(w-pad*2)/Math.max(1,a.length-1),h-pad-(h-2*pad)*v/mx]);let path=xs.map(([x,y],i)=>{if(!i)return 'M'+x+','+y;let [px,py]=xs[i-1],l=(x-px)*.32;return 'C'+(px+l)+' '+py+' '+(x-l)+' '+y+' '+x+' '+y}).join(' ');return {xs,path}}
function Spark({a,col,k}){const {path}=pathFor(a,100,38,2);return <svg className="spark" viewBox="0 0 100 38" preserveAspectRatio="none"><defs><linearGradient id={'s'+k} x2="0" y2="1"><stop stopColor={col} stopOpacity=".3"/><stop offset="1" stopColor={col} stopOpacity="0"/></linearGradient></defs><path d={path+' L98 38H2Z'} fill={'url(#s'+k+')'}/><path stroke={col} strokeWidth="2" fill="none" d={path}/></svg>}

function Chart({data,k,col}){
  const {edit}=ctx(),[over,hover]=use(null)
  const a=data.filter(p=>p[k]!=null),val=v=>k==='w5'?percent(v):fmt(v),box=useRef()
  if(!a.length)return <Empty>当前范围缺少这项指标</Empty>
  let raw=Math.max(...a.map(x=>x[k]),0.01),scale=10**Math.floor(Math.log10(raw)),mx=Math.ceil(raw/scale*2)*scale/2
  let {xs,path}=pathFor(a.map(p=>p[k]),700,164,0,mx),marks=a.length<=10?a.map((x,i)=>i):[0,1,2,3,4,5,6].map(j=>Math.round(j*(a.length-1)/6))
  let tip=a[over]
  return <div className="plot" style={{'--col':col}}><div ref={box} className="graph" onMouseMove={e=>{const r=box.current.getBoundingClientRect();hover(Math.min(a.length-1,Math.max(0,Math.round((e.clientX-r.left)/r.width*(a.length-1)))))}} onMouseLeave={()=>hover(null)} onClick={()=>tip&&edit('posts',tip)}>
    {[0,1,2,3,4].map(i=><div key={i} className="gridline" style={{top:i*25+'%'}}><small>{k==='w5'?percent(mx*(4-i)/4):fmt(mx*(4-i)/4,0)}</small></div>)}
    <svg className="chart" viewBox="0 0 700 164" preserveAspectRatio="none"><defs><linearGradient id="fill" x2="0" y2="1"><stop stopColor={col} stopOpacity=".36"/><stop offset="1" stopColor={col} stopOpacity=".015"/></linearGradient></defs><path d={path+' L700 164 H0Z'} fill="url(#fill)"/><path d={path} fill="none" stroke={col} strokeWidth="2.5" vectorEffect="non-scaling-stroke"/></svg>
    {xs.map(([x,y],i)=>(a.length<16||over===i||i===a.length-1)&&<i key={i} className={'dot '+(i===over||i===a.length-1?'hot':'')} style={{top:y/164*100+'%',left:x/7+'%'}}/>)}
    {marks.map(i=><small className="tick" key={i} style={{left:xs[i][0]/7+'%'}}>{md(a[i].date)}</small>)}
    {tip&&<div className="graphTip" style={{left:Math.max(16,Math.min(84,xs[over][0]/7))+'%'}}><small>{tip.platform} · {md(tip.date)} 发布</small><div className="clip">{tip.title}</div><b>{val(tip[k])}</b></div>}
  </div></div>
}

function Cover({p}){
  let t=String(p.title||''),h=0
  for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))>>>0
  let index=h%6,short=t.replace(/^[\s《【\[]+/,'').slice(0,4)||'作品'
  return <div title="按标题生成的识别图" className={'cover c'+index} aria-hidden="true"><span>{short}</span></div>
}

function Recent({rows}){
  let {edit}=ctx()
  return <section className="card recent">
    <CardTitle action={<More page="posts"/>}>近期作品</CardTitle>
    {rows.slice(0,5).map(p=><button className="recentrow" key={p.id} onClick={()=>edit('posts',p)}><Cover p={p}/><div className="grow clip"><b>{p.title}</b><small>{p.platform} · {md(p.date)}</small></div><span><Play size={12}/>{fmt(p.plays)}</span></button>)}
    {!rows.length&&<Empty/>}
  </section>
}

const engagementMetrics=[baseMetrics[0],['likes','累计点赞',Heart,'#49d3b1'],['comments','累计评论',MessageCircle,'#b296ff'],['shares','累计转发',Share2,'#ffa765']]
function Analytics({home=false}){
  const [kind,viewAs]=use('作品表现'),metrics=kind==='作品表现'?baseMetrics:engagementMetrics
  const {d,go,ask}=ctx(),[platform,pf]=use('抖音'),[range,set]=use('9'),[k,metric]=use('plays')
  let rows=d.posts.filter(p=>p.platform===platform||platform==='全部平台').sort(byDate).slice(0,+range||undefined)
  let latest=rows.map(p=>p.data_asof).sort().pop(),ascending=[...rows].reverse(),m=metrics.find(x=>x[0]===k)||metrics[0]
  let fansBest=[...rows].filter(p=>fanRate(p)!=null).sort((a,b)=>fanRate(b)-fanRate(a))[0]
  let oldDates=rows.filter(p=>older(p)&&(p.fans!=null||p.w5!=null)).map(p=>older(p).data_asof).sort(),cached=rows.some(p=>p.source==='ChatCut · 缓存')
  let controls=<>
    <Pick value={kind} onChange={v=>{viewAs(v);metric('plays')}} options={['作品表现','互动数据']} aria-label="指标组"/>
    <Pick value={platform} onChange={pf} options={[...PF,'全部平台']} aria-label="选择平台"/>
    <Pick value={range} onChange={set} options={[['9','最近 9 条'],['15','最近 15 条'],['30','最近 30 条'],['0','全部作品']]} aria-label="作品范围"/>
  </>
  return <>
    {home?<div className="sectionhead"><div><h2>作品表现</h2><small>{latest?'最近快照 '+latest.replaceAll('-','.'):'暂无数据'}</small></div><div className="row">{controls}</div></div>:<Header title="数据分析" sub={latest?'按发布日期排列 · 共 '+rows.length+' 条 · 最近快照 '+latest:'暂无记录'}>{controls}</Header>}
    {rows.length?<>
      <div className="kpis">{metrics.map(([key,label,I,col])=>{let a=ascending.map(p=>p[key]).filter(x=>x!=null);return <button key={key} style={{'--col':col}} className={'card kpi '+(key===k?'chosen':'')} onClick={()=>metric(key)}><span><I size={16}/>{label}{a.length<rows.length&&<small title="有此指标的作品数 / 当前作品数"> {a.length}/{rows.length}</small>}</span><strong className={sum(rows,key)>=1000000?'long':''}>{key==='w5'?percent(med(a)):fmt(sum(rows,key))}</strong>{a.length>1&&<Spark a={a} col={col} k={key}/>}</button>})}</div>
      {(cached||(kind==='作品表现'&&oldDates.length>0))&&<div style={{margin:'12px 0 0',lineHeight:1.6}}><small>{cached?'含登录过期时的缓存。 ':''}{kind==='作品表现'&&oldDates.length?'涨粉、留存沿用平台报表（截至 '+oldDates.at(-1)+'），千播涨粉按同期播放量计算。':''}</small></div>}
      <div className="duo charts">
        <section className="card chartCard"><CardTitle action={<More page={home?'stats':'posts'}>{home?'详细分析':'作品库'}</More>}>单条{({plays:'播放量',fans:'涨粉数',favs:'收藏量',w5:'5 秒完播率',likes:'点赞数',comments:'评论数',shares:'转发数'})[k]}</CardTitle><small><i style={{background:m[3]}} className="legend"/>按发布时间排序 · {rows.filter(r=>r[k]!=null).length} 条有数据</small><Chart data={ascending} k={k} col={m[3]}/></section>
        <Recent rows={rows}/>
      </div>
      {kind==='作品表现'&&fansBest&&<div className="insight card"><Sparkles size={20}/><div className="grow"><h3>复盘提示</h3><p>《{fansBest.title}》每千次播放涨粉 {fmt(fanRate(fansBest)*1000,2)}，在这组有数据的作品中最高（统计于 {older(fansBest)?.data_asof||fansBest.data_asof}）。可以对比它和同类内容的开头与演示方式。</p></div><Btn onClick={()=>ask('数据复盘',fansBest)}>交给 AI 深挖<ArrowUpRight size={15}/></Btn></div>}
      {!home&&<GroupTable rows={rows}/>}
    </>:<div className="card"><Empty action={<Btn icon={Upload} onClick={()=>go('sync')}>导入报表</Btn>}>{platform}尚无作品数据</Empty></div>}
  </>
}

function GroupTable({rows}){
  const [by,set]=use('内容类型')
  let key=by==='内容类型'?'category':'platform',groups=[...new Set(rows.map(p=>p[key]||'未分类'))]
  return <section className="card pad">
    <CardTitle action={<Seg items={['内容类型','发布平台']} value={by} change={set}/>}>分组表现</CardTitle>
    <div className="tablewrap"><table><thead><tr>{[by,'条数','播放中位','千播涨粉中位','收藏率中位','5 秒完播中位','2 秒跳出中位'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>
      {groups.map(g=>{let a=rows.filter(p=>(p[key]||'未分类')===g);return <tr key={g}><td>{g}</td><td>{a.length}</td><td>{fmt(med(a.map(p=>p.plays)))}</td><td>{fmt(med(a.map(p=>fanRate(p)!=null?fanRate(p)*1000:null)),2)}</td><td>{percent(med(a.map(p=>ratio(p.favs,p.plays))))}</td><td>{percent(med(a.map(p=>p.w5)))}</td><td>{percent(med(a.map(p=>p.j2)))}</td></tr>})}
    </tbody></table></div>
  </section>
}

function Ideas(){
  const {d,edit}=ctx(),[q,set]=use(''),[view,choose]=use('待做'),[line,pick]=use('全部内容线'),[status,filter]=use('全部稿件')
  const lines=getLines(d)
  let ts=d.topics,open=ts.filter(active)
  let items=ts.filter(t=>(view==='全部'||(view==='待做'?active(t):t.stage===view))&&(line==='全部内容线'||line===t.line)&&(status==='全部稿件'||(status==='有正文'?t.draft:!t.draft))&&matches(t,q)).sort(sortIdeas)
  return <>
    <Header title="选题库" sub={ts.length+' 条选题 · '+open.length+' 条待做 · '+open.filter(t=>t.draft).length+' 条待做有正文'}>
      <Btn icon={Plus} cl="primary" onClick={()=>edit('topics',newTopic(q,lines[0]))}>新建选题</Btn>
    </Header>
    <div className="toolbar">
      <Seg items={['待做','暂放','已发布','归档','全部']} value={view} change={choose}/>
      <div className="row"><Pick value={line} options={['全部内容线',...lines]} onChange={pick}/><Pick value={status} options={['全部稿件','有正文','无正文']} onChange={filter}/><SearchBox value={q} set={set}/></div>
    </div>
    <section className="card tablewrap"><table><thead><tr>{['编号','选题 · '+items.length,'优先级','阶段','稿件','截止日期'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>
      {items.map(t=><tr className="linked" key={t.id} onClick={()=>edit('topics',t)}><td className="num">{t.id}</td><td className="titlecol"><b>{t.title}</b><small>{[t.line,t.judgment||t.note].filter(Boolean).join(' · ')}</small></td><td><span className={t.prio==='★'?'gold':''}>{t.prio||'—'}</span></td><td><Tag tone={tone(t.stage)}>{t.stage}</Tag></td><td>{t.draft?'有正文':active(t)&&t.status&&t.status!=='没写'?'待补正文':t.status==='已发布'?'已发布':'—'}</td><td>{md(t.date)}</td></tr>)}
    </tbody></table>{!items.length&&<Empty>没有匹配的选题</Empty>}</section>
  </>
}

function Production(){
  const {d,edit,save}=ctx(),[drag,set]=use(null),lines=getLines(d)
  let ts=d.topics.filter(t=>active(t)&&t.stage!=='选题')
  return <>
    <Header title="制作看板" sub={ts.length+' 条制作中 · 拖动卡片切换阶段，点击卡片编辑稿件'}>
      <Btn icon={Plus} cl="primary" onClick={()=>edit('topics',{...newTopic('',lines[0]),stage:'写稿中'})}>新建项目</Btn>
    </Header>
    <div className="kanban">{stages.slice(1,7).map(s=>{let a=ts.filter(t=>t.stage===s).sort(sortIdeas);return <div key={s} className="lane" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(drag&&drag.stage!==s)save([op('topics',{...drag,stage:s})],'已移到'+s);set(null)}}><div className="between"><Tag tone={tone(s)}>{s} · {a.length}</Tag><Btn cl="flat" icon={Plus} title={'添加到'+s} onClick={()=>edit('topics',{...newTopic('',lines[0]),stage:s})}/></div>{a.map(t=><button className="kan card" key={t.id} draggable onDragStart={e=>{set(t);e.dataTransfer.setData('text/plain',t.id)}} onDragEnd={()=>set(null)} onClick={()=>edit('topics',t)}><div className="between"><small>{t.id}　{t.line}</small><GripVertical size={14}/></div><h3>{t.title}</h3><p>{t.next}</p><div className="between"><small>{md(t.date)}</small>{t.draft&&<FileText size={14}/>}</div></button>)}{!a.length&&<div className="drop">拖到这里</div>}</div>})}</div>
  </>
}

function Plan(){
  const {d,edit}=ctx(),[start,set]=use(today().slice(0,7)+'-01'),[filter,pick]=use('全部'),[detail,select]=use(today()),lines=getLines(d)
  const first=offset(start,-((new Date(start+'T12:00:00').getDay()+6)%7)),calendar=Array.from({length:42},(_,i)=>offset(first,i))
  const move=dir=>{let date=new Date(start+'T12:00:00');date.setMonth(date.getMonth()+dir);set(local(date));select(local(date))}
  const entries=s=>[...d.topics.filter(t=>t.date===s&&active(t)&&filter!=='已发布').map(x=>['topics',x]),...d.posts.filter(p=>p.date===s&&filter!=='计划').map(x=>['posts',x])]
  return <>
    <Header title="发布排期" sub="按日期规划选题截止日与已发布作品，点击任意日期调整。">
      <Btn cl="primary" icon={Plus} onClick={()=>edit('topics',{...newTopic('',lines[0]),date:detail})}>新建排期</Btn>
    </Header>
    <div className="toolbar">
      <div className="row"><Btn icon={ChevronLeft} title="上月" onClick={()=>move(-1)}/><h2>{start.slice(0,4)} 年 {+start.slice(5,7)} 月</h2><Btn icon={ChevronRight} title="下月" onClick={()=>move(1)}/><Btn onClick={()=>{set(today().slice(0,7)+'-01');select(today())}}>今天</Btn></div>
      <Seg items={['全部','计划','已发布']} value={filter} change={pick}/>
    </div>
    <div className="card cal">{[...'一二三四五六日'].map(x=><small key={x}>周{x}</small>)}{calendar.map(s=><div role="button" tabIndex={0} key={s} className={'day '+(detail===s?'current ':'')+(s.slice(0,7)===start.slice(0,7)?'':'dim')} onClick={()=>select(s)} onKeyDown={e=>e.key==='Enter'&&select(s)}><b className={s===today()?'blueText':''}>{+s.slice(-2)}</b>{entries(s).slice(0,2).map(([k,r])=><button key={r.id} onClick={e=>{e.stopPropagation();edit(k,r)}} className={'event clip '+(k==='topics'?'blue':'green')}>{r.title}</button>)}{entries(s).length>2&&<small>另 {entries(s).length-2} 条</small>}</div>)}</div>
    <section className="card pad gapTop"><CardTitle action={<Pick value="" onChange={v=>{let t=d.topics.find(x=>x.id===v);if(t)edit('topics',{...t,date:detail})}} options={[['','从选题库添加'],...d.topics.filter(active).map(t=>[t.id,t.id+' · '+t.title.slice(0,20)])]}/>}>{detail}</CardTitle>{entries(detail).map(([k,r])=><button key={r.id} className="result" onClick={()=>edit(k,r)}><Tag tone={k==='topics'?'blue':'green'}>{r.platform||r.stage}</Tag>{r.title}</button>)}{!entries(detail).length&&<p>这一天还没有安排。</p>}</section>
  </>
}

function Posts(){
  const {d,edit}=ctx(),[q,set]=use(''),[pf,choose]=use('全部平台'),[sort,by]=use('发布时间'),[mode,change]=use('发布明细')
  const val=p=>sort==='千播涨粉'?(fanRate(p)??-1):p[{'播放量':'plays','涨粉数':'fans','收藏数':'favs'}[sort]]??-1
  let a=d.posts.filter(p=>(pf==='全部平台'||pf===p.platform)&&matches(p,q)).sort(sort==='发布时间'?byDate:(x,y)=>val(y)-val(x)),groups=[...new Set(a.map(x=>x.group))]
  return <>
    <Header title="作品库" sub={d.posts.length+' 条发布记录 · 支持多平台同作品横向对比'}>
      <Btn icon={Plus} cl="primary" onClick={()=>edit('posts',newPost())}>补录作品</Btn>
    </Header>
    <div className="toolbar">
      <Seg value={mode} change={change} items={['发布明细','跨平台对比']}/>
      <div className="row"><Pick value={pf} onChange={choose} options={['全部平台',...PF]}/><Pick value={sort} onChange={by} options={['发布时间','播放量','涨粉数','收藏数','千播涨粉']}/><SearchBox value={q} set={set}/></div>
    </div>
    <section className="card tablewrap"><table><thead><tr>{(mode==='发布明细'?['作品 · '+a.length,'发布时间','播放','涨粉','千播涨粉','收藏率','5 秒完播','2 秒跳出']:['作品组 · '+groups.length,...PF.map(p=>p+' 播放')]).map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>
      {mode==='发布明细'?a.map(p=><tr className="linked" key={p.id} onClick={()=>edit('posts',p)}><td className="titlecol"><div className="flex"><Picon p={p.platform}/><div className="clip"><b>{p.title}</b><small>{p.category||p.platform}　{p.topic}{p.source==='ChatCut · 缓存'?' · 缓存':older(p)?.fans!=null?' · 涨粉截至 '+md(older(p).data_asof):''}</small></div></div></td><td>{p.date}</td><td>{fmt(p.plays)}</td><td>{fmt(p.fans)}</td><td>{fanRate(p)!=null?fmt(1000*fanRate(p),2):'—'}</td><td>{percent(ratio(p.favs,p.plays))}</td><td>{percent(p.w5)}</td><td>{percent(p.j2)}</td></tr>):groups.map(g=>{let r=d.posts.filter(p=>p.group===g);return <tr key={g}><td className="titlecol"><b>{r[0].title}</b><small>{r.length} 条发布</small></td>{PF.map(p=><td key={p}>{r.filter(v=>v.platform===p).length?r.filter(v=>v.platform===p).map(v=><button className="textbtn" key={v.id} onClick={()=>edit('posts',v)}>{fmt(v.plays)}<ChevronRight size={13}/></button>):'—'}</td>)}</tr>})}
    </tbody></table>{!a.length&&<Empty/>}</section>
  </>
}

function Notes({lab}){
  const {d,edit}=ctx(),[q,set]=use(''),[kind,choose]=use('全部')
  let a=d.notes.filter(n=>(n.kind==='创作实验')===!!lab&&matches(n,q)&&(kind==='全部'||n.kind===kind))
  return <>
    <Header title={lab?'创作实验室':'对标与素材'} sub={lab?'从一次改变开始，记录样本和结果。':'保存对标作品、参考链接、素材路径和可复用的提示词。'}>
      <Btn icon={Plus} cl="primary" onClick={()=>edit('notes',newNote(lab?'创作实验':kind==='全部'?'对标研究':kind))}>{lab?'添加实验':'添加资料'}</Btn>
    </Header>
    <div className="toolbar">{!lab&&<Seg items={['全部','对标研究','素材','提示词']} value={kind} change={choose}/>}<SearchBox value={q} set={set} placeholder="搜索内容"/></div>
    <div className="noteGrid">{a.map(t=><button key={t.id} className="card pad note" onClick={()=>edit('notes',t)}><div className="between"><Tag tone="blue">{lab?t.state:t.kind}</Tag><SquarePen size={16}/></div><h2>{t.title}</h2><p>{t.note}</p>{t.result&&<small>{t.result}</small>}</button>)}</div>
    {!a.length&&<div className="card"><Empty>还没有匹配的记录</Empty></div>}
  </>
}

function Field({label,children,wide=false}){return <label className={'field '+(wide?'wide':'')}><span>{label}</span>{children}</label>}
const names={topics:'选题',posts:'作品',tasks:'任务',notes:'资料'}

function Editor({part,item,close}){
  const {d,edit,save,ask,toast}=ctx(),[r,set]=use(item),[tab,see]=use('基本信息'),[confirm,del]=use(false),lines=getLines(d)
  let isTopic=part==='topics',isPost=part==='posts',isNote=part==='notes',isTask=part==='tasks',isLab=isNote&&r.kind==='创作实验',old=d[part].find(x=>x.id===r.id)
  const change=(k,v)=>set(x=>({...x,[k]:v}))
  const input=(k,label,opts={},wide=false)=><Field key={k} label={label} wide={wide}><input {...opts} value={r[k]??''} onChange={e=>change(k,e.target.value)}/></Field>
  const txt=(k,label,rows=3)=><Field label={label} wide><textarea rows={rows} value={r[k]||''} onChange={e=>change(k,e.target.value)}/></Field>
  const pick=(k,label,options,wide=false)=><Field label={label} wide={wide}><Pick value={r[k]} onChange={v=>change(k,v)} options={options}/></Field>
  const related=isTopic?d.posts.filter(p=>p.topic===r.id):d.posts.filter(p=>p.group===r.group&&p.id!==r.id)
  const lineOptions=[...new Set(['',...lines,...(r.line?[r.line]:[])])]
  const work=async()=>{
    let data={...r}
    if(!data.title.trim())return toast('请填写标题')
    if(isPost){
      if(!r.date||!r.data_asof||r.date>r.data_asof)return toast('请核对发布日期与数据日期')
      for(let k of ['plays','fans','likes','comments','favs','shares','j2','w5','completion','ctr']){
        if(r[k]==null||r[k]===''){data[k]=null;continue}
        if(!Number.isFinite(+r[k])||(+r[k]<0&&k!=='fans')||(['j2','w5','completion','ctr'].includes(k)&&+r[k]>1))return toast('请检查数值和百分比范围')
        data[k]=+r[k]
      }
      if(data.plays==null&&!(old&&old.plays==null))return toast('请填写播放量')
      if(old&&old.data_asof>data.data_asof)return toast('不能以较早日期覆盖新数据')
      if(old&&['plays','likes','comments','favs','shares','fans','j2','w5','data_asof'].some(k=>(old[k]??null)!==data[k])){
        let {draft,history,versions,...snap}=old
        data.history=[...(old.history||[]),snap]
        data.source='手动更新'
      }
      if(data.topic&&data.topic!==old?.topic)data.group=data.topic
      if(old?.topic&&!data.topic&&data.group===old.topic)data.group=data.id
    }
    if(isTopic&&data.draft&&data.status==='没写')data.status='有稿可改'
    let ops=[op(part,data)]
    if(isPost&&data.topic){
      let t=d.topics.find(x=>x.id===data.topic)
      if(t&&t.stage!=='已发布')ops.push(op('topics',{...t,stage:'已发布',status:'已发布'}))
    }
    if(await save(ops))close(true)
  }
  const links=d.topics.filter(t=>active(t)||t.id===r.topic||t.stage==='已发布').sort(sortIdeas)
  return <>
    <div className="drawerHead"><div className="row"><Tag tone="blue">{old?isTopic?r.id:'编辑':'新建'}</Tag><h2>{isLab?'创作实验':names[part]+(old?'详情':'')}</h2></div><Btn cl="flat" icon={X} title="关闭" onClick={()=>close()}/></div>
    <div className="drawerbody">
      {(isTopic||isPost)&&<Seg items={['基本信息','稿件正文',isPost?'快照与关联':'关联作品']} value={tab} change={see}/>}
      {tab==='基本信息'?<div className="form">
        {input('title',isLab?'实验假设':'标题',{placeholder:'输入标题',autoFocus:!old},true)}
        {isTopic&&<>
          {pick('stage','制作阶段',stages)}
          {pick('line','内容线',lineOptions)}
          {pick('prio','优先级',[['★','★ 先做'],['○','○ 其次'],['△','△ 有空再做'],['—','未设置'],['','未分级']])}
          {input('date','计划截止',{type:'date'})}
          {input('next','下一步',{placeholder:'具体到一个动作'},true)}
          {txt('judgment','核心判断',3)}
          {txt('method','观众能带走什么',3)}
          {txt('note','制作备注',3)}
          {input('materials','素材与成片路径',{},true)}
        </>}
        {(isTask||isNote||isPost)&&pick('topic',isPost?'关联选题（保存后标为已发布）':'关联选题',[['','不关联'],...links.map(t=>[t.id,t.id+'　'+t.title])],true)}
        {isTask&&<>{pick('priority','优先级',['高','中','低'])}{input('date','截止日期',{type:'date'})}{txt('note','任务说明',5)}<label className="flex"><input type="checkbox" checked={r.done} onChange={e=>change('done',e.target.checked)}/>已完成</label></>}
        {isNote&&<>{isLab?pick('state','验证状态',['待验证','验证中','已完成','已暂停']):pick('kind','资料类型',['对标研究','素材','提示词'])}{input('url','参考链接或文件路径',{},true)}{txt('note',isLab?'验证方法、样本和指标':'内容与笔记',8)}{isLab&&txt('result','观察结果与下一步',4)}</>}
        {isPost&&<>
          {pick('platform','平台',PF)}
          {input('category','内容类型')}
          {input('date','发布日期',{type:'date'})}
          {input('data_asof','数据日期',{type:'date'})}
          {[['plays','播放量'],['fans','涨粉数'],['likes','点赞数'],['favs','收藏数'],['comments','评论数'],['shares','分享数']].map(([k,l])=>input(k,l,{type:'number',step:1}))}
          {[['w5','5 秒完播'],['j2','2 秒跳出'],['completion','整体完播'],['ctr','封面点击率']].map(([k,l])=><Field label={l+'（%）'} key={k}><input type="number" min="0" max="100" step="any" value={r[k]!=null?+(r[k]*100).toFixed(5):''} onChange={e=>change(k,e.target.value===''?null:+e.target.value/100)}/></Field>)}
          {input('url','作品链接',{},true)}
          {txt('note','复盘备注')}
          <small className="wide">来源 · {r.source||'未标注'}　{r.length}</small>
        </>}
        {r.url&&/^https?:\/\//i.test(r.url)&&<a href={r.url} target="_blank" rel="noreferrer" className="textbtn">打开链接 <ExternalLink size={14}/></a>}
      </div>:tab==='稿件正文'?<div className="stack">
        <div className="info"><b>{r.draft?'工作台副本（保留最近 8 份修改历史）':'暂无正文'}</b><p>{r.file||r.script||'可在下方直接撰写或粘贴文稿。'}</p></div>
        {txt('draft','正文 · '+(r.draft||'').length+' 字',20)}
        <div className="row">
          <Btn icon={Copy} onClick={()=>navigator.clipboard.writeText(r.draft||'').then(()=>toast('已复制正文'))}>复制正文</Btn>
          {r.versions?.length>0&&<Pick options={[['','查看旧版本'],...r.versions.map((s,i)=>[String(i),s.at.replace('T',' ')])]} onChange={v=>v!==''&&change('draft',r.versions[v].draft)}/>}
        </div>
      </div>:<div className="stack">
        {isPost&&<><p>选择同一作品在其他平台的发布记录，将它们归在一组。选题关联变更时，以选题编号为准。</p><Pick value={r.group} onChange={v=>change('group',v)} options={[[r.id,'独立作品'],...[...new Set(d.posts.map(p=>p.group))].filter(g=>g!==r.id).map(g=>[g,d.posts.find(p=>p.group===g).title])]}/></>}
        <h3>关联作品</h3>
        {related.map(p=><button key={p.id} className="result" onClick={()=>edit('posts',p)}><Picon p={p.platform}/><span className="grow clip">{p.title}</span>{fmt(p.plays)} 播放</button>)}
        {!related.length&&<p>暂无关联记录。</p>}
        {isTopic&&old&&<div className="row">{PF.map(p=><Btn key={p} onClick={()=>edit('posts',newPost(r,p))}><Picon p={p}/>补录{p}</Btn>)}</div>}
        {isPost&&<>
          {hasCC(r)&&<div className="info"><b>{r.source} · {r.ccStamp?.replace('T',' ')}</b>{r.ccTitle&&r.ccTitle!==r.title&&<p>平台标题 · {r.ccTitle}</p>}{older(r)&&<p>涨粉与留存沿用 {older(r).data_asof} 的平台报表，当时播放 {fmt(older(r).plays)}。</p>}{r.plays==null&&<p>看板缺少可靠播放量，暂不计算比率。</p>}{r.source==='ChatCut · 缓存'&&<p>读取时平台登录过期，数据可能滞后。</p>}</div>}
          <h3>历史数据</h3>
          {[r,...[...(r.history||[])].reverse()].map((v,i)=><div className="info" key={i}>{v.data_asof}　{fmt(v.plays)} 播放　{fmt(v.fans)} 涨粉　{fmt(v.favs)} 收藏</div>)}
        </>}
      </div>}
    </div>
    <div className="drawerFoot">
      {(isTopic||isPost)&&<Btn icon={WandSparkles} cl="flat" onClick={()=>ask(isPost?'数据复盘':'口播稿',r)}>AI 助手</Btn>}
      {old&&(isNote||isTask)&&<Btn icon={Trash2} cl="flat" onClick={async()=>{if(!confirm)return del(true);if(await save([op(part,r,true)],'已移除'))close(true)}}>{confirm?'确认移除':'移除'}</Btn>}
      <div className="grow"/>
      <Btn onClick={()=>close()}>取消</Btn>
      <Btn cl="primary" icon={Check} onClick={work}>保存</Btn>
    </div>
  </>
}

function ChatCutReport(){
  const {d,snap,reload,toast}=ctx(),[raw,write]=use(''),[report,show]=use(null),[error,warn]=use(''),[processing,wait]=use(false),cc=d.chatcut
  const read=async()=>{
    wait(true);warn('')
    try{
      const resp=await call('chatcut',{rev:report?report.rev:snap.rev,text:raw,commit:!!report})
      if(report){await reload();write('');show(null);toast('ChatCut 已校对 · 新增 '+resp.added+' · 更新 '+resp.changed+' · 跳过 '+resp.ignored)}
      else show(resp)
    }catch(e){warn(e.message);show(null)}finally{wait(false)}
  }
  return <>
    <div className="divider"/>
    <div className="between"><h3>ChatCut · 帖子快照</h3><Tag tone="blue">{cc?cc.total+' 条':'等待同步'}</Tag></div>
    {cc&&<div className="info"><b>看板时间　{cc.stamp.replace('T',' ')}</b><p>{PF.map(p=>p+' '+(cc.counts[p]??'未接入')).join('　')}</p>
      {cc.expired?.length>0&&<p className="warn">{cc.expired.join('、')}登录已过期，展示缓存。请到 ChatCut 重连。</p>}
      {(cc.protected>0||cc.unknown>0)&&<p>{cc.protected} 条保留原播放数据，{cc.unknown} 条缺少可靠播放量。</p>}
    </div>}
    <p>把仓库里的 <code>docs/COLLABORATION.md</code> 交给 Codex，对它说「同步 ChatCut」，即可自动从桌面看板读取单帖并校对入库。单条涨粉与留存仍以平台后台报表为准。</p>
    <details><summary style={{cursor:'pointer'}}>导入 AI 整理的帖子明细</summary><div className="stack gapTop">
      <textarea rows={4} aria-label="ChatCut 单帖明细" value={raw} disabled={processing} placeholder="只接收去除网址的单帖明细" onChange={e=>{write(e.target.value);show(null);warn('')}}/>
      {report&&<div className="info"><b>共 {report.total} 条 · 新增 {report.added} · 更新 {report.changed} · 跳过 {report.ignored}</b><p>{report.stamp.replace('T',' ')}　{report.expired?.length?report.expired.join('、')+'为缓存':''}</p></div>}
      {error&&<p className="warn">{error}</p>}
      <Btn cl="primary" onClick={read} disabled={processing||!raw.trim()}>{processing?'处理中…':report?'确认同步 ChatCut':'校对 ChatCut'}</Btn>
    </div></details>
  </>
}

function Sync(){
  const {d,snap,toast,reload}=ctx(),[pf,pick]=use(PF[0]),[stamp,asof]=use(today()),[file,put]=use(null),[info,summary]=use(null),[err,error]=use(''),[busy,wait]=use(false)
  const run=async(commit=false)=>{
    if(!file)return
    wait(true);error('')
    try{
      if(file.size>16000000)throw Error('单份文件请控制在 16 MB 内')
      const b64=await new Promise((res,rej)=>{let r=new FileReader();r.onload=()=>res(r.result.split(',')[1]);r.onerror=rej;r.readAsDataURL(file)})
      const report=await call('import',{bytes:b64,name:file.name,platform:pf,stamp,commit,rev:commit?info.rev:snap.rev})
      if(commit){await reload();put(null);summary(null);toast('新增 '+report.added+'，更新 '+report.changed+'，跳过 '+report.ignored)}else summary(report)
    }catch(e){error(e.message);summary(null)}finally{wait(false)}
  }
  function upload(f){put(f);error('');summary(null)}
  return <>
    <Header title="数据接入" sub="支持创作者后台 CSV / XLSX 报表与 ChatCut 看板快照 · 全部保存在本机">
      <a className="btn" href="/api/export/template"><Download size={16}/>Excel 模板</a>
    </Header>
    <div className="platforms">{PF.map(p=>{let a=d.posts.filter(x=>x.platform===p);return <button key={p} className={'card pad '+(pf===p?'selectedCard':'')} onClick={()=>{pick(p);summary(null)}}><div className="row"><Picon p={p}/><b>{p}</b></div><h2>{a.length} 条</h2><small>{d.chatcut?.expired?.includes(p)?'登录过期 · 缓存数据':a.length?'最新数据 '+a.map(x=>x.data_asof).sort().pop():'等待首次导入'}</small></button>})}</div>
    <div className="duo gapTop">
      <section className="card pad stack">
        <h2>导入作品明细</h2>
        <div className="form">
          <Field label="默认平台"><Pick value={pf} options={PF} onChange={v=>{pick(v);summary(null)}}/></Field>
          <Field label="数据截至"><input type="date" value={stamp} onChange={e=>{asof(e.target.value);summary(null)}}/></Field>
        </div>
        <label className="upload" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();upload(e.dataTransfer.files[0])}}>
          <Upload size={24}/><b>{file?.name||'选择或拖入作品报表'}</b><small>CSV / XLSX · 16 MB 以内</small>
          <input hidden type="file" accept=".csv,.xlsx" onChange={e=>{upload(e.target.files[0]);e.target.value=''}}/>
        </label>
        <p>需要标题、发布时间、播放量。按平台作品 ID 或平台、日期、标题匹配。表内平台和数据日期优先，旧日期不会覆盖新记录。</p>
        {err&&<p className="warn">{err}</p>}
        {info&&<div className="info"><b>新增 {info.added}　更新 {info.changed}　跳过 {info.ignored}</b>{info.preview.map((r,i)=><p key={i} className="clip">{r.date} · {r.platform} · {r.title}</p>)}</div>}
        <Btn cl="primary" icon={busy?LoaderCircle:Check} disabled={busy||!file} onClick={()=>run(!!info)}>{busy?'处理中…':info?'确认导入':'预览变更'}</Btn>
      </section>
      <section className="card pad stack">
        <h2>自动导入文件夹</h2>
        <p>把浏览器下载位置选到对应平台的子文件夹。工作台服务每 30 秒检查一次新报表，启动时也会补扫。无数据日期列时采用文件修改日期。</p>
        <div className="info"><code>{snap.inbox}</code></div>
        <div className="row">
          <Btn icon={FolderOpen} onClick={()=>call('folder',{dir:'inbox'}).catch(e=>toast(e.message))}>打开目录</Btn>
          <Btn icon={RefreshCw} onClick={async()=>{try{await call('scan',{});await reload();toast('已检查本地报表')}catch(e){toast(e.message)}}}>立即检查</Btn>
        </div>
        <ChatCutReport/>
      </section>
    </div>
    <section className="card pad gapTop stack">
      <h2>导入记录</h2>
      {[...snap.files,...d.imports.filter(i=>!snap.files.some(f=>f[0].endsWith('/'+i.name))).map(i=>[i.name,i.at,'新增 '+i.added+' · 更新 '+i.changed+' · 跳过 '+i.ignored])].sort((a,b)=>b[1].localeCompare(a[1])).slice(0,20).map(([name,time,msg],i)=><div key={i} className="result"><span className="grow">{name}</span><small>{time.replace('T',' ')}</small><span className={msg.includes('未导入')?'warn':''}>{msg}</span></div>)}
      <p>Ryan Studio 开源版 · 所有业务数据仅存于本机 <code>data/studio.db</code>，不会主动上传到任何云端服务器。</p>
    </section>
  </>
}

const prompts={
  '选题研究':'结合下方的作品表现和待做清单，选出最值得做的 3 条，标明编号、依据、受众痛点和验证成本。不要虚构实时热点。',
  '口播稿':'写一份自然的中文口播稿。开头 5 秒先呈现结果，之后展示具体做法。保留待实测标记。',
  '素材准备':'分段列出拍摄清单、录屏操作、B-roll、画面提示词和需核对素材授权的地方。',
  '平台文案':'分别为抖音、视频号、小红书和 B站拟定标题、简介及封面短句。不要编造结果。',
  '数据复盘':'找出留存与涨粉效率不同的样本。说明证据、数据日期和局限，再给出可验证的改进实验。'
}

function Assistant(){
  let {d,snap,toast,save,ai,edit}=ctx(),[mode,choose]=use(ai.mode||'选题研究'),[selected,select]=use(ai.item?.id||''),[question,set]=use(''),[pending,busy]=use(false),[reply,output]=use(''),[preview,peek]=use(false),[draft,include]=use(false),[fault,error]=use(''),[manual,paste]=use(false),[previous,follow]=use('')
  const list=[...d.topics.filter(active).sort(sortIdeas),...[...d.posts].sort(byDate),...d.topics.filter(x=>!active(x))],t=selected===ai.item?.id?ai.item:list.find(x=>x.id===selected)
  let base=[...d.posts].filter(p=>!t?.platform||p.platform===t.platform).sort(byDate).slice(0,15)
  let ptxt=p=>[p.date,p.platform,p.ccTitle||p.title,p.plays??'—',p.likes??'—',p.comments??'—',p.favs??'—',p.shares??'—',p.data_asof,p.source==='ChatCut · 缓存'?'登录过期时的缓存':'',p.fans??'—',percent(p.w5),percent(p.j2),older(p)?.data_asof||p.data_asof,fanBase(p)??'—'].join(' | ')
  let brief=['创作偏好',d.memory,'任务',prompts[mode],question,previous?'上次回复（续问）\n'+previous.slice(0,4200):'','相关内容',t?[t.id,t.title,t.next,t.judgment,t.note,t.platform?ptxt(t):'',draft?t.draft?.slice(0,14000):''].filter(Boolean).join('\n'):'未指定单条作品','近期发布（发布日期 | 平台 | 标题 | 播放 | 点赞 | 评论 | 收藏 | 转发 | 快照日期 | 备注 | 涨粉 | 5 秒完播 | 2 秒跳出 | 涨粉及留存统计日 | 涨粉同期播放）。千播涨粉只能用最后一列做分母。缺项显示为 — ，缺少涨粉和留存时可分析收藏和转发，说明局限。',...base.map(ptxt),mode==='选题研究'?'待做选题\n'+d.topics.filter(active).sort(sortIdeas).slice(0,45).map(o=>o.id+' '+o.title).join('\n'):''].join('\n')
  async function copy(v){try{await navigator.clipboard.writeText(v);toast('已复制')}catch{toast('请展开任务内容手动复制')}}
  async function record(v){if(!v.trim())return;output(v);await save([op('chats',{id:id(),title:mode+' · '+(t?.title||'全局'),note:v,topic:t?.id,at:new Date().toLocaleString('zh-CN'),prompt:brief})],'已保存到助手记录')}
  async function send(){busy(true);error('');try{let r=await call('ai',{prompt:brief});await record(r.reply)}catch(e){error(e.message)}finally{busy(false)}}
  return <>
    <Header title="AI 助手" sub="生成建议和草稿，由你决定是否采用。"/>
    <div className="duo">
      <section className="card pad stack">
        <h2>创作任务</h2>
        <div className="row">{Object.keys(prompts).map(m=><Btn cl={mode===m?'activeBtn':''} key={m} onClick={()=>choose(m)}>{m}</Btn>)}</div>
        <Field label="关联选题或作品"><Pick value={selected} onChange={v=>{select(v);include(false)}} options={[['','全局分析'],...(ai.item&&!list.some(r=>r.id===ai.item.id)?[[ai.item.id,ai.item.title]]:[]),...list.map(x=>[x.id,(x.platform||x.id)+' · '+x.title])]}/></Field>
        {t?.draft&&<label className="flex"><input type="checkbox" checked={draft} onChange={e=>include(e.target.checked)}/>附带稿件正文（最多 1.4 万字）</label>}
        {previous&&<div className="info"><div className="between"><b>继续上次对话</b><Btn cl="flat" onClick={()=>follow('')}>移除引用</Btn></div><p>{previous.slice(0,100)}…</p></div>}
        <Field label="你的要求"><textarea rows={5} placeholder={prompts[mode]} value={question} onChange={e=>set(e.target.value)}/></Field>
        <div className="info"><button className="between full" onClick={()=>peek(!preview)}>查看将要发送的内容 {preview?<ChevronUp size={15}/>:<ChevronDown size={15}/>}</button>{preview&&<pre>{brief}</pre>}</div>
        <p>点击发送会调用本机 Codex CLI（只读沙箱，消耗本机登录额度）。未安装 Codex 时，可直接点「复制任务」发给 Claude / ChatGPT / Gemini，再把回复粘贴回来。</p>
        <div className="row">
          <Btn icon={pending?LoaderCircle:Send} cl="primary" disabled={!snap.codex||pending} onClick={send}>{pending?'生成中，请留在本页':snap.codex?'发送给 Codex':'未检测到 Codex CLI'}</Btn>
          <Btn icon={Copy} onClick={()=>copy(brief)}>复制任务</Btn>
          <Btn cl="flat" onClick={()=>paste(!manual)}>粘贴回复</Btn>
        </div>
        {fault&&<p className="warn">{fault}</p>}
        {manual&&<Manual onSave={v=>{record(v);paste(false)}}/>}
      </section>
      <section className="card pad stack">
        <h2>助手记录</h2>
        {!d.chats.length&&<p>生成或粘贴的回复会保存在这里，方便之后再用。</p>}
        {d.chats.slice(0,20).map(x=><button key={x.id} className="simple" onClick={()=>{output(x.note);window.requestAnimationFrame(()=>window.scrollTo({top:document.body.scrollHeight,behavior:'smooth'}))}}><b>{x.title}</b><small>{x.at}</small></button>)}
      </section>
    </div>
    {reply&&<section className="card pad gapTop stack">
      <CardTitle action={<div className="row"><Btn onClick={()=>{follow(reply);set('');window.scrollTo({top:0,behavior:'smooth'})}}>继续追问</Btn><Btn icon={Copy} onClick={()=>copy(reply)}>复制</Btn></div>}>助手回复</CardTitle>
      <pre>{reply}</pre>
      <div className="row">
        <Btn onClick={()=>edit('notes',{...newNote('素材'),note:reply,title:mode+' · '+(t?.title||'创作建议')})}>保存为资料</Btn>
        {t&&!t.platform&&<Btn onClick={()=>edit('topics',{...t,draft:reply})}>打开为候选稿</Btn>}
      </div>
    </section>}
  </>
}

function Manual({onSave}){let [v,set]=use('');return <><textarea placeholder="粘贴外部助手回复" rows={6} value={v} onChange={e=>set(e.target.value)}/><Btn disabled={!v.trim()} onClick={()=>onSave(v)}>保存回复</Btn></>}

function Settings(){
  let {snap,d,save,theme,switchTheme,reload,toast,reset}=ctx()
  const prof=getProfile(d)
  const [studio,setStudio]=use(prof.studio)
  const [creator,setCreator]=use(prof.creator)
  const [tagline,setTagline]=use(prof.tagline)
  const [lineText,setLineText]=use((prof.lines||defaultLines).join('、'))
  const [acctText,setAcctText]=use((prof.chatcutAccounts||[]).join('、'))
  const [v,set]=use(d.memory)
  const [pending,restore]=use(null)
  const parseList=s=>s.split(/[\n,，、;；]+/).map(x=>x.trim()).filter(Boolean)
  const saveProfile=()=>save([
    op('profile',{studio,creator,tagline,lines:parseList(lineText),chatcutAccounts:parseList(acctText)}),
    op('memory',v)
  ],'工作室设置已保存')
  return <>
    <Header title="工作台设置" sub="自定义品牌名称、内容线、AI 偏好与本地备份"/>
    <div className="duo">
      <section className="card pad stack">
        <h2>品牌与创作偏好</h2>
        <div className="between">外观<Btn icon={theme==='dark'?Sun:Moon} onClick={switchTheme}>切换至{theme==='dark'?'浅色':'深色'}</Btn></div>
        <div className="form">
          <Field label="工作台名称"><input value={studio} onChange={e=>setStudio(e.target.value)} placeholder="Ryan Studio"/></Field>
          <Field label="创作者昵称"><input value={creator} onChange={e=>setCreator(e.target.value)} placeholder="你的名字"/></Field>
          <Field label="副标题 / 频道标语" wide><input value={tagline} onChange={e=>setTagline(e.target.value)} placeholder="例如：AI 创作工作台"/></Field>
          <Field label="自定义内容线（用顿号、逗号或换行分隔）" wide><input value={lineText} onChange={e=>setLineText(e.target.value)} placeholder="AI 与效率、深度教程、产品实测"/></Field>
          <Field label="ChatCut 账号名（可选，留空自动识别）" wide><input value={acctText} onChange={e=>setAcctText(e.target.value)} placeholder="若多平台账号名不同，可用逗号分隔多个"/></Field>
        </div>
        <Field label="账号定位与写作偏好 · 会自动注入 AI 任务"><textarea rows={6} maxLength={5000} value={v} onChange={e=>set(e.target.value)}/></Field>
        <Btn cl="primary" onClick={saveProfile}>保存设置与偏好</Btn>
      </section>
      <section className="card pad stack">
        <h2>本地数据与演示重置</h2>
        <p>数据全部保存在此电脑。每天首次运行自动备份一次，导入、重置及恢复前都会保留副本。备份可能包含未发布稿件，请妥善保管。</p>
        <div className="row">
          <a href="/api/export/json" className="btn">完整 JSON</a>
          <a href="/api/export/xlsx" className="btn">导出 Excel</a>
          <Btn icon={FolderOpen} onClick={()=>call('folder',{dir:'backup'}).catch(e=>toast(e.message))}>备份目录</Btn>
        </div>
        <div className="row">
          <label className="btn">选择 JSON 恢复<input type="file" hidden accept=".json" onChange={async e=>{try{restore(JSON.parse(await e.target.files[0].text()))}catch{toast('无法解析备份文件')}}}/></label>
          <Btn icon={Trash2} onClick={()=>reset('empty')}>清空数据从零开始</Btn>
          <Btn icon={RotateCcw} cl="flat" onClick={()=>reset('demo')}>恢复演示数据</Btn>
        </div>
        {pending&&<div className="info"><p>将替换当前工作台内容，恢复 {pending.topics?.length} 条选题与 {pending.posts?.length} 条发布记录。</p><div className="row"><Btn onClick={()=>restore(null)}>取消</Btn><Btn onClick={async()=>{try{await call('restore',{data:pending,rev:snap.rev});await reload();restore(null);toast('已恢复')}catch(e){toast(e.message)}}}>确认恢复</Btn></div></div>}
        <div className="divider"/>
        <h3>外部 AI 助手协作</h3>
        <p>把仓库里的 <code>docs/COLLABORATION.md</code> 交给 Codex / Claude Code / Antigravity，即可通过本机接口读写选题、执行 ChatCut 同步或批量复盘。</p>
        <Btn icon={Monitor} onClick={async()=>{if(!window.confirm('停止本机服务和文件夹扫描？下次双击启动脚本即可重新打开。'))return;try{await call('stop',{});document.getElementById('root').textContent='Ryan Studio 服务已停止。请关闭此页，下次双击启动脚本即可重新打开。'}catch(e){toast(e.message)}}}>停止本机服务</Btn>
      </section>
    </div>
  </>
}

function Finder({close}){
  const {d,go,edit}=ctx(),[q,set]=use('')
  const results=[...pages.filter(([k,x])=>x.includes(q)).map(([k,x,I])=>[x,()=>go(k),I,'页面']),...['topics','tasks','posts','notes'].flatMap(p=>d[p].filter(t=>matches(t,q)).slice(0,12).map(t=>[t.title,()=>edit(p,t),FileText,names[p]+' · '+(t.platform||t.id.slice(0,6))]))]
  return <div className="finder card">
    <div className="row"><Search size={19}/><input value={q} autoFocus placeholder="搜索选题、作品、任务、资料或页面" onKeyDown={e=>{if(e.key==='Enter')results[0]?.[1]()}} onChange={e=>set(e.target.value)}/><Btn cl="flat" icon={X} onClick={close}/></div>
    <div className="findResults">{results.map(([x,fn,I,l],i)=><button key={i} className="result" onClick={fn}><I size={16}/><span className="clip grow">{x}</span><small>{l}</small></button>)}{!results.length&&<Empty/>}</div>
  </div>
}

function App(){
  const [snap,set]=use(),[err,error]=use(''),[page,setPage]=use(['sync','ai','posts','stats','settings'].includes(location.hash.slice(1))?location.hash.slice(1):'home'),[modal,open]=use(null),[msg,msgSet]=use(''),[theme,style]=use(localStorage.ryanTheme||'dark'),[navOpen,toggle]=use(false),[ai,config]=use({}),[collapsed,collapse]=use(false)
  const timer=useRef(),stamp=useRef(0),dirty=useRef(false),toast=t=>{msgSet(t);clearTimeout(timer.current);timer.current=setTimeout(()=>msgSet(''),3500)}
  const reload=async()=>{let value=await call('state');set(value);stamp.current=value.rev;error('')}
  function close(force=false){if(force!==true&&dirty.current&&!window.confirm('放弃尚未保存的修改？'))return false;dirty.current=false;open(null);return true}
  function edit(part,item){if(close())open({part,item})}
  function go(k){if(!close())return;setPage(k);toggle(false);window.scrollTo(0,0)}
  function ask(mode,item){config({mode,item});go('ai')}
  async function save(ops,success='已保存'){try{let response=await call('edit',{rev:snap.rev,ops});stamp.current=response.rev;await reload();toast(success);return true}catch(e){toast(e.message);return false}}
  async function reset(mode){
    const text=mode==='empty'?'确定清空所有选题、作品和任务，从零开始使用吗？（清空前会自动备份一份到 data/备份）':'确定重新载入内置演示数据吗？（当前数据会自动备份到 data/备份）'
    if(!window.confirm(text))return
    try{let response=await call('reset',{rev:snap.rev,mode});stamp.current=response.rev;await reload();toast(mode==='empty'?'已清空，祝创作顺利':'已恢复演示数据')}catch(e){toast(e.message)}
  }
  useEffect(()=>{reload().catch(e=>error(e.message));let interval=setInterval(async()=>{try{let [n]=await call('rev');if(n!==stamp.current&&!document.querySelector('.overlay'))await reload()}catch{}},15000);return()=>clearInterval(interval)},[])
  useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.ryanTheme=theme},[theme])
  useEffect(()=>{if(snap?.data?.profile?.studio)document.title=snap.data.profile.studio+' · 创作工作台'},[snap?.data?.profile?.studio])
  useEffect(()=>{function keys(e){if(e.key==='Escape'){close();toggle(false)}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(close())open('search')}}function guard(e){if(dirty.current){e.preventDefault();e.returnValue=''}}window.addEventListener('keydown',keys);window.addEventListener('beforeunload',guard);return()=>{window.removeEventListener('keydown',keys);window.removeEventListener('beforeunload',guard)}},[])
  const switchTheme=()=>style(theme==='dark'?'light':'dark')
  if(!snap)return <div className="empty">{err||'正在打开 Ryan Studio…'}{err&&<Btn onClick={()=>location.reload()}>重试</Btn>}</div>
  const d=snap.data,prof=getProfile(d),count={ideas:d.topics.filter(active).length,production:d.topics.filter(t=>active(t)&&t.stage!=='选题').length}
  const views={home:<Home/>,tasks:<Tasks/>,ideas:<Ideas/>,production:<Production/>,plan:<Plan/>,posts:<Posts/>,stats:<Analytics/>,lab:<Notes key="lab" lab/>,library:<Notes key="lib"/>,ai:<Assistant key={ai.mode+ai.item?.id}/>,sync:<Sync/>,settings:<Settings key={prof.studio+prof.creator+String(prof.demo)}/>}
  return <C.Provider value={{d,snap,save,reload,page,go,edit,theme,switchTheme,ask,ai,toast,reset}}>
    <div className={'shell '+(navOpen?'navOpen ':'')+(collapsed?'collapse':'')}>
      {navOpen&&<div className="shade" onClick={()=>toggle(false)}/>}
      <aside>
        <div className="brand"><img src="/mark.svg" alt=""/><strong>{prof.studio}</strong></div>
        <button className="find" onClick={()=>open('search')}><Search size={16}/><span>搜索</span><kbd>Ctrl K</kbd></button>
        <nav>{nav.map(([label,...section])=><div key={label}><small>{label}</small>{section.map(([k,x,I])=><button key={k} className={page===k?'active':''} title={x} onClick={()=>go(k)}><I size={17.5}/><span>{x}</span>{count[k]!=null&&<em>{count[k]}</em>}</button>)}</div>)}</nav>
        <div className="sidefoot"><button className="profile" title="工作台设置" onClick={()=>go('settings')}><div className="avatar">{(prof.creator||'R').slice(0,1).toUpperCase()}</div><div className="grow"><b>{prof.creator}</b><small>{prof.tagline||'个人工作台'}</small></div><Settings2 size={16}/></button></div>
      </aside>
      <main>
        <div className="top">
          <div className="row"><Btn cl="flat burger" icon={Menu} title="菜单" onClick={()=>toggle(!navOpen)}/><Btn cl="flat desktop" icon={PanelLeft} title="切换侧栏" onClick={()=>collapse(!collapsed)}/><span className="crumb">个人空间</span><ChevronRight className="crumb" size={14}/><b>{pages.find(x=>x[0]===page)?.[1]}</b></div>
          <div className="row"><button className="local" title="查看数据来源" onClick={()=>go('sync')}><i/>本地数据库</button><span className="bar"/><Btn cl="flat" title="切换主题" icon={theme==='dark'?Sun:Moon} onClick={switchTheme}/><Btn cl="flat" title="任务清单" icon={Bell} onClick={()=>go('tasks')}/><Btn cl="aiBtn" icon={Sparkles} onClick={()=>go('ai')}>AI 助手</Btn></div>
        </div>
        <div key={page} className="content">{views[page]}</div>
      </main>
    </div>
    {modal&&<div className={'overlay '+(modal==='search'?'center':'')} onMouseDown={e=>{if(e.target===e.currentTarget)close()}}>{modal==='search'?<Finder close={close}/>:<div className="drawer" role="dialog" aria-modal="true" onChangeCapture={()=>{dirty.current=true}}><Editor key={modal.part+modal.item.id} {...modal} close={close}/></div>}</div>}
    {msg&&<div className="toast" role="status">{msg}</div>}
  </C.Provider>
}

createRoot(document.getElementById('root')).render(<App/>)
