/**
 * Starts (or resumes polling) an AutoScientist training run.
 *
 * Usage:
 *   npm run adaption:train                 # print the plan, spend nothing
 *   npm run adaption:train -- --confirm    # start the run
 *   npm run adaption:train -- --poll       # poll an existing run from state
 *
 * AutoScientist has no cost-quote endpoint: a run consumes credits per
 * iteration. The dataset must have completed an adaptation run first. That is
 * why the default mode never starts anything.
 */

import {
  api,
  argValue,
  hasFlag,
  loadEnv,
  loadState,
  saveState,
  sleep,
  type DatasetStatus,
} from "./shared";

interface AutoScientistRun {
  id: string;
  dataset_id?: string;
  model?: string;
  status?: "pending" | "running" | "succeeded" | "failed" | "cancelled" | string;
  created_at?: string;
  completed_at?: string | null;
  iterations_completed?: number;
  max_iterations?: number;
  target_win_rate?: number;
  best_win_rate?: number;
  training_method?: string;
  download_available?: boolean;
  error?: string | null;
}

const MAX_ITERATIONS = 3;
const TARGET_WIN_RATE = 0.75;

/**
 * The adaptation kept 723 effective training rows, below the platform's 1,000
 * row minimum for fine-tuning. AutoScientist can add curated-pool rows before
 * training; these defaults take the run comfortably past the minimum.
 * Augmentation is billed on the rows actually retrieved.
 */
const DEFAULT_DOMAIN_ROWS = 400;
const DEFAULT_GENERAL_ROWS = 300;

async function pollRun(id: string, timeoutMs = 6 * 60 * 60_000) {
  const started = Date.now();
  let last: AutoScientistRun | null = null;

  while (Date.now() - started < timeoutMs) {
    last = await api<AutoScientistRun>(
      `/autoscientist/${encodeURIComponent(id)}`,
      { timeoutMs: 30_000 },
    );

    const best =
      last.best_win_rate !== undefined
        ? ` best_win_rate=${Math.round(last.best_win_rate * 1000) / 10}%`
        : "";
    console.log(
      `  run ${id}: status=${last.status ?? "?"} iterations=${
        last.iterations_completed ?? 0
      }/${last.max_iterations ?? "?"}${best}`,
    );

    if (last.status === "succeeded") return last;
    if (last.status === "failed" || last.status === "cancelled") {
      throw new Error(
        `AutoScientist run ${last.status}: ${last.error ?? "no error detail returned"}`,
      );
    }

    await sleep(30_000);
  }

  throw new Error(
    "Timed out waiting for AutoScientist. The run may still be active in the Adaption dashboard.",
  );
}

async function main() {
  loadEnv();
  const state = loadState();
  const datasetId =
    argValue("dataset-id")?.trim() ||
    state.datasetId?.trim() ||
    process.env.ADAPTION_DATASET_ID?.trim();

  if (hasFlag("poll")) {
    const id = argValue("run-id")?.trim() || state.trainingId;
    if (!id) throw new Error("No training run id. Pass --run-id=<id>.");
    const final = await pollRun(id);
    printResult(final);
    return;
  }

  if (!datasetId) {
    throw new Error(
      "No dataset id. Run `npm run adaption:upload -- --confirm` first, or pass --dataset-id=<id>.",
    );
  }

  const status = await api<DatasetStatus>(
    `/datasets/${encodeURIComponent(datasetId)}/status`,
  );
  console.log(
    `Dataset ${datasetId}: status=${status.status ?? "?"} rows=${status.row_count ?? "?"}`,
  );

  if (status.status !== "succeeded") {
    throw new Error(
      "The dataset has not completed an adaptation run. Train only on an adapted dataset (`status=succeeded`).",
    );
  }

  const domainRows = Number.parseInt(
    argValue("augment-domain") ?? String(DEFAULT_DOMAIN_ROWS),
    10,
  );
  const generalRows = Number.parseInt(
    argValue("augment-general") ?? String(DEFAULT_GENERAL_ROWS),
    10,
  );

  const plan = {
    dataset_id: datasetId,
    max_iterations: MAX_ITERATIONS,
    target_win_rate: TARGET_WIN_RATE,
    augmentation_domain_rows: domainRows > 0 ? domainRows : undefined,
    augmentation_general_rows: generalRows > 0 ? generalRows : undefined,
    idempotency_key: `ai-scam-shield-train-${datasetId}-aug`,
  };

  console.log("\nAutoScientist plan:");
  console.log(`  dataset:         ${datasetId}`);
  console.log(`  max iterations:  ${MAX_ITERATIONS} (stops early at the target)`);
  console.log(`  target win rate: ${TARGET_WIN_RATE}`);
  console.log(`  augmentation:    ${domainRows} domain + ${generalRows} general rows`);
  console.log("  note: AutoScientist has no quote endpoint; iterations and retrieved rows spend credits.");

  if (!hasFlag("confirm")) {
    console.log(
      "\nPlan only. Re-run with -- --confirm to start training and spend credits.",
    );
    return;
  }

  console.log("\nStarting AutoScientist…");
  const created = await api<AutoScientistRun>("/autoscientist", {
    method: "POST",
    body: plan,
    timeoutMs: 60_000,
  });

  saveState({ trainingId: created.id });
  console.log(`  run id:  ${created.id}`);
  console.log(`  model:   ${created.model ?? "(resolved on the run)"}`);
  console.log(`  method:  ${created.training_method ?? "(resolved on the run)"}`);

  const final = await pollRun(created.id);
  saveState({ trainingId: final.id });
  printResult(final);
}

function printResult(run: AutoScientistRun) {
  console.log("\nAutoScientist finished.");
  console.log(`  run id:          ${run.id}`);
  console.log(`  status:          ${run.status ?? "?"}`);
  console.log(`  base model:      ${run.model ?? "?"}`);
  console.log(`  training method: ${run.training_method ?? "?"}`);
  console.log(
    `  iterations:      ${run.iterations_completed ?? 0}/${run.max_iterations ?? "?"}`,
  );
  console.log(
    `  best win rate:   ${
      run.best_win_rate !== undefined
        ? `${Math.round(run.best_win_rate * 1000) / 10}%`
        : "not reported"
    }`,
  );
  console.log(
    `  checkpoint:      ${run.download_available ? "available via /download" : "not available"}`,
  );
  console.log(
    "\nWin rate is a platform preference metric, not precision or recall. Real P/R/F1 lives in data/adaption/evaluation.json (npm run adaption:evaluate).",
  );
}

main().catch((error) => {
  console.error(`\n${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
