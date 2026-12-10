import { describe, it, expect } from 'vitest';
import { allocate } from '../src/engine';
const base={"salary":"50000","essentials":"18000","annual":"24000","repayments":"10000","months":6,"balance":"45000","complete":false,"debtStatus":"none","debts":[]};
const plan=(x={})=>allocate({...base,...x});
describe('financial rules',()=>{
 it('standard',()=>{const p=plan();expect(p.allocation).toEqual({wants:500000,emergency:800000,goals:300000,investments:400000,extraDebt:0,cash:0});expect(p.estimate).toBe(17)});
 it('cap and redistribute',()=>expect(plan({balance:'179000'}).allocation).toEqual({wants:675000,emergency:100000,goals:475000,investments:750000,extraDebt:0,cash:0}));
 it('starter',()=>expect(plan({balance:'0'}).allocation.emergency).toBe(2000000));
 it('deficit',()=>expect(plan({essentials:'55000'}).surplus).toBeLessThan(0));
 it('zero',()=>expect(plan({essentials:'38000'}).surplus).toBe(0));
 it('conflicting completion',()=>expect(plan({complete:true,balance:'100'}).gap).toBeGreaterThan(0));
 it('unknown debt',()=>expect(plan({debtStatus:'unsure'}).allocation.cash).toBe(2000000));
 it('debt cap',()=>expect(plan({debtStatus:'details',debts:[{type:'revolving',rate:'36',outstanding:'40000',cap:'15000',minimum:'5000',eligibility:'yes'}]}).allocation.extraDebt).toBe(1500000));
 it('full fund',()=>expect(plan({balance:'180000'}).allocation.investments).toBe(1000000));
 for(const x of ['-1','0','1.001','abc'])it('invalid salary '+x,()=>expect(()=>plan({salary:x})).toThrow());
 for(const r of [4.99,5,5.01,9.9,10,10.1,14.99,15,15.01])it('boundary '+r,()=>{const p=plan({salary:'100000',repayments:'0',annual:'0',essentials:String(100000-r*1000),balance:'100000'});expect(Object.values(p.allocation).reduce((s,v)=>s+v,0)).toBe(p.surplus)});
 for(let i=0;i<150;i++)it('generated reconciliation '+i,()=>{const salary=10000+i*713;const p=plan({salary:String(salary),essentials:String(Math.floor(salary*((i*17)%115)/100)),repayments:String(Math.floor(salary*((i*11)%45)/100)),annual:String(i*13),balance:String(i%3===0?0:i%3===1?salary*2:salary*20)});expect(Object.values(p.allocation).every(v=>Number.isInteger(v)&&v>=0)).toBe(true);expect(Object.values(p.allocation).reduce((s,v)=>s+v,0)).toBe(Math.max(0,p.surplus));expect(p.allocation.emergency).toBeLessThanOrEqual(p.gap)});
});
