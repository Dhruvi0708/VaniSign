import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { DigestiveArt } from "./DigestiveArt";
import { IntroExperience, shouldPlayIntro } from "./IntroExperience";
import { StorybookBrand, StorybookWorld } from "./StorybookWorld";
import { FloatingDecorations } from "./FloatingDecorations";
import lessonVideo from "../assets/digestion-lesson.mp4?url";
import childrenArt from "../assets/storybook-children.webp";
import parentsArt from "../assets/storybook-parents.webp";
import togetherArt from "../assets/storybook-together.webp";
import "../styles.css";

const activityIllustrations = {
  children: {
    src: childrenArt,
    symbol: "M5 5.5h14v13H5z M10 9l5 3-5 3z",
  },
  parents: {
    src: parentsArt,
    symbol: "M12 6c-2.5-1.8-5.8-2-9-1v13c3.2-1 6.5-.8 9 1 2.5-1.8 5.8-2 9-1V5c-3.2-1-6.5-.8-9 1Zm0 0v13",
  },
  together: {
    src: togetherArt,
    symbol: "M12 20S4 15.4 4 10a4.2 4.2 0 0 1 8-1.8 4.2 4.2 0 0 1 8 1.8c0 5.4-8 10-8 10Z M9 12l2 2 4-4",
  },
};

function ActivityIllustration({ activity }: { activity: keyof typeof activityIllustrations }) {
  const { src, symbol } = activityIllustrations[activity];
  return (
    <div className={`activity-art activity-art--${activity}`} aria-hidden="true">
      <span className="activity-sparkles" />
      <img src={src} alt="" width="720" height="420" loading="lazy" decoding="async" />
      <span className="activity-art-icon">
        <svg viewBox="0 0 24 24"><path d={symbol} /></svg>
      </span>
    </div>
  );
}

function WelcomePage() {
  const rippleRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const replayRef = useRef<HTMLButtonElement>(null);
  const isReplay = useRef(false);
  const [showIntro, setShowIntro] = useState(shouldPlayIntro);
  const finishIntro = useCallback(() => {
    setShowIntro(false);
    requestAnimationFrame(() => {
      (isReplay.current ? replayRef.current : titleRef.current)?.focus({ preventScroll: true });
      isReplay.current = false;
    });
  }, []);

  useEffect(() => {
    if (showIntro) return;
    const ripple = rippleRef.current;
    const hero = heroRef.current;
    if (!ripple || !hero) return;
    const listeners = new AbortController();
    const motion = matchMedia(
      "(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    let frame = 0;
    let fadeTimer = 0;
    let x = 0;
    let y = 0;

    const hideRipple = () => {
      cancelAnimationFrame(frame);
      clearTimeout(fadeTimer);
      frame = 0;
      ripple.classList.remove("is-moving");
      hero.style.removeProperty("--tilt-x");
      hero.style.removeProperty("--tilt-y");
      hero.style.removeProperty("--flight-x");
      hero.style.removeProperty("--flight-y");
    };

    window.addEventListener(
      "pointermove",
      (event) => {
        if (!motion.matches || event.pointerType === "touch") return;
        x = event.clientX;
        y = event.clientY;
        if (frame) return;
        frame = requestAnimationFrame(() => {
          ripple.style.setProperty("--ripple-x", x + "px");
          ripple.style.setProperty("--ripple-y", y + "px");
          ripple.classList.add("is-moving");
          const bounds = hero.getBoundingClientRect();
          const across = (x - bounds.left) / bounds.width;
          const down = (y - bounds.top) / bounds.height;
          if (across >= 0 && across <= 1 && down >= 0 && down <= 1) {
            hero.style.setProperty("--tilt-x", (0.5 - down) * 8 + "deg");
            hero.style.setProperty("--tilt-y", (across - 0.5) * 10 + "deg");
            hero.style.setProperty("--flight-x", (across - 0.5) * 22 + "px");
            hero.style.setProperty("--flight-y", (down - 0.5) * 16 + "px");
          } else {
            hero.style.removeProperty("--tilt-x");
            hero.style.removeProperty("--tilt-y");
            hero.style.removeProperty("--flight-x");
            hero.style.removeProperty("--flight-y");
          }
          clearTimeout(fadeTimer);
          fadeTimer = window.setTimeout(hideRipple, 420);
          frame = 0;
        });
      },
      { passive: true, signal: listeners.signal },
    );

    document.documentElement.addEventListener("pointerleave", hideRipple, {
      signal: listeners.signal,
    });
    window.addEventListener("blur", hideRipple, { signal: listeners.signal });
    motion.addEventListener("change", hideRipple, { signal: listeners.signal });
    return () => {
      listeners.abort();
      hideRipple();
    };
  }, [showIntro]);

  return (
    <>
      <DigestiveArt />
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="story-landing-sky" aria-hidden="true" />
      <header className="site-header wrap story-header" id="top">
        <StorybookBrand href="#top" />
        <nav aria-label="Main navigation">
          <a href="#our-story">Our Story</a>
          <a href="#activities">Explore</a>
          <a className="story-nav-signin" href="learning.html#account">Sign in</a>
        </nav>
      </header>
      <main id="main">
        <section className="story-hero wrap" aria-labelledby="hero-title">
          <FloatingDecorations active={!showIntro} />
          <div className="story-hero-copy">
            <p className="story-eyebrow"><span aria-hidden="true">✦</span> A LITTLE WORLD FOR EVERY LEARNER</p>
            <h1 id="hero-title" ref={titleRef} tabIndex={-1}>
              <span>Little hands.</span>{" "}
              <em>Big dreams.</em>
            </h1>
            <p className="story-subheading">Learning beyond sound.</p>
            <p className="story-lede">
              A magical world where children and families discover, communicate and grow together through Indian Sign Language.
            </p>
            <div className="story-hero-actions">
              <a className="button primary story-primary" href="learning.html#account">
                Begin your adventure <span aria-hidden="true">→</span>
              </a>
              <a className="button outline story-sample-link" href="#sample-lesson">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="m10 8.5 5.5 3.5-5.5 3.5z" /></svg>
                Explore a sample lesson
              </a>
            </div>
            <button
              className="storybook-replay"
              ref={replayRef}
              type="button"
              onClick={() => {
                isReplay.current = true;
                setShowIntro(true);
              }}
            >
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M3 9a7 7 0 1 1 2 6.2M3 4.5V9h4.5" />
              </svg>
              Replay Intro
            </button>
          </div>
          <div ref={heroRef} className="story-hero-art">
            <StorybookWorld priority />
          </div>
        </section>

        <section className="story-sample wrap" id="sample-lesson" aria-labelledby="sample-title">
          <div className="story-sample-copy">
            <p className="section-label">Sample science lesson</p>
            <h2 id="sample-title">Where does food go?</h2>
            <p>Take a first look at the human digestive system in Indian Sign Language.</p>
            <details>
              <summary>Read the key points</summary>
              <p>Digestion starts in the mouth. The food pipe carries food to the stomach, where it mixes with digestive juices. The small intestine absorbs most nutrients. The large intestine absorbs some of the remaining water.</p>
            </details>
            <a href="learning.html#account" className="activity-link">Sign in for the full lesson <span aria-hidden="true">↗</span></a>
          </div>
          <details className="story-sample-media" onToggle={({ currentTarget }) => {
            if (!currentTarget.open) currentTarget.querySelector("video")?.pause();
          }}>
            <summary>
              <svg className="story-sample-diagram" viewBox="0 0 240 300" aria-hidden="true"><use href="#digestive-art" /></svg>
              <span>Watch the ISL video</span>
            </summary>
            <video controls playsInline preload="none" src={lessonVideo} aria-label="Human digestive system lesson in Indian Sign Language">
              Your browser cannot play this video. Read the key points for a summary.
            </video>
            <p className="video-credit">Indian Sign Language lesson · ISLRTC</p>
          </details>
        </section>

        <section
          className="welcome-overview wrap"
          id="activities"
          aria-labelledby="overview-title"
        >
          <div className="welcome-heading">
            <h2 id="overview-title">Choose how to learn</h2>
            <p>Explore the activities below, then sign in to get started.</p>
          </div>
          <div className="paths">
            <article className="overview-card" id="for-children">
              <ActivityIllustration activity="children" />
              <div className="activity-copy">
                <p className="section-label">For children</p>
                <h3>Learn a lesson</h3>
                <p>
                  Watch an ISL video, explore a diagram, and answer a picture
                  quiz. Each mistake gets a new explanation and another try.
                </p>
                <a href="learning.html#account" className="activity-link">
                  Sign in to learn <span aria-hidden="true">↗</span>
                </a>
              </div>
            </article>
            <article className="overview-card" id="for-parents">
              <ActivityIllustration activity="parents" />
              <div className="activity-copy">
                <p className="section-label">For parents</p>
                <h3>Practise the same signs</h3>
                <p>
                  Read Hindi or English notes, look up ISL signs, and practise
                  with the camera mirror. See which concepts your child needs to
                  revisit.
                </p>
                <a href="learning.html#account" className="activity-link">
                  Sign in to practise <span aria-hidden="true">↗</span>
                </a>
              </div>
            </article>
            <article className="overview-card" id="for-families">
              <ActivityIllustration activity="together" />
              <div className="activity-copy">
                <p className="section-label">For families</p>
                <h3>Play sign and point</h3>
                <p>
                  One person signs a word and the other taps the matching body
                  part. Swap roles and see how many you find together.
                </p>
                <a href="learning.html#account" className="activity-link">
                  Sign in to play <span aria-hidden="true">↗</span>
                </a>
              </div>
            </article>
          </div>
        </section>

        <section className="story-about wrap" id="our-story" aria-labelledby="story-title">
          <h2 id="story-title">Our Story</h2>
          <p>VaniSign helps Deaf and hard-of-hearing children explore school concepts in Indian Sign Language. Families can practise the signs from the same lesson and keep the conversation going at home.</p>
        </section>
        <section className="welcome-guide wrap" aria-labelledby="guide-title">
          <div className="welcome-heading">
            <h2 id="guide-title">Your first lesson, step by step</h2>
          </div>
          <ol className="guide-steps" role="list">
            <li>
              <div className="flow-node-top">
                <span className="flow-symbol" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <circle cx="9" cy="7" r="3" />
                    <path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5.3a2.8 2.8 0 0 1 0 5.4m2 3.3a5 5 0 0 1 3 4.6V20" />
                  </svg>
                </span>
                <span className="flow-step">Step 1</span>
              </div>
              <h3>Set up your family</h3>
              <p>
                Add the learner’s name, class, and ISL level. Choose the
                parent’s level and note language.
              </p>
            </li>
            <li>
              <div className="flow-node-top">
                <span className="flow-symbol" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="M12 6c-2.7-2.2-6-2.5-9-1v13c3-1.5 6.3-1.2 9 1 2.7-2.2 6-2.5 9-1V5c-3-1.5-6.3-1.2-9 1v13M6 8.5c1.4-.2 2.5.1 3.5.7M14.5 9.2c1-.6 2.1-.9 3.5-.7" />
                  </svg>
                </span>
                <span className="flow-step">Step 2</span>
              </div>
              <h3>Pick a topic</h3>
              <p>
                Choose a subject, chapter, and concept. You can also study the
                whole chapter.
              </p>
            </li>
            <li>
              <div className="flow-node-top">
                <span className="flow-symbol" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <rect x="3" y="4" width="18" height="13" rx="2" />
                    <path d="m10 8 5 2.5-5 2.5V8ZM8 21h8m-4-4v4" />
                  </svg>
                </span>
                <span className="flow-step">Step 3</span>
              </div>
              <h3>Watch, explore, and quiz</h3>
              <p>
                Watch the video in ISL, explore the diagram, then check what you
                understood with picture questions.
              </p>
            </li>
            <li>
              <div className="flow-node-top">
                <span className="flow-symbol" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="M12 20s-8-4.6-8-9.4a4.2 4.2 0 0 1 8-1.8 4.2 4.2 0 0 1 8 1.8c0 4.8-8 9.4-8 9.4Z" />
                    <path d="m9 13 2 2 4-4" />
                  </svg>
                </span>
                <span className="flow-step">Step 4</span>
              </div>
              <h3>Practise together</h3>
              <p>
                See what needs review in the progress dashboard, then try the
                sign-and-point game together.
              </p>
            </li>
          </ol>
          <div className="welcome-facts" id="isl-info">
            <div>
              <h3>Where signs come from</h3>
              <p>
                VaniSign links to the official ISLRTC dictionary and labels
                terms that still need a verified sign.
              </p>
              <a
                className="activity-link"
                href="https://islrtc.nic.in/isl-dictionary/"
              >
                Open the ISL dictionary <span aria-hidden="true">↗</span>
              </a>
            </div>
            <div>
              <h3>Progress and privacy</h3>
              <p>
                Signed-in families can continue on another device. Demo progress
                stays in this browser. The camera mirror shows a live preview
                without recording.
              </p>
            </div>
          </div>
        </section>
      </main>
      <footer className="wrap">
        <StorybookBrand href="#top" />
        <p>Learning together in Indian Sign Language</p>
      </footer>
      <div ref={rippleRef} className="pointer-ripple" aria-hidden="true" />
      {showIntro && <IntroExperience onComplete={finishIntro} />}
    </>
  );
}

createRoot(document.getElementById("root")!).render(<WelcomePage />);
