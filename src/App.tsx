import { useEffect, useRef, useState } from 'react';
import { Game, HudState, Mode } from './game/Game';
import { loadTextures, TexSet } from './game/assets';
import { CHARS, CharId } from './game/Fighter';
import Hud from './components/Hud';

type Screen = 'loading' | 'menu' | 'fight';

const TOUCH_BTNS: { code: string; label: string; cls: string }[] = [
  { code: 'KeyU', label: 'LP', cls: 'bg-red-500/70' },
  { code: 'KeyI', label: 'HP', cls: 'bg-red-700/70' },
  { code: 'KeyL', label: 'SP', cls: 'bg-purple-600/70' },
  { code: 'KeyJ', label: 'LK', cls: 'bg-sky-500/70' },
  { code: 'KeyK', label: 'HK', cls: 'bg-sky-700/70' },
  { code: 'KeyO', label: 'SUP', cls: 'bg-yellow-500/80' },
];

function TouchPad({ game }: { game: Game }) {
  const bind = (code: string) => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); game.setVirtual(code, true); },
    onPointerUp: () => game.setVirtual(code, false),
    onPointerLeave: () => game.setVirtual(code, false),
    onPointerCancel: () => game.setVirtual(code, false),
  });
  const dir = (code: string, label: string, cls: string) => (
    <button {...bind(code)} className={`absolute w-14 h-14 rounded-xl bg-white/15 border border-white/30 text-xl font-bold active:bg-white/40 ${cls}`}>{label}</button>
  );
  return (
    <div className="absolute inset-x-0 bottom-20 flex justify-between px-4 pointer-events-auto touch-none md:hidden">
      <div className="relative w-44 h-44">
        {dir('KeyW', '▲', 'left-[60px] top-0')}
        {dir('KeyS', '▼', 'left-[60px] bottom-0')}
        {dir('KeyA', '◀', 'left-0 top-[60px]')}
        {dir('KeyD', '▶', 'right-0 top-[60px]')}
      </div>
      <div className="grid grid-cols-3 gap-2 self-end">
        {TOUCH_BTNS.map((b) => (
          <button key={b.code} {...bind(b.code)} className={`w-14 h-14 rounded-full border-2 border-white/60 font-comic text-lg active:scale-90 ${b.cls}`}>{b.label}</button>
        ))}
      </div>
    </div>
  );
}

function FightScreen({ tex, cfg, onExit }: { tex: TexSet; cfg: { p1: CharId; p2: CharId; mode: Mode; level: number }; onExit: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [hud, setHud] = useState<HudState | null>(null);

  useEffect(() => {
    const g = new Game(ref.current!, tex, cfg, setHud);
    gameRef.current = g;
    return () => { g.dispose(); gameRef.current = null; };
  }, [tex, cfg]);

  const g = gameRef.current;
  return (
    <div className="relative w-full h-full">
      <div ref={ref} className="absolute inset-0" />
      {hud && <Hud h={hud} />}
      {g && <TouchPad game={g} />}
      <div className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[11px] md:text-xs text-white/70 bg-black/40 px-3 py-0.5 rounded hidden md:block whitespace-nowrap">
        {cfg.mode === '2p'
          ? 'P1: WASD move · U/I punch · J/K kick · L special · O super   |   P2: Arrows · Num4/5 punch · Num1/2 kick · Num3 special · Num6 super   |   Esc pause'
          : 'WASD/Arrows move · W jump · S crouch · hold BACK to block · U/I punch · J/K kick · L special (or ↓↘→+P) · O super · Esc pause'}
      </div>
      {hud?.paused && !hud.matchOver && (
        <div className="absolute inset-0 flex items-end justify-center pb-[22%] pointer-events-none">
          <div className="flex gap-3 pointer-events-auto">
            <button onClick={() => { if (g) g.paused = false; }} className="font-comic text-2xl px-6 py-2 bg-red-600 border-2 border-white -skew-x-12 hover:bg-red-500">RESUME</button>
            <button onClick={onExit} className="font-comic text-2xl px-6 py-2 bg-slate-800 border-2 border-white -skew-x-12 hover:bg-slate-700">MAIN MENU</button>
          </div>
        </div>
      )}
      {hud?.matchOver && (
        <div className="absolute inset-0 flex items-end justify-center pb-[18%]">
          <div className="flex gap-3">
            <button onClick={() => g?.rematch()} className="font-comic text-3xl px-8 py-2 bg-red-600 border-2 border-white -skew-x-12 hover:bg-red-500 shadow-[4px_4px_0_#120818]">REMATCH</button>
            <button onClick={onExit} className="font-comic text-3xl px-8 py-2 bg-slate-800 border-2 border-white -skew-x-12 hover:bg-slate-700 shadow-[4px_4px_0_#120818]">CHARACTER SELECT</button>
          </div>
        </div>
      )}
    </div>
  );
}

function CharCard({ id, selected, onClick, label, color }: { id: CharId; selected: boolean; onClick: () => void; label: string; color: string }) {
  const c = CHARS[id];
  return (
    <button
      onClick={onClick}
      className={`relative w-36 h-48 md:w-48 md:h-64 overflow-hidden border-4 -skew-x-6 transition-all ${selected ? 'scale-105' : 'opacity-60 hover:opacity-90'}`}
      style={{ borderColor: selected ? color : '#ffffff40', boxShadow: selected ? `0 0 30px ${color}` : 'none' }}
    >
      <img src={c.portrait} alt={c.name} className="absolute inset-0 w-full h-full object-cover skew-x-6 scale-110" />
      <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black via-black/70 to-transparent text-left skew-x-6">
        <div className="font-comic ink text-2xl md:text-3xl italic leading-none">{c.name}</div>
        <div className="text-xs md:text-sm text-white/80">{c.title}</div>
      </div>
      {selected && <div className="absolute top-1 left-2 font-comic ink text-xl skew-x-6" style={{ color }}>{label}</div>}
    </button>
  );
}

function Menu({ onStart }: { onStart: (cfg: { p1: CharId; p2: CharId; mode: Mode; level: number }) => void }) {
  const [p1, setP1] = useState<CharId>('hero');
  const [p2, setP2] = useState<CharId>('champ');
  const [mode, setMode] = useState<Mode>('cpu');
  const [level, setLevel] = useState(2);
  return (
    <div className="relative w-full h-full overflow-auto">
      <img src="./tex/arena_bg.jpg" alt="" className="absolute inset-0 w-full h-full object-cover scale-105 blur-[2px] brightness-50" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/80" />
      <div className="relative min-h-full flex flex-col items-center justify-center gap-5 py-8 px-4">
        <div className="text-center">
          <h1 className="font-comic ink-lg text-6xl md:text-8xl italic leading-none">
            <span className="text-[#ff3a2a]">TITAN</span> <span className="text-[#3aa8ff]">TOKON</span>
          </h1>
          <div className="font-comic ink text-xl md:text-2xl text-[#ffe14a] italic mt-1">3D ARENA FIGHTER</div>
        </div>

        <div className="flex items-center gap-6 md:gap-16">
          <div className="flex flex-col items-center gap-2">
            <div className="font-comic ink text-2xl text-[#ff5a3a]">PLAYER 1</div>
            <div className="flex gap-3">
              {(['hero', 'champ'] as CharId[]).map((id) => (
                <CharCard key={id} id={id} selected={p1 === id} onClick={() => setP1(id)} label="P1" color="#ff3a2a" />
              ))}
            </div>
          </div>
          <div className="font-comic ink-lg text-6xl md:text-7xl italic text-white">VS</div>
          <div className="flex flex-col items-center gap-2">
            <div className="font-comic ink text-2xl text-[#3aa8ff]">{mode === '2p' ? 'PLAYER 2' : mode === 'training' ? 'DUMMY' : 'CPU'}</div>
            <div className="flex gap-3">
              {(['hero', 'champ'] as CharId[]).map((id) => (
                <CharCard key={id} id={id} selected={p2 === id} onClick={() => setP2(id)} label={mode === '2p' ? 'P2' : 'CPU'} color="#3aa8ff" />
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          {([['cpu', 'VS CPU'], ['2p', '2 PLAYERS'], ['training', 'TRAINING']] as [Mode, string][]).map(([m, l]) => (
            <button key={m} onClick={() => setMode(m)} className={`font-comic text-xl md:text-2xl px-5 py-1.5 border-2 -skew-x-12 ${mode === m ? 'bg-[#ffe14a] text-black border-white' : 'bg-black/50 border-white/40 hover:bg-black/70'}`}>{l}</button>
          ))}
        </div>
        {mode === 'cpu' && (
          <div className="flex items-center gap-2">
            <span className="font-comic text-xl">CPU LEVEL</span>
            {[1, 2, 3].map((l) => (
              <button key={l} onClick={() => setLevel(l)} className={`font-comic text-lg w-24 py-1 border-2 -skew-x-12 ${level === l ? 'bg-red-600 border-white' : 'bg-black/50 border-white/40'}`}>{['EASY', 'NORMAL', 'HARD'][l - 1]}</button>
            ))}
          </div>
        )}

        <button onClick={() => onStart({ p1, p2, mode, level })} className="font-comic ink text-4xl md:text-5xl px-14 py-3 bg-gradient-to-r from-red-600 to-orange-500 border-4 border-white -skew-x-12 hover:scale-105 transition shadow-[6px_6px_0_#120818] italic">
          FIGHT!
        </button>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-1 text-sm text-white/85 bg-black/50 border border-white/20 px-5 py-3 rounded max-w-3xl">
          <div><b className="text-[#ffe14a]">WASD / Arrows</b> move</div>
          <div><b className="text-[#ffe14a]">W</b> jump · <b className="text-[#ffe14a]">S</b> crouch</div>
          <div><b className="text-[#ffe14a]">Hold back</b> block</div>
          <div><b className="text-[#ffe14a]">U / I</b> light / heavy punch</div>
          <div><b className="text-[#ffe14a]">J / K</b> light / heavy kick</div>
          <div><b className="text-[#ffe14a]">L</b> or <b className="text-[#ffe14a]">↓↘→+P</b> special</div>
          <div><b className="text-[#ffe14a]">O</b> super (1 bar)</div>
          <div><b className="text-[#ffe14a]">↓+HP</b> launcher · <b className="text-[#ffe14a]">↓+HK</b> sweep</div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('loading');
  const [tex, setTex] = useState<TexSet | null>(null);
  const [cfg, setCfg] = useState<{ p1: CharId; p2: CharId; mode: Mode; level: number } | null>(null);

  useEffect(() => {
    loadTextures().then((t) => { setTex(t); setScreen('menu'); });
  }, []);

  return (
    <div className="w-full h-full bg-[#07060c]">
      {screen === 'loading' && (
        <div className="w-full h-full flex flex-col items-center justify-center gap-4">
          <div className="font-comic ink-lg text-6xl italic"><span className="text-[#ff3a2a]">TITAN</span> <span className="text-[#3aa8ff]">TOKON</span></div>
          <div className="w-64 h-2 bg-white/10 overflow-hidden"><div className="h-full w-1/2 bg-[#ffe14a] animate-pulse" /></div>
          <div className="text-white/60">Projecting textures…</div>
        </div>
      )}
      {screen === 'menu' && <Menu onStart={(c) => { setCfg(c); setScreen('fight'); }} />}
      {screen === 'fight' && tex && cfg && <FightScreen tex={tex} cfg={cfg} onExit={() => setScreen('menu')} />}
    </div>
  );
}
