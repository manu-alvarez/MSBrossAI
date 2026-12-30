/**
 * POST /api/compare
 * Builds a deterministic comparison matrix from supplied observations; no inference.
 */

import { NextRequest, NextResponse } from "next/server";
import { verifiedTotalDecision } from "@/lib/compare-total";
import type { MatrixRow } from "@/types/schema";
import type { CompareRequest, CompareApiResponse } from "@/types/api";

// Missing or incomparable values must not produce an apparent winner.
type NumericValue = number | null;
function knownPrice(p: CompareRequest["products"][number]): NumericValue {
  return Number.isFinite(p.price.current) && p.price.current > 0 ? p.price.current : null;
}
function knownShipping(p: CompareRequest["products"][number]): NumericValue {
  if(p.source?.evidence){const total=p.source.evidence.total;return Number.isFinite(total)&&total!==null&&knownPrice(p)!==null&&total>=p.price.current?total-p.price.current:null;}
  const {cost, hiddenFees} = p.shipping;
  return typeof cost === "number" && Number.isFinite(cost) && cost >= 0 && typeof hiddenFees === "number" && Number.isFinite(hiddenFees) && hiddenFees >= 0 ? cost + hiddenFees : null;
}
function knownTotal(p: CompareRequest["products"][number]): NumericValue {
  const price = knownPrice(p), shipping = knownShipping(p);
  return price === null || shipping === null ? null : price + shipping;
}
function selectWinner(entries: [string, NumericValue][], direction: "min" | "max", comparable = true): string {
  if (!comparable || entries.length < 2 || entries.some(([,value]) => value === null || !Number.isFinite(value))) return "";
  const sorted = [...entries].sort((a,b) => direction === "min" ? a[1]! - b[1]! : b[1]! - a[1]!);
  return sorted[0][1] === sorted[1][1] ? "" : sorted[0][0];
}
function money(value: NumericValue, currency: string): string {
  return value === null ? "N/D" : `${value.toFixed(2)} ${currency}`;
}

export async function POST(req: NextRequest) {
  try {
    const body: CompareRequest = await req.json();
    const { products } = body;

    if (!Array.isArray(products) || products.length < 2 || products.length > 50) {
      return NextResponse.json<CompareApiResponse>(
        { success: false, error: "At least 2 products required" },
        { status: 400 }
      );
    }

    // ━━━ BUILD COMPARISON MATRIX ━━━
    const matrix: MatrixRow[] = [];

    // Financial rows: missing values and mixed currencies are not comparable.
    const sameCurrency = products.every(p => p.price.currency && p.price.currency === products[0].price.currency);
    const priceEntries = products.map(p => [p.id, knownPrice(p)] as [string, NumericValue]);
    const shippingEntries = products.map(p => [p.id, knownShipping(p)] as [string, NumericValue]);
    const totalEntries = products.map(p => [p.id, knownTotal(p)] as [string, NumericValue]);
    matrix.push({
      metric: "Precio Actual",
      values: Object.fromEntries(products.map(p => [p.id, money(knownPrice(p), p.price.currency)])),
      winnerId: selectWinner(priceEntries, "min", sameCurrency),
    });
    matrix.push({
      metric: "Coste de Envío + Tasas",
      values: Object.fromEntries(products.map(p => [p.id, money(knownShipping(p), p.price.currency)])),
      winnerId: selectWinner(shippingEntries, "min", sameCurrency),
    });
    matrix.push({
      metric: "Coste Total (según datos disponibles)",
      values: Object.fromEntries(products.map(p => [p.id, money(knownTotal(p), p.price.currency)])),
      winnerId: selectWinner(totalEntries, "min", sameCurrency),
    });
    const ratingEntries = products.map(p => [p.id, p.ratings.score ?? null] as [string, NumericValue]);
    matrix.push({
      metric: "Rating / Valoración",
      values: Object.fromEntries(products.map(p => [p.id, p.ratings.score !== null ? `${p.ratings.score}/5 (${p.ratings.count})` : "N/D"])),
      winnerId: selectWinner(ratingEntries, "max"),
    });
    const sentimentEntries = products.map(p => [p.id, p.ratings.sentiment?.positive ?? null] as [string, NumericValue]);
    matrix.push({
      metric: "Sentimiento Estimado",
      values: Object.fromEntries(products.map(p => [p.id, p.ratings.sentiment ? `${p.ratings.sentiment.positive}% positivo` : "N/D"])),
      winnerId: selectWinner(sentimentEntries, "max"),
    });
    if(products.every(p=>!p.source.evidence))matrix.push({
      metric: "Puntuación Oportunidad (orientativa)",
      values: Object.fromEntries(products.map(p => [p.id, `${p.opportunityScore}/100`])),
      winnerId: selectWinner(products.map(p => [p.id, p.opportunityScore]), "max"),
    });

    const decision = verifiedTotalDecision(totalEntries, sameCurrency);
    const aiVerdict = decision.winnerId
      ? "Comparación de costes aportados (sin IA). El resultado corresponde al menor total entre datos completos y de la misma moneda. No se verificaron precios externamente."
      : "No se determina ganador: faltan importes comparables, existe empate o hay monedas diferentes. No se han inventado precios ni realizado inferencia.";
    const winnerId = decision.winnerId;
    const reasons = decision.reasons;

    return NextResponse.json<CompareApiResponse>({
      success: true,
      data: {
        products,
        matrix,
        aiVerdict,
        winner: { productId: winnerId, reasons },
      },
    });
  } catch (error) {
    console.error("Compare API rejected malformed observations");
    return NextResponse.json<CompareApiResponse>(
      { success: false, error: "Comparison failed" },
      { status: 500 }
    );
  }
}
