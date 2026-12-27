/* Dataservice Condutor Enterprise 6.2.8 — share download with e-mail OTP, invitations, member privacy and three-step deletion protection. */
(()=>{'use strict';
const $=id=>document.getElementById(id),cfg=window.DC5_CONFIG||{};
const API=String(cfg.supabaseUrl||'').replace(/\/$/,'');
const PUB=String(cfg.publishableKey||'');
const READY=/^https:\/\/[a-z0-9.-]+\.supabase\.co$/i.test(API) && (/^sb_publishable_/.test(PUB)||/^eyJ/.test(PUB));
const BUCKET='dataservice-condutor-enterprise',MAX_SIZE=50*1024*1024,OAUTH_VERIFIER_KEY='dc5_google_code_verifier',RECOVERY_VERIFIER_KEY='dc5_password_recovery_pkce',INVITE_WORKSPACE_KEY='dc5_pending_invite_workspace',INVITE_PASSWORD_SET_KEY='dc5_invite_password_set';
const S={session:null,user:null,workspaces:[],workspace:null,role:null,folder:null,folders:[],files:[],members:[],shares:[],sharesAvailable:false,audit:[],cleanReport:null,pendingInviteWorkspace:null,view:'overview',loading:false,deleting:false};
const ESC=document.createElement('span');
const fmtSize=n=>{n=Number(n)||0;return n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':n<1073741824?(n/1048576).toFixed(1)+' MB':(n/1073741824).toFixed(2)+' GB'};
const fmtDate=s=>s?new Date(s).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'—';
const validName=n=>typeof n==='string'&&n===n.trim()&&n.length>=1&&n.length<=150&&!/[\\/\x00-\x1f]/.test(n)&&!['.','..'].includes(n);
const editable=()=>['owner','admin','editor'].includes(S.role);
const manageable=()=>['owner','admin'].includes(S.role);
const setText=(id,value)=>{if($(id))$(id).textContent=String(value)};
function node(t,cls,text){const x=document.createElement(t);if(cls)x.className=cls;if(text!==undefined)x.textContent=String(text);return x}
function alertMsg(m,type='ok'){const d=node('div',type==='error'?'error':'',m);$('notify').append(d);setTimeout(()=>d.remove(),5500)}
function safe(f){return async(...args)=>{try{await f(...args)}catch(e){console.error('Operação falhou',e);alertMsg(e?.message||'Operação não concluída','error')}}}
function busy(t){S.loading=!!t;['upload','newFolder','newWorkspace','heroUpload','loginButton','googleLoginButton','forgotPasswordButton','saveNewPassword','cancelPasswordUpdate','cleanScanButton','requestSharedOtp','downloadShared','resendSharedOtp','confirmInviteButton','cancelInviteConfirm'].forEach(id=>{if($(id))$(id).disabled=S.loading})}
function requireWorkspace(){if(!S.workspace)throw Error('Selecione uma organização primeiro.')}
function stored(){try{return JSON.parse(sessionStorage.getItem('dc5_session')||'null')}catch{return null}}
function setSession(data){const now=Math.floor(Date.now()/1000);S.session={...data,expires_at:data.expires_at||now+(data.expires_in||3600)};sessionStorage.setItem('dc5_session',JSON.stringify(S.session))}
function clearSession(){sessionStorage.removeItem('dc5_session');S.session=null;S.user=null;S.workspace=null;S.workspaces=[]}
function responseError(d,status){const error=(d&&typeof d==='object'&&(d.msg||d.error_description||d.message||d.error))||`Falha HTTP ${status}`;return new Error(String(error).slice(0,200))}
let refreshing=null;
async function refreshAuth(){if(!S.session?.refresh_token)throw Error('Sessão encerrada. Entre novamente.');if(refreshing)return refreshing;
 refreshing=(async()=>{const r=await fetch(`${API}/auth/v1/token?grant_type=refresh_token`,{method:'POST',headers:{apikey:PUB,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:S.session.refresh_token})});const d=await r.json();if(!r.ok)throw responseError(d,r.status);setSession(d);return d})();
 try{return await refreshing}finally{refreshing=null}}
async function req(path,{method='GET',body,headers={},auth=true,binary=false,refreshed=false}={}){
 if(!READY)throw Error('O acesso está temporariamente indisponível. Tente novamente em alguns minutos ou fale com o suporte.');
 if(auth&&S.session?.expires_at*1000<Date.now()+50000)await refreshAuth();
 const jwt=auth?S.session?.access_token:null;
 if(auth&&!jwt)throw Error('Você precisa entrar na sua conta.');
 const isBlob=body instanceof Blob;
 const r=await fetch(`${API}${path}`,{method,headers:{apikey:PUB,...(auth?{Authorization:`Bearer ${jwt}`}:{}) ,...(!isBlob&&body!==undefined?{'Content-Type':'application/json'}:{}),...headers},body:body===undefined?undefined:isBlob?body:JSON.stringify(body),cache:'no-store'});
 if(r.status===401&&auth&&!refreshed){await refreshAuth();return req(path,{method,body,headers,auth,binary,refreshed:true})}
 if(binary){if(!r.ok){let d;try{d=await r.json()}catch{}throw responseError(d,r.status)}return r.blob()}
 const txt=await r.text();let data=null;try{data=txt?JSON.parse(txt):null}catch{data={message:txt.slice(0,160)}}
 if(!r.ok)throw responseError(data,r.status);return data;
}
const filter=(col,op,value)=>`${col}=${op}.${encodeURIComponent(value)}`;
function asList(rows){return Array.isArray(rows)?rows:[]}
async function table(name,{select='*',filters=[],order='',limit=200}={}){const q=[`select=${encodeURIComponent(select)}`,...filters,order?`order=${order}`:'',`limit=${limit}`].filter(Boolean).join('&');return asList(await req(`/rest/v1/${name}?${q}`))}
async function pagedTable(name,{select='*',filters=[],order='',pageSize=500,maxRows=5000}={}){const rows=[];let offset=0,truncated=false;while(rows.length<maxRows){const q=[`select=${encodeURIComponent(select)}`,...filters,order?`order=${order}`:''].filter(Boolean).join('&');const page=asList(await req(`/rest/v1/${name}?${q}`,{headers:{Range:`${offset}-${offset+pageSize-1}`,'Range-Unit':'items'}}));rows.push(...page);offset+=page.length;if(page.length<pageSize)break;if(rows.length>=maxRows){truncated=true;break}}return {rows,truncated}}
async function addRow(name,data){const r=await req(`/rest/v1/${name}?select=*`,{method:'POST',headers:{Prefer:'return=representation'},body:data});return r?.[0]}
async function patchRow(name,id,update){await req(`/rest/v1/${name}?${filter('id','eq',id)}`,{method:'PATCH',body:update,headers:{Prefer:'return=minimal'}})}
async function rpc(name,params){return req(`/rest/v1/rpc/${name}`,{method:'POST',body:params})}
async function edge(action,body={},binary=false){return req(`/functions/v1/${encodeURIComponent(cfg.shareFunction||'share')}`,{method:'POST',body:{action,...body},auth:!['consume','requestOtp'].includes(action),binary})}
function saveBlob(blob,name){const url=URL.createObjectURL(blob);const a=node('a');a.href=url;a.download=String(name||'documento').replace(/[\\/\r\n]/g,'_');document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)}
function formModal(title,fields,callback,submitText='Salvar'){
 setText('dialogTitle',title);const form=node('form','dialog-form');const inputs={};
 for(const f of fields){const label=node('label',null,f.label);let control;if(f.type==='select'){control=node('select');for(const opt of f.options||[]){const op=node('option',null,opt.label);op.value=opt.value;control.append(op)}}else{control=node(f.type==='textarea'?'textarea':'input');if(f.type!=='textarea')control.type=f.type||'text';control.value=f.value??'';if(f.placeholder)control.placeholder=f.placeholder;if(f.max)control.maxLength=f.max;if(f.min)control.min=f.min;if(f.maxnum)control.max=f.maxnum;if(f.autocomplete)control.autocomplete=f.autocomplete;if(f.type==='email')control.autocomplete='email';}control.name=f.id;control.required=f.required!==false;label.append(control);if(f.help)label.append(node('small','field-help',f.help));form.append(label);inputs[f.id]=control}
 const submit=node('button','primary',submitText);submit.type='submit';form.append(submit);
 form.addEventListener('submit',safe(async e=>{e.preventDefault();if(S.loading)return;busy(true);try{const result=await callback(Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value])));$('dialog').close();await reload();alertMsg(result?.message||'Operação concluída.')}finally{busy(false)}}));
 $('dialogBody').replaceChildren(form);$('dialog').showModal();Object.values(inputs)[0]?.focus();
}
function simpleDialog(title,children){setText('dialogTitle',title);$('dialogBody').replaceChildren(children);$('dialog').showModal()}
function elButton(label,action,css='action'){const b=node('button',css,label);b.type='button';b.addEventListener('click',safe(action));return b}
function pageTitle(title,desc,eyebrow='ÁREA EMPRESARIAL'){setText('sectionName',title);setText('panelTitle',title);setText('panelSubtitle',desc);setText('panelEyebrow',eyebrow)}
async function setView(v){if(v==='smartclean'&&!manageable())throw Error('Smart Clean é exclusivo dos perfis proprietário e administrador.');S.view=v;S.folder=null;$('search').value='';document.querySelectorAll('[data-view]').forEach(x=>x.classList.toggle('active',x.dataset.view===v));if(S.role)await refreshView();closeSidebar()}
function crumb(){const b=$('breadcrumbs');b.replaceChildren();if(!['overview','files'].includes(S.view)){b.hidden=true;return}b.hidden=false;const root=elButton('▣ Raiz',async()=>{S.folder=null;await refreshView()},'');b.append(root);if(S.folder){const f=S.folders.find(x=>x.id===S.folder);if(f)b.append(node('span',null,'›'),node('span',null,f.name));}}
function showTable(columns,rows){const div=$('results');div.replaceChildren();if(!rows.length){div.append(node('div','empty','Nenhum registro para esta seleção.'));return}const table=node('table','listing');const thead=node('thead'),tr=node('tr');for(const t of columns)tr.append(node('th',null,t));thead.append(tr);table.append(thead);const tbody=node('tbody');for(const cells of rows){const row=node('tr','rowitem');for(const cell of cells){const td=node('td');if(typeof cell==='string'||typeof cell==='number')td.textContent=String(cell);else if(cell instanceof Node)td.append(cell);row.append(td)}tbody.append(row)}table.append(tbody);div.append(table)}
function actions(...buttons){const w=node('div','row-actions');w.append(...buttons);return w}
function fileLabel(item,isFolder){const wrap=node('div','table-name');wrap.append(node('span','filepic '+(isFolder?'folderpic':''),isFolder?'▣':'▤'));const txt=node('span',null,item.display_name||item.name);wrap.append(txt);return wrap}
function checkName(name){if(!validName(name))throw Error('Nome inválido: até 150 caracteres, sem barras nem caracteres de controle.')}
function folderPath(folderId){
 if(!folderId)return 'Raiz';
 const parts=[],seen=new Set();let id=folderId;
 while(id&&!seen.has(id)){seen.add(id);const folder=S.folders.find(x=>x.id===id);if(!folder)break;parts.unshift(folder.name);id=folder.parent_id}
 return parts.length?('Raiz / '+parts.join(' / ')):'Raiz';
}
function folderDeletionStats(folderId){
 const ids=new Set([folderId]),queue=[folderId];
 while(queue.length){const parent=queue.pop();for(const folder of S.folders){if(folder.parent_id===parent&&!ids.has(folder.id)){ids.add(folder.id);queue.push(folder.id)}}}
 return {fileCount:S.files.filter(file=>ids.has(file.folder_id)).length,subfolderCount:ids.size-1,complete:S.folders.length<1000&&S.files.length<1000};
}
async function loadWorkspaces(){S.workspaces=await table('dc5_workspaces',{select:'id,name,created_by,quota_bytes,created_at',limit:100});const select=$('workspaceSelect');select.replaceChildren();for(const w of S.workspaces){const opt=node('option',null,w.name);opt.value=w.id;select.append(opt)}if(!S.workspaces.length){select.append(new Option('Nenhuma organização',''));S.workspace=null;S.role=null;setText('roleLabel','Sem organização');}else{const prev=S.workspace?.id;const selected=S.workspaces.find(x=>x.id===prev)||S.workspaces[0];S.workspace=selected;select.value=selected.id;}}
async function loadScope(){if(!S.workspace){S.role=null;return}const ws=S.workspace.id;
 const [members,folders,files]=await Promise.all([
  table('dc5_members',{filters:[filter('workspace_id','eq',ws)],limit:500}),
  table('dc5_folders',{filters:[filter('workspace_id','eq',ws)],limit:1000,order:'created_at.desc'}),
  table('dc5_files',{filters:[filter('workspace_id','eq',ws)],limit:1000,order:'created_at.desc'})]);
 S.members=members;S.folders=folders;S.files=files;
 S.role=members.find(x=>x.user_id===S.user?.id&&x.active)?.role||null;
 setText('roleLabel',S.role?`${S.role} · ${S.workspace.name}`:'Sem autorização');if($('smartCleanNav'))$('smartCleanNav').hidden=!manageable();
 if(!S.role)throw Error('Sua conta não tem acesso ativo a esta organização.');
 $('newFolder').disabled=!editable();$('upload').disabled=!editable();$('heroUpload').disabled=!editable();
 let visible=0,used=0;for(const f of files){if(f.status==='active')visible++;if(f.status==='active'||f.status==='trashed')used+=Number(f.size_bytes)||0}
 setText('metricFiles',visible);setText('metricStorage',fmtSize(used));setText('quotaInfo',`de ${fmtSize(S.workspace.quota_bytes)} de cota`);setText('metricPeople',manageable()?members.filter(x=>x.active).length:'—');
 const metricShares=$('metricShares');metricShares.textContent='—';
 try{if(editable()){const data=await edge('list',{workspaceId:ws});S.shares=asList(data?.shares);S.sharesAvailable=true;metricShares.textContent=S.shares.length}else{S.shares=[];S.sharesAvailable=false}}catch(e){console.warn('Compartilhamento indisponível',e);S.shares=[];S.sharesAvailable=false}
 }
async function refreshView(){const v=S.view;const tableControls=['files','trash','overview'].includes(v);$('fileToolbar').hidden=!['files','overview'].includes(v);$('filesControls').hidden=!tableControls;crumb();
 if(!S.workspace){pageTitle('Nova organização','Crie uma organização para começar.');$('results').replaceChildren(node('div','empty','Crie sua primeira organização usando o botão no menu lateral.'));return}
 if(v==='overview'||v==='files')return renderFiles();if(v==='trash')return renderTrash();if(v==='members')return renderMembers();if(v==='shares')return renderShares();if(v==='audit')return renderAudit();if(v==='smartclean')return renderSmartClean()}
function renderFiles(){pageTitle('Meus arquivos','Pastas e documentos acessíveis nesta organização.','GERENCIADOR DE ARQUIVOS');const q=$('search').value.toLowerCase();const folders=S.folders.filter(x=>x.parent_id===S.folder&&(x.name.toLowerCase().includes(q)));const files=S.files.filter(x=>x.status==='active'&&x.folder_id===S.folder&&((x.display_name+' '+x.description).toLowerCase().includes(q)));
 const rows=[...folders.map(f=>[elButton('▣ '+f.name,async()=>{S.folder=f.id;await refreshView()},'text-button'),fmtDate(f.created_at),'Pasta',actions(...(editable()?[elButton('Renomear',()=>renameFolder(f)),elButton('Excluir pasta (1/3)',()=>deleteFolder(f),'action danger')]:[]))]),...files.map(f=>[fileLabel(f,false),fmtSize(f.size_bytes),fmtDate(f.updated_at),actions(elButton('Baixar',()=>downloadFile(f)),...(editable()?[elButton('Editar',()=>editFile(f)),elButton('Mover',()=>moveFile(f)),elButton('Compartilhar',()=>shareFile(f)),elButton('Enviar à lixeira (1/3)',()=>trashFile(f), 'action danger')]:[]))])];
 showTable(['NOME','TAMANHO / DATA','MODIFICAÇÃO / TIPO','AÇÕES'],rows);}
function renderTrash(){pageTitle('Lixeira','Arquivos recuperáveis, ainda contabilizados na cota.','RECUPERAÇÃO');const rows=S.files.filter(f=>f.status==='trashed'&&f.display_name.toLowerCase().includes($('search').value.toLowerCase())).map(f=>[fileLabel(f,false),fmtSize(f.size_bytes),fmtDate(f.updated_at),actions(...(editable()?[elButton('Restaurar',()=>restoreFile(f))]:[]))]);showTable(['ARQUIVO','TAMANHO','EXCLUÍDO EM','AÇÕES'],rows)}
async function renderMembers(){pageTitle('Equipe e permissões','Convide pessoas, associe contas existentes e controle os acessos desta organização.','GESTÃO DA EQUIPE');let rows=[];if(manageable()){const members=asList(await rpc('dc5_list_workspace_members',{p_workspace_id:S.workspace.id}));rows=members.map(m=>{const meta=S.members.find(x=>x.user_id===m.user_id)||{};const entry={...m,...meta};const pending=!!meta.invitation_pending;const canManage=m.role!=='owner'&&(S.role==='owner'||['editor','viewer'].includes(m.role));const controls=canManage?(pending?[elButton('Alterar papel',()=>editMember(entry)),elButton('Cancelar convite',()=>removeMember(entry),'action danger')]:[elButton('Editar',()=>editMember(entry)),elButton('Remover',()=>removeMember(entry),'action danger')]):[];const status=pending?node('span','pending-badge','Convite pendente'):m.active?'Ativo':'Bloqueado';return [node('span','member-email',m.email||'Conta sem e-mail'),node('span','role-badge',m.role),status,actions(...controls)]})}else{rows=S.members.map(m=>[node('span','muted','Sua conta'),node('span','role-badge',m.role),m.active?'Ativo':'Bloqueado',actions()])}showTable(['E-MAIL / MEMBRO','PAPEL','STATUS','AÇÕES'],rows);if(manageable()){const toolbar=node('div','member-toolbar');toolbar.append(elButton('＋ Convidar novo usuário',()=>inviteMember(),'outline'));toolbar.append(elButton('Associar conta existente',()=>addExistingMember(),'outline'));toolbar.append(elButton('Regras dos perfis',showRoleGuide,'action'));toolbar.append(node('p','dialog-help','Convites ficam pendentes até a pessoa confirmar o e-mail e criar a própria senha. A lista de e-mails é restrita a proprietários e administradores.'));$('results').prepend(toolbar)}}
function renderShares(){pageTitle('Compartilhamentos','Links vinculados a um e-mail autorizado, com código de confirmação, prazo e limite de downloads.','CONTROLE DE LINKS');if(!editable()){$('results').replaceChildren(node('div','empty','Somente perfis de edição podem gerenciar compartilhamentos.'));return}const rows=S.shares.map(s=>[node('span','breakall',s.file_id),node('span','breakall',s.recipient_email||'—'),fmtDate(s.expires_at),`${s.used_downloads} / ${s.max_downloads}`,s.revoked_at?'Revogado':(new Date(s.expires_at)<=new Date()?'Expirado':'Ativo'),actions(...(!s.revoked_at?[elButton('Revogar',()=>revokeShare(s),'action danger')]:[]))]);showTable(['ARQUIVO (ID)','E-MAIL AUTORIZADO','VALIDADE','DOWNLOADS','STATUS','AÇÕES'],rows)}
async function renderAudit(){pageTitle('Trilha de auditoria','Registros gravados pelo banco de dados, com consulta restrita.','GOVERNANÇA');if(!manageable()){$('results').replaceChildren(node('div','empty','A auditoria é exclusiva de administradores e proprietários.'));return}const ws=S.workspace.id;S.audit=await table('dc5_audit',{filters:[filter('workspace_id','eq',ws)],order:'created_at.desc',limit:100});const rows=S.audit.map(x=>[fmtDate(x.created_at),x.action,node('span','breakall',x.actor||'Sistema'),x.detail]);showTable(['DATA / HORA','OPERAÇÃO','AUTOR','DETALHES'],rows);$('results').prepend(elButton('↓ Exportar CSV',exportAudit,'outline'))}
function isTemporaryName(name){const n=String(name||'').toLowerCase();return /(?:\.tmp|\.temp|\.bak|\.old|\.part|\.swp|\.cache)$/.test(n)||/^~\$/.test(n)||/^\.ds_store$/.test(n)||/^thumbs\.db$/.test(n)||/^desktop\.ini$/.test(n)||/^\._/.test(n)}
function buildCleanFindings(files,hashes,shares,sharesAvailable){
 const findings=new Map(),activeShareIds=new Set((shares||[]).filter(s=>!s.revoked_at&&new Date(s.expires_at)>new Date()).map(s=>s.file_id));
 const add=(f,kind,reason)=>{const shared=activeShareIds.has(f.id);findings.set(f.id,{id:f.id,name:f.display_name,size:Number(f.size_bytes)||0,status:f.status,kind,reason,created_at:f.created_at,shared,protected:shared||!sharesAvailable})};
 for(const f of files.filter(x=>x.status==='trashed'))add(f,'trash','Já está na lixeira; ainda ocupa cota');
 const groups=new Map();for(const f of files.filter(x=>x.status==='active'&&hashes.has(x.id))){const h=hashes.get(f.id);if(!groups.has(h))groups.set(h,[]);groups.get(h).push(f)}
 for(const group of groups.values()){if(group.length<2)continue;group.sort((a,b)=>String(a.created_at||'').localeCompare(String(b.created_at||''))||String(a.id).localeCompare(String(b.id)));for(const f of group.slice(1))if(!findings.has(f.id))add(f,'duplicate','Conteúdo idêntico (SHA-256); manter a cópia mais antiga')}
 for(const f of files.filter(x=>x.status==='active'&&isTemporaryName(x.display_name)))if(!findings.has(f.id))add(f,'temporary','Nome/extensão sugere arquivo temporário ou auxiliar; confirmar manualmente');
 return [...findings.values()].sort((a,b)=>Number(b.size)-Number(a.size));
}
function cleanBytesByKind(findings,kind){return findings.filter(x=>x.kind===kind&&!x.protected).reduce((n,x)=>n+x.size,0)}
function renderSmartClean(){
 pageTitle('Smart Clean — Limpeza Inteligente','Identifique duplicidades, arquivos auxiliares e itens na lixeira sem excluir nenhum documento.','ANÁLISE SEGURA DE ARMAZENAMENTO');
 const target=$('results');target.replaceChildren();
 const intro=node('div','smartclean-intro');intro.append(node('div','smartclean-symbol','✧'));const copy=node('div');copy.append(node('h3',null,'Recupere espaço com decisão informada'),node('p',null,'A análise compara conteúdo por SHA-256, sinaliza nomes potencialmente temporários e contabiliza itens na lixeira. Nenhum arquivo é movido, alterado ou apagado.'));intro.append(copy);target.append(intro);
 const warning=node('div','smartclean-warning');warning.append(node('strong',null,'Transparência antes de iniciar'),node('p',null,'Para comparar duplicados, o navegador baixa temporariamente apenas grupos de arquivos com o mesmo tamanho e calcula seus hashes localmente. Limite por análise: até 300 arquivos candidatos e 512 MB transferidos para o navegador. Isso pode consumir bastante tráfego de rede. Faça a análise em conexão confiável.'));target.append(warning);
 if(!S.cleanReport){target.append(node('p','muted','A análise é somente leitura. O sistema não possui dados de acesso recente nem marcadores de retenção legal; por isso não classifica documentos como “sem uso” e não presume que contratos, documentos fiscais ou registros únicos possam ser removidos.'));const startButton=elButton('Iniciar análise do armazenamento',startSmartClean,'primary');startButton.id='cleanScanButton';target.append(startButton);return}
 const r=S.cleanReport,stats=node('div','smartclean-stats');
 const cards=[['Arquivos analisados',String(r.totalFiles)],['Espaço contabilizado',fmtSize(r.totalBytes)],['Candidatos identificados',String(r.findings.length)],['Espaço potencial',fmtSize(r.potentialBytes)]];
 for(const [label,value] of cards){const card=node('article','smartclean-stat');card.append(node('small',null,label),node('strong',null,value));stats.append(card)}
 const detail=node('div','smartclean-breakdown');detail.append(node('span',null,`Duplicados: ${r.duplicateCount} · ${fmtSize(r.duplicateBytes)}`),node('span',null,`Temporários prováveis: ${r.temporaryCount} · ${fmtSize(r.temporaryBytes)}`),node('span',null,`Lixeira: ${r.trashCount} · ${fmtSize(r.trashBytes)}`));
 const note=node('div','note-block');note.textContent='“Espaço potencial” é uma estimativa de itens que merecem revisão, não uma garantia de recuperação. Itens com compartilhamento ativo ou quando não foi possível verificar os compartilhamentos são excluídos da estimativa. Verifique retenção legal, backups e necessidade operacional antes de qualquer descarte.';
 const controls=node('div','inline-actions');const rescanButton=elButton('Executar nova análise',startSmartClean,'primary');rescanButton.id='cleanScanButton';controls.append(elButton('Exportar relatório CSV',exportSmartClean,'outline'),rescanButton);
 const rows=r.findings.map(f=>[node('span','breakall',f.name),fmtSize(f.size),f.kind==='duplicate'?'Duplicado':f.kind==='temporary'?'Temporário provável':'Na lixeira',f.shared?'Possui link ativo':f.protected?'Revisão de compartilhamentos pendente':'Revisão humana obrigatória',fmtDate(f.created_at)]);
 showTable(['ARQUIVO','TAMANHO','CLASSIFICAÇÃO','PROTEÇÃO','DATA DE CRIAÇÃO'],rows);
 target.prepend(intro,warning,stats,detail,note,controls);
 if(r.warnings.length){const w=node('div','smartclean-warning');w.append(node('strong',null,'Limitações desta análise'),node('ul'));for(const item of r.warnings)w.querySelector('ul').append(node('li',null,item));target.prepend(w)}
 if(!r.findings.length){const empty=target.querySelector('.empty');if(empty)empty.textContent='Nenhum candidato foi identificado pelos critérios desta análise.';}
}
async function startSmartClean(){
 requireWorkspace();if(!manageable())throw Error('Apenas proprietário ou administrador pode executar a análise.');if(!globalThis.crypto?.subtle)throw Error('Este navegador não oferece SHA-256 em contexto seguro. Abra o sistema por HTTPS.');
 if(!confirm('Iniciar análise somente leitura? Para comparar duplicados, o navegador poderá baixar até 512 MB de arquivos elegíveis. Nenhum arquivo será apagado.'))return;
 busy(true);S.cleanReport=null;const target=$('results');target.replaceChildren();const status=node('p','muted','Preparando inventário…'),progress=node('progress','clean-progress');progress.max=1;progress.value=0;target.append(status,progress);
 const warnings=[],hashes=new Map();let hashFiles=0,hashBytes=0,skippedGroups=0,failedGroups=0;
 try{
  const loaded=await pagedTable('dc5_files',{select:'id,workspace_id,folder_id,display_name,storage_path,size_bytes,status,created_at,updated_at',filters:[filter('workspace_id','eq',S.workspace.id)],order:'created_at.asc',pageSize:500,maxRows:5000});
  const files=loaded.rows.filter(f=>['active','trashed'].includes(f.status));if(loaded.truncated)warnings.push('Inventário limitado aos primeiros 5.000 registros; solicite uma análise operacional paginada para acervos maiores.');
  const bySize=new Map();for(const f of files.filter(x=>x.status==='active'&&Number(x.size_bytes)>0)){const n=Number(f.size_bytes);if(!bySize.has(n))bySize.set(n,[]);bySize.get(n).push(f)}
  const candidateGroups=[...bySize.values()].filter(g=>g.length>1);let plannedFiles=0,plannedBytes=0;const eligible=[];for(const group of candidateGroups){const bytes=group.reduce((n,f)=>n+Number(f.size_bytes),0);if(plannedFiles+group.length<=300&&plannedBytes+bytes<=512*1024*1024){eligible.push(group);plannedFiles+=group.length;plannedBytes+=bytes}else skippedGroups++}
  progress.max=Math.max(1,plannedFiles);status.textContent=`Inventário: ${files.length} arquivos. Preparando hash de ${plannedFiles} itens em grupos de tamanho igual…`;
  for(let gi=0;gi<eligible.length;gi++){
   const group=eligible[gi],local=[];let groupOk=true;
   for(const f of group){try{const path=String(f.storage_path).split('/').map(encodeURIComponent).join('/');const blob=await req(`/storage/v1/object/authenticated/${BUCKET}/${path}`,{binary:true});if(blob.size!==Number(f.size_bytes))throw Error('Tamanho recebido difere do cadastro');const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());const hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');local.push([f.id,hex]);hashFiles++;hashBytes+=blob.size;progress.value=hashFiles;status.textContent=`Comparando duplicados: ${hashFiles}/${plannedFiles} arquivos · ${fmtSize(hashBytes)} transferidos`}
    catch(e){groupOk=false;failedGroups++;warnings.push(`Grupo de ${fmtSize(Number(f.size_bytes))}: não foi possível verificar todos os arquivos (${String(e.message||e).slice(0,100)}).`);break}}
   if(groupOk)for(const [id,hash] of local)hashes.set(id,hash);
  }
  if(skippedGroups)warnings.push(`${skippedGroups} grupo(s) de mesmo tamanho excederam os limites de 300 arquivos/512 MB e não foram baixados nem comparados.`);
  if(failedGroups)warnings.push(`${failedGroups} grupo(s) não foram usados para deduplicação porque a leitura falhou; não há inferência de duplicidade nesses grupos.`);
  if(!S.sharesAvailable)warnings.push('Não foi possível confirmar a lista de compartilhamentos. Por segurança, todos os candidatos foram excluídos da estimativa de espaço potencial.');
  const findings=buildCleanFindings(files,hashes,S.shares,S.sharesAvailable);const report={workspace:S.workspace.name,scannedAt:new Date().toISOString(),totalFiles:files.length,totalBytes:files.reduce((n,f)=>n+(Number(f.size_bytes)||0),0),hashFiles,hashBytes,findings,duplicateCount:findings.filter(f=>f.kind==='duplicate').length,temporaryCount:findings.filter(f=>f.kind==='temporary').length,trashCount:findings.filter(f=>f.kind==='trash').length,duplicateBytes:cleanBytesByKind(findings,'duplicate'),temporaryBytes:cleanBytesByKind(findings,'temporary'),trashBytes:cleanBytesByKind(findings,'trash'),potentialBytes:findings.filter(f=>!f.protected).reduce((n,f)=>n+f.size,0),warnings};
  S.cleanReport=report;renderSmartClean();alertMsg('Análise concluída. Nenhum arquivo foi alterado.');
 }finally{busy(false)}
}
const csvCell=v=>{let t=String(v??'');if(/^[=+\-@\t\r]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"'};
function exportSmartClean(){const r=S.cleanReport;if(!r)throw Error('Execute uma análise antes de exportar.');const lines=[['organizacao','analisado_em','arquivo','tamanho_bytes','status','categoria','motivo','compartilhamento_ativo','excluido_da_estimativa'],...r.findings.map(f=>[r.workspace,r.scannedAt,f.name,f.size,f.status,f.kind,f.reason,f.shared?'sim':'nao',f.protected?'sim':'nao'])];const csv=lines.map(row=>row.map(csvCell).join(';')).join('\r\n');saveBlob(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}),'dataservice-smart-clean-relatorio.csv')}
async function renderMiniAudit(){const target=$('miniActivity');target.replaceChildren();if(!S.workspace||!manageable()){target.textContent='Histórico de alterações visível para administradores.';return}try{const r=await table('dc5_audit',{filters:[filter('workspace_id','eq',S.workspace.id)],order:'created_at.desc',limit:5});for(const x of r){const line=node('div','mini-line');line.append(node('strong',null,x.action),node('span',null,fmtDate(x.created_at)));target.append(line)}if(!r.length)target.textContent='Sem alterações registradas.'}catch{target.textContent='Histórico temporariamente indisponível.'}}
async function reload(){await loadWorkspaces();if(S.workspace)await loadScope();await refreshView();await renderMiniAudit()}
async function createWorkspace(){if(!S.user?.id)throw Error('Entre novamente para criar uma organização.');closeSidebar();formModal('Nova organização',[{id:'name',label:'Nome da organização',placeholder:'Minha empresa',max:100}],async v=>{const name=v.name.trim();if(name.length<3)throw Error('Informe ao menos três caracteres.');const ws=await rpc('dc5_create_workspace',{p_name:name});if(!ws||typeof ws!=='object'||!ws.id)throw Error('O servidor não confirmou a criação da organização. Atualize a página e tente novamente.');S.workspace=ws;},'Criar organização')}
async function createFolder(){requireWorkspace();if(!editable())throw Error('Sem permissão.');formModal('Criar pasta',[{id:'name',label:'Nome da pasta',max:150}],async v=>{checkName(v.name);await addRow('dc5_folders',{workspace_id:S.workspace.id,parent_id:S.folder,name:v.name,created_by:S.user.id})},'Criar pasta')}
async function renameFolder(f){formModal('Renomear pasta',[{id:'name',label:'Novo nome',value:f.name,max:150}],async v=>{checkName(v.name);await patchRow('dc5_folders',f.id,{name:v.name})})}
async function deleteFolder(f){
 if(!editable())throw Error('Sem permissão para excluir pastas.');
 if(S.deleting)return;
 S.deleting=true;
 try{
  if(!S.folders.some(x=>x.id===f.id))throw Error('A pasta não está mais disponível. Atualize a listagem.');
  const stats=folderDeletionStats(f.id),location=folderPath(f.parent_id);
  if(!stats.complete){alertMsg('Exclusão bloqueada: o inventário atingiu o limite de 1.000 registros e não foi possível confirmar todos os itens da pasta. Atualize ou reduza o inventário antes de tentar novamente.','error');return}
  if(stats.fileCount||stats.subfolderCount){
   alertMsg(`Exclusão bloqueada. Pasta: ${f.name} · Local: ${location} · Arquivos vinculados: ${stats.fileCount} · Subpastas: ${stats.subfolderCount}. Para evitar exclusão em cascata, esvazie a pasta e tente novamente.`,'error');
   return;
  }
  if(!confirm(`2/3 — Revise os dados da pasta.\n\nPasta: ${f.name}\nLocalização: ${location}\nArquivos afetados: ${stats.fileCount}\nSubpastas afetadas: ${stats.subfolderCount}\n\nA pasta está vazia e será removida permanentemente. Deseja continuar?`))return;
  const typed=prompt('3/3 — Confirmação final. Digite exatamente EXCLUIR para remover permanentemente esta pasta vazia:');
  if(typed!=='EXCLUIR'){alertMsg('Operação cancelada. A pasta foi preservada.');return}
  await req(`/rest/v1/dc5_folders?${filter('id','eq',f.id)}&${filter('workspace_id','eq',S.workspace.id)}`,{method:'DELETE'});
  await reload();
  alertMsg('Pasta vazia excluída e registrada na trilha de auditoria.');
 }finally{S.deleting=false}
}
async function editFile(f){formModal('Editar informações',[{id:'name',label:'Nome',value:f.display_name,max:150},{id:'description',label:'Descrição',value:f.description||'',max:500,required:false}],async v=>{checkName(v.name);await patchRow('dc5_files',f.id,{display_name:v.name,description:v.description})})}
async function moveFile(f){const options=[{value:'',label:'Raiz'},...S.folders.map(x=>({value:x.id,label:x.name}))];formModal('Mover arquivo',[{id:'folder',label:'Pasta de destino',type:'select',options}],async v=>{await patchRow('dc5_files',f.id,{folder_id:v.folder||null})})}
async function trashFile(f){
 if(!editable())throw Error('Sem permissão para excluir arquivos.');
 if(S.deleting)return;
 S.deleting=true;
 try{
  if(f.status!=='active')throw Error('Este arquivo não está mais ativo. Atualize a listagem.');
  const location=folderPath(f.folder_id);
  if(!confirm(`2/3 — Revise antes de continuar.\n\nArquivo: ${f.display_name}\nLocalização: ${location}\nTamanho: ${fmtSize(f.size_bytes)}\n\nA próxima etapa enviará o arquivo à Lixeira. Ele poderá ser restaurado depois. Deseja continuar?`))return;
  const typed=prompt('3/3 — Confirmação final. Digite exatamente EXCLUIR para enviar este arquivo à Lixeira:');
  if(typed!=='EXCLUIR'){alertMsg('Operação cancelada. O arquivo não foi alterado.');return}
  await rpc('dc5_set_file_trashed',{p_file_id:f.id,p_trashed:true});
  await reload();
  alertMsg('Arquivo enviado à Lixeira. Ele poderá ser restaurado.');
 }finally{S.deleting=false}
}
async function restoreFile(f){await rpc('dc5_set_file_trashed',{p_file_id:f.id,p_trashed:false});await reload()}
async function downloadFile(f){const path=String(f.storage_path).split('/').map(encodeURIComponent).join('/');const blob=await req(`/storage/v1/object/authenticated/${BUCKET}/${path}`,{binary:true});saveBlob(blob,f.display_name);alertMsg('Download iniciado.')}
async function uploadFiles(list){requireWorkspace();if(!editable())throw Error('Sem permissão para enviar arquivos.');if(!list?.length)return;busy(true);let ok=0;const errs=[];try{for(const file of Array.from(list)){
  try{checkName(file.name);if(file.size>MAX_SIZE)throw Error('Limite de 50 MB por arquivo.');const reserved=await rpc('dc5_reserve_upload',{p_workspace_id:S.workspace.id,p_folder_id:S.folder,p_name:file.name,p_bytes:file.size,p_content_type:(file.type||'application/octet-stream').slice(0,120)});
  const f=reserved?.[0];
  if(!f)throw Error('Reserva do upload falhou.');
  const path=String(f.storage_path).split('/').map(encodeURIComponent).join('/');
  try {await req(`/storage/v1/object/${BUCKET}/${path}`,{method:'POST',body:file,headers:{'Content-Type':file.type||'application/octet-stream','x-upsert':'false'}});
  await rpc('dc5_finalize_upload',{p_file_id:f.id});ok++;}
  catch(e){try{await rpc('dc5_cancel_upload',{p_file_id:f.id})}catch{}throw e;}
  }catch(e){errs.push(`${file.name}: ${e.message}`)}
 }await reload();if(ok)alertMsg(`${ok} arquivo(s) enviado(s).`);if(errs.length)alertMsg(errs.join(' | ').slice(0,280),'error');
 }finally{busy(false)}}
async function shareFile(f){formModal('Compartilhar com e-mail autorizado',[
 {id:'recipientEmail',label:'E-mail autorizado do destinatário',type:'email',placeholder:'destinatario@empresa.com',max:254,help:'Ao abrir o link, a pessoa informa este endereço e recebe um código de 6 dígitos nele. O download só é liberado após digitar o código.'},
 {id:'hours',label:'Validade em horas (1–168)',type:'number',value:'24',min:1,maxnum:168},
 {id:'maxDownloads',label:'Tentativas permitidas (1–25)',type:'number',value:'5',min:1,maxnum:25}
],async v=>{
 const recipientEmail=String(v.recipientEmail||'').trim().toLowerCase();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail))throw Error('Informe um e-mail válido para o destinatário.');
 const result=await edge('create',{fileId:f.id,recipientEmail,hours:Number(v.hours),maxDownloads:Number(v.maxDownloads)});
 const link=location.origin+location.pathname+'#share='+result.token;
 const box=node('div');box.append(node('p','dialog-help',`E-mail autorizado: ${recipientEmail}. Ao abrir o link, o destinatário informa esse endereço, recebe um código de 6 dígitos por e-mail e digita o código para baixar. Encaminhe o link por canal seguro.`));
 const inp=node('input','breakall');inp.readOnly=true;inp.value=link;box.append(inp,elButton('Copiar link',async()=>{await navigator.clipboard.writeText(link);alertMsg('Link copiado.')},'primary'));
 setTimeout(()=>simpleDialog('Link temporário criado',box),70);
 alertMsg('Compartilhamento criado com e-mail associado.');
},'Gerar link')}
async function revokeShare(s){if(!confirm('Revogar este compartilhamento?'))return;await edge('revoke',{id:s.id,workspaceId:S.workspace.id});await reload()}
async function addExistingMember(){if(!manageable())throw Error('Apenas proprietário ou administrador pode associar membros.');formModal('Associar conta existente',[{id:'email',label:'E-mail da conta já cadastrada',type:'email',placeholder:'usuario@empresa.com',max:254,help:'Use esta opção se a pessoa já possui conta confirmada. Não envia e-mail nem altera a senha; se ela esqueceu a senha, deve usar “Esqueci minha senha” no login.'},{id:'role',label:'Papel de acesso',type:'select',options:(S.role==='owner'?['admin','editor','viewer']:['editor','viewer']).map(x=>({value:x,label:x}))}],async v=>{const email=String(v.email||'').trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Informe um e-mail válido.');const result=asList(await rpc('dc5_add_workspace_member_by_email',{p_workspace_id:S.workspace.id,p_email:email,p_role:v.role}));if(!result.length)throw Error('O servidor não confirmou a associação. Atualize a equipe e tente novamente.')},'Associar membro')}
async function inviteMember(){if(!manageable())throw Error('Apenas proprietário ou administrador pode convidar membros.');formModal('Convidar novo usuário',[{id:'email',label:'E-mail do convidado',type:'email',placeholder:'usuario@empresa.com',max:254,help:'A pessoa receberá um convite para confirmar o e-mail e criar a própria senha. Se já tiver conta confirmada, use “Associar conta existente”; se ainda não confirmou o e-mail, peça ao administrador para regularizar.'},{id:'role',label:'Papel de acesso',type:'select',options:(S.role==='owner'?['admin','editor','viewer']:['editor','viewer']).map(x=>({value:x,label:x}))}],async v=>{const email=String(v.email||'').trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Informe um e-mail válido.');if(!S.session?.access_token)throw Error('Sua sessão expirou. Entre novamente.');const response=await fetch(`${API}/functions/v1/dc5-invite`,{method:'POST',headers:{apikey:PUB,Authorization:`Bearer ${S.session.access_token}`,'Content-Type':'application/json'},body:JSON.stringify({workspaceId:S.workspace.id,email,role:v.role}),cache:'no-store'});let data=null;try{data=await response.json()}catch{}if(!response.ok)throw responseError(data,response.status);if(!data?.invited)throw Error('O servidor não confirmou o convite.');return {message:data.message||'Convite enviado.'}},'Enviar convite')}
function showRoleGuide(){const box=node('div','legal-content');for(const [title,desc] of [['Proprietário','Controle integral da organização, equipe, papéis e configurações.'],['Administrador','Gerencia arquivos, equipe, auditoria e Smart Clean. Pode atribuir editor e visualizador, mas não administrar o proprietário.'],['Editor','Cria pastas, envia, edita, move, renomeia, restaura e envia arquivos à lixeira. Também gerencia os próprios compartilhamentos. Não administra usuários, auditoria ou Smart Clean.'],['Visualizador','Consulta e baixa arquivos. Não altera documentos, pastas ou compartilhamentos.']])box.append(node('h3',null,title),node('p','legal-paragraph',desc));box.append(node('p','dialog-help','As permissões são aplicadas também no servidor; esconder botões não é a única barreira de segurança.'));simpleDialog('Regras de acesso por perfil',box)}
async function removeMember(m){if(!manageable()||m.role==='owner'||(S.role==='admin'&&!['editor','viewer'].includes(m.role)))throw Error('Você não pode remover este membro.');const pending=!!m.invitation_pending;const message=pending?'Cancelar o convite de '+m.email+'?\n\nSe a conta foi criada por este convite e não tiver acesso a nenhuma outra organização ou sistema, ela também será excluída e o e-mail poderá ser convidado do zero. Se a conta for usada em outro lugar, só o convite será cancelado.':'Remover '+m.email+' desta organização?\n\nA conta de login continuará existindo (pode ser usada em outra organização ou sistema), mas perderá acesso aos arquivos desta organização.';if(!confirm(message))return;if(!S.session?.access_token)throw Error('Sua sessão expirou. Entre novamente.');const response=await fetch(`${API}/functions/v1/dc5-invite`,{method:'POST',headers:{apikey:PUB,Authorization:`Bearer ${S.session.access_token}`,'Content-Type':'application/json'},body:JSON.stringify({action:'deleteMember',workspaceId:S.workspace.id,userId:m.user_id}),cache:'no-store'});let data=null;try{data=await response.json()}catch{}if(!response.ok){const oldFunction=response.status===404||response.status===405||(response.status===400&&/e-mail válido/.test(String(data?.error||'')));if(!oldFunction)throw responseError(data,response.status);await req('/rest/v1/dc5_members?'+filter('workspace_id','eq',S.workspace.id)+'&'+filter('user_id','eq',m.user_id),{method:'DELETE'});await reload();alertMsg('Acesso removido, mas a conta de login não foi excluída: o servidor ainda está com a versão anterior. Rode o deploy da função de convites e convide o e-mail novamente.','error');return}if(!data?.removed)throw Error('O servidor não confirmou a remoção. Atualize a equipe e tente novamente.');await reload();alertMsg(data.message||'Acesso removido.')}
async function editMember(m){const options=(S.role==='owner'?['admin','editor','viewer']:['editor','viewer']).map(x=>({value:x,label:x}));const fields=[{id:'role',label:'Papel',type:'select',options}];if(!m.invitation_pending)fields.push({id:'active',label:'Acesso',type:'select',options:[{value:'true',label:'Ativo'},{value:'false',label:'Bloqueado'}]});formModal(m.invitation_pending?'Papel do convite':'Permissão do membro',fields,async v=>{const update={role:v.role};if(!m.invitation_pending)update.active=v.active==='true';await req(`/rest/v1/dc5_members?${filter('workspace_id','eq',S.workspace.id)}&${filter('user_id','eq',m.user_id)}`,{method:'PATCH',body:update})},'Atualizar acesso');$('dialogBody').querySelector('[name=role]').value=m.role;if(!m.invitation_pending)$('dialogBody').querySelector('[name=active]').value=String(m.active)}
function exportAudit(){const lines=[['id','data','autor','acao','item','detalhe'],...S.audit.map(x=>[x.id,x.created_at,x.actor,x.action,x.item_id,x.detail])];const csv=lines.map(row=>row.map(csvCell).join(';')).join('\r\n');saveBlob(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}),'auditoria-condutor.csv')}
function legal(which){
 const sections=which==='terms'?[
  ['1. Identificação e contato','Dataservice Condutor Enterprise é disponibilizado pela marca Lima Virtual. Canal de contato e suporte: contato@limavirtual.com.br. A razão social, CNPJ, endereço e condições comerciais específicas devem constar da proposta ou contrato assinado antes da contratação.'],
  ['2. Objeto e licença','O serviço oferece repositório de arquivos por organização, pastas, perfis de acesso, cotas, links temporários de compartilhamento, registros operacionais e análise Smart Clean. O acesso é concedido conforme o plano, prazo, cota e número de usuários contratados. Recursos, limites, preço, suporte e SLA só são compromissos quando expressamente descritos na proposta ou contrato.'],
  ['3. Contas e permissões','O usuário deve utilizar conta própria e manter suas credenciais protegidas. A autenticação pode ocorrer por Google ou e-mail/senha, conforme configuração do ambiente. A criação de organização é restrita a e-mails autorizados para bootstrap e a proprietários/administradores ativos. O proprietário administra membros e papéis. O cliente responde pela concessão e revisão de acessos.'],
  ['4. Uso permitido e conteúdo','O cliente declara possuir direitos e base legal para armazenar e compartilhar os documentos. É vedado usar o serviço para conteúdo ilícito, violação de direitos, fraude, malware, acesso indevido ou tentativa de contornar controles. O cliente deve limitar os documentos aos dados necessários e orientar seus usuários.'],
  ['5. Arquivos, cotas e compartilhamento','O limite técnico atual é de até 50 MiB por arquivo e a cota padrão inicial é de 1 GiB por organização, sujeita a configuração e contratação. Links externos exigem e-mail autorizado definido na criação, além de validade e limite de downloads. Ao abrir o link, o destinatário informa o endereço autorizado, recebe um código de 6 dígitos nesse e-mail e só baixa após digitar o código, que vale por 10 minutos e é de uso único. Quem tiver apenas o link, sem acesso à caixa postal autorizada, não consegue baixar. Revogar o link impede novos downloads, mas não apaga cópias já baixadas.'],
  ['6. Segurança e limitações técnicas','A versão atual utiliza RLS, bucket privado, papéis e função de compartilhamento controlada. Não oferece criptografia ponta a ponta, antivírus/antimalware, histórico de versões documentais, OCR, assinatura digital, workflow de aprovação ou trilha imutável. Smart Clean é somente leitura e não exclui arquivos. O cliente deve manter cópias independentes e não enviar conteúdo de alta sensibilidade antes da homologação e dos controles contratuais aplicáveis.'],
  ['7. Disponibilidade, terceiros e suporte','A operação depende de serviços de hospedagem, autenticação, banco de dados e armazenamento de terceiros. Interrupções, limites e alterações desses provedores podem afetar o serviço. Não há promessa de disponibilidade ou SLA implícito; prazos e níveis de suporte devem ser contratados por escrito.'],
  ['8. Retenção, exportação e encerramento','O cliente deve planejar a exportação de seus documentos antes do encerramento do contrato. A interface atual não disponibiliza exclusão definitiva de arquivos. Prazos de retenção, cópias de segurança, eliminação e tratamento de backups devem ser definidos no contrato e executados mediante procedimento controlado, respeitadas obrigações legais.'],
  ['9. Responsabilidades','O cliente é responsável pela legalidade do conteúdo, bases legais, instruções aos usuários, classificação documental, prazos de guarda e revisão de permissões. O fornecedor responde pelas obrigações que assumir no contrato e na legislação aplicável. Limitações legais de responsabilidade não são afastadas por este texto.'],
  ['10. Alterações e contato','Termos sujeitos a atualização, com comunicação de alterações relevantes. Dúvidas, solicitações e suporte: contato@limavirtual.com.br. Versão preliminar de 26/12/2026; requer revisão jurídica e preenchimento dos dados cadastrais do fornecedor antes da comercialização.']
 ]:[
  ['1. Escopo e papéis','Esta política descreve o tratamento realizado pelo Dataservice Condutor Enterprise. Em regra, o cliente que contrata e define os documentos e usuários atua como controlador desses dados; Lima Virtual poderá atuar como operador conforme instruções contratuais. Para dados de cadastro, segurança, suporte e relacionamento comercial, os papéis devem ser definidos conforme a operação real e o contrato.'],
  ['2. Dados tratados','Podem ser tratados: e-mail e identificador da conta; identificador da sessão no navegador; organização e papel do usuário; nome, descrição, tamanho, tipo e datas dos arquivos; estrutura de pastas; eventos de auditoria; dados de validade, limite e uso de links de compartilhamento; e-mail autorizado do destinatário associado ao link; e o próprio conteúdo binário dos documentos enviados ao Storage. A aplicação não deve solicitar dados pessoais além do necessário à finalidade contratada.'],
  ['3. Finalidades','Autenticar usuários; autorizar acesso por organização e papel; armazenar e recuperar documentos; administrar cotas; gerar, limitar e revogar links; enviar código de confirmação ao e-mail autorizado e validar o código antes do download; registrar eventos operacionais; proteger o serviço contra uso indevido; prestar suporte; cumprir obrigações legais e executar o contrato.'],
  ['4. Bases legais e instruções','A base legal aplicável depende do contexto e da finalidade definida pelo controlador. O cliente deve documentar as bases legais para os documentos e usuários que inserir. O fornecedor deve tratar dados pessoais de acordo com o contrato, instruções documentadas e hipóteses legais aplicáveis, sem reutilizar documentos do cliente para finalidades incompatíveis.'],
  ['5. Provedores e localização','O front-end está hospedado no GitHub Pages; autenticação, banco PostgreSQL, Storage e Edge Functions utilizam Supabase; o login Google utiliza o provedor Google quando selecionado. O projeto Supabase atualmente utilizado está na região ca-central-1, Canadá. A transferência internacional de dados pessoais deve ser avaliada e amparada por mecanismo válido conforme LGPD e Resolução CD/ANPD nº 19/2024, com transparência sobre país, finalidade, agentes, salvaguardas e direitos. Não utilizar dados reais de clientes até formalizar essa avaliação e os instrumentos necessários.'],
  ['6. Segurança e limitações','O ambiente utiliza controles de RLS, bucket privado, papéis por organização e compartilhamento por token. A sessão da aplicação é mantida no armazenamento de sessão do navegador. Não há criptografia ponta a ponta, antivírus incorporado, garantia de imutabilidade da auditoria ou backup/restauração ensaiados nesta versão. O cliente deve classificar os dados e adotar controles adicionais proporcionais ao risco.'],
  ['7. Compartilhamento e retenção','Os dados podem ser acessados por usuários autorizados da organização e por provedores necessários à operação. Links de compartilhamento ficam associados a um e-mail autorizado; o sistema envia um código de 6 dígitos a esse endereço e só libera o download após a digitação do código, comprovando posse da caixa postal. O código é guardado apenas como hash, vale por 10 minutos, é de uso único e as tentativas são registradas em auditoria sem expor o código. O endereço vinculado fica disponível na gestão do compartilhamento para perfis autorizados. Links devem ser criados com prazo e limite de downloads e não publicados em canais abertos. Prazos de retenção, expurgo, tratamento de backups e devolução dos documentos devem ser definidos no contrato. A interface atual não possui exclusão definitiva de documentos.'],
  ['8. Direitos dos titulares','Solicitações de confirmação, acesso, correção, anonimização, bloqueio, eliminação e demais direitos devem ser encaminhadas ao controlador responsável pelos dados. Para dados tratados diretamente pelo fornecedor, o canal é contato@limavirtual.com.br. O fornecedor apoiará o cliente-controlador nos limites do contrato e das informações disponíveis.'],
  ['9. Cookies, sessão e tecnologias','A aplicação utiliza sessão de autenticação mantida em sessionStorage no navegador e service worker para cache dos recursos estáticos do aplicativo. O cache não concede acesso offline aos documentos privados. Provedores de autenticação e hospedagem podem aplicar seus próprios mecanismos técnicos, conforme suas políticas.'],
  ['10. Incidentes e contato','Incidentes suspeitos devem ser comunicados imediatamente ao canal contato@limavirtual.com.br, com identificação da organização, período e impacto conhecido. O procedimento de resposta, prazos de comunicação e responsabilidades devem ser formalizados no contrato e no plano de incidentes. Versão preliminar de 26/12/2026; requer revisão jurídica, confirmação dos suboperadores, mecanismos de transferência internacional e dados cadastrais do controlador/operador antes da oferta comercial.']
 ];
 const box=node('div','legal-content');
 box.append(node('p','dialog-help','Dataservice Condutor Enterprise 6.2.8 · '+(which==='terms'?'Termos de Uso':'Política de Privacidade')+' · versão preliminar 26/12/2026'));
 for(const [heading,body] of sections){box.append(node('h3',null,heading),node('p','legal-paragraph',body))}
 box.append(node('p','legal-contact','Contato: contato@limavirtual.com.br'));
 simpleDialog(which==='terms'?'Termos de Uso':'Política de Privacidade',box);
}
async function showLoggedIn(){S.user=await req('/auth/v1/user');setText('profileName',S.user.email||'Conta');$('authScreen').hidden=true;$('shell').hidden=false;await reload();if(!S.workspace||!S.role){try{await req('/auth/v1/logout',{method:'POST'})}catch{}clearSession();$('shell').hidden=true;$('authScreen').hidden=false;alertMsg('Conta autenticada, mas ainda sem vínculo ativo com uma organização. Peça ao administrador que conclua o convite ou associe seu e-mail.','error');return}await setView('overview')}
function base64Url(bytes){let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
async function pkceCodeChallenge(verifier){const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));return base64Url(new Uint8Array(digest))}
async function loginGoogle(){
 if(!READY)throw Error('O acesso está temporariamente indisponível. Tente novamente em alguns minutos ou fale com o suporte.');
 if(!window.crypto?.subtle)throw Error('Este navegador não oferece Web Crypto. Abra o Dataservice em HTTPS e tente novamente.');
 busy(true);
 try{
  localStorage.removeItem(RECOVERY_VERIFIER_KEY);
  const random=new Uint8Array(32);crypto.getRandomValues(random);
  const verifier=base64Url(random);sessionStorage.setItem(OAUTH_VERIFIER_KEY,verifier);
  const challenge=await pkceCodeChallenge(verifier);
  const redirectTo=new URL('./',location.href).href;
  const target=new URL(`${API}/auth/v1/authorize`);
  target.searchParams.set('provider','google');
  target.searchParams.set('prompt','select_account');
  target.searchParams.set('redirect_to',redirectTo);
  target.searchParams.set('code_challenge',challenge);
  target.searchParams.set('code_challenge_method','s256');
  location.assign(target.toString());
 }catch(error){sessionStorage.removeItem(OAUTH_VERIFIER_KEY);busy(false);throw error}
}
function cleanOAuthCallbackUrl(){
 const url=new URL(location.href);
 ['code','error','error_description','error_code','recovery'].forEach(key=>url.searchParams.delete(key));
 history.replaceState({},document.title,url.pathname+url.search+url.hash);
}
async function finishGoogleCallback(){
 const params=new URLSearchParams(location.search);
 const code=params.get('code');
 const authError=params.get('error_description')||params.get('error');
 if(authError){
  sessionStorage.removeItem(OAUTH_VERIFIER_KEY);cleanOAuthCallbackUrl();
  alertMsg(`A autenticação não foi concluída: ${authError}. Se estava recuperando a senha, solicite um novo link e abra-o no mesmo navegador.`.slice(0,240),'error');
  return true;
 }
 if(!code)return false;
 const verifier=sessionStorage.getItem(OAUTH_VERIFIER_KEY);
 if(!verifier){cleanOAuthCallbackUrl();throw Error('Não foi possível validar o link de autenticação. Se era uma recuperação de senha, solicite um novo link e abra-o no mesmo navegador em que fez o pedido.')}
 busy(true);
 try{
  const response=await fetch(`${API}/auth/v1/token?grant_type=pkce`,{
   method:'POST',headers:{apikey:PUB,'Content-Type':'application/json'},
   body:JSON.stringify({auth_code:code,code_verifier:verifier}),cache:'no-store'
  });
  let data=null;try{data=await response.json()}catch{}
  if(!response.ok)throw responseError(data,response.status);
  if(!data?.access_token||!data?.refresh_token||!data?.user?.id)throw Error('Não foi possível concluir o acesso com o Google. Tente novamente.');
  setSession(data);S.user=data.user;
  sessionStorage.removeItem(OAUTH_VERIFIER_KEY);cleanOAuthCallbackUrl();
  await acceptPendingInvitationIfKnown();
  await showLoggedIn();alertMsg('Acesso com Google concluído.');
  return true;
 }catch(error){
  sessionStorage.removeItem(OAUTH_VERIFIER_KEY);cleanOAuthCallbackUrl();throw error;
 }finally{busy(false)}
}
async function login(e){e.preventDefault();busy(true);try{const email=$('loginEmail').value.trim(),password=$('loginPass').value;if(!READY)throw Error('O acesso está temporariamente indisponível. Tente novamente em alguns minutos ou fale com o suporte.');clearSession();const d=await req('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password},auth:false});if(String(d.user?.email||'').toLowerCase()!==email.trim().toLowerCase())throw Error('O servidor retornou uma conta diferente da informada. Saia e tente novamente.');setSession(d);S.user=d.user;await acceptPendingInvitationIfKnown();await showLoggedIn();$('loginPass').value=''}finally{busy(false)}}
function storedRecoveryVerifier(){
 try{
  const saved=JSON.parse(localStorage.getItem(RECOVERY_VERIFIER_KEY)||'null');
  if(!saved?.verifier||!Number.isFinite(saved.createdAt)||Date.now()-saved.createdAt>86400000){localStorage.removeItem(RECOVERY_VERIFIER_KEY);return null}
  return saved.verifier;
 }catch{localStorage.removeItem(RECOVERY_VERIFIER_KEY);return null}
}
async function requestPasswordRecovery(){
 const email=String($('loginEmail').value||'').trim().toLowerCase();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Informe seu e-mail no campo de login antes de solicitar a recuperação.');
 if(!READY)throw Error('O acesso está temporariamente indisponível. Tente novamente em alguns minutos ou fale com o suporte.');
 if(!window.crypto?.subtle)throw Error('Este navegador não oferece Web Crypto. Abra o Dataservice em HTTPS e tente novamente.');
 busy(true);
 try{
  const random=new Uint8Array(32);crypto.getRandomValues(random);
  const verifier=base64Url(random),challenge=await pkceCodeChallenge(verifier);
  localStorage.setItem(RECOVERY_VERIFIER_KEY,JSON.stringify({verifier,createdAt:Date.now()}));
  const redirectTo=new URL('./',location.href).href;
  const path='/auth/v1/recover?redirect_to='+encodeURIComponent(redirectTo);
  await req(path,{method:'POST',body:{email,code_challenge:challenge,code_challenge_method:'s256'},auth:false});
  alertMsg('Se este e-mail estiver associado a uma conta, enviaremos um link de recuperação. Verifique também a caixa de spam.');
 }catch(error){localStorage.removeItem(RECOVERY_VERIFIER_KEY);throw error}
 finally{busy(false)}
}
function validWorkspaceId(value){return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value||''))}
function pendingInviteWorkspace(){const value=localStorage.getItem(INVITE_WORKSPACE_KEY)||'';return validWorkspaceId(value)?value:null}
async function acceptPendingInvitationIfKnown(){const workspaceId=pendingInviteWorkspace();if(!workspaceId)return false;await rpc('dc5_accept_workspace_invitation',{p_workspace_id:workspaceId});localStorage.removeItem(INVITE_WORKSPACE_KEY);localStorage.removeItem(INVITE_PASSWORD_SET_KEY);S.pendingInviteWorkspace=null;return true}
function showPasswordCard(mode='recovery'){$('authScreen').hidden=false;$('shell').hidden=true;$('loginCard').hidden=true;$('shareCard').hidden=true;$('inviteConfirmCard').hidden=true;$('passwordUpdateCard').hidden=false;setText('passwordFlowLabel',mode==='invite'?'PRIMEIRO ACESSO':'RECUPERAÇÃO DE ACESSO');setText('passwordFlowTitle',mode==='invite'?'Crie sua senha':'Defina uma nova senha');setText('passwordFlowHelp',mode==='invite'?'Convite confirmado. Crie uma senha pessoal para concluir a entrada nesta organização.':'O link foi validado. Crie uma nova senha com pelo menos 8 caracteres e confirme abaixo.');setText('saveNewPassword',mode==='invite'?'Criar senha e ativar acesso':'Salvar nova senha')}
function cleanInviteCallbackUrl(){const url=new URL(location.href);url.searchParams.delete('invite_workspace');history.replaceState({},document.title,url.pathname+url.search)}
const INVITE_TOKEN_KEY='dc5_invite_token_hash',INVITE_TYPE_KEY='dc5_invite_type',INVITE_WS_KEY='dc5_invite_workspace';
function showInviteConfirm(tokenHash){sessionStorage.setItem(INVITE_TOKEN_KEY,tokenHash);const url=new URL(location.href);const itype=url.searchParams.get('invite_type');if(itype==='recovery'||itype==='invite')sessionStorage.setItem(INVITE_TYPE_KEY,itype);const iws=url.searchParams.get('invite_workspace');if(validWorkspaceId(iws||''))sessionStorage.setItem(INVITE_WS_KEY,iws);url.searchParams.delete('invite_token');url.searchParams.delete('invite_type');url.searchParams.delete('invite_workspace');history.replaceState({},document.title,url.pathname+url.search);$('authScreen').hidden=false;$('shell').hidden=true;$('loginCard').hidden=true;$('shareCard').hidden=true;$('passwordUpdateCard').hidden=true;$('inviteConfirmCard').hidden=false}
function hideInviteConfirm(){sessionStorage.removeItem(INVITE_TOKEN_KEY);sessionStorage.removeItem(INVITE_TYPE_KEY);sessionStorage.removeItem(INVITE_WS_KEY);$('inviteConfirmCard').hidden=true;$('loginCard').hidden=false}
async function confirmInvite(){const tokenHash=sessionStorage.getItem(INVITE_TOKEN_KEY)||'';if(!tokenHash){hideInviteConfirm();throw Error('O link de convite está incompleto. Peça ao administrador para reenviar o convite e abra o link mais recente.')}busy(true);try{const response=await fetch(`${API}/auth/v1/verify`,{method:'POST',headers:{apikey:PUB,'Content-Type':'application/json'},body:JSON.stringify({type:sessionStorage.getItem(INVITE_TYPE_KEY)==='recovery'?'recovery':'invite',token_hash:tokenHash}),cache:'no-store'});let data=null;try{data=await response.json()}catch{}if(!response.ok||!data?.access_token||!data?.refresh_token||!data?.user?.id){sessionStorage.removeItem(INVITE_TOKEN_KEY);sessionStorage.removeItem(INVITE_TYPE_KEY);sessionStorage.removeItem(INVITE_WS_KEY);setText('inviteConfirmHelp','Este link de convite está inválido, expirou ou já foi usado. Peça ao administrador para reenviar o convite e abra o link mais recente. Se o seu e-mail já foi confirmado, volte ao login e use “Esqueci minha senha” para criar a senha.');$('confirmInviteButton').hidden=true;throw Error('Link de convite inválido, expirado ou já usado.')}const storedWs=sessionStorage.getItem(INVITE_WS_KEY)||'';sessionStorage.removeItem(INVITE_TOKEN_KEY);sessionStorage.removeItem(INVITE_TYPE_KEY);sessionStorage.removeItem(INVITE_WS_KEY);const user=data.user;const workspaceId=String(user.user_metadata?.dataservice_workspace_id||storedWs||'');setSession(data);S.user=user;if(validWorkspaceId(workspaceId)){S.pendingInviteWorkspace=workspaceId;localStorage.setItem(INVITE_WORKSPACE_KEY,workspaceId);localStorage.removeItem(INVITE_PASSWORD_SET_KEY)}showPasswordCard('invite');alertMsg('Convite confirmado. Agora crie sua senha para ativar o acesso.');return true}finally{busy(false)}}
async function finishInviteCallback(){const hash=location.hash.startsWith('#')?location.hash.slice(1):location.hash;const params=new URLSearchParams(hash);if(params.get('type')!=='invite')return false;const authError=params.get('error_description')||params.get('error');if(authError){cleanInviteCallbackUrl();throw Error('O convite não pôde ser confirmado. Solicite ao administrador que verifique o envio e a validade do link.')}const accessToken=params.get('access_token'),refreshToken=params.get('refresh_token');if(!accessToken||!refreshToken){cleanInviteCallbackUrl();throw Error('O link de convite está incompleto ou inválido. Solicite um novo convite ao administrador.')}busy(true);try{const response=await fetch(`${API}/auth/v1/user`,{headers:{apikey:PUB,Authorization:`Bearer ${accessToken}`},cache:'no-store'});let user=null;try{user=await response.json()}catch{}if(!response.ok||!user?.id)throw Error('A confirmação do e-mail não foi validada. Solicite um novo convite.');const workspaceId=String(user.user_metadata?.dataservice_workspace_id||new URLSearchParams(location.search).get('invite_workspace')||'');if(!validWorkspaceId(workspaceId))throw Error('O convite não informa a organização de destino. Solicite ao administrador que confira o convite.');/* A pré-checagem da associação é apenas informativa: a RLS pode ocultar a linha pendente do próprio convidado. Quem valida o convite é a RPC de aceitação, depois da senha criada. Não bloquear a criação de senha aqui. */try{await fetch(`${API}/rest/v1/dc5_members?workspace_id=eq.${encodeURIComponent(workspaceId)}&user_id=eq.${encodeURIComponent(user.id)}&active=eq.false&invitation_pending=eq.true&select=workspace_id&limit=1`,{headers:{apikey:PUB,Authorization:`Bearer ${accessToken}`},cache:'no-store'})}catch{}const expiresIn=Number(params.get('expires_in'))||3600,expiresAt=Number(params.get('expires_at'))||Math.floor(Date.now()/1000)+expiresIn;setSession({access_token:accessToken,refresh_token:refreshToken,expires_in:expiresIn,expires_at:expiresAt,user});S.user=user;S.pendingInviteWorkspace=workspaceId;localStorage.setItem(INVITE_WORKSPACE_KEY,workspaceId);localStorage.removeItem(INVITE_PASSWORD_SET_KEY);cleanInviteCallbackUrl();showPasswordCard('invite');alertMsg('E-mail confirmado. Agora crie sua senha para ativar o acesso.');return true}catch(error){cleanInviteCallbackUrl();setText('setupNotice',error?.message||'O convite não pôde ser confirmado. Solicite um novo convite ao administrador.');throw error}finally{busy(false)}}
async function finishPasswordRecovery(){
 const params=new URLSearchParams(location.search),code=params.get('code');
 const authError=params.get('error_description')||params.get('error');
 if(authError){localStorage.removeItem(RECOVERY_VERIFIER_KEY);cleanOAuthCallbackUrl();throw Error('O link de recuperação não pôde ser validado. Solicite um novo link e abra-o no mesmo navegador em que fez o pedido.')}
 if(!code)return false;
 const verifier=storedRecoveryVerifier();
 if(!verifier)return false;
 busy(true);
 try{
  const response=await fetch(`${API}/auth/v1/token?grant_type=pkce`,{
   method:'POST',headers:{apikey:PUB,'Content-Type':'application/json'},
   body:JSON.stringify({auth_code:code,code_verifier:verifier}),cache:'no-store'
  });
  let data=null;try{data=await response.json()}catch{}
  if(!response.ok)throw responseError(data,response.status);
  if(!data?.access_token||!data?.refresh_token||!data?.user?.id)throw Error('Resposta de recuperação inválida.');
  setSession(data);S.user=data.user;
  S.pendingInviteWorkspace=pendingInviteWorkspace();
  localStorage.removeItem(RECOVERY_VERIFIER_KEY);cleanOAuthCallbackUrl();
  showPasswordCard(S.pendingInviteWorkspace?'invite':'recovery');
  alertMsg(S.pendingInviteWorkspace?'Link confirmado. Defina a senha para concluir o convite.':'Link confirmado. Agora defina sua nova senha.');
  return true;
 }catch(error){
  localStorage.removeItem(RECOVERY_VERIFIER_KEY);cleanOAuthCallbackUrl();
  throw Error('Não foi possível validar o link de recuperação. Ele pode ter expirado ou já ter sido utilizado. Solicite outro link. Detalhe: '+(error?.message||'falha de validação'));
 }finally{busy(false)}
}
async function saveRecoveredPassword(e){
 e.preventDefault();
 const password=$('newPassword').value,confirmation=$('confirmNewPassword').value;
 if(password.length<8)throw Error('A nova senha deve ter pelo menos 8 caracteres.');
 if(password!==confirmation)throw Error('As senhas informadas não coincidem.');
 if(!S.session?.access_token)throw Error('A sessão de recuperação expirou. Solicite um novo link.');
 busy(true);
 try{
  await req('/auth/v1/user',{method:'PUT',body:{password}});
  const email=S.user?.email||'',workspaceId=S.pendingInviteWorkspace||pendingInviteWorkspace();
  let inviteAccepted=!workspaceId;
  if(workspaceId){localStorage.setItem(INVITE_PASSWORD_SET_KEY,'1');try{await rpc('dc5_accept_workspace_invitation',{p_workspace_id:workspaceId});inviteAccepted=true;localStorage.removeItem(INVITE_WORKSPACE_KEY);localStorage.removeItem(INVITE_PASSWORD_SET_KEY);S.pendingInviteWorkspace=null}catch(rpcError){console.error('Aceitação do convite falhou',rpcError)}}
  try{await req('/auth/v1/logout',{method:'POST'})}catch{}
  clearSession();
  $('passwordUpdateForm').reset();$('passwordUpdateCard').hidden=true;$('loginCard').hidden=false;
  setText('passwordFlowLabel','RECUPERAÇÃO DE ACESSO');setText('passwordFlowTitle','Defina uma nova senha');setText('passwordFlowHelp','O link foi validado. Crie uma nova senha com pelo menos 8 caracteres e confirme abaixo.');setText('saveNewPassword','Salvar nova senha');
  $('loginEmail').value=email;
  if(workspaceId&&!inviteAccepted)setText('setupNotice','Senha criada, mas o convite não pôde ser ativado automaticamente. Entre com a nova senha e peça ao administrador para associar sua conta à organização.');
  alertMsg(workspaceId?(inviteAccepted?'Senha criada e convite aceito. Entre novamente para acessar a organização.':'Senha criada. Entre com a nova senha e peça ao administrador para concluir a associação.'):'Senha atualizada com sucesso. Entre novamente usando a nova senha.',inviteAccepted?'ok':'error');
 }finally{busy(false)}
}
async function cancelPasswordUpdate(){
 const pending=!!(S.pendingInviteWorkspace||pendingInviteWorkspace());
 if(S.session)try{await req('/auth/v1/logout',{method:'POST'})}catch{}
 clearSession();S.pendingInviteWorkspace=null;$('passwordUpdateForm').reset();$('passwordUpdateCard').hidden=true;$('loginCard').hidden=false;
 setText('passwordFlowLabel','RECUPERAÇÃO DE ACESSO');setText('passwordFlowTitle','Defina uma nova senha');setText('passwordFlowHelp','O link foi validado. Crie uma nova senha com pelo menos 8 caracteres e confirme abaixo.');setText('saveNewPassword','Salvar nova senha');
 if(pending)alertMsg('O convite continua pendente. A pessoa pode solicitar recuperação de senha para concluir o primeiro acesso.');
}
async function resume(){if(!READY)return;S.session=stored();if(!S.session?.access_token)return;try{const r=await req('/auth/v1/user');S.user=r;const pending=pendingInviteWorkspace();if(pending){S.pendingInviteWorkspace=pending;if(localStorage.getItem(INVITE_PASSWORD_SET_KEY)==='1'){await acceptPendingInvitationIfKnown();await showLoggedIn()}else showPasswordCard('invite');return}await showLoggedIn()}catch(e){console.warn('Sessão encerrada',e);clearSession();}}
let shareResendTimer=null;
function shareTokenAndEmail(){let token='';try{token=decodeURIComponent(location.hash.slice('#share='.length))}catch{token=''}if(!/^[a-f0-9]{64}$/.test(token))throw Error('Link inválido. Peça um novo link a quem compartilhou o documento.');const email=String($('sharedEmail')?.value||'').trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Informe o e-mail autorizado para este compartilhamento.');return {token,email}}
function startShareResendCountdown(seconds){const button=$('resendSharedOtp');if(!button)return;clearInterval(shareResendTimer);let remaining=Math.max(0,Number(seconds)||60);const render=()=>{button.disabled=remaining>0;button.textContent=remaining>0?`Reenviar código (${remaining}s)`:'Reenviar código'};render();shareResendTimer=setInterval(()=>{remaining-=1;render();if(remaining<=0)clearInterval(shareResendTimer)},1000)}
async function requestSharedOtp(){const {token,email}=shareTokenAndEmail();if(!READY)throw Error('O acesso está temporariamente indisponível. Tente novamente em alguns minutos ou fale com o suporte.');busy(true);
 try{const res=await fetch(`${API}/functions/v1/${encodeURIComponent(cfg.shareFunction||'share')}`,{
   method:'POST',headers:{apikey:PUB,'Content-Type':'application/json'},body:JSON.stringify({action:'requestOtp',token,email}),cache:'no-store'});
  let data=null;try{data=await res.json()}catch{}
  if(!res.ok)throw responseError(data,res.status);
  $('shareOtpStep').hidden=false;$('sharedCode').value='';$('sharedCode').focus();
  startShareResendCountdown(data?.resendAfterSeconds||60);
  alertMsg(data?.message||'Se o e-mail informado for o autorizado, enviamos um código de 6 dígitos.');
 }finally{busy(false);if($('resendSharedOtp')&&shareResendTimer)startShareResendCountdown(60)}}
async function downloadShared(){const {token,email}=shareTokenAndEmail();const code=String($('sharedCode')?.value||'').replace(/[\s-]/g,'');if(!/^\d{6}$/.test(code))throw Error('Digite o código de 6 dígitos enviado ao e-mail autorizado.');busy(true);
 try{if(!READY)throw Error('O acesso está temporariamente indisponível. Tente novamente em alguns minutos ou fale com o suporte.');
  const res=await fetch(`${API}/functions/v1/${encodeURIComponent(cfg.shareFunction||'share')}`,{
   method:'POST',headers:{apikey:PUB,'Content-Type':'application/json'},body:JSON.stringify({action:'consume',token,email,code}),cache:'no-store'});
  if(!res.ok){let d;try{d=await res.json()}catch{}throw responseError(d,res.status)}
  const cd=res.headers.get('Content-Disposition')||'';const match=cd.match(/filename\*=UTF-8''([^;]+)/i);
  let name='arquivo-compartilhado';if(match)try{name=decodeURIComponent(match[1])}catch{}
  saveBlob(await res.blob(),name);$('sharedCode').value='';alertMsg('Download autorizado.');
 }finally{busy(false)}}
function closeSidebar(){const sidebar=$('sidebar');sidebar?.classList.remove('open');document.body.classList.remove('nav-open');const scrim=$('navScrim');if(scrim)scrim.hidden=true}
function toggleSidebar(){const open=!$('sidebar')?.classList.contains('open');if(open){$('sidebar')?.classList.add('open');document.body.classList.add('nav-open');if($('navScrim'))$('navScrim').hidden=false}else closeSidebar()}
function bootstrap(){setText('setupNotice',READY?'Entre com uma conta previamente habilitada ou aceite um convite.':'O acesso está temporariamente indisponível. Tente novamente em alguns minutos ou fale com o suporte.');
 const share=location.hash.startsWith('#share=');$('loginCard').hidden=share;$('shareCard').hidden=!share;
 $('loginForm').addEventListener('submit',safe(login));$('googleLoginButton').addEventListener('click',safe(loginGoogle));$('forgotPasswordButton').addEventListener('click',safe(requestPasswordRecovery));$('passwordUpdateForm').addEventListener('submit',safe(saveRecoveredPassword));$('cancelPasswordUpdate').addEventListener('click',safe(cancelPasswordUpdate));$('confirmInviteButton').addEventListener('click',safe(confirmInvite));$('cancelInviteConfirm').addEventListener('click',()=>hideInviteConfirm());$('logout').addEventListener('click',safe(async()=>{if(S.session)try{await req('/auth/v1/logout',{method:'POST'})}catch{}clearSession();$('shell').hidden=true;$('authScreen').hidden=false;$('loginPass').value=''}));
 $('requestSharedOtp').addEventListener('click',safe(requestSharedOtp));$('resendSharedOtp').addEventListener('click',safe(requestSharedOtp));$('downloadShared').addEventListener('click',safe(downloadShared));$('sharedCode').addEventListener('keydown',e=>{if(e.key==='Enter')safe(downloadShared)()});$('leaveShare').addEventListener('click',()=>{history.replaceState(null,'',location.pathname);clearInterval(shareResendTimer);$('sharedEmail').value='';$('sharedCode').value='';$('shareOtpStep').hidden=true;$('shareCard').hidden=true;$('loginCard').hidden=false});
 $('mobileNav').addEventListener('click',toggleSidebar);$('navScrim')?.addEventListener('click',closeSidebar);
 $('workspaceSelect').addEventListener('change',safe(async e=>{S.workspace=S.workspaces.find(w=>w.id===e.target.value)||null;S.folder=null;S.cleanReport=null;await loadScope();await refreshView();await renderMiniAudit()}));
 $('newWorkspace').addEventListener('click',safe(createWorkspace));
 document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',safe(async()=>setView(b.dataset.view))));
 $('newFolder').addEventListener('click',safe(createFolder));$('upload').addEventListener('click',()=>$('fileInput').click());$('heroUpload').addEventListener('click',()=>$('fileInput').click());
 $('fileInput').addEventListener('change',safe(async e=>{await uploadFiles(e.target.files);e.target.value=''}));
 $('search').addEventListener('input',()=>{if(['overview','files','trash'].includes(S.view))refreshView()});$('refresh').addEventListener('click',safe(reload));
 $('closeDialog').addEventListener('click',()=>$('dialog').close());$('dialog').addEventListener('click',e=>{if(e.target===$('dialog'))$('dialog').close()});
 $('termsButton').addEventListener('click',()=>legal('terms'));$('privacyButton').addEventListener('click',()=>legal('privacy'));$('privacyNav').addEventListener('click',()=>legal('privacy'));
 if(!share){const hashParams=new URLSearchParams(location.hash.startsWith('#')?location.hash.slice(1):location.hash);const returned=new URLSearchParams(location.search);const callback=returned.has('code')||returned.has('error')||returned.has('error_description');const inviteToken=returned.get('invite_token')||sessionStorage.getItem(INVITE_TOKEN_KEY)||'';if(/^[A-Za-z0-9._~-]{20,512}$/.test(inviteToken)){showInviteConfirm(inviteToken)}else if(hashParams.get('type')==='invite')safe(finishInviteCallback)();else if(hashParams.get('error')||hashParams.get('error_code')||hashParams.get('error_description')){const msg='O link de convite está inválido, expirou ou já foi usado. Peça ao administrador para reenviar o convite e abra o link mais recente. Se o seu e-mail já foi confirmado, use “Esqueci minha senha” para criar a senha.';setText('setupNotice',msg);alertMsg(msg,'error');history.replaceState({},document.title,location.pathname+location.search);resume()}else if(callback&&storedRecoveryVerifier())safe(finishPasswordRecovery)();else if(callback)safe(finishGoogleCallback)();else resume()}if('serviceWorker'in navigator&&location.protocol==='https:'){const hadController=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController&&!sessionStorage.getItem('dc5_sw_reloaded')){sessionStorage.setItem('dc5_sw_reloaded','1');location.reload();}});navigator.serviceWorker.register('./sw.js').then(r=>r.update()).catch(()=>{});}
}
bootstrap();
window.DC5_TEST={validName,fmtSize};window.DC6_TEST={isTemporaryName,buildCleanFindings,cleanBytesByKind};
})();
