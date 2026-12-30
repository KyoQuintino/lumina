import { neon } from "@neondatabase/serverless";
import { timingSafeEqual } from "node:crypto";

type Req = { method?: string; headers: Record<string, string | string[] | undefined>; query?: Record<string, string | string[] | undefined>; body?: unknown };
type Res = { status: (code: number) => Res; json: (body: unknown) => void; setHeader: (name: string, value: string) => void };
type Mapping = { hotmart?: Record<string,string>; kiwify?: Record<string,string> };
function safeEqual(a: string, b: string) { const x=Buffer.from(a); const y=Buffer.from(b); return x.length===y.length && timingSafeEqual(x,y); }
function getMapping(provider: "hotmart"|"kiwify", productId: string) {
  let map: Mapping; try { map=JSON.parse(process.env.LUMINA_PRODUCT_MAP || "{}") as Mapping; } catch { throw new Error("LUMINA_PRODUCT_MAP inválido."); }
  return map[provider]?.[productId] || "";
}
async function recordOrder(provider:"hotmart"|"kiwify", orderId:string, productId:string, bookId:string, email:string, status:"approved"|"refunded"|"chargeback"|"cancelled"|"pending", payload:unknown) {
  const uri=process.env.DATABASE_URL; if(!uri) throw new Error("DATABASE_URL ausente.");
  const sql=neon(uri);
  await sql`INSERT INTO public.lumina_orders (provider,provider_order_id,product_id,book_id,buyer_email,status,payload,updated_at)
    VALUES (${provider},${orderId},${productId},${bookId},${email},${status},${JSON.stringify(payload)}::jsonb,now())
    ON CONFLICT (provider,provider_order_id) DO UPDATE SET product_id=EXCLUDED.product_id,book_id=EXCLUDED.book_id,buyer_email=EXCLUDED.buyer_email,status=EXCLUDED.status,payload=EXCLUDED.payload,updated_at=now()`;
  if(status==="approved") {
    await sql`INSERT INTO public.lumina_entitlements (buyer_email,book_id,provider,provider_order_id,active,granted_at,revoked_at)
      VALUES (${email},${bookId},${provider},${orderId},true,now(),null)
      ON CONFLICT (provider,provider_order_id,book_id) DO UPDATE SET buyer_email=EXCLUDED.buyer_email,active=true,granted_at=now(),revoked_at=null`;
  } else if(["refunded","chargeback","cancelled"].includes(status)) {
    await sql`UPDATE public.lumina_entitlements SET active=false,revoked_at=now() WHERE provider=${provider} AND provider_order_id=${orderId} AND book_id=${bookId}`;
  }
}
function statusFromHotmart(event:string):"approved"|"refunded"|"chargeback"|"cancelled"|"pending" {
  if(event==="PURCHASE_APPROVED"||event==="PURCHASE_COMPLETE") return "approved";
  if(event==="PURCHASE_REFUNDED"||event==="PURCHASE_PROTEST") return "refunded";
  if(event==="PURCHASE_CHARGEBACK") return "chargeback";
  if(event==="PURCHASE_CANCELED"||event==="PURCHASE_EXPIRED") return "cancelled";
  return "pending";
}
function statusFromKiwify(event:string,status:string):"approved"|"refunded"|"chargeback"|"cancelled"|"pending" {
  if(event==="order_approved"||status==="paid") return "approved";
  if(event==="order_refunded"||status==="refunded") return "refunded";
  if(event==="order_chargeback"||event==="chargeback"||status==="chargedback") return "chargeback";
  if(event==="subscription_canceled"||status==="canceled"||status==="cancelled") return "cancelled";
  return "pending";
}

export default async function handler(req:Req,res:Res) {
  res.setHeader("Cache-Control","no-store");
  if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({error:"Método não permitido."});}
  try {
    const expected=process.env.HOTMART_HOTTOK || "";
    const supplied=req.headers["x-hotmart-hottok"];
    const received=typeof supplied==="string"?supplied:"";
    if(!expected || !safeEqual(received,expected)) return res.status(401).json({error:"Webhook não autenticado."});
    const body=(req.body||{}) as any;
    const event=String(body.event||"");
    const purchaseEvents=new Set(["PURCHASE_APPROVED","PURCHASE_COMPLETE","PURCHASE_REFUNDED","PURCHASE_PROTEST","PURCHASE_CHARGEBACK","PURCHASE_CANCELED","PURCHASE_EXPIRED","PURCHASE_DELAYED"]);
    // Acknowledge unrelated Hotmart notification families without processing them.
    if(!purchaseEvents.has(event)) return res.status(200).json({received:true,ignored:true,reason:"unsupported_event"});
    const data=body.data||{};
    const purchase=data.purchase||{};
    const productId=String(data.product?.id||purchase.product?.id||body.product?.id||"");
    const orderId=String(purchase.transaction||purchase.transaction_id||purchase.order_id||purchase.id||data.transaction||body.id||"");
    const email=String(data.buyer?.email||purchase.buyer?.email||purchase.customer?.email||data.customer?.email||body.buyer?.email||"").trim().toLowerCase();
    // Test notifications and non-purchase variants can omit buyer/order fields.
    // Acknowledge them, but NEVER grant access unless all purchase fields exist.
    const missing:string[]=[];
    if(!productId) missing.push("product_id");
    if(!orderId) missing.push("order_id");
    if(!email || !email.includes("@")) missing.push("buyer_email");
    if(missing.length) return res.status(200).json({received:true,ignored:true,reason:"incomplete_test_or_event_payload",missing});
    const bookId=getMapping("hotmart",productId);
    if(!bookId) return res.status(422).json({error:"Produto Hotmart ainda não associado a um e-book Lumina."});
    await recordOrder("hotmart",orderId,productId,bookId,email,statusFromHotmart(event),body);
    return res.status(200).json({received:true,processed:true});
  } catch { return res.status(503).json({error:"Falha ao processar notificação Hotmart."}); }
}
