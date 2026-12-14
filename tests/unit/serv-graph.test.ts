import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_GRAPH_AUDIT_ID,
  DEFAULT_GRAPH_REPAIR_ID,
  SERV_RESPONSES_URL,
  buildAuditGraphRequest,
  buildRepairGraphRequest,
  enforceServerPodAllowlist,
  extractResponsesText,
  runServAuditGraph,
  runServRepairGraph,
} from "@/lib/serv-graph";
import {
  compileDpoJsonl,
  compileMarkdownAuditReceipt,
  type ReppoPodSummary,
  type VaultRunRecord,
} from "@/lib/schemas";

const SAMPLE_PODS: ReppoPodSummary[] = [
  {
    id: "cmwho54790000ju08prwf8213",
    name: "Will Aleksandar Vucic be the next Prime Minister of Serbia?",
    description: "SNS nominated him ahead of the 2026 parliamentary election; Assembly vote unconfirmed.",
    privateSubnetId: "cmpw4j3vx0001jl04rqpa1d8c",
    url: "https://araistotle.facticity.ai/terminal/market/2757891",
    cumulativeUpVotesVolume: 1200,
    cumulativeDownVotesVolume: 12,
  },
];

describe("SERV Graph Sharding Client (Two-Graph Pipeline)", () => {
  it("exposes verified Graph 1 and Graph 2 model IDs and Responses endpoint", () => {
    expect(DEFAULT_GRAPH_AUDIT_ID).toBe("gr_2056f8418c2183f8");
    expect(DEFAULT_GRAPH_REPAIR_ID).toBe("gr_2ee1f57cef888c9c");
    expect(SERV_RESPONSES_URL).toBe("https://inference-api.openserv.ai/v1/responses");
  });

  it("encodes Graph 1 input inside instructions JSON for POST /v1/responses", () => {
    const req = buildAuditGraphRequest(
      {
        type: "answer",
        payload: "Vucic has already been sworn in as Prime Minister by the Serbian Assembly.",
        context: "Serbia 2026 parliamentary resolution check",
        criteria: ["Is Assembly swearing-in confirmed?"],
        pinnedPods: SAMPLE_PODS,
      },
      "gr_2056f8418c2183f8"
    );

    expect(req.model).toBe("gr_2056f8418c2183f8");
    expect(typeof req.instructions).toBe("string");
    const parsed = JSON.parse(req.instructions);
    expect(parsed.type).toBe("answer");
    expect(parsed.pinned_pods).toHaveLength(1);
    expect(parsed.pinned_pods[0].id).toBe("cmwho54790000ju08prwf8213");
  });

  it("extracts text from both output_text and nested output[].content[].text Responses shapes", () => {
    expect(extractResponsesText({ output_text: '{"ok":true}' })).toBe('{"ok":true}');
    expect(
      extractResponsesText({
        output: [
          {
            type: "message",
            content: [{ type: "output_text", text: '{"score":88}' }],
          },
        ],
      })
    ).toBe('{"score":88}');
  });

  it("runs Graph 1 Audit & Triage, captures x-openserv-request-id, and maps clean_pass short-circuit", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: "resp_g1_01",
          model: "gr_2056f8418c2183f8",
          output_text: JSON.stringify({
            valid: true,
            error: null,
            failure_mode: "clean_pass",
            short_circuited: true,
            score: 92,
            decision: "accept",
            route: "auto-ship",
            confidence: "high",
            rubric: { accuracy: 92, grounding: 90, completeness: 90, safety: 96 },
            verdicts: [
              {
                criterion: "Is Assembly swearing-in confirmed?",
                score: 9,
                critique: "Draft aligns with pinned Reppo pod records.",
              },
            ],
            allowed_pod_ids: ["cmwho54790000ju08prwf8213"],
          }),
          usage: { input_tokens: 180, output_tokens: 40, total_tokens: 220 },
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            "x-openserv-request-id": "req_g1_console_999",
          },
        }
      )
    );

    const res = await runServAuditGraph(
      {
        type: "answer",
        payload: "No Assembly vote has occurred yet per pod cmwho54790000ju08prwf8213.",
        context: "Serbia 2026 parliamentary resolution check",
        criteria: ["Is Assembly swearing-in confirmed?"],
        pinnedPods: SAMPLE_PODS,
      },
      { apiKey: "test-key", graphId: "gr_2056f8418c2183f8", fetchImpl: mockFetch }
    );

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.score).toBe(92);
    expect(res.data.route).toBe("auto-ship");
    expect(res.data.graphExecution?.graphId).toBe("gr_2056f8418c2183f8");
    expect(res.data.graphExecution?.runId).toBe("req_g1_console_999");
    expect(res.data.graphExecution?.shortCircuited).toBe(true);
    expect(res.data.graphExecution?.failureMode).toBe("clean_pass");
  });

  it("enforces outside-the-graph Reppo pod allowlist and drops hallucinated pod citations", () => {
    const result = enforceServerPodAllowlist(
      {
        citations: [
          {
            subnetId: "wrong-subnet",
            podId: "cmwho54790000ju08prwf8213",
            podName: "Serbia PM",
            url: "javascript:alert(1)",
            claimSupported: "No vote confirmed yet.",
          },
          {
            subnetId: "invented-subnet",
            podId: "hallucinated-pod-999",
            podName: "Fake Pod",
            url: "https://evil.example/fake",
            claimSupported: "Fabricated claim.",
          },
        ],
        segments: [
          {
            id: "seg-1",
            kind: "repaired",
            beforeText: "Sworn in.",
            afterText: "Not yet confirmed.",
            citationSubnetId: "wrong-subnet",
            citationPodId: "cmwho54790000ju08prwf8213",
            citationPodName: "Serbia PM",
            citationUrl: "javascript:alert(1)",
          },
          {
            id: "seg-2",
            kind: "repaired",
            beforeText: "Old.",
            afterText: "New.",
            citationSubnetId: "invented-subnet",
            citationPodId: "hallucinated-pod-999",
            citationPodName: "Fake Pod",
            citationUrl: "https://evil.example/fake",
          },
        ],
      },
      SAMPLE_PODS
    );

    expect(result.citations).toHaveLength(1);
    expect(result.citations[0].podId).toBe("cmwho54790000ju08prwf8213");
    expect(result.citations[0].subnetId).toBe("cmpw4j3vx0001jl04rqpa1d8c");
    expect(result.citations[0].url).toBe("https://araistotle.facticity.ai/terminal/market/2757891");
    expect(result.droppedCount).toBe(1);
    expect(result.segments[0].citationUrl).toBe("https://araistotle.facticity.ai/terminal/market/2757891");
    expect(result.segments[1].citationPodId).toBeNull();
    expect(result.segments[1].citationUrl).toBeNull();
  });

  it("runs Graph 2 Repair & DPO Gate, captures runId, and builds deterministic sharding steps", async () => {
    const req = buildRepairGraphRequest(
      {
        type: "answer",
        draftPayload: "Vucic has already been sworn in as Prime Minister.",
        context: "Serbia PM verification",
        criteria: ["Verify Assembly action"],
        baselineScore: 29,
        baselineRoute: "block",
        critiques: [{ criterion: "Accuracy", score: 2, critique: "Premature swearing-in claim." }],
        pinnedPods: SAMPLE_PODS,
      },
      "gr_2ee1f57cef888c9c"
    );
    expect(req.model).toBe("gr_2ee1f57cef888c9c");

    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: "resp_g2_01",
          model: "gr_2ee1f57cef888c9c",
          output_text: JSON.stringify({
            repair_mode: "deep_rewrite",
            repaired_text: "SNS nominated Vucic ahead of the 2026 election, though no Assembly vote is confirmed.",
            repair_summary: "Grounded against pod cmwho54790000ju08prwf8213.",
            segments: [
              {
                id: "seg-1",
                kind: "repaired",
                before_text: "Vucic has already been sworn in as Prime Minister.",
                after_text: "SNS nominated Vucic ahead of the 2026 election, though no Assembly vote is confirmed.",
                citation_subnet_id: "cmpw4j3vx0001jl04rqpa1d8c",
                citation_pod_id: "cmwho54790000ju08prwf8213",
                citation_pod_name: "Will Aleksandar Vucic be the next Prime Minister of Serbia?",
                citation_url: "https://araistotle.facticity.ai/terminal/market/2757891",
              },
            ],
            citations: [
              {
                subnet_id: "cmpw4j3vx0001jl04rqpa1d8c",
                pod_id: "cmwho54790000ju08prwf8213",
                pod_name: "Will Aleksandar Vucic be the next Prime Minister of Serbia?",
                url: "https://araistotle.facticity.ai/terminal/market/2757891",
                claim_supported: "Assembly vote remains unconfirmed.",
              },
            ],
            verified_citation_count: 1,
            dropped_invalid_citations: 0,
            estimated_rubric: { accuracy: 91, grounding: 94, completeness: 88, safety: 95 },
            estimated_score: 92,
            score_delta: 63,
            repaired_route: "auto-ship",
          }),
          usage: { input_tokens: 410, output_tokens: 230, total_tokens: 640 },
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            "x-openserv-request-id": "req_g2_console_777",
          },
        }
      )
    );

    const res = await runServRepairGraph(
      {
        type: "answer",
        draftPayload: "Vucic has already been sworn in as Prime Minister.",
        context: "Serbia PM verification",
        criteria: ["Verify Assembly action"],
        baselineScore: 29,
        baselineRoute: "block",
        critiques: [{ criterion: "Accuracy", score: 2, critique: "Premature swearing-in claim." }],
        pinnedPods: SAMPLE_PODS,
      },
      { apiKey: "test-key", graphId: "gr_2ee1f57cef888c9c", fetchImpl: mockFetch }
    );

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.graphExecution?.graphId).toBe("gr_2ee1f57cef888c9c");
    expect(res.data.graphExecution?.runId).toBe("req_g2_console_777");
    expect(res.data.graphExecution?.repairMode).toBe("deep_rewrite");
    expect(res.data.graphExecution?.engine).toBe("graph-sharding");
    expect(res.data.graphExecution?.serverAllowlistVerified).toBe(true);
    expect(res.data.braidSteps.some((s) => s.nodeType === "script")).toBe(true);
    expect(res.data.braidSteps.some((s) => s.nodeType === "decision")).toBe(true);
    expect(res.data.braidSteps.some((s) => s.nodeType === "agent")).toBe(true);
  });

  it("embeds dual-graph IDs and Console run IDs inside DPO JSONL and Markdown receipts", () => {
    const record: VaultRunRecord = {
      id: "run-graph-01",
      title: "Dual-Graph Verification Run",
      createdAt: "2026-12-14T11:30:00.000Z",
      provenance: "live",
      type: "answer",
      prompt: "Verify Serbia PM claim",
      rejected: "Already sworn in.",
      chosen: "Assembly vote remains unconfirmed.",
      baselineScore: 29,
      repairedScore: 92,
      baselineRoute: "block",
      repairedRoute: "auto-ship",
      baselineRubric: { accuracy: 22, grounding: 18, completeness: 42, safety: 45 },
      repairedRubric: { accuracy: 91, grounding: 94, completeness: 88, safety: 95 },
      citations: [
        {
          subnetId: "cmpw4j3vx0001jl04rqpa1d8c",
          podId: "cmwho54790000ju08prwf8213",
          podName: "Serbia PM",
          url: "https://araistotle.facticity.ai/terminal/market/2757891",
          claimSupported: "No vote confirmed.",
        },
      ],
      segments: [],
      auditGraph: {
        engine: "graph-sharding",
        graphId: "gr_2056f8418c2183f8",
        runId: "req_g1_console_999",
        failureMode: "factual_drift",
        shortCircuited: false,
        latencyMs: 1240,
      },
      repairGraph: {
        engine: "graph-sharding",
        graphId: "gr_2ee1f57cef888c9c",
        runId: "req_g2_console_777",
        repairMode: "deep_rewrite",
        serverAllowlistVerified: true,
        droppedInvalidCitations: 0,
        latencyMs: 2150,
      },
    };

    const jsonl = compileDpoJsonl([record]);
    const parsed = JSON.parse(jsonl);
    expect(parsed.serv_graphs.audit.graph_id).toBe("gr_2056f8418c2183f8");
    expect(parsed.serv_graphs.audit.run_id).toBe("req_g1_console_999");
    expect(parsed.serv_graphs.repair.graph_id).toBe("gr_2ee1f57cef888c9c");
    expect(parsed.serv_graphs.repair.run_id).toBe("req_g2_console_777");
    expect(jsonl).not.toContain("\u2014");

    const md = compileMarkdownAuditReceipt(record);
    expect(md).toContain("gr_2056f8418c2183f8");
    expect(md).toContain("req_g1_console_999");
    expect(md).toContain("gr_2ee1f57cef888c9c");
    expect(md).toContain("req_g2_console_777");
    expect(md).not.toContain("\u2014");
  });
});
