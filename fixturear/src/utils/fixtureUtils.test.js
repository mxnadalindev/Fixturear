import { generarFixture, getRoundName, getCampeon } from "./fixtureUtils";

// ─── TEST 1: generarFixture ───────────────────────────────────
describe("generarFixture", () => {
  test("genera la cantidad correcta de rondas para 8 equipos", () => {
    const equipos = ["A", "B", "C", "D", "E", "F", "G", "H"];
    const rounds = generarFixture(equipos);
    // 8 equipos → cuartos (4), semi (2), final (1) = 3 rondas
    expect(rounds).toHaveLength(3);
    expect(rounds[0]).toHaveLength(4);
    expect(rounds[1]).toHaveLength(2);
    expect(rounds[2]).toHaveLength(1);
  });

  test("cada partido arranca sin resultado (golLocal y golVisita null)", () => {
    const rounds = generarFixture(["X", "Y", "Z", "W"]);
    rounds.flat().forEach(partido => {
      expect(partido.golLocal).toBeNull();
      expect(partido.golVisita).toBeNull();
    });
  });

  test("retorna array vacío para 0 o 1 equipo", () => {
    expect(generarFixture([])).toHaveLength(0);
    expect(generarFixture(["Solo"])).toHaveLength(0);
  });
});

// ─── TEST 2: getRoundName ─────────────────────────────────────
describe("getRoundName", () => {
  test("retorna 'Final' para la última ronda", () => {
    expect(getRoundName(2, 3)).toBe("Final");
  });

  test("retorna 'Final' cuando solo hay 1 ronda (total=1)", () => {
    expect(getRoundName(0, 1)).toBe("Final");
  });

  test("retorna 'Semifinal' para la penúltima ronda", () => {
    expect(getRoundName(1, 3)).toBe("Semifinal");
  });

  test("retorna 'Cuartos' para la antepenúltima ronda", () => {
    expect(getRoundName(0, 3)).toBe("Cuartos");
  });

  test("retorna 'Ronda N' para rondas tempranas", () => {
    expect(getRoundName(0, 5)).toBe("Ronda 1");
    expect(getRoundName(1, 5)).toBe("Ronda 2");
  });
});

// ─── TEST 3: getCampeon ───────────────────────────────────────
describe("getCampeon", () => {
  test("retorna el equipo local cuando gana la final", () => {
    const rounds = [[{ local: "River", visita: "Boca", golLocal: 2, golVisita: 1, eventos: [] }]];
    expect(getCampeon(rounds)).toBe("River");
  });

  test("retorna el equipo visitante cuando gana la final", () => {
    const rounds = [[{ local: "River", visita: "Boca", golLocal: 0, golVisita: 3, eventos: [] }]];
    expect(getCampeon(rounds)).toBe("Boca");
  });

  test("retorna null cuando la final terminó en empate", () => {
    const rounds = [[{ local: "River", visita: "Boca", golLocal: 1, golVisita: 1, eventos: [] }]];
    expect(getCampeon(rounds)).toBeNull();
  });

  test("retorna null cuando la final no tiene resultado cargado", () => {
    const rounds = [[{ local: "River", visita: "Boca", golLocal: null, golVisita: null, eventos: [] }]];
    expect(getCampeon(rounds)).toBeNull();
  });

  test("retorna null para rounds vacío", () => {
    expect(getCampeon([])).toBeNull();
    expect(getCampeon(null)).toBeNull();
  });
});
