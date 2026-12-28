import { NextResponse } from "next/server";

// The former implementation used shared provider credentials and/or unverified external data.
// It remains recoverable from Git history; do not enable public traffic until a dedicated
// no-billing backend and approved data access, abuse protection and verification are in place.
export async function POST() {
  return NextResponse.json({
    success: false,
    error: "Viajes familiares: el servicio público de datos o IA todavía no está verificado. No se ha consultado ningún proveedor ni se han generado datos simulados."
  }, { status: 503 });
}
