import { addDays, demoRestaurants, demoToday, type Sale, type Snapshot } from './demoModel';

type SessionAmounts = { revenue: bigint; cash: bigint; card: bigint; opening: bigint; deposit: bigint; payout: bigint; withdrawal: bigint; expected: bigint };
type SessionBase = SessionAmounts & { id: string; date: string; restaurant: string; location: string; register: string; cashier: string; openedAt: string; checks: number; sales: Sale[] };
export type CashSession = SessionBase & (
  { status: 'open'; closedAt: null; counted: null; variance: null } |
  { status: 'closed'; closedAt: string; counted: bigint; variance: bigint }
);
export type SessionCheck = { id: string; number: string; time: string; item: string; quantity: number; amount: bigint; payment: string };

/** Изолированная демомодель: каждая продажа принадлежит ровно одной кассовой смене. */
export function buildCashSessions(snapshot: Snapshot): CashSession[] {
  const groups=new Map<string,Sale[]>();
  for(const sale of snapshot.sales){
    const key=`${sale.restaurant}|${sale.date}|${sale.hour<16?'day':'evening'}`;
    const rows=groups.get(key)??[];rows.push(sale);groups.set(key,rows);
  }
  return [...groups].map(([key,sales]):CashSession=>{
    const [restaurant,date,slot]=key.split('|');
    const ri=demoRestaurants.findIndex(row=>row.id===restaurant);
    const location=demoRestaurants[ri].name;
    const cash=sales.filter(row=>row.payment==='cash').reduce((sum,row)=>sum+row.revenue,0n);
    const card=sales.filter(row=>row.payment==='card').reduce((sum,row)=>sum+row.revenue,0n);
    const day=Number(date.slice(-2)),open=date===demoToday&&slot==='evening';
    const opening=500000n,deposit=day%3===0?100000n:0n,payout=day%4===0?50000n:0n;
    const before=opening+cash+deposit-payout;
    const withdrawal=open?0n:before>500000n?before-500000n:0n;
    const expected=before-withdrawal;
    const base:SessionBase={id:`session-${restaurant}-${date}-${slot}`,date,restaurant,location,register:`POS-${ri+1}`,cashier:['Ayu','Budi','Dewi','Made'][(ri+(slot==='day'?0:1))%4],openedAt:date+(slot==='day'?' 08:00':' 16:00'),sales,checks:sales.reduce((sum,row)=>sum+row.checkCount,0),revenue:cash+card,cash,card,opening,deposit,payout,withdrawal,expected};
    if(open)return {...base,status:'open',closedAt:null,counted:null,variance:null};
    const variance=day%7===0?-10000n:0n;
    return {...base,status:'closed',closedAt:slot==='day'?date+' 16:00':addDays(date,1)+' 00:30',counted:expected+variance,variance};
  }).sort((a,b)=>b.openedAt.localeCompare(a.openedAt)||a.location.localeCompare(b.location));
}

/** Чеки раскладывают исходное количество по две позиции, сохраняя точную цену блюда. */
export function sessionChecks(session: CashSession): SessionCheck[] {
  return session.sales.flatMap(sale=>Array.from({length:sale.checkCount},(_,index)=>{
    const quantity=Math.min(2,sale.quantity-index*2);
    return {id:`demo-${sale.restaurant}-${sale.date}-${sale.item}-${index+1}`,time:`${String(sale.hour).padStart(2,'0')}:${String(index%60).padStart(2,'0')}`,item:sale.item,quantity,amount:sale.revenue/BigInt(sale.quantity)*BigInt(quantity),payment:sale.payment};
  })).sort((a,b)=>a.time.localeCompare(b.time)||a.id.localeCompare(b.id)).map((row,index)=>({...row,number:String(index+1).padStart(4,'0')}));
}
