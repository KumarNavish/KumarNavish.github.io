// MathML Core, written by hand: no library. Inline mathematics with $(…), displayed with display(…).
// Variables are <mi> (italic, set by site.css), names of functions <mi class="up"> (upright), numbers <mn>,
// operators <mo>. Every formula on the site is built from these, so inline and displayed symbols match.
export const v=x=>`<mi>${x}</mi>`;
export const up=x=>`<mi class="up">${x}</mi>`;
export const n=x=>`<mn>${x}</mn>`;
export const o=(x,attrs='')=>`<mo${attrs}>${x}</mo>`;
export const t=x=>`<mtext>${x}</mtext>`;
export const row=(...xs)=>`<mrow>${xs.join('')}</mrow>`;
export const sub=(b,s)=>`<msub>${b}${s}</msub>`;
export const sup=(b,s)=>`<msup>${b}${s}</msup>`;
export const subsup=(b,s,t)=>`<msubsup>${b}${s}${t}</msubsup>`;
export const frac=(a,b)=>`<mfrac>${a}${b}</mfrac>`;
export const root=x=>`<msqrt>${x}</msqrt>`;
export const over=x=>`<mover accent="true">${x}<mo stretchy="false">¯</mo></mover>`;
export const under=(b,s)=>`<munder>${b}${s}</munder>`;
// Brackets that do not stretch: the formulas here are one line high.
export const paren=(...xs)=>row(o('(',' stretchy="false"'),...xs,o(')',' stretchy="false"'));
export const bracket=(...xs)=>row(o('[',' stretchy="false"'),...xs,o(']',' stretchy="false"'));
export const norm=(...xs)=>row(o('‖',' stretchy="false"'),...xs,o('‖',' stretchy="false"'));
export const floor=(...xs)=>row(o('⌊',' stretchy="false"'),...xs,o('⌋',' stretchy="false"'));
export const thin=`<mspace width=".17em"></mspace>`;
export const pause=`<mspace width=".6em"></mspace>`;
export const space=`<mspace width="1em"></mspace>`;
export const $=(...xs)=>`<math>${xs.join('')}</math>`;
export const display=(...xs)=>`<math display="block">${xs.join('')}</math>`;
// A displayed formula in pieces: one line where there is room, broken between pieces where there is not.
// A piece is a list of MathML nodes, or a word set between two formulas.
export const lines=pieces=>`<div class="formula">${pieces.map(p=>typeof p==='string'?`<span>${p}</span>`:display(row(...p))).join('')}</div>`;
