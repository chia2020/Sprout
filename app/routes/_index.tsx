import "../sprout.css";

const NAV_LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#for-families", label: "For families" },
  { href: "#for-therapists", label: "For therapists" },
  { href: "#our-story", label: "Our story" },
];

const STEPS = [
  [
    "Understand your child",
    "Tell Sprout about your child’s interests, routines and support needs through an onboarding questionnaire.",
  ],
  [
    "Make a plan",
    "Sprout connects skills in your child’s developmental profile to activities and manageable goals.",
  ],
  [
    "Practise at home",
    "Try the guided activities in everyday routines. Note what your child enjoyed and where they needed help.",
  ],
  [
    "Review and adapt",
    "Use your observations and regular check-ins to track changes and choose what to try next.",
  ],
] as const;

const PLAN = [
  ["Take turns stacking", "Play  ·  5 minutes"],
  ["Choose a snack together", "Communication  ·  5 minutes"],
] as const;

const BENEFITS = [
  "Activities you can do offline, at your own pace",
  "Short-term targets connected to longer-term goals",
  "A way to record what worked and see changes over time",
];

const FINDINGS = [
  [
    "53%",
    "of children with ASD did not receive timely early-intervention services, according to the cited report.",
    "Autism Research Review International · Vol. 36, No. 3 (2022)",
  ],
  [
    "90%",
    "of individually delivered parent-training programs for autistic children showed measurable effectiveness in a systematic review.",
    "Systematic review of parent training interventions · PMC9276588 (2022)",
  ],
] as const;

const number = (index: number) => String(index + 1).padStart(2, "0");

function ButtonLink({
  href,
  children,
  arrow = true,
}: {
  href: string;
  children: React.ReactNode;
  arrow?: boolean;
}) {
  return (
    <a href={href} className="sp-button">
      {children} {arrow && <span aria-hidden>↗</span>}
    </a>
  );
}

function Section({
  id,
  tone,
  className = "",
  children,
  label,
}: {
  id?: string;
  tone: "pistachio" | "cream" | "cherry";
  className?: string;
  children: React.ReactNode;
  label?: string;
}) {
  return (
    <section id={id} className={`sp-${tone} ${className}`} aria-label={label}>
      {children}
    </section>
  );
}

export default function SproutLanding() {
  return (
    <div className="sprout">
      <header className="sp-pistachio">
        <div className="sp-wrap sp-nav">
          <p className="sp-logo display">sprout</p>
          <nav className="sp-menu" aria-label="Main">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className="sp-link">
                {link.label}
              </a>
            ))}
          </nav>
          <ButtonLink href="/explore">Explore the program</ButtonLink>
        </div>
      </header>

      <Section tone="pistachio">
        <div className="sp-wrap sp-hero">
          <p className="sp-eyebrow">EARLY AUTISM SUPPORT</p>
          <h1>
            <span>Small steps.</span> <span>Room to grow.</span>
          </h1>
          <p className="sp-lede">
            A personalised, parent-led program that helps you support your
            autistic child’s development through everyday moments at home.
          </p>
          <div className="sp-actions">
            <ButtonLink href="#how-it-works">See how it works</ButtonLink>
            <a href="#for-therapists" className="sp-therapist">
              <span>I’m a therapist</span>
              <span aria-hidden>↗</span>
            </a>
          </div>
          <img
            className="sp-hero-art"
            src="/sprout/hero.svg"
            alt="Toy blocks balanced into a smiling figure"
          />
          <p className="sp-eyebrow sp-caption">
            GROWTH BEGINS IN EVERYDAY MOMENTS
          </p>
        </div>
      </Section>

      <Section tone="cherry" className="sp-section" label="At a glance">
        <ul className="sp-wrap sp-glance">
          {[
            "Parent-led activities",
            "Personalised to your child",
            "Therapist-guided planning",
          ].map((item, index) => (
            <li key={item}>
              <small>{number(index)}</small>
              {item}
            </li>
          ))}
        </ul>
      </Section>

      <Section id="how-it-works" tone="cream" className="sp-section">
        <div className="sp-wrap sp-how">
          <p className="sp-eyebrow">01 / HOW IT WORKS</p>
          <h2>A clear next step.</h2>
          <p className="sp-how-intro">
            Start with what your child can do today. Then build a home routine
            that changes as their needs do.
          </p>
          <ul className="sp-steps">
            {STEPS.map(([title, body], index) => (
              <li key={title}>
                <span>{number(index)}</span>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section id="for-families" tone="pistachio" className="sp-section">
        <div className="sp-wrap sp-families">
          <div className="sp-plan">
            <p className="sp-eyebrow">
              INSIDE SPROUT&nbsp; / &nbsp;EXAMPLE PLAN
            </p>
            <div className="sp-plan-head">
              <h2>This week’s plan</h2>
            </div>
            <ul>
              {PLAN.map(([title, meta], index) => (
                <li key={title}>
                  <span>{number(index)}</span>
                  <div>
                    <h3>{title}</h3>
                    <p>{meta}</p>
                  </div>
                  <span aria-hidden>→</span>
                </li>
              ))}
            </ul>
          </div>
          <img
            className="sp-hands"
            src="/sprout/hands.svg"
            alt="Two hands passing a smiling wooden block"
          />
          <div>
            <p className="sp-eyebrow">02 / FOR FAMILIES</p>
            <h2>
              Make practice part
              <br />
              of your day.
            </h2>
            <p className="sp-benefit">
              Get step-by-step guidance for activities that fit your child’s
              interests, sensory preferences and daily routines.
            </p>
            <ul className="sp-checks">
              {BENEFITS.map((benefit) => (
                <li key={benefit}>
                  <span aria-hidden>✓</span>
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section id="for-therapists" tone="cream" className="sp-section">
        <div className="sp-wrap sp-therapists">
          <p className="sp-kicker">For therapists</p>
          <h2>
            What happened
            <br />
            at home?
          </h2>
          <p className="sp-therapists-body">
            Before the next session, read the family’s notes and decide together
            what to try next. You can adjust the goal, write a new activity or
            review a suggestion from Sprout.
          </p>
          <div className="sp-note">
            <p className="sp-note-label">
              Example from a family’s practice log
            </p>
            <blockquote className="display">
              “She kept knocking the tower down. When I stopped building, she
              handed me another block.”
            </blockquote>
            <div className="sp-next">
              <h3>Next session</h3>
              <p>
                Try taking turns knocking the tower down. See how she asks to
                start again.
              </p>
            </div>
          </div>
        </div>
      </Section>

      <Section tone="cherry" className="sp-section">
        <div className="sp-wrap sp-research">
          <p className="sp-eyebrow">04 / THE RESEARCH</p>
          <h2>Why early support matters.</h2>
          <p className="sp-research-intro">
            Research on early intervention and parent training informs Sprout’s
            approach.
          </p>
          <div className="sp-findings">
            {FINDINGS.map(([value, text, source]) => (
              <div key={value}>
                <p className="display">{value}</p>
                <p className="sp-finding-text">{text}</p>
                <p className="sp-source">{source}</p>
              </div>
            ))}
          </div>
          <p className="sp-footnote">
            These findings describe prior research, not outcomes measured for
            Sprout.
          </p>
        </div>
      </Section>

      <Section id="our-story" tone="cream" className="sp-section">
        <div className="sp-wrap sp-story">
          <p className="sp-kicker">Our story</p>
          <h2>Beyond the clinic</h2>
          <div className="sp-story-copy">
            <p>
              We’re two engineering students from BITS Hyderabad. We started
              Sprout in June 2026 with a question. What happens between therapy
              sessions?
            </p>
            <p>
              We visited more than 15 clinics and therapy centres in Hyderabad
              and Jaipur. Now five therapists and speech-language pathologists,
              a special instructor and a parent are helping us review how we
              match skills to activities.
            </p>
          </div>
          <img
            className="sp-notebook"
            src="/sprout/notebook.svg"
            alt="Open field notebook with toy blocks and a pencil"
          />
        </div>
      </Section>

      <footer>
        <div className="sp-pistachio">
          <div className="sp-wrap sp-cta">
            <div>
              <p className="sp-eyebrow">EARLY AUTISM SUPPORT, AT HOME</p>
              <h2>Find your next small step.</h2>
            </div>
            <ButtonLink href="#how-it-works">
              Explore how Sprout works
            </ButtonLink>
          </div>
        </div>
        <div className="sp-cherry">
          <div className="sp-wrap sp-footer">
            <p className="sp-wordmark display">sprout</p>
            <nav aria-label="Footer">
              {NAV_LINKS.map((link) => (
                <a key={link.href} href={link.href} className="sp-link">
                  {link.label}
                </a>
              ))}
            </nav>
            <div className="sp-legal">
              <p>© 2026 Sprout</p>
              <p className="sp-contact">
                <span>Contact us at</span>
                <a href="mailto:sprout.desk.in@gmail.com">
                  sprout.desk.in@gmail.com
                </a>
                <span aria-hidden="true">·</span>
                <a href="tel:+916378385478">+91 6378385478</a>
                <span aria-hidden="true">·</span>
                <a href="tel:+917666602408">+91 7666602408</a>
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
