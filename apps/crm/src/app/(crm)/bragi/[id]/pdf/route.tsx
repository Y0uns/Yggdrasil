import { renderToBuffer } from "@react-pdf/renderer";
import { obtenerDb } from "@/db/client";
import { CotizacionPdf } from "@/modules/bragi/pdf/cotizacion-pdf";
import { obtenerCotizacion, obtenerEmpresa } from "@/modules/bragi/operaciones";
import { numeroCotizacion } from "@/modules/bragi/textos";
import { requerirUsuario } from "@/modules/heimdall/servidor";

export async function GET(
  _peticion: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await requerirUsuario();
  const { id } = await params;
  const db = obtenerDb();
  const [cotizacion, empresa] = await Promise.all([
    obtenerCotizacion(db, id),
    obtenerEmpresa(db),
  ]);
  if (!cotizacion) return new Response("No existe", { status: 404 });

  const pdf = await renderToBuffer(
    <CotizacionPdf empresa={empresa} cotizacion={cotizacion} />,
  );
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${numeroCotizacion(cotizacion.numero)}.pdf"`,
    },
  });
}
