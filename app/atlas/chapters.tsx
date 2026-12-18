import type { ReactNode } from "react";
import {
  capabilities,
  contact,
  experience,
  identity,
  selectedWork,
  thesisNote,
  type ContactChannel,
} from "@/lib/portfolio-content";

import { ContactIcon } from "../contact-icons";
import { RESUME_PATH, type DestinationKey } from "../home-destinations";
import { Icon, Laurel } from "./icons";

const newTab = { target: "_blank", rel: "noopener noreferrer" } as const;
const thesisPath = `/work/${thesisNote.slug}`;
const github = contact.channels.find(({ id }) => id === "github");
const surnameStart = identity.name.lastIndexOf(" ");

function ContactLink({ channel, compact = false }: {
  channel: ContactChannel;
  compact?: boolean;
}) {
  const { id, href, label, value, external } = channel;
  return (
    <a
      href={href}
      {...(external ? newTab : {})}
      aria-label={compact ? label : undefined}
    >
      <ContactIcon id={id} className={`glyph g-${id}`} width="20" height="20" strokeWidth="1.75" />
      {!compact && (
        <>
          <span>{id === "phone" || id === "email" ? value : label}</span> <Icon name="out" />
        </>
      )}
    </a>
  );
}

export function Socials() {
  return (
    <nav className="socials" aria-label="Social profiles">
      {["github", "linkedin", "discord", "email"].map((id) => {
        const channel = contact.channels.find((item) => item.id === id);
        return channel && <ContactLink channel={channel} key={id} compact />;
      })}
    </nav>
  );
}

function Chapter({ id, className, children }: {
  id: DestinationKey;
  className: string;
  children: ReactNode;
}) {
  return (
    <section className={`spread ${className}`} id={id} data-section={id}>
      {id !== "home" && <a className="return" href="#home"><Icon name="back" /> Home</a>}
      {children}
    </section>
  );
}

function Introduction() {
  return (
    <Chapter id="home" className="introduction">
      <p className="profession"><Icon name="spark" /> AI &amp; full-stack engineer</p>
      <h1>
        {identity.name.slice(0, surnameStart)}<br />
        <em>{identity.name.slice(surnameStart + 1)}</em>
        <span className="alias"> ({identity.alias})</span>
      </h1>
      <p className="pitch">
        I build web apps and machine learning systems at{" "}
        <strong>{experience.entries[0].company}</strong> and{" "}
        <strong>{experience.entries[1].company}</strong>.
      </p>
      <div className="actions">
        <a className="major" href="#selected-work">View selected work <Icon name="arrow" /></a>
        <a className="minor" href="#party-invite">Get in touch <Icon name="mail" /></a>
      </div>
      <div className="feature">
        <a className="award" href={thesisPath} {...newTab}>
          <Laurel />
          <span className="award-copy">
            <small>{thesisNote.recognition}</small>
            <span className="award-title">
              Coconut Detection <span className="long-title">&amp; Maturity Estimation</span><Icon name="out" />
            </span>
          </span>
        </a>
      </div>
    </Chapter>
  );
}

export function Chapters() {
  return (
    <>
      <Introduction />
      <Chapter id="selected-work" className="work">
        <h2>{selectedWork.heading}</h2>
        <a className="case-study" href={thesisPath} {...newTab}>
          <span className="case-eyebrow"><Icon name="medal" /> {thesisNote.recognition}</span>
          <h3>{thesisNote.title} <Icon name="out" /></h3>
          <p>I trained and tested computer vision models to find coconuts in photos and estimate how ripe they are.</p>
          <span className="read">Read the case study <Icon name="arrow" /></span>
        </a>
        <h3 className="cap">Professional work</h3>
        <div className="subjects">
          {selectedWork.summaries.map(({ title, summary }) => (
            <details key={title}>
              <summary>{title} <Icon name="plus" /></summary>
              <p>{summary}</p>
            </details>
          ))}
        </div>
        <a className="next" href="#experience">My experience <Icon name="arrow" /></a>
      </Chapter>
      <Chapter id="experience" className="history">
        <h2>Experience</h2>
        <div className="entries">
          <article>
            <small>{experience.entries[0].period}</small>
            <h3>{experience.entries[0].company}</h3>
            <strong>{experience.entries[0].role}</strong>
            <p>I build machine learning features from the data model to the web interface, including AI tools that people can rely on in day-to-day work.</p>
          </article>
          <article>
            <small>{experience.entries[1].period}</small>
            <h3>{experience.entries[1].company}</h3>
            <strong>{experience.entries[1].role}</strong>
            <p>I build and maintain web applications, from database schemas and APIs to the screens that people use.</p>
          </article>
        </div>
        <a className="next" href="#loadout">Tools and skills <Icon name="arrow" /></a>
      </Chapter>
      <Chapter id="loadout" className="skills">
        <h2>{capabilities.heading}</h2>
        <p className="lead">{capabilities.blurb}</p>
        <div className="entries">
          {capabilities.groups.map(({ title, technologies }) => (
            <article key={title}>
              <h3>{title}</h3>
              <p>{technologies.join(", ")}</p>
            </article>
          ))}
        </div>
        <a className="next" href="#about">More about me <Icon name="arrow" /></a>
      </Chapter>
      <Chapter id="about" className="profile">
        <h2>About me</h2>
        <p className="lead">I’m Charlie, a computer science graduate who likes taking an idea all the way from the first conversation to a working product.</p>
        <div className="entries">
          <article>
            <h3>How I work</h3>
            <p>I start with how people do the job today. Then I build across the data, backend and interface, paying attention to what happens when something goes wrong.</p>
          </article>
          <article>
            <h3>Why the map?</h3>
            <p>Gaming is my favorite hobby. I wanted exploring my work to feel a little like finding your way around a new world.</p>
          </article>
          <article>
            <h3>What I’m exploring</h3>
            <p>I follow reinforcement learning and new AI architectures. I’m curious about what comes after today’s language models.</p>
          </article>
        </div>
        <a className="next" href="#optional-quests">Explore side quests <Icon name="arrow" /></a>
      </Chapter>
      <Chapter id="optional-quests" className="side">
        <h2>Side quests</h2>
        <p className="lead">A few things I’ve built outside of work.</p>
        <div className="entries">
          <article>
            <h3><a href="https://ulan-wrapped.jcharlie.dev/" {...newTab}>Ulan Wrapped <Icon name="out" /></a></h3>
            <p>Explore Philippine rainfall from January 1 to December 17, 2026, and look for your birthday weather twin.</p>
          </article>
          <article>
            <h3><a href={thesisNote.evidenceLinks[0].href} {...newTab}>Coconut maturity thesis <Icon name="out" /></a></h3>
            <p>Explore the code behind my computer vision project and see how I evaluated the models.</p>
          </article>
          <article>
            <h3><a href={github?.href} {...newTab}>GitHub @{identity.alias.toLowerCase()} <Icon name="out" /></a></h3>
            <p>Browse my personal repositories and experiments.</p>
          </article>
        </div>
        <a className="next" href="#party-invite">Get in touch <Icon name="arrow" /></a>
      </Chapter>
      <Chapter id="party-invite" className="contact">
        <h2>Get in touch</h2>
        <p className="lead">Have an engineering role or a project in mind? Send me a note about what you’re building.</p>
        <div className="contacts">
          {contact.channels.map((channel) => (
            <ContactLink key={channel.id} channel={channel} />
          ))}
        </div>
        <a className="next" href={RESUME_PATH} {...newTab}>Open résumé PDF <Icon name="download" /></a>
      </Chapter>
    </>
  );
}
