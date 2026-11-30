import {studyBlocks159,TITLE_RGB159,SUBTITLE_RGB159,TERM_RGB159,breakBefore159} from './studyPresentationV159.js';
import {jsPDF} from 'jspdf';
import {explainedPrintMetricsV156} from './accessibility.js';
import {measuredWrapV148} from './exportExplainedPdfV122.js';
import {visibleReadingTextV148} from './readingTypographyV148.js';
import {globalGlossary157} from './globalReaderV157.js';
import {deliverBlob} from './fileDelivery.js';
export function buildGlobalPdf157(state,notes,accessibility){
 const m=explainedPrintMetricsV156(accessibility),doc=new jsPDF({unit:'mm',format:'a4',compress:true});
 const margin=17*m.marginScale,gap=5,width=210-2*margin-gap,bodyWidth=width*.69,sideWidth=width-bodyWidth,sideX=margin+bodyWidth+gap,bottom=273;
 const paint=()=>{doc.setFillColor(...m.background);doc.rect(0,0,210,297,'F');doc.setDrawColor(210,222,235);doc.line(sideX-2,23,sideX-2,bottom);};
 const draw=(text,x,y,size,bold=false,blue=false)=>{doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(...(blue===2?SUBTITLE_RGB159:blue?TITLE_RGB159:bold?TERM_RGB159:[32,33,36]));doc.text(text,x,y);};
 const wrap=(text,w,size,bold=false)=>{doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);return doc.splitTextToSize(visibleReadingTextV148(text),w);};
 for(let i=0;i<state.pages.length;i++){
  const p=state.pages[i],glossary=notes[i]||[];
  const body=[];
  const blocks=p.blocks159||[{kind:'chapter-title',text:p.title||'Sintesi generale'},...studyBlocks159(p.text)];
  for(const block of blocks){
   const heading=block.kind!=='paragraph';
   const lines=heading?wrap(block.text,bodyWidth,m.heading,true):(()=>{try{return measuredWrapV148(doc,block.text,bodyWidth,'body',{raw:block.text,glossary},m);}catch(e){if(e.code!=='V122_PDF_UNBREAKABLE_TOKEN')throw e;return wrap(block.text,bodyWidth,m.body).map(text=>[{text,kind:'plain'}]);}})();
   const step=heading?m.headingLine:m.bodyLine,capacity=bottom-28;
   // Paragraphs and headings stay whole whenever they fit a sheet.
   const max=Math.max(1,Math.floor(capacity/step));
   for(let j=0;j<lines.length;j+=max){const group=lines.slice(j,j+max);body.push({lines:group,kind:block.kind,heading,height:group.length*step,step});}
  }
  const side=[];
  for(const note of glossary){
   for(const line of wrap(note.term,sideWidth,m.glossaryTitle,true))side.push({line,bold:true,height:m.glossaryTitleLine,size:m.glossaryTitle});
   for(const line of wrap(note.definition,sideWidth,m.glossary))side.push({line,bold:false,height:m.glossaryLine,size:m.glossary});
   side.push({line:'',height:2,size:m.glossary});
  }
  let bi=0,si=0,part=0;
  do{
   if(i||part)doc.addPage();paint();
   draw((state.kind159||'Sintesi generale')+' · Pagina '+p.label+(part?' · continuazione '+part:''),margin,15,9,true,true);
   if(glossary.length)draw('Termini utili',sideX,20,9,true,true);
   let y=28,sy=28;
   while(bi<body.length&&y+body[bi].height<=bottom){
    if(breakBefore159(body,bi,y-28,bottom-28))break;
    const item=body[bi++];
    for(const line of item.lines){
     if(item.heading)draw(line,margin,y,m.heading,true,item.kind==='section-title'?2:1);
     else{let x=margin;for(const run of line){draw(run.text,x,y,m.body,run.kind!=='plain');x+=doc.getTextWidth(run.text);}}
     y+=item.step;
    }
   }
   while(si<side.length&&sy+side[si].height<=bottom){
    const item=side[si++];if(item.line)draw(item.line,sideX,sy,item.size,item.bold);sy+=item.height;
   }
   part++;
  }while(bi<body.length||si<side.length);
 }
 for(let n=1;n<=doc.getNumberOfPages();n++){doc.setPage(n);doc.setFontSize(9);doc.setTextColor(80,96,118);doc.text(String(n),105,289,{align:'center'});}
 return doc;
}
export async function exportGlobalPdf157(id,state,accessibility,{onProgress=()=>{},signal}={}){
 const notes=[];
 // No silently missing glossary: reuse persisted notes, fetch only absent pages, stop on failure.
 for(const page of state.pages){
  if(signal?.aborted)throw Error('Esportazione annullata.');
  onProgress('Glossario PDF · '+(notes.length+1)+'/'+state.pages.length);
  notes.push(await globalGlossary157(id,state,page,{signal}));
 }
 const doc=buildGlobalPdf157(state,notes,accessibility);
 return deliverBlob(doc.output('blob'),state.title.replace(/\.[^.]+$/,'')+'_sintesi_generale.pdf');
}
