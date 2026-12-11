import { useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { DigestiveArt } from "./DigestiveArt";
import { mountLearning } from "./learningController";
import { LessonStudio } from "./LocalLessonDraft";
import { ParentCompanion } from "./ParentCompanion";
import {
  AccountGate,
  rememberDashboard,
  type AccountSession,
} from "./AccountGate";
import { backend, createFamilySync, type FamilySync } from "./familyBackend";
import type { FamilyRole } from "./learningState";
import lessonVideo from "../assets/digestion-lesson.mp4?url";
import "../styles.css";

function FamilySetup({ isCloud }: { isCloud: boolean }) {
  return (
    <section
      className="workspace full"
      id="setup"
      aria-labelledby="setup-title"
      hidden
    >
      <p className="section-label">Family setup</p>
      <h2 id="setup-title">Who is learning today?</h2>
      <p>
        Tell us who is learning and how much Indian Sign Language each person
        knows.{" "}
        {isCloud
          ? "Your profile syncs across your signed-in devices."
          : "This demo profile stays on this device."}
      </p>
      <form id="family-form" className="setup-form">
        <label>
          Learner name
          <input
            id="learner-name"
            name="learner"
            maxLength={40}
            required
            placeholder="Enter learner name"
            autoComplete="off"
          />
        </label>
        <label>
          Parent name
          <input
            name="parent"
            maxLength={40}
            required
            placeholder="Enter parent name"
            autoComplete="off"
          />
        </label>
        <label>
          Class
          <select name="grade" required>
            <option value="">Choose a class</option>
            <option>1</option>
            <option>2</option>
            <option>3</option>
            <option>4</option>
            <option>5</option>
            <option>6</option>
            <option>7</option>
            <option>8</option>
          </select>
        </label>
        <label>
          School board
          <select name="board">
            <option>NCERT / CBSE</option>
            <option>State board</option>
            <option>Other</option>
          </select>
        </label>
        <label>
          Learner’s ISL experience
          <select name="learnerLevel" required>
            <option value="">Choose learner level</option>
            <option>Just starting</option>
            <option>Basic signs</option>
            <option>Comfortable</option>
          </select>
        </label>
        <label>
          Parent’s ISL experience
          <select name="parentLevel" required>
            <option value="">Choose parent level</option>
            <option>Just starting</option>
            <option>Basic signs</option>
            <option>Comfortable</option>
          </select>
        </label>
        <label>
          Parent note language
          <select name="language" id="note-language">
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
          </select>
        </label>
        <button className="button primary" type="submit">
          Save family and continue
        </button>
      </form>
      <p id="family-status" role="status"></p>
    </section>
  );
}

function ChapterPicker() {
  return (
    <section
      className="workspace"
      id="chapters"
      aria-labelledby="chapters-title"
      hidden
    >
      <p className="section-label">For children</p>
      <h2 id="chapters-title">Choose a lesson</h2>
      <p id="learner-context" className="learner-context"></p>
      <p>Choose a subject, then a chapter and the concept you want to study.</p>
      <form id="chapter-picker" className="lesson-picker">
        <label>
          1. Subject
          <select id="study-subject" name="subject" required>
            <option value="">Choose a subject</option>
            <option value="science">Science</option>
          </select>
        </label>
        <label>
          2. Chapter
          <select id="study-chapter" name="chapter" required disabled>
            <option value="">Choose a subject first</option>
          </select>
        </label>
        <label>
          3. Concept
          <select id="study-concept" name="concept" required disabled>
            <option value="">Choose a chapter first</option>
          </select>
        </label>
        <button className="button primary" type="submit" disabled>
          Start selected lesson <span aria-hidden="true">→</span>
        </button>
      </form>
      <p className="form-hint">
        The demo includes one Science chapter with five concepts.
      </p>
      <a className="button outline" href="#lesson-studio">Open AI Lesson Studio</a>
    </section>
  );
}

function WatchLesson() {
  return (
    <section
      className="workspace"
      id="watch"
      aria-labelledby="watch-title"
      hidden
    >
      <nav className="lesson-steps" aria-label="Lesson steps">
        <ol>
          <li aria-current="step">1. Watch</li>
          <li>2. Explore</li>
          <li>3. Picture quiz</li>
        </ol>
      </nav>
      <p className="section-label">Science · Human digestive system</p>
      <h2 id="watch-title">Watch how food moves through your body</h2>
      <p id="video-focus">
        Look for what happens to food after you swallow it.
      </p>
      <video
        id="digestion-player"
        className="lesson-player"
        controls
        playsInline
        preload="metadata"
        data-src={lessonVideo}
        aria-label="Human digestive system lesson in Indian Sign Language"
      >
        Your browser cannot play this video.
      </video>
      <p id="video-status" role="status" hidden>
        The lesson video could not load. The written summary below covers the
        key points.
      </p>
      <p className="video-credit">Indian Sign Language lesson · ISLRTC</p>
      <div className="lesson-next">
        <div>
          <h3>Next, explore the diagram</h3>
          <p>
            Find the parts you saw in the video and learn what each one does.
          </p>
        </div>
        <a href="#learn" className="button primary">
          Continue to the diagram <span aria-hidden="true">→</span>
        </a>
      </div>
      <details>
        <summary>Video unavailable? Read the key points</summary>
        <p>
          Digestion starts in the mouth. The food pipe moves food to the
          stomach, where it mixes with digestive juices. The small intestine
          absorbs most nutrients. The large intestine absorbs some of the
          remaining water.
        </p>
      </details>
    </section>
  );
}

function ExploreLesson() {
  return (
    <section
      className="workspace"
      id="learn"
      aria-labelledby="learn-title"
      hidden
    >
      <nav className="lesson-steps" aria-label="Lesson steps">
        <ol>
          <li>
            <a href="#watch">1. Watch</a>
          </li>
          <li aria-current="step">2. Explore</li>
          <li>3. Picture quiz</li>
        </ol>
      </nav>
      <p className="section-label">For children · Science</p>
      <h2 id="learn-title">How our body digests food</h2>
      <p id="explore-instructions">
        Tap a body part to explore it, or follow one bite of food through the
        body.
      </p>
      <div className="activity-grid">
        <div>
          <div id="lesson-diagram" className="digestive-map"></div>
          <button id="follow-food" className="button outline" type="button">
            ▶ Follow the food
          </button>
          <p id="food-status" role="status"></p>
        </div>
        <div className="concept-card">
          <p id="lesson-step" className="section-label"></p>
          <h3 id="lesson-title"></h3>
          <p id="lesson-copy"></p>
          <div id="concept-words" className="actions compact"></div>
          <div className="actions compact">
            <button id="previous" className="button outline">
              Back
            </button>
            <button id="next" className="button primary">
              Next step
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function PictureQuiz() {
  return (
    <section
      className="workspace full"
      id="quiz"
      aria-labelledby="quiz-title"
      hidden
    >
      <nav className="lesson-steps" aria-label="Lesson steps">
        <ol>
          <li>
            <a href="#watch">1. Watch</a>
          </li>
          <li>
            <a href="#learn">2. Explore</a>
          </li>
          <li aria-current="step">3. Picture quiz</li>
        </ol>
      </nav>

      <p className="section-label">For children · Science</p>
      <h2 id="quiz-title">Picture quiz</h2>
      <p id="quiz-instructions">
        Choose the picture that answers each question.
      </p>
      <div className="quiz">
        <div className="section-label" id="quiz-count"></div>
        <p id="approved-reteach" hidden></p>
        <h3 id="quiz-prompt" tabIndex={-1}></h3>
        <div
          id="quiz-options"
          className="picture-options"
          aria-labelledby="quiz-prompt"
        ></div>
        <p id="quiz-result" role="status"></p>
        <div id="reteach" hidden>
          <strong>Try a different explanation</strong>
          <p id="reteach-copy"></p>
          <div id="reteach-picture"></div>
          <button id="retest" className="button primary">
            Try a new question
          </button>
          <details id="retest-preview" hidden>
            <summary>AI retest · adult review</summary>
            <p id="retest-status" role="status"></p>
            <div id="retest-draft" hidden>
              <p><strong>Explanation</strong> <span id="draft-explanation"></span></p>
              <p><strong>Question</strong> <span id="draft-question"></span></p>
              <p><strong>Expected answer</strong> <span id="draft-answer"></span></p>
              <p><strong>Chapter reference</strong> <span id="draft-source"></span></p>
              <button id="approve-retest" className="button outline" type="button">
                Approve and start this retest
              </button>
            </div>
          </details>
        </div>
        <button id="quiz-next" className="button primary" hidden>
          Next question
        </button>
        <div id="quiz-finished" className="actions compact" hidden>
          <a className="button primary" href="#together">
            Play together next <span aria-hidden="true">→</span>
          </a>
          <a className="button outline" href="#dashboard">
            See learning progress
          </a>
        </div>
      </div>
    </section>
  );
}

function ParentPractice() {
  return (
    <section
      className="workspace"
      id="parents"
      aria-labelledby="parents-title"
      hidden
    >
      <p className="section-label">For parents · Human digestive system</p>
      <h2 id="parents-title">This week’s signs</h2>
      <p>Open a word for its meaning, sign source and camera practice.</p>
      <label className="inline-field">
        Concept notes{" "}
        <select id="parent-language">
          <option value="en">English</option>
          <option value="hi">हिन्दी</option>
        </select>
      </label>
      <div id="parent-notes" className="parent-notes"></div>
      <ul id="signs" className="signs"></ul>
      <p id="progress" role="status"></p>
      <details>
        <summary>Everyday signs pack</summary>
        <div id="everyday-signs" className="actions compact"></div>
      </details>
      <p>
        <a className="button outline" href="#dashboard">
          View learner progress ↗
        </a>
      </p>
    </section>
  );
}

function Together() {
  return (
    <section
      className="workspace"
      id="together"
      aria-labelledby="together-title"
      hidden
    >
      <p className="section-label">Together · Sign and point</p>
      <h2 id="together-title">Play together</h2>
      <p id="game-instructions"></p>
      <details id="secret">
        <summary id="reveal-label"></summary>
        <p id="secret-word"></p>
      </details>
      <div id="game-diagram" className="digestive-map game-map"></div>
      <p id="game-result" role="status"></p>
      <div className="actions compact">
        <button className="button outline" id="swap-roles">
          Swap roles
        </button>
        <button className="button primary" id="next-round">
          Next round
        </button>
      </div>
    </section>
  );
}

function ProgressDashboard({ role, needsPractice }: { role?: FamilyRole; needsPractice: string[] }) {
  return (
    <section
      className="workspace"
      id="dashboard"
      aria-labelledby="dashboard-title"
      hidden
    >
      <p className="section-label">Parent dashboard</p>
      <h2 id="dashboard-title">Learning progress</h2>
      <p id="dashboard-summary" role="status"></p>
      <progress
        id="concept-progress"
        max="5"
        value="0"
        aria-label="Concepts understood"
      ></progress>
      <ul id="concept-status" className="signs"></ul>
      <p id="home-suggestion"></p>
      <a className="button outline" href="#together">
        Practise together ↗
      </a>
      {role !== "child" && <ParentCompanion needsPractice={needsPractice} />}
      {role === "parent" && (
        <div className="lesson-next">
          <div>
            <h3>Parent dashboard</h3>
            <p>Manage your family and practise the signs from the lesson.</p>
          </div>
          <div className="actions compact">
            <a className="button primary" href="#parents">
              Practise signs
            </a>
            <a className="button outline" href="#setup">
              Edit family profile
            </a>
          </div>
        </div>
      )}
    </section>
  );
}

function AboutIsl() {
  return (
    <section
      className="workspace about"
      id="about"
      aria-labelledby="about-title"
      hidden
    >
      <p className="section-label">About ISL</p>
      <h2 id="about-title">Indian Sign Language</h2>
      <p>
        Indian Sign Language is used by Deaf communities across India. VaniSign
        links to official dictionary entries and marks terms that still need a
        verified match.
      </p>
      <a
        className="button outline"
        href="https://islrtc.nic.in/isl-dictionary/"
      >
        Explore the ISLRTC dictionary ↗
      </a>
    </section>
  );
}

function SignDialog() {
  return (
    <dialog id="sign-dialog" aria-labelledby="sign-title">
      <div className="dialog-head">
        <p className="section-label">Indian Sign Language</p>
        <button
          className="button outline"
          id="close-sign"
          aria-label="Close sign detail"
        >
          ×
        </button>
      </div>
      <h2 id="sign-title"></h2>
      <p id="sign-meaning"></p>
      <div className="mirror-grid">
        <div id="sign-source"></div>
        <div className="mirror-panel">
          <h3>Practice mirror</h3>
          <p>
            Your camera stays in this browser. The mirror gives you a view for
            self-practice.
          </p>
          <video
            id="mirror"
            autoPlay
            muted
            playsInline
            hidden
            aria-label="Your mirrored camera preview"
          ></video>
          <button className="button outline" id="camera">
            Start camera
          </button>
          <p id="camera-status" role="status"></p>
        </div>
      </div>
      <button className="button primary" id="toggle-practice">
        Mark as practised
      </button>
    </dialog>
  );
}

function ChildDashboard() {
  return (
    <section
      className="workspace"
      id="child-home"
      aria-labelledby="child-welcome"
      hidden
    >
      <p className="section-label">Child dashboard</p>
      <h2 id="child-welcome"></h2>
      <p>
        Pick a lesson, explore it in Indian Sign Language, then try the picture
        quiz.
      </p>
      <p id="child-progress" className="learner-context" role="status"></p>
      <p id="continue-lesson-detail" hidden></p>
      <div className="actions">
        <button
          id="continue-lesson"
          className="button primary"
          type="button"
          aria-describedby="continue-lesson-detail"
          hidden
        >
          Continue Learning <span aria-hidden="true">→</span>
        </button>
        <a id="child-choose-lesson" className="button primary" href="#chapters">
          Choose a lesson
        </a>
        <a className="button outline" href="#together">
          Play sign and point
        </a>
      </div>
    </section>
  );
}

interface CloudSession extends AccountSession {
  sync: FamilySync;
}

interface LearningPageProps {
  cloud: CloudSession | null;
  syncStatus: string;
  onLogout(): void;
}

function LearningPage({ cloud, syncStatus, onLogout }: LearningPageProps) {
  const role: FamilyRole | undefined = cloud?.view;
  const [needsPractice, setNeedsPractice] = useState<string[]>([]);
  useEffect(() => {
    const cleanup = mountLearning(cloud?.sync, role, role === "child" ? undefined : setNeedsPractice);
    const online = () => {
      void cloud?.sync.flush();
    };
    window.addEventListener("online", online);
    online();
    return () => {
      window.removeEventListener("online", online);
      cleanup();
    };
  }, [cloud, role]);
  return (
    <>
      <DigestiveArt />
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="site-header wrap">
        <a href="index.html" className="brand" aria-label="VaniSign home">
          <span className="brand-mark" aria-hidden="true">
            ♡
          </span>
          Vani<span>Sign</span>
        </a>
        <nav className="screen-nav" aria-label="Learning screens">
          {role === "child" && <a href="#child-home">My dashboard</a>}
          {role === "parent" && <a href="#dashboard">Parent dashboard</a>}
          <a href="#chapters">Lessons</a>
          {role !== "child" && <a href="#lesson-studio">AI Lesson Studio</a>}
          {role !== "child" && <a href="#parents">Parent practice</a>}
          <a href="#together">Together</a>
          {!role && <a href="#dashboard">Progress</a>}
          {role !== "child" && <a href="#setup">Family setup</a>}
        </nav>
        <button
          id="learning-sign-out"
          className="button outline"
          onClick={onLogout}
        >
          {cloud ? "Sign out" : "Sign in"}
        </button>
      </header>
      <main id="main" tabIndex={-1}>
        <div className="wrap screen-top">
          <a className="home-link" href="index.html">
            ← Back to welcome
          </a>
        </div>
        {cloud && (
          <div className="wrap sync-row">
            <p role="status">{syncStatus}</p>
            {syncStatus.startsWith("Progress is waiting") && (
              <button
                className="button outline"
                type="button"
                onClick={() => void cloud.sync.flush()}
              >
                Retry sync
              </button>
            )}
          </div>
        )}
        <div className="workspaces wrap">
          <ChildDashboard />
          <FamilySetup isCloud={!!cloud} />
          <ChapterPicker />
          <LessonStudio />
          <WatchLesson />
          <ExploreLesson />
          <PictureQuiz />
          <ParentPractice />
          <Together />
          <ProgressDashboard role={role} needsPractice={needsPractice} />
          <AboutIsl />
        </div>
        <SignDialog />
      </main>
      <footer className="wrap">
        <a href="index.html" className="brand">
          <span className="brand-mark" aria-hidden="true">
            ♡
          </span>
          Vani<span>Sign</span>
        </a>
        <p>Learning together in Indian Sign Language</p>
      </footer>
    </>
  );
}

function LearningApp() {
  const [cloud, setCloud] = useState<CloudSession | null>(null);
  const [demo, setDemo] = useState(false);
  const [syncStatus, setSyncStatus] = useState("");
  const [logoutError, setLogoutError] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  const openSession = useCallback(
    (session: AccountSession, openDashboard = false) => {
      if (openDashboard) {
        rememberDashboard(session.userId, session.view);
        location.hash = session.view === "parent" ? "dashboard" : "child-home";
      }
      setCloud({
        ...session,
        sync: createFamilySync(session.userId, session.account, setSyncStatus),
      });
    },
    [],
  );

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setLogoutError("");
    try {
      if (cloud && backend) {
        await cloud.sync.flush();
        const result = await backend.auth.signOut();
        if (result.error) throw new Error(result.error.message);
        cloud.sync.stop();
      }
      setCloud(null);
      setDemo(false);
      location.hash = "account";
    } catch {
      setLogoutError(
        "Could not sign out. Check your connection and try again.",
      );
    } finally {
      setSigningOut(false);
    }
  }

  if (!cloud && !demo)
    return (
      <AccountGate
        chooseDashboard={location.hash === "#account"}
        onReady={openSession}
        onDemo={() => setDemo(true)}
      />
    );
  return (
    <LearningPage
      cloud={cloud}
      syncStatus={logoutError || syncStatus}
      onLogout={() => void signOut()}
    />
  );
}

function arrivedThroughWelcome() {
  const visitKey = "vanisign-welcome-visited";
  const welcome = new URL("./", location.href);
  const previous = document.referrer ? new URL(document.referrer) : null;
  const fromWelcome =
    previous?.origin === welcome.origin &&
    [welcome.pathname, `${welcome.pathname}index.html`].includes(
      previous.pathname,
    );
  try {
    const [navigation] = performance.getEntriesByType(
      "navigation",
    ) as PerformanceNavigationTiming[];
    if (
      (navigation?.type === "reload" || navigation?.type === "back_forward") &&
      sessionStorage.getItem(visitKey)
    )
      return true;
    if (fromWelcome) sessionStorage.setItem(visitKey, "true");
  } catch {
    // Opening from the welcome page also works when session storage is unavailable.
  }
  if (fromWelcome) history.replaceState(history.state, "", "#account");
  return fromWelcome;
}

if (arrivedThroughWelcome()) {
  createRoot(document.getElementById("root")!).render(<LearningApp />);
} else {
  location.replace(new URL("./", location.href));
}
