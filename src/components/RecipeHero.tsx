const palettes: Record<string, [string, string, string]> = {
  italian: ["#C24B2A", "#E8A07A", "#5A6B45"],
  mexican: ["#C45C26", "#E8C35A", "#8A3B32"],
  mediterranean: ["#5A6B45", "#C4A05A", "#C24B2A"],
  asian: ["#8A3B32", "#D4A574", "#5A6B45"],
  indian: ["#C47B2A", "#E8B86D", "#8A3B32"],
  american: ["#6B3A2A", "#D4A574", "#C24B2A"],
  french: ["#7A6B45", "#E8D5A3", "#5A6B45"],
  other: ["#2A241F", "#C4A05A", "#C24B2A"],
};

function hash(s: string) {
  return [...s].reduce((n, c) => n + c.charCodeAt(0), 0);
}

export function RecipeHero({ title, cuisine }: { title: string; cuisine: string }) {
  const [a, b, c] = palettes[cuisine] || palettes.other;
  const n = hash(title);
  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: a }}>
      <div className="absolute -right-8 -top-10 h-56 w-56 rounded-full opacity-40" style={{ background: b }} />
      <div className="absolute -bottom-16 -left-10 h-48 w-48 rounded-full opacity-35" style={{ background: c }} />
      <div
        className="absolute left-1/2 top-[42%] h-36 w-36 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 opacity-80"
        style={{ borderColor: b, background: `${b}55` }}
      />
      <div
        className="absolute left-[28%] top-[28%] h-3 w-16 rotate-[-24deg] rounded-full opacity-70"
        style={{ background: c, transform: `rotate(${(n % 40) - 20}deg)` }}
      />
      <div className="absolute left-[58%] top-[30%] h-3 w-12 rotate-12 rounded-full opacity-70" style={{ background: b }} />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/45 to-transparent px-5 pb-4 pt-16">
        <p className="font-serif text-3xl leading-tight text-white">{title}</p>
      </div>
    </div>
  );
}
