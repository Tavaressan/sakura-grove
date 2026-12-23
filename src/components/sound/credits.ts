// Every sound file the site serves (public/sound/), with where it came from. The rest
// of the sound is made in the browser (engine.ts): no file.

export type SoundFile = {
  file: string;
  title: string;
  author: string;
  source: string;
  licence: string;
  link: string;
  changes: string;
};

export const SOUND_FILES: readonly SoundFile[] = [
  {
    file: "gymnopedie-1.m4a",
    title: "Gymnopédie No. 1 (Erik Satie)",
    author: "Robin Alciatore, for Musopen",
    source: "Wikimedia Commons",
    // The file page reads {{PD-author|Robin Alciatore}}, "Public domain music from
    // musopen.com"; checked on 2026-12-23. Musopen asks, as a courtesy, for credit.
    licence: "Public domain",
    link: "https://commons.wikimedia.org/wiki/File:Erik_Satie_-_gymnopedies_-_la_1_ere._lent_et_douloureux.ogg",
    changes: "the first 1.5 s of silence cut; mono, AAC at 64 kb/s",
  },
];

export const MUSIC = SOUND_FILES[0];
