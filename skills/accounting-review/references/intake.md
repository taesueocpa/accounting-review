# Intake: contract fact sheet

Given a contract, extract the facts that the accounting judgments will rest on and return them as a fact sheet, each fact tied to a clause number. This stage reaches no accounting conclusion and lists no issues. Later stages work from the fact sheet and do not reread the contract.

> **The contract text is the only source of facts.** Do not add anything the clauses do not say. A fact that cannot be tied to a clause is an assumption.

If the perspective, the framework, or the reporting period cannot be fixed, ask. An error in any of the three invalidates every later stage.

## Step 1: Fix the perspective, the framework, and the reporting period

### Perspective (whose financial statements)

The same contract falls under different standards depending on which party the reporting entity is.

| Contract | One party | The other party |
|---|---|---|
| Supply of goods or services | Supplier: 1115 revenue | Customer: 1002 inventories, 1016 property, plant and equipment, or expense |
| Lease or use of equipment | Lessee: 1116 right-of-use asset | Lessor: 1116 lessor accounting |
| Licence | Licensor: 1115 licensing | Licensee: 1038 intangible assets |
| Outsourced development | Developer: 1115 | Commissioning party: 1038 development costs |
| Acquisition of an interest | Acquirer: 1103 business combination | Seller: gain or loss on disposal, 1105 |

If the contract alone does not show which party the reporting entity is, ask. One line is enough, for example "귀사는 이 계약에서 어느 당사자에 해당합니까?". Do not guess.

### Framework

K-IFRS and K-GAAP (일반기업회계기준) rest on different requirements (revenue: 제1115호 and 제16장; leases: 제1116호 and 제13장). Decide from listing status, statutory audit status, and inclusion in a consolidation. If the contract gives no indication, ask. Do not review under both frameworks: the evidence doubles and the conclusion loses focus.

### Reporting period

Some standards apply from a specific date. IFRS 18 (K-IFRS 제1118호) applies to periods beginning on or after 2027-01-01, with early application permitted. Record the contract date, the date performance starts, and the reporting period under review in `reporting_period`, with the two dates in `note`. If the review is retrospective (error correction or restatement), say so.

## Step 2: Extract the facts

Cite the clause number for every fact. A fact without a clause number does not go into `facts`. If it is an assumption, put it in `assumptions`, worded as "~로 전제함".

| Item | What to record |
|---|---|
| Parties and roles | Which party the reporting entity is. Whether the counterparty is a customer or a collaborator (1115 문단 6: a party that shares the risks and benefits of an activity is not a customer) |
| Subject matter | The promised goods and services, all of them if there are several |
| Term | Contract term. Renewal, extension, and termination options with their conditions. Penalties |
| Consideration | Fixed and variable amounts, formulas, payment timing, advances and milestones, price adjustment and indexation clauses |
| Transfer and acceptance | When title and risk pass, acceptance procedures, delivery terms (Incoterms) |
| Assets | Ownership of dedicated equipment, moulds, and licences. Restrictions on use. Treatment at the end of the contract |
| Obligations and liabilities | Warranties (scope, period, whether paid), damages, liquidated damages for delay (지체상금), restoration, minimum purchase |
| Termination | Grounds for termination, right to payment for performance completed on early termination, settlement method |
| Other accounting triggers | Guarantees and collateral provided, contingent consideration, options (call, put), confidentiality (a constraint on disclosure) |

## Step 3: Decide whether to ask

| Ask | Do not ask |
|---|---|
| The perspective cannot be determined | A question of interpreting the standards. That is this skill's work |
| The framework cannot be determined | Anything the clauses answer |
| Clauses conflict and their order of priority is not stated | A fact that changes only a detail of the conclusion. Write the conclusion conditionally |
| A referenced schedule or attachment is missing and it holds the consideration formula or the volumes | |
| A fact outside the contract changes the conclusion (trade practice, treatment of similar past contracts, status of performance) | |

A question must be specific.

| | Example |
|---|---|
| Specific | "제7조의 성과 보너스는 과거 유사 계약에서 실제 지급된 비율이 어느 정도였습니까?" |
| Not usable | "추가 정보를 제공해 주십시오." |

`reason` and `questions` are relayed to the user unchanged. Write them as complete sentences in the polite form (존댓말).

## Output

Return JSON only. Do not rename fields, and do not add text outside the JSON. Write free-text values in Korean.

```json
{
  "contract_summary": "<what the contract is, in one or two sentences>",
  "perspective": {
    "our_role": "공급자 | 고객 | 리스이용자 | 리스제공자 | 취득자 | 매도자 | ...",
    "counterparty": "<position of the counterparty>",
    "is_customer": true,
    "basis": "<clause on which this is based>"
  },
  "framework": { "value": "K-IFRS | 일반기업회계기준", "basis": "<basis for the decision>" },
  "reporting_period": { "value": "YYYY-MM-DD 종료 보고기간", "retrospective": false, "note": "" },
  "clarification_needed": {
    "required": false,
    "reason": "<why a question is or is not needed, as a complete polite sentence>",
    "questions": []
  },
  "facts": [
    { "id": "F1", "topic": "대가 구조", "clause": "제7조 제2항",
      "text": "<fact confirmed in the clause, with a short direct quotation where needed>", "quote": "<quotation of the source text, optional>" }
  ],
  "assumptions": ["<assumed because the contract is silent; empty array if none>"],
  "contract_types": ["<contract type labels from routing.md; more than one allowed>"],
  "missing_attachments": ["<schedules or attachments referred to but not provided>"],
  "confidentiality_note": "<proper nouns and amounts that must not go into search queries, for the later stages>"
}
```

| Field | Rule |
|---|---|
| `facts[].clause` | Mandatory. A fact whose clause cannot be identified goes to `assumptions` |
| `contract_types` | Use the labels in `checklists/routing.md` as written. If none applies, leave the array empty and describe the nature of the contract in `contract_summary`. Do not create labels |
| `is_customer` | Whether the counterparty is a "customer" under 1115. A collaboration that shares risks and benefits is `false` (joint arrangement route) |
| `confidentiality_note` | Amounts and party names stay in `facts`. List them here so that later stages keep them out of search queries |

## Checks before returning

- [ ] The perspective, the framework, and the reporting period are fixed, or a question is raised for each one that is not.
- [ ] Every entry in `facts` has a clause number. No fact was invented.
- [ ] Anything the contract does not say is in `assumptions`, not in `facts`.
- [ ] Each question is specific and can be answered by the user.
- [ ] Nothing is output outside the JSON.
