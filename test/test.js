const fs=require('fs');
const M=require('../android/app/src/main/assets/zip.js');
(async()=>{
  const buf=fs.readFileSync('test/sample.mtz');
  const entries=await M.parseZip(buf);
  console.log('entries',entries.map(e=>e.name+':'+e.data.length).join(', '));
  let desc=entries.find(e=>e.name==='description.xml');
  let xml=new TextDecoder().decode(desc.data);
  console.log('parsed',M.parseDescription(xml));
  xml=M.applyDescription(xml,{title:'CTH New Theme',author:'MEHEBUB HASAN SHIMUL',description:'Edited & tested'});
  desc.data=new TextEncoder().encode(xml);
  const wall=entries.find(e=>/wallpaper/.test(e.name));
  wall.data=new Uint8Array([1,2,3,4]); // replaced asset
  const out=M.writeZip(entries);
  fs.writeFileSync('test/exported.mtz',out);
  const again=await M.parseZip(out);
  const d2=M.parseDescription(new TextDecoder().decode(again.find(e=>e.name==='description.xml').data));
  console.log('reparsed',d2);
  if(d2.title!=='CTH New Theme'||d2.author!=='MEHEBUB HASAN SHIMUL'||d2.description!=='Edited & tested') throw new Error('edit failed');
  if(again.find(e=>/wallpaper/.test(e.name)).data.length!==4) throw new Error('replace failed');
  console.log('TEST PASS');
})();
