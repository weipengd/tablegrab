const el=id=>document.getElementById(id);
const raw=el('raw'),mode=el('mode'),save=el('save');
function quote(x){
 if(/^[\s\u0000-\u001f]*[=+@-]/.test(x)&&!/^[-+]\d+(\.\d+)?$/.test(x))x="'"+x;
 return '"'+x.replaceAll('"','""')+'"';
}
const copy=el('copy'),md=el('md'),format=el('format'),statusBox=el('status');
function delimited(text,sep){
 const rows=[];
 let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){
   if(c!=='"') cell+=c;
   else if(text[i+1]==='"'){cell+='"';i++}
   else quoted=false;
  }else if(c==='"'&&!cell) quoted=true;
  else if(c===sep){row.push(cell);cell=''}
  else if(c==='\n'){
   if(row.length||cell.trim()) rows.push([...row,cell]);
   row=[];cell='';
  }else cell+=c;
 }
 if(quoted) throw Error('Unclosed quote. Check your input or select List.');
 if(row.length||cell.trim()) rows.push([...row,cell]);
 return rows;
}
function fromHTML(html){
 // Keep pasted markup inert, including images and scripts.
 const template=document.createElement('template');
 template.innerHTML=html;
 const root=template.content;
 root.querySelectorAll('script,style,noscript').forEach(n=>n.remove());
 root.querySelectorAll('br').forEach(n=>n.replaceWith('\n'));
 const table=root.querySelector('table');
 return Array.from(table?table.rows:root.querySelectorAll('tr'),r=>
  Array.from(r.cells,c=>c.textContent.trim())).filter(r=>r.length);
}
function parse(text){
 text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 if(!text.trim())return [];
 const auto=mode.value==='auto';
 if(mode.value==='list')return text.split('\n').filter(x=>x.trim()).map(x=>[x]);
 if(mode.value==='html'||(auto&&/<(table|tr)[\s>]/i.test(text))){
  const rows=fromHTML(text);
  if(rows.length)return rows;
  if(!auto)throw Error('No HTML table found.');
 }
 return delimited(text,mode.value==='tsv'||(auto&&text.replace(/"(?:""|[^"])*"/g,'').split('\n',1)[0].includes('\t'))?'\t':',');
}
function markdown(rows,width){
 const line=row=>'| '+Array.from({length:width},(_,i)=>(row[i]??'')
  .replaceAll('\\','\\\\').replaceAll('|','\\|').replaceAll('&','&amp;')
  .replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('\n','<br>')).join(' | ')+' |';
 return [line(rows[0]),line(Array(width).fill('---')),...rows.slice(1).map(line)].join('\n');
}
const csv=rows=>rows.map(row=>row.map(quote).join(',')).join('\r\n');
let rows=[],width=0;
function refresh(){
 statusBox.textContent='';el('manual').hidden=true;
 rows=[];let message='Waiting for rows';
 try{rows=parse(raw.value)}catch(e){message=e.message}
 width=rows.reduce((n,r)=>Math.max(n,r.length),0);
 const uneven=rows.some(r=>r.length!==width);
 el('info').textContent=rows.length?rows.length+' rows · '+width+' columns'+(uneven?' · Uneven columns':''):message;
 save.disabled=!rows.length;
 copy.disabled=md.disabled=!rows.length||width*rows.length>2000000;
 if(rows.length&&md.disabled)statusBox.textContent='Split this table into smaller parts to export Markdown.';
 const sample=rows.slice(0,5);
 el('preview').textContent=!rows.length?'—':format.selectedIndex?markdown(sample,width):csv(sample);
}
raw.onpaste=e=>{
 const html=e.clipboardData?.getData('text/html');
 if(!html||!['auto','html'].includes(mode.value)||!/<table[\s>]/i.test(html))return;
 const data=fromHTML(html);
 if(!data.length)return;
 e.preventDefault();
 const text=data.map(r=>r.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\n');
 raw.setRangeText(text,raw.selectionStart,raw.selectionEnd,'end');
 mode.value='auto';refresh();
};
raw.oninput=mode.onchange=format.onchange=refresh;
el('sample').onclick=()=>{
 if(raw.value&&!confirm('Replace the current text with sample rows?'))return;
 raw.value='Code\tItem\tPrice\n0012\tTea, green\t4.50\n0013\tCoffee\t8.00';mode.value='auto';refresh();
};
function download(name,type,text){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}));
 a.download='tablegrab.'+name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
save.onclick=()=>download('csv','text/csv','\ufeff'+csv(rows));
md.onclick=()=>download('md','text/markdown',markdown(rows,width)+'\n');
copy.onclick=async()=>{
 const text=markdown(rows,width);
 format.selectedIndex=1;refresh();
 try{await navigator.clipboard.writeText(text);statusBox.textContent='Markdown copied.'}
 catch{
  const manual=el('manual');manual.value=text;manual.hidden=false;manual.focus();manual.select();
  statusBox.textContent='Clipboard unavailable. Copy the selected Markdown below.';
 }
};
refresh();
