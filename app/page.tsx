import type { CSSProperties } from "react";
import { identity } from "@/lib/portfolio-content";

import { Chapters, Socials } from "./atlas/chapters";
import { Icon, Sky } from "./atlas/icons";
import { dots, makeTrails, places, RESUME_PATH, type DestinationKey } from "./home-destinations";
import { HomeStructuredData } from "./home-structured-data";
import { WorldMap } from "./home-world-map";

import "./home.css";

export const dynamic = "force-static";

const destinations = Object.keys(places) as DestinationKey[];
const primary: DestinationKey[] = [
  "home", "selected-work", "experience", "about", "party-invite",
];

function Masthead() {
  return (
    <header className="mast">
      <a href="#home" className="identity" aria-label={`${identity.alias}, home`}>
        <i className="crest" aria-hidden="true" />
        <span>{identity.alias}</span>
      </a>
      <nav className="direct" aria-label="Primary">
        {primary.map((id) => (
          <a href={`#${id}`} key={id}>{places[id][0]}</a>
        ))}
      </nav>
      <a
        className="resume"
        href={RESUME_PATH}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open résumé PDF"
      >
        <Icon name="download" /> Résumé
      </a>
      <button className="open-menu" aria-expanded="false" type="button" aria-label="Open menu">
        <Icon name="menu" />
        <Icon name="close" />
      </button>
      <nav className="links" aria-label="Portfolio sections" hidden>
        {destinations.map((id) => (
          <a href={`#${id}`} key={id}>{places[id][0]} <Icon name="arrow" /></a>
        ))}
      </nav>
    </header>
  );
}

function Landmark({ id }: { id: DestinationKey }) {
  const [label, x, y] = places[id];
  const position = {
    "--x": `${(x / 1536) * 100}%`,
    "--y": `${(y / 1024) * 100}%`,
  } as CSSProperties;

  return (
    <a
      className={`stop stop-${id}${id === "home" ? " camp" : ""}`}
      style={position}
      href={`#${id}`}
      aria-label={id === "home" ? "Home clearing" : undefined}
    >
      <span>{id !== "home" && <i />}{label}</span>
    </a>
  );
}

function Island() {
  const paths = makeTrails().edges
    .map(({ points, length }) => dots(points.filter((_, i) => i % 3 === 0 || i === length)))
    .join("");

  return (
    <div className="world" role="group" aria-label="Illustrated island">
      <div className="terrain">
        <div className="art" aria-hidden="true">
          <canvas className="rivers" width="768" height="512" />
          <canvas className="details" width="1536" height="1024" />
          <canvas className="weather" width="1536" height="1024" />
        </div>
        <div className="shade" aria-hidden="true" />
        <svg viewBox="0 0 1536 1024" className="tracks" aria-hidden="true">
          <path className="paths" d={paths} />
          <path className="preview-trail" />
          <path className="trail" />
          <path className="walked" pathLength="100" />
        </svg>
        <nav className="stops" aria-label="Island destinations">
          {destinations.map((id) => <Landmark key={id} id={id} />)}
          <div className="traveller" aria-hidden="true">
            <i className="ground" />
            <div className="person">
              <i className="coat" />
              <i className="left-boot" />
              <i className="right-boot" />
            </div>
          </div>
        </nav>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <HomeStructuredData />
      <WorldMap>
        <div className="jcp atlas" data-mode="atlas" aria-label="Island Atlas">
          <a className="skip-link" href="#main">Skip to content</a>
          <Sky />
          <Masthead />
          <div className="journey">
            <main className="reader" aria-label="Portfolio" id="main" tabIndex={-1}>
              <Chapters />
            </main>
            <Island />
          </div>
          <footer className="ending">
            <Socials />
            <span className="horizon" aria-hidden="true">
              <i /><Icon name="spark" /><i />
            </span>
            <button type="button" className="motion" aria-label="Pause motion">
              <Icon name="pause" /><Icon name="play" /><span>Pause motion</span>
            </button>
          </footer>
          <div className="announcer" aria-live="polite" />
        </div>
      </WorldMap>
    </>
  );
}
