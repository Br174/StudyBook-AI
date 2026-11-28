import assert from 'node:assert/strict';
import {jsPDF} from 'jspdf';
import {readingRunsV148,visibleReadingTextV148,READING_BLUE_V148,READING_BLUE_RGB_V148} from '../src/lib/readingTypographyV148.js';
import {measuredWrapV148} from '../src/lib/exportExplainedPdfV122.js';
const raw="La teoria studia la **(validità)**, la sociologia l'**(efficacia)**. Il diritto (naturale) e 2 * 3 = 6.";
const before=raw;
const terms=[{term:'validità'},{term:'efficacia'},{term:'diritto'}];
const runs=readingRunsV148(raw,terms);
assert.equal(runs.map(r=>r.text).join(''),"La teoria studia la validità, la sociologia l'efficacia. Il diritto (naturale) e 2 * 3 = 6.");
assert.deepEqual(runs.filter(r=>r.kind==='term').map(r=>r.text),['validità','efficacia','diritto']);
assert.equal(raw,before);
assert.equal(visibleReadingTextV148('**Capitolo I**'),'Capitolo I');
assert.equal(visibleReadingTextV148('x ** 2 e (a+b)'),'x ** 2 e (a+b)');
assert.deepEqual(readingRunsV148('invalidità, VALIDITÀ',terms).filter(x=>x.kind==='term').map(x=>x.text),['VALIDITÀ']);
assert.equal(READING_BLUE_V148,'#1767ab');
assert.deepEqual(READING_BLUE_RGB_V148,[23,103,171]);
const pdf=new jsPDF({unit:'mm'});
const lines=measuredWrapV148(pdf,visibleReadingTextV148(raw),42,'body',{raw,glossary:terms});
assert.ok(lines.length>1);
assert.equal(lines.map(l=>l.map(r=>r.text).join('')).join(' '),visibleReadingTextV148(raw));
assert.deepEqual(lines.flat().filter(r=>r.kind==='term').map(r=>r.text),['validità','efficacia','diritto']);
for(const line of lines){
 let width=0;
 for(const run of line){pdf.setFont('helvetica',run.kind==='plain'?'normal':'bold');width+=pdf.getTextWidth(run.text);}
 assert.ok(width<=42.01);
}
assert.deepEqual(measuredWrapV148(pdf,'**Titolo**',100,'heading'),['Titolo']);
console.log('LAB148 PASS: marked and plain glossary terms, real bold wrapping, headings, math and saved source preserved.');
