const STORE_KEY='electronic_parts_inventory_v1';
let localBackup=JSON.parse(localStorage.getItem(STORE_KEY)||'[]');
let parts=Array.isArray(localBackup)?localBackup:[];
let editingCode=null, scanner=null, db=null, auth=null, currentUser=null, unsubscribeParts=null;
const $=id=>document.getElementById(id);
const fields=['code','name','category','qty','zone','shelf','drawer','box','note'];
function setStatus(message,type=''){const el=$('connectionStatus');el.textContent=message;el.className='status '+type;}
function requireLogin(){if(!currentUser){alert('Đồng chí cần đăng nhập kho dùng chung trước.');return false;}return true;}
function docId(code){return 'c_'+Array.from(new TextEncoder().encode(String(code))).map(b=>b.toString(16).padStart(2,'0')).join('');}
function locationText(p){return [p.zone,p.shelf,p.drawer,p.box].filter(Boolean).join(' → ')||'Chưa xác định vị trí';}
function render(){
 const q=$('search').value.trim().toLowerCase();
 const list=parts.filter(p=>[p.code,p.name,p.category,p.zone,p.shelf,p.drawer,p.box,p.note].join(' ').toLowerCase().includes(q));
 $('partsBody').innerHTML=list.map(p=>{const qty=Number(p.qty)||0;const qtyClass=qty===0?'zero':qty<=5?'low':'';return `<tr>
 <td><b>${esc(p.code)}</b><small>${esc(p.name)}</small></td>
 <td>${esc(p.category||'—')}</td><td class="loc">${esc(locationText(p))}</td><td><span class="qty-pill ${qtyClass}">${qty}</span></td>
 <td><div class="row-actions"><button class="secondary" onclick="showQR('${encodeURIComponent(p.code)}')">QR</button><button class="secondary" onclick="editPart('${encodeURIComponent(p.code)}')">Sửa</button><button class="danger" onclick="deletePart('${encodeURIComponent(p.code)}')">Xóa</button></div></td>
 </tr>`}).join('');
 $('empty').style.display=list.length?'none':'block';
 if($('listCount'))$('listCount').textContent=list.length+' BẢN GHI';
 $('totalItems').textContent=parts.length;
 $('totalQty').textContent=parts.reduce((s,p)=>s+(Number(p.qty)||0),0);
 if($('siteUrlDisplay'))$('siteUrlDisplay').textContent=getSiteUrl();
 if($('userChip')&&currentUser)$('userChip').textContent=currentUser.email||'Tài khoản đã đăng nhập';
}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function resetForm(){ $('partForm').reset();$('qty').value=1;editingCode=null;$('formTitle').textContent='Thêm linh kiện mới';$('code').disabled=false;}
async function writePart(p){
 if(!requireLogin())return;
 if(!db)throw new Error('Firebase chưa được khởi tạo.');
 await db.collection('parts').doc(docId(p.code)).set({...p,updatedAt:firebase.firestore.FieldValue.serverTimestamp(),updatedBy:currentUser.uid});
}
$('partForm').addEventListener('submit',async e=>{
 e.preventDefault();if(!requireLogin())return;
 const p={};fields.forEach(f=>p[f]=$(f).value.trim());p.qty=Math.max(0,Number(p.qty)||0);
 if(!p.code||!p.name){alert('Vui lòng nhập mã và tên linh kiện.');return;}
 const duplicate=parts.some(x=>x.code.toLowerCase()===p.code.toLowerCase()&&x.code!==editingCode);
 if(duplicate){alert('Mã linh kiện này đã tồn tại. Hãy dùng mã khác.');return;}
 try{await writePart(p);resetForm();setStatus('Đã lưu lên kho chung. Các thiết bị khác sẽ nhận cập nhật tự động.','ok');}
 catch(err){alert('Không lưu được dữ liệu: '+err.message);setStatus('Lỗi lưu dữ liệu: '+err.message,'err');}
});
function editPart(encoded){const code=decodeURIComponent(encoded),p=parts.find(x=>x.code===code);if(!p)return;
 fields.forEach(f=>$(f).value=p[f]??'');editingCode=code;$('code').disabled=true;$('formTitle').textContent='Chỉnh sửa linh kiện';window.scrollTo({top:0,behavior:'smooth'});}
async function deletePart(encoded){const code=decodeURIComponent(encoded);if(!requireLogin())return;
 if(confirm('Xóa linh kiện '+code+' khỏi kho chung?')){try{await db.collection('parts').doc(docId(code)).delete();if(editingCode===code)resetForm();}
 catch(err){alert('Không xóa được: '+err.message);}}
}
function getSiteUrl(){const saved=localStorage.getItem('electronic_parts_site_url');if(!saved||saved.includes('/linhkien/'))return 'https://nhatnguyen8112002.github.io/linhkiendientuoto56/';return saved;}
function saveSiteUrl(){
 const value=$('siteUrl').value.trim();
 try{const u=new URL(value);if(!['http:','https:'].includes(u.protocol))throw new Error();localStorage.setItem('electronic_parts_site_url',u.href);localStorage.setItem('eci_site_setup_done','1');$('setupScreen').style.display='none';$('appShell').style.display='block';showView('overview');alert('Đã lưu địa chỉ website. Hệ thống kho đã sẵn sàng.');}
 catch(e){alert('Vui lòng nhập địa chỉ website hợp lệ, bắt đầu bằng https:// hoặc http://');}
}
function qrPayload(code){const u=new URL(getSiteUrl());u.searchParams.set('code',code);return u.href;}
function showQR(encoded){
 const code=decodeURIComponent(encoded),p=parts.find(x=>x.code===code);if(!p)return;
 $('modalTitle').textContent='Mã QR: '+p.code;
 $('modalInfo').innerHTML='<b>'+esc(p.name)+'</b><br>'+esc(locationText(p))+'<br>Số lượng: '+(Number(p.qty)||0);
 $('qrcode').innerHTML='';if(typeof QRCode==='undefined'){alert('Không tải được thư viện tạo QR.');return;}
 new QRCode($('qrcode'),{text:qrPayload(p.code),width:220,height:220,correctLevel:QRCode.CorrectLevel.M});$('qrModal').style.display='flex';
}
function downloadCurrentQR(){
 const canvas=$('qrcode').querySelector('canvas'),img=$('qrcode').querySelector('img');let dataUrl='';
 if(canvas)dataUrl=canvas.toDataURL('image/png');else if(img)dataUrl=img.src;
 if(!dataUrl){alert('Chưa có mã QR để xuất.');return;}
 const code=$('modalTitle').textContent.replace('Mã QR: ','').trim()||'linh-kien';
 const a=document.createElement('a');a.href=dataUrl;a.download='QR-'+code.replace(/[^a-zA-Z0-9_-]/g,'_')+'.png';document.body.appendChild(a);a.click();a.remove();
}
function closeModal(){$('qrModal').style.display='none';}
async function openScanner(){
 if(!requireLogin())return;if(!window.Html5Qrcode){alert('Không tải được thư viện quét QR.');return;}
 $('modalTitle').textContent='Quét mã QR linh kiện';$('modalInfo').innerHTML='<div id="reader"></div><p class="hint">Đưa mã QR vào khung camera. Cần cấp quyền camera.</p>';
 $('qrcode').innerHTML='';$('qrModal').style.display='flex';scanner=new Html5Qrcode('reader');
 try{await scanner.start({facingMode:'environment'},{fps:10,qrbox:{width:230,height:230}},async decoded=>{
   let code=decoded;try{const u=new URL(decoded);code=u.searchParams.get('code')||decoded;}catch(e){}
   if(code.startsWith('PART:'))code=code.slice(5);await stopScanner();
   const p=parts.find(x=>x.code.toLowerCase()===code.trim().toLowerCase());
   if(p){$('modalTitle').textContent='Đã tìm thấy: '+p.code;$('modalInfo').innerHTML='<b>'+esc(p.name)+'</b><p class="loc">'+esc(locationText(p))+'</p>Số lượng: '+(Number(p.qty)||0)+'<br><span class="hint">Nhóm: '+esc(p.category||'—')+'<br>Ghi chú: '+esc(p.note||'—')+'</span>';}
   else{$('modalTitle').textContent='Không tìm thấy linh kiện';$('modalInfo').textContent='Mã đọc được: '+code+' — mã này chưa có trong kho chung.';}
  });}catch(err){$('modalInfo').innerHTML='<p>Không mở được camera. Hãy cấp quyền camera và dùng HTTPS.</p><p class="hint">'+esc(err)+'</p>';}
}
async function stopScanner(){if(scanner){try{if(scanner.isScanning)await scanner.stop();await scanner.clear();}catch(e){}scanner=null;}}
$('qrModal').addEventListener('click',e=>{if(e.target===$('qrModal')){stopScanner();closeModal();}});
const closeModalBase=closeModal;
window.closeModal=async function(){await stopScanner();closeModalBase();};
function exportData(){
 const blob=new Blob([JSON.stringify(parts,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='du-lieu-kho-linh-kien.json';a.click();URL.revokeObjectURL(url);
}
function importData(event){
 if(!requireLogin()){event.target.value='';return;}
 const file=event.target.files[0];if(!file)return;
 const reader=new FileReader();reader.onload=async()=>{
  try{const data=JSON.parse(reader.result);if(!Array.isArray(data))throw new Error('Sai định dạng');
   const map=new Map(parts.map(p=>[p.code.toLowerCase(),p]));
   data.forEach(p=>{if(p.code&&p.name)map.set(String(p.code).toLowerCase(),p);});
   const merged=Array.from(map.values());
   for(let i=0;i<merged.length;i+=400){const batch=db.batch();merged.slice(i,i+400).forEach(p=>batch.set(db.collection('parts').doc(docId(p.code)),{...p,updatedAt:firebase.firestore.FieldValue.serverTimestamp(),updatedBy:currentUser.uid}));await batch.commit();}
   alert('Đã nhập dữ liệu lên kho chung.');
  }catch(e){alert('Không thể nhập file JSON: '+e.message);}
  event.target.value='';
 };reader.readAsText(file);
}
async function uploadOldLocalData(){
 if(!requireLogin())return;
 if(!localBackup.length){alert('Trình duyệt này không có dữ liệu LocalStorage cũ để chuyển.');return;}
 if(!confirm('Sẽ đưa '+localBackup.length+' linh kiện trên thiết bị này lên kho chung. Nếu trùng mã, dữ liệu cũ trên thiết bị sẽ ghi đè bản cùng mã trên kho chung. Tiếp tục?'))return;
 try{for(let i=0;i<localBackup.length;i+=400){const batch=db.batch();localBackup.slice(i,i+400).forEach(p=>batch.set(db.collection('parts').doc(docId(p.code)),{...p,updatedAt:firebase.firestore.FieldValue.serverTimestamp(),updatedBy:currentUser.uid}));await batch.commit();}
 alert('Đã chuyển dữ liệu cũ lên kho chung.');localBackup=[];}
 catch(err){alert('Chuyển dữ liệu chưa thành công: '+err.message);}
}
function printAllQR(){
 if(!parts.length){alert('Kho chưa có linh kiện để in QR.');return;}
 if(typeof QRCode==='undefined'){alert('Không tải được thư viện QR.');return;}
 const win=window.open('','_blank');if(!win){alert('Hãy cho phép pop-up rồi thử lại.');return;}
 const labels=parts.map((p,i)=>`<div class="label"><div class="code">${esc(p.code)}</div><div class="name">${esc(p.name)}</div><div class="place">${esc(locationText(p))}</div><div id="qr${i}" class="qr"></div></div>`).join('');
 const codes=JSON.stringify(parts.map(p=>p.code)),base=JSON.stringify(getSiteUrl());
 win.document.write(`<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>Tem QR linh kiện</title><script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script><style>body{font:12px Arial;margin:10mm}.sheet{display:grid;grid-template-columns:repeat(3,1fr);gap:5mm}.label{border:1px dashed #777;padding:4mm;text-align:center;break-inside:avoid;min-height:43mm}.code{font-weight:bold;font-size:14px}.name{margin:3px 0}.place{font-size:10px;color:#333}.qr{display:flex;justify-content:center;margin-top:4px}.qr img{width:105px;height:105px}@media print{button{display:none}}</style></head><body><button onclick="window.print()">In toàn bộ nhãn QR</button><div class="sheet">${labels}</div><script>const codes=${codes};const base=${base};codes.forEach((code,i)=>{const u=new URL(base);u.searchParams.set('code',code);new QRCode(document.getElementById('qr'+i),{text:u.href,width:105,height:105,correctLevel:QRCode.CorrectLevel.M});});<\/script></body></html>`);
 win.document.close();
}

async function exportAllQRPDF(btn){
 if(!requireLogin())return;
 if(!parts.length){alert('Kho chưa có linh kiện để xuất QR.');return;}
 if(typeof QRCode==='undefined'||typeof html2canvas==='undefined'||!window.jspdf){
  alert('Không tải được thư viện xuất PDF. Hãy kiểm tra kết nối Internet rồi tải lại website.');return;
 }
 if(btn){btn.disabled=true;btn.textContent='Đang tạo PDF...';}
 const pageWidth=794,pageHeight=1123,perPage=12;
 const totalPages=Math.ceil(parts.length/perPage);
 const holder=document.createElement('div');
 holder.style.cssText='position:fixed;left:-12000px;top:0;width:'+pageWidth+'px;z-index:-1;';
 document.body.appendChild(holder);
 try{
  const {jsPDF}=window.jspdf;
  const pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
  for(let pageIndex=0;pageIndex<totalPages;pageIndex++){
   const batch=parts.slice(pageIndex*perPage,(pageIndex+1)*perPage);
   const page=document.createElement('div');
   page.style.cssText='width:'+pageWidth+'px;height:'+pageHeight+'px;box-sizing:border-box;padding:30px;background:#fff;color:#17243a;font-family:Arial,sans-serif;display:flex;flex-direction:column;';
   const header=document.createElement('div');
   header.style.cssText='height:54px;flex:0 0 54px;border-bottom:2px solid #1d3554;margin-bottom:18px;display:flex;align-items:flex-start;justify-content:space-between;';
   header.innerHTML='<div><div style="font-size:23px;font-weight:700;letter-spacing:.5px">ECI · TEM QR LINH KIỆN</div><div style="font-size:12px;color:#64748b;margin-top:3px">Danh mục linh kiện điện tử · Kho dùng chung</div></div><div style="font-size:12px;color:#64748b;padding-top:7px">Trang '+(pageIndex+1)+' / '+totalPages+'</div>';
   page.appendChild(header);
   const grid=document.createElement('div');
   grid.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(4,minmax(0,1fr));gap:14px;flex:1;min-height:0;';
   batch.forEach(p=>{
    const label=document.createElement('div');
    label.style.cssText='border:1.5px dashed #9aa8ba;border-radius:10px;box-sizing:border-box;padding:12px 8px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;text-align:center;overflow:hidden;';
    const code=document.createElement('div');
    code.textContent=p.code||'';
    code.style.cssText='font-size:17px;font-weight:700;color:#14243a;line-height:1.25;overflow-wrap:anywhere;max-width:100%;';
    const name=document.createElement('div');
    name.textContent=p.name||'';
    name.style.cssText='font-size:13px;font-weight:600;color:#34465d;line-height:1.3;margin-top:4px;max-height:34px;overflow:hidden;';
    const qr=document.createElement('div');
    qr.style.cssText='width:148px;height:148px;display:flex;align-items:center;justify-content:center;margin:8px auto 5px;flex:0 0 148px;';
    const place=document.createElement('div');
    place.textContent=locationText(p);
    place.style.cssText='font-size:10px;color:#526174;line-height:1.3;max-height:28px;overflow:hidden;overflow-wrap:anywhere;';
    label.append(code,name,qr,place);
    grid.appendChild(label);
    new QRCode(qr,{text:qrPayload(p.code),width:140,height:140,correctLevel:QRCode.CorrectLevel.H});
   });
   page.appendChild(grid);
   holder.appendChild(page);
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const canvas=await html2canvas(page,{scale:2,backgroundColor:'#ffffff',useCORS:true,logging:false});
   if(pageIndex>0)pdf.addPage('a4','portrait');
   pdf.addImage(canvas.toDataURL('image/jpeg',0.96),'JPEG',0,0,210,297,undefined,'FAST');
   holder.removeChild(page);
  }
  pdf.save('ECI_Tem_QR_Toan_Bo_Kho.pdf');
 }catch(err){
  console.error(err);
  alert('Chưa tạo được PDF: '+(err.message||err));
 }finally{
  holder.remove();
  if(btn){btn.disabled=false;btn.textContent='Tải PDF tem QR';}
 }
}

async function login(){
 if(!auth){alert('Firebase chưa được cấu hình. Hãy điền firebase-config.js.');return;}
 const email=$('loginEmail').value.trim(),password=$('loginPassword').value;
 if(!email||!password){alert('Nhập email và mật khẩu.');return;}
 try{await auth.signInWithEmailAndPassword(email,password);}catch(err){alert('Đăng nhập không thành công: '+err.message);}
}
async function logout(){if(auth)await auth.signOut();}
function subscribeToParts(){
 if(unsubscribeParts)unsubscribeParts();
 unsubscribeParts=db.collection('parts').onSnapshot(snapshot=>{
   parts=snapshot.docs.map(d=>d.data()).filter(p=>p&&p.code);
   localStorage.setItem(STORE_KEY,JSON.stringify(parts));render();
   setStatus('Đã kết nối kho chung · '+parts.length+' linh kiện · đồng bộ trực tiếp đang hoạt động.','ok');
 },err=>{setStatus('Không đọc được kho chung: '+err.message,'err');});
}
function initFirebase(){
 if(!window.FIREBASE_CONFIG||!window.FIREBASE_CONFIG.apiKey||window.FIREBASE_CONFIG.apiKey==='DAN_API_KEY'){
   setStatus('Chưa cấu hình Firebase. Mở firebase-config.js và điền thông tin Web App.','err');return;
 }
 try{
   firebase.initializeApp(window.FIREBASE_CONFIG);auth=firebase.auth();db=firebase.firestore();
   auth.onAuthStateChanged(user=>{
     currentUser=user;
     $('loginBtn').style.display=user?'none':'inline-flex';
     $('logoutBtn').style.display=user?'inline-flex':'none';
     $('migrateBtn').style.display=user?'inline-flex':'none';
     $('accountInfo').textContent=user?'Đã đăng nhập: '+(user.email||'tài khoản kho'):'Chưa đăng nhập.';
     $('loginScreen').style.display=user?'none':'grid';
     $('setupScreen').style.display=user?(localStorage.getItem('eci_site_setup_done')==='1'?'none':'block'):'none';
     $('appShell').style.display=user?(localStorage.getItem('eci_site_setup_done')==='1'?'block':'none'):'none';
     if(user){$('siteUrl').value=getSiteUrl();subscribeToParts();setStatus('Đã đăng nhập. Đang kết nối dữ liệu kho...');}
     else{if(unsubscribeParts)unsubscribeParts();unsubscribeParts=null;parts=[];render();setStatus('Chưa đăng nhập kho dùng chung.','');}
   });
 }catch(err){setStatus('Lỗi khởi tạo Firebase: '+err.message,'err');}
}
$('siteUrl').value=getSiteUrl();

function showView(view){
 const allowed=['overview','inventory','add','qr'];
 if(!allowed.includes(view))view='overview';
 document.querySelectorAll('[data-view-panel]').forEach(el=>el.hidden=el.dataset.viewPanel!==view);
 document.querySelectorAll('[data-view]').forEach(el=>el.classList.toggle('active',el.dataset.view===view));
 if(view==='inventory')render();
 if(view==='add')$('code').focus({preventScroll:true});
}
document.querySelectorAll('[data-view]').forEach(el=>el.addEventListener('click',()=>showView(el.dataset.view)));
function enterInventory(){
 if(!requireLogin())return;
 if(localStorage.getItem('eci_site_setup_done')!=='1'){$('setupScreen').style.display='block';$('appShell').style.display='none';return;}
 $('setupScreen').style.display='none';$('appShell').style.display='block';showView('overview');
}
render();initFirebase();
(function openPartFromLink(){
 const code=new URLSearchParams(location.search).get('code');if(!code)return;
 $('search').value=code;
 // Đợi đăng nhập và snapshot dữ liệu trước khi tìm mã.
 const started=Date.now();const timer=setInterval(()=>{
   if(currentUser){const p=parts.find(x=>x.code.toLowerCase()===code.toLowerCase());if(p){clearInterval(timer);render();$('modalTitle').textContent='Linh kiện: '+p.code;$('modalInfo').innerHTML='<b>'+esc(p.name)+'</b><p class="loc">'+esc(locationText(p))+'</p>Số lượng: '+(Number(p.qty)||0)+'<br><span class="hint">Nhóm: '+esc(p.category||'—')+'<br>Ghi chú: '+esc(p.note||'—')+'</span>';$('qrcode').innerHTML='';$('qrModal').style.display='flex';}
     else if(Date.now()-started>15000){clearInterval(timer);$('search').value=code;render();alert('Không tìm thấy mã '+code+' trong kho chung. Kiểm tra mã QR hoặc dữ liệu đã được chuyển lên Firebase chưa.');}}
   else if(Date.now()-started>60000){clearInterval(timer);alert('Hãy đăng nhập để tra cứu mã QR trong kho chung.');}
 },500);
})();
