import { strToU8, zipSync } from 'fflate';
import fontUrl from './assets/NotoSans-Regular.ttf?url';
import type { AnalyticsReport, ReportCell } from './analyticsReport';
export { buildAnalyticsReport } from './analyticsReport';

const xml=(value:ReportCell)=>String(value??'—').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
const declaration='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const pack=(files:Record<string,string>)=>zipSync(Object.fromEntries(Object.entries(files).map(([name,value])=>[name,strToU8(declaration+value)])),{level:6});
const packageRels=(target:string)=>`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="${target}"/></Relationships>`;
export function renderText(report:AnalyticsReport){return '\ufeff'+[report.title,...report.meta,...report.sections.flatMap(section=>['',section.title,section.headers.join('\t'),...section.rows.map(row=>row.map(value=>String(value??'—').replace(/[\r\n\t]/g,' ')).join('\t'))])].join('\r\n');}

export function renderDocx(report:AnalyticsReport){
  const paragraph=(text:ReportCell,bold=false)=>`<w:p><w:r>${bold?'<w:rPr><w:b/></w:rPr>':''}<w:t xml:space="preserve">${xml(text)}</w:t></w:r></w:p>`;
  const content=[paragraph(report.title,true),...report.meta.map(text=>paragraph(text)),...report.sections.flatMap(section=>[paragraph(section.title,true),`<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders>${['top','left','bottom','right','insideH','insideV'].map(side=>`<w:${side} w:val="single" w:sz="4" w:color="B5C3D0"/>`).join('')}</w:tblBorders></w:tblPr><w:tblGrid>${section.headers.map(()=>`<w:gridCol w:w="${Math.floor(15000/section.headers.length)}"/>`).join('')}</w:tblGrid>${[section.headers,...section.rows].map((row,index)=>`<w:tr>${index===0?'<w:trPr><w:tblHeader/></w:trPr>':''}${row.map(value=>`<w:tc><w:tcPr><w:tcW w:w="${Math.floor(15000/row.length)}" w:type="dxa"/></w:tcPr>${paragraph(value,index===0)}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>`])].join('');
  return pack({'[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>','_rels/.rels':packageRels('word/document.xml'),'word/document.xml':`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${content}<w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720"/></w:sectPr></w:body></w:document>`});
}

function column(index:number):string{return index<26?String.fromCharCode(65+index):column(Math.floor(index/26)-1)+column(index%26);}
export function renderXlsx(report:AnalyticsReport){
  const files:Record<string,string>={'_rels/.rels':packageRels('xl/workbook.xml')};
  files['[Content_Types].xml']=`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${report.sections.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`;
  files['xl/workbook.xml']=`<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${report.sections.map((section,i)=>`<sheet name="${xml((String(i+1)+' '+section.title.replace(/[\\/?*\[\]:]/g,' ')).slice(0,31))}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`;
  files['xl/_rels/workbook.xml.rels']=`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${report.sections.map((_,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}</Relationships>`;
  report.sections.forEach((section,i)=>{
    const rows:ReportCell[][]=[[report.title],[...report.meta],section.headers,...section.rows];
    const data=rows.map((row,ri)=>`<row r="${ri+1}">${row.map((value,ci)=>{const position=`${column(ci)}${ri+1}`;return (typeof value==='number'&&Number.isFinite(value))||(typeof value==='bigint'&&value<=BigInt(Number.MAX_SAFE_INTEGER)&&value>=BigInt(Number.MIN_SAFE_INTEGER))?`<c r="${position}"><v>${value}</v></c>`:`<c r="${position}" t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;}).join('')}</row>`).join('');
    files[`xl/worksheets/sheet${i+1}.xml`]=`<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="${Math.max(section.headers.length,report.meta.length)}" width="23" customWidth="1"/></cols><sheetData>${data}</sheetData><autoFilter ref="A3:${column(section.headers.length-1)}${rows.length}"/></worksheet>`;
  });
  return pack(files);
}

export async function renderPdf(report:AnalyticsReport,font?:Uint8Array){
  const {jsPDF}=await import('jspdf');
  if(!font){const response=await fetch(fontUrl);if(!response.ok)throw new Error('PDF_FONT_UNAVAILABLE');font=new Uint8Array(await response.arrayBuffer());}
  let binary='';for(let i=0;i<font.length;i+=8192)binary+=String.fromCharCode(...font.subarray(i,i+8192));
  const doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a4',putOnlyUsedFonts:true,compress:true});
  doc.addFileToVFS('NotoSans.ttf',btoa(binary));doc.addFont('NotoSans.ttf','NotoSans','normal');doc.setFont('NotoSans');
  const left=12,width=273,bottom=197;let y=15;
  const page=()=>{doc.addPage();y=15;};
  const line=(value:string,size=9)=>{doc.setFontSize(size);const lines=doc.splitTextToSize(value,width) as string[];const height=lines.length*size*.45;if(y+height>bottom)page();doc.text(lines,left,y);y+=height+3;};
  line(report.title,16);report.meta.forEach(value=>line(value));
  for(const section of report.sections){
    if(y>160)page();line(section.title,12);doc.setFontSize(7);
    const cellWidth=width/section.headers.length;
    const row=(values:ReportCell[],header=false)=>{
      const cells=values.map(value=>doc.splitTextToSize(String(value??'—'),cellWidth-4) as string[]),height=Math.max(...cells.map(lines=>lines.length))*3.3+4;
      if(y+height>bottom){page();if(!header)row(section.headers,true);}
      doc.setDrawColor(190,200,210);doc.setTextColor(25,40,55);doc.setFontSize(7);
      cells.forEach((lines,index)=>{if(header){doc.setFillColor(225,233,241);doc.rect(left+index*cellWidth,y,cellWidth,height,'F');}doc.rect(left+index*cellWidth,y,cellWidth,height);doc.text(lines,left+index*cellWidth+2,y+4);});y+=height;
    };
    row(section.headers,true);section.rows.forEach(values=>row(values));y+=8;
  }
  return new Uint8Array(doc.output('arraybuffer'));
}
