import {copyFileSync,mkdirSync,writeFileSync} from "node:fs";
mkdirSync("docs",{recursive:true});
for(const name of ["app.js","tools.js","link-panel.js","retail.js","sync.js","style.css","Inter-400Regular.woff","Inter-700Bold.woff","Inter-license.txt","mark.svg","xlsx.js","baogia-helper.zip"]){
 copyFileSync("src/"+name,"docs/"+name);
}
copyFileSync("src/page.html","docs/index.html");
writeFileSync("docs/.nojekyll","");
