import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createState,handle} from './mock.mjs';
const settings={role:'organization_manage'};
const call=(state,method,path,body,role=settings.role)=>handle({state,method,path:'/api/v1'+path,body,settings:{role},query:new URLSearchParams()});
test('startup, session and independent reset',async()=>{const s=createState(settings); assert.equal((await call(s,'GET','/auth/me')).body.organization_manage,true); assert.equal((await call(s,'GET','/license/entitlements')).body.status,'active'); assert.equal((await call(s,'GET','/currencies')).body[0].alpha_code,'IDR'); await call(s,'POST','/auth/logout'); assert.equal((await call(s,'GET','/auth/me')).status,401); await call(s,'POST','/auth/login',{}); assert.equal((await call(s,'GET','/auth/me')).status,200); assert.equal((await call(createState(settings),'GET','/auth/me')).status,200)});
test('catalog mutation, reset and read-only rejection',async()=>{const s=createState(settings), path='/master-data/catalog/items'; const before=(await call(s,'GET',path)).body.length; const created=await call(s,'POST',path,{name:'New',kind:'good',sku:'NEW',base_unit:'PORTION',stock_role:'non_inventory',stock_base_unit_code:'PORTION'}); assert.equal(created.status,200); assert.equal((await call(s,'PATCH',path+'/'+created.body.id,{name:'Changed'})).body.name,'Changed'); assert.equal((await call(s,'POST',path+'/'+created.body.id+'/archive',{})).body.status,'archived'); assert.equal((await call(s,'POST',path,{name:'Denied'},'read-only')).status,403); assert.equal((await call(createState(settings),'GET',path)).body.length,before)});
test('modifier assignment and pricing enforce versions',async()=>{const s=createState(settings); const p='/master-data/modifiers/groups/group-1/restaurants/restaurant-1'; assert.equal((await call(s,'PUT',p,{active:false,expected_version:1})).body.version,2); assert.equal((await call(s,'PUT',p,{active:true,expected_version:1})).status,409); const price='/master-data/modifiers/options/option-1/prices/restaurant-1'; assert.equal((await call(s,'PUT',price,{price_minor:0,expected_version:1})).body.price_minor,0); assert.equal(await call(s,'GET','/unknown'),undefined)});
test('datasets deterministic, selected restaurant and license modes',async()=>{
 for(const [dataset,count] of [['empty',0],['minimal',1],['large',100],['stress',1000],['edge',4]]) {const config={role:'organization_manage',dataset,restaurant:'restaurant-2'}; const a=createState(config), b=createState(config); assert.deepEqual(a,b); assert.equal(a.collections['/master-data/catalog/items'].length,count); const restaurants=await handle({method:'GET',path:'/api/v1/restaurants',settings:config,state:a}); assert.equal(restaurants.body.length,3); assert.equal(restaurants.body[0].id,'restaurant-2');}
 for(const [entitlement,allowed] of [['limited',['cloud-subscription']],['none',[]]]) {const s=createState({entitlement}); const result=await handle({method:'GET',path:'/api/v1/license/capabilities',settings:{entitlement},state:s}); assert.deepEqual(result.body.allowed,allowed);}
});
test('menu update and restaurant scoping',async()=>{const s=createState({dataset:'minimal'});const p='/master-data/menu/items';const q=new URLSearchParams({restaurant_id:'restaurant-2'});assert.equal((await handle({method:'GET',path:'/api/v1'+p,settings,state:s,query:q})).body[0].restaurant_id,'restaurant-2');const row=(await call(s,'PATCH',p+'/menu-1',{price:0})).body;assert.equal(row.price,0);assert.equal((await call(s,'GET',p)).body.find(x=>x.id==='menu-1').price,0)});
test('bulk menu update applies and rejects unknown catalog without partial writes',async()=>{const s=createState({dataset:'large'}),p='/master-data/menu/items/bulk-change';const good={restaurant_id:'restaurant-1',availability_json:'{}',changes:[{catalog_item_id:'item-1',price:100,status:'published'},{catalog_item_id:'item-2',price:200,status:'published'}]};assert.equal((await call(s,'POST',p,good)).body.length,2);const before=structuredClone(s.collections);assert.equal((await call(s,'POST',p,{...good,changes:[good.changes[0],{...good.changes[1],catalog_item_id:'missing'}]})).status,400);assert.deepEqual(s.collections,before)});

test('inventory documents paginate and reset',async()=>{const settings={dataset:'large',role:'organization_manage'},state=createState(settings);const get=offset=>handle({method:'GET',path:'/api/v1/inventory/documents/',query:new URLSearchParams({restaurant_id:'restaurant-1',limit:'50',offset:String(offset)}),settings,state});const first=(await get(0)).body,second=(await get(50)).body;assert.equal(first.length,50);assert.equal(second.length,50);assert.equal((await get(100)).body.length,0);assert.notEqual(first[0].id,second[0].id);assert.deepEqual(createState(settings).documents,state.documents)});

test('catalog-10k opens the original catalog with 10,000 deterministic items',async()=>{
 const config={dataset:'catalog-10k',role:'organization_manage'};
 const a=createState(config),b=createState(config);
 assert.equal(a.collections['/master-data/catalog/items'].length,10000);
 assert.deepEqual(a.collections['/master-data/catalog/items'],b.collections['/master-data/catalog/items']);
 const items=(await handle({state:a,method:'GET',path:'/api/v1/master-data/catalog/items',settings:config})).body;
 assert.equal(items.length,10000);
 assert.equal(new Set(items.map(item=>item.id)).size,10000);
 assert.equal(new Set(items.map(item=>item.sku)).size,10000);
});

test('inventory-xl spreads documents and keeps matches beyond the first page',async()=>{
 const settings={dataset:'inventory-xl',role:'organization_manage'},state=createState(settings);
 const get=params=>handle({method:'GET',path:'/api/v1/inventory/documents/',query:new URLSearchParams({restaurant_id:'restaurant-1',limit:'50',...params}),settings,state});
 const all=(await get({limit:'500'})).body;
 assert.equal(all.length,140);
 // Varied types, statuses and warehouses make the server-side filters meaningful.
 assert.ok(new Set(all.map(d=>d.type)).size>=3);
 assert.ok(all.some(d=>d.status==='posted')&&all.some(d=>d.status==='unposted'));
 assert.ok(new Set(all.map(d=>d.warehouse_id)).size===3);
 // The warehouse filter is honoured on the server (not only on the loaded page).
 const cold=(await get({limit:'500',warehouse_id:'warehouse-2'})).body;
 assert.ok(cold.length>0&&cold.every(d=>d.warehouse_id==='warehouse-2'));
 // Header-only matches live on later pages: INV-096 (supplier) and INV-121 (external number).
 const supplier=all.find(d=>d.supplier_name_snapshot==='Fjord Imports');
 assert.equal(supplier.id,'document-096');
 assert.equal(all.findIndex(d=>d.id===supplier.id)>=50,true);
 assert.ok(all.find(d=>d.external_number==='INV-121-LATE').id==='document-121');
 // Documents carry real item lines via the detail endpoint, and the stock ledger loads (no 501).
 const detail=id=>handle({state,method:'GET',path:'/api/v1/inventory/documents/'+id,query:new URLSearchParams({restaurant_id:'restaurant-1'}),settings});
 const ledger=id=>handle({state,method:'GET',path:'/api/v1/inventory/stock-ledger',query:new URLSearchParams({restaurant_id:'restaurant-1',stock_document_id:id,limit:'200'}),settings});
 const d073=await detail('document-073');
 assert.equal(d073.status,200);
 assert.ok(Array.isArray(d073.body.lines)&&d073.body.lines.length>=2);
 assert.ok(d073.body.lines.every(l=>l.document_id==='document-073'&&typeof l.catalog_item_id==='string'));
 assert.equal((await ledger('document-073')).status,200);
 assert.ok(Array.isArray((await ledger('document-073')).body));
 // The catalog resolves inv-item-saffron to the characteristic position name "Saffron threads".
 const catalog=(await handle({state,method:'GET',path:'/api/v1/master-data/catalog/items',query:new URLSearchParams({restaurant_id:'restaurant-1'}),settings})).body;
 assert.equal(catalog.find(i=>i.id==='inv-item-saffron')?.name,'Saffron threads');
 // "Saffron threads" appears only in the lines of two later-page documents (document-073, document-118) and in no header.
 const hasSaffronLine=body=>body.lines.some(l=>l.catalog_item_id==='inv-item-saffron');
 assert.equal(hasSaffronLine(d073.body),true);
 assert.equal(hasSaffronLine((await detail('document-118')).body),true);
 assert.equal(hasSaffronLine((await detail('document-055')).body),false);
 assert.equal(all.every(d=>!JSON.stringify(d).toLowerCase().includes('saffron')),true);
 // Detail for a document from page 1 still opens; the two saffron documents are both beyond page 1.
 assert.ok(all.findIndex(d=>d.id==='document-073')>=50&&all.findIndex(d=>d.id==='document-118')>=100);
 // Pagination is purely offset/limit over the whole set.
 const first=(await get({offset:'0'})).body,second=(await get({offset:'50'})).body;
 assert.equal(first.length,50);assert.equal(second.length,50);
 assert.notEqual(first[0].id,second[0].id);
 assert.deepEqual(createState(settings).documents,state.documents);
});

test('floor plans provide unplaced tables and atomically save layouts',async()=>{
 const settings={dataset:'floor-plan',role:'organization_manage'},state=createState(settings);
 const get=path=>handle({state,method:'GET',path:'/api/v1'+path,query:new URLSearchParams({restaurant_id:'restaurant-1'}),settings});
 const plans=(await get('/master-data/floor/floor-plans')).body, sections=(await get('/master-data/restaurant-sections')).body, tables=(await get('/master-data/floor/tables')).body;
 assert.equal(plans.length,6); assert.ok(plans.every(plan=>plan.section_ids.every(id=>sections.some(section=>section.id===id&&section.floor_plan_id===plan.id))));
 const unplaced=tables.filter(table=>table.floor_plan_id===plans[0].id&&table.layout===null); assert.ok(unplaced.length>=2);
 const layout={x_percent:'20',y_percent:'20',width_percent:'15',height_percent:'10',shape:'rectangle',rotation_degrees:90};
 const save=changes=>handle({state,method:'PATCH',path:'/api/v1/master-data/floor/tables/layouts',body:{restaurant_id:'restaurant-1',tables:changes},settings});
 const first={id:unplaced[0].id,...layout,expected_version:unplaced[0].cloud_version};
 assert.equal((await save([{...first,rotation_degrees:400}])).status,400);
 const changed=await save([first]); assert.deepEqual(changed.body[0].layout,layout); assert.equal(changed.body[0].cloud_version,2);
 assert.deepEqual((await get('/master-data/floor/tables')).body.find(t=>t.id===first.id).layout,layout);
 const second={id:unplaced[1].id,...layout,expected_version:unplaced[1].cloud_version};
 assert.equal((await save([first,second])).status,409); assert.equal((await get('/master-data/floor/tables')).body.find(t=>t.id===second.id).layout,null);
 assert.equal(createState(settings).collections['/master-data/floor/tables'][0].layout,null);
});
