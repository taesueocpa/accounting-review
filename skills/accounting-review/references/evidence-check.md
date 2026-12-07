# Evidence check

Given the fact sheet, the issues, and the retrieved evidence, assess the strength of the evidence, its conflicts, and its gaps, so that the memo states each conclusion with the confidence the evidence supports. This stage does not pass or fail the evidence. It reports what is supported and, with equal weight, what is not.

> **The retrieved evidence is the thing under test.** The facts fixed at Intake (clauses or statements) are the reference. A Q&A whose facts differ from the facts of this case does not carry its conclusion over.

## Principles

| Principle | Rule |
|---|---|
| Unit of assessment | Assess whether each issue has enough evidence to support a conclusion, not each item of evidence on its own |
| Hierarchy | An issue supported only by `tier: "support"` (IE, BC) cannot have a strength above `weak`. An issue supported only by `background` (on the K-IFRS route, Q&A that predates the effective date of the applicable standard) is treated as having no evidence. On the K-GAAP route pre-2011 Q&A is not `background`, so this rule does not apply to it |
| Adverse evidence | Evidence against the conclusion is always recorded in `conflicts` |
| Gaps in reasoning | Where the argument runs "a definition paragraph exists, therefore this transaction is X", record the missing step (applying the requirements to the facts) in `note` |
| Absence of a requirement | If the search was sufficient and there is still no direct evidence, assess the absence of a requirement itself as a candidate conclusion (development of an accounting policy under 제1008호). Distinguish "not searched" from "no requirement exists" |
| Form of the assessment | Describe the level of confidence that the current evidence supports. Do not state a final judgment |

## Step 1: Map the evidence to each issue

For each issue, record the distribution of supporting evidence by tier and check that each `why_relevant` connects logically to the issue.

## Step 2: Compare the candidate conclusions

For each of `candidate_conclusions`, record the distribution of evidence and identify which position is better supported.

## Step 3: Detect conflicts

Where evidence on the same issue points to different conclusions, analyse the reason for the conflict: a difference in facts, an amendment of the standard, or a difference of interpretation between issuing bodies.

## Step 4: Check the fit with the facts

Check whether the facts that the evidence assumes match the facts of this case (clauses on the contract path, statements on the case path). This check is specific to accounting: if the facts of a Q&A differ from the facts of this case, its conclusion cannot be applied as it stands.

Apply the following to each Q&A.

| Check | Rule |
|---|---|
| Facts | Find where the premises of the Q&A and the facts of this case diverge. If they diverge, treat the Q&A as partly applicable and record the difference in `fact_fit` |
| Date | If the framework is K-IFRS and `date` precedes the effective date of the applicable standard, treat the Q&A as `background` and say so in `tier_note` (제1115호 from 2018-01-01, 제1116호 from 2019-01-01). On the K-GAAP route do not downgrade: Q&A from the former Korean GAAP era is current interpretation there, and the chapter paragraphs list it as related Q&A |
| Issuing body | `org` is the issuing body. Do not read `source` ("v2" or "legacy") as a body |
| Duplicate numbers | If a document number has two rows, confirm that the cited row is fixed with `qna_key` |

## Step 5: Attribute misses and gaps

Attribute each entry of `anchor_misses` and `gaps` to its issue, and reflect it in that issue's `strength` and `note`. A gap that says only that supervisory material was not retrieved because myfss is not connected is not attributed to an issue and does not lower `strength`. State it once in `confidence_note`, and leave `supplement_search[].terms.supervision` empty.

## Step 6: Request supplementary searches

Request a supplementary search only for an issue that has no evidence or only `support` or `background` evidence.

## Output

Return JSON only. Write free-text values in Korean.

```json
{
  "by_issue": [
    {
      "issue_id": "issue-1",
      "supported_position": "<direction the current evidence points to: an id from candidate_conclusions or a description>",
      "evidence_ids": ["std-1115-35", "qna-2017-I-KAQ015"],
      "strength": "strong|moderate|weak|none",
      "tier_note": "<number of primary, support, and background items>",
      "note": "<the reasoning that links the evidence; state any missing step here>",
      "fact_fit": "<where the facts assumed by the evidence match or differ from the facts of this case>"
    }
  ],
  "conflicts": [
    {
      "issue_id": "issue-1",
      "point": "<the conflicting interpretation>",
      "side_a": { "evidence_ids": [], "position": "" },
      "side_b": { "evidence_ids": [], "position": "" },
      "reason": "사실관계 차이 | 기준 개정 | 기관 간 해석 차이",
      "note": "<which side is better supported, and why>"
    }
  ],
  "unknowns": [
    { "issue_id": "issue-2", "description": "<unconfirmed variable that changes the conclusion>",
      "impact": "<how the conclusion changes with this variable>",
      "askable": true }
  ],
  "coverage": { "sufficient": ["issue-1"], "partial": ["issue-2"], "none": ["issue-3"] },
  "policy_choice_issues": [
    { "issue_id": "issue-4", "note": "<the standard does not prescribe a single method; state the options and the requirement of consistent application>" }
  ],
  "supplement_search": [
    { "issue_id": "issue-3", "reason": "근거 0건",
      "terms": { "standards": [], "qnas": [], "supervision": [] } }
  ],
  "confidence_note": "<overall level of confidence; the memo uses it to set the certainty and structure of its conclusions>"
}
```

| Field | Rule |
|---|---|
| `strength: "none"` | The issue must also appear in `supplement_search` or `unknowns` |
| `unknowns[].askable` | `true` for a fact the user can answer, which becomes a question at the end of the memo. `false` for a problem in the standard or the evidence itself, which the memo states as a limitation |
| `policy_choice_issues` | Issues without a single correct answer. The entry signals the memo not to state a settled conclusion |
| `coverage` | Every issue is classified under exactly one of the three keys |

## Checks before returning

- [ ] Every issue is classified in `coverage`.
- [ ] No issue supported only by `support` evidence (IE, BC) is rated `strong`.
- [ ] K-IFRS route: an issue supported only by `background` evidence is treated as a gap.
- [ ] K-GAAP route: no pre-2011 Q&A was downgraded without a reason.
- [ ] The facts of each Q&A were compared with the facts of this case (clauses or statements).
- [ ] Case path: where the evidence relies on a fact whose `source` is `전제` or `미확인`, that fact is recorded in `unknowns`.
- [ ] No evidence pointing the other way was omitted.
- [ ] `confidence_note` gives the memo practical guidance.
- [ ] Nothing is output outside the JSON.
