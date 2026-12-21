// MathML Core, written by hand: no library. Inline mathematics with $(…), displayed with display(…).
// Variables are <mi> (italic, set by site.css), names of functions <mi class="up"> (upright), numbers <mn>,
// operators <mo>. Every formula on the site is built from these, so inline and displayed symbols match.
export const v=x=>`<mi>${x}</mi>`;
export const up=x=>`<mi class="up">${x}</mi>`;
export const n=x=>`<mn>${x}</mn>`;
export const o=(x,attrs='')=>`<mo${attrs}>${x}</mo>`;
export const row=(...xs)=>`<mrow>${xs.join('')}</mrow>`;
export const sub=(b,s)=>`<msub>${b}${s}</msub>`;
export const sup=(b,s)=>`<msup>${b}${s}</msup>`;
export const subsup=(b,s,t)=>`<msubsup>${b}${s}${t}</msubsup>`;
export const frac=(a,b)=>`<mfrac>${a}${b}</mfrac>`;
export const under=(b,s)=>`<munder>${b}${s}</munder>`;
// Brackets that do not stretch: the formulas here are one line high.
export const paren=(...xs)=>row(o('(',' stretchy="false"'),...xs,o(')',' stretchy="false"'));
export const bracket=(...xs)=>row(o('[',' stretchy="false"'),...xs,o(']',' stretchy="false"'));
export const norm=(...xs)=>row(o('‖',' stretchy="false"'),...xs,o('‖',' stretchy="false"'));
export const space=`<mspace width="1em"></mspace>`;
export const $=(...xs)=>`<math>${xs.join('')}</math>`;
export const display=(...xs)=>`<math display="block">${xs.join('')}</math>`;
