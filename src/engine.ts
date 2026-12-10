/* Pure allocation engine. Monetary values in returned plan are integer paise. */
export function allocate(x){
 const keys=["wants","emergency","goals","investments","extraDebt","cash"];
 const a=Object.fromEntries(keys.map(k=>[k,0]));
 const money=(v,name,optional=false)=>{if(optional&&(v===""||v==null))return null;const s=String(v??"");if(!/^\d{1,9}(\.\d{1,2})?$/.test(s))throw Error(name+" must be a non-negative amount with at most two decimals.");return Math.round(Number(s)*100)};
 const salary=money(x.salary,"Salary");if(!salary)throw Error("Enter a positive take-home salary.");
 const essentials=money(x.essentials,"Essentials"),annual=money(x.annual,"Annual obligations"),provision=Math.round(annual/12),required=money(x.repayments,"Mandatory debt payments");
 const fixed=essentials+provision+required,surplus=salary-fixed,ratio=surplus/salary;
 const months=Number(x.months);if(!Number.isInteger(months)||months<3||months>12)throw Error("Choose 3–12 months.");
 const balance=money(x.balance,"Emergency savings",true),target=fixed*months,starter=fixed;
 const warnings=[];
 if(!fixed)warnings.push("No unavoidable costs entered. Confirm that this is intentional.");
 if(annual%12)warnings.push("Monthly annual-expense provision is rounded to the nearest paise.");
 if(balance===null)warnings.push(x.complete?"Emergency completion is self-declared; balance unknown.":"Emergency balance unknown; zero assumed for planning.");
 if(balance!==null&&Boolean(x.complete)!==(balance>=target))warnings.push("Emergency completion declaration differs from the entered balance; the balance takes precedence.");
 const actual=balance??(x.complete?target:0);
 const debtRatio=required/salary,commitRatio=fixed/salary;
 const debtBand=required===0?"None":required*5<=salary?"Low":required*10<=salary*3?"Moderate":required*5<=salary*2?"Elevated":"High";
 const fixedBand=fixed>salary?"Deficit":fixed===salary?"No surplus":fixed*10>salary*9?"Very limited":fixed*10>salary*8?"Highly constrained":fixed*5>salary*3?"Constrained":"Lower burden";
 if(debtBand==="High"||debtBand==="Elevated")warnings.push("Debt repayments are elevated relative to take-home pay; review affordability.");
 if(commitRatio>.8)warnings.push("Mandatory commitments leave limited room for flexibility.");
 const rows=(x.debts??[]).map((d,j)=>{const interest=d.rate===""||d.rate==null?null:Number(d.rate);if(interest!==null&&(!Number.isFinite(interest)||interest<0||interest>1000))throw Error("Invalid annual interest rate.");return {j,type:d.type,rate:interest,cap:money(d.cap,"Extra repayment limit",true),outstanding:money(d.outstanding,"Debt balance",true),minimum:money(d.minimum,"Debt minimum"),eligibility:d.eligibility}});
 if(rows.reduce((s,d)=>s+d.minimum,0)>required)throw Error("Itemised debt minimums exceed the mandatory repayment total.");
 if(x.debtMode==="detail"&&rows.reduce((s,d)=>s+d.minimum,0)!==required)throw Error("Detailed debt payments must equal the mandatory total.");
 if(!["none","unsure","details"].includes(x.debtStatus))throw Error("Choose debt status.");
 if(x.debtStatus==="none"&&rows.length)throw Error("Remove debt details or select the details status.");
 let unresolved=x.debtStatus==="unsure"||(x.debtStatus==="details"&&!rows.length),blocked=false;
 const eligible=[];
 for(const d of rows){
   if(d.outstanding===0)continue;
   if(d.rate===null&&d.type!=="revolving"){unresolved=true;continue}
   if(!(d.type==="revolving"||d.rate>12))continue;
   if(d.eligibility==="no"){blocked=true;continue}
   if(d.eligibility!=="yes"||d.cap===null||d.outstanding===null||d.rate===null){unresolved=true;continue}
   if(d.cap>d.outstanding)throw Error("Extra repayment limit cannot exceed outstanding debt.");
   if(d.cap>0)eligible.push(d);else blocked=true;
 }
 if(unresolved)warnings.push("Debt details are unresolved. Hold discretionary money in liquid cash until clarified.");
 if(blocked)warnings.push("Expensive debt cannot currently be prepaid or has no available extra repayment capacity. Review terms before investing.");
 const order=["wants","emergency","goals","investments"];
 const split=(amount,weights)=>{const sum=weights.reduce((s,w)=>s+w,0);const raw=weights.map(w=>amount*w/sum);const parts=raw.map(Math.floor);let rem=amount-parts.reduce((s,v)=>s+v,0);const ranks=raw.map((v,i)=>({i,f:v-parts[i]})).filter(q=>weights[q.i]>0).sort((p,q)=>q.f-p.f||p.i-q.i);for(let j=0;j<rem;j++)parts[ranks[j%ranks.length].i]++;return parts};
 const defaults=(complete)=>complete?[25,0,25,50]:[25,40,15,20];
 const custom=(complete)=>{const v=complete?x.weightsComplete:x.weightsIncomplete;if(v==null)return defaults(complete);if(!Array.isArray(v)||v.length!==4||v.some(q=>!Number.isFinite(q)||q<0)||Math.abs(v.reduce((s,q)=>s+q,0)-100)>1e-8||(complete?v[1]!==0:v[1]<=0))throw Error("Allocation weights must total 100%; emergency weight must match fund status.");return v};
 custom(false); custom(true);
 const t=Math.max(0,Math.min(1,(ratio-.05)/.10));
 const weights=(complete)=>{const base=custom(complete),protect=complete?[0,0,100,0]:[0,100,0,0];return base.map((v,i)=>v*t+protect[i]*(1-t))};
 let left=Math.max(0,surplus);const stage=[],payments=[];
 const take=(k,v)=>{const n=Math.min(left,Math.max(0,v));a[k]+=n;left-=n;return n};
 if(left){const n=take("emergency",starter-actual);if(n)stage.push("Starter emergency reserve");
 if(unresolved){if(take("cash",left))stage.push("Debt clarification reserve")}
 else {eligible.sort((p,q)=>q.rate-p.rate||p.j-q.j);for(const d of eligible){const n=take("extraDebt",d.cap);if(n)payments.push({index:d.j,amount:n});}if(a.extraDebt)stage.push("Extra debt repayments");
 if(left){const gap=Math.max(0,target-actual-a.emergency);const portions=split(left,weights(gap===0));let overflow=0;for(let i=0;i<4;i++){const k=order[i];const n=k==="emergency"?Math.min(gap,portions[i]):portions[i];a[k]+=n;overflow+=portions[i]-n}if(overflow){const more=split(overflow,weights(true));for(let i=0;i<4;i++)a[order[i]]+=more[i]}left=0;stage.push("Normal surplus allocation")}}
 }
 if(surplus<0)warnings.push("Fixed commitments exceed income. No discretionary allocation is available.");
 if(surplus===0)warnings.push("No surplus is available.");
 if(a.investments)warnings.push("Investment allocations are illustrative; returns are uncertain. No product is recommended.");
 return {salary,essentials,annual,provision,required,fixed,surplus,ratio,debtRatio,commitRatio,debtBand,fixedBand,target,starter,balance,actual,gap:Math.max(0,target-actual),allocation:a,stage,payments,warnings,months,estimate:balance!==null&&a.emergency>0?Math.ceil(Math.max(0,target-actual)/a.emergency):null};
}
