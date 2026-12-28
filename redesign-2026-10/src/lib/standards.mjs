// The credtent.org standards page: a catalog of other organizations' AI disclosure standards. Its text was checked
// against each source on 2026-12-27 and is written here in full; it no longer comes from the live standards.html,
// because scrub() renames one of the standards the page describes.
// Hidden from search until EB approves the text; it then launches visible to search (EB 2026-12-28). To release it, set
// STANDARDS_APPROVED, then drop the page's noindex here, its header rule in build.mjs, its line in staysNoindex(), and
// its sitemap rule and count in check-redirects.mjs.
import { esc } from "./render.mjs";

// The day EB approves the text, written as it should read on the page, for example "January 5, 2027". While it is
// empty the page shows the placeholder, and check-launch refuses a production build.
export const STANDARDS_APPROVED = "";
export const STANDARDS_DATE_PLACEHOLDER = "APPROVAL-DATE-PENDING";
export const standardsDate = () => STANDARDS_APPROVED || STANDARDS_DATE_PLACEHOLDER;

const ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';

// [effort, what it does, address, link label]
const TECHNICAL = [
  ["C2PA (Coalition for Content Provenance and Authenticity)",
    "Open technical standard for establishing the origin and edits of digital content through Content Credentials. A Joint Development Foundation project. Its steering committee includes Adobe, Amazon, the BBC, Google, Meta, Microsoft, OpenAI, Publicis Groupe, TikTok, and Truepic.",
    "https://c2pa.org/", "c2pa.org"],
  ["Content Authenticity Initiative (CAI)",
    "Cross-industry community founded by Adobe in 2019 and led by Adobe. It builds open-source tools for C2PA Content Credentials and reported more than 6,000 members in January 2026.",
    "https://contentauthenticity.org/", "contentauthenticity.org"],
  ["Google SynthID",
    "Watermarking from Google for AI-generated images, text, audio, and video. Google announced the SynthID Detector verification portal on May 20, 2025, and said then that more than 10 billion pieces of content had been watermarked.",
    "https://blog.google/technology/ai/google-synthid-ai-content-detector/", "blog.google"],
  ["Microsoft Content Credentials",
    "Content Credentials based on the C2PA specification, attached to every AI-generated image from Azure OpenAI.",
    "https://learn.microsoft.com/en-us/azure/ai-foundry/openai/concepts/content-credentials", "learn.microsoft.com"],
  ["Meta AI labeling",
    "Labels for AI-generated images on Facebook, Instagram, and Threads. Meta marks images from its own AI tool with invisible watermarks and metadata, and reads the C2PA and IPTC signals in images from other companies' tools.",
    "https://about.fb.com/news/2024/02/labeling-ai-generated-images-on-facebook-instagram-and-threads/", "about.fb.com"],
  ["Truepic",
    "Authenticates photos and videos at the moment of capture for uses such as insurance and lending. A member of the C2PA steering committee.",
    "https://www.truepic.com/", "truepic.com"],
  ["Project Origin",
    "Provenance effort for news media that Microsoft and the BBC began. The IPTC now carries the work on.",
    "https://iptc.org/media-provenance/", "iptc.org"]
];

const AUTHORSHIP = [
  ["Authors Guild Human Authored Certification",
    "Certification that the text of a book was written by a human, with an exception for minimal AI uses such as spelling and grammar checks. Open to all authors with books published in the United States; Authors Guild members have the fee and the identity check waived.",
    "https://authorsguild.org/human-authored/", "authorsguild.org"],
  ["Society of Authors (UK) Human Authored",
    "Human Authored scheme for UK authors, launched at the London Book Fair in March 2026.",
    "https://societyofauthors.org", "societyofauthors.org"],
  ["Not By AI",
    "Independent badge for content its maker estimates is at least 90% human-created. Free for non-commercial use; commercial use takes a subscription.",
    "https://notbyai.fyi", "notbyai.fyi"],
  ["Cara",
    "Social and portfolio platform for artists. It does not host AI-generated portfolios and uses AI image detection to filter them out.",
    "https://cara.app/about", "cara.app"],
  ["Independent artist badges and community marks",
    "A constellation of independent badge designs and community-led initiatives. Most are self-declared marks, without a verification step.",
    "https://www.google.com/search?q=no+AI+badge", 'Search "No AI badge"']
];

const LICENSING = [
  ["Really Simple Licensing (RSL)",
    "Open standard for declaring how AI systems and automated agents may access, use, and license digital content. Version 1.0 is final. Supporters include Reddit, Yahoo, Medium, and Ziff Davis. Its technical steering committee is chaired by Eckart Walther.",
    "https://rslstandard.org", "rslstandard.org"],
  ["TDM Reservation Protocol (TDMRep)",
    "Web protocol for stating that text-and-data-mining rights are reserved, written as a technical answer to Article 4 of the EU copyright directive. Published as a W3C Community Group final report on May 10, 2024; it is not a W3C Standard.",
    "https://www.w3.org/community/reports/tdmrep/CG-FINAL-tdmrep-20240510/", "w3.org"],
  ["IETF AI Preferences (AIPREF)",
    "Active IETF working group standardizing a vocabulary for AI-related preferences and ways to attach them to content, including the Robots Exclusion Protocol and HTTP response headers.",
    "https://datatracker.ietf.org/wg/aipref/about/", "datatracker.ietf.org"],
  ["Human Consent Foundation (formerly RSL Media)",
    'Public benefit nonprofit behind the Human Consent Standard and a registry where people declare AI permissions: "Allowed," "Allowed with terms," or "Prohibited." Co-founders include Cate Blanchett, Nikki Hexum, and Eckart Walther.',
    "https://humanconsent.org/", "humanconsent.org"]
];

const MANDATES = [
  ["Academy of Motion Picture Arts and Sciences, generative AI rule",
    "The rules approved on May 1, 2026 for the 99th Oscars address generative AI under eligibility: the Academy may request more information about how AI was used and about human authorship. Screenplays must be human-authored, and acting roles must be demonstrably performed by humans with their consent.",
    "https://press.oscars.org/news/awards-rules-and-campaign-promotional-regulations-approved-99th-oscarsr", "press.oscars.org"],
  ["SAG-AFTRA, Digital Replica Protections",
    "Contractual consent and compensation terms for performers' digital replicas.",
    "https://www.sagaftra.org/contracts-industry-resources/member-resources/artificial-intelligence", "sagaftra.org"],
  ["EU AI Act, Article 50 Transparency",
    "Transparency duties for providers and deployers of certain AI systems: telling people when they are dealing with an AI system, marking synthetic audio, image, video, and text in a machine-readable way, and disclosing deepfakes. Article 50 applies from August 2, 2026. Providers whose generative systems were already on the market had until December 2, 2026 to meet the marking duty.",
    "https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng", "eur-lex.europa.eu"],
  ["California AI Transparency Act (SB 942)",
    "State law requiring covered providers of generative AI systems to offer a free disclosure verification tool and to include a latent disclosure in the image, video, and audio content their systems create or alter. Operative since August 2, 2026, with further sections operative on January 1, 2027 and January 1, 2028.",
    "https://leginfo.legislature.ca.gov/faces/codes_displayText.xhtml?lawCode=BPC&division=8.&title=&part=&chapter=25.&article=", "leginfo.legislature.ca.gov"]
];

const table = (rows) => `<div class="std-table-wrap"><table class="std-table"><thead><tr><th>Effort</th><th>What it does</th><th>Learn more</th></tr></thead><tbody>
${rows.map(([name, what, href, label]) => `<tr><td>${esc(name)}</td><td>${esc(what)}</td><td><a href="${esc(href)}" target="_blank" rel="noopener">${esc(label)}</a></td></tr>`).join("\n")}
</tbody></table></div>`;

const main = () => `<section class="section"><div class="wrap legacy">
<p class="fine">This catalog describes public standards. It is not an endorsement, and it is not a Credtent certification.</p>
<div class="std-section">
<p class="eyebrow">The Standards Landscape</p>
<p>The badges, registries, watermarks, and protocols that help audiences answer one question: how was this made?</p>
<p>Last updated ${standardsDate()}</p>
<p>This is a map of every effort we know about, grouped by what each one does, with links out to every originating organization. We built it because the people working on these problems deserve to find each other, and because audiences deserve a single place to compare what each effort offers. Learn more about <a href="#how-to-read">how to read this page</a>.</p>
</div>

<div class="std-section">
<p class="kicker">For Reference</p>
<h2>Credtent Creative Origin Badges</h2>
<p>Credtent's Creative Origin system has been in market since early 2024. The symbols are free to use. We charge for expert-led certification, which is the layer that makes the badges trustworthy when something more than self-declaration is needed.</p>
<ul>
<li><strong>Human Composed (HC)</strong> No AI-generated creative content in the final work. The creative can stand behind every creative element as their own.</li>
<li><strong>AI-Assisted (AA)</strong> AI contributed to the work, with substantial human transformation. The middle ground, intentionally broad.</li>
<li><strong>AI-Generated (AG)</strong> AI generated most or all of the creative content. Human involvement was limited to prompting and minor corrections.</li>
<li><strong>Legacy Creation (LC)</strong> Work created before November 2022, the month ChatGPT was released to the public. Acknowledges historical context without requiring case-by-case analysis of earlier work.</li>
</ul>
<p>The badges are designed to look like elements of the periodic table: scientific, universal, recognizable across mediums. Our brand is deliberately off the badges so they can be adopted broadly.</p>
<p>The Authors Guild runs its own Human Authored certification for book text. It is separate from Credtent's. We are developing medium-specific versions of the tiers with working practitioners in game design, film, and music, so the standard reflects how each medium is made.</p>
<p><a href="/badges/" class="std-cta-link">Browse the badges ${ARROW}</a></p>
<p><a href="https://credtent.com/certified-publisher" class="std-cta-link">How certification works, and the other two Credtent badge systems ${ARROW}</a></p>
</div>

<div class="std-section">
<p class="kicker">Category 1</p>
<h2>Technical Provenance</h2>
<p>These efforts answer questions like "is this AI-generated" or "what was the chain of custody" at the technical level. They use watermarks, cryptographic signatures, or content credentials embedded at the point of creation. They are infrastructure-grade and machine-readable. A screenshot or a re-compression can also defeat them, which is why most of the people working in this space describe them as complementary to authorship certification.</p>
${table(TECHNICAL)}
<p class="std-note"><strong>A working note.</strong> Technical provenance is valuable, and creatives should support tools that work with C2PA where they can. Watermarks also degrade through normal use: screenshots, recompression, format conversion. This is one of the reasons Credtent's certification is human-led. A signal can be stripped, and a published expert assessment stays published.</p>
</div>

<div class="std-section">
<p class="kicker">Category 2</p>
<h2>Authorship and Human-Composition Certification</h2>
<p>These efforts answer the question of who composed a work and to what extent AI was involved. This is closer to Credtent's domain. Some include identity verification. Some are self-declaration only.</p>
${table(AUTHORSHIP)}
<p class="std-note"><strong>A note on self-declaration.</strong> Several of these efforts are self-declared with no independent verification layer. We respect the creatives behind them, and the concerns they reflect are legitimate. Self-declaration is a starting point. For high-trust applications (publishing, broadcast, commercial licensing), the standard needs to include a verification mechanism. Credtent's expert-led certification model is one answer to that. The general principle: a novelist is best placed to verify a novel, a screenwriter to verify a screenplay, a game designer to verify a game design.</p>
</div>

<div class="std-section">
<p class="kicker">Category 3</p>
<h2>Licensing and Consent Protocols</h2>
<p>These efforts let creatives express machine-readable rules about how their work or identity may be used. They work as signals at the point of access, attached to a web page, a metadata field, or a registry entry.</p>
${table(LICENSING)}
<p class="std-note"><strong>A note on RSL and the Human Consent Foundation.</strong> These are different organizations. RSL is a licensing standard for content owners. The Human Consent Foundation, which launched as RSL Media, focuses on individual consent. Eckart Walther chairs RSL's technical steering committee and is a co-founder of the Foundation. Both are adjacent to Credtent's work and address different parts of the same creative-rights stack. Where partnership makes sense, we welcome it.</p>
</div>

<div class="std-section">
<p class="kicker">Category 4</p>
<h2>Industry and Institutional Mandates</h2>
<p>These are rules set by industry bodies, regulators, or institutional gatekeepers that change the default for entire categories of work.</p>
${table(MANDATES)}
<p>These mandates create a regulatory forcing function for the rest of the landscape. Credtent's certification and badge framework is designed to operate alongside these mandates and, where useful, to simplify compliance for the creatives and rights-holders affected.</p>
</div>

<div class="std-section">
<h2>Why this matters: AI music</h2>
<p>Disclosure standards do their best work when the licensing picture underneath them is legible. AI music is a clear case where it is hard to read. AI music tools differ in what they were trained on and on what terms, and a release may include output from any of them with no signal that tells the audience which.</p>
<p>That is the gap the Creative Origin standard, applied to music, is built to address. The Human Composed, AI-Assisted, and AI-Generated badges give the creative a way to declare what they used, and they leave the audience to decide what that means for them.</p>
<p class="std-note"><strong>Help us keep this current.</strong> This page is a working document. If we have miscategorized your work, missed an effort, or gotten a fact wrong, we want to hear from you. We update this catalog as the landscape evolves.</p>
<p><a href="mailto:hello@credtent.org" class="std-cta-link">Suggest a correction or addition ${ARROW}</a></p>
</div>

<div class="std-section" id="how-to-read">
<h2>How to Read This Page</h2>
<p>We sort each effort along two axes.</p>
<h3>Technical provenance vs. human-led certification</h3>
<p>Technical systems like C2PA and SynthID answer <em>where</em> content came from. They embed cryptographic or perceptual signals at the point of creation.</p>
<p>Human-led certification answers <em>who</em> composed a work, with a person, often an expert in the medium, making and standing behind the assessment.</p>
<p>These are different questions, and the answers belong in the same stack.</p>
<h3>Level of substantiation</h3>
<p>Some efforts are backed by real technology, real industry partnerships, or real review processes. Others are self-declared logos with no independent verification layer.</p>
<p>Both categories represent real creative concerns. The difference matters for what kind of trust a badge can carry.</p>
<p>Credtent operates on the human-led certification side. We work alongside technical provenance efforts and recommend creatives support tools that work with C2PA where they can. These layers work together.</p>
</div>

<div class="std-section">
<h2>The Tower of Babel Problem</h2>
<p>We call the state of AI disclosure for creative work the Tower of Babel problem.</p>
<p>This catalog lists twenty separate badge schemes, registries, watermarking systems, licensing protocols, and mandates. They share a premise: that the people who consume creative work deserve to know how it was made. They differ on almost everything else: what gets disclosed, who verifies it, whether the answer is a cryptographic hash or a human signature, whether the goal is consumer trust or legal protection or licensing leverage.</p>
<p>Most of these efforts come from real creative concern, and the people behind them are working in good faith. The result, though, is that audiences are now asked to learn a dozen logos and remember what each one promises.</p>
<p>This page is Credtent's working catalog of the landscape. We built this catalog because most of these efforts address real problems, and because we believe a partnership posture serves the space better than a competitive one. Where there is common ground, we want to be a partner. Where there isn't, we still want our readers to be able to follow the link and decide for themselves.</p>
</div>

<div class="std-section">
<h2>What We Think the Landscape Needs</h2>
<p>We built this catalog because we believe four things are still under-served across the current set of efforts.</p>
<ol>
<li><strong>The middle ground.</strong> Most efforts treat the question as binary: human-made or AI-made. A great deal of creative work sits in the AI-Assisted middle, where there is meaningful human contribution and meaningful AI assistance. The system needs vocabulary for that range.</li>
<li><strong>Cross-medium consistency.</strong> A novelist, a game designer, a songwriter, and a film producer all face the same disclosure question. Most existing systems are medium-specific. A common standard across mediums, designed to look the same on a book cover as on a game box as on a music release page, is what audiences need in order to develop trust they can carry from one purchase to the next.</li>
<li><strong>Expert verification.</strong> Most schemes rely on self-declaration. Self-declaration is a useful starting point, and it can stand on its own for low-stakes contexts. For higher-stakes contexts (commercial licensing, publishing contracts, certification of provenance for litigation or for the Copyright Office), the standard benefits from a verification layer. Credtent's expert-led certification process exists for that layer.</li>
<li><strong>Consumer-facing simplicity.</strong> An audience member who wants to know how a creative work was made should not have to recognize a dozen different logos and remember what each one promises. Audiences need fewer marks to learn. That is what the Tower of Babel framing captures.</li>
</ol>
</div>

<div class="std-section">
<h2>Partner First, Consolidate Second</h2>
<p>Credtent's commitment is to partner first and consolidate second. We reference C2PA openly and recommend creatives support tools that work with it.</p>
<p>Our approach is scientific and grounded. The same discipline that goes into building a defensible patent (clear definitions, well-bounded claims, language that holds up in front of lawyers, regulators, and the people affected by it) is what we apply to the Creative Origin standard.</p>
<p>Where we cannot find common ground with another effort, we will say so honestly and let our readers follow the link to learn more. The goal is a landscape that audiences can navigate.</p>
<p>Credtent is a Public Benefit Corporation. Our badges are free to use. We charge for expert-led certification because expert review is real labor and deserves real compensation. We aim to do well by doing good.</p>
</div>
</div></section>`;

export const standardsPage = (origin) => ({
  path: "/standards",
  noindex: true,
  title: "AI disclosure standards | Credtent",
  description: "A working catalog of AI disclosure standards: badges, registries, watermarks, and protocols maintained by Credtent.",
  eyebrow: "Standards",
  h1: "A working catalog of AI disclosure standards",
  capsule: "A catalog of disclosure badges, registries, watermarks, and protocols maintained by Credtent.",
  crumbs: [{ name: "Standards", href: `${origin}/standards` }],
  faq: [],
  main: main()
});
