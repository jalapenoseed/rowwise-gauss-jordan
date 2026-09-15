import test from 'node:test';
import assert from 'node:assert/strict';
import {q,matrix,equal,operate,reduce,nextMove,solution,generate,lessons} from '../dist/math.mjs';

test('exact fractions, signs, decimals, and invalid inputs',()=>{
  assert.equal(String(q('2/4')),'1/2');
  assert.equal(String(q('1/-3')),'-1/3');
  assert.equal(String(q('−.125')),'-1/8');
  assert.equal(String(q('1/3').add(q('1/6'))),'1/2');
  assert.equal(String(q('0.1').add(q('0.2'))),'3/10');
  for(const s of ['', '1/0', 'NaN', '2e3','Infinity','1/2/3'])assert.throws(()=>q(s));
});
test('operations affect the entire row and never mutate the input',()=>{
  const a=matrix([[1,1,5],[2,-1,1]]),before=JSON.stringify(a);
  assert.deepEqual(operate(a,{type:'add',source:0,target:1,factor:-2}).map(r=>r.map(String)),[['1','1','5'],['0','-3','-9']]);
  assert.deepEqual(operate(a,{type:'scale',target:0,factor:'1/2'}).map(r=>r.map(String)),[['1/2','1/2','5/2'],['2','-1','1']]);
  assert.deepEqual(operate(a,{type:'swap',target:0,source:1}).map(r=>r.map(String)),[['2','-1','1'],['1','1','5']]);
  assert.equal(JSON.stringify(a),before);
  for(const op of [{type:'scale',target:0,factor:0},{type:'add',target:0,source:0,factor:2},{type:'swap',target:0,source:0},{type:'scale',target:3,factor:1},{type:'add',target:0,source:1,factor:0},{type:'delete',target:0}])assert.throws(()=>operate(a,op));
});
test('all seven lessons reach canonical RREF and expected interpretations',()=>{
  const expected=[['unique',['x = 2','y = 3']],['unique',['x = 1','y = 2']],['unique',['x = 4','y = 3']],['unique',['x = 1/3','y = 1/3']],['unique',['x = 1','y = 2','z = 3']],['infinite',['x = 5 − 2·y','y is free (any real number)']],['none',['No solution. A row says 0 = 1, which is impossible.']]];
  lessons.forEach((l,i)=>{const a=matrix(l.a),s=solution(a);assert.equal(s.kind,expected[i][0],l.name);assert.deepEqual(s.lines,expected[i][1],l.name);assert.equal(nextMove(s.rref),null);assert.ok(equal(reduce(s.rref),s.rref));});
});
test('zero columns, zero rows, and contradictory 3-variable systems',()=>{
  assert.deepEqual(reduce(matrix([[0,0,0],[0,0,0]])).map(r=>r.map(String)),[['0','0','0'],['0','0','0']]);
  assert.equal(solution(matrix([[0,0,0],[0,0,0]])).kind,'infinite');
  assert.equal(solution(matrix([[0,0,2],[0,0,0]])).kind,'none');
  const r=reduce(matrix([[0,1,2,5],[0,2,4,10],[0,0,0,1]]));
  assert.equal(nextMove(r),null);
  assert.equal(solution(r).kind,'none');
  const free=solution(matrix([[0,1,2,5],[0,2,4,10],[0,0,0,0]]));
  assert.deepEqual(free.lines,['y = 5 − 2·z','x is free (any real number)','z is free (any real number)']);
});
test('generated problems reduce and legal moves preserve their solution sets',()=>{
  let seed=7341;const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  for(const level of ['first','three','fractions','swap','infinite','none'])for(let i=0;i<35;i++){
    const a=generate(level,random),r=reduce(a),s=solution(a);
    assert.equal(s.kind,level==='infinite'?'infinite':level==='none'?'none':'unique');
    const changed=operate(operate(operate(a,{type:'swap',target:0,source:1}),{type:'scale',target:0,factor:'-2/3'}),{type:'add',target:1,source:0,factor:'7/5'});
    assert.ok(equal(reduce(changed),r),`${level}: equivalence`);
    if(s.kind==='unique'){
      const answer=r.map(row=>row.at(-1));
      for(const row of a){let sum=q(0);for(let j=0;j<answer.length;j++)sum=sum.add(row[j].mul(answer[j]));assert.ok(sum.eq(row.at(-1)),'solution satisfies original equations');}
    }
  }
});
