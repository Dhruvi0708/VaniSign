import flyingBook from "../assets/storybook-flight.webp";
import coverArt from "../assets/storybook-paper-flight.webp";
import "./storybookTheme.css";

export function StorybookBrand({ href }: { href: string }) {
  return (
    <a href={href} className="brand storybook-brand">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32">
          <path d="M16 15.5c-3-2.5-6.5-2.9-10-1.4v10.4c3.5-1.5 7-1.1 10 1.4 3-2.5 6.5-2.9 10-1.4V14.1c-3.5-1.5-7-1.1-10 1.4Zm0 0v10.4M16 5.5v4m-2-2h4" />
        </svg>
      </span>
      Vani<span>Sign</span>
    </a>
  );
}

export function StorybookWorld({ priority = false, cover = false }: { priority?: boolean; cover?: boolean }) {
  return (
    <figure className={cover ? "story-flight story-flight--cover" : "story-flight"}>
      <span className="story-flight-orbit" aria-hidden="true" />
      <div className="story-flight-perspective">
        <div className="story-flight-tilt">
          <img
            src={cover ? coverArt : flyingBook}
            alt={cover
              ? "Two smiling children ride an open storybook through clouds and lavender paper planes"
              : "Two smiling children sit on a flying lavender storybook among clouds, stars, and a pencil"}
            width={cover ? 1080 : 1180}
            height={cover ? 960 : 940}
            fetchPriority={priority ? "high" : undefined}
          />
          {!cover && (
            <>
              <span className="story-flight-letter story-flight-letter--a" aria-hidden="true">A</span>
              <span className="story-flight-letter story-flight-letter--b" aria-hidden="true">b</span>
              <span className="story-flight-letter story-flight-letter--c" aria-hidden="true">c</span>
            </>
          )}
        </div>
      </div>
      <span className="story-flight-glints" aria-hidden="true" />
    </figure>
  );
}
