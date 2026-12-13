// All the words and links on the simple page that change over time.
export const kinds = ['All', 'Websites', 'Discord bots', 'Tools'] as const;
export type Kind = (typeof kinds)[number];
export type Project = { id: string; kind: Kind; name: string; text: string; href: string; action: string; stat?: [number, string] };

// id is the poster's file name in public/posters
export const projects: Project[] = [
  { id: 'circle', kind: 'Websites', name: 'circle e-friend finder', stat: [4000, 'signups at launch'], text: 'A cozy social hub for osu! players to meet, connect, and find new friends. Now retired.', href: 'https://circle.aheriez.cafe/', action: 'Visit circle' },
  { id: 'island', kind: 'Websites', name: 'MCCI Island Exchange Tracker', text: 'Market flipping and tracking tool for MCCI players.', href: 'https://mikechen04.github.io/IEtracker/', action: 'Open the tracker' },
  { id: 'deranker', kind: 'Websites', name: 'deranker checker', text: "Calculate an osu! player's scorev2 playcount quickly and accurately.", href: 'https://deranker.aheriez.cafe', action: 'Check a player' },
  { id: 'anime', kind: 'Websites', name: 'SharedAnime', text: 'Find the anime your entire group has all watched together.', href: 'https://anime.aheriez.cafe/', action: 'Open SharedAnime' },
  { id: 'compat', kind: 'Websites', name: 'Ultimate Compatibility Test', text: 'Compare two osu! players and calculate their compatibility score.', href: 'https://compatibility.aheriez.cafe/', action: 'Take the test' },
  { id: 'bba', kind: 'Discord bots', name: 'BBA Statistics Bot', stat: [200, 'current users'], text: 'Slash commands for live stat cards, head-to-head comparisons, and leaderboards.', href: 'https://github.com/mikechen04/bba-statistics', action: 'View on GitHub' },
  { id: 'mikebot', kind: 'Discord bots', name: 'MikeBot', text: 'General-purpose Discord bot with quality-of-life commands.', href: 'https://github.com/mikechen04/mike-bot', action: 'View on GitHub' },
  { id: 'video', kind: 'Tools', name: 'videotools', text: 'Download and trim videos from YouTube, TikTok, and more as MP3 or MP4.', href: 'https://github.com/mikechen04/videotools', action: 'View on GitHub' },
];

export const skills = [
  ['Languages', 'Python, JavaScript, TypeScript, C'],
  ['Backend', 'FastAPI, Django REST, Flask, GraphQL, OAuth, Stripe'],
  ['Frontend', 'React'],
  ['Data', 'PostgreSQL, SQLite, Firebase'],
  ['Shipping', 'Docker, Cloud Run, GitHub Actions, Git'],
  ['Coursework', 'Data structures and algorithms, artificial intelligence, natural language processing, computer architecture'],
] as const;

export const contacts = [
  ['Discord', 'aheriez'],
  ['Personal email', '1027mikechen@gmail.com'],
  ['UCSC email', 'mimichen@ucsc.edu'],
] as const;

const badge = (path: string, alt: string) => ({ src: `https://api.statusbadges.me/badge/${path}style=for-the-badge`, alt });
export const badges = [
  badge('status/153640661554298880?simple=true&', 'Discord status'),
  badge('vscode/153640661554298880?', 'VS Code activity'),
  badge('playing/153640661554298880?', 'Game being played'),
  badge('spotify/153640661554298880?', 'Spotify activity'),
];
