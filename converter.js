const el=id=>document.getElementById(id);
const raw=el('raw'),mode=el('mode'),save=el('save');
function quote(x){
 if(/^[\s\u0000-\u001f]*[=+@-]/.test(x)&&!/^[-+]\d+(\.\d+)?$/.test(x))x="'"+x;
 return '"'+x.replaceAll('"','""')+'"';
}
function refresh(){
 const rows=raw.value.split(/\r\n?|\n/).filter(r=>r.trim()).map(r=>mode.selectedIndex?[r]:r.split('\t'));
 const sizes=new Set(rows.map(r=>r.length));
 el('info').textContent=rows.length+' rows · '+(sizes.size>1?'Uneven columns — check for missing cells':(rows[0]?.length||0)+' columns');
 const lines=rows.map(r=>r.map(quote).join(','));
 el('preview').textContent=lines.slice(0,5).join('\r\n')||'—';
 save.disabled=!rows.length;
 return lines.join('\r\n');
}
raw.oninput=mode.onchange=refresh;
el('sample').onclick=()=>{if(raw.value&&!confirm('Replace the current text with sample rows?'))return;
 raw.value='Code\tItem\tPrice\n0012\tTea, green\t4.50\n0013\tCoffee\t8.00';mode.selectedIndex=0;refresh()};
save.onclick=()=>{
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob(['\ufeff',refresh()],{type:'text/csv;charset=utf-8'}));
 a.download='tablegrab.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
