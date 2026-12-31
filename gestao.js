const $=id=>document.getElementById(id);
let dados={times:[],eventos:[]};
['dono','repo','token'].forEach(k=>$(k).value=localStorage.getItem(k)||'');
const aviso=m=>$('aviso').textContent=m;
async function api(opc={}){
  const url=`https://api.github.com/repos/${$('dono').value.trim()}/${$('repo').value.trim()}/contents/dados.json`;
  const r=await fetch(url,{cache:'no-store',...opc,headers:{Authorization:'Bearer '+$('token').value.trim(),Accept:'application/vnd.github+json'}});
  if(!r.ok)throw Error('GitHub recusou ('+r.status+'). Confira usuário, repositório e token.');
  return r.json();
}
async function ler(){
  const j=await api();
  const bytes=Uint8Array.from(atob(j.content.replace(/\n/g,'')),c=>c.charCodeAt(0));
  return {d:JSON.parse(new TextDecoder().decode(bytes)),sha:j.sha};
}
async function gravar(mudar){
  document.querySelectorAll('button').forEach(b=>b.disabled=true);
  try{
    aviso('Salvando...');
    const {d,sha}=await ler();
    mudar(d);
    const content=btoa(Array.from(new TextEncoder().encode(JSON.stringify(d,null,1)),b=>String.fromCharCode(b)).join(''));
    await api({method:'PUT',body:JSON.stringify({message:'Atualiza liga',content,sha})});
    dados=d;atualizar();aviso('Salvo. O relatório público atualiza em cerca de 1 ou 2 minutos.');
    return true;
  }catch(e){aviso(e.message);return false}
  finally{document.querySelectorAll('button').forEach(b=>b.disabled=false)}
}
function atualizar(){
  mostrar(dados);
  $('a').innerHTML=$('b').innerHTML=timesDe(dados,$('comp').value).map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');
  campos();
}
function campos(){
  const t=$('tipo').value,c=$('comp').value;
  const usaJogo=['resultado','wo','corrigir'].includes(t);
  const escolhido=$('jogo').value;
  $('jogo').hidden=!usaJogo;
  $('jogo').innerHTML=Object.entries(jogosDe(dados)).filter(([,j])=>j.c===c&&(t==='wo'?!j.wo:t==='resultado'?j.ga==null:j.ga!=null)).map(([id,j])=>`<option value="${id}">${esc(placar(j))}</option>`).join('');
  if([...$('jogo').options].some(o=>o.value===escolhido))$('jogo').value=escolhido;
  $('fase').hidden=t!=='agendar';
  $('la').hidden=usaJogo&&t!=='wo';
  $('lb').hidden=t!=='agendar';
  $('la').firstChild.textContent=t==='wo'?'Quem levou W.O.':'Time';
  if(t==='wo'){
    const j=jogosDe(dados)[$('jogo').value];
    $('a').innerHTML=(j?[j.a,j.b]:[]).map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');
  }else $('a').innerHTML=timesDe(dados,c).map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');
  $('placar').hidden=!['resultado','corrigir'].includes(t);
  $('pts').hidden=!['add','remover','punicao'].includes(t);
  $('motivo').hidden=['agendar','resultado'].includes(t);
}
$('comp').onchange=atualizar;
$('jogo').onchange=campos;
$('tipo').onchange=campos;
$('entrar').onclick=async()=>{
  try{
    dados=(await ler()).d;
    ['dono','repo','token'].forEach(k=>localStorage.setItem(k,$(k).value.trim()));
    $('painel').hidden=false;atualizar();aviso('Conectado.');
  }catch(e){aviso(e.message)}
};
$('criar').onclick=async()=>{
  const c=$('comp').value,nomes=[...new Set($('novo').value.split('\n').map(n=>n.trim()).filter(Boolean))];
  if(!nomes.length)return aviso('Digite pelo menos um time.');
  if(await gravar(d=>nomes.forEach(n=>{if(!timesDe(d,c).includes(n))d.times.push({c,n})})))$('novo').value='';
};
$('salvar').onclick=async()=>{
  const tipo=$('tipo').value,c=$('comp').value,motivo=$('motivo').value.trim();
  const e={id:'e'+Date.now(),tipo,c,data:new Date().toISOString()};
  if(!['agendar','resultado'].includes(tipo)){
    if(!motivo)return aviso('Escreva o motivo.');
    e.motivo=motivo;
  }
  if(['resultado','wo','corrigir'].includes(tipo)){
    e.jogo=$('jogo').value;
    const j=jogosDe(dados)[e.jogo];
    if(!j)return aviso('Escolha um jogo. Se não houver, marque o jogo primeiro.');
    if(tipo!=='resultado'&&j.ga!=null)e.antes=j.ga+' x '+j.gb;
    if(tipo==='wo'){e.perdedor=$('a').value;e.ga=e.perdedor===j.a?0:3;e.gb=3-e.ga;}
  }else{
    e.a=$('a').value;
    if(!e.a)return aviso('Adicione um time primeiro.');
  }
  if(tipo==='agendar'){
    e.b=$('b').value;e.fase=$('fase').value.trim();
    if(e.a===e.b)return aviso('Escolha dois times diferentes.');
  }
  if(['resultado','corrigir'].includes(tipo)){
    for(const k of ['ga','gb']){
      const v=$(k).value;
      if(v===''||!Number.isInteger(+v)||+v<0)return aviso('Preencha o placar.');
      e[k]=+v;
    }
  }
  if(['add','remover','punicao'].includes(tipo)){
    e.pts=+$('pts').value;
    if(!Number.isInteger(e.pts)||e.pts<1)return aviso('Informe quantos pontos.');
  }
  if(await gravar(d=>d.eventos.push(e)))['motivo','ga','gb','pts'].forEach(k=>$(k).value='');
};
mostrar(dados);
