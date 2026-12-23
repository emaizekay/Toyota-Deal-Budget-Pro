(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Deal9=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const round=n=>Math.round((n+Number.EPSILON)*100)/100;
const amount=x=>Number.isFinite(Number(x))&&Number(x)>=0?round(Math.min(Number(x),1e12)):0;
const tier=p=>p<5?0:p<10?5:p<15?10:p<20?15:p<25?20:p<30?25:30;
const dateOK=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const status=x=>['confirmed','pending','review','rejected'].includes(x)?x:'pending';
function rateSignature(d,c,n){return JSON.stringify([d.model.trim(),c.price,c.color,d.colorMode,tier(c.downPct),d.paymentMode,d.financeName||'',d.rateSource||'',d.rateFrom||'',d.rateUntil||'',n,d.rates[n]])}
function rateReady(d,c,n,today){return !!((!d.rateFrom||dateOK(d.rateFrom)&&d.rateFrom<=today)&&(!d.rateUntil||dateOK(d.rateUntil)&&today<=d.rateUntil)&&c.options.find(o=>o.n===n)?.rate!==null&&d.rateStamp?.[n]===rateSignature(d,c,n))}
function paymentSignature(d,c,n){return JSON.stringify([rateSignature(d,c,n),c.loan,c.down])}
function enhance(d,c,today){
 const confirmedBudget=round((status(d.dealerStatus)==='confirmed'?amount(d.dealer):0)+d.campaigns.reduce((s,x)=>s+(status(x.status)==='confirmed'?amount(x.amount):0),0));
 const totalBudget=round((status(d.dealerStatus)==='rejected'?0:amount(d.dealer))+d.campaigns.reduce((s,x)=>s+(status(x.status)==='rejected'?0:amount(x.amount)),0));
 return {...c,totalBudget,remaining:round(totalBudget-c.totalUsed),confirmedBudget,confirmedRemaining:round(confirmedBudget-c.totalUsed),pendingBudget:round(totalBudget-confirmedBudget),options:c.options.map(o=>{
  const v=d.verified?.[o.n],valid=v&&v.signature===paymentSignature(d,c,o.n)&&o.monthly!==null&&Number.isFinite(v.amount)&&v.amount>=0&&(c.loan===0?v.amount===0:v.amount>0);
  const monthly=valid?round(v.amount):o.monthly;
  return {...o,formulaMonthly:o.monthly,monthly,delivery:d.paymentMode==='beginning'?(monthly===null?null:round(c.deliveryBase+monthly)):c.deliveryBase,verified:!!valid,staleVerified:!!v&&!valid};
 })};
}
function budgetReady(d,c){return c.confirmedRemaining>=0}
function reverse(d,c,n,target,mode,calc){
 if(!Number.isFinite(target)||target<0||c.base<=0||c.invalidDown)return {possible:false,reason:'กรุณาตรวจสอบราคารถ เงินดาวน์ และเป้าหมาย'};
 const opt=c.options.find(x=>x.n===n);
 if(!opt||opt.rate===null)return {possible:false,reason:'กรอกเรทดอกเบี้ยที่ยืนยันแล้วของงวดที่เลือก'};
 if(mode==='discount'){if(opt.delivery===null)return {possible:false,reason:'ยังไม่ทราบยอดวันรับรถ'};return {possible:true,discount:round(Math.max(0,amount(d.subDown)+opt.delivery-target)),note:'ซับดาวน์ลดเฉพาะยอดวันรับรถ ไม่ลดค่างวด'}}
 const max=Math.round(c.base*100);
 function val(i){const x=calc({...d,downDriver:'amount',downAmount:i/100});const o=x.options.find(o=>o.n===n);return mode==='monthly'?o.monthly:o.delivery}
 let l=0,h=max;
 if(mode==='monthly'){
  if(val(h)>target)return {possible:false,reason:'ไม่ถึงค่างวดเป้าหมาย'};
  while(l<h){const m=Math.floor((l+h)/2);if(val(m)<=target)h=m;else l=m+1}
 }else if(mode==='delivery'){
  if(val(0)>target)return {possible:false,reason:'แม้ดาวน์ 0 บาทก็เกินเป้าหมาย'};
  while(l<h){const m=Math.ceil((l+h)/2);if(val(m)<=target)l=m;else h=m-1}
 }else return {possible:false,reason:'ไม่รองรับเป้าหมายนี้'};
 const down=l/100,result=calc({...d,downDriver:'amount',downAmount:down});
 return {possible:true,down,percent:result.downPct,rateBandChanged:tier(c.downPct)!==tier(result.downPct),value:val(l)};
}
return {enhance,rateSignature,rateReady,paymentSignature,budgetReady,reverse,tier,dateOK,status};
});
