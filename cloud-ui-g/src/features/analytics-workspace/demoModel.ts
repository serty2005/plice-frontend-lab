/** Синтетический источник UI-preview. Формулы ниже не являются Finance runtime. */
export const demoToday = '2026-10-30';
export type Metric = 'profit' | 'costs' | 'revenue';
export type Range = { from: string; to: string };
export type Totals = Record<Metric, bigint> & { cogs: bigint; checks: number; guests: number };
export type Stock = { id: string; kind:'ingredient'|'material'; quantity: string; consumed: string; unit: string; warehouse: string };
export type DetailNode = { id: string; label: string; amount: bigint; children: DetailNode[]; stock?: Stock[]; description?: string };
export const demoRestaurants = [
  { id: 'restaurant-1', name: 'Harbor Kitchen', color: '#0B7F7F', factor: 4 },
  { id: 'restaurant-2', name: 'Garden Bistro', color: '#24B7B0', factor: 3 },
  { id: 'restaurant-3', name: 'Plice Bakery', color: '#8CC49A', factor: 2 },
  { id: 'restaurant-4', name: 'Rooftop Café', color: '#557D75', factor: 2 },
] as const;
export const menu = [
  { id: 'chicken', category: 'hot', price: 68000n, cost: 21000n, ingredients: ['chicken','rice','cream'] },
  { id: 'pasta', category: 'hot', price: 72000n, cost: 24000n, ingredients: ['pasta','mushroom','cream'] },
  { id: 'salmon', category: 'hot', price: 115000n, cost: 43000n, ingredients: ['salmon','rice','lemon'] },
  { id: 'salad', category: 'salads', price: 48000n, cost: 14000n, ingredients: ['tomato','cheese','oil'] },
  { id: 'cake', category: 'desserts', price: 42000n, cost: 12000n, ingredients: ['flour','cream','sugar'] },
  { id: 'coffee', category: 'drinks', price: 28000n, cost: 6500n, ingredients: ['coffee','milk','sugar'] },
  { id: 'lemonade', category: 'drinks', price: 32000n, cost: 7500n, ingredients: ['lemon','sugar','water'] },
  { id: 'tea', category: 'drinks', price: 24000n, cost: 4000n, ingredients: ['tea','water','sugar'] },
] as const;
export type Sale = { date: string; restaurant: string; item: string; category: string; quantity: number; checkCount: number; guestCount: number; revenue: bigint; cogs: bigint; hour: number; channel: string; payment: string; section: string };
export type Daily = Totals & { date: string };
export type PortfolioRow = Totals & { id: string; name: string; color: string; previous: Totals };
export type Snapshot = { range: Range; totals: Totals; previous: Totals; daily: Daily[]; restaurants: PortfolioRow[]; parts: Record<Metric, DetailNode[]>; sales: Sale[] };

const dayMs = 86400000;
export function addDays(date: string, days: number) { return new Date(Date.parse(date+'T00:00:00Z')+days*dayMs).toISOString().slice(0,10); }
export function validRange(range: Range) {
  const a=Date.parse(range.from+'T00:00:00Z'), b=Date.parse(range.to+'T00:00:00Z');
  return /^\d{4}-\d{2}-\d{2}$/.test(range.from) && /^\d{4}-\d{2}-\d{2}$/.test(range.to) && Number.isFinite(a) && Number.isFinite(b) && new Date(a).toISOString().slice(0,10)===range.from && new Date(b).toISOString().slice(0,10)===range.to && b>=a && b-a<366*dayMs;
}
export function previousRange(range: Range): Range { const days=Math.round((Date.parse(range.to)-Date.parse(range.from))/dayMs)+1; return {from:addDays(range.from,-days),to:addDays(range.from,-1)}; }
export function presetRange(preset: string, today=demoToday): Range {
  const date=new Date(today+'T00:00:00Z'), monday=addDays(today,-((date.getUTCDay()+6)%7));
  if(preset==='week')return {from:monday,to:today};
  if(preset==='previousWeek')return {from:addDays(monday,-7),to:addDays(monday,-1)};
  if(preset==='month')return {from:today.slice(0,7)+'-01',to:today};
  if(preset==='previousMonth'){const end=addDays(today.slice(0,7)+'-01',-1);return {from:end.slice(0,7)+'-01',to:end};}
  if(preset==='year')return {from:today.slice(0,4)+'-01-01',to:today};
  return {from:addDays(today,preset==='last30'?-29:-6),to:today};
}
function emptyTotals(): Totals {return {revenue:0n,costs:0n,profit:0n,cogs:0n,checks:0,guests:0};}

function generateSales(): Sale[] {
  const rows: Sale[]=[];
  for(let date='2025-01-01';date<=demoToday;date=addDays(date,1)) {
    const day=Math.floor(Date.parse(date)/dayMs), weekend=[0,5,6].includes(new Date(date).getUTCDay())?4:2;
    demoRestaurants.forEach((restaurant,ri)=> menu.forEach((item,mi)=>{
      const quantity=Math.max(1,restaurant.factor*weekend+((day*7+mi*3+ri*5)%13)+Math.floor((day%30)/8));
      const checkCount=Math.ceil(quantity/2),guestCount=checkCount*(1+mi%2);
      rows.push({date,restaurant:restaurant.id,item:item.id,category:item.category,quantity,checkCount,guestCount,revenue:item.price*BigInt(quantity),cogs:item.cost*BigInt(quantity),hour:9+(mi*2+day+ri)%13,channel:(day+mi)%3?'hall':'delivery',payment:(day+mi)%4?'card':'cash',section:mi%2?'terrace':'hall'});
    }));
  }
  return rows;
}
let allSales: Sale[] | undefined;
function expenses(date: string, restaurant: string) {
  const factor=demoRestaurants.find(row=>row.id===restaurant)?.factor??0;
  const day=new Date(date).getUTCDate();
  return {labor:BigInt(factor*142000),rent:BigInt(factor*58000),materials:BigInt(factor*(11000+(day%5)*1000)),services:BigInt(factor*17000)};
}
function totalsFor(sales: Sale[], restaurantIds: readonly string[]) {
  const totals=emptyTotals(), days=new Set<string>();
  for(const row of sales){totals.revenue+=row.revenue;totals.cogs+=row.cogs;totals.checks+=row.checkCount;totals.guests+=row.guestCount;days.add(row.date+'|'+row.restaurant);}
  let opex=0n;
  for(const key of days){const [date,restaurant]=key.split('|');if(restaurantIds.includes(restaurant))for(const value of Object.values(expenses(date,restaurant)))opex+=value;}
  totals.costs=totals.cogs+opex;totals.profit=totals.revenue-totals.costs;return totals;
}
function node(id: string,label: string,amount: bigint,children: DetailNode[]=[],description?: string): DetailNode {return {id,label,amount,children,description};}
function split(amount: bigint, count: number) {return Array.from({length:count},(_,index)=>amount/BigInt(count)+(index===count-1?amount%BigInt(count):0n));}
const recipeDoses:Record<string,Record<string,number>>={chicken:{chicken:180,rice:100,cream:40},pasta:{pasta:160,mushroom:80,cream:60},salmon:{salmon:180,rice:100,lemon:25},salad:{tomato:140,cheese:60,oil:15},cake:{flour:80,cream:60,sugar:35},coffee:{coffee:15,milk:180,sugar:10},lemonade:{lemon:80,sugar:30,water:250},tea:{tea:6,water:250,sugar:10}};
function stockFor(itemId:string, quantity:number, restaurantIds:readonly string[]):Stock[]{
  const ingredients:string[]=[...new Set(menu.flatMap(item=>[...item.ingredients]))];
  return Object.entries(recipeDoses[itemId]).map(([id,dose])=>({id,kind:'ingredient',quantity:(3+ingredients.indexOf(id)*2+restaurantIds.length*1.4).toFixed(1),consumed:(quantity*dose/1000).toFixed(3),unit:['milk','cream','oil','water'].includes(id)?'l':'kg',warehouse:'kitchen'}));
}

function menuParts(sales: Sale[], totals: Totals, metric: 'profit'|'revenue'|'cogs', restaurants: readonly string[]): DetailNode[] {
  const categories=[...new Set(sales.map(row=>row.category))];
  const opex=totals.costs-totals.cogs;
  let allocated=0n;
  return categories.map((category,index)=>{
    const facts=sales.filter(row=>row.category===category), revenue=facts.reduce((sum,row)=>sum+row.revenue,0n);
    const allocation=index===categories.length-1?opex-allocated:totals.revenue===0n?0n:opex*revenue/totals.revenue;
    allocated+=allocation;
    const itemIds=[...new Set(facts.map(row=>row.item))];let allocatedItem=0n;
    const entries=itemIds.map((id,ii)=>{
      const rows=facts.filter(row=>row.item===id),value=rows.reduce((sum,row)=>sum+row.revenue,0n),cogs=rows.reduce((sum,row)=>sum+row.cogs,0n);
      const share=ii===itemIds.length-1?allocation-allocatedItem:revenue===0n?0n:allocation*value/revenue;allocatedItem+=share;
      const entry=node(id,'items.'+id,metric==='revenue'?value:metric==='cogs'?cogs:value-cogs-share,[],'recipeDescription');
      entry.stock=stockFor(id,rows.reduce((sum,row)=>sum+row.quantity,0),restaurants);return entry;
    });
    const amount=entries.reduce((sum,row)=>sum+row.amount,0n);
    return node(category,'categories.'+category,amount,[node(category+'-menu','menuGroup',amount,entries)],metric==='profit'?'profitDescription':metric==='cogs'?'cogsDescription':'revenueDescription');
  });
}
function costParts(sales: Sale[], totals: Totals, restaurants: readonly string[]): DetailNode[] {
  const days=[...new Set(sales.map(row=>row.date+'|'+row.restaurant))];
  const amounts={labor:0n,rent:0n,materials:0n,services:0n};
  for(const key of days){const [date,restaurant]=key.split('|');const values=expenses(date,restaurant);for(const id of Object.keys(amounts) as (keyof typeof amounts)[])amounts[id]+=values[id];}
  const cogs=node('cogs','categories.cogs',totals.cogs,menuParts(sales,totals,'cogs',restaurants).map(category=>({...category,children:category.children.flatMap(group=>group.children)})),'cogsDescription');
  const labor=node('labor','categories.labor',amounts.labor,[node('labor-payroll','payroll',amounts.labor,[node('payroll','payroll',amounts.labor,[],'serviceDescription')])],'costDescription');
  const rent=node('rent','categories.rent',amounts.rent,[node('rent-contract','lease',amounts.rent,[node('lease','lease',amounts.rent,[],'serviceDescription')])],'costDescription');
  const ids=['cleaning','equipment','uniform','badges'],products=['floorCleaner','mop','chefJacket','badgeHolder'];const materials=split(amounts.materials,ids.length);
  const supplies=node('materials','categories.materials',amounts.materials,ids.map((id,index)=>{
    const entry=node(products[index],'materials.'+products[index],materials[index],[],'materialDescription');
    entry.stock=[{id:products[index],kind:'material',quantity:String(8+index*3),consumed:(days.length*(index===0?0.15:1)).toFixed(index===0?3:0),unit:id==='cleaning'?'l':'pcs',warehouse:'storage'}];
    return node(id,'materials.'+id,materials[index],[entry]);
  }),'costDescription');
  const services=node('services','categories.services',amounts.services,[node('utilities','utilities',amounts.services,[node('utilities-item','utilities',amounts.services,[],'serviceDescription')])],'costDescription');
  return [cogs,labor,rent,supplies,services].filter(row=>row.amount!==0n);
}

/** Один снимок связывает totals, parts, daily, portfolio и drilldown на демоданных. */
export function buildDemoSnapshot(range: Range, ids: readonly string[]): Snapshot {
  if(!validRange(range))throw new Error('ANALYTICS_RANGE_INVALID');
  const restaurants=demoRestaurants.filter(row=>ids.includes(row.id));
  const allowed=restaurants.map(row=>row.id);
  const select=(window:Range)=>(allSales??=generateSales()).filter(row=>allowed.includes(row.restaurant as typeof allowed[number])&&row.date>=window.from&&row.date<=window.to);
  const sales=select(range), before=select(previousRange(range)), totals=totalsFor(sales,allowed);
  const daily:Daily[]=[];
  for(let date=range.from;date<=range.to;date=addDays(date,1))daily.push({date,...totalsFor(sales.filter(row=>row.date===date),allowed)});
  return {range,totals,previous:totalsFor(before,allowed),daily,sales,
    restaurants:restaurants.map(row=>({...row,...totalsFor(sales.filter(fact=>fact.restaurant===row.id),[row.id]),previous:totalsFor(before.filter(fact=>fact.restaurant===row.id),[row.id])})),
    parts:{revenue:menuParts(sales,totals,'revenue',allowed),profit:menuParts(sales,totals,'profit',allowed),costs:costParts(sales,totals,allowed)}};
}
/** Состав выручки для точного поднабора продаж; те же блюда и рецептуры, что в кольцах. */
export function revenueDetails(sales:Sale[],restaurantIds:readonly string[]){
  return menuParts(sales,totalsFor(sales,restaurantIds),'revenue',restaurantIds);
}
export { ratio, chartFraction } from './chartMath';

export type ChartBucket={date:string;end:string;values:Record<string,bigint>};
export function revenueBuckets(snapshot: Snapshot, group: 'day'|'week'|'month'): ChartBucket[] {
  const buckets=new Map<string,ChartBucket>();
  for(const row of snapshot.sales){const date=group==='month'?row.date.slice(0,7)+'-01':group==='week'?addDays(row.date,-((new Date(row.date).getUTCDay()+6)%7)):row.date;
    let bucket=buckets.get(date);if(!bucket){bucket={date,end:row.date,values:{}};buckets.set(date,bucket);}bucket.end=row.date;bucket.values[row.restaurant]=(bucket.values[row.restaurant]??0n)+row.revenue;}
  return [...buckets.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
