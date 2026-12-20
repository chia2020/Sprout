import { useState } from "react";

export function meta() {
  return [
    { title: "Sprout — Early autism support at home" },
    {
      name: "description",
      content:
        "A structured, parent-led program that helps you support your autistic child's development through everyday moments at home.",
    },
  ];
}

const display = "font-['Newsreader',serif] font-medium";
const eyebrow =
  "text-[11px] font-semibold uppercase tracking-[0.14em] text-[#53713b]";
const wrap = "mx-auto w-full max-w-[1440px] px-5 md:px-10 lg:px-[76px]";
const h2 = `${display} tracking-[-0.02em] text-[40px] leading-[1.1] lg:text-[52px]`;

const steps = [
  {
    title: "Child & caregiver onboarding",
    body: "Fill in a short questionnaire and share how your child learns, what they enjoy and what a typical day looks like.",
  },
  {
    title: "Initial developmental assessment",
    body: "Sprout builds a child profile that maps interests, preferences and everyday context.",
  },
  {
    title: "Developmental profile",
    body: "Current abilities and support needs are organised using the Autism Development Graph.",
  },
  {
    title: "Skill → activity mapping",
    body: "Relevant developmental skills are matched with suitable activities from the Activity Library.",
  },
  {
    title: "Personalised activity plan",
    body: "Manageable activities are recommended based on your child’s current skills, needs and interests.",
  },
  {
    title: "Parent-led home activities",
    body: "You run the activities offline or during everyday routines, following structured guidance.",
  },
  {
    title: "Caregiver observation",
    body: "Record how it went: prompting required, engagement, and what worked or did not.",
  },
  {
    title: "Progress & skill update",
    body: "Your observations update the developmental profile so change over time is tracked.",
  },
  {
    title: "Recommendation refinement",
    body: "The updated profile guides the next set of relevant activities.",
  },
];

const pages = [
  { label: "Set up", start: 0, end: 3, columns: "lg:grid-cols-4" },
  { label: "Practise at home", start: 4, end: 6, columns: "lg:grid-cols-3" },
  { label: "Review & adapt", start: 6, end: 8, columns: "lg:grid-cols-3" },
];

const navLinks = [
  ["How it works", "#how-it-works"],
  ["For families", "#for-families"],
  ["For therapists", "#for-therapists"],
  ["Our story", "#our-story"],
];

function Logo({ size = "lg" }: { size?: "lg" | "sm" }) {
  return (
    <a href="#top" className="flex items-center gap-2">
      <img src="/images/sprout-logo.svg" alt="" className="h-[26px] w-[26px]" />
      <span
        className={`${display} text-[#223b2a] ${size === "lg" ? "text-[30px] tracking-[-0.03em]" : "text-[24px] tracking-[-0.03em]"}`}
      >
        Sprout
      </span>
    </a>
  );
}

function PillButton({
  href,
  children,
  variant = "solid",
}: {
  href: string;
  children: React.ReactNode;
  variant?: "solid" | "outline";
}) {
  return (
    <a
      href={href}
      className={`inline-flex items-center gap-3 rounded-full px-[21px] py-[15px] text-sm font-semibold transition hover:opacity-85 ${
        variant === "solid"
          ? "bg-[#223b2a] text-[#fffef7]"
          : "border border-[#bfcab4] text-[#223b2a] hover:bg-[#eaefde]"
      }`}
    >
      {children}
      <span className="text-[15px] font-medium">↗</span>
    </a>
  );
}

function HowItWorks() {
  const [page, setPage] = useState(0);
  const current = pages[page]!;
  const arrowClass =
    "flex h-14 w-14 items-center justify-center rounded-full border border-[#bfcab4] text-2xl transition hover:bg-[#eaefde] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent";

  return (
    <section id="how-it-works" className="bg-[#f8f7ef]" data-node-id="3:6">
      <div className={`${wrap} py-12 lg:py-16`}>
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className={eyebrow}>01 / How it works</p>
            <h2 className={`${h2} mt-3`}>From first answers to next steps.</h2>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              aria-label="Show previous steps"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className={arrowClass}
            >
              ←
            </button>
            <button
              type="button"
              aria-label="Show next steps"
              disabled={page === pages.length - 1}
              onClick={() => setPage((p) => Math.min(pages.length - 1, p + 1))}
              className={arrowClass}
            >
              →
            </button>
          </div>
        </div>
        <div className={`mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 ${current.columns}`}>
          {steps.slice(current.start, current.end + 1).map((step, j) => (
            <article
              key={current.start + j}
              className="flex min-h-[260px] flex-col rounded-[16px] border border-[#d5ddcb] bg-[#fffef7] p-6"
            >
              <span className={`${display} text-[40px] leading-none text-[#638344]`}>
                {String(current.start + j + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-6 text-[20px] font-semibold leading-[27px]">
                {step.title}
              </h3>
              <p className="mt-3 text-[17px] leading-[27px] text-[#4d6051]">
                {step.body}
              </p>
            </article>
          ))}
        </div>
        <div className="mt-6 flex items-center justify-between border-t border-[#d5ddcb] pt-5">
          <h3 className={`${display} text-[28px] tracking-[-0.02em]`}>{current.label}</h3>
          <p className="text-[13px] text-[#4d6051]">
            {page + 1} / {pages.length}
          </p>
        </div>
      </div>
    </section>
  );
}

export default function HomeRoute() {
  return (
    <div
      id="top"
      className="min-h-screen scroll-smooth bg-[#f8f7ef] font-['Archivo',sans-serif] text-[#223b2a]"
      data-node-id="3:2"
    >
      <header className="bg-[#f8f7ef]" data-node-id="3:3">
        <div className={`${wrap} flex h-[90px] items-center justify-between`}>
          <Logo />
          <nav className="hidden gap-[34px] text-sm font-semibold md:flex">
            {navLinks.map(([l, h]) => (
              <a key={l} href={h} className="hover:opacity-70">
                {l}
              </a>
            ))}
          </nav>
          <div className="hidden sm:block">
            {/* /program is not built yet; app/routes/program.tsx renders a Coming Soon placeholder. */}
            <PillButton href="/program">Explore the program</PillButton>
          </div>
        </div>
      </header>

      <section className="bg-[#f8f7ef]" data-node-id="3:4">
        <div
          className={`${wrap} grid items-center gap-12 pb-16 pt-10 lg:grid-cols-[55fr_45fr] lg:gap-16 lg:py-[64px]`}
        >
          <div className="max-w-[620px]">
            <h1
              className={`${display} text-[44px] leading-[1.08] tracking-[-0.02em] sm:text-[56px] lg:text-[60px] lg:leading-[1.06]`}
            >
              Know what to do at home between therapy sessions.
            </h1>
            <p className="mt-6 max-w-[46ch] text-[18px] leading-[29px] text-[#4d6051]">
              Everyday guidance built to work alongside your child’s clinical
              therapy—never to replace it.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-6">
              <a
                href="/#contact"
                className="rounded-full bg-[#638344] px-7 py-4 text-sm font-semibold text-[#fffef7] transition hover:opacity-85"
              >
                Get Started
              </a>
              <a
                href="/#our-story"
                className="text-sm font-semibold text-[#223b2a] underline-offset-4 hover:underline"
              >
                Our Story →
              </a>
            </div>
            <p className="mt-8 border-t border-[#d9dfcd] pt-5 text-[13px] leading-5 text-[#6b7a6b]">
              An adjunct support tool alongside speech, OT, or ABA therapy.
            </p>
          </div>
          <div className="overflow-hidden rounded-[12px]" data-node-id="3:38">
            <img
              src="/images/hero.png"
              alt="Parent and child playing together"
              className="aspect-[4/5] w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="bg-[#e4eda8]" data-node-id="3:5">
        <div
          className={`${wrap} flex flex-col gap-3 py-6 text-[15px] font-semibold md:flex-row md:justify-between`}
        >
          {[
            "Set up in four steps",
            "Practise at home with guidance",
            "Review and adapt as you go",
          ].map((t, i) => (
            <div key={t} className="flex items-center gap-3">
              <span className="text-[11px] tracking-[0.09em] text-[#4a5f36]">
                0{i + 1}
              </span>
              {t}
            </div>
          ))}
        </div>
      </section>

      <HowItWorks />

      <section id="for-families" className="bg-[#eaefde]" data-node-id="3:7">
        <div
          className={`${wrap} grid items-center gap-12 py-16 lg:grid-cols-[600px_1fr] lg:gap-[76px] lg:py-[76px]`}
        >
          <div className="rounded-[26px] bg-[#dce8cf] p-5 sm:p-[34px]">
            <p className={eyebrow}>Inside Sprout &nbsp;/&nbsp; Example plan</p>
            <div className="mt-4 rounded-[17px] bg-[#fffef7] p-[25px]">
              <div className="flex items-center justify-between border-b border-[#d9dfcd] pb-[18px]">
                <h3 className={`${display} text-[24px] tracking-[-0.02em]`}>
                  This week’s plan
                </h3>
                <span className="rounded-full bg-[#eaefde] px-[10px] py-[6px] text-[11px] font-semibold text-[#53713b]">
                  2 activities
                </span>
              </div>
              {[
                ["01", "Take turns stacking", "Play  ·  5 minutes"],
                ["02", "Choose a snack together", "Communication  ·  5 minutes"],
              ].map(([n, t, m], i) => (
                <div
                  key={n}
                  className={`flex items-center gap-3 pt-[18px] ${i === 0 ? "border-b border-[#d9dfcd] pb-[18px]" : ""}`}
                >
                  <span
                    className={`flex h-[37px] w-[37px] shrink-0 items-center justify-center rounded-[10px] text-[11px] font-semibold text-[#53713b] ${i === 0 ? "bg-[#e4eda8]" : "bg-[#eaefde]"}`}
                  >
                    {n}
                  </span>
                  <div className="flex-1">
                    <div className="text-sm font-semibold">{t}</div>
                    <div className="text-xs text-[#4d6051]">{m}</div>
                  </div>
                  <span className="text-[17px] text-[#53713b]">→</span>
                </div>
              ))}
            </div>
          </div>
          <div className="max-w-[510px]">
            <p className={eyebrow}>02 / For families</p>
            <h2 className={`${h2} mt-4`}>Make practice part of your day.</h2>
            <p className="mt-4 text-base leading-[25px] text-[#4d6051]">
              Get step-by-step guidance for activities that fit your child’s
              interests, sensory preferences and daily routines.
            </p>
            <ul className="mt-8 space-y-4 text-[15px] leading-[22px]">
              {[
                "Activities you can do offline, at your own pace",
                "Short-term targets connected to longer-term goals",
                "A way to record what worked and see changes over time",
              ].map((t) => (
                <li key={t} className="flex gap-[9px]">
                  <span className="font-semibold text-[#53713b]">✓</span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="for-therapists" className="bg-[#f8f7ef]" data-node-id="3:8">
        <div
          className={`${wrap} grid items-center gap-12 py-16 lg:grid-cols-[570px_1fr] lg:gap-[76px] lg:py-20`}
        >
          <div>
            <p className={eyebrow}>03 / For therapists</p>
            <h2 className={`${h2} mt-4`}>
              Keep care connected between sessions.
            </h2>
            <p className="mt-5 max-w-[510px] text-[17px] leading-[27px] text-[#4d6051]">
              Sprout gives therapists and caregivers a shared view of home
              practice, so what happens at home can shape the next session and
              the next activity.
            </p>
            <ul className="mt-9 border-t border-[#d5ddcb]">
              {[
                "Review child progress and caregiver notes",
                "Create custom activities or review suggested ones",
                "Set weekly or monthly targets together",
              ].map((t, i) => (
                <li
                  key={t}
                  className="flex items-center gap-[13px] border-b border-[#d5ddcb] py-[10px] text-[15px] font-medium last:border-b-0"
                >
                  <span className="text-[11px] font-semibold tracking-[0.14em] text-[#53713b]">
                    0{i + 1}
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <img
            src="/images/therapist.png"
            alt="Therapist and caregiver conversation"
            className="aspect-[642/416] w-full rounded-3xl object-cover"
          />
        </div>
      </section>

      <section className="bg-[#223b2a]" data-node-id="3:9">
        <div className={`${wrap} py-16 lg:py-[71px]`}>
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className={`${eyebrow} !text-[#e4eda8]`}>04 / The research</p>
              <h2 className={`${h2} mt-3 text-[#fffef7]`}>
                Why early support matters.
              </h2>
            </div>
            <p className="max-w-[320px] text-base leading-[26px] text-[#dce6ce]">
              Research on early intervention and parent training informs
              Sprout’s approach.
            </p>
          </div>
          <div className="mt-9 grid gap-5 md:grid-cols-2">
            {[
              ["53%", "of children with ASD did not receive timely early-intervention services, according to the cited report.", "Autism Research Review International · Vol. 36, No. 3 (2022)"],
              ["90%", "of individually delivered parent-training programs for autistic children showed measurable effectiveness in a systematic review.", "Systematic review of parent training interventions · PMC9276588 (2022)"],
            ].map(([n, d, c]) => (
              <div key={n} className="rounded-[17px] bg-[#2d4633] p-[27px]">
                <div
                  className={`${display} text-[60px] leading-[67px] tracking-[-0.03em] text-[#e4eda8]`}
                >
                  {n}
                </div>
                <p className="mt-3 text-base leading-[25px] text-[#fffef7]">
                  {d}
                </p>
                <p className="mt-[14px] text-xs leading-[18px] text-[#dce6ce]">
                  {c}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-9 text-[13px] leading-5 text-[#dce6ce]">
            These findings describe prior research, not outcomes measured for
            Sprout.
          </p>
        </div>
      </section>

      <section id="our-story" className="bg-[#f8f7ef]" data-node-id="3:10">
        <div
          className={`${wrap} grid items-center gap-12 py-16 lg:grid-cols-[550px_1fr] lg:gap-[115px] lg:py-[82px]`}
        >
          <div>
            <p className={eyebrow}>05 / Our story</p>
            <h2 className={`${h2} mt-4`}>It started with listening.</h2>
            <p className="mt-4 max-w-[502px] text-[17px] leading-[27px] text-[#4d6051]">
              Two engineering students from BITS Hyderabad started Sprout as a
              passion project in June 2026. They visited therapy centres in
              Hyderabad and Jaipur to understand what families need between
              appointments.
            </p>
            <p className="mt-4 max-w-[502px] text-base leading-[25px] text-[#4d6051]">
              The skill-to-activity framework is built, and the team is
              validating it with clinicians before piloting the program.
            </p>
          </div>
          <div className="rounded-[22px] bg-[#eaefde] p-6 sm:p-8">
            <p className={eyebrow}>Who’s helping shape Sprout</p>
            <div className="mt-[18px] flex flex-col gap-2 border-b border-[#cbdfc1] pb-[18px] sm:flex-row sm:items-center sm:gap-[15px]">
              <span
                className={`${display} text-[57px] leading-[65px] tracking-[-0.03em]`}
              >
                15+
              </span>
              <span className="text-[15px] leading-[23px] text-[#4d6051]">
                therapy centres and clinics visited
                <br />
                across Hyderabad and Jaipur
              </span>
            </div>
            <h3 className="mt-[19px] text-[17px] font-semibold leading-[23px]">
              The validation team
            </h3>
            <p className="mt-[5px] text-[15px] leading-6 text-[#4d6051]">
              Five therapists and speech-language pathologists, one special
              instructor and one parent.
            </p>
          </div>
        </div>
      </section>

      <section id="contact" className="bg-[#e4eda8]" data-node-id="3:11">
        <div
          className={`${wrap} grid gap-10 py-16 lg:grid-cols-[1fr_auto] lg:items-center lg:py-[72px]`}
        >
          <div>
            <p className={eyebrow}>Contact us</p>
            <h2 className={`${h2} mt-3`}>Let’s talk about your child.</h2>
            <p className="mt-4 max-w-[520px] text-base leading-[25px] text-[#4d6051]">
              Reach out if you are a therapist, a caregiver or a school looking
              to pilot Sprout.
            </p>
          </div>
          <div className="flex flex-col gap-3 rounded-[22px] bg-[#fffef7] p-7 text-[15px] lg:min-w-[340px]">
            <div>
              <p className={eyebrow}>Phone</p>
              <p className="mt-1 font-semibold">+91 7666602408</p>
              <p className="font-semibold">+91 6378385478</p>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-[#f8f7ef]" data-node-id="3:13">
        <div className={`${wrap} pb-10 pt-8`}>
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <Logo size="sm" />
            <nav className="flex flex-wrap gap-x-7 gap-y-2 text-[13px] font-semibold">
              {navLinks.map(([l, h]) => (
                <a key={l} href={h} className="hover:opacity-70">
                  {l}
                </a>
              ))}
            </nav>
          </div>
          <div className="mt-[23px] flex flex-col justify-between gap-2 border-t border-[#d9dfcd] pt-6 text-xs text-[#4d6051] md:flex-row">
            <span>© 2026 Sprout</span>
            <span>
              Sprout is in development. It does not provide a diagnosis or
              replace professional care.
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
