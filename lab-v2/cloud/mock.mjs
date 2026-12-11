// Local synthetic fixtures only. Do not mount this handler in production.
const prefix='/api/v1', now='2026-10-30T12:00:00Z';
const base={status:'published',cloud_version:1,created_at:now,updated_at:now};
const restaurant={...base,status:'active',id:'restaurant-1',name:'Demo Restaurant',timezone:'Asia/Makassar',currency:'IDR',legal_entity_ids:[],legal_entities_revision:1,business_day_mode:'standard',business_day_boundary_local_time:'05:00'};
const restaurants=[restaurant,{...restaurant,id:'restaurant-2',name:'Demo Bistro'},{...restaurant,id:'restaurant-3',name:'Demo Beach'}];
const currency={currency_code:360,alpha_code:'IDR',display_name:'Indonesian rupiah',symbol:'Rp',minor_unit_digits:0,locale:'id-ID',curr_basic_name:'rupiah',curr_add_name:'',show_add:false,show_currency_basic_name:true,active:true,version:1,created_at:now,updated_at:now};
const paths={
 '/master-data/catalog/items':[{...base,id:'item-1',kind:'dish',folder_id:'folder-1',name:'Nasi Goreng',sku:'NASI-01',base_unit:'PORTION',stock_role:'non_inventory',stock_base_unit_code:'PORTION'}],
 '/master-data/catalog/folders':[{...base,id:'folder-1',parent_id:'',name:'Food',sort_order:0}],
 '/master-data/catalog/folder-parameters':[],
 '/master-data/catalog/tags':[{...base,id:'tag-1',name:'Popular',code:'POPULAR'}],
 '/master-data/catalog/analytics-categories':[{...base,id:'analytics-1',name:'Food',code:'FOOD'}],
 '/master-data/catalog/item-tags':[{catalog_item_id:'item-1',tag_id:'tag-1',cloud_version:1,created_at:now}],
 '/master-data/modifiers/groups':[{...base,id:'group-1',name:'Extras',required:false,min_count:0,max_count:3}],
 '/master-data/modifiers/options':[{...base,id:'option-1',modifier_group_id:'group-1',name:'Egg'}],
 '/master-data/modifiers/bindings':[{...base,id:'binding-1',restaurant_id:'restaurant-1',modifier_group_id:'group-1',target_type:'catalog_item',target_id:'item-1',sort_order:0}],
 '/master-data/modifiers/assignments':[{id:'assignment-1',modifier_group_id:'group-1',restaurant_id:'restaurant-1',active:true,version:1,created_at:now,updated_at:now}],
 '/master-data/modifiers/option-prices':[{id:'price-1',modifier_option_id:'option-1',restaurant_id:'restaurant-1',price_minor:5000,currency:'IDR',version:1,created_at:now,updated_at:now}],
 '/master-data/menu/categories':[{...base,id:'category-1',restaurant_id:'restaurant-1',name:'Food',sort_order:0}],
 '/master-data/menu/items':[{...base,id:'menu-1',restaurant_id:'restaurant-1',catalog_item_id:'item-1',category_id:'category-1',name:'Nasi Goreng',price:45000,currency:'IDR',availability_json:'{}'}],
 '/measurement-units':[{code:'PORTION',dimension:'portion',canonical_unit_code:'PORTION',is_multiple:false,precision_digits:3,display_name:'portion',active:true,is_system:true,version:1,created_at:now,updated_at:now}], '/numerators/config':[], '/master-data/pricing/tax-profiles':[], '/master-data/pricing/tax-profile-assignments':[], '/master-data/recipes/versions':[], '/master-data/sales-points':[], '/master-data/employees':[], '/master-data/roles':[]
};
const emptyReads = new Set([
 '/manager/stop-list-updates', '/master-data/inventory/stop-list', '/master-data/pricing/policies',
 '/master-data/pricing/tax-rules', '/inventory/recalculation-jobs',
 '/master-data/warehouses', '/master-data/recipes/feed',
 '/master-data/suppliers', '/receipt-templates', '/devices/unassigned',
]);
export function createState(settings={}) {
 const collections=structuredClone(paths), dataset=settings.dataset||'minimal';
 for(let n=2;n<=3;n++) for(const [path,id] of [['/master-data/menu/categories','category'],['/master-data/menu/items','menu'],['/master-data/modifiers/bindings','binding'],['/master-data/modifiers/assignments','assignment'],['/master-data/modifiers/option-prices','price']]) {
  const source=collections[path][0]; collections[path].push({...source,id:`${id}-${n}`,restaurant_id:`restaurant-${n}`,...(id==='menu'?{category_id:`category-${n}`}:{})});
 }
 if(dataset==='empty') for(const key of Object.keys(collections)) if(key.startsWith('/master-data/catalog/')||key.startsWith('/master-data/modifiers/')||key.startsWith('/master-data/menu/')) collections[key]=[];
 const count=({large:100,stress:1000,edge:4,'catalog-10k':10000})[dataset]||1, items=collections['/master-data/catalog/items'];
 for(let n=2;n<=count;n++) items.push({...items[0],id:`item-${n}`,name:dataset==='edge'?['','Crème brûlée 🍮','Free item — 零','Very long '+ 'catalog name '.repeat(12)][n-1]:`Demo item ${String(n).padStart(4,'0')}`,sku:`LAB-${n}`,status:dataset==='edge'&&n===3?'draft':dataset==='edge'&&n===4?'archived':'published'});
 if(dataset==='large'||dataset==='stress') {
  const options=collections['/master-data/modifiers/options'];
  for(let n=2;n<=100;n++) options.push({...options[0],id:`option-${n}`,name:`Option ${String(n).padStart(3,'0')}`});
 }
 if(dataset==='edge'){collections['/master-data/modifiers/option-prices'][0].price_minor=0; collections['/master-data/menu/items'][0].price=0;}
 if(dataset==='inventory-xl') {
  // Synthetic inventory catalog so an opened document resolves its line item names via
  // catalogItemName(). 'Saffron threads' is the only position planted exclusively in the
  // lines of documents beyond the first page (see SAFFRON_DOCS / inventoryLines below).
  const good=(k,name)=>({...base,id:`inv-item-${k}`,kind:'good',folder_id:'folder-1',name,sku:`INV-GOOD-${k}`,base_unit:'KG',stock_role:'stock_leaf',stock_base_unit_code:'KG'});
  ['Wheat flour','Tomato paste','Sunflower oil','Jasmine rice','Mozzarella cheese','Chicken breast','Basil leaves','Olive oil','Sea salt','Black pepper','Parmesan wheel'].forEach((name,idx)=>items.push(good(String(idx+1).padStart(2,'0'),name)));
  items.push(good('saffron','Saffron threads'));
 }
 collections['/master-data/floor/floor-plans']=[];
 collections['/master-data/restaurant-sections']=[];
 collections['/master-data/floor/tables']=[];
 // Several warehouses so the server-side warehouse filter has real options; the
 // inventory-xl documents below are spread across them (see the documents builder).
 if(dataset==='inventory-xl') collections['/master-data/warehouses']=[
  {id:'warehouse-1',restaurant_id:'restaurant-1',name:'Main store',is_default:true,is_active:true,created_at:now,updated_at:now},
  {id:'warehouse-2',restaurant_id:'restaurant-1',name:'Cold room',is_default:false,is_active:true,created_at:now,updated_at:now},
  {id:'warehouse-3',restaurant_id:'restaurant-1',name:'Bar store',is_default:false,is_active:true,created_at:now,updated_at:now},
 ];
 if(dataset==='floor-plan') {
  for(let n=1;n<=6;n++) {
   const plan=`floor-${n}`, section=`section-${n}`;
   collections['/master-data/floor/floor-plans'].push({...base,id:plan,restaurant_id:'restaurant-1',name:`Hall ${n}`,section_ids:[section]});
   collections['/master-data/restaurant-sections'].push({id:section,restaurant_id:'restaurant-1',name:`Section ${n}`,mode:'hall_section',floor_plan_id:plan,is_default:n===1,is_active:true,version:1,created_at:now,updated_at:now});
   for(let i=1;i<=3;i++) collections['/master-data/floor/tables'].push({...base,id:`table-${n}-${i}`,restaurant_id:'restaurant-1',floor_plan_id:plan,section_id:section,name:`Table ${n}-${i}`,seats:4,layout:null});
  }
 }
 // 'large' keeps 100 plain purchase documents (back-compat for existing launches/tests).
 // 'inventory-xl' spreads 140 documents across types, statuses and warehouses, with a few
 // deliberate matches placed beyond the first page so the loaded-page-only search is observable.
 const plainDoc=i=>({id:`document-${String(i+1).padStart(3,'0')}`,restaurant_id:'restaurant-1',warehouse_id:'warehouse-1',type:'PURCHASE',status:'unposted',origin:'cloud',is_system_approval:false,business_date_local:'2026-10-30',occurred_at:now,created_at:now,updated_at:now,current_revision_number:1,external_number:`INV-${String(i+1).padStart(3,'0')}`});
 const xlDoc=i=>{
  const n=i+1, pad=String(n).padStart(3,'0');
  const type=['PURCHASE','WASTE','INVENTORY_COUNT','TRANSFER'][i%4];
  const doc={...plainDoc(i),warehouse_id:`warehouse-${1+(i%3)}`,type,status:n%5===0?'posted':'unposted',
   supplier_name_snapshot:type==='PURCHASE'?`Supplier ${1+(i%7)}`:'',reason_text:type==='WASTE'?`Spoilage batch ${pad}`:''};
  // INV-096 carries a distinctive supplier in a HEADER field: the client-side list search
  // (header fields of the loaded page only) finds it on page 2 but never from page 1.
  if(n===96){doc.type='PURCHASE';doc.supplier_name_snapshot='Fjord Imports';}
  if(n===121) doc.external_number='INV-121-LATE';
  return doc;
 };
 const documents=dataset==='large'?Array.from({length:100},(_,i)=>plainDoc(i)):dataset==='inventory-xl'?Array.from({length:140},(_,i)=>xlDoc(i)):[];
 return {authenticated:true,sequence:0,collections,documents};
}
const ok=body=>({status:200,body});
const error=(status,code)=>({status,body:{error:{code,message_key:status===403?'errors.forbidden':status===409?'errors.conflict':'errors.notFound'}}});
// Characteristic inventory position. 'Saffron threads' (inv-item-saffron) sits ONLY in the
// lines of these two documents — INV-073 is on page 2 (offset 50) and INV-118 on page 3
// (offset 100). Nothing in either document's header mentions saffron, so the header-only list
// search never surfaces it; it is visible only once a later-page document is opened.
const SAFFRON_DOCS=new Set([73,118]);
const invCatalogIds=Array.from({length:11},(_,i)=>`inv-item-${String(i+1).padStart(2,'0')}`);
// inventoryLines builds deterministic lines for an inventory document per inventoryDocumentDetailSchema.
function inventoryLines(doc) {
 const n=Number(doc.id.slice('document-'.length))||0, rev=doc.current_revision_number||1;
 const line=(k,catalogId,qty,unitCost)=>({id:`${doc.id}-line-${k}`,document_id:doc.id,document_revision_number:rev,line_number:k,catalog_item_id:catalogId,entered_quantity:String(qty),entered_unit_code:'KG',unit_cost_minor:unitCost,total_cost_minor:unitCost*qty,currency_code:'IDR',line_kind:'entered',created_at:now});
 const lines=[]; const count=2+(n%3);
 for(let k=1;k<=count;k++) lines.push(line(k,invCatalogIds[(n+k)%invCatalogIds.length],1+((n+k)%5),1000*(1+((n+k)%7))));
 if(SAFFRON_DOCS.has(n)) lines.push(line(lines.length+1,'inv-item-saffron',2,95000));
 return lines;
}
function putVersioned(state,route,body) {
 const match=route.match(/^\/master-data\/modifiers\/(groups|options)\/([^/]+)\/(restaurants|prices)\/([^/]+)$/);
 if(!match || (match[1]==='groups') !== (match[3]==='restaurants')) return undefined;
 const [,kind,id,,restaurantId]=match, assignment=kind==='groups', key=assignment?'modifier_group_id':'modifier_option_id';
 const list=state.collections[assignment?'/master-data/modifiers/assignments':'/master-data/modifiers/option-prices'];
 let row=list.find(x=>x[key]===id&&x.restaurant_id===restaurantId);
 if((row?.version??0)!==body.expected_version) return error(409,'VERSION_CONFLICT');
 if(!row){row={id:`lab-${++state.sequence}`, [key]:id,restaurant_id:restaurantId,version:0,created_at:now}; list.push(row);}
 Object.assign(row,assignment?{active:body.active}:{price_minor:body.price_minor,currency:'IDR'}, {version:row.version+1,updated_at:now});
 return ok({...row});
}
function validLayout(value) {
 const parts=['x_percent','y_percent','width_percent','height_percent'].map(key=>value[key]);
 if(parts.some(part=>typeof part!=='string'||!/^\d{1,3}(\.\d{1,2})?$/.test(part)))return false;
 const [x,y,w,h]=parts.map(Number), angle=value.rotation_degrees;
 if(!['rectangle','circle'].includes(value.shape)||w<=0||h<=0||!Number.isInteger(angle)||angle<0||angle>359||(value.shape==='circle'&&w!==h))return false;
 const radians=angle*Math.PI/180, bw=value.shape==='circle'?w:Math.abs(w*Math.cos(radians))+Math.abs(h*Math.sin(radians)), bh=value.shape==='circle'?h:Math.abs(w*Math.sin(radians))+Math.abs(h*Math.cos(radians));
 return x+w/2-bw/2>=-1e-8&&y+h/2-bh/2>=-1e-8&&x+w/2+bw/2<=100+1e-8&&y+h/2+bh/2<=100+1e-8;
}
export async function handle({method,path,query=new URLSearchParams(),body={},settings={},state}) {
 if(!path.startsWith(prefix+'/')) return undefined;
 const route=path.slice(prefix.length), manage=settings.role==='organization_manage';
 const selected=restaurants.find(x=>x.id===settings.restaurant);
 const entitlement=settings.entitlement; const allowed=entitlement==='none'?[]:entitlement==='limited'?['cloud-subscription']:['cloud-subscription','kitchen-mode','ticket-mode','table-mode'];
 const identity={employee_id:'demo-operator',name:'Demo',login:'demo',role_id:'demo-role',role_name:manage?'Manager':'Read only',restaurant_ids:restaurants.map(x=>x.id),all_restaurants:true,organization_manage:manage,must_change_password:false,is_system_account:false,edge_devices_manage:false};
 if(method==='POST'&&route==='/auth/login'){state.authenticated=true;return ok(identity);}
 if(method==='POST'&&route==='/auth/logout'){state.authenticated=false;return ok(null);}
 if(route==='/auth/me'&&method==='GET') return state.authenticated?ok(identity):error(401,'UNAUTHORIZED');
 if(!state.authenticated) return error(401,'UNAUTHORIZED');
 if(method==='GET') {
  if(route==='/license/capabilities')return ok({scope:{tenant_id:'demo',server_id:'local'},generation:'demo',server_now:now,valid_until:'2099-01-01T00:00:00Z',allowed});
  if(route==='/license/entitlements')return ok({tenant_id:'demo',server_id:'local',version:1,status:'active',entitlements:Object.fromEntries(allowed.map(key=>[key,true])),issued_at:now,expires_at:'2099-01-01T00:00:00Z'});
  if(route==='/restaurants')return ok(selected?[selected,...restaurants.filter(x=>x.id!==selected.id)]:restaurants);
  if(route.startsWith('/restaurants/')) {const match=restaurants.find(x=>route===`/restaurants/${x.id}`); if(match)return ok(match);}
  if(route==='/currencies')return ok([currency]);
  if(route==='/inventory/documents/') { const rows=state.documents.filter(row=>(!query.get('restaurant_id')||row.restaurant_id===query.get('restaurant_id'))&&(!query.get('status')||row.status===query.get('status'))&&(!query.get('type')||row.type===query.get('type'))&&(!query.get('warehouse_id')||row.warehouse_id===query.get('warehouse_id'))); const offset=Number(query.get('offset')||0), limit=Number(query.get('limit')||50); return ok(rows.slice(offset,offset+limit)); }
  // Opening a document loads detail + ledger together (Promise.all); both must answer 200.
  if(route.startsWith('/inventory/documents/')&&route!=='/inventory/documents/') {
   const id=decodeURIComponent(route.slice('/inventory/documents/'.length));
   const header=state.documents.find(row=>row.id===id&&(!query.get('restaurant_id')||row.restaurant_id===query.get('restaurant_id')));
   if(!header) return error(404,'NOT_FOUND');
   return ok({header:structuredClone(header),lines:inventoryLines(header),posting_cycles:[]});
  }
  if(route==='/inventory/stock-ledger') return ok([]);
  if((emptyReads.has(route) && !state.collections[route]?.length) || restaurants.some(row=>route==='/restaurants/'+row.id+'/devices')) return ok([]);
  if(route==='/finance/legal-entities' || route==='/finance/expenses') return ok({items:[]});
  if(route==='/reporting/settlements') return ok({sales:[],settlements:[],pending_compensations_count:0});
  if(route==='/reporting/sales-overview') return ok({
   definition_version:'sales.gross-checks.v1',quality:'accepted_events_snapshot',category_basis:'current_catalog',
   computed_at:now,last_received_at:null,scope:Object.fromEntries(query),totals:[],daily:[],categories:[],
   items:[],total_count:0,next_offset:null,issues:[],
  });
  if(route==='/inventory/calculation-state') return ok({restaurant_id:query.get('restaurant_id')||restaurant.id,
   source_revision:0,active_source_revision:0,status:'ready',updated_at:now});
  if(settings.scenario==='empty' && /^\/master-data\/(?:catalog|menu|modifiers)\//.test(route) && Object.hasOwn(state.collections,route)) return ok([]);
  if(Object.hasOwn(state.collections,route)) return ok(structuredClone(state.collections[route].filter(row=>(!query.get('restaurant_id')||!row.restaurant_id||row.restaurant_id===query.get('restaurant_id'))&&(!query.get('catalog_item_id')||row.catalog_item_id===query.get('catalog_item_id')))));
  return undefined;
 }
 if(method==='PATCH' && route==='/master-data/floor/tables/layouts') {
  if(!manage)return error(403,'FORBIDDEN');
  if(!Array.isArray(body.tables)||body.tables.length===0||new Set(body.tables.map(row=>row.id)).size!==body.tables.length)return error(400,'INVALID_ARGUMENT');
  const list=state.collections['/master-data/floor/tables'];
  const changes=body.tables.map(change=>({change,row:list.find(row=>row.id===change.id&&row.restaurant_id===body.restaurant_id&&row.status!=='archived')}));
  if(changes.some(({change,row})=>!row||row.cloud_version!==change.expected_version))return error(409,'FLOOR_LAYOUT_CONFLICT');
  const fields=['x_percent','y_percent','width_percent','height_percent','shape','rotation_degrees'];
  if(changes.some(({change})=>!validLayout(change)))return error(400,'INVALID_ARGUMENT');
  return ok(changes.map(({change,row})=>{row.layout=Object.fromEntries(fields.map(key=>[key,change[key]]));row.cloud_version++;row.updated_at=now;return structuredClone(row);}));
 }
 if(method==='POST' && /^\/numerators\/[^/]+\/next$/.test(route)) { if(!manage)return error(403,'FORBIDDEN'); return ok({code:`LAB-${++state.sequence}`}); }
 const collection=Object.keys(state.collections).sort((a,b)=>b.length-a.length).find(key=>route===key||route.startsWith(key+'/'));
 if(!collection && !route.startsWith('/master-data/modifiers/'))return undefined;
 if(!manage)return error(403,'FORBIDDEN');
 if(method==='POST' && route==='/master-data/menu/items/bulk-change') {
  const items=state.collections['/master-data/catalog/items'], menu=state.collections['/master-data/menu/items'];
  if(!restaurants.some(x=>x.id===body.restaurant_id)||!Array.isArray(body.changes)||body.changes.some(x=>!items.some(item=>item.id===x.catalog_item_id)||typeof x.price!=='number'||!['draft','published'].includes(x.status)))return error(400,'INVALID_ARGUMENT');
  const result=body.changes.map(change=>{let row=menu.find(x=>x.restaurant_id===body.restaurant_id&&x.catalog_item_id===change.catalog_item_id); if(!row){row={...base,id:`lab-${++state.sequence}`,restaurant_id:body.restaurant_id,catalog_item_id:change.catalog_item_id,name:items.find(x=>x.id===change.catalog_item_id).name,currency:'IDR'};menu.push(row);} Object.assign(row,{price:change.price,status:change.status,availability_json:body.availability_json,cloud_version:row.cloud_version+1,updated_at:now});return {...row};}); return ok(result);
 }
 if(method==='PUT')return putVersioned(state,route,body);
 if(!collection)return undefined;
 const list=state.collections[collection], suffix=route.slice(collection.length).split('/').filter(Boolean);
 if(method==='POST'&&suffix.length===0){const defaults=collection==='/master-data/menu/items'?{currency:'IDR',availability_json:'{}'}:collection==='/master-data/menu/categories'?{sort_order:0}:collection==='/measurement-units'?{active:true,is_system:false,version:1}:{}; const row={...base,...defaults,...body,id:body.id||`lab-${++state.sequence}`};list.push(row);return ok({...row});}
 const row=list.find(x=>x.id===decodeURIComponent(suffix[0]||''));
 if(!row)return error(404,'NOT_FOUND');
 if(method==='PATCH'&&suffix.length===1){Object.assign(row,body,{cloud_version:(row.cloud_version||0)+1,updated_at:now});return ok({...row});}
 if(method==='POST'&&suffix.length===2&&suffix[1]==='archive'){Object.assign(row,{status:'archived',archived_at:now,cloud_version:(row.cloud_version||0)+1,updated_at:now});return ok({...row});}
 return undefined;
}
