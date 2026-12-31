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
  const op=dados.times.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('');
  $('a').innerHTML=$('b').innerHTML=op;
  $('jogo').innerHTML=Object.entries(calcular(dados).jogos).map(([id,j])=>`<option value="${id}">${esc(j.a)} ${j.ga} x ${j.gb} ${esc(j.b)}</option>`).join('');
  campos();
}
function campos(){
  const t=$('tipo').value;
  $('jogo').hidden=t!=='corrigir';
  $('la').hidden=t==='corrigir';
  $('lb').hidden=!['jogo','wo'].includes(t);
  $('la').firstChild.textContent=t==='wo'?'Vencedor':'Time';
  $('lb').firstChild.textContent=t==='wo'?'Quem levou W.O.':'Adversário';
  $('placar').hidden=!['jogo','corrigir'].includes(t);
  $('pts').hidden=!['add','remover','punicao'].includes(t);
  $('motivo').hidden=t==='jogo';
}
$('tipo').onchange=campos;
$('entrar').onclick=async()=>{
  try{
    dados=(await ler()).d;
    ['dono','repo','token'].forEach(k=>localStorage.setItem(k,$(k).value.trim()));
    $('painel').hidden=false;atualizar();aviso('Conectado.');
  }catch(e){aviso(e.message)}
};
$('criar').onclick=async()=>{
  const n=$('novo').value.trim();
  if(!n||dados.times.includes(n))return aviso('Digite um nome de time que ainda não existe.');
  if(await gravar(d=>{if(!d.times.includes(n))d.times.push(n)}))$('novo').value='';
};
$('salvar').onclick=async()=>{
  const tipo=$('tipo').value,motivo=$('motivo').value.trim();
  const e={id:'e'+Date.now(),tipo,data:new Date().toISOString()};
  if(tipo!=='jogo'){
    if(!motivo)return aviso('Escreva o motivo.');
    e.motivo=motivo;
  }
  if(tipo==='corrigir'){
    const j=calcular(dados).jogos[$('jogo').value];
    if(!j)return aviso('Ainda não há jogo para corrigir.');
    e.jogo=$('jogo').value;e.antes=j.ga+' x '+j.gb;
  }else{
    e.a=$('a').value;
    if(!e.a)return aviso('Adicione um time primeiro.');
  }
  if(tipo==='jogo'||tipo==='wo'){
    e.b=$('b').value;
    if(e.a===e.b)return aviso('Escolha dois times diferentes.');
  }
  if(tipo==='wo'){e.ga=3;e.gb=0}
  if(tipo==='jogo'||tipo==='corrigir'){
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
