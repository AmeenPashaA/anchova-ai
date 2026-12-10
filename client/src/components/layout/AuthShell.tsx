import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ShieldCheck, FileSearch, GitCompareArrows, Quote, Coins } from "lucide-react";
import { DocuMindLogo, brand } from "../../brand";

const pillars = [
  {
    icon: FileSearch,
    title: "Private RAG",
    body: "Answers come from your PDFs — not the open web.",
  },
  {
    icon: ShieldCheck,
    title: "Strict grounding",
    body: "Weak matches are refused instead of invented.",
  },
  {
    icon: GitCompareArrows,
    title: "Diligence & campaigns",
    body: "Playbooks, evidence packs, hubs, and grounded outreach.",
  },
  {
    icon: Coins,
    title: "Basic & Premium",
    body: "3 free starter credits — upgrade or top up when you need more AI.",
  },
];

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full bg-tide-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-ember-400/20 blur-3xl" />

      <div className="relative z-10 mx-auto grid min-h-screen max-w-6xl lg:grid-cols-[1.05fr_0.95fr]">
        <aside className="hidden flex-col justify-between px-8 py-10 lg:flex xl:px-12">
          <DocuMindLogo variant="lockup" size="lg" to="/" />

          <div className="max-w-md space-y-8">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-tide-700">
                Private document intelligence
              </p>
              <h1 className="mt-4 font-display text-4xl font-800 leading-tight tracking-tight text-ink-950 xl:text-5xl">
                {brand.name}
                <span className="text-tide-600"> AI</span>
              </h1>
              <p className="mt-4 text-lg leading-relaxed text-ink-700/80">
                Built for contracts, handbooks, and policies — when ChatGPT-style chat is not enough
                because you need proof from <span className="font-semibold text-ink-900">your</span>{" "}
                files.
              </p>
            </motion.div>

            <motion.ul
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="space-y-4"
            >
              {pillars.map(({ icon: Icon, title: itemTitle, body }) => (
                <li
                  key={itemTitle}
                  className="group flex gap-3 rounded-xl p-2 -mx-2 transition hover:bg-white/40"
                >
                  <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-tide-500/10 text-tide-700 transition group-hover:bg-tide-500/15">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="font-display text-base font-700 text-ink-950">{itemTitle}</p>
                    <p className="text-sm leading-relaxed text-ink-700/70">{body}</p>
                  </div>
                </li>
              ))}
            </motion.ul>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.14 }}
              className="rounded-2xl border border-dashed border-ink-800/15 bg-white/50 p-4 text-sm text-ink-700/80"
            >
              <div className="mb-2 flex items-start gap-2">
                <Quote className="mt-0.5 h-4 w-4 shrink-0 text-ember-500" />
                <p className="leading-relaxed">
                  “What is the refund window?” → cited answer from your MSA, with confidence — or a
                  clear refusal if the PDF doesn’t say.
                </p>
              </div>
            </motion.div>
          </div>

          <p className="text-xs text-ink-700/45">
            Portfolio demo · OpenRouter + pgvector ·{" "}
            <Link to="/" className="link-quiet">
              Back to home
            </Link>
          </p>
        </aside>

        <main className="flex items-center justify-center px-4 py-10 sm:px-8">
          <div className="w-full max-w-md space-y-6">
            <div className="lg:hidden">
              <DocuMindLogo variant="lockup" size="lg" to="/" />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="surface p-8 sm:p-9"
            >
              <h2 className="font-display text-3xl font-700 tracking-tight text-ink-950">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-700/70">{subtitle}</p>
              <div className="mt-8">{children}</div>
              <div className="mt-6 text-center text-sm text-ink-700/70">{footer}</div>
            </motion.div>
          </div>
        </main>
      </div>
    </div>
  );
}
