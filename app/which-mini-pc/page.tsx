import type { Metadata } from "next";
import { Breadcrumbs } from "../../components/Breadcrumbs";
import { Quiz } from "../../components/Quiz";

export const metadata: Metadata = {
  title: "Which used mini PC is right for me?",
  description: "Answer six quick questions about your home server (Proxmox, Plex, router, storage, RAM, networking) and see which used Lenovo Tiny, OptiPlex Micro and EliteDesk Mini models fit, and why.",
  alternates: { canonical: "/which-mini-pc" },
};

export default function QuizPage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Which mini PC?", href: "/which-mini-pc" }]} />
      <h1>Which used mini PC is right for me?</h1>
      <p className="lede">Six questions. Pick what you need and see which requirements each model meets. Results are sorted by age, not price. No scores or sponsored picks.</p>
      <Quiz />
    </>
  );
}
