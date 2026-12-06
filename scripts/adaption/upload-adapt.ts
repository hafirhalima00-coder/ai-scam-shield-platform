/**
 * Uploads the synthetic dataset and quotes an adaptation run.
 *
 * Usage:
 *   npm run adaption:upload                 # upload + estimate only (no spend)
 *   npm run adaption:upload -- --confirm    # upload + run the adaptation
 *   npm run adaption:upload -- --dataset-id=<id>   # reuse an existing dataset
 *
 * A real adaptation charges credits. The estimate is always printed first.
 */

import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import {
  api,
  argValue,
  getDatasetStatus,
  hasFlag,
  loadEnv,
  requireKey,
  saveState,
  sha256,
  sleep,
  waitForRows,
  type DatasetStatus,
} from "./shared";

interface CreateResponse {
  dataset_id: string;
  status?: string;
  upload_instructions?: { url: string; method?: string; s3_key?: string };
}

interface AdaptResponse {
  run_id?: string | null;
  dataset_id?: string | null;
  estimatedMinutes?: number;
  estimatedCreditsConsumed?: number;
  estimate?: boolean;
}

const CSV_PATH = resolve(process.cwd(), "data/adaption/scam-intelligence.csv");
const DATASET_NAME = "ai-scam-shield-synthetic-v1.csv";

async function uploadFile(filePath: string, uploadUrl: string) {
  const bytes = readFileSync(filePath);
  const response = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": "text/csv" },
    body: bytes,
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Presigned upload failed: ${response.status} ${detail.slice(0, 300)}`);
  }
}

async function waitForAdaptation(id: string, timeoutMs = 60 * 60_000) {
  const started = Date.now();
  let last: DatasetStatus = {};
  while (Date.now() - started < timeoutMs) {
    last = await getDatasetStatus(id);
    console.log(
      `  adaptation: status=${last.status ?? "?"} rows=${last.row_count ?? 0}` +
        (last.progress?.percent !== undefined ? ` progress=${last.progress.percent}%` : ""),
    );
    if (last.status === "succeeded") return last;
    if (last.status === "failed") {
      throw new Error(
        `Adaptation failed: ${last.error_data?.code ?? ""} ${last.error_data?.message ?? ""}`,
      );
    }
    await sleep(15_000);
  }
  throw new Error("Timed out waiting for the adaptation run. Check the Adaption dashboard.");
}

async function main() {
  loadEnv();
  requireKey();

  const confirm = hasFlag("confirm");
  const explicitDataset = argValue("dataset-id") ?? process.env.ADAPTION_DATASET_ID;
  let datasetId = explicitDataset?.trim() || undefined;
  let rowCount: number | undefined;

  if (!datasetId) {
    if (!existsSync(CSV_PATH)) {
      throw new Error(
        `Dataset not found at ${CSV_PATH}. Run "npm run adaption:data" first.`,
      );
    }

    const fileSize = statSync(CSV_PATH).size;
    const digest = sha256(CSV_PATH);
    console.log(`Uploading ${(fileSize / 1024).toFixed(1)} KB to Adaption…`);

    const created = await api<CreateResponse>("/datasets", {
      method: "POST",
      body: {
        source: { name: DATASET_NAME, file_format: "csv" },
      },
    });

    datasetId = created.dataset_id;
    const instructions = created.upload_instructions;
    if (!datasetId || !instructions?.url) {
      throw new Error("Adaption did not return upload instructions.");
    }

    console.log(`  dataset id: ${datasetId}`);
    console.log(`  s3 key:     ${instructions.s3_key ?? "derived by server"}`);

    await uploadFile(CSV_PATH, instructions.url);
    console.log("  file uploaded to the presigned URL");

    const completed = await api<{ dataset_id: string; status?: string }>(
      `/datasets/${encodeURIComponent(datasetId)}/upload/complete`,
      {
        method: "POST",
        body: { file_size_bytes: fileSize, sha256: digest },
      },
    );
    console.log(`  upload completed (status=${completed.status ?? "?"})`);

    const ready = await waitForRows(datasetId);
    rowCount = ready.row_count;
    console.log(`  dataset ready with ${rowCount} rows`);
    saveState({ datasetId, datasetName: DATASET_NAME, rowCount });
  } else {
    const status = await getDatasetStatus(datasetId);
    rowCount = status.row_count;
    console.log(`Reusing dataset ${datasetId} (status=${status.status ?? "?"}, rows=${rowCount ?? "?"})`);
  }

  const mapping = { prompt: "prompt", completion: "completion" };
  const quoteBody = {
    column_mapping: mapping,
    job_specification: { idempotency_key: `ai-scam-shield-adapt-${datasetId}` },
    training_type: "instruction_dataset",
    estimate: true,
  };

  console.log("\nRequesting a cost estimate (no credits are spent by an estimate)…");
  const quote = await api<AdaptResponse>(
    `/datasets/${encodeURIComponent(datasetId)}/adapt`,
    { method: "POST", body: quoteBody },
  );

  const credits = quote.estimatedCreditsConsumed ?? 0;
  const minutes = quote.estimatedMinutes ?? 0;
  console.log(`  estimated credits: ${credits}`);
  console.log(`  estimated time:    ${minutes} minute(s)`);

  saveState({
    datasetId,
    rowCount,
    adaptEstimate: {
      credits,
      minutes,
      quotedAt: new Date().toISOString(),
    },
  });

  if (!confirm) {
    console.log(
      "\nEstimate only. Re-run with -- --confirm to start the adaptation and spend these credits.",
    );
    return;
  }

  console.log("\nStarting the adaptation run…");
  const run = await api<AdaptResponse>(
    `/datasets/${encodeURIComponent(datasetId)}/adapt`,
    {
      method: "POST",
      body: {
        column_mapping: mapping,
        job_specification: { idempotency_key: `ai-scam-shield-adapt-${datasetId}` },
        training_type: "instruction_dataset",
      },
    },
  );

  console.log(`  run id: ${run.run_id ?? "(not returned)"}`);
  saveState({ datasetId, rowCount, adaptRunId: run.run_id ?? undefined });

  const final = await waitForAdaptation(datasetId);
  console.log(`\nAdaptation completed. Rows: ${final.row_count ?? rowCount}`);
  console.log(`Dataset id for ADAPTION_DATASET_ID: ${datasetId}`);
}

main().catch((error) => {
  console.error(`\n${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
