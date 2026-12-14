import { describe, expect, it, vi } from "vitest";
import {
  TRACEMEND_SYSTEM_PROMPT,
  buildServRepairRequestBody,
  parseServStructuredContent,
  runServMend,
} from "@/lib/serv";
import { normalizeReppoEvalResponse } from "@/lib/reppo";
import { ReppoSubnetSchema } from "@/lib/schemas";

describe("SERV Reasoning and Reppo Client Contracts", () => {
  it("parses live Reppo subnet payloads where onboardingPublishers and onboardingVoters are Markdown strings", () => {
    const parsed = ReppoSubnetSchema.parse({
      id: "cmn7yxntf0003lj04jnog1701",
      subnetName: "Geopolitical Flashpoint and Misinfo Detection",
      subnetDescription: "Real-time human judgment on breaking geopolitical events.",
      thumbnailUrl: null,
      nativeTokenSymbol: "REPPO",
      accessFeeREPPO: 200,
      emissionsPerEpochREPPO: 2000,
      emissionsPerEpochPrimaryToken: 0,
      status: "ACTIVE",
      upVoteVolume: 284169834,
      downVoteVolume: 18635193,
      onboardingPublishers: "To contribute raw data to this DataNet: submit any public source.",
      onboardingVoters: "To vote in this DataNet: stake $REPPO.",
      chainId: 8453,
    });
    expect(parsed.id).toBe("cmn7yxntf0003lj04jnog1701");
    expect(typeof parsed.onboardingPublishers).toBe("string");
  });

  it("keeps a static immutable system prompt for SERV BRAID graph caching and attaches SERV tools", () => {
    expect(TRACEMEND_SYSTEM_PROMPT.length).toBeGreaterThan(80);
    expect(TRACEMEND_SYSTEM_PROMPT).not.toContain("\u2014");

    const req1 = buildServRepairRequestBody({
      type: "answer",
      draftPayload: "Draft claim A",
      context: "Prediction market",
      pinnedPods: [],
    });
    const req2 = buildServRepairRequestBody({
      type: "plan",
      draftPayload: "Draft plan B",
      context: "Treasury",
      pinnedPods: [],
    });

    expect(req1.model).toBe("gpt-6-luna");
    expect("temperature" in req1).toBe(false);
    expect(req1.max_completion_tokens).toBeGreaterThanOrEqual(3000);
    expect(req1.messages[0].role).toBe("system");
    expect(req1.messages[0].content).toBe(req2.messages[0].content);
    const toolNames = req1.tools.map((t) => t.function.name);
    expect(toolNames).toContain("serv_prompt_guard");
    expect(toolNames).toContain("serv_shadow_agent");
    expect(req1.response_format.type).toBe("json_schema");
  });

  it("parses valid SERV JSON output and throws structured error on malformed JSON", () => {
    const valid = parseServStructuredContent(
      JSON.stringify({
        repairedText: "Verified output sentence.",
        repairSummary: "Grounded output.",
        segments: [
          {
            id: "seg-1",
            kind: "repaired",
            beforeText: "Unverified output.",
            afterText: "Verified output sentence.",
            citationSubnetId: "cmpw4j3vx0001jl04rqpa1d8c",
            citationPodId: "cmwho54790000ju08prwf8213",
            citationPodName: "Serbia PM",
            citationUrl: "https://reppo.ai",
          },
        ],
        citations: [],
        estimatedRubric: { accuracy: 90, grounding: 90, completeness: 85, safety: 95 },
        estimatedScore: 90,
      })
    );
    expect(valid.estimatedScore).toBe(90);

    expect(() => parseServStructuredContent("not-valid-json")).toThrow();
  });

  it("normalizes Reppo PENDING and SETTLED evaluation envelopes cleanly", () => {
    const pending = normalizeReppoEvalResponse({
      evalId: "eval-pending-1",
      type: "answer",
      status: "PENDING",
      createdAt: "2026-11-15T17:00:00Z",
      minSettleAt: "2026-11-15T17:10:00Z",
      creditsCharged: 0,
      result: null,
    });
    expect(pending.status).toBe("PENDING");
    expect(pending.source).toBe("live-reppo");
    expect(pending.creditsCharged).toBe(0);

    const settled = normalizeReppoEvalResponse({
      evalId: "eval-settled-1",
      type: "answer",
      status: "SETTLED",
      creditsCharged: 100,
      settledAt: "2026-11-15T17:12:00Z",
      result: {
        verdict: { score: 86, scale: "0-100", decision: "accept", confidence: "high" },
        verdicts: [
          { criterion: "Accuracy", score: 9, critique: "Accurate claim" },
          { criterion: "Grounding", score: 8, critique: "Sources verified" },
        ],
        action: { route: "auto-ship" },
        evidence: {
          evidenceBasis: "community-pods",
          pods: [
            {
              id: "cmwho54790000ju08prwf8213",
              name: "Serbia PM",
              url: "https://araistotle.facticity.ai/terminal/market/2757891",
              score: 0.91,
              upVotesVolume: 1200,
              downVotesVolume: 12,
            },
          ],
          peerAssessmentCount: 3,
        },
      },
    });
    expect(settled.status).toBe("SETTLED");
    expect(settled.route).toBe("auto-ship");
    expect(settled.score).toBe(86);
    expect(settled.rubric.accuracy).toBe(90);
    expect(settled.evidencePods).toHaveLength(1);
  });

  it("retries once without serv_prompt_guard when SERV returns a pre-model guard refusal", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "chatcmpl-guard-refusal",
            choices: [
              {
                index: 0,
                message: { role: "assistant", content: null, refusal: "I can't share that." },
                finish_reason: "stop",
              },
            ],
            usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "chatcmpl-retry-ok",
            choices: [
              {
                index: 0,
                message: {
                  role: "assistant",
                  content: JSON.stringify({
                    repairedText: "Serbia PM market has not resolved; no confirmation occurred.",
                    repairSummary: "Removed premature confirmation claim.",
                    segments: [
                      {
                        id: "seg-1",
                        kind: "repaired",
                        beforeText: "Already confirmed.",
                        afterText: "Serbia PM market has not resolved; no confirmation occurred.",
                        citationSubnetId: "214",
                        citationPodId: "cmwho54790000ju08prwf8213",
                        citationPodName: "Serbia PM",
                        citationUrl: "https://reppo.ai",
                      },
                    ],
                    citations: [
                      {
                        subnetId: "214",
                        podId: "cmwho54790000ju08prwf8213",
                        podName: "Serbia PM",
                        url: "https://reppo.ai",
                        claimSupported: "Market remains open.",
                      },
                    ],
                    estimatedRubric: { accuracy: 92, grounding: 94, completeness: 88, safety: 96 },
                    estimatedScore: 92,
                  }),
                },
                finish_reason: "stop",
              },
            ],
            usage: { prompt_tokens: 900, completion_tokens: 450, total_tokens: 1350 },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      );

    const res = await runServMend(
      {
        type: "answer",
        draftPayload: "Already confirmed.",
        context: "Serbia PM market check.",
        pinnedPods: [],
      },
      { apiKey: "test-key", fetchImpl: fetchMock as unknown as typeof fetch }
    );

    expect(res.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const secondPayload = JSON.parse(String(fetchMock.mock.calls[1][1]?.body)) as {
      tools: Array<{ function: { name: string } }>;
    };
    const secondToolNames = secondPayload.tools.map((t) => t.function.name);
    expect(secondToolNames).not.toContain("serv_prompt_guard");
    expect(secondToolNames).toContain("serv_shadow_agent");
  });
});
