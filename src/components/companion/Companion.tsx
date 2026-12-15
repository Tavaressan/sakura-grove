import type { CSSProperties } from "react";
import { WAYPOINTS } from "@/components/experience/camera/waypoints";
import { CORPUS, starterQuestions } from "@/content/companion";
import styles from "./companion.module.css";
import { Conversation, type ProjectLink } from "./Conversation";

/** Attribution that the license of the bird model asks for (public/models/companion/LICENSE.md). */
export function BirdCredit() {
  return (
    <>
      Bird:{" "}
      <a href="https://sketchfab.com/3d-models/bird-orange-0d31748606c2499fb652c0c1052b7cfa">
        Bird Orange
      </a>{" "}
      by Wen Yeh,{" "}
      <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">
        CC BY-NC-SA 4.0
      </a>
      , adapted: resized, smoothed, perched, with the animation trimmed.
    </>
  );
}

/** Where the bird is in the journey (companion.module.css). */
const PLACE = {
  "--at": WAYPOINTS.find((w) => w.id === "companion")?.at,
} as CSSProperties;

/**
 * The companion: plain HTML near the end of the journey, beside the bird. It opens
 * without the scene, and without scripting. A Server Component: it takes the examples
 * from the corpus, which stays out of the page.
 */
export function Companion({
  title,
  projects,
}: {
  title: string;
  projects: readonly ProjectLink[];
}) {
  return (
    <section
      id="companion"
      className={styles.companion}
      style={PLACE}
      aria-labelledby="companion-title"
    >
      <Conversation starters={starterQuestions(CORPUS)} projects={projects}>
        <h2 id="companion-title">{title}</h2>
        <p>I answer questions about Vitor&rsquo;s work.</p>
      </Conversation>
    </section>
  );
}
