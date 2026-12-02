import { buildCashSessions } from './cashSessionsModel';
import { demoToday, previousRange, type DetailNode, type Snapshot } from './demoModel';

export type ReportCell=string|number|bigint|null;
export type ReportSection={id:string;title:string;headers:string[];rows:ReportCell[][]};
export type AnalyticsReport={title:string;meta:string[];sections:ReportSection[]};

/** Полный выбранный снимок, независимо от страниц таблиц и видимости графических серий. */
export function buildAnalyticsReport(snapshot:Snapshot,t:(key:string)=>string):AnalyticsReport{
  const sections:ReportSection[]=[],add=(id:string,title:string,headers:string[],rows:ReportCell[][])=>sections.push({id,title,headers:headers.map(t),rows});
  const metrics=['revenue','cogs','costs','profit','checks','guests'] as const;
  add('summary',t('overview'),['details','total','previous'],metrics.map(metric=>[t(metric),snapshot.totals[metric],snapshot.previous[metric]]));
  add('daily',t('daily'),['date','revenue','cogs','costs','profit','checks','guests'],snapshot.daily.map(row=>[row.date,...metrics.map(metric=>row[metric])]));
  add('locations',t('portfolio'),['restaurant',...metrics],snapshot.restaurants.map(row=>[row.name,...metrics.map(metric=>row[metric])]));
  add('categories',t('groups'),['details','groups','amount'],(['profit','costs','revenue'] as const).flatMap(metric=>snapshot.parts[metric].map(row=>[t(metric),t(row.label),row.amount])));
  const dishes=new Map<string,{quantity:number;revenue:bigint;cogs:bigint}>();
  for(const sale of snapshot.sales){const row=dishes.get(sale.item)??{quantity:0,revenue:0n,cogs:0n};row.quantity+=sale.quantity;row.revenue+=sale.revenue;row.cogs+=sale.cogs;dishes.set(sale.item,row);}
  add('dishes',t('itemsTitle'),['item','quantity','revenue','cogs'],[...dishes].map(([id,row])=>[t('items.'+id),row.quantity,row.revenue,row.cogs]));
  for(const dimension of ['menu','sections','payments','warehouses','stations'] as const){
    const groups=new Map<string,{revenue:bigint;quantity:number}>();
    for(const sale of snapshot.sales){const id=dimension==='menu'?'categories.'+sale.category:dimension==='sections'?sale.section:dimension==='payments'?sale.payment:dimension==='warehouses'?(sale.category==='drinks'?'bar':'kitchen'):(sale.category==='drinks'?'bar':sale.category==='desserts'?'pastry':'kitchen');const row=groups.get(id)??{revenue:0n,quantity:0};row.revenue+=sale.revenue;row.quantity+=sale.quantity;groups.set(id,row);}
    add(dimension,t(dimension),[dimension,'revenue','quantity'],[...groups].map(([id,row])=>[t(id),row.revenue,row.quantity]));
  }
  const stocks:ReportCell[][]=[];
  const visit=(node:DetailNode)=>{for(const stock of node.stock??[])stocks.push([t(node.label),t((stock.kind==='ingredient'?'ingredientsNames.':'materials.')+stock.id),Number(stock.consumed),Number(stock.quantity),t('units.'+stock.unit),demoToday]);for(const child of node.children)visit(child);};
  snapshot.parts.revenue.forEach(visit);snapshot.parts.costs.filter(row=>row.id==='materials').forEach(visit);
  add('ingredients',t('ingredients'),['item','ingredient','consumption','balance','quantity','asOf'],stocks);
  const locations=new Map(snapshot.restaurants.map(row=>[row.id,row.name]));
  add('sales',t('salesReport'),['date','restaurant','item','groups','quantity','checks','guests','revenue','cogs','payments'],snapshot.sales.map(row=>[row.date,locations.get(row.restaurant)??row.restaurant,t('items.'+row.item),t('categories.'+row.category),row.quantity,row.checkCount,row.guestCount,row.revenue,row.cogs,t(row.payment)]));
  add('sessions',t('sessions.title'),['restaurant','sessions.session','sessions.cashier','sessions.openedAt','sessions.closedAt','sessions.status','checks','revenue','cash','card','sessions.expected','sessions.counted','sessions.variance'],buildCashSessions(snapshot).map(row=>[row.location,row.register,row.cashier,row.openedAt,row.closedAt,t('sessions.'+row.status),row.checks,row.revenue,row.cash,row.card,row.expected,row.counted,row.variance]));
  const previous=previousRange(snapshot.range);
  return {title:'Plice · '+t('title'),meta:[t('demo'),`${t('financialPeriod')}: ${snapshot.range.from} — ${snapshot.range.to} · IDR`,`${t('previous')}: ${previous.from} — ${previous.to}`,snapshot.restaurants.map(row=>row.name).join(', '),t('modelNote')],sections};
}
