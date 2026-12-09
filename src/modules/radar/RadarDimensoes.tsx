// src/modules/radar/RadarDimensoes.tsx (NOVO)
import type { Dimensoes } from "@/services/radar/scoreRisco";

const EIXOS: [keyof Dimensoes, string][] = [
  ["frequencia", "Frequência"],
  ["notas", "Notas"],
  ["tendencia", "Tendência"],
  ["engajamento", "Engajamento"],
  ["justificativas", "Justificativas"],
];

export function RadarDimensoes({
  d,
  size = 220,
}: {
  d: Dimensoes;
  size?: number;
}) {
  const c = size / 2,
    r = c - 34;
  const ponto = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / EIXOS.length - Math.PI / 2;
    return [c + Math.cos(a) * r * (v / 100), c + Math.sin(a) * r * (v / 100)];
  };
  const poli = (f: (i: number) => number) =>
    EIXOS.map((_, i) => ponto(i, f(i)).join(",")).join(" ");

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={EIXOS.map(([k, l]) => `${l}: ${d[k]}`).join(", ")}
    >
      {[25, 50, 75, 100].map((v) => (
        <polygon
          key={v}
          points={poli(() => v)}
          fill="none"
          className="stroke-slate-200"
        />
      ))}
      <polygon
        points={poli((i) => d[EIXOS[i][0]])}
        className="fill-rose-500/20 stroke-rose-500 animate-scale-in"
        strokeWidth={2}
      />
      {EIXOS.map(([, label], i) => {
        const [x, y] = ponto(i, 122);
        return (
          <text
            key={label}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-slate-500 text-[10px] font-semibold"
          >
            {label}
          </text>
        );
      })}
    </svg>
  );
}
