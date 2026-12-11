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
      , resized, with the animation trimmed.
    </>
  );
}

/**
 * The way to the companion: plain HTML at the end of the journey, below the branch
 * where the bird rests. It opens without the scene, and without scripting. A Server
 * Component: it takes the examples from the corpus, which stays out of the page.
 */
export function Companion({ projects }: { projects: readonly ProjectLink[] }) {
  return (
    <section
      id="companion"
      className={styles.companion}
      aria-labelledby="companion-title"
    >
      <h2 id="companion-title" className="visually-hidden">
        The companion
      </h2>
      <button
        type="button"
        className={styles.control}
        popoverTarget="companion-panel"
        aria-haspopup="dialog"
      >
        Ask the rolinha
      </button>
      <Conversation starters={starterQuestions(CORPUS)} projects={projects} />
    </section>
  );
}
