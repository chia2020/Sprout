import "../sprout.css";

const NAV_LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#for-families", label: "For families" },
  { href: "/#for-therapists", label: "For therapists" },
  { href: "/#our-story", label: "Our story" },
];

export function meta() {
  return [{ title: "Explore Sprout — Program in progress" }];
}

export default function ExploreRoute() {
  return (
    <div className="sprout">
      <header className="sp-pistachio">
        <div className="sp-wrap sp-nav">
          <a href="/" className="sp-logo display" aria-label="Sprout home">
            sprout
          </a>
          <nav className="sp-menu" aria-label="Main">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className="sp-link">
                {link.label}
              </a>
            ))}
          </nav>
          <a href="/#how-it-works" className="sp-button">
            Learn how it works <span aria-hidden>↗</span>
          </a>
        </div>
      </header>

      <main className="sp-pistachio">
        <div className="sp-wrap sp-explore">
          <div className="sp-explore-copy">
            <p className="sp-eyebrow">SPROUT PROGRAM</p>
            <h1>Still in progress.</h1>
            <p className="sp-lede">
              We’re putting the finishing touches on the Sprout program. Check
              back soon to explore personalised activities and weekly plans.
            </p>
            <a href="/" className="sp-button">
              Back to home <span aria-hidden>←</span>
            </a>
          </div>
          <img
            className="sp-explore-art"
            src="/sprout/hands.svg"
            alt="Hands passing a smiling wooden block"
          />
        </div>
      </main>

      <footer>
        <div className="sp-cherry">
          <div className="sp-wrap sp-explore-footer">
            <p className="sp-wordmark display">sprout</p>
            <p>Sprout is in development. It does not provide a diagnosis or replace professional care.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
