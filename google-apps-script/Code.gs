/** Pizza Deprizza: private Drive storage, called only by the Vercel server.
 * Run initializeStorage once, then deploy as a Web app (execute as owner).
 * Never paste credentials into this file. See docs/GOOGLE_DRIVE_SETUP.md.
 */
function initializeStorage() {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('DRIVE_FOLDER_ID')) {
    var folder = DriveApp.createFolder('Pizza Deprizza - Dashboard');
    props.setProperty('DRIVE_FOLDER_ID', folder.getId());
  }
  if (!props.getProperty('STORAGE_SECRET')) {
    props.setProperty('STORAGE_SECRET', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  }
  var root = DriveApp.getFolderById(props.getProperty('DRIVE_FOLDER_ID'));
  Logger.log('Carpeta privada: ' + root.getUrl());
  Logger.log('Configuración lista. Copia STORAGE_SECRET desde Configuración del proyecto > Propiedades de la secuencia de comandos.');
}

function doGet() {
  return json_({ok:true,service:'pizza-deprizza-drive',message:'Servicio disponible. Las operaciones requieren solicitudes firmadas del dashboard.'});
}

function doPost(e) {
  var lock;
  try {
    var raw = e && e.postData && e.postData.contents;
    if (!raw || raw.length > 3000000) fail_(400, 'Solicitud vacía o demasiado grande.');
    var envelope;
    try { envelope = JSON.parse(raw); } catch (ignore) { fail_(400, 'JSON no válido.'); }
    authenticate_(envelope);
    var request;
    try { request = JSON.parse(envelope.payload); } catch (ignore) { fail_(400, 'Contenido no válido.'); }
    if (!request || !/^[a-zA-Z0-9:_-]{1,80}$/.test(request.namespace || '')) fail_(400, 'Espacio de trabajo no válido.');
    if (['load','save','uploadImage','loadImage','loginLimit','health'].indexOf(request.action) === -1) fail_(400, 'Operación no válida.');
    lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) fail_(503, 'Almacenamiento ocupado. Intenta de nuevo en unos segundos.');
    var rootId = PropertiesService.getScriptProperties().getProperty('DRIVE_FOLDER_ID');
    if (!rootId) fail_(503, 'Ejecuta initializeStorage en Apps Script.');
    var root = DriveApp.getFolderById(rootId);
    if (request.action === 'health') return json_({ok:true});
    var workspace = folder_(root, 'datos-' + hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, request.namespace, Utilities.Charset.UTF_8)).slice(0,16), true);
    if (request.action === 'loginLimit') return json_({ok:true,allowed:loginLimit_(workspace,request.id)});
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(request.month || '')) fail_(400, 'Periodo no válido.');
    var create = request.action === 'save' || request.action === 'uploadImage';
    var period = folder_(workspace, request.month, create);
    if (request.action === 'load') return json_({ok:true,document:readDocument_(period)});
    if (request.action === 'save') return json_({ok:true,document:saveDocument_(period,request.month,request.document)});
    if (request.action === 'uploadImage') return json_({ok:true,id:uploadImage_(period,request)});
    if (request.action === 'loadImage') return json_(Object.assign({ok:true},loadImage_(period,request.id)));
  } catch (error) {
    return json_({ok:false,status:error.status || 503,error:error.status ? error.message : 'No se pudo acceder a Drive. Revisa permisos, espacio disponible y cuotas de Apps Script.'});
  } finally {
    if (lock && lock.hasLock()) lock.releaseLock();
  }
}

function authenticate_(envelope) {
  var secret = PropertiesService.getScriptProperties().getProperty('STORAGE_SECRET');
  if (!secret || secret.length < 32) fail_(503, 'Configura STORAGE_SECRET o ejecuta initializeStorage.');
  if (!envelope || typeof envelope.payload !== 'string' || !Number.isFinite(envelope.timestamp) || Math.abs(Date.now()-envelope.timestamp)>120000 || !/^[a-f0-9]{64}$/.test(envelope.signature || '')) fail_(403, 'Solicitud no autorizada.');
  var signature=hex_(Utilities.computeHmacSha256Signature(String(envelope.timestamp)+'\n'+envelope.payload,secret,Utilities.Charset.UTF_8));
  var mismatch=0;
  for(var i=0;i<signature.length;i++) mismatch |= signature.charCodeAt(i)^envelope.signature.charCodeAt(i);
  if(mismatch) fail_(403, 'La clave de conexión de Vercel no coincide con Apps Script.');
}
function json_(value) {return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);}
function fail_(status,message) {var error=new Error(message);error.status=status;throw error;}
function hex_(bytes) {return bytes.map(function(b){return ('0'+((b+256)%256).toString(16)).slice(-2);}).join('');}
function folder_(parent,name,create) {
  if(!parent)return null;
  var folders=parent.getFoldersByName(name);
  return folders.hasNext()?folders.next():create?parent.createFolder(name):null;
}
function file_(folder,name) {if(!folder)return null;var files=folder.getFilesByName(name);return files.hasNext()?files.next():null;}
function readDocument_(period) {
  var file=file_(period,'hallazgos.json');
  return file?JSON.parse(file.getBlob().getDataAsString('UTF-8')):{version:0,groups:{},recommendations:[]};
}
function validateDocument_(document,month,period) {
  if(!document || !Number.isInteger(document.version) || document.version<0 || !document.groups || Array.isArray(document.groups) || !Array.isArray(document.recommendations) || JSON.stringify(document).length>2500000) fail_(400,'Documento no válido.');
  var groups=Object.keys(document.groups);
  if(groups.length>120)fail_(400,'Máximo 120 puntos de hallazgos.');
  var blocks=document.recommendations.slice();
  if(blocks.length>50)fail_(400,'Máximo 50 bloques por sección.');
  groups.forEach(function(id){
    var group=document.groups[id];
    if(!/^[a-zA-Z0-9/_:.-]{1,240}$/.test(id)||id.indexOf('..')!==-1||['__proto__','constructor','prototype'].indexOf(id)!==-1||!group||typeof group.label!=='string'||group.label.length>150||!Array.isArray(group.blocks)||group.blocks.length>50)fail_(400,'Punto no válido.');
    blocks=blocks.concat(group.blocks);
  });
  var images=folder_(period,'imagenes',false),verified={};
  blocks.forEach(function(block){
    if(!block||['paragraph','h2','h3','bullet','number','image'].indexOf(block.type)===-1||typeof block.text!=='string'||block.text.length>20000)fail_(400,'Bloque no válido.');
    if(block.type==='image') {
      var match=/^\/api\?action=image&month=(\d{4}-(?:0[1-9]|1[0-2]))&id=([a-f0-9]{64})$/.exec(block.src||'');
      if(!match||match[1]!==month)fail_(400,'Imagen fuera de su periodo.');
      if(!verified[match[2]]&&!file_(images,match[2]))fail_(400,'La imagen todavía no se ha subido.');
      verified[match[2]]=true;
    }
  });
}
function saveDocument_(period,month,document) {
  var current=readDocument_(period);
  if(!document||document.version!==current.version)fail_(409,'Otro asesor guardó cambios en este periodo. Recarga antes de editar.');
  validateDocument_(document,month,period);
  var next={version:document.version+1,groups:document.groups,recommendations:document.recommendations,updatedAt:new Date().toISOString()};
  var file=file_(period,'hallazgos.json'),body=JSON.stringify(next);
  if(file)file.setContent(body);else period.createFile('hallazgos.json',body,MimeType.PLAIN_TEXT);
  return next;
}
function uploadImage_(period,request) {
  if(!/^[a-f0-9]{64}$/.test(request.id||'')||['image/png','image/jpeg','image/webp'].indexOf(request.mime)===-1||typeof request.base64!=='string'||request.base64.length>2666668||!/^[a-zA-Z0-9+/]+={0,2}$/.test(request.base64))fail_(400,'Imagen no válida.');
  var bytes=Utilities.base64Decode(request.base64);
  if(bytes.length>2000000||hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,bytes))!==request.id)fail_(400,'La imagen supera 2 MB o no coincide con su identificador.');
  var images=folder_(period,'imagenes',true);
  if(!file_(images,request.id))images.createFile(Utilities.newBlob(bytes,request.mime,request.id));
  return request.id;
}
function loadImage_(period,id) {
  if(!/^[a-f0-9]{64}$/.test(id||''))fail_(400,'Identificador no válido.');
  var file=file_(folder_(period,'imagenes',false),id);
  if(!file)fail_(404,'Imagen no encontrada.');
  var blob=file.getBlob(),mime=blob.getContentType(),bytes=blob.getBytes();
  if(['image/png','image/jpeg','image/webp'].indexOf(mime)===-1||bytes.length>2000000)fail_(400,'Formato no válido.');
  return {mime:mime,base64:Utilities.base64Encode(bytes)};
}
function loginLimit_(workspace,id) {
  if(!/^[a-f0-9]{24}$/.test(id||''))fail_(400,'Identificador no válido.');
  var file=file_(workspace,'intentos-acceso.json');
  var data=file?JSON.parse(file.getBlob().getDataAsString('UTF-8')):{},now=Date.now();
  Object.keys(data).forEach(function(key){if(data[key].until<=now)delete data[key];});
  if(!data[id]) {
    if(Object.keys(data).length>=2000)return false;
    data[id]={count:0,until:now+900000};
  }
  data[id].count++;
  var body=JSON.stringify(data);
  if(file)file.setContent(body);else workspace.createFile('intentos-acceso.json',body,MimeType.PLAIN_TEXT);
  return data[id].count<=10;
}
