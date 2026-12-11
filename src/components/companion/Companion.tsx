import styles from "./companion.module.css";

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
 * where the bird rests. It needs neither the scene nor scripting.
 */
export function Companion() {
  return (
    <section
      id="companion"
      className={styles.companion}
      aria-labelledby="companion-title"
    >
      <h2 id="companion-title" className="visually-hidden">
        The companion
      </h2>
      <details className={styles.details}>
        <summary className={styles.summary}>Meet the rolinha</summary>
        <div className={styles.panel}>
          <p>
            The small bird on the sakura branch is the rolinha, the companion of
            this grove.
          </p>
          <p>
            You will be able to ask it, in writing, about Vitor&rsquo;s work.
            That conversation is not available yet.
          </p>
          <p className={styles.credit}>
            <BirdCredit />
          </p>
        </div>
      </details>
    </section>
  );
}
