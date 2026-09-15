// Exact rational arithmetic. No floating-point rounding enters a row operation.
const gcd = (a,b) => { a=a<0n?-a:a; b=b<0n?-b:b; while(b) [a,b]=[b,a%b]; return a||1n; };
export class Q {
  constructor(n,d=1n) { n=BigInt(n); d=BigInt(d); if(!d) throw Error('A denominator cannot be zero.'); if(d<0n){n=-n;d=-d;} const g=gcd(n,d); this.n=n/g; this.d=d/g; if(this.n.toString().length>180 || this.d.toString().length>180) throw Error('These numbers have grown very large. Undo a move or restart to keep the exercise manageable.'); Object.freeze(this); }
  add(b){b=q(b);return new Q(this.n*b.d+b.n*this.d,this.d*b.d);}
  mul(b){b=q(b);return new Q(this.n*b.n,this.d*b.d);}
  neg(){return new Q(-this.n,this.d);}
  inv(){if(!this.n)throw Error('You cannot divide by zero.');return new Q(this.d,this.n);}
  eq(b){b=q(b);return this.n===b.n&&this.d===b.d;}
  get zero(){return this.n===0n;}
  toString(){return this.d===1n?String(this.n):`${this.n}/${this.d}`;}
  toJSON(){return this.toString();}
}
export function q(value){
  if(value instanceof Q)return value;
  if(typeof value==='number' && Number.isSafeInteger(value))return new Q(value);
  const s=String(value).trim().replaceAll('−','-');
  if(!s || s.length>32)throw Error('Enter a number, such as -2, 0.5, or 1/3.');
  if(/^[+-]?\d+\s*\/\s*[+-]?\d+$/.test(s)){const [n,d]=s.split('/').map(x=>x.trim());return new Q(n,d);}
  if(/^[+-]?\d+$/.test(s))return new Q(s);
  if(/^[+-]?(?:\d+\.\d*|\.\d+)$/.test(s)){const neg=s.startsWith('-'),a=s.replace(/^[+-]/,'').split('.');return new Q((neg?-1n:1n)*BigInt((a[0]||'0')+a[1]),10n**BigInt(a[1].length));}
  throw Error('Use a whole number, decimal, or fraction such as -2/3.');
}
export const matrix = a=>a.map(row=>row.map(q));
export const equal = (a,b)=>a.length===b.length&&a.every((r,i)=>r.length===b[i].length&&r.every((v,j)=>v.eq(b[i][j])));
export function operate(a,op){
  if(!op||!['swap','scale','add'].includes(op.type))throw Error('Choose a valid row operation.');
  if(!Number.isInteger(op.target)||op.target<0||op.target>=a.length)throw Error('Choose a target row.');
  const b=a.map(r=>[...r]),t=op.target;
  if(op.type==='scale'){const k=q(op.factor);if(k.zero)throw Error('Multiplying a row by zero loses information. Use a nonzero multiplier.');b[t]=b[t].map(v=>v.mul(k));}
  else {
    const s=op.source;
    if(!Number.isInteger(s)||s<0||s>=a.length||s===t)throw Error('Choose two different rows.');
    if(op.type==='swap')[b[t],b[s]]=[b[s],b[t]];
    else {const k=q(op.factor);if(k.zero)throw Error('Adding zero times a row makes no change. Choose another multiplier.');b[t]=b[t].map((v,j)=>v.add(a[s][j].mul(k)));}
  }
  if(equal(a,b))throw Error('That move leaves the matrix unchanged. Try a different move.');
  return b;
}
const R=i=>`R${i+1}`;
export function notation(op){return op.type==='swap'?`${R(op.target)} ↔ ${R(op.source)}`:op.type==='scale'?`${R(op.target)} ← (${q(op.factor)}) × ${R(op.target)}`:`${R(op.target)} ← ${R(op.target)} + (${q(op.factor)}) × ${R(op.source)}`;}
// Canonical next move accepts any matrix, including rectangular and inconsistent systems.
export function nextMove(a){
  let row=0;
  for(let col=0;col<a[0].length&&row<a.length;col++){
    let pivot=row;while(pivot<a.length&&a[pivot][col].zero)pivot++;
    if(pivot===a.length)continue;
    const label=col===a[0].length-1?'constant': ['x','y','z'][col];
    if(pivot!==row)return {type:'swap',target:row,source:pivot,col,why:`The next pivot position is zero. Move a row with a nonzero entry into row ${row+1}. Swapping equations preserves their solutions.`};
    if(!a[row][col].eq(1))return {type:'scale',target:row,factor:a[row][col].inv().toString(),col,why:`Make the ${label} pivot equal to 1. Multiply every entry in row ${row+1}, including the constant, by ${a[row][col].inv()}.`};
    for(let i=0;i<a.length;i++)if(i!==row&&!a[i][col].zero)return {type:'add',target:i,source:row,factor:a[i][col].neg().toString(),col,why:`Clear the ${a[i][col]} in row ${i+1}. Since the pivot is 1, adding ${a[i][col].neg()} times row ${row+1} makes that entry zero. Apply the same calculation across the entire row.`};
    row++;
  }
  return null;
}
export function reduce(a){let b=a.map(r=>[...r]),op,steps=0;while((op=nextMove(b))){if(++steps>80)throw Error('Reduction did not converge.');b=operate(b,op);}return b;}
export function solution(a){
  const r=reduce(a),n=r[0].length-1;
  if(r.some(row=>row.slice(0,n).every(v=>v.zero)&&!row[n].zero))return {kind:'none',rref:r,lines:['No solution. A row says 0 = 1, which is impossible.']};
  const pivots=r.map(row=>row.slice(0,n).findIndex(v=>!v.zero)).filter(i=>i>=0);
  const free=Array.from({length:n},(_,i)=>i).filter(i=>!pivots.includes(i));
  const vars=['x','y','z'];
  const lines=[];
  r.forEach(row=>{const p=row.slice(0,n).findIndex(v=>!v.zero);if(p<0)return;let s=`${vars[p]} = ${row[n]}`;for(const f of free){const c=row[f].neg();if(c.zero)continue;const abs=new Q(c.n<0n?-c.n:c.n,c.d);s+=` ${c.n<0n?'−':'+'} ${abs.eq(1)?'':`${abs}·`}${vars[f]}`;}lines.push(s);});
  free.forEach(f=>lines.push(`${vars[f]} is free (any real number)`));
  return {kind:free.length?'infinite':'unique',rref:r,lines};
}
export const lessons = [
  {name:'Your first elimination',topic:'2 equations · whole numbers',title:'One variable at a time.',intro:'Each row is an equation. Your goal is to turn the left side into 1s on the diagonal and 0s everywhere else. Then the last column gives x and y.',a:[[1,1,5],[2,-1,1]],key:'first'},
  {name:'Make a pivot equal to 1',topic:'Scale a row',title:'Start with a leading 1.',intro:'A pivot is the first nonzero entry in a row. Turn it into 1 by dividing the entire row by that number. In this app, multiply by its reciprocal.',a:[[2,4,10],[0,3,6]],key:'scale'},
  {name:'When you need to swap',topic:'Move a nonzero pivot into place',title:'A zero is a reason to swap.',intro:'You cannot divide by zero. If your pivot position is zero, look below it and swap in a row with a nonzero entry.',a:[[0,2,6],[1,-1,1]],key:'swap'},
  {name:'Get comfortable with fractions',topic:'Keep every answer exact',title:'Fractions are welcome here.',intro:'Fractions keep the arithmetic exact. Type 1/2 or -2/3. The app reduces fractions automatically, so 2/4 and 1/2 count as the same answer.',a:[[2,1,1],[1,-1,0]],key:'fractions'},
  {name:'Three variables',topic:'The same moves, one more column',title:'One more variable. Same idea.',intro:'Work from left to right. Make each pivot 1, then clear the rest of its column above and below. Repeat until each variable stands alone.',a:[[1,1,1,6],[2,-1,1,3],[1,2,-1,2]],key:'three'},
  {name:'Infinitely many solutions',topic:'Recognize a free variable',title:'Sometimes a variable stays free.',intro:'A row of all zeros says 0 = 0. It adds no restriction. If the system is consistent and a variable has no pivot, it can take any value, giving infinitely many solutions.',a:[[1,2,5],[2,4,10]],key:'infinite'},
  {name:'No solution',topic:'Spot a contradiction',title:'Some equations cannot agree.',intro:'A row with all zero coefficients but a nonzero constant says something impossible, like 0 = 1. That means the original system has no solution.',a:[[1,2,5],[2,4,12]],key:'none'}
];
export function generate(level,random=Math.random){
  const pick=()=>Math.floor(random()*7)-3;
  if(level==='infinite'||level==='none'){let a=pick()||1,b=pick()||2,c=pick();return matrix([[a,b,c],[2*a,2*b,2*c+(level==='none'?1:0)]]);}
  if(level==='fractions'){let a=pick()||2,b=pick()||3;return matrix([[2,1,a],[1,-1,b]]);}
  const n=level==='three'?3:2,x=Array.from({length:n},pick);
  let a=matrix(Array.from({length:n},(_,i)=>[...Array.from({length:n},(_,j)=>i===j?1:0),x[i]]));
  for(let k=0;k<(n===3?4:3);k++){const t=k%n,s=(k+1)%n;a=operate(a,{type:'add',target:t,source:s,factor:(Math.floor(random()*3)+1)*(random()<.5?-1:1)});}
  if(level==='swap')a=matrix([[0,1,x[1]],[1,1,x[0]+x[1]]]);
  return a;
}
