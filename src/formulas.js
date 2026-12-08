function formula(input,vars,refs){
 const s=String(input).trim().replace(/^=/,'').replace(/\s/g,'').toUpperCase();if(s.length>180||!s)throw Error('Công thức cần có từ 1 đến 180 ký tự.');
 let pos=0;function atom(){let c=s[pos];if(c==='+'||c==='-'){pos++;let x=atom();return {n:c==='-'?-x.n:x.n,f:'('+c+x.f+')'}}if(c==='('){pos++;let x=sum();if(s[pos++]!==')')throw Error('Thiếu dấu đóng ngoặc.');return x}
 const t=s.slice(pos).match(/^(?:\d+(?:\.\d+)?|[A-Z_]+)/)?.[0];if(!t)throw Error('Kiểm tra lại toán hạng.');pos+=t.length;if(/^\d/.test(t))return {n:Number(t),f:t};if(!Object.hasOwn(vars,t))throw Error('Biến không hợp lệ: '+t);return {n:vars[t],f:refs?.[t]||t}}
 function op(x,c,y){const n=c==='+'?x.n+y.n:c==='-'?x.n-y.n:c==='*'?x.n*y.n:x.n/y.n;if(!Number.isFinite(n))throw Error('Phép tính không hợp lệ hoặc chia cho 0.');return {n,f:'('+x.f+c+y.f+')'}}
 function product(){let x=atom();while(s[pos]==='*'||s[pos]==='/'){let c=s[pos++];x=op(x,c,atom())}return x}
 function sum(){let x=product();while(s[pos]==='+'||s[pos]==='-'){let c=s[pos++];x=op(x,c,product())}return x}
 let x=sum();if(pos!==s.length)throw Error('Chỉ dùng biến, số, ngoặc và các phép + − * /.');let n=Math.floor(Math.abs(x.n)+0.5)*Math.sign(x.n);if(!Number.isSafeInteger(n)||n<0)throw Error('Kết quả phải là số tiền hợp lệ, từ 0 đồng trở lên.');return {n,f:'ROUND('+x.f+',0)'}
}
function lineCalc(p,idx,expr=state.lineFormula){return formula(expr,{SL:p.qty,GIA_LE:p.price,GIA_GIAM:p.sale},{SL:'C'+idx,GIA_LE:'D'+idx,GIA_GIAM:'E'+idx})}
function grand(items=state.items,line=state.lineFormula,expr=state.totalFormula,range='F16:F16'){let sum=items.reduce((s,p)=>s+lineCalc(p,16,line).n,0);return formula(expr,{TONG_DONG:sum},{TONG_DONG:'SUM('+range+')'})}
