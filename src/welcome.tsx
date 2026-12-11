import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { DigestiveArt } from "./DigestiveArt";
import { IntroExperience, shouldPlayIntro, storybookPoster } from "./IntroExperience";
import "../styles.css";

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
          } else {
            hero.style.removeProperty("--tilt-x");
            hero.style.removeProperty("--tilt-y");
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
      <header className="site-header wrap">
        <a href="#" className="brand">
          <span className="brand-mark">
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="M16 24s-9-5.2-9-10.6a4.7 4.7 0 0 1 9-2 4.7 4.7 0 0 1 9 2C25 18.8 16 24 16 24Z" />
              <path d="m12 15 3 3 5-5" />
            </svg>
          </span>
          Vani<span>Sign</span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#for-children">For children</a>
          <a href="#for-parents">For parents</a>
          <a href="#for-families">Together</a>
          <a href="#isl-info">About ISL</a>
        </nav>
        <a className="button dark nav-action" href="learning.html#account">
          Sign in <span aria-hidden="true">↗</span>
        </a>
      </header>
      <main id="main">
        <section className="hero wrap" aria-labelledby="hero-title">
          <div className="hero-copy">
            <h1 id="hero-title" ref={titleRef} tabIndex={-1}>
              One lesson.
              <br />
              <em>Two learners.</em>
              <br />
              <mark>One shared language.</mark>
            </h1>
            <p className="lede">
              VaniSign helps Deaf and hard-of-hearing children explore school
              concepts in Indian Sign Language. Parents learn the signs from the
              same lesson, so they can talk about it together at home.
            </p>
            <div className="actions">
              <a className="button primary" href="learning.html#account">
                Start learning <span aria-hidden="true">→</span>
              </a>
              <a className="button outline" href="#activities">
                Explore activities <span aria-hidden="true">↓</span>
              </a>
            </div>
            <p className="welcome-note">
              Sign in to choose a dashboard and start the first Science lesson.
            </p>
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
          <div ref={heroRef} className="hero-visual">
            <div className="photo-ripples" aria-hidden="true"></div>
            <figure className="hero-photo storybook-hero">
              <img
                src={storybookPoster}
                alt="Two children rise from a lavender storybook with miniature trees, stars, and books"
                width="1000"
                height="660"
                fetchPriority="high"
              />
            </figure>
            <div className="hero-float" aria-hidden="true">
              <svg viewBox="0 0 240 300">
                <use href="#digestive-art" />
              </svg>
            </div>
            <a className="photo-callout" href="#for-children">
              <span className="photo-callout-icon" aria-hidden="true">
                <svg viewBox="45 100 132 150">
                  <use href="#large" />
                  <use href="#small" />
                  <use href="#stomach" />
                </svg>
              </span>
              <span>
                <small>Featured Science lesson</small>
                <strong>How our body digests food</strong>
              </span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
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
              <div className="activity-art child-art" aria-hidden="true">
                <svg className="diagram-picture" viewBox="0 0 240 300">
                  <use href="#digestive-art" />
                </svg>
                <span className="art-bubble play-icon">▶</span>
              </div>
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
              <div className="activity-art parent-art" aria-hidden="true">
                <div className="art-sheet">
                  <span>
                    <b>Food</b>
                    <small>भोजन</small>
                  </span>
                  <span>
                    <b>Mouth</b>
                    <small>मुँह</small>
                  </span>
                  <span>
                    <b>Stomach</b>
                    <small>आमाशय</small>
                  </span>
                </div>
                <span className="art-bubble letter-icon">Aa</span>
              </div>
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
              <div className="activity-art together-art" aria-hidden="true">
                <div className="art-piece">
                  <svg viewBox="98 103 72 68">
                    <use href="#stomach" />
                  </svg>
                </div>
                <span className="art-connection"></span>
                <div className="art-piece art-choice">
                  <svg viewBox="60 170 110 70">
                    <use href="#small" />
                  </svg>
                </div>
                <span className="art-bubble match-icon">✓</span>
              </div>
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
        <a href="#" className="brand">
          <span className="brand-mark">
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="M16 24s-9-5.2-9-10.6a4.7 4.7 0 0 1 9-2 4.7 4.7 0 0 1 9 2C25 18.8 16 24 16 24Z" />
              <path d="m12 15 3 3 5-5" />
            </svg>
          </span>
          Vani<span>Sign</span>
        </a>
        <p>Learning together in Indian Sign Language</p>
      </footer>
      <div ref={rippleRef} className="pointer-ripple" aria-hidden="true" />
      {showIntro && <IntroExperience onComplete={finishIntro} />}
    </>
  );
}

createRoot(document.getElementById("root")!).render(<WelcomePage />);
