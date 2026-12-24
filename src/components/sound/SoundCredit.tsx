import { TEXTS, type Locale } from "@/i18n/texts";
import { MUSIC } from "./credits";

/** The music's credit, beside the bird's at the horizon. */
export function SoundCredit({ locale }: { locale: Locale }) {
  const { horizon } = TEXTS[locale];
  return (
    <>
      {horizon.music} <a href={MUSIC.link}>{MUSIC.title}</a>, {horizon.musicBy}{" "}
      {MUSIC.author}, {horizon.musicFor}, {horizon.musicLicence}.
    </>
  );
}
