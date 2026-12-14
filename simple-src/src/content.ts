// All the words and links on the simple page that change over time.
export const kinds = ['All', 'Websites', 'Discord bots', 'Tools'] as const;
export type Kind = (typeof kinds)[number];
export type Project = { id: string; kind: Kind; name: string; text: string; href: string; action: string; stat?: [number, string]; star?: boolean };

export const projects: Project[] = [
  { id: 'circle', kind: 'Websites', name: 'circle e-friend finder', stat: [4000, 'signups at launch'], star: true, text: "A place for osu! players to find friends and chat. It's retired now, but the site is still up to look at.", href: 'https://osu.aheriez.cafe/', action: 'Visit circle' },
  { id: 'island', kind: 'Websites', name: 'MCCI Island Exchange Tracker', text: 'Finds items on the MCC Island market that are listed below their usual price, so you can flip them.', href: 'https://mikechen04.github.io/IEtracker/', action: 'Open the tracker' },
  { id: 'deranker', kind: 'Websites', name: 'deranker checker', text: 'Type in an osu! username to see roughly how many of their plays are on score v2.', href: 'https://deranker.aheriez.cafe', action: 'Check a player' },
  { id: 'anime', kind: 'Websites', name: 'SharedAnime', text: "Add your friends' MyAnimeList or AniList usernames and see which anime you've all finished.", href: 'https://anime.aheriez.cafe/', action: 'Open SharedAnime' },
  { id: 'compat', kind: 'Websites', name: 'Ultimate Compatibility Test', text: 'Type in two osu! usernames and get a compatibility score. Totally accurate, of course.', href: 'https://compatibility.aheriez.cafe/', action: 'Take the test' },
  { id: 'bba', kind: 'Discord bots', name: 'BBA Statistics Bot', stat: [200, 'current users'], text: 'Looks up Battle Box Arena stats from MCC Island, compares two players, and keeps leaderboards.', href: 'https://github.com/mikechen04/bba-statistics', action: 'View on GitHub' },
  { id: 'gacha', kind: 'Discord bots', name: 'osu! Gacha Helper', stat: [10, 'current users'], text: 'Works out which osu! gacha maps are worth farming and messages you when something is listed cheap.', href: 'https://github.com/mikechen04/osugacha-helper', action: 'View on GitHub' },
  { id: 'mikebot', kind: 'Discord bots', name: 'MikeBot', text: 'Does the small stuff in a server, like coin flips, dice rolls, avatars, and a magic 8 ball.', href: 'https://github.com/mikechen04/mike-bot', action: 'View on GitHub' },
  { id: 'video', kind: 'Tools', name: 'videotools', text: 'Downloads videos from YouTube, TikTok, and other sites as MP3 or MP4. It can trim them too.', href: 'https://github.com/mikechen04/videotools', action: 'View on GitHub' },
];

export const skills = [
  ['Languages', 'Python, JavaScript, TypeScript, C, SQL'],
  ['Backend', 'FastAPI, Django REST, Flask, Node.js, GraphQL, OAuth, Stripe'],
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
