import { withBasePath } from "@/basePath";
import { LANG, localePath, TEXTS, type Locale } from "@/i18n/texts";

/** To the same page in the other language, named in that language. */
export function LanguageLink({
  locale,
  path,
}: {
  locale: Locale;
  path: string;
}) {
  const other: Locale = locale === "en" ? "pt" : "en";
  return (
    <a
      className="language-link"
      href={withBasePath(localePath(other, path))}
      hrefLang={LANG[other]}
      lang={LANG[other]}
    >
      {TEXTS[locale].otherLanguage}
    </a>
  );
}
