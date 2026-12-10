// ─── ETIQUETAS DO PEDIDO (uma por peça) ──────────────────────────────────────
// A etiqueta vai colada no produto: tira da observação o que for pagamento/valor.
function limparObs(t){
  const dinheiro=/(?:(?:\b(?:at[ée]|em|no|na|vai|pedido|dividir|parcelar|j[áa]|est[áa]|esta|foi)\s+|\(\s*))*(?:R\$|\$\s*\d|\bpix\b|\bdinheiro\b|\bcart[ãa]o\b|\bboleto\b|\bparcel\w*|\bpagamento\b|\bpag(?:o|a|ou|ar)\b|\b(?:sem\s+)?juros\b|\b\d{1,2}\s*x\b(?!\s*\d)|\b\d{1,2}\s*vezes\b|\bvalor\b|\bdesconta\w*|\bdesconto\b|\bcr[ée]dito\b|\bd[ée]bito\b|\bcobrar\b)/i;
  return String(t||'').split(/\/{2,}|\r?\n|;|\s\/\s|\s-\s|\s\+\s/).map(parte=>{
    const m=parte.match(dinheiro);
    if(m) parte=parte.slice(0,m.index).replace(/(?:[\s\-\/:,.(+&]|\s(?:e|em|no|na|com|de|at[ée]))+$/i,'');
    parte=parte.trim();
    return /[a-zà-ú]/i.test(parte)?parte:'';
  }).filter(Boolean).join(' · ');
}
// itens = as linhas de um mesmo pedido ({origem,id,cliente,entrega,obs,produto,detalhe,qtd})
async function abrirEtiquetas(sb,itens){
  if(!itens.length) return;
  const origem=itens[0].origem, id=itens[0].id;
  const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmtData=iso=>{ if(!iso) return 'sem data'; const d=new Date(String(iso).slice(0,10)+'T12:00:00'); return ['dom','seg','ter','qua','qui','sex','sáb'][d.getDay()]+' '+String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0'); };
  // abre a janela ja no clique (se abrir depois da consulta o celular bloqueia)
  const janela=window.open('','_blank');
  if(!janela){ alert('Não consegui abrir as etiquetas. Libere os pop-ups para este site.'); return; }
  janela.document.write('<p style="font-family:Arial;padding:20px">Preparando etiquetas...</p>');
  const [dados,emp]=await Promise.all([sb.rpc('producao_etiqueta',{p_origem:origem,p_origem_id:id}), sb.from('empresa').select('nome').eq('id',1).maybeSingle()]);
  if(dados.error){ janela.close(); alert('Não consegui gerar as etiquetas. Confira a internet e tente de novo.'); return; }
  const cli=(dados.data&&dados.data[0])||{};
  const nomeEmp=(emp&&emp.data&&emp.data.nome)||'EstoqueMax';
  const p=itens[0];
  const volumes=[]; itens.forEach(i=>{ for(let n=0;n<i.qtd;n++) volumes.push(i); });
  const total=volumes.length;
  const obs=limparObs(p.obs);
  const numero=(origem==='posvenda'?'PÓS-VENDA #':'PEDIDO #')+id;
  const etiqueta=(i,n)=>'<div class="cel"><div class="et">'
    +'<div class="topo"><div><div class="emp">'+esc(nomeEmp)+'</div><div class="num">'+numero+'</div><div>Entrega: <b>'+esc(fmtData(p.entrega))+'</b></div></div><div class="vol">'+n+'/'+total+'</div></div>'
    +'<div class="bl"><small>Produto</small><div class="prod">'+esc(i.produto)+'</div>'+(i.detalhe?'<div>'+esc(i.detalhe)+'</div>':'')+'</div>'
    +'<div class="bl bl-obs"'+(obs?'':' style="display:none"')+'><small>Cor / Observação</small><div class="obsv">'+esc(obs)+'</div></div>'
    +'<div class="cli"><small>Cliente</small><div class="nome">'+esc(p.cliente||'')+'</div>'+(cli.endereco?'<div>'+esc(cli.endereco)+'</div>':'')+(cli.tel?'<div>Tel: <b>'+esc(cli.tel)+'</b></div>':'')+'</div>'
    +'<div class="rod">Volume '+n+' de '+total+' deste pedido</div>'
    +'</div></div>';
  let folhas='';
  for(let k=0;k<total;k+=4) folhas+='<div class="folha">'+volumes.slice(k,k+4).map((i,j)=>etiqueta(i,k+j+1)).join('')+'</div>';
  const css='*{box-sizing:border-box;margin:0;padding:0} body{font-family:Arial,Helvetica,sans-serif;color:#000;background:#D1D5DB}'
    +'.barra{background:#fff;padding:12px;border-bottom:2px solid #9CA3AF;font-size:15px}'
    +'.barra .linha{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px}'
    +'.barra button{border:2px solid #1E4D8C;background:#fff;color:#1E4D8C;border-radius:8px;padding:10px 16px;font-size:15px;font-weight:700;cursor:pointer}'
    +'.barra button.at,.barra #imprimir{background:#1E4D8C;color:#fff} .barra #imprimir{background:#1A7A4A;border-color:#1A7A4A}'
    +'.barra textarea{width:100%;max-width:640px;border:1.5px solid #9CA3AF;border-radius:8px;padding:8px;font-size:15px;font-family:inherit}'
    +'.folha{width:210mm;height:296mm;display:grid;grid-template-columns:105mm 105mm;grid-template-rows:148mm 148mm;background:#fff;margin:10px auto;overflow:hidden;break-after:page;page-break-after:always}'
    +'.folha:last-child{break-after:auto;page-break-after:auto}'
    +'.cel{display:flex;align-items:center;justify-content:center}'
    +'.et{width:95mm;height:138mm;border:.5mm solid #000;border-radius:2mm;padding:4mm;display:flex;flex-direction:column;overflow:hidden;font-size:12pt;line-height:1.25;overflow-wrap:anywhere}'
    +'.et>div{flex-shrink:0} .topo{display:flex;justify-content:space-between;align-items:flex-start;gap:3mm;border-bottom:.6mm solid #000;padding-bottom:2mm}'
    +'.emp{font-size:.8em;font-weight:700;text-transform:uppercase} .num{font-size:1.65em;font-weight:900}'
    +'.vol{font-size:2.3em;font-weight:900;border:.7mm solid #000;border-radius:2mm;padding:1mm 3mm;white-space:nowrap}'
    +'small{display:block;font-size:.68em;font-weight:700;text-transform:uppercase;letter-spacing:.3mm}'
    +'.bl{border-bottom:.3mm solid #000;padding:2.5mm 0} .prod{font-size:1.55em;font-weight:900;text-transform:uppercase} .obsv{font-size:1.1em;font-weight:700}'
    +'.cli{padding-top:2.5mm} .nome{font-size:1.35em;font-weight:900}'
    +'.et>.rod{margin-top:auto;text-align:center;font-weight:700;font-size:.8em;border-top:.3mm solid #000;padding-top:1.5mm}'
    +'body.termica .folha{display:block;width:auto;height:auto;margin:0;background:none;overflow:visible;break-after:auto;page-break-after:auto}'
    +'body.termica .cel{width:100mm;height:149mm;margin:10px auto;background:#fff;overflow:hidden;break-after:page;page-break-after:always}'
    +'body.termica .folha:last-child .cel:last-child{break-after:auto;page-break-after:auto}'
    +'body.termica .et{width:94mm;height:143mm}'
    +'@media print{body{background:#fff} .barra{display:none} .folha,body.termica .cel{margin:0}}';
  const html='<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=820"><title>Etiquetas '+numero+'</title><style>'+css+'</style><style id="pagina"></style></head><body>'
    +'<div class="barra">'
    +'<div class="linha"><button id="m-a4">Folha A4 (4 por folha)</button><button id="m-termica">Impressora térmica 10×15</button><button id="imprimir">🖨️ Imprimir '+total+' etiqueta'+(total>1?'s':'')+'</button></div>'
    +'<label for="obs-edit"><b>Cor / observação que sai na etiqueta</b> (confira e corrija se precisar; valores e pagamento foram retirados):</label><br>'
    +'<textarea id="obs-edit" rows="2">'+esc(obs)+'</textarea>'
    +'</div>'+folhas+'</body></html>';
  const d=janela.document;
  d.open(); d.write(html); d.close();
  const el=x=>d.getElementById(x);
  // diminui a letra quando o texto não cabe na etiqueta
  const ajustar=()=>d.querySelectorAll('.et').forEach(e=>{ let f=12; e.style.fontSize=f+'pt'; while(e.scrollHeight>e.clientHeight&&f>6){ f-=.5; e.style.fontSize=f+'pt'; } });
  const modo=m=>{
    d.body.classList.toggle('termica',m==='termica');
    el('m-a4').classList.toggle('at',m!=='termica'); el('m-termica').classList.toggle('at',m==='termica');
    el('pagina').textContent=m==='termica'?'@page{size:100mm 150mm;margin:0}':'@page{size:A4 portrait;margin:0}';
    try{ localStorage.setItem('etq_modo',m); }catch(e){}
    ajustar();
  };
  el('m-a4').onclick=()=>modo('a4');
  el('m-termica').onclick=()=>modo('termica');
  el('imprimir').onclick=()=>janela.print();
  el('obs-edit').oninput=()=>{
    const v=el('obs-edit').value.trim();
    d.querySelectorAll('.obsv').forEach(e=>e.textContent=v);
    d.querySelectorAll('.bl-obs').forEach(e=>e.style.display=v?'':'none');
    ajustar();
  };
  let salvo='a4'; try{ salvo=localStorage.getItem('etq_modo')||'a4'; }catch(e){}
  modo(salvo);
}

// "PRESIDENTE PRUDENTE " / "presidente prudente" -> "Presidente Prudente"
function nomeCidade(t){
  return String(t||'').trim().replace(/\s+/g,' ').toLowerCase()
    .replace(/(^|[\s./-])([a-zà-ú])/g,(x,a,b)=>a+b.toUpperCase())
    .replace(/\b(Ms|Sp|Pr|Xv)\b/g,x=>x.toUpperCase());
}
