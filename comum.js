const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const COMPS={rj:'Liga RJ',sp:'Liga SP',mg:'Liga MG',es:'Liga ES',l1:'Primeira Liga do Sudeste',l2:'Segunda Liga do Sudeste',ga:'Terceira Liga, Grupo A',gb:'Terceira Liga, Grupo B',f3:'Terceira Liga, Final',cs:'Copa do Sudeste',cb:'Copa B'};
const MATA=['f3','cs','cb'];
const NOMES={agendar:'Jogo marcado',resultado:'Resultado',jogo:'Resultado',corrigir:'Placar corrigido',add:'Pontos adicionados',remover:'Pontos removidos',wo:'W.O.',punicao:'Punição'};
const timesDe=(d,c)=>d.times.map(t=>typeof t==='string'?{c:'rj',n:t}:t).filter(t=>t.c===c).map(t=>t.n);
function jogosDe(d){
  const j={};
  d.eventos.forEach(e=>{
    if(e.tipo==='agendar'||e.tipo==='jogo'||(e.tipo==='wo'&&!e.jogo))j[e.id]={c:e.c||'rj',a:e.a,b:e.b,fase:e.fase,ga:e.ga,gb:e.gb,wo:e.tipo==='wo'};
    else if(e.jogo&&j[e.jogo])Object.assign(j[e.jogo],{ga:e.ga,gb:e.gb},e.tipo==='wo'?{wo:true}:{});
  });
  return j;
}
const placar=j=>(j.fase?j.fase+': ':'')+(j.ga==null?`${j.a} x ${j.b}`:`${j.a} ${j.ga} x ${j.gb} ${j.b}`)+(j.wo?' (W.O.)':'');
function tabela(d,c){
  const t={};timesDe(d,c).forEach(n=>t[n]={n,P:0,J:0,V:0,E:0,D:0,GP:0,GC:0});
  Object.values(jogosDe(d)).filter(j=>j.c===c&&j.ga!=null).forEach(j=>{
    [[j.a,j.ga,j.gb],[j.b,j.gb,j.ga]].forEach(([n,f,g])=>{
      const x=t[n];if(!x)return;x.J++;x.GP+=f;x.GC+=g;
      if(f>g){x.V++;x.P+=3}else if(f===g){x.E++;x.P++}else x.D++;
    });
  });
  d.eventos.filter(e=>(e.c||'rj')===c&&t[e.a]).forEach(e=>{
    if(e.tipo==='add')t[e.a].P+=e.pts;
    if(e.tipo==='remover'||e.tipo==='punicao')t[e.a].P-=e.pts;
  });
  return Object.values(t).sort((a,b)=>b.P-a.P||b.V-a.V||(b.GP-b.GC)-(a.GP-a.GC)||b.GP-a.GP||a.n.localeCompare(b.n));
}
function zona(c,p){
  if(['rj','sp','mg','es'].includes(c))return (p===1?'Campeão, ':'')+(p<=4?'1ª Liga':p<=8?'2ª Liga':'3ª Liga');
  if(c==='l1'||c==='l2')return p===1?'Campeão, Copa':p<=8?'Copa do Sudeste':'';
  return p<=2?'Final e Copa B':p<=8?'Copa B':'';
}
function descrever(e,d){
  if(e.tipo==='agendar'||e.tipo==='jogo'||(e.tipo==='wo'&&!e.jogo))return placar({...e,wo:e.tipo==='wo'});
  if(e.jogo){const j=jogosDe(d)[e.jogo];return placar({...j,ga:e.ga,gb:e.gb,wo:false})+(e.perdedor?`. ${e.perdedor} levou W.O.`:'')+(e.antes?` (antes: ${e.antes})`:'');}
  return `${e.a}: ${e.tipo==='add'?'+':'-'}${e.pts} ponto(s)`;
}
function mostrar(d){
  const el=id=>document.getElementById(id),c=el('comp').value;
  el('tabela').innerHTML=MATA.includes(c)?'':'<tr><th>#</th><th>Time</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>SG</th><th>Situação</th></tr>'+
    tabela(d,c).map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.n)}</td><td><b>${x.P}</b></td><td>${x.J}</td><td>${x.V}</td><td>${x.E}</td><td>${x.D}</td><td>${x.GP-x.GC}</td><td><small>${zona(c,i+1)}</small></td></tr>`).join('');
  const js=jogosDe(d);
  el('jogos').innerHTML=Object.values(js).filter(j=>j.c===c).map(j=>`<li>${esc(placar(j))}</li>`).join('')||'<li>Nenhum jogo marcado.</li>';
  el('historico').innerHTML=d.eventos.filter(e=>(e.c||'rj')===c).reverse().map(e=>
    `<li><b>${NOMES[e.tipo]}</b>: ${esc(descrever(e,d))}<br><small>${new Date(e.data).toLocaleString('pt-BR')}</small>${e.motivo?`<br>Motivo: ${esc(e.motivo)}`:''}</li>`).join('')||'<li>Nenhum lançamento ainda.</li>';
}
document.getElementById('comp').innerHTML=Object.entries(COMPS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
