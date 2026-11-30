# Intake: case fact sheet

Given the user's description of a transaction or event, extract the facts that the accounting judgments will rest on and return them as a fact sheet. This guide takes the place of [intake.md](intake.md) when there is no contract text. Facts are referenced by the user's statements, not by clause numbers.

> **The user's statements are the facts under review, and a statement can be wrong or incomplete.** Record a statement as a statement, separate what was not said as an assumption, and treat an accounting conclusion the user has already reached as an issue to be tested, not as a fact.

## Step 1: Fix four items

### Perspective (whose financial statements)

Usually the reporting entity is the user's company. If the description concerns both sides of the transaction, ask. In a transaction in equity interests, the seller and the buyer fall under different standards.

### Financial statements: separate or individual, or consolidated

This item is specific to the case path. It rarely matters for a contract review, but for an event it can reverse the conclusion.

| Event | Separate financial statements | Consolidated financial statements |
|---|---|---|
| Partial disposal of an interest in a subsidiary, control retained | Gain or loss on disposal is recognised | Equity transaction. No gain or loss |
| Additional acquisition of an interest in a subsidiary | Added to the cost of the investment | Equity transaction |
| Control obtained in a step acquisition | Costs are aggregated | Gain or loss on remeasuring the previously held interest |
| Dividend from a subsidiary | Dividend income | Eliminated as an intragroup transaction |

If the user asks for both, present the two treatments side by side and label each. If the item cannot be determined, ask. Do not describe the two in one undivided narrative.

### Framework

K-IFRS or K-GAAP (일반기업회계기준). Decide from listing status and statutory audit status, and ask if there is no indication. Do not review under both frameworks.

### Reporting period and transaction date

Record which reporting period the transaction date falls in, whether the event occurred after the end of the reporting period (and whether it is an adjusting event), and whether the review is a retrospective correction of a closed period. In an event review the timing is often the issue.

## Step 2: Record each fact with its source

Number the facts `S1`, `S2`, and so on, and give each a `source`.

| `source` | Meaning | Treatment in later stages |
|---|---|---|
| `진술` | Stated by the user | Used as a basis for conclusions |
| `전제` | Not stated, but assumed as the usual case | The conclusion carries the wording "~를 전제로" |
| `미확인` | Changes the conclusion, and no answer was obtained | Becomes the branch point of a conditional conclusion |

Keep the user's wording. A summary can change the fact: recording "30% 정도 팔았다" as "30% 처분" drops "정도". Put the original wording in `quote`.

### A conclusion stated by the user is not a fact

A description usually mixes facts and conclusions.

| What the user says | Fact | Not a fact (to be tested) |
|---|---|---|
| "리스라서 사용권자산을 잡았는데" | The entity uses the equipment and pays consideration | Whether the arrangement is a lease |
| "감자차익이 생겼는데" | A capital reduction took place, and the par value and the consideration differ | Whether the difference is a gain on capital reduction, and which item of equity it belongs to |
| "손상징후가 있어서" | A particular circumstance arose for the asset | Whether it is an indication of impairment |
| "지배력을 잃어서" | The ownership interest changed from one percentage to another | Whether control was lost |
| "특수관계자 거래라" | Who the counterparty is | Whether the counterparty is a related party |

Put such expressions in `user_conclusions`, not in `facts`, and raise the judgment itself as an issue. If the user's conclusion is accepted as a premise, the review only repeats it.

Accounting that the user has already applied is a fact ("전기에 사용권자산으로 계상했다"). Record it with `source` `진술`. Whether that accounting was appropriate is a separate issue and may lead to the error correction route.

### Do not add what was not stated

The same rule as on the contract path. Do not fill in amounts, ownership percentages, or dates by estimation. Record them as `미확인` and either ask or write the conclusion conditionally.

## Step 3: Fill the six fields

Fill all six fields whatever the type of event. Use the field name as `facts[].topic`. If a field is empty, say so.

| `topic` | What to record | Why it is needed |
|---|---|---|
| `시점` | Transaction date, resolution date, effective date, and their relation to the reporting period | Determines the timing of recognition and the period to which the item belongs |
| `거래상대방` | The counterparty, whether it is a related party, and the ownership relationship before and after the transaction | Determines common control, related party status, and the scope of consolidation |
| `거래대상` | The nature and carrying amount of the subject (asset, equity interest, financial instrument, obligation) | Determines the applicable standard |
| `대가` | The composition of the consideration (cash, shares, assets in kind, contingent consideration, liabilities assumed) | Determines measurement and classification |
| `거래목적` | The business purpose of the transaction | Supports judgments of substance (equity transaction or not, business combination or not) |
| `거래 후 권리·의무` | Rights and obligations that remain after the transaction (options, guarantees, continuing involvement, repurchase agreements) | Determines derecognition, consolidation, and contingent liabilities |

For transactions in equity interests or capital, state the ownership percentage and the state of control before and after the transaction in numbers. Without them the choice among 1103, 1110, and 1028 cannot be made.

## Step 4: Decide whether to ask

More gaps than on the contract path are normal. The number of questions is still limited.

| Rule | Detail |
|---|---|
| Three questions at most | Ask only what would reverse the conclusion. For a fact that changes only a detail, do not ask. Write the conclusion conditionally |
| Test | If the conclusion is the same whichever way the answer goes, do not ask. Record an assumption and proceed |
| The four items in Step 1 come first | If the perspective, the financial statements, the framework, or the reporting period is not fixed, ask about it first. These questions do not count toward the limit of three, because an error in them invalidates the whole review |
| Wording | `reason` and `questions` are relayed to the user unchanged. Write complete sentences in the polite form (존댓말) |

| | Example |
|---|---|
| Specific | "처분 직후 지분율은 몇 %이며, 이사회 구성원 과반수를 지명할 권리는 유지됩니까?" |
| Not usable | "계약서를 제공해 주시겠습니까?" (the case path is the route without a contract) |

## Output

Return JSON only. Do not rename fields, and do not add text outside the JSON. Write free-text values in Korean.

```json
{
  "case_summary": "<what the transaction or event is, in one or two sentences>",
  "perspective": { "our_role": "처분자 | 취득자 | 발행자 | 보유자 | ...", "counterparty": "", "basis": "" },
  "statement_scope": { "value": "별도·개별 | 연결 | 별도 및 연결", "basis": "<basis for the decision>" },
  "framework": { "value": "K-IFRS | 일반기업회계기준", "basis": "" },
  "reporting_period": { "value": "YYYY-MM-DD 종료 보고기간", "event_date": "YYYY-MM-DD 또는 미확인",
    "retrospective": false, "note": "<state it here if the event occurred after the reporting period>" },
  "clarification_needed": { "required": false, "reason": "<complete polite sentence>", "questions": [] },
  "facts": [
    { "id": "S1", "topic": "거래상대방", "source": "진술",
      "text": "<confirmed fact>", "quote": "<the user's wording, optional>" }
  ],
  "user_conclusions": [
    { "text": "<accounting conclusion the user has already reached>", "issue_hint": "<why it must be raised as an issue>" }
  ],
  "assumptions": ["<assumed because it was not stated; empty array if none>"],
  "event_types": ["<event type labels from checklists/routing.md; more than one allowed>"],
  "contract_types": ["<contract type labels if a contract is in the background; empty array if none>"],
  "material_unknowns": ["<changes the conclusion but was not answered; pairs with facts whose source is 미확인>"],
  "confidentiality_note": "<proper nouns and amounts that must not go into search queries>"
}
```

| Field | Rule |
|---|---|
| `facts[].source` | Mandatory. It corresponds to `facts[].clause` on the contract path |
| `event_types` | Use the labels in `routing.md` as written. Do not create labels |
| `contract_types` | Fill it as well when a contract is in the background without its text ("임대차계약을 체결했는데 …"). Both routings then apply together, which is the normal case |
| `user_conclusions` | If it is empty, reread the section on user conclusions in Step 2. A description usually contains at least one |

## Checks before returning

- [ ] The perspective, the financial statements, the framework, and the reporting period are fixed, or a question is raised for each one that is not.
- [ ] Every entry in `facts` has a `source`. No statement was summarized in a way that changes its meaning.
- [ ] No accounting conclusion stated by the user is recorded in `facts` as a fact.
- [ ] No amount, ownership percentage, or date was added that the user did not state.
- [ ] All six fields in Step 3 were attempted, and an empty field is recorded as `미확인`.
- [ ] There are three questions or fewer, and each would reverse the conclusion.
- [ ] Nothing is output outside the JSON.
