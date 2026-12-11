import {validateInvite} from './validator.mjs';
const get=id=>document.getElementById(id);
const pretty=o=>JSON.stringify(o,null,2);
const p={title:'Design review',start:'2026-12-12T09:00:00-08:00',end:'2026-12-12T09:30:00-08:00',timeZone:'America/Los_Angeles'};
const b={status:'available',coverageStart:'2026-12-12T16:00:00Z',coverageEnd:'2026-12-12T22:00:00Z',intervals:[{start:'2026-12-12T17:15:00Z',end:'2026-12-12T17:45:00Z'}]};
const states={ready:'Ready for human review',conflict:'This time overlaps',needs_review:'More information needed'};
const text={BUSY_DATA_UNAVAILABLE:'The busy snapshot is not available.',OFFSET_ZONE_MISMATCH:'The offset and named timezone disagree.',UNKNOWN_TIME_ZONE:'The named timezone is not recognized.',INCOMPLETE_COVERAGE:'The busy snapshot does not cover the whole invite.',INVALID_JSON:'This field must contain valid JSON.'};
function check(){
 const inputs={}; const errors=[];
 for(const key of ['proposal','busy']){try{inputs[key]=JSON.parse(get(key).value)}catch{errors.push({field:key,code:'INVALID_JSON'});}}
 const result=errors.length?{status:'needs_review',issues:errors,conflicts:[]}:validateInvite(inputs.proposal,inputs.busy);
 get('verdict').textContent=states[result.status]; get('verdict').dataset.state=result.status;
 const reasons=result.issues.map(i=>`${i.field}: ${text[i.code]||i.code.toLowerCase().replaceAll('_',' ')+'.'}`);
 for(const c of result.conflicts)reasons.push(`Overlaps busy interval ${c.intervalIndex+1}.`);
 if(!reasons.length)reasons.push('No overlap found in the supplied snapshot. Review before sending.');
 get('reasons').replaceChildren(...reasons.map(s=>{const li=document.createElement('li');li.textContent=s;return li;}));
 get('output').textContent=pretty(result);
}
function sample(which){
 const proposal=structuredClone(p), busy=structuredClone(b);
 if(which==='adjacent'){busy.intervals[0].start='2026-12-12T17:30:00Z';}
 if(which==='zone'){proposal.start='2026-12-12T09:00:00-07:00';}
 get('proposal').value=pretty(proposal);get('busy').value=pretty(which==='unknown'?{status:'unavailable'}:busy);
 for(const button of document.querySelectorAll('[data-case]'))button.setAttribute('aria-pressed',String(button.dataset.case===which));
 check();
}
for(const button of document.querySelectorAll('[data-case]'))button.addEventListener('click',()=>sample(button.dataset.case));
get('check').addEventListener('submit',e=>{e.preventDefault();check();});
for(const id of ['proposal','busy'])get(id).addEventListener('input',()=>{
 for(const button of document.querySelectorAll('[data-case]'))button.setAttribute('aria-pressed','false');
 get('verdict').textContent='Inputs changed. Validate again.';
 delete get('verdict').dataset.state;
 get('reasons').replaceChildren();
 get('output').textContent='';
});
sample('overlap');
