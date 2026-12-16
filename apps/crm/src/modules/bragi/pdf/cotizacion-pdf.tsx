import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { fechaDeDia, pesos, sumarDias } from "../../urdr/fechas";
import { IVA_TASA, totalLinea } from "../calculo";
import { numeroCotizacion } from "../textos";

const COLOR = "#0b1713";
const SUAVE = "#5b6f66";
const ACENTO = "#1f7a55";

const s = StyleSheet.create({
  pagina: { padding: 40, fontSize: 10, fontFamily: "Helvetica", color: COLOR },
  encabezado: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  logo: { height: 48, maxWidth: 160, objectFit: "contain", marginBottom: 6 },
  empresa: { fontSize: 14, fontFamily: "Helvetica-Bold" },
  suave: { color: SUAVE },
  derecha: { alignItems: "flex-end" },
  titulo: { fontSize: 20, fontFamily: "Helvetica-Bold", color: ACENTO },
  bloque: { marginBottom: 18 },
  etiqueta: {
    fontSize: 8,
    color: SUAVE,
    marginBottom: 2,
    textTransform: "uppercase",
  },
  nombre: { fontSize: 12, fontFamily: "Helvetica-Bold" },
  tituloCot: { fontSize: 13, fontFamily: "Helvetica-Bold", marginBottom: 10 },
  fila: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#cfd8d3",
    paddingVertical: 5,
  },
  cabeza: {
    flexDirection: "row",
    backgroundColor: "#eaf3ee",
    paddingVertical: 5,
    fontFamily: "Helvetica-Bold",
  },
  cDesc: { flex: 1, paddingHorizontal: 4 },
  cCant: { width: 48, textAlign: "right", paddingHorizontal: 4 },
  cPrecio: { width: 90, textAlign: "right", paddingHorizontal: 4 },
  cTotal: { width: 90, textAlign: "right", paddingHorizontal: 4 },
  totales: { alignSelf: "flex-end", width: 220, marginTop: 12 },
  filaTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 2,
  },
  total: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: COLOR,
    marginTop: 4,
    paddingTop: 4,
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
  },
  pie: {
    position: "absolute",
    bottom: 28,
    left: 40,
    right: 40,
    fontSize: 8,
    color: SUAVE,
    textAlign: "center",
  },
});

type Datos = {
  empresa: {
    nombre: string;
    rut: string | null;
    direccion: string | null;
    telefono: string | null;
    correo: string | null;
    logoBase64: string | null;
    logoTipo: string | null;
  } | null;
  cotizacion: {
    numero: number;
    titulo: string;
    fecha: string;
    validezDias: number;
    condiciones: string | null;
    notas: string | null;
    cuentaNombre: string;
    contactoNombre: string | null;
    contactoCargo: string | null;
    contactoCorreo: string | null;
    lineas: { descripcion: string; cantidad: number; precioUnitario: number }[];
    totales: { subtotal: number; iva: number; total: number };
  };
};

export function CotizacionPdf({ empresa, cotizacion: c }: Datos) {
  const formato = empresa?.logoTipo === "image/png" ? "png" : "jpg";
  const detallesEmpresa = [
    empresa?.rut && `RUT ${empresa.rut}`,
    empresa?.direccion,
    empresa?.telefono,
    empresa?.correo,
  ].filter(Boolean) as string[];

  return (
    <Document title={`${numeroCotizacion(c.numero)} ${c.titulo}`}>
      <Page size="A4" style={s.pagina}>
        <View style={s.encabezado}>
          <View>
            {empresa?.logoBase64 && (
              // eslint-disable-next-line jsx-a11y/alt-text -- el Image de react-pdf no es un <img> de HTML y no admite alt
              <Image
                style={s.logo}
                src={{
                  data: Buffer.from(empresa.logoBase64, "base64"),
                  format: formato,
                }}
              />
            )}
            <Text style={s.empresa}>{empresa?.nombre ?? "Tu empresa"}</Text>
            {detallesEmpresa.map((d) => (
              <Text key={d} style={s.suave}>
                {d}
              </Text>
            ))}
          </View>
          <View style={s.derecha}>
            <Text style={s.titulo}>COTIZACIÓN</Text>
            <Text style={s.nombre}>{numeroCotizacion(c.numero)}</Text>
            <Text style={s.suave}>Fecha: {fechaDeDia(c.fecha)}</Text>
            <Text style={s.suave}>
              Válida hasta: {fechaDeDia(sumarDias(c.fecha, c.validezDias))}
            </Text>
          </View>
        </View>

        <View style={s.bloque}>
          <Text style={s.etiqueta}>Cliente</Text>
          <Text style={s.nombre}>{c.cuentaNombre}</Text>
          {c.contactoNombre && (
            <Text style={s.suave}>
              Atención: {c.contactoNombre}
              {c.contactoCargo ? `, ${c.contactoCargo}` : ""}
            </Text>
          )}
          {c.contactoCorreo && <Text style={s.suave}>{c.contactoCorreo}</Text>}
        </View>

        <Text style={s.tituloCot}>{c.titulo}</Text>

        <View style={s.cabeza}>
          <Text style={s.cDesc}>Descripción</Text>
          <Text style={s.cCant}>Cant.</Text>
          <Text style={s.cPrecio}>P. unitario</Text>
          <Text style={s.cTotal}>Total</Text>
        </View>
        {c.lineas.map((l, i) => (
          <View key={i} style={s.fila} wrap={false}>
            <Text style={s.cDesc}>{l.descripcion}</Text>
            <Text style={s.cCant}>{l.cantidad}</Text>
            <Text style={s.cPrecio}>{pesos(l.precioUnitario)}</Text>
            <Text style={s.cTotal}>{pesos(totalLinea(l))}</Text>
          </View>
        ))}

        <View style={s.totales} wrap={false}>
          <View style={s.filaTotal}>
            <Text style={s.suave}>Subtotal</Text>
            <Text>{pesos(c.totales.subtotal)}</Text>
          </View>
          <View style={s.filaTotal}>
            <Text style={s.suave}>IVA {Math.round(IVA_TASA * 100)} %</Text>
            <Text>{pesos(c.totales.iva)}</Text>
          </View>
          <View style={s.total}>
            <Text>Total</Text>
            <Text>{pesos(c.totales.total)}</Text>
          </View>
        </View>

        {c.condiciones && (
          <View style={[s.bloque, { marginTop: 22 }]} wrap={false}>
            <Text style={s.etiqueta}>Condiciones de pago</Text>
            <Text>{c.condiciones}</Text>
          </View>
        )}
        {c.notas && (
          <View style={s.bloque} wrap={false}>
            <Text style={s.etiqueta}>Notas</Text>
            <Text>{c.notas}</Text>
          </View>
        )}

        <Text style={s.pie} fixed>
          Precios en pesos chilenos (CLP). Los valores unitarios son netos; el
          IVA se suma en el total.
        </Text>
      </Page>
    </Document>
  );
}
