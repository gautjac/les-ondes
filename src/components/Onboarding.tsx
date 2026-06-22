import { useState } from "react";

interface Props {
  onDone: () => void;
}

const STEPS = [
  {
    glyph: "◎",
    title: "Les Ondes",
    body: "Un petit poste de radio internet. Des milliers de stations du monde, captées en un clic — et une recherche qui trouve vraiment.",
  },
  {
    glyph: "⌕",
    title: "Cherche comme tu parles",
    body: "Par nom, genre, pays, langue… ou par ambiance : « jazz manouche », « radio acadienne », « ambient pour la nuit ». Les chips rapides t'ouvrent les portes.",
  },
  {
    glyph: "★",
    title: "Tes ondes à toi",
    body: "Touche l'étoile pour garder une station dans ta bande de favorites. Les Ondes se souvient de ta dernière écoute et de ton volume.",
  },
];

export function Onboarding({ onDone }: Props) {
  const [i, setI] = useState(0);
  const step = STEPS[i];
  const last = i === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-cabinet-deep/85 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-cabinet-edge cabinet-grain shadow-cabinet animate-riseIn">
        <div className="h-1 w-full bg-gradient-to-r from-transparent via-dial to-transparent" />
        <div className="p-6 text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-cabinet-deep text-3xl text-dial shadow-dial">
            {step.glyph}
          </div>
          <h2 className="mt-4 font-dial text-2xl font-bold text-dial-glow dial-glow">
            {step.title}
          </h2>
          <p className="mt-2 text-[14px] leading-relaxed text-dust">{step.body}</p>

          <div className="mt-5 flex items-center justify-center gap-1.5">
            {STEPS.map((_, k) => (
              <span
                key={k}
                className={`h-1.5 rounded-full transition-all ${
                  k === i ? "w-5 bg-dial" : "w-1.5 bg-cabinet-edge"
                }`}
              />
            ))}
          </div>

          <div className="mt-5 flex items-center justify-between gap-3">
            <button
              onClick={onDone}
              className="text-[12px] text-muted hover:text-dust transition-colors"
            >
              Passer
            </button>
            <button
              onClick={() => (last ? onDone() : setI((n) => n + 1))}
              className="rounded-lg bg-gradient-to-b from-dial to-dial-warm px-5 py-2 font-dial text-[14px] font-bold text-cabinet shadow-knob transition-transform active:scale-95"
            >
              {last ? "Allumer le poste" : "Suivant"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
