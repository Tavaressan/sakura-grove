import { SceneStage } from "@/components/experience/runtime/SceneStage";

// Server Component: all essential identity and navigation is plain HTML.
// The 3D scene is a purely decorative layer mounted by a client boundary.
export default function Home() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <a className="site-mark" href="#arrival">
          Vitor Tavares
        </a>
        <nav aria-label="Primary">
          <ul>
            <li>
              <a href="#arrival">Arrival</a>
            </li>
            <li>
              <a href="#about">About the prototype</a>
            </li>
            <li>
              <a href="https://github.com/Tavaressan/sakura-grove">Source</a>
            </li>
          </ul>
        </nav>
      </header>
      <main id="main">
        <section id="arrival" className="hero" aria-labelledby="hero-title">
          <SceneStage />
          <div className="hero-copy">
            <p className="eyebrow">Portfolio · Sakura Grove</p>
            <h1 id="hero-title">Vitor Tavares</h1>
            <p className="lede">
              Software engineer. A continuous journey through a grove, built around
              engineering work and verifiable evidence.
            </p>
          </div>
        </section>
        <section id="about" className="about" aria-labelledby="about-title">
          <h2 id="about-title">About the prototype</h2>
          <p>
            This is milestone M01, The First Walk: a focused prototype of the camera journey.
            Project case studies arrive in later milestones.
          </p>
        </section>
      </main>
    </>
  );
}
