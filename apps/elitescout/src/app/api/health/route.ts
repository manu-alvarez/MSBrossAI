import { NextResponse } from "next/server";
import {searchConfig} from "@/lib/search-config";
import {brokerAvailable} from "@/lib/resource-broker";
export const dynamic = "force-dynamic";
export async function GET() {
  const running=process.env.NEXT_SERVER_MODE==="true";
  const ready=running&&searchConfig().enabled&&await brokerAvailable(process.env.ELITESCOUT_BROKER_TOKEN);
  return NextResponse.json({
    service:"elitescout",mode:running?"server":"not-verified",
    available:{compare:running,search:ready,chat:false,coupons:false,familyTravel:false},
    verification:"runtime and broker resource status only; no external pricing or inference"
  },{status:running?200:503,headers:{"Cache-Control":"no-store"}});
}
