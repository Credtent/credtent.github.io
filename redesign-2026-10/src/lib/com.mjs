import { ADDRESS_HTML, BETA_BUTTON, BETA_LABEL, BOOK, CAPSULE, CONTENT_PARTNER_INQUIRY, LICENSE_SENTENCE, OPT_OUT_FLOW, RIGHTS_EXPLAINED, RIGHT_MEANS, SIGN_UP } from "./copy.mjs";
import { ORG_ID, diagramHtml, figure, formSlot, picture, tallyEmbed } from "./render.mjs";
import { COM_HERO_SIZES, comHero } from "./heroes.mjs";

function editions() {
  return `<ul class="editions">
    <li><p class="kicker">E-book</p><p>A standalone digital edition.</p></li>
    <li><p class="kicker">Paperback</p><p>Preorder. A standalone printed edition.</p></li>
    <li><p class="kicker">Living Book</p><p>The digital book with updates each quarter through 2027 and 2028.</p></li>
  </ul>`;
}

function bookBand() {
  return `<section class="section">
    <div class="wrap">
      <div>
        <p class="eyebrow">The Collaborithmic Age</p>
        <h2>Understand how creativity and AI can work together.</h2>
        <p class="lede">Written by Credtent CEO E.R. Burgess, the book draws on his years of content valuation and two and a half years developing full-cycle AI licensing to explore how to use AI, how to understand the value of your work, and how to keep your creative skills and judgment strong.</p>
        <div class="btn-row"><a class="btn" href="${BOOK}">Explore the book</a></div>
        ${editions()}
      </div>
    </div>
  </section>`;
}

// The free opt-out, one line under the opening buttons. It sits on the navy band, so the link is white.
function optOutLine(style) {
  return `<p style="${style}"><a href="https://credtent.org/opt-out" style="color:#fff">Just want to opt out? It is free.</a></p>`;
}

function serviceNode(id, name, description) {
  return {
    "@type": "Service",
    "@id": id,
    name,
    provider: { "@id": ORG_ID },
    description
  };
}

// The content-owner page's opening line, repeated in its service data for search.
const CONTENT_OWNERS = "Credtent licenses work from authors, musicians, filmmakers, publishers, studios, archives, and data providers to AI companies, within limits the owner sets.";

export function comPages(images) {
  const hero = (key, opts = {}) => figure(images[key], { priority: !!opts.priority, sizes: opts.sizes || "(min-width: 1000px) 520px, 100vw", className: "shot" });
  const preload = (key) => `<link rel="preload" as="image" href="${images[key].base}-${images[key].widths.at(-1)}.avif" type="image/avif" imagesrcset="${images[key].widths.map((w) => `${images[key].base}-${w}.avif ${w}w`).join(", ")}" imagesizes="(min-width: 1000px) 50vw, 100vw" fetchpriority="high">`;

  return [
    {
      path: "/",
      title: "Credtent: Neutral AI Content Licensing Marketplace",
      description: "Credtent bridges content owners and AI companies through consent, licensing, and compensation.",
      eyebrow: "Connecting creativity and AI",
      h1: "Creative work.<br>Clear AI permissions.<br>Value for both.",
      capsule: CAPSULE.comHome,
      capsuleOutsideHero: true,
      heroBand: true,
      lede: "Credtent helps content owners and AI companies agree on how AI may use creative work, what that work is worth, and how its owners are paid.",
      actions: `<div class="btn-row"><a class="btn" href="${SIGN_UP}">Sign up</a><a class="btn btn-ghost" href="/contact">Contact us</a></div>`,
      // Brackett round three: the two-sided hero, creative frame meets AI-team frame (src/lib/heroes.mjs).
      heroHtml: comHero(images, {
        eyebrow: "Connecting creativity and AI",
        lede: "Credtent helps content owners and AI companies agree on how AI may use creative work, what that work is worth, and how its owners are paid.",
        actions: `<a class="btn" href="${SIGN_UP}">Sign up</a><a class="btn btn-ghost" href="/contact">Contact us</a>${optOutLine("flex-basis:100%;margin:4px 0 0")}`
      }),
      disclosures: [
        "Training and display permissions are agreed separately, and source visits are not guaranteed.",
        "The valuation inputs shown on this page are illustrative and are not a pricing formula. Evidence, assumptions, and intended use inform the assessment, and the parties agree the final price."
      ],
      preload: preload("filmmaker").replace("(min-width: 1000px) 50vw, 100vw", COM_HERO_SIZES),
      faq: [
        { q: "What is Credtent?", a: CAPSULE.comHome },
        { q: "Does a license replace a company's own legal duties?", a: LICENSE_SENTENCE },
        { q: "Are source visits guaranteed?", a: "No. Source visits are not guaranteed. Training and display permissions are agreed separately." }
      ],
      main: `
      <section class="section section-white">
        <div class="wrap">
          <p class="eyebrow">Two sides. Shared opportunity.</p>
          <h2 class="h2-wide">A neutral marketplace connecting content owners <br class="br-desk">and AI companies.</h2>
          <p class="capsule">${CAPSULE.comHome}</p>
          <p class="note">${RIGHTS_EXPLAINED}</p>
          <div class="grid-2" style="margin-top:28px">
            <article class="card">
              ${hero("editor", { sizes: "(min-width: 1000px) 480px, 100vw" }).replace('class="shot"', 'class="shot"')}
              <p class="kicker">Content Owners</p>
              <h3>Choose what to license and what to withhold.</h3>
              <p>Opt your work out of AI training, or license it for AI training and AI answers.</p>
              <p>This works for:</p><ul class="audience-list"><li>Authors</li><li>Publishers</li><li>Studios</li><li>Archives</li><li>Data providers</li><li>Musicians</li><li>Filmmakers</li><li>Poets</li><li>Artists</li><li>Photographers</li></ul>
              <p><a href="/content-owners">Explore content-owner options</a></p>
            </article>
            <article class="card">
              ${hero("aiTeam", { sizes: "(min-width: 1000px) 480px, 100vw" })}
              <p class="kicker">AI Companies</p>
              <h3>Find content for training and AI citation rights.</h3>
              <p>License work for Train, RAG and Citation.</p>
              <p class="note">${LICENSE_SENTENCE}</p>
              <p><a href="/ai-training">Explore content licensing</a></p>
            </article>
          </div>
        </div>
      </section>
      <section class="section section-warm">
        <div class="wrap">
          <p class="eyebrow">Content valuation</p>
          <h2>Understand your content's value. Explore your licensing options.</h2>
          <p class="lede">A paid custom valuation assesses what your content is worth for AI licensing, so you start a price conversation with evidence. The free Baseline counts the works you add and does not say what they are worth.</p>
          <h3 style="margin-top:28px">The Burgess-Buckwalter methodology, the Credtent Universal Content Valuation System</h3>
          ${diagramHtml()}
          <div class="btn-row"><a class="btn" href="/valuation">Request a valuation</a></div>
        </div>
      </section>
      <section class="section section-white">
        <div class="wrap">
          <p class="eyebrow">How licensing works</p>
          <h2>Your work. New ways to earn.</h2>
          <div class="steps" style="margin-top:28px">
            <article class="step"><p class="kicker">01</p><h3>Choose the rights.</h3><p>Define which content, uses, and exclusions you want to offer.</p></article>
            <article class="step"><p class="kicker">02</p><h3>Understand your value.</h3><p>Credtent helps assess your content's value alongside the intended AI use.</p></article>
            <article class="step"><p class="kicker">03</p><h3>Agree on terms.</h3><p>Set permitted use, attribution, compensation, reporting, and renewal terms together.</p></article>
            <article class="step"><p class="kicker">04</p><h3>Get paid.</h3><p>Receive licensing payments and agreed reporting under the contract.</p></article>
          </div>
        </div>
      </section>
      <section class="section">
        <div class="wrap">
          <div>
            <p class="eyebrow">Full-cycle licensing</p>
            <h2>Agree how AI can use your content.</h2>
            <p class="lede">Training rights and use in AI answers are agreed separately, and each has its own terms.</p>
            <h3 style="margin-top:22px">Train</h3>
            <p>License a defined set of works with documented origins. The Train license sets scope, compensation, and access to new work from creatives and subject-matter experts.</p>
            <p><a href="/ai-training">Explore Train licensing</a></p>
            <h3 style="margin-top:22px">Use in AI answers</h3>
            <p>A Citation license sets how much of your work an AI answer may show, how it credits and links to you, and how you are paid, including for appearances that earn no click.</p>
            <p><a href="/citation-licensing">Explore Citation licensing</a></p>
          </div>
        </div>
        <div class="wrap media-wide">${hero("podcast", { sizes: "(min-width: 1120px) 1064px, 100vw" })}</div>
      </section>
      <section class="book-banner" aria-label="New book"><div class="wrap"><p><a href="/about#collaborithmic-age">Now available as an e-book: <cite>The Collaborithmic Age</cite>, written by Credtent CEO E.R. Burgess.</a></p></div></section>`
    },
    {
      path: "/content-owners",
      title: "License Your Content to AI Companies | Credtent",
      description: "Choose what to license, agree terms, and get paid. Valuation can stand on its own.",
      eyebrow: "Content owners",
      h1: "Choose what to license, agree on terms, get paid.",
      capsule: CONTENT_OWNERS,
      crumbs: [{ name: "Content owners", href: "https://credtent.com/content-owners" }],
      crumbName: "Content owners",
      extraLd: [serviceNode("https://credtent.com/content-owners#service", "Licensing for content owners", CONTENT_OWNERS)],
      actions: `<div class="btn-row"><a class="btn" href="${CONTENT_PARTNER_INQUIRY}">Talk with us</a><a class="btn btn-ghost" href="${SIGN_UP}">Sign up</a></div>${optOutLine("margin:16px 0 0")}`,
      media: hero("editor", { priority: true }),
      preload: preload("editor"),
      faq: [
        { q: "What do I keep when I list my catalog with Credtent?", a: "You keep full ownership. Credtent acts as your licensing agent and holds only limited representation rights for AI licensing, which you can end at any time. Listing transfers no copyright, and the license you grant Credtent is non-exclusive unless you agree otherwise in writing. You set limits by vertical, use case, and type of application, and Credtent licenses within those limits." },
        { q: "How does the revenue split work?", a: "Credtent's standard terms set an 85/15 split: content partners receive what Credtent receives for a license of their content, minus Credtent's 15% platform fee, minus third-party transaction costs. The Terms of Service list every deduction." },
        { q: "When do Credtent partners get paid?", a: "Credtent pays content partners quarterly, within 30 days after the end of each calendar quarter in which the revenue is earned. Each payment comes with a statement of the licensing revenue, Credtent's 15% fee, and the amount paid to you." },
        { q: "Can I get a valuation without a licensing mandate?", a: "Yes. Obtain a valuation independently, then decide whether you want help finding licensing partners." },
        { q: "Where do individual creatives opt out?", a: "Individual creatives opt out for free on credtent.org, with no licensing agreement required." }
      ],
      main: `<section class="section section-white"><div class="wrap split">
        <div class="prose">
          <p class="eyebrow">What you keep</p>
          <h2>Your catalog stays yours.</h2>
          <p class="lede">You keep full ownership of everything you list.</p>
          <p>Credtent acts as your licensing agent and owns none of the content it licenses. It holds only limited representation rights for AI licensing, and you can end them at any time.</p>
          <p class="note">Listing transfers no copyright, and the license you grant Credtent is non-exclusive unless you agree otherwise in writing.</p>
        </div>
        <ul class="check-list">
          <li>Full ownership of your work</li>
          <li>Exclusions by licensee or by whole category</li>
          <li>License terms that bar reproducing your work in outputs</li>
          <li>Quarterly payment of license fees with a statement for each payment</li>
        </ul>
      </div></section>
      <section class="section"><div class="wrap prose">
        <p class="eyebrow">The economics</p>
        <h2>Standard 85/15 terms for the people whose work was licensed.</h2>
        <p class="stat-figure" aria-hidden="true">85%</p>
        <p class="stat-caption">Credtent's standard terms set an 85/15 split: content partners receive what Credtent receives for a license of their content, minus Credtent's 15% platform fee, minus third-party transaction costs. The Terms of Service list every deduction.</p>
      </div></section>
      <section class="section section-white"><div class="wrap">
        <p class="eyebrow">What you get</p>
        <h2>What a Credtent content partner gets.</h2>
        <p class="lede">You register your catalog once and set your terms, and Credtent brings it to AI companies while you keep control.</p>
        <div class="grid-3" style="margin-top:24px">
          <article class="card"><h3>License at scale</h3><p>List your full catalog once, with bulk metadata intake, standard deal terms, and one view of every licensee.</p></article>
          <article class="card"><h3>Output terms</h3><p>License terms bar licensees from reproducing your protected work in their outputs.</p></article>
          <article class="card"><h3>Provenance certification</h3><p>Creative Origin certification adds a neutral, third-party record of where your work came from.</p></article>
        </div>
        <div class="grid-3" style="margin-top:24px">
          <article class="card"><h3>Valuation</h3><p>A valuation gives you an informed starting point for a price conversation, with no public score and no promised price.</p><p><a href="/valuation">Explore content valuation</a></p></article>
          <article class="card"><h3>Train licensing</h3><p>${RIGHT_MEANS.train} Define the works, the rights, and access to new work.</p><p><a href="/ai-training">Explore Train licensing</a></p></article>
          <article class="card"><h3>Citation licensing</h3><p>${RIGHT_MEANS.citation} Set excerpt limits, attribution, and compensation.</p><p><a href="/citation-licensing">Explore Citation licensing</a></p></article>
        </div>
      </div></section>
      <section class="section"><div class="wrap">
        <p class="eyebrow">How it works</p>
        <h2>Four steps from catalog to payment.</h2>
        <p class="lede">Register once, and earn on every deal Credtent closes for your catalog.</p>
        <div class="steps" style="margin-top:24px">
          <article class="step"><p class="kicker">01</p><h3>Submit your catalog</h3><p>Share catalog metadata, proof of ownership, and your licensing terms, with bulk intake for large catalogs.</p></article>
          <article class="step"><p class="kicker">02</p><h3>Provenance certification</h3><p>Credtent verifies ownership, adds Creative Origin certification, and tags your content so AI buyers can find it.</p></article>
          <article class="step"><p class="kicker">03</p><h3>Credtent licenses your work</h3><p>Credtent brings your content to AI companies.</p><p class="note">You set limits by vertical, use case, and type of application, and Credtent licenses within those limits.</p></article>
          <article class="step"><p class="kicker">04</p><h3>You are paid</h3><p>Credtent pays your share each quarter, within 30 days after the quarter ends, with a statement for each payment.</p></article>
        </div>
      </div></section>
      <section class="section section-white"><div class="wrap prose">
        <p class="eyebrow">Talk to the team</p>
        <h2>Tell us about your content.</h2>
        <p>Tell us the format, volume, and subject areas of your catalog, and who owns the rights. We aim to send an onboarding plan within 5 business days.</p>
        <div class="btn-row"><a class="btn" href="${CONTENT_PARTNER_INQUIRY}">Talk with us</a><a class="btn btn-ghost" href="mailto:hello@credtent.org">Email us</a></div>
      </div></section>`
    },
    {
      path: "/ai-companies",
      title: "License Content for Train, RAG and Citation | Credtent",
      description: "Credtent arranges AI training and AI answer licenses for work that publishers, studios, archives, and data providers chose to offer, with a named manifest and disclosure pack.",
      eyebrow: "AI Companies",
      h1: "Find content for training and AI citation rights.",
      capsule: "Credtent arranges AI training and AI answer licenses for work that publishers, studios, archives, and data providers chose to offer, with a named manifest and disclosure pack.",
      capsuleNote: RIGHTS_EXPLAINED,
      lede: "One standard contract and one NDA give you access to many rights holders.",
      crumbs: [{ name: "AI companies", href: "https://credtent.com/ai-companies" }],
      actions: `<div class="btn-row"><a class="btn" href="/contact#ai-licensing">Request a licensing call</a><a class="btn btn-ghost" href="#how-it-works">See how it works</a></div>`,
      media: hero("aiTeam", { priority: true }),
      preload: preload("aiTeam"),
      extraLd: [serviceNode("https://credtent.com/ai-companies#service", "Licensing for AI companies", CAPSULE.training)],
      faq: [
        { q: "What comes with a Credtent license?", a: "The rights the contracting rights holders warranted, a named manifest of the works, and a disclosure pack your counsel can use for EU AI Act Art. 53 and California AB 2013 filings. Those laws still apply to you as the developer, and any indemnity is only what the signed license says." },
        { q: "Can you license content we already trained on?", a: "We can structure a going-forward license and a covenant not to sue over past use from the rights holders who sign, limited to the named works. Neither one binds a rights holder who did not sign, and neither one satisfies the developer's regulatory obligations." },
        { q: "Does a Citation license include Train?", a: "No. Train and Citation are agreed separately. A source link on its own does not grant a Train license." }
      ],
      main: `
      <section class="section section-white">
        <div class="wrap">
          <p class="eyebrow">What's covered</p>
          <h2>What a Credtent license includes.</h2>
          <p class="lede">Each license covers the uses you define and names every work it includes.</p>
          <ul class="audience-list" style="margin-top:20px">
            <li>A named manifest of the licensed works</li>
            <li>A record of which rights holder warranted which rights</li>
            <li>A disclosure pack for EU AI Act Art. 53 and California AB 2013 filings</li>
            <li>One contract that reaches many rights holders</li>
          </ul>
          <p class="note">${LICENSE_SENTENCE}</p>
        </div>
      </section>
      <section class="section">
        <div class="wrap">
          <p class="eyebrow">The registry</p>
          <h2>Work that rights holders chose to offer.</h2>
          <p class="lede">Credtent's registry lists works that publishers, studios, archives, and data providers have chosen to offer for AI licensing under standard terms.</p>
          <p>Credtent holds the record of each work and its rights. The rights holder delivers the content under the license on a dated delivery plan.</p>
          <ul class="fact-row">
            <li><strong>Formats:</strong> text, audio, video, images, and structured data.</li>
            <li><strong>Verticals:</strong> education, healthcare, sports, entertainment, and media.</li>
          </ul>
        </div>
      </section>
      <section class="section section-white">
        <div class="wrap">
          <p class="eyebrow">What you get</p>
          <h2>Why license through Credtent?</h2>
          <div class="grid-2" style="margin-top:28px">
            <article class="card"><h3>Selected catalogs</h3><p>The works come from publishers, studios, and archives that own the rights.</p></article>
            <article class="card"><h3>A neutral partner</h3><p>We build no AI models, own none of the content we license, and do not compete with the companies we license to.</p></article>
            <article class="card"><h3>Provenance-tagged content</h3><p>Each work carries metadata and a record of where it came from.</p></article>
            <article class="card"><h3>Standard terms</h3><p>One standard contract and standard deal terms reduce the back-and-forth before signing.</p></article>
          </div>
        </div>
      </section>
      <section class="section" id="how-it-works">
        <div class="wrap">
          <p class="eyebrow">How it works</p>
          <h2>From first call to a scoped proposal in days.</h2>
          <p class="lede">We find the right rights holders, fit the license to your use case, and deliver a named manifest and disclosure pack with it.</p>
          <div class="steps" style="margin-top:28px">
            <article class="step"><p class="kicker">01</p><h3>Scope the deal</h3><p>We start with a 20-minute call about the content you need, your use case, and your compliance requirements.</p></article>
            <article class="step"><p class="kicker">02</p><h3>Get a proposal</h3><p>We aim to send a scoped proposal within 5 business days: works, terms, pricing, and disclosure pack.</p></article>
            <article class="step"><p class="kicker">03</p><h3>Sign once</h3><p>You sign one standardized contract and one NDA for access to many rights holders.</p></article>
            <article class="step"><p class="kicker">04</p><h3>Receive your disclosure pack</h3><p>The pack arrives with a named manifest of the licensed works, which your counsel can use for filings.</p></article>
          </div>
        </div>
      </section>
      <section class="section section-white">
        <div class="wrap grid-2">
          <article class="card"><h3>Train licensing</h3><p>License a defined set of works with documented origins, agreed scope and compensation, and access to new work.</p><p><a href="/ai-training">Read how Train licensing works</a></p></article>
          <article class="card"><h3>Citation licensing</h3><p>Excerpt limits, attribution and citation, source links, and compensation for licensed appearances in AI answers.</p><p><a href="/citation-licensing">Read how Citation licensing works</a></p></article>
        </div>
      </section>
      <section class="section section-tint">
        <div class="wrap">
          <p class="eyebrow">Start the conversation</p>
          <h2>Request a 20-minute licensing call.</h2>
          <p class="lede">Tell us what you are building and which content you need. We aim to send a proposal within 5 business days.</p>
          <div class="btn-row"><a class="btn" href="/contact#ai-licensing">Request a licensing call</a></div>
        </div>
      </section>`
    },
    {
      path: "/services",
      title: "Services | Credtent",
      description: "Valuation, Train licensing, Citation licensing, and auditing.",
      eyebrow: "Services",
      h1: "Services for both sides of a license.",
      capsule: "Credtent offers four services: content valuation, AI training licensing, licensing for AI answers (Generative Results Referencing), and periodic AI model audits.",
      crumbs: [{ name: "Services", href: "https://credtent.com/services" }],
      faq: [
        { q: "Which service comes first?", a: "Many catalogs start with a valuation, then choose training rights, display rights, or both." },
        { q: "Where is auditing?", a: "Auditing of observable model responses is described on credtent.org and is not proof of dataset inclusion." }
      ],
      main: `<section class="section section-white"><div class="wrap">
        <h2>What does Credtent offer?</h2>
        <div class="grid-2" style="margin-top:24px">
        <article class="card"><h3>Content valuation</h3><p>A paid custom valuation gives you an informed starting point for a price conversation.</p><p><a href="/valuation">Explore content valuation</a></p></article>
        <article class="card"><h3>Train licensing</h3><p>${RIGHT_MEANS.train} License a defined set of works, with documented origins.</p><p><a href="/ai-training">Explore Train licensing</a></p></article>
        <article class="card"><h3>Citation licensing</h3><p>${RIGHT_MEANS.citation} The license sets excerpt limits, credit, and payment.</p><p><a href="/citation-licensing">Explore Citation licensing</a></p></article>
        <article class="card"><h3>Auditing</h3><p>Opt-Out Premium enrolls works in Credtent's periodic AI model audits. Licensing does not include audits.</p><p><a href="https://credtent.org/resources/auditing">Read how auditing works</a></p></article>
        </div>
      </div></section>`
    },
    {
      path: "/citation-licensing",
      title: "Citation licensing | Credtent",
      description: "Set excerpt limits, support visits to the source, and agree compensation for licensed appearances in AI answers.",
      eyebrow: "Your content in AI answers",
      h1: "More control over your content in AI answers.",
      capsule: CAPSULE.citation,
      actions: `<div class="btn-row"><a class="btn" href="/contact#ai-licensing">Talk about Citation licensing</a></div>`,
      media: hero("citation", { priority: true, sizes: "(min-width: 1000px) 560px, 100vw" }),
      preload: preload("citation"),
      crumbs: [{ name: "Citation licensing", href: "https://credtent.com/citation-licensing" }],
      extraLd: [serviceNode("https://credtent.com/citation-licensing#service", "Citation licensing", CAPSULE.citation)],
      faq: [
        { q: "What is Citation?", a: CAPSULE.citation },
        { q: "Are source visits promised?", a: "No. Source visits are not guaranteed. Compensation and excerpt limits depend on the agreement." },
        { q: "Does a Citation license include Train?", a: "No. Train is a separate right and is agreed explicitly. A source link alone does not establish permission." }
      ],
      main: `<section class="section section-white"><div class="wrap grid-3">
        <article class="card"><h3>Support source visits.</h3><p>Prominent attribution and source links invite people to explore the original article, image, audio, or video.</p></article>
        <article class="card"><h3>Get paid for use.</h3><p>Agree compensation for licensed appearances, including appearances that do not lead to a click.</p></article>
        <article class="card"><h3>Set the limits.</h3><p>Define acceptable excerpts so an AI answer introduces the work without giving everything away.</p></article>
      </div></section>
      <section class="section"><div class="wrap">
        <p class="eyebrow">Two audiences. Clear expectations.</p>
        <h2>Make the relationship explicit.</h2>
        <div class="grid-2" style="margin-top:24px">
          <article class="card"><h3>For creatives</h3><p>Agree on attribution, excerpts, and compensation, and tell AI companies how you want your work used.</p><p><a href="/content-owners">Explore your options</a></p></article>
          <article class="card"><h3>For AI companies</h3><p>Secure clear permissions, provide accurate attribution, agree compensation, and respond to creative notices.</p><p><a href="/contact#ai-licensing">Talk about Citation licensing</a></p></article>
        </div>
      </div></section>
      <section class="section section-white"><div class="wrap">
        <p class="eyebrow">Three illustrative journeys</p>
        <h2>A useful answer. A visible source.</h2>
        <p class="lede">These examples do not depict a real provider, publisher, contract, or measured performance outcome.</p>
        <div class="grid-3" style="margin-top:24px">
          <article class="journey"><p class="kicker">01 / The classic search journey</p><h3>Search and visit</h3><p>A search result shows a short description, and the reader opens the source to read the full work.</p></article>
          <article class="journey"><p class="kicker">02 / The oversharing concern</p><h3>An answer that may replace the visit</h3><p>When an answer gives too much away, the reason to visit can shrink.</p></article>
          <article class="journey"><p class="kicker">03 / The balance Credtent helps define</p><h3>A licensed path to the source</h3><p>The answer shows an agreed excerpt, credits the source, and invites the reader to keep reading.</p></article>
        </div>
      </div></section>
      <section class="section"><div class="wrap prose">
        <p class="eyebrow">Fictional example</p>
        <h2>A short excerpt. An unmistakable source.</h2>
        <p>In this example the agreement caps the excerpt at 150 characters. Each agreement sets its own limit.</p>
        <blockquote>
          <p>The full report examines how independent studios develop new audiences and sustain their creative work.</p>
          <p class="small">103 characters shown. Licensed source excerpt. Example Publisher / The Studio Report.</p>
          <p>Read the original source</p>
        </blockquote>
        <p>Anything the AI adds appears apart from the publisher's licensed words.</p>
        <div class="grid-3" style="margin-top:20px">
          <article class="card"><h3>Excerpts and attribution</h3><p>Specify excerpt limits, source naming, visible source links, and permitted media.</p></article>
          <article class="card"><h3>Payments and reporting</h3><p>Agree compensation, usage records, responsibilities, and follow-up.</p></article>
          <article class="card"><h3>Train is a separate right</h3><p>${RIGHT_MEANS.train} Agree it explicitly. A source link alone does not establish permission.</p></article>
        </div>
      </div></section>`
    },
    {
      path: "/valuation",
      title: "Content valuation | Credtent",
      description: "Understand your content's value for AI licensing. An estimate supports a conversation. It is not a guaranteed price.",
      eyebrow: "Services / Content valuation",
      h1: "What is your content worth for AI licensing?",
      capsule: CAPSULE.valuation,
      actions: `<div class="btn-row"><a class="btn" href="/contact#other">Request a valuation</a></div>`,
      crumbs: [{ name: "Services", href: "https://credtent.com/services" }, { name: "Content valuation", href: "https://credtent.com/valuation" }],
      disclosures: ["The valuation inputs shown on this page are illustrative and are not a pricing formula. Evidence, assumptions, and intended use inform the assessment, and the parties agree the final price."],
      extraLd: [serviceNode("https://credtent.com/valuation#service", "Content valuation", CAPSULE.valuation)],
      faq: [
        { q: "Is a valuation a price?", a: "No. An estimate is not a transaction price or an industry standard, and the parties agree on the final price." },
        { q: "What is the difference between baseline and custom?", a: "The Baseline is a free count of your works. The paid custom valuation looks at the catalog, its evidence, and its intended use." },
        { q: "Will I see a numeric score?", a: "No. The diagram shows qualitative inputs only, and Credtent does not publish weights or scores." }
      ],
      main: `<section class="section section-white"><div class="wrap grid-3">
        <article class="card"><h3>Start informed.</h3><p>Assess your work and intended use before discussing pricing and permissions.</p></article>
        <article class="card"><h3>Reassess the value.</h3><p>Consider what has changed in your catalog, audience, evidence, or the proposed AI use.</p></article>
        <article class="card"><h3>Explore more options.</h3><p>Evaluate additional licensing possibilities and how they fit your existing agreements.</p></article>
      </div></section>
      <section class="section"><div class="wrap grid-2">
        <article class="card"><h3>Baseline valuation</h3><p>The free Baseline counts the works you add. It does not say what they are worth.</p></article>
        <article class="card"><h3>Paid custom valuation</h3><p>This optional assessment goes deeper into your catalog, its evidence, its intended AI use, and the questions you need answered.</p><p><a href="/contact#other">Discuss a custom assessment</a></p></article>
      </div></section>
      <section class="section section-white"><div class="wrap">
        <h2>More than volume or tokens.</h2>
        <p class="lede">Each assessment weighs the intended AI use alongside creative-side evidence, because different uses and rights change the value.</p>
        <div class="grid-3" style="margin-top:22px">
          <article class="card"><h3>Creative significance</h3><p>Cultural significance, subject-matter expertise, distinctive perspective, and other supported indicators.</p></article>
          <article class="card"><h3>Audience and recognition</h3><p>Audience reception, awards, and relevant third-party evidence, with appropriate sources and context.</p></article>
          <article class="card"><h3>Scope and intended use</h3><p>The proposed AI use, rights requested, limitations, and the content available for that agreement.</p></article>
        </div>
        <h3 style="margin-top:28px">The Burgess-Buckwalter methodology, the Credtent Universal Content Valuation System</h3>
        <div class="diagram">
    <ol class="diagram-inputs">
      <li><svg class="diagram-icon" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></svg><h3>Intended AI use</h3><p>Training, answers, or both</p></li>
      <li><svg class="diagram-icon" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H5a2 2 0 0 0 0 4h3M16 6h3a2 2 0 0 1 0 4h-3"/><path d="M12 13v4M8 21h8M9 17h6"/></svg><h3>Evidence of success</h3><p>Audience reception and awards</p></li>
      <li><svg class="diagram-icon" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 21h18M4 10h16M12 3l9 5H3l9-5z"/><path d="M6 10v8M10 10v8M14 10v8M18 10v8"/></svg><h3>Cultural significance</h3><p>Context and distinctive contribution</p></li>
      <li><svg class="diagram-icon" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9L12 3z"/></svg><h3>Quality and expertise</h3><p>The work and its specialist value</p></li>
      <li><svg class="diagram-icon" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg><h3>Rights and scope</h3><p>Permissions, limits, and exclusivity</p></li>
    </ol>
    <svg class="diagram-lines" viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true">
      <line x1="10" y1="0" x2="50" y2="36"></line>
      <line x1="30" y1="0" x2="50" y2="36"></line>
      <line x1="50" y1="0" x2="50" y2="36"></line>
      <line x1="70" y1="0" x2="50" y2="36"></line>
      <line x1="90" y1="0" x2="50" y2="36"></line>
    </svg>
    <div class="diagram-hub">
      <h3>A neutral assessment</h3>
      <p>An informed starting point for what to charge.</p>
    </div>
  </div>
      </div></section>
      <section class="section"><div class="wrap prose">
        <h2>An estimate supports a conversation.</h2>
        <p class="lede">Each assessment aims to state its evidence, assumptions, scope, and uncertainty.</p>
        <p>An estimate is not a transaction price or an industry standard, and the parties agree on the final terms. Credtent uses third-party ratings only when they are sourced.</p>
        <h2>Valuation can stand on its own.</h2>
        <p>If you already have a buyer or a licensing agreement, you can get a valuation on its own and then decide whether you want Credtent's help with licensing.</p>
        <div class="btn-row"><a class="btn" href="/contact#other">Request a valuation</a><a class="btn btn-ghost" href="/ai-training">Discuss licensing options</a></div>
      </div></section>`
    },
    {
      path: "/ai-training",
      title: "Train licensing | Credtent",
      description: "License content from creatives and subject-matter experts, with a named list of works and separate training and display rights.",
      eyebrow: "Services / For AI companies",
      h1: "Build on expertise. Keep it fresh.",
      capsule: CAPSULE.training,
      actions: `<div class="btn-row"><a class="btn" href="/contact#ai-licensing">Discuss Train licensing</a></div>`,
      media: hero("training", { priority: true }),
      preload: preload("training"),
      crumbs: [{ name: "Services", href: "https://credtent.com/services" }, { name: "Train licensing", href: "https://credtent.com/ai-training" }],
      extraLd: [serviceNode("https://credtent.com/ai-training#service", "Train licensing", CAPSULE.training)],
      faq: [
        { q: "What does the license include?", a: LICENSE_SENTENCE },
        { q: "Does a Train license require payment forever?", a: "A Train license does not automatically require recurring payments for every continued model use. Specific contracts define the scope, duration, compensation, and renewal arrangements." },
        { q: "Do the research notes prove a license prevents model collapse?", a: "No. The studies support attention to data origins and careful selection. They do not show that buying a license prevents model collapse." }
      ],
      main: `<section class="section section-white"><div class="wrap">
        <h2>Know which works and rights your license covers.</h2>
        <div class="grid-3" style="margin-top:22px">
          <article class="card"><h3>A defined set of works</h3><p>Tell us the formats you need, from text to structured data, and we help scope the works.</p></article>
          <article class="card"><h3>Training and display rights</h3><p>We scope training and Generative Results Referencing separately, with excerpts, attribution, uses, and compensation agreed.</p></article>
          <article class="card"><h3>Rights you can review</h3><p>Review a named list of works, the rights offered, and provenance records, and agree on how new work is added.</p></article>
        </div>
      </div></section>
      <section class="section"><div class="wrap">
        <p class="eyebrow">From discovery to ongoing relationships</p>
        <h2>Full-cycle support for content licensing.</h2>
        <div class="steps" style="margin-top:22px">
          <article class="step"><p class="kicker">01</p><h3>Find relevant expertise</h3><p>Discuss your use case, content needs, origin information, and selection criteria.</p></article>
          <article class="step"><p class="kicker">02</p><h3>Assess the value</h3><p>Consider intended use alongside the work, its context, and supported creative-side evidence.</p></article>
          <article class="step"><p class="kicker">03</p><h3>Agree the license</h3><p>Define scope, permitted uses, compensation, exclusions, and responsibilities.</p></article>
          <article class="step"><p class="kicker">04</p><h3>Keep the relationship current</h3><p>Plan content updates, access to new work, reporting, and agreed renewals.</p></article>
        </div>
      </div></section>
      <section class="section section-white"><div class="wrap prose">
        <h2>Build with people who keep creating.</h2>
        <p>Ongoing relationships can provide access to new human-created and expert work. The agreement defines which updates, renewals, and payments apply.</p>
        <h2>Origins and selection deserve care.</h2>
        <p>Research on recursive training highlights why the composition and handling of training data matter. Findings depend on the experimental conditions.</p>
        <div class="grid-2">
          <article class="card"><p class="kicker">Nature / 2024</p><h3>Recursive replacement</h3><p>Shumailov and colleagues observed degradation when models were recursively trained on generated data under the conditions they studied.</p><p><a href="https://doi.org/10.1038/s41586-024-07566-y">Read Shumailov et al.</a></p></article>
          <article class="card"><p class="kicker">Research / 2024</p><h3>Retaining original data</h3><p>Gerstgrasser and colleagues found that retaining original real data while accumulating synthetic data avoided collapse in their experiments.</p><p><a href="https://arxiv.org/abs/2404.01413">Read Gerstgrasser et al.</a></p></article>
        </div>
        <p>These studies support attention to data origins, diversity, and careful selection. They do not show that all synthetic data is harmful, that human authorship alone guarantees quality, or that buying a license prevents model collapse.</p>
        <h2>Permission, context, and partnership.</h2>
        <p>Credtent connects AI teams with content owners, assesses value, and helps both sides agree on clear terms. The research above describes the field, and it is separate from what Credtent offers.</p>
        <p><a href="/valuation">Explore content valuation</a> · <a href="/citation-licensing">Explore Citation licensing</a></p>
        <div class="btn-row"><a class="btn" href="/contact#ai-licensing">Contact our team</a></div>
      </div></section>`
    },
    {
      path: "/about",
      title: "About Credtent",
      description: "Credtent, Inc. is a Delaware Public Benefit Corporation founded by E.R. Burgess and Dr. Galen Buckwalter.",
      eyebrow: "About",
      h1: "About Credtent",
      capsule: CAPSULE.about,
      lede: "We help creatives and AI companies work together through choice, consent, credit, and compensation.",
      crumbs: [{ name: "About Credtent", href: "https://credtent.com/about" }],
      extraLd: [
        {
          "@type": "Person",
          "@id": "https://credtent.com/about#eric-r-burgess",
          name: "E.R. Burgess",
          jobTitle: "Founder and CEO",
          worksFor: { "@id": ORG_ID },
          url: "https://credtent.com/about",
          image: "https://credtent.com/media/eric-640.webp",
          sameAs: ["https://www.linkedin.com/in/erburgess"]
        },
        {
          "@type": "Person",
          "@id": "https://credtent.com/about#galen-buckwalter",
          name: "Dr. Galen Buckwalter",
          jobTitle: "Co-Founder and Chief Science Officer",
          worksFor: { "@id": ORG_ID },
          url: "https://credtent.com/about",
          image: "https://credtent.com/media/galen-256.webp",
          sameAs: ["https://www.linkedin.com/in/j-galen-buckwalter-04139510"]
        }
      ],
      faq: [
        { q: "What kind of company is Credtent?", a: "Credtent, Inc. is a Delaware Public Benefit Corporation." },
        { q: "Who founded Credtent?", a: "E.R. Burgess is Founder and CEO. Dr. Galen Buckwalter is Co-Founder and Chief Science Officer." },
        { q: "Where is Credtent based?", a: "Credtent, Inc. is at 1822 E. Route 66, Suite A353, Glendora, California 91740." }
      ],
      main: `<section class="section section-white"><div class="wrap grid-3">
        <article class="card"><h3>Human judgment</h3><p>Use AI with curiosity while keeping creative skills, agency, and responsibility strong.</p></article>
        <article class="card"><h3>Neutral role</h3><p>Help content owners and AI companies understand each other's needs and agree clear terms.</p></article>
        <article class="card"><h3>Shared opportunity</h3><p>Make room for more people to participate in the AI economy and the value their work creates.</p></article>
      </div></section>
      <section class="section"><div class="wrap prose">
        <p class="eyebrow">The origin</p>
        <h2>Why was Credtent founded?</h2>
        <p>Credtent exists because the AI economy is not a zero-sum game. Creatives and AI companies need each other, and they need a neutral place to do business together, ethically, legally, and profitably.</p>
        <p>For more than eight years, our team has researched creative IP, digital rights, and the collision between AI's demand for training data and intellectual property law. When AI content licensing reached the mainstream, we had a model ready to test.</p>
        <h2>What is Credtent's mission?</h2>
        <p class="lede">Credtent's mission is to bring AI and creativity together ethically, legally, and profitably.</p>
        <p>We measure our decisions against that mission. We try to make every deal work for the creative side, and when a policy does not work for the AI side, we revise it.</p>
      </div></section>
      <section class="section section-white"><div class="wrap">
        <p class="eyebrow">What we stand for</p>
        <h2>Credtent works only if both sides trust it.</h2>
        <p class="lede">We designed our structure, contracts, and finances to earn that trust.</p>
        <div class="grid-3" style="margin-top:24px">
          <article class="card"><p class="kicker">01</p><h3>Structural neutrality</h3><p>We build no AI models, own none of the content we license, and compete with no AI company.</p></article>
          <article class="card"><p class="kicker">02</p><h3>Rights holders first</h3><p>The standard 85/15 split reflects our belief that the people who made the content that trains AI deserve most of the value it creates.</p><p class="note">Credtent's standard terms set an 85/15 split: content partners receive what Credtent receives for a license of their content, minus Credtent's 15% platform fee, minus third-party transaction costs. The Terms of Service list every deduction.</p></article>
          <article class="card"><p class="kicker">03</p><h3>Ethical by design</h3><p>License terms bar licensees from reproducing protected work in their outputs, and every license comes with a disclosure pack.</p><p class="note">Credtent does not plan to charge for the free opt-out.</p></article>
        </div>
        <div class="grid-3" style="margin-top:24px">
          <article class="card"><h3>Delaware Public Benefit Corporation</h3><p>Credtent's charter names two public benefits: to empower and protect creators of original works in the marketplace of artificial intelligence, and to promote the ethical and credible use and deployment of AI. The charter also requires Credtent to be managed in a manner that balances stockholders' financial interests, the best interests of those materially affected by its conduct, and those public benefits.</p></article>
        </div>
      </div></section>
      <section class="section section-white" id="who"><div class="wrap prose">
        <p class="eyebrow">Who Credtent is</p>
        <h2>E.R. Burgess and the company he founded.</h2>
        <p class="lede">E.R. Burgess founded Credtent and leads it as Founder and CEO, with Co-Founder and Chief Science Officer Dr. Galen Buckwalter.</p>
        <ul>
          <li>He brings over 30 years of industry experience.</li>
          <li>He spent more than eight years researching creative rights and data provenance before founding Credtent.</li>
          <li>He is a published designer of card, board, and role-playing games.</li>
        </ul>
        <p>He started from the idea that AI and human creativity can work together, ethically, legally, and profitably, when the people who make the work are paid and their consent is on record.</p>
      </div></section>
      <section class="section"><div class="wrap">
        <p class="eyebrow">The people behind the work</p>
        <h2>The Credtent team</h2>
        <p class="lede">These are the people who run Credtent day to day.</p>
        <div class="team" style="margin-top:24px">
          <article class="person">${picture(images.eric, { sizes: "240px" })}<h3>E.R. Burgess</h3><p class="role">Founder and CEO</p><p><a href="https://www.linkedin.com/in/erburgess">E.R. Burgess on LinkedIn</a></p></article>
          <article class="person">${picture(images.galen, { sizes: "240px" })}<h3>Dr. Galen Buckwalter</h3><p class="role">Co-Founder and Chief Science Officer</p><p><a href="https://www.linkedin.com/in/j-galen-buckwalter-04139510">Galen on LinkedIn</a></p></article>
          <article class="person"><img src="/media/placeholder-ea.svg" width="480" height="480" alt="" data-placeholder="headshot"><h3>Edmond Allmond</h3><p class="role">Chief Partnerships Officer</p></article>
          <article class="person">${picture(images.abigail, { sizes: "240px" })}<h3>Abigail Cameron</h3><p class="role">Engineering</p></article>
          <article class="person">${picture(images.carmen, { sizes: "240px" })}<h3>Carmen Sinata</h3><p class="role">Onboarding</p></article>
          <article class="person">${picture(images.freddy, { sizes: "240px" })}<h3>Freddy Mota</h3><p class="role">Operations</p></article>
          <article class="person">${picture(images.michael, { sizes: "240px" })}<h3>Michael Thompson</h3><p class="role">Revenue</p></article>
          <article class="person">${picture(images.raymond, { sizes: "240px" })}<h3>Raymond Jia</h3><p class="role">Technology</p></article>
          <article class="person">${picture(images.jim, { sizes: "240px" })}<h3>Jim Li</h3><p class="role">Technology</p></article>
          <article class="person">${picture(images.colin, { sizes: "240px" })}<h3>Colin Devenish</h3><p class="role">Sales</p></article>
        </div>
      </div></section>
      <section class="section section-white"><div class="wrap">
        <p class="eyebrow">Writing and ideas</p>
        <h2>Keep the conversation going.</h2>
        <p class="lede">Explore writing on human creativity, judgment, and the choices that decide how AI is built and used.</p>
        <div class="grid-2" style="margin-top:20px">
          <article class="card"><p class="kicker">From the current writing index</p><h3>The Creative Fatalism Trap in the Age of AI</h3><p><a href="https://medium.com/credtent-on-content/the-creative-fatalism-trap-in-the-age-of-ai-e486ba739818">Read on Medium</a></p></article>
          <article class="card"><p class="kicker">From the current writing index</p><h3>Human-Composed: Why AI Creation and Human Creativity Remain Fundamentally Different</h3><p><a href="https://credtent.substack.com/p/human-composed-why-ai-creation-and">Read on Credtent's Substack</a></p></article>
          <article class="card"><h3>Credtent's publication</h3><p>Company perspectives on consent, creativity, and the AI economy.</p><p><a href="https://credtent.substack.com/">Visit Credtent's Substack</a></p></article>
          <article class="card"><h3>E.R. Burgess's personal Substack</h3><p>Burgessing on Content, Board Games and Other Things.</p><p><a href="https://burgessing.substack.com/">Visit E.R. Burgess's personal Substack</a></p></article>
        </div>
      </div></section>
      <section class="section"><div class="wrap prose">
        <h2>Work with us</h2>
        <p>AI companies, rights holders, and investors can reach the team from here.</p>
        <div class="btn-row"><a class="btn" href="/ai-companies">AI companies</a><a class="btn btn-ghost" href="/content-owners">Content partners</a><a class="btn btn-ghost" href="https://app.credtent.org/inquiries/investor">Investors</a><a class="btn btn-ghost" href="/contact">Contact Credtent</a></div>
      </div></section>
      <section class="section section-tint" id="collaborithmic-age">
        <div class="wrap">
          <div>
            <p class="eyebrow">The Collaborithmic Age</p>
            <h2>Understand how creativity and AI can work together.</h2>
            <p class="lede">Written by Credtent CEO E.R. Burgess, the book draws on his years of content valuation and two and a half years developing full-cycle AI licensing to explore how to use AI, how to understand the value of your work, and how to keep your creative skills and judgment strong.</p>
            <div class="btn-row"><a class="btn" href="https://collaborithmic.com/">Explore the book</a></div>
            ${editions()}
          </div>
        </div>
      </section>`
    },
    {
      path: "/contact",
      title: "Contact Credtent",
      description: "Contact Credtent: a licensing form for AI companies, an inquiry for content owners, and a short form for everything else.",
      eyebrow: "Contact",
      h1: "Start a conversation.",
      capsule: "AI companies can use the licensing form below, and content owners can start an inquiry on the Credtent platform. For anything else, use the short form.",
      crumbs: [{ name: "Contact", href: "https://credtent.com/contact" }],
      faq: [
        { q: "Where is Credtent?", a: "Credtent, Inc. is at 1822 E. Route 66, Suite A353, Glendora, California 91740." }
      ],
      main: `<section class="section section-white"><div class="wrap">
        <div class="grid-2">
          <div id="ai-licensing" style="align-self:start">
            <h2>AI companies</h2>
            <p>Licensing inquiry for teams training models or using licensed work in AI answers.</p>
            ${tallyEmbed({ id: "BzbXK7", title: "AI Company Licensing Inquiry" })}
          </div>
          <div>
            <div id="content-partners">
              <h2>Content owners</h2>
              <p>Tell us about your catalog, the rights you hold, and the uses you want to offer.</p>
              <div class="btn-row"><a class="btn" href="${CONTENT_PARTNER_INQUIRY}">Talk with us</a></div>
            </div>
            <dl class="contact-panel" style="margin-top:22px">
              <dt>Email</dt>
              <dd><a href="mailto:hello@credtent.org">hello@credtent.org</a></dd>
              <dt>Mail</dt>
              <dd>${ADDRESS_HTML}</dd>
            </dl>
          </div>
        </div>
        <div id="other" style="margin-top:44px">
          <h2>Valuation, Citation licensing, or another question</h2>
          ${formSlot({
            form: "comContact",
            title: "Credtent.com Contact",
            subject: "Credtent inquiry",
            submitLabel: "Open in email",
            emailNote: "Sending opens your email app.",
            // Two columns when there is room, one on a phone.
            style: "grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))",
            fields: `<div style="display:grid;gap:14px">
            <label>Name <input name="name" type="text" autocomplete="name" required></label>
            <label>Email <input name="email" type="email" autocomplete="email" required></label>
            <label>Topic
              <select name="topic">
                <option>Valuation</option>
                <option>Citation licensing</option>
                <option>Something else</option>
              </select>
            </label>
          </div>
          <label style="grid-template-rows:auto 1fr">Message <textarea name="message" required></textarea></label>`
          })}
        </div>
      </div></section>`
    },
    {
      path: "/pricing",
      title: "Credtent Pricing: Standard 85/15 Terms, Free Opt-Out",
      description: "Custom licensing for AI companies, standard 85/15 revenue terms for content partners, a free opt-out for creatives, and published plan prices.",
      eyebrow: "Pricing",
      h1: "Pricing that scales with you.",
      capsule: "AI companies license through custom agreements priced per deal. Creatives can opt out for free, and anyone can license through Credtent for Credtent's 15% on deals it makes. Auditing is US$49 a year for an individual or from US$299 a year for an organization.",
      crumbs: [{ name: "Pricing", href: "https://credtent.com/pricing" }],
      // Section ids differ from the contact page's: refine.css draws #ai-licensing and #content-partners as panels.
      actions: `<div class="btn-row"><a class="btn btn-ghost" href="#for-ai-companies">AI companies</a><a class="btn btn-ghost" href="#for-content-partners">Content partners</a><a class="btn btn-ghost" href="#for-individual-creatives">Individual creatives</a></div>`,
      faq: [
        { q: "How much does Credtent cost?", a: "It depends on which side of the market you are on. AI companies pay for custom licensing priced per deal, and content partners earn a share of each deal under Credtent's standard terms. Creatives can opt out for free. A paid licensing plan for everyone is planned for 2027. Anyone who starts paying for auditing by January 31, 2027 will not pay it for as long as they keep paying the auditing fee. Until then, licensing costs only Credtent's 15% on deals it makes. The rights holder receives the rest of each license payment, minus third-party transaction costs. Auditing is Opt-Out Premium, US$49 a year for an individual or from US$299 a year for an organization, scaling with catalog size." },
        { q: "How much does Credtent cost for AI companies?", a: "There is no fixed public price. Licenses are custom agreements scoped to the content, the license type, and the size of the organization, and each one includes a disclosure pack. Pricing is set in a scoping conversation, not from a rate card." },
        { q: "How much does Credtent cost for content partners?", a: "Credtent's platform fee is 15% of each licensing deal it closes under standard terms. For Starter Partners under Credtent's standard terms, the rights holder receives what Credtent receives for the license, minus that fee, minus third-party transaction costs. The Terms of Service list every deduction. The Organization License keeps the same standard 85/15 split; any fee for its added services for larger catalogs is part of the organization auditing fee, from US$299 a year, and is not a separate licensing fee. Enterprise is custom-priced and is negotiated outside Credtent's standard terms." },
        { q: "What does Opt-Out Premium for rights holders cost?", a: "It starts at US$299 a year and scales with catalog size. It enrolls the works in periodic AI model audits and does not include licensing." },
        { q: "What does licensing cost for individual creatives?", a: "A paid licensing plan for everyone is planned for 2027. Anyone who starts paying for auditing by January 31, 2027 will not pay it for as long as they keep paying the auditing fee. Until then, licensing costs only Credtent's 15% on deals it makes. You receive the rest of each license payment, minus third-party transaction costs. Licensing does not include auditing; that is Opt-Out Premium, US$49 a year for an individual. Rights holders who publish or represent many creatives use Rights-Holder Licensing on the same terms." }
      ],
      main: `<section class="section section-white" id="for-ai-companies"><div class="wrap">
        <p class="eyebrow">AI companies</p>
        <h2>Licensing scoped to the deal.</h2>
        <p class="lede">Each license is priced to the deal, and every license includes a disclosure pack.</p>
        <div class="grid-3" style="margin-top:24px">
          <article class="card"><h3>Content scope</h3><p>Pricing follows the size and breadth of the collection, from a single subject area to full multi-format catalog access.</p></article>
          <article class="card"><h3>License type</h3><p>Each license is scoped to the named collection and use. A disclosure pack is included.</p></article>
          <article class="card"><h3>Organization type</h3><p>Startups, growth-stage companies, and frontier labs are priced differently.</p></article>
        </div>
        <div class="btn-row"><a class="btn" href="/contact#ai-licensing">Request a licensing call</a></div>
      </div></section>
      <section class="section" id="for-content-partners"><div class="wrap">
        <p class="eyebrow">Content partners</p>
        <h2>Content partners earn on each deal Credtent closes.</h2>
        <p class="lede">Your tier sets the level of service and support.</p>
        <p class="note">Under standard terms, you receive what Credtent receives for a license of your content, minus Credtent's 15% platform fee, minus third-party transaction costs. The Terms of Service list every deduction.</p>
        <div class="grid-3" style="margin-top:24px">
          <article class="card"><p class="kicker">For individual rights holders</p><h3>Starter Partner</h3><p><span class="price">85/15</span></p><ul><li>Catalog registration and provenance certification</li><li>Matching with AI companies</li><li>Quarterly payment of license fees</li><li>A statement with every payment</li><li>Periodic AI model audits available with Opt-Out Premium: US$49 a year for an individual, or from US$299 a year for an organization</li></ul><div class="btn-row"><a class="btn" href="https://app.credtent.org/inquiries/content-partner">Contact us</a></div></article>
          <article class="card"><p class="kicker">For guilds, publishers, and studios</p><h3>Organization License</h3><p>Standard <span class="price">85/15</span>, with added services</p><ul><li>Everything in Starter Partner</li><li>Bulk catalog intake and metadata tools</li><li>Priority deal placement</li><li>A dedicated account manager</li><li>Audit-ready reporting on demand</li></ul><div class="btn-row"><a class="btn" href="https://app.credtent.org/inquiries/content-partner">Talk with us</a></div></article>
          <article class="card"><p class="kicker">For large catalogs and data providers</p><h3>Enterprise</h3><p><span class="price">Custom</span></p><ul><li>Everything in Organization License</li><li>Custom delivery planning with your team</li><li>Fully bespoke onboarding</li></ul><div class="btn-row"><a class="btn" href="https://app.credtent.org/inquiries/content-partner">Contact us</a></div></article>
        </div>
      </div></section>
      <section class="section section-white" id="for-individual-creatives"><div class="wrap">
        <p class="eyebrow">Individual creatives</p>
        <h2>A free way to say no, and room to grow.</h2>
        <p class="lede">Opt out for free, or license your work and earn from the deals Credtent closes with AI companies.</p>
        <div class="grid-4" style="margin-top:24px">
          <article class="card"><p class="kicker">For every creative</p><h3>Opt-Out Free</h3><p><span class="price">US$0</span></p><p class="small">Credtent does not plan to charge for the free opt-out.</p><ul><li>Add your name and works to the opt-out list</li><li>Include your website or specific pages</li><li>Each opt-out notice recorded with its delivery date</li></ul><div class="btn-row"><a class="btn" href="https://credtent.org/opt-out">Get started</a></div></article>
          <article class="card"><p class="kicker">For individual creatives who want audits</p><h3>Opt-Out Premium</h3><p class="beta-line">${BETA_LABEL}</p><p><span class="price">US$49</span> a year</p><ul><li>Everything in Opt-Out Free</li><li>Works enrolled in periodic AI model audits</li><li>Early access to the licensing corpus</li><li>Start paying by January 31, 2027, and you will not pay the paid licensing plan planned for 2027 for as long as you keep paying the auditing fee.</li></ul><div class="btn-row">${BETA_BUTTON}<a class="btn btn-ghost" href="https://credtent.org/premium">Read about Opt-Out Premium</a></div></article>
          <article class="card"><p class="kicker">For rights holders who want audits</p><h3>Opt-Out Premium for rights holders</h3><p class="beta-line">${BETA_LABEL}</p><p>From <span class="price">US$299</span> a year, scaling with catalog size</p><ul><li>Everything in Opt-Out Free</li><li>Works enrolled in periodic AI model audits</li><li>Does not include licensing</li><li>Start paying by January 31, 2027, and you will not pay the paid licensing plan planned for 2027 for as long as you keep paying the auditing fee.</li></ul><div class="btn-row">${BETA_BUTTON}<a class="btn btn-ghost" href="https://credtent.org/premium">Read about Opt-Out Premium</a></div></article>
          <article class="card"><p class="kicker">For individual creatives ready to license</p><h3>Licensing for individuals</h3><p><span class="price">15%</span> of licenses Credtent makes</p><p class="small">You receive the rest of each license payment, minus third-party transaction costs.</p><ul class="small promo-terms"><li>A paid licensing plan for everyone is planned for 2027. Anyone who starts paying for auditing by January 31, 2027 will not pay it for as long as they keep paying the auditing fee. Until then, licensing costs only Credtent's 15% on deals it makes.</li></ul><ul><li>Everything in Opt-Out Free</li><li>Upload your content</li><li>Free Baseline count of your works</li><li>Listing in the Credtent marketplace</li></ul><div class="btn-row"><a class="btn" href="https://app.credtent.org/">Get started</a></div></article>
          <article class="card"><p class="kicker">For publishers and representatives</p><h3>Rights-Holder Licensing</h3><p><span class="price">15%</span> of licenses Credtent makes, at any catalog size</p><p class="small">You receive the rest of each license payment, minus third-party transaction costs.</p><ul><li>Everything in licensing for individuals</li><li>Bring in work by the creatives you publish or represent</li><li>Each creative is credited for their own work</li><li>Help from our team for larger catalogs</li></ul><div class="btn-row"><a class="btn" href="https://app.credtent.org/">Get started</a></div></article>
        </div>
        <p class="note">Opt-Out Premium enrolls works in Credtent's periodic AI model audits.</p>
        <p class="note">Tabletop game companies (not video game companies) that Credtent has verified receive free auditing through December 31, 2027, which Credtent may extend.</p>
      </div></section>
      <section class="section"><div class="wrap">
        <div class="grid-2">
          <article class="card"><h3>The Collaborithmic Age</h3><ul class="editions">
    <li><p class="kicker">E-book</p><p>A standalone digital edition.</p></li>
    <li><p class="kicker">Paperback</p><p>Preorder. A standalone printed edition.</p></li>
    <li><p class="kicker">Living Book</p><p>The digital book with updates each quarter through 2027 and 2028.</p></li>
  </ul><p><a href="https://collaborithmic.com/">Explore the book</a></p></article>
          <article class="card"><h3>Need something different?</h3><p>Whether you're an AI company with unusual content needs or a content partner with a complex catalog, let's figure it out together.</p><div class="btn-row"><a class="btn" href="/contact#ai-licensing">AI companies</a><a class="btn btn-ghost" href="https://app.credtent.org/inquiries/content-partner">Content partners</a></div></article>
        </div>
        <p class="fine">The <a href="/faq">FAQ</a> answers the common pricing questions.</p>
        <div class="btn-row"><a class="btn btn-ghost" href="/contact">Ask a question</a></div>
      </div></section>`
    },
    {
      path: "/faq",
      title: "Credtent FAQ: AI Content Licensing Questions",
      description: "Answers for AI companies and content owners on licensing scope, documentation, and valuation limits.",
      eyebrow: "FAQ",
      h1: "Answers for companies and content owners.",
      capsule: "Licenses name the works and the rights the contracting holders warranted. A valuation is a starting point, not a guaranteed price.",
      crumbs: [{ name: "FAQ", href: "https://credtent.com/faq" }],
      faq: [
        { q: "What is Credtent?", a: "Credtent is a neutral marketplace that helps content owners and AI companies agree permitted AI uses, value content, and license it for training and for use in AI answers. Creatives and rights holders register their work for opt-out, licensing, or both. Credtent builds no AI models and takes no equity in either side." },
        { q: "What does a Credtent license cover?", a: LICENSE_SENTENCE },
        { q: "What about content we already trained on?", a: "We can structure a going-forward license and a covenant not to sue over past use from the rights holders who sign, limited to the named works. Neither one binds a rights holder who did not sign, and neither one satisfies the developer's regulatory obligations." },
        { q: "How long does a deal take?", a: "A 20-minute scoping call comes first, and we aim to send a proposal within 5 business days. Timing after that depends on the content and on how many rights holders are involved." },
        { q: "Why license instead of scraping public content?", a: "Courts are still deciding how the law treats scraped training data, and the new disclosure rules ask developers to document their sources. A license gives you that documentation." },
        { q: "How should we read a valuation?", a: CAPSULE.valuation },
        { q: "Do I give up ownership of my content?", a: "No. Credtent acts as a licensing agent, not a publisher or co-owner. You keep full ownership of everything you list. Credtent holds only limited representation rights for AI licensing, and you can end that at any time. Listing does not transfer copyright or ownership to Credtent, and the license you grant is non-exclusive unless you agree otherwise in writing." },
        { q: "How does the revenue split work?", a: "Credtent's standard terms set an 85/15 split: content partners receive what Credtent receives for a license of their content, minus Credtent's 15% platform fee, minus third-party transaction costs. The Terms of Service list every deduction." },
        { q: "When do I get paid?", a: "Credtent pays license fees quarterly, within 30 days after the end of each calendar quarter in which they are earned, and each payment comes with a statement." },
        { q: "Can I choose which AI companies license my content?", a: "Yes. When you register your catalog, you can exclude specific licensees or whole categories. You set limits by vertical, use case, and type of application, and Credtent licenses within those limits." },
        { q: "What kinds of content can I list?", a: "Text, audio, video, images, and structured data, across education, healthcare, sports, entertainment, and media. You can register a mixed-format catalog in one place." },
        { q: "Is Credtent tied to any AI company or big-tech platform?", a: "No. Credtent does not build models, take equity positions, or share data outside of licensed transactions." },
        { q: "Where is Credtent incorporated?", a: "Credtent, Inc. is a Delaware Public Benefit Corporation. Its charter names two public benefits: to empower and protect creators of original works in the marketplace of artificial intelligence, and to promote the ethical and credible use and deployment of AI." },
        { q: "Where do creative opt-out questions live?", a: "Questions about the free opt-out, what it can and cannot do, and switching to licensing later are answered at credtent.org/opt-out and credtent.org/resources/opt-out-limitations." },
        { q: "I have a question that isn't here.", a: "Send it through the contact page, and the team will reply." }
      ],
      main: `<section class="section"><div class="wrap prose"><p>These questions are for companies and content owners. For creatives, start with the <a href="https://credtent.org/opt-out">free opt-out</a> and the <a href="https://credtent.org/resources/opt-out-limitations">opt-out limitations FAQ</a>.</p></div></section>`
    },
    {
      path: "/certified-publisher",
      title: "Creative Origin for publishers | Credtent",
      description: "Expert review of the editorial process behind published work. Not an automated detector score.",
      eyebrow: "Creative Origin",
      h1: "Expert review of how work is made.",
      capsule: "Creative Origin certification reviews an organization's editorial process. It is not an automated detector score and it does not promise a legal outcome.",
      crumbs: [{ name: "Creative Origin", href: "https://credtent.com/certified-publisher" }],
      faq: [
        { q: "Is Creative Origin an automated score?", a: "No. AI detectors score finished text for statistical signatures and can be fooled. Credtent reviews the editorial process behind the content: who wrote it, who edited it, what tools were used, and how oversight was kept at every stage. A self-declared badge from the badge builder is a disclosure, not this review." },
        { q: "Does certification require that no AI was used?", a: "No. If AI tools were used anywhere in the process, they are identified and disclosed in the certification record." },
        { q: "How long does certification take to start?", a: "Our reviewer team contacts you within five business days of receiving your process documentation, and comes back with a certification scope and fee estimate." },
        { q: "Where is the free badge?", a: "The free badge builder stays on credtent.org." }
      ],
      main: `<section class="section section-white"><div class="wrap split">
        <div class="prose">
          <p class="eyebrow">What the badge means</p>
          <h2>Each certified badge rests on a reviewed editorial process.</h2>
          <p class="lede">The Creative Origin badge records how your content is produced, including any AI tool use.</p>
          <p>Credtent's reviewers check how the content was produced as well as the finished text. The review covers process and disclosure, with no promise about future work or about any legal outcome.</p>
        </div>
        <ul class="check-list">
          <li>A review of your editorial process as a whole</li>
          <li>Disclosure of any AI tool use</li>
          <li>An editorial chain of custody in the certification record</li>
          <li>Annual renewal as standards change</li>
        </ul>
      </div></section>
      <section class="section"><div class="wrap">
        <h2>What does a Creative Origin review check?</h2>
        <div class="grid-3" style="margin-top:20px">
          <article class="card"><h3>Author attestations</h3><p>Author attestations are kept in the certification record.</p></article>
          <article class="card"><h3>Editorial process</h3><p>We review the full editorial workflow: assignment, drafting, editing, fact-checking, and publication.</p></article>
          <article class="card"><h3>AI use disclosed</h3><p>Any AI tools used in the process are identified and disclosed in the certification record.</p></article>
          <article class="card"><h3>Credtent's reviewers</h3><p>Credtent's reviewers carry out the review and record the result in your certification record.</p></article>
          <article class="card"><h3>Annual renewal</h3><p>Renewal keeps the certification and its registry record current.</p></article>
        </div>
      </div></section>
      <section class="section section-white"><div class="wrap">
        <h2>Who does Credtent certify?</h2>
        <p class="lede">Credtent certifies organizations that publish human-authored work across media, journalism, trade publications, newsletters, and digital content.</p>
        <div class="grid-3" style="margin-top:20px">
          <article class="card"><h3>Trade and specialty media</h3><p>Industry publications, trade magazines, and vertical outlets that publish expert editorial content.</p></article>
          <article class="card"><h3>News and journalism</h3><p>Digital newsrooms, regional papers, and independent journalism committed to human reporting and editorial accountability.</p></article>
          <article class="card"><h3>Books and long-form publishing</h3><p>Credtent certifies editorial processes at trade publishers, academic presses, and independent houses, and book-level certification is in development.</p></article>
        </div>
      </div></section>
      <section class="section"><div class="wrap">
        <h2>How does certification work?</h2>
        <div class="steps" style="margin-top:20px">
          <article class="step"><p class="kicker">01</p><h3>Submit your process</h3><p>Provide editorial process documentation, author or editor attestations, and your AI use policy.</p></article>
          <article class="step"><p class="kicker">02</p><h3>Expert review</h3><p>Credtent's reviewers check your documentation against the Creative Origin standard.</p></article>
          <article class="step"><p class="kicker">03</p><h3>Certification decision</h3><p>You receive a detailed review letter, and certified organizations get a badge and display rights.</p></article>
          <article class="step"><p class="kicker">04</p><h3>Annual renewal</h3><p>Renewal keeps your certification current as standards change.</p></article>
        </div>
      </div></section>
      <section class="section section-white"><div class="wrap prose">
        <h2>Why Credtent?</h2>
        <p>Credtent is a Delaware Public Benefit Corporation. We own none of the content we license, train no AI models, and compete with no organization we certify.</p>
        <p>Creative Origin is one of three Credtent badge systems, and it shows the role of AI in how a work was made. <a href="https://credtent.org/creative-consent">Creative Consent</a> covers platforms, and Commercial Safety covers AI companies. See the <a href="https://credtent.org/badges/">badge systems overview</a>, or make a free self-declared disclosure badge with the <a href="https://credtent.org/badge-builder">badge builder</a>.</p>
        <h2>Tell us about your editorial process.</h2>
        <p>Describe your organization, content type, and editorial workflow. We aim to send a certification scope and fee estimate within five business days, with no commitment.</p>
        <div class="btn-row"><a class="btn" href="/contact#other">Describe your process</a><a class="btn btn-ghost" href="mailto:hello@credtent.org">Email us</a></div>
      </div></section>`
    }
  ];
}
