export function generarFixture(equipos) {
  const rounds = [];
  let ronda = [...equipos];
  while (ronda.length > 1) {
    const partidos = [];
    for (let i = 0; i < ronda.length; i += 2)
      if (ronda[i + 1])
        partidos.push({ local: ronda[i], visita: ronda[i + 1], golLocal: null, golVisita: null, eventos: [] });
    rounds.push(partidos);
    ronda = partidos.map(p => p.local);
  }
  return rounds;
}

export function getRoundName(index, total) {
  if (total === 1 || index === total - 1) return "Final";
  if (index === total - 2) return "Semifinal";
  if (index === total - 3) return "Cuartos";
  return `Ronda ${index + 1}`;
}

export function getCampeon(rounds) {
  if (!rounds || rounds.length === 0) return null;
  const final = rounds[rounds.length - 1];
  if (!final || !final[0]) return null;
  const p = final[0];
  if (p.golLocal === null || p.golLocal === undefined) return null;
  if (p.golLocal > p.golVisita) return p.local;
  if (p.golVisita > p.golLocal) return p.visita;
  return null;
}
