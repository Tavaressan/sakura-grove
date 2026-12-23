import { MUSIC } from "./credits";

/** The music's credit, beside the bird's at the horizon. */
export function SoundCredit() {
  return (
    <>
      Music: <a href={MUSIC.link}>{MUSIC.title}</a>, played by {MUSIC.author},{" "}
      {MUSIC.licence.toLowerCase()}.
    </>
  );
}
