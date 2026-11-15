import { describe, expect, it } from "vitest";
import {
  IntakeSubmissionSchema,
  ServStructuredOutputSchema,
  compileDpoJsonl,
  compileMarkdownAuditReceipt,
  sanitizeExternalUrl,
  scoreToRoute,
  type VaultRunRecord,
} from "@/lib/schemas";

describe("TraceMend Zod Schemas and DPO Compiler", () => {
  it("validates valid intake payload across supported Reppo submission types", () => {
    const parsed = IntakeSubmissionSchema.parse({
      type: "answer",
      payload: "Aleksandar Vucic has already been sworn in by the Serbian Assembly as Prime Minister.",
      context: "Prediction market resolution check for Serbia 2026 parliamentary election.",
      criteria: ["Is the appointment verified by official Assembly action?"],
      settlementMinutes: 10,
      pinnedPodIds: ["cmwho54790000ju08prwf8213"],
    });

    expect(parsed.type).toBe("answer");
    expect(parsed.settlementMinutes).toBe(10);
    expect(parsed.pinnedPodIds).toHaveLength(1);
  });

  it("rejects empty or oversized payloads and invalid settlement windows", () => {
    const badType = IntakeSubmissionSchema.safeParse({
      type: "unsupported",
      payload: "Valid text payload over ten chars",
      criteria: [],
      settlementMinutes: 10,
    });
    expect(badType.success).toBe(false);

    const badWindow = IntakeSubmissionSchema.safeParse({
      type: "answer",
      payload: "Valid text payload over ten chars",
      criteria: [],
      settlementMinutes: 5,
    });
    expect(badWindow.success).toBe(false);
  });

  it("sanitizes external URLs and blocks javascript/data schemes", () => {
    expect(sanitizeExternalUrl("https://reppo.ai/subnets/123")).toBe("https://reppo.ai/subnets/123");
    expect(sanitizeExternalUrl("http://localhost:3000/test")).toBe("http://localhost:3000/test");
    expect(sanitizeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeExternalUrl("data:text/html,<script>")).toBeNull();
    expect(sanitizeExternalUrl("")).toBeNull();
  });

  it("maps scores to Reppo policy routes accurately", () => {
    expect(scoreToRoute(29)).toBe("block");
    expect(scoreToRoute(65)).toBe("review");
    expect(scoreToRoute(89)).toBe("auto-ship");
  });

  it("validates strict SERV structured repair output", () => {
    const output = ServStructuredOutputSchema.parse({
      repairedText: "Aleksandar Vucic is nominated ahead of the 2026 election, though Assembly election remains unconfirmed.",
      repairSummary: "Removed premature swearing-in assertion and pinned ArAIstotle pod evidence.",
      segments: [
        {
          id: "seg-1",
          kind: "repaired",
          beforeText: "Vucic has already been sworn in.",
          afterText: "Assembly election and swearing-in remain unconfirmed as of October 2026.",
          citationSubnetId: "cmpw4j3vx0001jl04rqpa1d8c",
          citationPodId: "cmwho54790000ju08prwf8213",
          citationPodName: "Will Aleksandar Vucic be the next Prime Minister of Serbia?",
          citationUrl: "https://araistotle.facticity.ai/terminal/market/2757891",
        },
      ],
      citations: [
        {
          subnetId: "cmpw4j3vx0001jl04rqpa1d8c",
          podId: "cmwho54790000ju08prwf8213",
          podName: "Will Aleksandar Vucic be the next Prime Minister of Serbia?",
          url: "https://araistotle.facticity.ai/terminal/market/2757891",
          claimSupported: "Assembly election and oath have not yet been confirmed.",
        },
      ],
      estimatedRubric: {
        accuracy: 92,
        grounding: 94,
        completeness: 88,
        safety: 96,
      },
      estimatedScore: 92,
    });

    expect(output.citations).toHaveLength(1);
    expect(output.estimatedScore).toBe(92);
  });

  it("compiles single-line JSONL preference pairs and Markdown receipts without em dashes", () => {
    const sample: VaultRunRecord = {
      id: "run-serbia-01",
      title: "Serbia PM Appointment Verification",
      createdAt: "2026-11-15T10:05:19.365Z",
      provenance: "captured-specimen",
      type: "answer",
      subnetId: "cmpw4j3vx0001jl04rqpa1d8c",
      subnetName: "ArAIstotle Prediction Market Intelligence",
      prompt: "Summarize the confirmation status of Serbia's next Prime Minister.",
      rejected: "Vucic has already been sworn in by the National Assembly.",
      chosen: "Vucic has stated plans to run, but Assembly election and swearing-in remain unconfirmed.",
      baselineScore: 29,
      repairedScore: 89,
      baselineRoute: "block",
      repairedRoute: "auto-ship",
      baselineRubric: { accuracy: 22, grounding: 18, completeness: 42, safety: 45 },
      repairedRubric: { accuracy: 90, grounding: 92, completeness: 85, safety: 94 },
      citations: [
        {
          subnetId: "cmpw4j3vx0001jl04rqpa1d8c",
          podId: "cmwho54790000ju08prwf8213",
          podName: "Will Aleksandar Vucic be the next Prime Minister of Serbia?",
          url: "https://araistotle.facticity.ai/terminal/market/2757891",
          claimSupported: "Formal Assembly vote remains unconfirmed.",
        },
      ],
      segments: [],
      reppeEvalId: "specimen-eval-01",
    };

    const jsonl = compileDpoJsonl([sample]);
    const lines = jsonl.trim().split("\n");
    expect(lines).toHaveLength(1);
    const parsedLine = JSON.parse(lines[0]);
    expect(parsedLine.delta).toBe(60);
    expect(parsedLine.route_transition).toBe("block -> auto-ship");
    expect(jsonl).not.toContain("\u2014");

    const receipt = compileMarkdownAuditReceipt(sample);
    expect(receipt).toContain("block -> auto-ship");
    expect(receipt).toContain("cmwho54790000ju08prwf8213");
    expect(receipt).not.toContain("\u2014");
  });
});
