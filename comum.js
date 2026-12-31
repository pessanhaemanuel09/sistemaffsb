const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const NOMES={jogo:'Resultado',corrigir:'Placar corrigido',add:'Pontos adicionados',remover:'Pontos removidos',wo:'W.O.',punicao:'Punição'};
function calcular(d){
  const t={};d.times.forEach(n=>t[n]={n,P:0,J:0,V:0,E:0,D:0,GP:0,GC:0});
  const jogos={};
  d.eventos.forEach(e=>{
    if(e.tipo==='jogo'||e.tipo==='wo')jogos[e.id]={a:e.a,b:e.b,ga:e.ga,gb:e.gb};
    if(e.tipo==='corrigir'){jogos[e.jogo].ga=e.ga;jogos[e.jogo].gb=e.gb;}
    if(e.tipo==='add')t[e.a].P+=e.pts;
    if(e.tipo==='remover'||e.tipo==='punicao')t[e.a].P-=e.pts;
  });
  Object.values(jogos).forEach(j=>{
    [[j.a,j.ga,j.gb],[j.b,j.gb,j.ga]].forEach(([n,f,c])=>{
      const x=t[n];x.J++;x.GP+=f;x.GC+=c;
      if(f>c){x.V++;x.P+=3}else if(f===c){x.E++;x.P++}else x.D++;
    });
  });
  return {jogos,tabela:Object.values(t).sort((a,b)=>b.P-a.P||b.V-a.V||(b.GP-b.GC)-(a.GP-a.GC)||b.GP-a.GP||a.n.localeCompare(b.n))};
}
function descrever(e,d){
  if(e.tipo==='jogo')return `${e.a} ${e.ga} x ${e.gb} ${e.b}`;
  if(e.tipo==='wo')return `${e.a} venceu ${e.b} por W.O. (3 x 0)`;
  if(e.tipo==='corrigir'){const j=d.eventos.find(x=>x.id===e.jogo);return `${j.a} ${e.ga} x ${e.gb} ${j.b} (antes: ${e.antes})`;}
  return `${e.a}: ${e.tipo==='add'?'+':'-'}${e.pts} ponto(s)`;
}
function mostrar(d){
  document.getElementById('tabela').innerHTML='<tr><th>#</th><th>Time</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>SG</th></tr>'+
    calcular(d).tabela.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.n)}</td><td><b>${x.P}</b></td><td>${x.J}</td><td>${x.V}</td><td>${x.E}</td><td>${x.D}</td><td>${x.GP-x.GC}</td></tr>`).join('');
  document.getElementById('historico').innerHTML=[...d.eventos].reverse().map(e=>
    `<li><b>${NOMES[e.tipo]}</b> — ${esc(descrever(e,d))}<br><small>${new Date(e.data).toLocaleString('pt-BR')}</small>${e.motivo?`<br>Motivo: ${esc(e.motivo)}`:''}</li>`).join('')||'<li>Nenhum lançamento ainda.</li>';
}
