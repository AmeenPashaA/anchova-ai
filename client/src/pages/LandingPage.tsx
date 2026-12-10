import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  FileSearch,
  Sparkles,
  Quote,
  ShieldCheck,
  ClipboardList,
  FileStack,
  Search,
  Library,
  Radar,
  GitCompareArrows,
  MessageSquareText,
  FileUp,
  Globe2,
  Lock,
  Megaphone,
  Users,
  Palette,
  Send,
  Coins,
  LayoutDashboard,
  UserRound,
  Check,
  Zap,
} from "lucide-react";
import { brand, DocuMindLogo, DocuMindMark } from "../brand";
import { Button } from "../components/ui/Button";
import { useAuth } from "../features/auth/AuthContext";
import { cn } from "../lib/cn";

const strategy = [
  {
    step: "01",
    icon: Library,
    title: "Own the corpus",
    body: "Upload contracts, handbooks, and policies into a private library — tagged, pinned, and searchable.",
  },
  {
    step: "02",
    icon: ShieldCheck,
    title: "Ground every answer",
    body: "pgvector retrieval + Strict mode. If the PDF doesn’t support it, DocuMind refuses instead of inventing clauses.",
  },
  {
    step: "03",
    icon: Megaphone,
    title: "Ship proof & outreach",
    body: "Playbooks, evidence packs, and grounded campaigns turn private RAG into diligence and marketing workflow.",
  },
];

const showcaseVisuals = [
  {
    icon: MessageSquareText,
    title: "Strict grounded chat",
    body: "Citations, confidence, and retrieval diagnostics — answers that point back to the PDF.",
    image: "/marketing/showcase-grounded-chat.jpg",
    alt: "DocuMind grounded chat with citation from a private strategy memo",
  },
  {
    icon: GitCompareArrows,
    title: "Policy compare",
    body: "One question across two documents — agreements, differences, and labeled evidence.",
    image: "/marketing/showcase-compare.jpg",
    alt: "Side-by-side policy compare highlighting coverage differences",
  },
  {
    icon: Radar,
    title: "Intelligence hub",
    body: "Parties, deadlines, obligations, and risks rolled up across your private library.",
    image: "/marketing/showcase-intelligence.jpg",
    alt: "Document intelligence hub with deadlines, risks, and evidence pack",
  },
];

const pipeline = [
  {
    icon: FileUp,
    title: "Ingest",
    body: "Extract, chunk, embed, summarize — plus glossary, tags, and structured insights.",
  },
  {
    icon: Search,
    title: "Retrieve",
    body: "pgvector similarity with a distance gate so weak hits don’t become “facts”.",
  },
  {
    icon: FileStack,
    title: "Deliver",
    body: "Streaming answers, playbooks, hubs, evidence packs — and grounded campaign email.",
  },
];

const showcaseExtras = [
  {
    icon: LayoutDashboard,
    title: "Workspace dashboard",
    body: "Readiness chart, 7-day activity, grounding meters, pins, and recent work at a glance.",
  },
  {
    icon: ClipboardList,
    title: "Role playbooks",
    body: "Legal, HR, Finance, Security questionnaires run against your PDF with RAG.",
  },
  {
    icon: Search,
    title: "Semantic + keyword search",
    body: "Find passages across documents — optionally scoped to a collection.",
  },
  {
    icon: FileStack,
    title: "Evidence packs",
    body: "Export insights, answers, and sensitivity into a downloadable audit JSON.",
  },
  {
    icon: Megaphone,
    title: "Grounded campaigns",
    body: "Brand kit, recipients, left/right layouts — compose outreach from the same private PDFs.",
  },
  {
    icon: Coins,
    title: "Basic & Premium credits",
    body: "Meter OpenRouter AI work with a clear wallet — start free, upgrade or top up when you need more.",
  },
  {
    icon: UserRound,
    title: "Profile & avatar",
    body: "Personal workspace identity in the nav — photo or initials, editable anytime.",
  },
  {
    icon: Library,
    title: "Collections & activity",
    body: "Group documents, save searches, and keep an audit trail of what the team asked.",
  },
];

const campaignBeats = [
  {
    icon: Palette,
    title: "Brand kit",
    body: "Logo, colors, footer, and reply-to — your voice on every send.",
  },
  {
    icon: Users,
    title: "Recipients + CSV",
    body: "Add one email or bulk-upload lists for stakeholder updates.",
  },
  {
    icon: Send,
    title: "Compose → preview → send",
    body: "RAG fills multi-section templates; live email when configured, otherwise demo-safe logs.",
  },
];

const pricing = [
  {
    key: "BASIC",
    icon: Zap,
    title: "Basic",
    credits: "3",
    creditsLabel: "starter credits",
    pack: "+3 top-up packs",
    points: [
      "Full private RAG workspace",
      "Chat, playbooks, compare, campaigns",
      "Same features as Premium",
    ],
    cta: "Start free",
    featured: false,
  },
  {
    key: "PREMIUM",
    icon: Sparkles,
    title: "Premium",
    credits: "15",
    creditsLabel: "included pool",
    pack: "+15 top-up packs",
    points: [
      "Larger AI credit wallet",
      "Demo upgrade in one click",
      "Top up whenever you need more",
    ],
    cta: "Go Premium",
    featured: true,
  },
] as const;

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-tide-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 top-40 h-80 w-80 rounded-full bg-ember-400/20 blur-3xl" />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-6 sm:px-6">
        <DocuMindLogo variant="lockup" size="md" />
        <nav className="hidden items-center gap-5 text-sm font-semibold text-ink-700/70 lg:flex">
          <a
            href="#strategy"
            className="rounded-sm transition hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tide-400"
          >
            Strategy
          </a>
          <a
            href="#showcase"
            className="rounded-sm transition hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tide-400"
          >
            Product
          </a>
          <a
            href="#campaigns"
            className="rounded-sm transition hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tide-400"
          >
            Campaigns
          </a>
          <a
            href="#pricing"
            className="rounded-sm transition hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tide-400"
          >
            Pricing
          </a>
          <a
            href="#why"
            className="rounded-sm transition hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tide-400"
          >
            Why DocuMind
          </a>
        </nav>
        <div className="flex items-center gap-3">
          {user ? (
            <Link to="/app">
              <Button>Open workspace</Button>
            </Link>
          ) : (
            <>
              <Link to="/login" className="hidden sm:block">
                <Button variant="ghost">Log in</Button>
              </Link>
              <Link to="/register">
                <Button>Create account</Button>
              </Link>
            </>
          )}
        </div>
      </header>

      <section className="relative z-10 mx-auto grid max-w-6xl gap-12 px-4 pb-20 pt-10 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pt-16">
        <div>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-tide-700"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Private document intelligence
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.05 }}
            className="flex items-start gap-4 sm:gap-5"
          >
            <span className="mt-1 hidden shrink-0 overflow-hidden rounded-[18px] shadow-glow sm:block">
              <DocuMindMark size={72} />
            </span>
            <h1 className="font-display text-4xl font-800 leading-[0.95] tracking-tight text-ink-950 sm:text-6xl lg:text-7xl">
              {brand.name}
              <span className="block text-tide-600">AI</span>
            </h1>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="mt-4 font-display text-xl font-700 text-ink-800 sm:text-2xl"
          >
            {brand.tagline}
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.14 }}
            className="mt-4 max-w-xl text-lg leading-relaxed text-ink-700/80"
          >
            Grounded answers from your contracts — then turn the same proof into diligence packs and
            branded outreach. Metered AI credits keep usage honest. Not another open-web chatbot.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.18 }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <Link to={user ? "/app" : "/register"}>
              <Button className="px-6 py-3">
                {user ? "Open workspace" : "Create free account"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="#pricing" className="btn-secondary">
              <Coins className="h-4 w-4" />
              Basic vs Premium
            </a>
          </motion.div>

          <motion.ul
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.28 }}
            className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-700/55"
          >
            <li>Grounded answers</li>
            <li>Diligence & campaigns</li>
            <li>3 free credits</li>
          </motion.ul>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="relative"
        >
          <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-tide-400/30 via-transparent to-ember-400/25 blur-2xl" />
          <div className="relative surface animate-float overflow-hidden p-6 sm:p-8">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-ink-800">
                <FileSearch className="h-4 w-4 text-tide-600" />
                acme-msa-v2.pdf
              </div>
              <span className="rounded-lg bg-tide-500/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-tide-700">
                Grounded
              </span>
            </div>
            <div className="space-y-4">
              <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-ink-900 px-4 py-3 text-sm text-foam-50">
                What is the refund window for enterprise plans?
              </div>
              <div className="max-w-[92%] rounded-2xl rounded-bl-md border border-ink-800/10 bg-foam-100/80 px-4 py-3 text-sm leading-relaxed text-ink-800">
                Enterprise plans include a 14-day refund window from the contract start date.{" "}
                <span className="font-semibold text-tide-700">[Source 2]</span>
              </div>
              <div className="flex items-start gap-2 rounded-xl border border-dashed border-ink-800/15 bg-white/60 p-3 text-xs text-ink-700/75">
                <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ember-500" />
                “…fourteen (14) day refund window from the contract start date…”
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-tide-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                High confidence · Strict mode
                <span className="mx-1 text-ink-700/30">·</span>
                <Coins className="h-3.5 w-3.5" />
                1 credit
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      <section id="strategy" className="relative z-10 border-t border-ink-800/10 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-tide-700">
            Marketing strategy
          </p>
          <h2 className="mt-3 max-w-3xl font-display text-3xl font-700 text-ink-950 sm:text-4xl">
            We don’t compete with ChatGPT on trivia. We win on private proof.
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-700/75 sm:text-base">
            Position DocuMind as the workspace for people who get paid to be right about documents —
            then communicate those facts with grounded campaigns.
          </p>

          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {strategy.map((item, i) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  className="group space-y-3"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-tide-500/10 text-tide-700 transition duration-200 group-hover:scale-105 group-hover:bg-tide-500/18">
                    <Icon className="h-5 w-5" />
                  </span>
                  <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-tide-600">
                    {item.step}
                  </p>
                  <h3 className="font-display text-2xl font-700 text-ink-950">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-ink-700/75">{item.body}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="showcase" className="relative z-10 border-t border-ink-800/10 bg-white/40 py-16 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="font-display text-3xl font-700 text-ink-950 sm:text-4xl">
            What we actually ship
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-700/75 sm:text-base">
            A full private RAG workspace — chat, diligence, outreach, dashboard intelligence, and a
            clear credit wallet.
          </p>

          <div className="mt-10 grid gap-8 lg:grid-cols-3">
            {showcaseVisuals.map((item, i) => {
              const Icon = item.icon;
              return (
                <motion.figure
                  key={item.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  className="group space-y-4"
                >
                  <div className="overflow-hidden rounded-2xl border border-ink-800/10 bg-foam-50 shadow-[0_18px_40px_-28px_rgba(15,23,42,0.45)] transition duration-300 group-hover:border-tide-500/30 group-hover:shadow-md">
                    <img
                      src={item.image}
                      alt={item.alt}
                      loading="lazy"
                      className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <figcaption className="space-y-2">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-tide-500/10 text-tide-700">
                      <Icon className="h-4 w-4" />
                    </span>
                    <h3 className="font-display text-xl font-700 text-ink-950">{item.title}</h3>
                    <p className="text-sm leading-relaxed text-ink-700/75">{item.body}</p>
                  </figcaption>
                </motion.figure>
              );
            })}
          </div>

          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {showcaseExtras.map((item, i) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.04 }}
                  className="group space-y-3"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-tide-500/10 text-tide-700 transition duration-200 group-hover:scale-105 group-hover:bg-tide-500/18">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="font-display text-xl font-700 text-ink-950">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-ink-700/75">{item.body}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="campaigns" className="relative z-10 border-t border-ink-800/10 py-16">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-tide-700">
              <Megaphone className="h-3.5 w-3.5" />
              Grounded campaigns
            </p>
            <h2 className="mt-3 font-display text-3xl font-700 text-ink-950 sm:text-4xl">
              Marketing that cites your documents
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-700/75 sm:text-base">
              Prompt a campaign from a READY PDF. DocuMind composes multi-section email (left or
              right image layouts), keeps citation excerpts, and wraps it in your brand kit — then
              preview or send. Compose uses credits from your wallet.
            </p>
            <div className="mt-8 grid gap-6 sm:grid-cols-3">
              {campaignBeats.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="group space-y-2">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-tide-500/10 text-tide-700 transition duration-200 group-hover:scale-105 group-hover:bg-tide-500/18">
                      <Icon className="h-4 w-4" />
                    </span>
                    <h3 className="font-display text-lg font-700 text-ink-950">{item.title}</h3>
                    <p className="text-sm leading-relaxed text-ink-700/75">{item.body}</p>
                  </div>
                );
              })}
            </div>
            <div className="mt-8">
              <Link to={user ? "/app/campaigns" : "/register"}>
                <Button>
                  {user ? "Open campaigns" : "Try grounded campaigns"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="group overflow-hidden rounded-2xl border border-ink-800/10 bg-foam-50 shadow-[0_18px_40px_-28px_rgba(15,23,42,0.45)] transition duration-300 hover:border-tide-500/30 hover:shadow-md"
          >
            <img
              src="/marketing/showcase-campaigns.jpg"
              alt="Grounded campaigns email composer with brand kit and citations"
              loading="lazy"
              className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.02]"
            />
          </motion.div>
        </div>
      </section>

      <section id="pricing" className="relative z-10 border-t border-ink-800/10 bg-white/40 py-16 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-tide-700">
            <Coins className="h-3.5 w-3.5" />
            Simple plans
          </p>
          <h2 className="mt-3 font-display text-3xl font-700 text-ink-950 sm:text-4xl">
            Basic and Premium — same product, clearer wallet
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-700/75 sm:text-base">
            Credits meter OpenRouter AI work (ingest, chat, playbooks, compose, semantic search).
            CRUD, hubs, keyword search, and evidence packs stay free. Stripe can plug in later —
            upgrade and top-up work in-demo today.
          </p>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {pricing.map((tier, i) => {
              const Icon = tier.icon;
              return (
                <motion.article
                  key={tier.key}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  className={cn(
                    "surface space-y-5 p-6 sm:p-8 transition duration-200 hover:border-tide-500/30",
                    tier.featured && "ring-2 ring-tide-500/25",
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-tide-500/10 text-tide-700">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="font-display text-2xl font-700 text-ink-950">{tier.title}</h3>
                  </div>
                  <p className="font-display text-4xl font-700 tabular-nums text-ink-950">
                    {tier.credits}
                    <span className="ml-2 text-base font-semibold text-ink-700/55">
                      {tier.creditsLabel}
                    </span>
                  </p>
                  <p className="text-sm font-semibold text-tide-700">{tier.pack}</p>
                  <ul className="space-y-2 text-sm text-ink-700/75">
                    {tier.points.map((p) => (
                      <li key={p} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-tide-600" />
                        {p}
                      </li>
                    ))}
                  </ul>
                  <Link to={user ? "/app/billing" : "/register"}>
                    <Button
                      variant={tier.featured ? "primary" : "secondary"}
                      className="w-full"
                    >
                      {user ? (tier.featured ? "Open billing" : "View wallet") : tier.cta}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="why" className="relative z-10 border-t border-ink-800/10 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="font-display text-3xl font-700 text-ink-950 sm:text-4xl">
            Why not just ChatGPT or Grok?
          </h2>
          <div className="mt-10 grid gap-8 md:grid-cols-2">
            <div className="space-y-3 border-l-2 border-ink-800/15 pl-4">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-ink-900/5 text-ink-700">
                <Globe2 className="h-4 w-4" />
              </span>
              <h3 className="font-display text-xl font-700 text-ink-950">Open-world chat</h3>
              <p className="text-sm leading-relaxed text-ink-700/75">
                Great for brainstorming. Weak when you paste a contract and need provenance,
                refusals, and outreach that stays true to the source.
              </p>
            </div>
            <div className="space-y-3 border-l-2 border-tide-400/60 pl-4">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-tide-500/10 text-tide-700">
                <Lock className="h-4 w-4" />
              </span>
              <h3 className="font-display text-xl font-700 text-ink-950">DocuMind workspace</h3>
              <p className="text-sm leading-relaxed text-ink-700/75">
                Your PDFs stay yours. Strict mode refuses weak hits. Playbooks, evidence, grounded
                campaigns, and a credit wallet make the demo feel like real work.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="relative z-10 border-t border-ink-800/10 bg-white/40 py-16 backdrop-blur">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:grid-cols-3 sm:px-6">
          {pipeline.map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="group space-y-2"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-tide-500/10 text-tide-700 transition duration-200 group-hover:scale-105 group-hover:bg-tide-500/18">
                  <Icon className="h-5 w-5" />
                </span>
                <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-tide-600">
                  0{i + 1}
                </p>
                <h2 className="font-display text-2xl font-700 text-ink-950">{item.title}</h2>
                <p className="text-sm leading-relaxed text-ink-700/75">{item.body}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="relative z-10 border-t border-ink-800/10 py-16">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
          <h2 className="font-display text-3xl font-700 text-ink-950 sm:text-4xl">
            Ready to ask — and announce — from your documents?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-ink-700/75">
            Create a free Basic account (3 credits), upload the sample MSAs, run grounded chat, then
            ship a campaign or upgrade when you need more AI headroom.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to={user ? "/app" : "/register"}>
              <Button className="px-6 py-3">
                {user ? "Open workspace" : "Create account"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            {!user ? (
              <Link to="/login" className="btn-secondary">
                Log in
              </Link>
            ) : (
              <Link to="/app/billing" className="btn-secondary">
                <Coins className="h-4 w-4" />
                Billing
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
