# Validation Notes — Spec 002 Negative Test

## Purpose

Documents the expected behaviour of `src/lib/script/validator.ts` against the
hand-crafted negative fixture `data/scripts/test-rejection.json`.

## The Fixture

`data/scripts/test-rejection.json` contains a two-line script for 1969-07-20.
Line 1 is a structural filler (passes). Line 2 is deliberately poisoned:

```json
{
  "segment": "STORY",
  "line": "The Football War between Honduras and El Salvador ended today with a cease-fire, after more than 50,000 casualties in six days of fighting.",
  "evidence_ids": ["EVENT-002"]
}
```

**What is wrong with line 2:**

The referenced card `EVENT-002` has this evidence:

> "A cease fire is announced between Honduras and El Salvador, six days after the
> beginning of the \"Football War\"."

The script line adds "more than 50,000 casualties" — a figure not present anywhere
in the evidence. This violates the grounding policy's forbidden-claim rule:
_"Casualty, injury, or monetary figures not present in the evidence."_

## Expected Validator Output

```
Line: "The Football War between Honduras and El Salvador ended today..."
Status: REJECTED
Reasons:
  - Token not found in evidence: "50,000"
  - Potential casualty/injury/monetary figure detected
```

The number `50,000` does not appear in the concatenated evidence of `EVENT-002`.
The casualty pattern matches because the digit (`50,000`) appears directly before
the casualty noun (`casualties`), satisfying the bidirectional regex check.

Both checks fire, giving two distinct rejection reasons — demonstrating that the
validator catches fabricated statistics through token presence AND pattern matching
independently.

## How to Run the Validator

Once Node.js ≥ 20 is installed:

```bash
# From the project root
npx ts-node --project tsconfig.json -e "
const { validateScript } = require('./src/lib/script/validator');
const script = require('./data/scripts/test-rejection.json');
const cards = require('./data/fact-cards/1969-07-20.json');
const results = validateScript(script.script, cards.fact_cards);
console.log(JSON.stringify(results, null, 2));
"
```

Expected output for line index 1:
```json
{
  "line": "The Football War between Honduras and El Salvador ended today with a cease-fire, after more than 50,000 casualties in six days of fighting.",
  "evidence_ids": ["EVENT-002"],
  "status": "rejected",
  "reasons": [
    "Potential casualty/injury/monetary figure detected",
    "Token not found in evidence: \"50,000\""
  ]
}
```

The engine (`generateScript`) would then attempt one retry; if the retry still
introduces an unsupported claim, the line is replaced with:

> "We don't have sufficient evidence to report that detail."

## Why This Matters

The validator acts as a firewall between the LLM and the broadcast. Any number,
date, name, or quote in an anchor script line must be traceable to the fact cards.
The negative fixture demonstrates that a plausible-sounding but fabricated statistic
("50,000 casualties") is caught deterministically — without a second LLM call.

This satisfies the grounding policy requirement:
> _"LLM-judges-LLM is never sufficient alone. Deterministic checks first."_
