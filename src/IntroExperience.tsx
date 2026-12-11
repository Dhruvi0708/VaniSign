import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import type { StorybookScene } from "./storybookScene";
import "./introExperience.css";

const SESSION_KEY = "vanisign-storybook-seen";
const motionPreference = "(prefers-reduced-motion: reduce)";
let seenInMemory = false;
export const storybookPoster = new URL("../assets/storybook-world.webp", import.meta.url).href;

export function shouldPlayIntro() {
  if (seenInMemory || location.hash.length > 1 || matchMedia(motionPreference).matches) return false;
  try {
    return !sessionStorage.getItem(SESSION_KEY);
  } catch {
    return true;
  }
}

export function IntroExperience({ onComplete }: { onComplete: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const completeRef = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    const canvas = canvasRef.current!;
    const motion = matchMedia(motionPreference);
    const title = dialog.querySelector<HTMLElement>(".storybook-title")!;
    const letters = Array.from(title.querySelectorAll<HTMLElement>("span"));
    const control = new AbortController();
    const playhead = { seconds: 0 };
    let scene: StorybookScene | undefined;
    let finished = false;
    let timeline: gsap.core.Timeline | undefined;
    const finish = () => {
      if (finished) return;
      finished = true;
      onComplete();
    };
    completeRef.current = finish;

    if (motion.matches) {
      finish();
      return;
    }
    seenInMemory = true;
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // The entrance still works when the browser blocks storage.
    }

    dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const reduce = () => {
      if (motion.matches) finish();
    };
    motion.addEventListener("change", reduce, { signal: control.signal });

    const at = (selector: string) => dialog.querySelector(selector)!;
    const gsapContext = gsap.context(() => {
      timeline = gsap.timeline({
        onComplete: finish,
        onUpdate: () => {
          scene?.show(playhead.seconds);
        },
      })
        .to(playhead, { seconds: 6, duration: 6, ease: "none" }, 0)
        .fromTo(at(".storybook-progress span"), { scaleX: 0 }, { scaleX: 1, duration: 6, ease: "none" }, 0)
        .fromTo(at(".storybook-glow"), { opacity: .18, scale: .68 }, { opacity: .86, scale: 1.15, duration: .95, ease: "power2.out" }, .7)
        .to(at(".storybook-glow"), { opacity: .52, duration: 1.1 }, 1.8)
        .to(at(".storybook-cover"), { opacity: 0, scale: .73, rotate: -9, duration: .54, ease: "power2.inOut" }, .99)
        .fromTo(at(".storybook-fallback-world"), { opacity: 0, scale: .78 }, { opacity: 1, scale: 1, duration: .94, ease: "power2.out" }, 1.2)
        .fromTo(at(".storybook-taglines"), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .42, ease: "power2.out" }, 4.36)
        .to(at(".storybook-fallback-world"), { scale: 1.75, duration: .95, ease: "power2.in" }, 5)
        .to(at(".storybook-wordmark"), { opacity: 0, y: -14, duration: .37 }, 5.13)
        .fromTo(at(".storybook-page-turn"), { opacity: 0, scale: .08 }, { opacity: 1, scale: 2.75, duration: .66, ease: "power2.in" }, 5.04)
        .to(dialog, { opacity: 0, duration: .37, ease: "sine.inOut" }, 5.63);

      const rise = () => Math.min(245, dialog.clientHeight * .34);
      letters.forEach((letter, index) => {
        const launch = 3 + index * .099;
        const fromCenter = () => title.clientWidth / 2 - letter.offsetLeft - letter.offsetWidth / 2;
        const lean = index % 2 === 0 ? -1 : 1;
        timeline!.fromTo(letter, {
          opacity: 0, x: fromCenter, y: rise, scale: .23, rotate: lean * 34,
        }, {
          opacity: 1, x: () => fromCenter() * .38 + lean * 16, y: -28,
          scale: 1.09, rotate: lean * -11, duration: .45, ease: "power2.out",
        }, launch).to(letter, {
          x: 0, y: 0, scale: 1, rotate: 0, duration: .5, ease: "elastic.out(1, .57)",
        }, launch + .45);
      });
    }, dialog);

    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
    if (gl) {
      const loseContext = () => {
        dialog.classList.remove("has-storybook-scene");
        scene?.dispose();
        scene = undefined;
      };
      void import("./storybookScene").then(({ mountStorybook }) => {
        if (!control.signal.aborted) return mountStorybook(canvas, gl, control.signal, loseContext);
      }).then((world) => {
        if (!world) return;
        if (control.signal.aborted || playhead.seconds > 2.75) {
          world.dispose();
          return;
        }
        scene = world;
        scene.show(playhead.seconds);
        dialog.classList.add("has-storybook-scene");
      }).catch(() => {
        // The same characters remain visible in the lightweight fallback.
      });
    }

    return () => {
      control.abort();
      gsapContext.revert();
      scene?.dispose();
      document.body.style.overflow = previousOverflow;
      dialog.close();
    };
  }, [onComplete]);

  return (
    <dialog
      ref={dialogRef}
      className="storybook-intro"
      aria-label="VaniSign animated introduction"
      aria-describedby="storybook-description"
      onCancel={(event) => {
        event.preventDefault();
        completeRef.current();
      }}
    >
      <p className="storybook-description" id="storybook-description">Little hands. Big dreams. Learning beyond sound.</p>
      <div className="storybook-sky" aria-hidden="true">
        <div className="storybook-arch" />
        <div className="storybook-glow" />
        <div className="storybook-cloud storybook-cloud-left" />
        <div className="storybook-cloud storybook-cloud-right" />
        <div className="storybook-dust" />
        <div className="storybook-sparkle s1" />
        <div className="storybook-sparkle s2" />
        <div className="storybook-sparkle s3" />
        <div className="storybook-sparkle s4" />
        <div className="storybook-cover">
          <span className="storybook-cover-star" />
        </div>
        <div className="storybook-fallback-world">
          <img src={storybookPoster} alt="" width="1000" height="660" />
        </div>
        <canvas ref={canvasRef} className="storybook-canvas" />
      </div>
      <div className="storybook-wordmark" aria-hidden="true">
        <div className="storybook-title">
          {Array.from("VaniSign", (letter, index) => (
            <span key={index} data-letter={letter}>{letter}</span>
          ))}
        </div>
        <div className="storybook-taglines">
          <strong>Little hands. Big dreams.</strong>
          <span>Learning beyond sound.</span>
        </div>
      </div>
      <div className="storybook-page-turn" aria-hidden="true" />
      <div className="storybook-top">
        <span className="storybook-logo" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M12 7c-2.2-2.1-5.9-2.6-9-1.3v12c3.1-1.3 6.8-.8 9 1.3 2.2-2.1 5.9-2.6 9-1.3v-12C17.9 4.4 14.2 4.9 12 7Zm0 0v12" />
          </svg>
          VaniSign
        </span>
        <button type="button" autoFocus className="storybook-skip" onClick={() => completeRef.current()}>
          Skip Intro <span aria-hidden="true">↗</span>
        </button>
      </div>
      <div className="storybook-progress" aria-hidden="true"><span /></div>
    </dialog>
  );
}
