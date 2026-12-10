export type PlaybookDefinition = {
  key: string;
  title: string;
  role: string;
  description: string;
  questions: string[];
};

/**
 * Role playbooks — real-world questionnaires that open AI chat paste workflows
 * don't structure against a private corpus with citations.
 */
export const PLAYBOOKS: PlaybookDefinition[] = [
  {
    key: "legal_contract_review",
    title: "Legal contract review",
    role: "Legal",
    description: "Core diligence questions for MSAs / SOWs / vendor contracts.",
    questions: [
      "Who are the contracting parties and what is the governing law?",
      "What is the term, renewal, and termination notice period?",
      "What are the limitation of liability and indemnity clauses?",
      "What confidentiality and IP ownership terms apply?",
      "Are there any unusual risk clauses, exclusivity, or non-compete terms?",
    ],
  },
  {
    key: "hr_policy_audit",
    title: "HR policy audit",
    role: "HR",
    description: "Employee handbook / policy checks ops and managers ask first.",
    questions: [
      "What leave and PTO entitlements are described?",
      "What is the disciplinary or termination process?",
      "How are remote work / hybrid expectations defined?",
      "What harassment or grievance reporting channels exist?",
      "Are there probation, notice period, or garden leave rules?",
    ],
  },
  {
    key: "finance_commercial_check",
    title: "Finance commercial check",
    role: "Finance",
    description: "Payment, refund, and commercial obligation scan.",
    questions: [
      "What are the payment terms, invoicing, and late fees?",
      "What refund, credit, or chargeback rules apply?",
      "Are there price escalation, MFN, or audit rights?",
      "What financial penalties or SLAs with credits are defined?",
      "Which costs are excluded or pass-through?",
    ],
  },
  {
    key: "security_privacy_dpa",
    title: "Security & privacy DPA",
    role: "Security",
    description: "Data processing / privacy diligence for vendors.",
    questions: [
      "What personal data categories and processing purposes are listed?",
      "Where can data be stored or transferred (subprocessors / regions)?",
      "What breach notification timelines are required?",
      "What security controls or certifications are claimed?",
      "How are data subject rights and deletion handled?",
    ],
  },
];

export function getPlaybook(key: string): PlaybookDefinition | undefined {
  return PLAYBOOKS.find((p) => p.key === key);
}
