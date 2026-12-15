import { ImageResponse } from "next/og";

const TAMANOS: Record<string, { lado: number; margen: number }> = {
  "192": { lado: 192, margen: 0 },
  "512": { lado: 512, margen: 0 },
  // Las máscaras de Android recortan los bordes: la letra va en la zona segura.
  "512-maskable": { lado: 512, margen: 0.22 },
};

export async function GET(
  _peticion: Request,
  { params }: { params: Promise<{ tamano: string }> },
) {
  const { tamano } = await params;
  const medida = TAMANOS[tamano];
  if (!medida) return new Response("No existe", { status: 404 });

  const { lado, margen } = medida;
  const letra = Math.round(lado * (0.62 - margen));

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #10211b 0%, #0b1713 100%)",
        color: "#5ee6a8",
        fontSize: letra,
        fontWeight: 700,
        fontFamily: "serif",
      }}
    >
      Y
    </div>,
    { width: lado, height: lado },
  );
}
