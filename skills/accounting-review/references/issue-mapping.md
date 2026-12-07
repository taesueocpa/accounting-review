# Issue mapping

Given the stage 0 fact sheet, select the accounting issues on which the judgment can go more than one way, and attach anchor paragraph keys and supplementary search terms to each. This stage gathers no evidence and reaches no conclusion. It determines what the next stage reads.

> **Raise an issue only where a fact supports it, and use only the anchor keys written in the checklists.** Do not copy every checklist row, and do not write a paragraph number from memory.

Both paths are handled the same way. The contract path supplies the fact sheet of `intake.md`, where each fact carries `facts[].clause` (a clause number). The case path supplies the fact sheet of `case-intake.md`, where each fact carries `facts[].source` (`진술`, `전제`, or `미확인`). Only the source of the facts differs.

## Step 1: Select the modules

Map `contract_types` and `event_types` to module sets with `checklists/routing.md`. If both are present, use the union of the two sets.

- If both are empty, follow 「유형 불명 시 절차」 in `routing.md` for the path in use.
- If the fact sheet shows a clear trigger outside the module set, add that checklist as well. Examples: a restoration clause leads to provisions, and contingent consideration leads to business combinations.

## Step 2: Read the checklists

Read `checklists/<module>.md` for every selected module (for example `checklists/1115-revenue.md`). The module id is the file name.

## Step 3: Match the checklist rows to the facts

Compare the checklist column 「확인 대상 조항」 (「확인 대상 조항·사실」 in some modules) with `facts`.

| Path | Compare with | Question |
|---|---|---|
| contract | `facts[].clause` | Does the contract have such a clause? |
| case | `facts[].text` | Read the column as "facts to confirm". The checklists are worded in terms of contract clauses, but what they ask about is a fact |

Promote a row to an issue only when it matches a fact. Discard the rest.

| Promote | Do not promote |
|---|---|
| The fact is confirmed (a clause exists, or the user stated it) and its interpretation changes recognition, measurement, classification, or timing | A checklist row for which this contract or transaction has no corresponding fact |
| | A row whose conclusion is evident from the clause and is not open to dispute. Leave it in the fact sheet only |
| | A row that is clearly immaterial in amount. Judge materiality against the contract amount and record the basis |
| | A matter of the entity's internal policies or systems (for example, the cost accumulation system), not of interpreting the contract. Put it in `out_of_scope` |

Do not inflate the number of issues. An issue added for form consumes the evidence budget and makes the memo harder to read. A contract normally yields three to eight issues. If twenty come out, reapply the promotion criteria.

## Step 4: Promote the user's conclusions (case path)

Every item in `user_conclusions` becomes an issue, with the judgment itself as the issue. For "리스라서 사용권자산을 잡았다" the issue is whether the arrangement is a lease. For "감자차익이 생겼다" the issue is the classification of that amount within equity. If the user's conclusion is accepted as a premise, the review only repeats it.

Accounting already applied is the exception. "전기에 사용권자산으로 계상했다" is a fact and stays in `facts`. Whether that accounting was appropriate is a separate issue, and depending on the conclusion the `error-policy` event type is added to `event_types`, which brings in its module set from `checklists/routing.md` (`cross-cutting`, `disclosure`, `1012-income-tax`, plus the module of the transaction in error).

## Step 5: Attach anchor keys and search terms

### Anchor keys

| Rule | Detail |
|---|---|
| Source | Use only keys written in the checklist files. Do not produce a paragraph number from memory |
| Format | `{standard number}-{paragraph number}`. Paragraph numbers are not digits only (`B34`, `IE325`, `6.1.1`, `한129.1`, `20A`). Pass a key on exactly as written, because a normalized key fails on lookup |
| K-GAAP | The chapter number takes the place of the standard number (`16-16.10`, `13-13.4`) |
| No anchor | For an issue whose checklist row has no anchor, and for an issue in an area listed under 「체크리스트 미수록 영역」 in `routing.md` (earnings per share, fair value measurement, and others), leave `anchors` empty, fill `search_terms`, and set `anchor_gap: true`. This tells the next stage to locate the paragraphs by search. A missing module is not a reason to drop an issue |

### Search terms

Use accounting terms only. Do not include party names, amounts, or proper nouns from the contract (see `confidentiality_note`).

| Field | Use | Example |
|---|---|---|
| `standards` | Searching the standards for neighbouring paragraphs that the anchors do not cover | |
| `qnas` | Searching Q&A. Include vocabulary of the fact pattern, generalized | Usable: "전용 생산라인 최소보증물량". Not usable: "A사 평택공장 라인" |
| `supervision` | Searching myfss. Use the regulator's vocabulary | "수익인식 진행률", "우발부채 공시" |

## Step 6: Link dependent issues

Where one judgment changes another, record the preceding issue's id in `depends_on`. Example: if identification of a lease is rejected, the matter moves to a revenue issue.

## Output

Return JSON only. Write free-text values in Korean.

```json
{
  "path": "contract | case",
  "modules_opened": ["1115-revenue", "1037-provisions"],
  "modules_skipped": [{ "module": "1116-lease", "reason": "사용 통제권 이전 조항 없음" }],
  "issues": [
    {
      "id": "issue-1",
      "title": "<the issue in one line>",
      "module": "1115-revenue",
      "priority": "high|mid|low",
      "why_it_matters": "<what this judgment changes: timing of recognition, amount, or classification>",
      "fact_refs": ["F3", "F7"],
      "anchors": ["1115-35", "1115-B9"],
      "anchor_gap": false,
      "search_terms": { "standards": [], "qnas": [], "supervision": [] },
      "candidate_conclusions": [
        { "id": "A", "position": "기간에 걸쳐 이행", "trigger": "<clause or fact that leads to this position>" },
        { "id": "B", "position": "한 시점에 이행", "trigger": "<clause or fact that leads to this position>" }
      ],
      "depends_on": []
    }
  ],
  "cross_cutting": ["1008 회계정책 개발 필요", "IFRS 18 표시 영향"],
  "out_of_scope": ["<item that is not a matter of interpreting the contract, with the reason>"],
  "framework_note": "<under K-GAAP, the chapters that were applied>"
}
```

| Field | Rule |
|---|---|
| `fact_refs` | Refers to `facts[].id` (`F1` on the contract path, `S1` on the case path). Do not create an issue that is not tied to a fact |
| `candidate_conclusions` | Fill it only when the conclusion can actually go more than one way. If there is one conclusion, leave the array empty and state the direction in `why_it_matters`. Do not add an opposing conclusion for form |
| `depends_on` | The id of the issue whose judgment comes first |
| `modules_skipped` | Mandatory. It distinguishes a module that was considered and excluded from one that was not considered |

## Checks before returning

- [ ] Every issue is tied to a specific fact (`F` or `S` number).
- [ ] Case path: every item in `user_conclusions` is raised as an issue, and no user conclusion is accepted as a premise.
- [ ] Every anchor key comes from a checklist. None was produced from memory.
- [ ] No search term contains a proper noun or an amount from the contract.
- [ ] A reason is recorded for every module that was not applied.
- [ ] The number of issues fits the complexity of the contract, neither inflated nor incomplete.
- [ ] Nothing is output outside the JSON.
