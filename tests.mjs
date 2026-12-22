import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import vm from "node:vm";
const source=readFileSync(new URL('src/app.js',import.meta.url),'utf8');
const {defaults,output,word,workbook,pdf,readRows}=vm.runInNewContext(source.replace("\nlogic();","\nreturn {defaults,output,word,workbook,pdf,readRows};"),{atob,unescape,encodeURIComponent});
const p={name:"Máy thử nghiệm",qty:2,price:"1.500.000",mode:"pct",disc:"10"};
const q={name:"Loa & phụ kiện",qty:1,price:400000,mode:"amt",disc:25000};
const base={...defaults,issued:"2026-12-22",client:"Khách thử",items:[p,q],order:"5",orderType:"pct",taxMode:"included",vat:"8"};
const bulk={type:"bulk",min:"2",mode:"pct",value:"10"};
const combo={type:"combo",partner:"b",mode:"amt",value:"50000"};
const special={type:"custom",title:"Thành viên & đối tác",mode:"pct",value:"2,5"};
const unit={name:"Thiết bị thử",price:"1.000.000",mode:"sale",disc:"900000",qty:"2",promos:[bulk,combo]};
const partner={name:"Phụ kiện thử",price:"200000",mode:"pct",disc:"",qty:"1",rowKey:"b"};
const cases=[
 ["base",{},2921250],
 ["extra",{taxMode:"extra"},3154950],
 ["free",{order:"100"},0],
 ["custom",{lineFormula:"SL*(GIA_LE-GIAM)+10000",totalFormula:"TONG_DONG - 5000",orderType:"amt",order:"30000",taxMode:"extra",vat:10},3366000],
 ["round",{order:0,items:[{...p,price:105,qty:3}]},285],
 ["many",{items:Array.from({length:72},(_,i)=>({...p,name:'Thiết bị số '+(i+1)}))},184680000],
 ["paste",{order:0,items:readRows("STT\tTên hàng\tSL\tGiá bán lẻ\tGiá đã giảm\n1\tSản phẩm thử\t4\t1.200.000\t950.000")},3800000],
 ["fraction",{items:[{...p,disc:"2,5"}],order:0},2925000],
 ["offers",{items:[unit,partner]},1634000],
 ["bulkOff",{items:[{...unit,qty:1}],order:0},900000],
 ["comboOff",{items:[unit],order:0},1620000],
 ["ordered",{items:[{...unit,promos:[combo,bulk,special]},partner],order:0},1691750],
 ["promoVAT",{items:[unit,partner],taxMode:"extra"},1764720],
 ["promoCustom",{items:[unit,partner],lineFormula:"(GIA_LE-GIAM)*SL+500",order:0},1721000],
 ["zeroSale",{items:[{...unit,disc:"0",promos:[]}],order:0},0],
 ["zero",{items:[{...p,disc:"100"}],order:0},0]
];
for(let [name,edits,expected] of cases){
 const d=output({...base,...edits});
 assert.equal(d.total,expected,name);
 for(const [ext,fn] of Object.entries({pdf,docx:word,xlsx:workbook})){
   const b=Buffer.from(fn(d));
   assert.equal(b.subarray(0,2).toString(),ext==="pdf"?"%P":"PK");
   if(process.argv[2]) writeFileSync(process.argv[2]+'/'+name+'.'+ext,b);
 }
 console.log(name,d.total);
}
const promoBill=output({...base,items:[unit,partner]});
assert.equal(promoBill.rows[0].sale,760000);
assert.equal(promoBill.rows[0].cut,240000);
assert.equal(promoBill.extraCut,280000);
assert.equal(promoBill.heads[3],"Giá niêm yết");assert.equal(promoBill.heads[4],"Giá sau khuyến mãi");
assert.match(promoBill.promoNotes.join(" "),/Mua nhiều giảm nhiều/);
assert.match(promoBill.promoNotes.join(" "),/Combo cùng Phụ kiện thử/);
assert.match(promoBill.rows[0].saleF,/IF\(D16>=2/);
assert.match(promoBill.rows[0].saleF,/D17>0/);
assert.equal(output({...base,items:[{...unit,qty:"1"}]}).promoNotes.length,0);
assert.equal(output({...base,items:[{...unit,promos:[{...combo,partner:""}]}],order:0}).total,1700000);
const invalid=[
 ...[{...bulk,min:1},{...bulk,value:"10.000 ₫"},{...combo,value:"5%"},{...bulk,min:2.5},{...bulk,value:"105"},{...bulk,value:"-1"},{...combo,partner:"",value:"950000"},null].map(rule=>({items:[{...unit,promos:[rule]}]})),
 {items:[]},{expiry:"2026-12-21"},{issued:""},{lineFormula:"SL / 0"},{totalFormula:"ABC"},{totalFormula:"-1"},{totalFormula:"TONG_DONG+("},{lineFormula:"1 2"},{order:101},{order:"3.333"},{orderType:"amt",order:"9000000"},{vat:-1},{vat:"101"},
 ...[{name:""},{price:""},{qty:0},{qty:"1,5"},{price:-1},{disc:"120"},{disc:"-5"},{mode:"amt",disc:"1.900.000"},{mode:"sale",disc:""},{mode:"sale",disc:"10%"},{mode:"sale",disc:"1.800.000"}].map(edit=>({items:[{...p,...edit}]}))
];
for(const change of invalid) assert.throws(()=>output({...base,...change}),JSON.stringify(change));
console.log('OK:',cases.length,'valid x 3 exports,',invalid.length,'invalid');

const {historyRecord,historySearch,cloneQuote}=vm.runInNewContext(source.replace("\nlogic();","\nreturn {historyRecord,historySearch,cloneQuote};"),{atob,unescape,encodeURIComponent,structuredClone});
const first={...base,code:"BG-0001",client:"Đặng Minh Ánh",phone:"090 111 22 33",company:"Công ty Đà Nẵng",expiry:"2027-01-01"};
const copy=historyRecord({...first,items:[unit,partner]},1634000);
const twin=cloneQuote(copy.snapshot,first,[]);
assert.equal(output(twin).total,1634000);
twin.items[0].promos[0].value="50";assert.equal(output(copy.snapshot).total,1634000);
const saved=historyRecord(first,2921250,10);
const second=historyRecord({...first,client:"Vũ Thị Hoa",company:"ABC",code:"BG-0002",phone:"",order:"15"},2613750,20);
const history=[saved,second];
for(const q of ["DANG ANH","đặng","da nang","0901112233","bg-0001","Ánh 2233"]){
 assert.equal(historySearch(history,q)[0],saved);
 assert.equal(historySearch(history,q).length,1)
}
assert.equal(historySearch(history,"không tồn tại").length,0);
assert.equal(historySearch(history,"")[0],second);
assert.equal(historySearch(history,"","old")[0],saved);
assert.equal(historySearch(history,"","total")[0],saved);
const cloned=cloneQuote(saved.snapshot,{code:"BG-0002",issued:"2027-02-28"},history);
assert.equal(cloned.code,"BG-0002-2");
assert.equal(cloned.expiry,"");
assert.equal(cloned.issued,"2027-02-28");
assert.equal(output(cloned).total,2921250);
cloned.items[0].name="Đã sửa";cloned.items[0].qty=7;
assert.equal(saved.snapshot.items[0].name,p.name);
assert.equal(output(saved.snapshot).total,2921250);
assert.equal(saved.snapshot.expiry,"2027-01-01");
assert.equal(JSON.stringify(historyRecord(saved.snapshot,saved.total,10)),JSON.stringify(saved));
console.log("OK: quote history, search, sort, copy, snapshot isolation");

const calls=[];
const {taxCode,fetchBusiness,businessResult,pastCustomer}=vm.runInNewContext(source.replace("\nlogic();","\nreturn {taxCode,fetchBusiness,businessResult,pastCustomer};"),{atob,unescape,encodeURIComponent,structuredClone,fetch:async(url,options)=>{
 calls.push({url,options});return {ok:true,json:async()=>({code:"00",data:{id:"0123456789-002",name:"  Công ty  thử  ",address:"Địa chỉ thử",shortName:"DEMO",internationalName:"Example"}})}
}});
assert.equal(taxCode(" 0123456789002 "),"0123456789-002");
assert.equal(taxCode("0123456789 - 002"),"0123456789-002");
assert.equal(taxCode("0123456789"),"0123456789");
for(const c of ["","012345678901","0123456789-11","ABC123","012/3456789","01234567890020"])assert.equal(taxCode(c),"");
const corp=await fetchBusiness("0123456789-002",new AbortController().signal);
assert.equal(corp.company,"Công ty thử");assert.equal(corp.shortName,"DEMO");
assert.equal(calls[0].url,"https://api.vietqr.io/v2/business/0123456789-002");
assert.equal(calls[0].options.credentials,"omit");
assert.equal(calls[0].options.referrerPolicy,"no-referrer");
assert.equal(calls[0].options.body,undefined);
for(const code of ["51","52","99"])assert.throws(()=>businessResult("0123456789",{code}));
assert.throws(()=>businessResult("0123456789-002",{code:"00",data:{id:"0123456789",name:"Công ty mẹ"}}));
await assert.rejects(fetchBusiness("12345",{}));assert.equal(calls.length,1);
const record=historyRecord({...first,ctax:"0123456789002"},2921250,1);
const other=historyRecord({...first,client:"Khách mới",ctax:"0123456789-002"},2921250,2);
assert.equal(pastCustomer([record,other],"0123456789-002").client,"Khách mới");
assert.equal(pastCustomer([record,other],"0123456789"),null);
console.log("OK: business lookup, invalid input, branch, transport, local customer matching");
