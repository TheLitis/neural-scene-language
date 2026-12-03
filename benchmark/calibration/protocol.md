# NSL edit reliability calibration

This calibration exercises the measurement procedure before a possible held-out test. The proposed threshold for that test is a 20-percentage-point improvement over each baseline in fully successful edit sequences. The calibration sequences form a separate sample.

## Conditions

The plan covers 16 scenarios from four families, four consecutive requests per scenario, and three methods. Half the scenarios are fully feasible. The other half include one edit that conflicts with active requirements, followed by a feasible edit. The planned total is 192 first responses from GPT-6.2 Astra with high reasoning effort through Codex CLI.

Initial scenes are generated from a shared geometric model. The methods are NSL 0.1, JavaScript using the same compiler and scene graph, and standalone SVG + GSAP. Before the run, an independent evaluator checks the initial scenes in Chromium. Each method receives the same brief, constraints, and current request. Each step runs in isolation with method instructions and the last accepted source. The evaluator's answers and diagnostic details are withheld from the model.

The model can submit exact line replacements, a complete revised source file, or a conflict response. A conflict response passes if the first answer names the minimal incompatible set of requirements and gives a substantive explanation. A source change takes effect after independent verification. After any rejection, the next request receives the last accepted version for its method.

## Outcomes

A sequence passes when all four first responses are correct. The unit of comparison is the same scenario across methods. Metrics cover complete sequences, paired disagreements, failed feasible edits, conflict recognition, recovery after conflict, and token use. Service failures are recorded separately. A scenario is omitted from the primary comparison if a service failure leaves any method without a comparable response.

The disagreement rate and per-scenario cost help size the held-out test. The analysis checks floor and ceiling effects separately. All thresholds, including the 20-point target, apply to complete sequences. Calibration figures describe these scenarios and this run.

## Reproduce the calibration

From the repository root, run `npm ci` and `npm ci --prefix benchmark/pilot`. Frame capture uses a local Chromium browser. New model calls require authenticated Codex CLI. Replaying saved outputs uses the recorded data.

```sh
node benchmark/calibration/run.mjs --check-fixtures
node benchmark/calibration/run.mjs --jobs 8
node benchmark/calibration/report.mjs
node benchmark/calibration/evidence.mjs
```

Pass a separate empty directory with `--out` for a new run. On resume, completed responses with matching hashes are reused.
