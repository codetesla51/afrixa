import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle, Trophy } from "@phosphor-icons/react";

import { saveAssessment } from "@/lib/workspace.functions";
import { AppShell, ScreenHeader } from "@/components/afrixa/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { ASSESSMENT_QUESTIONS, levelForScore } from "@/lib/afrixa";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/assessment")({
  head: () => ({
    meta: [
      { title: "Skills assessment - Afrixa" },
      {
        name: "description",
        content: "Complete an Afrixa skills assessment and save a verified score to your talent profile.",
      },
      { property: "og:title", content: "Skills assessment - Afrixa" },
      {
        property: "og:description",
        content: "Earn a skills badge for your Afrixa profile through a short assessment.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AssessmentPage,
});

function AssessmentPage() {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [savedScore, setSavedScore] = useState<number | null>(null);

  const answered = Object.keys(answers).length;
  const total = ASSESSMENT_QUESTIONS.length;
  const complete = answered === total;
  const score = Math.round(
    (ASSESSMENT_QUESTIONS.filter((question, index) => answers[index] === question.answer).length /
      total) *
      100,
  );
  const visibleScore = savedScore ?? score;
  const progressPct = (answered / total) * 100;

  const save = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not signed in");
      if (!complete) throw new Error("Answer every question before submitting");
      await saveAssessment({
        data: {
          skill: profile?.primary_skill ?? "General freelancing",
          score,
          level: levelForScore(score),
        },
      });
    },
    onSuccess: () => {
      setSavedScore(score);
      queryClient.invalidateQueries({ queryKey: ["assessments", user?.id] });
      toast.success("Assessment saved to your profile");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not save score"),
  });

  return (
    <AppShell>
      <ScreenHeader title="Skills assessment" subtitle={profile?.primary_skill ?? "General skills"} back />
      <main className="mx-auto w-full max-w-3xl px-4 py-5 md:px-8 md:py-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
          <div className="space-y-6">
            <section className="rounded-lg border border-border bg-card px-5 py-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">Progress</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Answer each question. Your score is saved to your profile when you submit.
                  </p>
                </div>
                <p className="tnum shrink-0 text-sm font-medium text-foreground">
                  {answered} / {total}
                </p>
              </div>
              <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
                <div
                  className="h-full bg-secondary transition-[width] duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </section>

            {savedScore !== null ? (
              <section className="rounded-lg border border-secondary/30 bg-secondary/5 p-5">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md bg-secondary/10 text-secondary">
                    <CheckCircle size={18} weight="fill" />
                  </span>
                  <div>
                    <h2 className="text-base font-semibold tracking-tight text-foreground">Assessment saved</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">{levelForScore(visibleScore)}</span>{" "}
                      <span className="text-border">/</span>{" "}
                      <span className="tnum">{visibleScore}%</span>
                    </p>
                  </div>
                </div>
              </section>
            ) : null}

            <section className="rounded-lg border border-border bg-card">
              <div className="border-b border-border px-5 py-4">
                <h2 className="text-base font-semibold tracking-tight text-foreground">Questions</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Choose the best answer for each question.
                </p>
              </div>
              <div className="divide-y divide-border">
                {ASSESSMENT_QUESTIONS.map((question, index) => {
                  const selected = answers[index];
                  return (
                    <article key={question.question} className="px-5 py-5">
                      <div className="flex gap-3">
                        <span className="tnum mt-0.5 w-5 shrink-0 text-sm text-muted-foreground">{index + 1}</span>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-medium leading-relaxed text-foreground">{question.question}</h3>
                          <div className="mt-3 space-y-2">
                            {question.options.map((option, optionIndex) => {
                              const isSelected = selected === optionIndex;
                              return (
                                <button
                                  key={option}
                                  type="button"
                                  onClick={() => setAnswers((current) => ({ ...current, [index]: optionIndex }))}
                                  className={cn(
                                    "flex w-full items-start gap-3 rounded-md border px-3 py-3 text-left text-sm transition-colors",
                                    isSelected
                                      ? "border-secondary/40 bg-secondary/5 text-foreground"
                                      : "border-border bg-background text-foreground hover:bg-muted/30",
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border",
                                      isSelected ? "border-secondary bg-secondary" : "border-input bg-card",
                                    )}
                                    aria-hidden
                                  >
                                    {isSelected ? <span className="size-1.5 rounded-full bg-secondary-foreground" /> : null}
                                  </span>
                                  <span className="min-w-0 leading-relaxed">{option}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
              <div className="flex flex-col gap-3 border-t border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted-foreground">
                  {complete ? "All questions answered." : `${total - answered} question${total - answered === 1 ? "" : "s"} remaining.`}
                </p>
                <Button className="h-11 rounded-md px-5" disabled={!complete || save.isPending} onClick={() => save.mutate()}>
                  {save.isPending ? "Saving…" : "Submit assessment"}
                </Button>
              </div>
            </section>
          </div>

          <aside className="space-y-4">
            <div className="rounded-lg border border-border bg-card p-5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                  <Trophy size={18} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-foreground">What this does</h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    A completed assessment adds a visible skill level and score to your profile. It helps clients understand your baseline quickly.
                  </p>
                </div>
              </div>
              <div className="mt-4 border-t border-border pt-4 text-sm text-muted-foreground">
                <div className="flex items-center justify-between gap-3">
                  <span>Questions</span>
                  <span className="tnum text-foreground">{total}</span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <span>Answered</span>
                  <span className="tnum text-foreground">{answered}</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </AppShell>
  );
}
