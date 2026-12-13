import { NextResponse } from "next/server";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { processEmailQueue } from "@/lib/notifications/email";

function equal(a: string, b: string) {
  const x=Buffer.from(a), y=Buffer.from(b);
  return x.length===y.length && timingSafeEqual(x,y);
}

export async function GET(request: Request) {
  const secret=process.env.CRON_SECRET;
  if(!secret) return NextResponse.json({error:"Unauthorized"},{status:401});
  const timestamp=request.headers.get("x-siraj-timestamp")||"";
  const signature=request.headers.get("x-siraj-signature")||"";
  const signedKey=createHash("sha256").update("siraj-notifications:"+secret).digest("hex");
  const signatureValid=/^\d{10}$/.test(timestamp) && Math.abs(Date.now()/1000-Number(timestamp))<300 &&
    equal(signature,createHmac("sha256",signedKey).update(timestamp+".siraj-email-notifications").digest("hex"));
  if(!signatureValid && !equal(request.headers.get("authorization")||"","Bearer "+secret))
    return NextResponse.json({error:"Unauthorized"},{status:401});
  try {
    const result=await processEmailQueue(true);
    return NextResponse.json(result,{status:result.errors?503:200,headers:{"Cache-Control":"no-store"}});
  } catch {
    return NextResponse.json({error:"Notification queue unavailable"},{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
