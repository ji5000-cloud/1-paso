// Lee y escribe .xlsx (un zip con XML dentro).
import {unzipSync,zipSync,strToU8,strFromU8} from '../vendor/fflate.js';
const els=(n,t)=>[...n.getElementsByTagNameNS('*',t)];
const colIndex=ref=>{let n=0;for(const c of ref){const k=c.charCodeAt(0)-64;if(k<1||k>26)break;n=n*26+k}return n-1};
const textOf=n=>els(n,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('');

export function readXlsx(buf){
  const u=new Uint8Array(buf);
  if(u[0]===0xD0&&u[1]===0xCF) throw new Error('Este Excel es del formato antiguo (.xls) o tiene contraseña. Guárdalo como .xlsx sin contraseña.');
  let z;
  try{z=unzipSync(u,{filter:f=>/\.(xml|rels)$/.test(f.name)&&f.originalSize<4e7})}catch{throw new Error('No pude abrir el archivo. Debe ser un Excel .xlsx.')}
  const xml=p=>{if(!z[p])return null;const d=new DOMParser().parseFromString(strFromU8(z[p]),'application/xml');if(d.querySelector('parsererror'))throw new Error('El archivo de Excel está dañado.');return d};
  const wb=xml('xl/workbook.xml'); if(!wb) throw new Error('No pude abrir el archivo. Debe ser un Excel .xlsx.');
  const rels={}; const rd=xml('xl/_rels/workbook.xml.rels');
  if(rd) for(const r of els(rd,'Relationship')){const t=r.getAttribute('Target');rels[r.getAttribute('Id')]=t.startsWith('/')?t.slice(1):'xl/'+t.replace(/^\.\//,'')}
  const sd=xml('xl/sharedStrings.xml'), shared=sd?els(sd,'si').map(textOf):[];
  const out=[];
  for(const s of els(wb,'sheet')){
    const st=s.getAttribute('state'); if(st==='hidden'||st==='veryHidden') continue;
    const id=[...s.attributes].find(a=>a.localName==='id'&&a.name!=='id')?.value;
    const doc=xml(rels[id]); if(!doc) continue;
    const rows=[]; let ri=-1;
    for(const r of els(doc,'row')){
      ri=r.getAttribute('r')?+r.getAttribute('r')-1:ri+1; if(ri>5000) break;
      const row=[]; let ci=-1;
      for(const c of els(r,'c')){
        ci=c.getAttribute('r')?colIndex(c.getAttribute('r')):ci+1; if(ci>100) break;
        const t=c.getAttribute('t'), v=els(c,'v')[0]?.textContent;
        row[ci]=t==='inlineStr'?textOf(c):v===undefined||v===''?'':t==='s'?shared[+v]??'':t==='str'||t==='e'?v:t==='b'?v==='1':Number(v);
      }
      rows[ri]=row;
    }
    out.push({name:s.getAttribute('name'),rows:Array.from(rows,r=>r??[])});
  }
  return out;
}

const SAMPLE=[['Día','Ejercicio','Series','Reps','Peso (kg)','Descanso (seg)'],
['Lunes: Pecho y tríceps','Press de banca',4,'8-10',40,120],['','Press inclinado con mancuernas',3,'10',16,90],['','Tríceps en polea',3,'12',20,60],
['Miércoles: Espalda y bíceps','Jalón al pecho',4,'10',45,90],['','Remo con barra',3,'10',40,90],['','Curl de bíceps',3,'12',10,60],
['Viernes: Pierna','Sentadilla',4,'8',60,150],['','Peso muerto rumano',3,'10',50,120],['','Elevación de talones',4,'15',40,45],['','Plancha',3,'30 seg','',45]];
export function makeTemplate(){
  const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
  const cell=(v,r,c)=>{const a='ABCDEF'[c]+(r+1),s=r===0?2:c===3?1:0;return typeof v==='number'?`<c r="${a}" s="${s}"><v>${v}</v></c>`:v===''?'':`<c r="${a}" s="${s}" t="inlineStr"><is><t>${esc(v)}</t></is></c>`};
  const H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',M='http://schemas.openxmlformats.org/spreadsheetml/2006/main',O='http://schemas.openxmlformats.org/officeDocument/2006/relationships',K='http://schemas.openxmlformats.org/package/2006',T='application/vnd.openxmlformats-officedocument.spreadsheetml';
  const f={
    '[Content_Types].xml':`<Types xmlns="${K}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${T}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}.styles+xml"/></Types>`,
    '_rels/.rels':`<Relationships xmlns="${K}/relationships"><Relationship Id="rId1" Type="${O}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml':`<workbook xmlns="${M}" xmlns:r="${O}"><sheets><sheet name="Rutina" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels':`<Relationships xmlns="${K}/relationships"><Relationship Id="rId1" Type="${O}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${O}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml':`<styleSheet xmlns="${M}"><fonts count="2"><font><sz val="12"/><name val="Calibri"/></font><font><b/><sz val="12"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" xfId="0"/><xf numFmtId="49" fontId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    'xl/worksheets/sheet1.xml':`<worksheet xmlns="${M}"><cols><col min="1" max="1" width="30" customWidth="1"/><col min="2" max="2" width="34" customWidth="1"/><col min="3" max="3" width="9" customWidth="1"/><col min="4" max="4" width="9" style="1" customWidth="1"/><col min="5" max="6" width="16" customWidth="1"/></cols><sheetData>${SAMPLE.map((r,i)=>`<row r="${i+1}">${r.map((v,c)=>cell(v,i,c)).join('')}</row>`).join('')}</sheetData></worksheet>`};
  return zipSync(Object.fromEntries(Object.entries(f).map(([k,v])=>[k,strToU8(H+v)])));
}
export {SAMPLE};
