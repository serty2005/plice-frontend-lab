// Synthetic checks shared by every dashboard report; values are in IDR minor units.
const checks = [1,2,3].flatMap(restaurant => ['2026-10-28','2026-10-29','2026-10-30'].flatMap(date => [0,1].map(index => ({
 restaurant_id:`restaurant-${restaurant}`,sales_point_id:`point-${restaurant}`,date,index,
 amount:(index===0?45000:25000)*restaurant,category:index===0?'Food':'Drinks',item:index===0?'Nasi Goreng':'Iced tea',hour:index===0?'12:00':'18:00',
 id:`check-${restaurant}-${date}-${index}`,
}))));
const money = gross => ({currency_code:'IDR',currency_minor_unit_digits:0,gross_minor:String(gross)});
const sum = rows => rows.reduce((total,row)=>total+row.amount,0);
const page = (rows,query) => { const offset=Math.max(0,Number(query.get('offset'))||0), limit=Math.max(0,Number(query.get('limit'))||50); return rows.slice(offset,offset+limit); };
export function dashboardReport(route,query) {
 const paths=['/reporting/sales-overview','/reporting/sales-breakdown/categories','/reporting/sales-breakdown/items','/reporting/sales-hourly','/reporting/cash-session-summary','/reporting/settlements','/reporting/provider-commissions'];
 if(!paths.includes(route))return undefined;
 const ignorePoint=route==='/reporting/settlements'||route==='/reporting/provider-commissions';
 const rows=checks.filter(row=>row.restaurant_id===query.get('restaurant_id')&&(!query.get('business_date_from')||row.date>=query.get('business_date_from'))&&(!query.get('business_date_to')||row.date<=query.get('business_date_to'))&&(ignorePoint||!query.get('sales_point_id')||row.sales_point_id===query.get('sales_point_id'))&&(route!=='/reporting/sales-overview'||!query.get('currency_code')||query.get('currency_code')==='IDR'));
 const total=sum(rows), group=key=>[...new Set(rows.map(row=>row[key]))].map(value=>({value,rows:rows.filter(row=>row[key]===value)}));
 const share=amount=>total?Math.round(amount*10000/total):0;
 if(route==='/reporting/sales-overview') {
  const offset=Math.max(0,Number(query.get('offset'))||0), limit=Math.max(0,Number(query.get('limit'))||50);
  const detail=page(rows,query).map(row=>({...money(row.amount),check_id:row.id,event_id:`event-${row.id}`,restaurant_id:row.restaurant_id,sales_point_id:row.sales_point_id,business_date_local:row.date,created_at:`${row.date}T12:00:00Z`}));
  const aggregate=groupRows=>({...money(sum(groupRows)),check_count:groupRows.length,average_check_minor:String(Math.round(sum(groupRows)/groupRows.length))});
  return {definition_version:'sales.gross-checks.v1',quality:'accepted_events_snapshot',category_basis:'current_catalog',computed_at:'2026-10-30T12:00:00Z',last_received_at:rows.length?'2026-10-30T12:00:00Z':null,scope:Object.fromEntries(query),totals:rows.length?[aggregate(rows)]:[],daily:group('date').map(g=>({...aggregate(g.rows),business_date_local:g.value})),categories:group('category').map(g=>({...money(sum(g.rows)),category_id:g.value.toLowerCase(),category_name:g.value,share_basis_points:share(sum(g.rows))})),items:detail,total_count:rows.length,next_offset:offset+limit<rows.length?offset+limit:null,issues:[]};
 }
 if(route==='/reporting/sales-breakdown/categories')return page(group('category').map(g=>({category_id:g.value.toLowerCase(),category_name:g.value,quantity:g.rows.length,revenue_minor:sum(g.rows),currency:'IDR',share_basis_points:share(sum(g.rows))})),query);
 if(route==='/reporting/sales-breakdown/items')return page(group('item').map(g=>({catalog_item_id:g.value==='Nasi Goreng'?'item-1':'item-tea',menu_item_id:g.value==='Nasi Goreng'?'menu-1':'menu-tea',name:g.value,quantity:g.rows.length,revenue_minor:sum(g.rows),currency:'IDR',share_basis_points:share(sum(g.rows))})),query);
 if(route==='/reporting/sales-hourly')return page(group('hour').map(g=>({hour_local:g.value,check_count:g.rows.length,total_revenue_minor:sum(g.rows),average_revenue_minor:Math.round(sum(g.rows)/g.rows.length),currency:'IDR'})),query);
 if(route==='/reporting/cash-session-summary')return page(group('date').map(g=>({cash_session_id:`session-${query.get('restaurant_id')}-${g.value}`,restaurant_id:query.get('restaurant_id'),device_id:'device-1',shift_id:`shift-${g.value}`,sales_point_id:g.rows[0].sales_point_id,business_date_local:g.value,status:'closed',opened_at:`${g.value}T04:00:00Z`,closed_at:`${g.value}T15:00:00Z`,opened_by_employee_id:'demo-operator',closed_by_employee_id:'demo-operator',opening_cash_amount:0,expected_cash_amount:sum(g.rows.filter(row=>row.index===1)),actual_cash_amount:sum(g.rows.filter(row=>row.index===1)),difference_amount:0,check_count:g.rows.length,order_count:g.rows.length,currency:'IDR'})),query);
 if(route==='/reporting/settlements')return {sales:rows.length?[{currency:'IDR',check_count:rows.length,gross_minor:total}]:[],settlements:[{settlement_scope:'restaurant',method:'cash',subset:rows.filter(row=>row.index===1)},{settlement_scope:'external',method:'provider',subset:rows.filter(row=>row.index===0)}].filter(row=>row.subset.length).map(({settlement_scope,method,subset})=>({settlement_scope,method,currency:'IDR',captured_minor:sum(subset),refunded_minor:0,voided_minor:0,net_minor:sum(subset)})),pending_compensations_count:0};
 return page(rows.filter(row=>row.index===0).map(row=>({order_id:`order-${row.id}`,restaurant_id:row.restaurant_id,source_connection_id:'provider-1',status:'completed',currency:'IDR',guest_total_minor:row.amount,estimated_provider_commission_minor:Math.round(row.amount/10),provider_commission_minor:Math.round(row.amount/10),confirmation:null})),query);
}
