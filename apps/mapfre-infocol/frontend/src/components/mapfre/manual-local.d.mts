export type ManualItem={description:string;quantity:string|number;unitPrice:string|number};
export type ManualResult={version:1;kind:'manual-local-estimate';rows:Array<{description:string;quantity:number;unitCents:number;totalCents:number}>;totalCents:number};
export function cents(v:string|number):number;
export function calculate(items:ManualItem[]):ManualResult;
export function euro(c:number):string;
