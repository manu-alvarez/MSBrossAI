import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export async function GET() {
  const running=process.env.NEXT_SERVER_MODE==="true";
  return NextResponse.json({
    service:"elitescout",mode:running?"server":"not-verified",
    available:{compare:running,search:false,chat:false,coupons:false,familyTravel:false},
    verification:"runtime only; no provider call, external pricing or inference"
  },{status:running?200:503,headers:{"Cache-Control":"no-store"}});
}
