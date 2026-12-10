import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, FileSearch, Sparkles, Quote } from "lucide-react";
import { brand, DocuMindLogo, DocuMindMark } from "../brand";
import { Button } from "../components/ui/Button";
import { useAuth } from "../features/auth/AuthContext";

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-tide-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 top-40 h-80 w-80 rounded-full bg-ember-400/20 blur-3xl" />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-4 py-6 sm:px-6">
        <DocuMindLogo variant="lockup" size="md" />
        <div className="flex items-center gap-3">
          {user ? (
            <Link to="/app">
              <Button>Open library</Button>
            </Link>
          ) : (
            <>
              <Link to="/login" className="hidden sm:block">
                <Button variant="ghost">Log in</Button>
              </Link>
              <Link to="/register">
                <Button>Get started</Button>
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
            Intelligent document Q&A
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
            <h1 className="font-display text-5xl font-800 leading-[0.95] tracking-tight text-ink-950 sm:text-6xl lg:text-7xl">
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
            {brand.description}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.18 }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <Link to={user ? "/app" : "/register"}>
              <Button className="px-6 py-3">
                Start asking
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="#how" className="btn-secondary">
              How it works
            </a>
          </motion.div>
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
                Product handbook.pdf
              </div>
              <span className="rounded-lg bg-tide-500/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-tide-700">
                Ready
              </span>
            </div>
            <div className="space-y-4">
              <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-ink-900 px-4 py-3 text-sm text-foam-50">
                What is the refund window for enterprise plans?
              </div>
              <div className="max-w-[92%] rounded-2xl rounded-bl-md border border-ink-800/10 bg-foam-100/80 px-4 py-3 text-sm leading-relaxed text-ink-800">
                Enterprise plans include a 30-day refund window from the contract
                start date.{" "}
                <span className="font-semibold text-tide-700">[Source 2]</span>
              </div>
              <div className="flex items-start gap-2 rounded-xl border border-dashed border-ink-800/15 bg-white/60 p-3 text-xs text-ink-700/75">
                <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ember-500" />
                “…refund requests must be submitted within thirty (30) days…”
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      <section id="how" className="relative z-10 border-t border-ink-800/10 bg-white/40 py-16 backdrop-blur">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:grid-cols-3 sm:px-6">
          {[
            {
              title: "Ingest",
              body: "PDFs are extracted, cleaned, and chunked for retrieval.",
            },
            {
              title: "Retrieve",
              body: "pgvector finds the most relevant passages for your question.",
            },
            {
              title: "Answer",
              body: "OpenRouter-powered LLM responds with inline source citations.",
            },
          ].map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="space-y-2"
            >
              <p className="font-display text-sm font-700 uppercase tracking-[0.18em] text-tide-600">
                0{i + 1}
              </p>
              <h2 className="font-display text-2xl font-700 text-ink-950">{item.title}</h2>
              <p className="text-sm leading-relaxed text-ink-700/75">{item.body}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
