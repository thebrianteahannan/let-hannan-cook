import { JoinFloats } from "@/components/JoinFloats";

function KitchenRig() {
  return (
    <svg className="h-[min(70vh,560px)] w-full max-w-xl" viewBox="0 0 320 220" aria-hidden>
      <g className="join-rig-orbit" fill="none" stroke="#c4a05a" strokeOpacity="0.4">
        <circle cx="160" cy="118" r="86" strokeWidth="0.6" />
        <circle cx="160" cy="118" r="62" strokeWidth="0.5" strokeDasharray="3 7" />
        <circle cx="160" cy="32" r="3.2" fill="#d46a3a" stroke="none" className="join-rig-node" />
        <circle cx="236" cy="86" r="2.6" fill="#c4a05a" stroke="none" className="join-rig-node" />
        <circle cx="84" cy="86" r="2.6" fill="#4cbf5a" stroke="none" className="join-rig-node" />
        <text x="154" y="22" fill="#e07a3a" fontSize="7" letterSpacing="1.4">
          FLAME
        </text>
        <text x="242" y="90" fill="#c4a05a" fontSize="7" letterSpacing="1.4">
          SALT
        </text>
        <text x="48" y="90" fill="#6fbf4a" fontSize="7" letterSpacing="1.4">
          HERB
        </text>
      </g>
      <path
        className="join-rig-trace"
        d="M40 168 H92 L118 142 H202 L228 168 H280"
        fill="none"
        stroke="#d46a3a"
        strokeOpacity="0.6"
        strokeWidth="1.1"
      />
      <path
        className="join-rig-trace"
        d="M28 118 H70 M250 118 H292"
        fill="none"
        stroke="#c4a05a"
        strokeOpacity="0.45"
        strokeWidth="0.8"
      />
      <g transform="translate(160 128)">
        <ellipse cx="0" cy="22" rx="48" ry="10" fill="#d46a3a" fillOpacity="0.2" />
        <path
          d="M-46 8 C-46 28 -28 38 0 38 C28 38 46 28 46 8"
          fill="#1a2218"
          stroke="#c4a05a"
          strokeWidth="1.6"
        />
        <ellipse cx="0" cy="8" rx="46" ry="12" fill="#10140f" stroke="#d46a3a" strokeWidth="1.8" />
        <ellipse cx="0" cy="8" rx="34" ry="8" fill="none" stroke="#c4a05a" strokeOpacity="0.5" />
        <path d="M-52 6 H-62" stroke="#c4a05a" strokeWidth="2" strokeLinecap="round" />
        <path d="M52 6 H62" stroke="#c4a05a" strokeWidth="2" strokeLinecap="round" />
        <path
          className="join-rig-steam"
          d="M-10 0 C-12 -16 -4 -22 -8 -36"
          fill="none"
          stroke="#f6f0e6"
          strokeOpacity="0.6"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          className="join-rig-steam join-rig-steam-2"
          d="M2 0 C6 -18 -2 -24 4 -40"
          fill="none"
          stroke="#f6f0e6"
          strokeOpacity="0.5"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          className="join-rig-steam join-rig-steam-3"
          d="M12 -2 C16 -16 8 -22 14 -34"
          fill="none"
          stroke="#c4a05a"
          strokeOpacity="0.55"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function JoinStage({
  children,
  status,
}: {
  children: React.ReactNode;
  status: string;
}) {
  return (
    <div className="join-stage relative isolate min-h-[100dvh] overflow-hidden">
      <div className="join-grid" aria-hidden />
      <div className="join-glow" aria-hidden />
      <div className="join-scan" aria-hidden />
      <div className="join-rig flex items-center justify-center opacity-[0.55]" aria-hidden>
        <KitchenRig />
      </div>
      <JoinFloats />

      <div className="join-ticker join-ticker-l" aria-hidden>
        <span>SEAR · REDUCE · DEGLAZE · PLATE · TALLY · FIRE · SEAR · REDUCE · DEGLAZE · PLATE · TALLY · FIRE · </span>
      </div>
      <div className="join-ticker join-ticker-r" aria-hidden>
        <span>BASIL · SALT · FLAME · STEAM · KNIFE · PAN · BASIL · SALT · FLAME · STEAM · KNIFE · PAN · </span>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-between px-4 py-3 font-mono text-[10px] uppercase tracking-[0.28em] text-gold/70">
        <span>House // LAN</span>
        <span className="text-terracotta/90">Swipe · Tally · Cook</span>
        <span>Kitchen OS</span>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-between px-4 py-3 font-mono text-[10px] uppercase tracking-[0.22em] text-gold/50">
        <span>Ready</span>
        <span>{status}</span>
        <span>Local only</span>
      </div>
      <div className="pointer-events-none absolute left-3 top-10 h-8 w-8 border-l border-t border-[#6fbf4a]/50" aria-hidden />
      <div className="pointer-events-none absolute right-3 top-10 h-8 w-8 border-r border-t border-[#6fbf4a]/50" aria-hidden />
      <div className="pointer-events-none absolute bottom-10 left-3 h-8 w-8 border-b border-l border-[#6fbf4a]/50" aria-hidden />
      <div className="pointer-events-none absolute bottom-10 right-3 h-8 w-8 border-b border-r border-[#6fbf4a]/50" aria-hidden />

      <div className="relative z-10 mx-auto flex min-h-[100dvh] max-w-lg flex-col items-center justify-center px-5 py-16">
        {children}
      </div>
    </div>
  );
}
