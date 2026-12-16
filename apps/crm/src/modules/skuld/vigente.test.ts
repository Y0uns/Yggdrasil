import { describe, expect, test } from "vitest";
import { metaVigente } from "./vigente";

const meta = (id: string, desde: string, hasta: string) => ({
  id,
  desde,
  hasta,
});

describe("metaVigente", () => {
  test("sin metas, nada", () => {
    expect(metaVigente([], "2026-12-15")).toBeNull();
  });

  test("elige la que incluye hoy, bordes incluidos", () => {
    const metas = [
      meta("nov", "2026-11-01", "2026-11-30"),
      meta("dic", "2026-12-01", "2026-12-31"),
    ];
    expect(metaVigente(metas, "2026-12-15")?.id).toBe("dic");
    expect(metaVigente(metas, "2026-12-31")?.id).toBe("dic");
    expect(metaVigente(metas, "2026-11-30")?.id).toBe("nov");
  });

  test("si se solapan, gana la más corta (la más específica)", () => {
    const metas = [
      meta("trimestre", "2026-10-01", "2026-12-31"),
      meta("mes", "2026-12-01", "2026-12-31"),
    ];
    expect(metaVigente(metas, "2026-12-15")?.id).toBe("mes");
  });

  test("sin ninguna vigente, la próxima; si no hay, la más reciente", () => {
    expect(
      metaVigente(
        [
          meta("a", "2027-02-01", "2027-02-28"),
          meta("b", "2027-01-01", "2027-01-31"),
        ],
        "2026-12-15",
      )?.id,
    ).toBe("b");
    expect(
      metaVigente(
        [
          meta("a", "2026-01-01", "2026-03-31"),
          meta("b", "2026-04-01", "2026-06-30"),
        ],
        "2026-12-15",
      )?.id,
    ).toBe("b");
  });
});
