import { ArrowUpRight, Car, Volume2, VolumeX } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { CopyButton } from '@/components/motion/copy-button';
import { NumberTicker } from '@/components/motion/number-ticker';
import { SharedLayoutBg } from '@/components/motion/shared-layout-bg';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/motion/tabs';
import { TiltCard } from '@/components/motion/tilt-card';
import { SPRING_LAYOUT } from '@/lib/ease';
import { createPlayer } from '../../music/player.js';
import { contacts, kinds, projects, skills, type Kind, type Project } from './content';

const PAPER = '#fff3ea';

function Lake() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let stop: (() => void) | undefined, gone = false;
    // three.js loads after the words are on screen; without it the CSS sunset stays
    import('./scene').then(async ({ createScene }) => {
      await Promise.race([document.fonts.load('700 40px "Barlow Condensed"'), new Promise(r => setTimeout(r, 2000))]).catch(() => {});
      if (gone || !ref.current) return;
      stop = createScene(ref.current, PAPER, matchMedia('(prefers-reduced-motion: reduce)').matches); setReady(true);
    }).catch(e => console.warn('3D header unavailable.', e));
    return () => { gone = true; stop?.(); };
  }, []);
  return <canvas ref={ref} aria-hidden="true" className={`absolute inset-0 size-full transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`} />;
}

// Off until someone asks for it
function MusicButton() {
  const player = useRef<ReturnType<typeof createPlayer>>(null);
  const [on, setOn] = useState(false);
  const toggle = () => {
    player.current ??= createPlayer('music/campfire.mp3');
    on ? player.current.stop() : player.current.play(); setOn(!on);
  };
  const Icon = on ? Volume2 : VolumeX;
  return <button type="button" onClick={toggle} aria-label="Music" aria-pressed={on} title={on ? 'Turn music off' : 'Turn music on'} className="link grid min-h-11 min-w-11 cursor-pointer place-items-center"><Icon aria-hidden="true" className="size-5.5" /></button>;
}

const Action = ({ p, className }: { p: Project; className: string }) => (
  <span className={`mt-auto flex items-center gap-1 font-medium underline-offset-4 group-hover:underline ${className}`}>{p.action}<ArrowUpRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></span>
);

function Featured() {
  return (
    <ul className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2">
      {projects.map(p => p.stat && (
        <li key={p.id}>
          <TiltCard max={4} glare={false} className="h-full">
            <a href={p.href} target="_blank" rel="noopener" className="group flex h-full flex-col rounded-2xl bg-foreground p-6 text-background sm:p-8">
              <h3 className="font-head text-[32px] leading-[1.1] font-bold">{p.name}</h3>
              <p className="mt-2 flex flex-wrap items-baseline gap-x-2 font-head text-2xl font-semibold text-[#ffd866]"><span aria-hidden="true">★</span><span className="text-[44px] leading-none font-bold"><NumberTicker value={p.stat[0]} locale="en-US" /></span> {p.stat[1]}</p>
              <p className="mt-3 mb-6 max-w-[52ch] text-lg leading-normal">{p.text}</p>
              <Action p={p} className="text-[#ffb59e]" />
            </a>
          </TiltCard>
        </li>
      ))}
    </ul>
  );
}

function Card({ p }: { p: Project }) {
  const reduce = useReducedMotion();
  return (
    <motion.li layout={!reduce} transition={SPRING_LAYOUT} initial={reduce ? false : { opacity: 0, scale: .96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: .12 } }}>
      <TiltCard max={6} glare={false} className="h-full">
        <a href={p.href} target="_blank" rel="noopener" className="group flex h-full flex-col rounded-2xl bg-card p-6">
          <h3 className="font-head text-[28px] leading-[1.1] font-bold">{p.name}</h3>
          {p.stat && <p className="mt-1 font-head text-xl font-semibold text-primary"><span aria-hidden="true">★ </span><NumberTicker value={p.stat[0]} locale="en-US" /> {p.stat[1]}</p>}
          <p className="mt-2 mb-5 max-w-[52ch]">{p.text}</p>
          <Action p={p} className="text-primary" />
        </a>
      </TiltCard>
    </motion.li>
  );
}

function Work() {
  const [kind, setKind] = useState<Kind>('All');
  const shown = projects.filter(p => kind === 'All' || p.kind === kind);
  return (
    <section id="work" className="wrap pt-6 pb-20">
      <h2>Featured</h2>
      <Featured />
      <Tabs value={kind} onValueChange={setKind} className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <h2>All projects</h2>
          <TabsList wrapperClassName="w-auto" aria-label="Filter projects" className="bg-card">
            {kinds.map(k => <TabsTrigger key={k} value={k} className="min-h-11 px-2 text-base min-[375px]:px-4">{k}</TabsTrigger>)}
          </TabsList>
        </div>
        <TabsContent value={kind} className="mt-7">
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout" initial={false}>
              {shown.map(p => <Card key={p.id} p={p} />)}
            </AnimatePresence>
          </ul>
        </TabsContent>
      </Tabs>
    </section>
  );
}

// A line of pines across the top of the contact band
const pines = Array.from({ length: 64 }, (_, i) => {
  const r = (n: number) => { const s = Math.sin(i * 12.9 + n * 78.2) * 43758.5; return s - Math.floor(s); };
  const x = i * 19 + r(1) * 10, h = 42 + r(2) * 62, w = 9 + h * .13, y = 121;
  return [0, .24, .48].map((k, j) => `M${(x - w * (1 - j * .22)).toFixed(1)} ${(y - h * k).toFixed(1)}L${x.toFixed(1)} ${(y - h * (k + .52)).toFixed(1)}L${(x + w * (1 - j * .22)).toFixed(1)} ${(y - h * k).toFixed(1)}Z`).join('');
}).join('') + 'M0 104H1240V122H0Z';

export function App() {
  return (
    <>
      <a href="#work" className="skip">Skip to work</a>
      <header className="hero relative isolate flex flex-col overflow-hidden text-[#fff6e0]">
        <div className="absolute inset-0 -z-10"><Lake /></div>
        <nav aria-label="Main" className="wrap flex w-full items-center gap-1 py-3 font-head text-lg font-semibold">
          <a href="#top" className="link -ml-3 mr-auto text-[22px] font-bold">Mike Chen</a>
          <a href="#work" className="link">Work</a><a href="#about" className="link">About</a><a href="#contact" className="link">Contact</a>
          <MusicButton />
        </nav>
        <div className="wrap w-full pt-[clamp(12px,3.5vh,44px)]">
          <h1>Hi, I'm Mike Chen</h1>
          <p className="mt-2 font-head text-2xl leading-tight font-semibold">Software engineer, UC Santa Cruz grad</p>
          <p className="mt-3 max-w-[44ch] text-lg leading-normal">I build web apps, APIs, and Discord bots. One of them got 4,000 signups in its first day.</p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <a className="btn solid" href="#work">See my work</a>
            <a className="btn" href="Mike_Chen_Resume.pdf" target="_blank" rel="noopener">Resume</a>
            <a className="btn" href="drive/index.html"><Car aria-hidden="true" className="size-5" />Take the 3D drive</a>
          </div>
        </div>
      </header>

      <main>
        <Work />

        <section id="about" className="bg-[#ffd9c2]">
          <div className="wrap grid grid-cols-1 gap-x-16 gap-y-10 py-20 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <div>
              <h2>About</h2>
              <div className="mt-5 max-w-[58ch] space-y-4 text-lg">
                <p>I finished my computer science degree at UC Santa Cruz in June 2026. I mostly work on backends, and I use React for the front end.</p>
                <p>In summer 2026 I interned at <strong>FlyRank AI</strong>, where I built a usage tracking and billing API and connected it to Stripe. Before that I was at <strong>GBCS Group</strong>, writing Django endpoints for a fleet management dashboard.</p>
                <p>In my own time I make Discord bots and small websites, mostly for people who play osu! and MCC Island.</p>
              </div>
            </div>
            <div>
              <h2>Tech I use</h2>
              <dl className="mt-5">
                {skills.map(([name, list]) => (
                  <div key={name} className="grid grid-cols-[100px_minmax(0,1fr)] gap-4 border-t border-foreground/20 py-3 sm:grid-cols-[130px_minmax(0,1fr)]">
                    <dt className="font-head text-xl font-bold">{name}</dt><dd className="leading-normal">{list}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>
      </main>

      <footer id="contact" className="bg-[#25213f] text-[#fff3ea]">
        <svg viewBox="0 0 1200 121" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className="block h-[121px] w-full bg-[#ffd9c2]"><path d={pines} fill="#25213f" /></svg>
        <div className="wrap grid grid-cols-1 gap-x-16 gap-y-8 pt-10 pb-12 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div>
            <h2>Get in touch</h2>
            <p className="mt-4 max-w-[40ch] text-lg">I'm open to remote jobs or relocating. Send me an email or a Discord message.</p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <a className="btn" href="Mike_Chen_Resume.pdf" target="_blank" rel="noopener">Resume</a>
              <a className="btn" href="https://github.com/mikechen04" target="_blank" rel="noopener">GitHub</a>
              <a className="btn" href="https://www.linkedin.com/in/mikechen04/" target="_blank" rel="noopener">LinkedIn</a>
            </div>
          </div>
          <SharedLayoutBg as="ul" inset={0} pillClassName="bg-white/10">
            {contacts.map(([name, value]) => (
              <li key={name} className="px-4 py-2.5">
                <div className="flex items-center gap-4">
                  <span className="min-w-0 flex-1 text-lg break-words"><span className="block text-[15px] text-[#d8cfe6]">{name}</span>{value}</span>
                  <CopyButton value={value} showLabel labels={{ copy: 'Copy', copied: 'Copied' }} className="h-11 border-[#fff3ea]/50 px-4 text-base text-[#fff3ea] hover:bg-[#fff3ea] hover:text-[#25213f]" />
                </div>
              </li>
            ))}
          </SharedLayoutBg>
          <p className="text-[15px] text-[#d8cfe6] md:col-span-2">&copy; 2026 Mike Chen. Built with <a className="underline" href="https://threejs.org/" target="_blank" rel="noopener">three.js</a>, <a className="underline" href="https://beui.dev/" target="_blank" rel="noopener">beUI</a>, and <a className="underline" href="https://pages.github.com/" target="_blank" rel="noopener">GitHub Pages</a>. Music by <a className="underline" href="https://opengameart.org/content/a-small-fire-will-do-calming-loop" target="_blank" rel="noopener">Cal McEachern</a>.</p>
        </div>
      </footer>
    </>
  );
}
