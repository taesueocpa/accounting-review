# accounting-review

A Claude Code skill that reviews a contract or a described transaction under K-IFRS or K-GAAP (일반기업회계기준) and writes an accounting review memo (회계검토의견서) in Korean. Standard paragraphs, official Q&A (질의회신), and supervisory material are retrieved at run time from two MCP servers, and every accounting judgment in the memo cites a paragraph number or a document number.

```
> /accounting-review 매출계약서.pdf
> /accounting-review memo 임대차계약.hwp 리스기간이 쟁점입니다
> /accounting-review 종속기업 지분 30%를 처분하였고 대표이사 선임권은 유지됩니다
> /accounting-review memo 전환사채 조기상환 조건을 변경하였습니다. 실질적 조건변경에 해당하는지 검토 바랍니다
```

- Input: a contract file (`.hwp`, `.hwpx`, `.pdf`, `.docx`, `.md`, `.txt`), pasted contract text, or a description of a transaction or event.
- Output: Korean. `scan` returns an issue map in the conversation, and `memo` saves a memo file.
- Evidence: [mykifrs](https://github.com/taesueocpa/mykifrs-mcp) for standards and Q&A (required), [myfss](https://github.com/taesueocpa/myfss-mcp) for supervisory material (optional; without it the memo marks 「감독 관점」 as 미수행). Both use the same eocpa token.
- Language: the skill's instructions are in English. The issue checklists are in Korean because they follow the wording of the Korean standards.

## Design

An accounting judgment depends on the wording of a specific paragraph. A working paper therefore needs the paragraph number and its text, the Q&A that cite the paragraph, and the cases in which the regulator raised the same issue. The skill obtains these by retrieval and does not write them from memory.

| Rule | How it is applied |
|---|---|
| Anchor paragraphs come first | Each checklist holds paragraph keys per issue (`1115-35`, `1116-B34`), and the skill fetches them with `get_paragraph`. Keyword search is supplementary: it depends on the wording of the query and also returns Basis for Conclusions (BC) and Illustrative Examples (IE) paragraphs. |
| Q&A are reached through the paragraph | `get_paragraph` returns the Q&A that cite the paragraph. That list is read before any keyword search. |
| Evidence hierarchy | Standard paragraphs > Application Guidance > Illustrative Examples and Basis for Conclusions > Q&A > supervisory material. IE and BC never support a conclusion alone. |
| The framework decides the status of pre-2011 Q&A | Q&A issued before 2011 belong to the former Korean GAAP (기업회계기준), whose lineage continues in K-GAAP. They are background material in a K-IFRS review and current interpretation in a K-GAAP review. |
| Fixed register for the output | The memo is written in the noun-ending style (개조식) with the vocabulary and connectives of KASB Q&A (`~하는 것이 타당함`, `~에 해당하지 않음`, `문단 68에서는 ~하도록 함`). Colloquial, figurative, and hedging expressions are excluded because the memo goes into working papers as written. |
| Citation check is a gate | `scripts/verify-citations.mjs` looks up every citation in the memo on the mykifrs server and exits with code 1 if a cited paragraph or Q&A does not exist. |
| Contract content stays out of queries | Party names, amounts, and clause text remain in the local context. Search queries contain accounting terms only. |

## Modes and paths

The mode sets the depth of the review.

| | `scan` (default) | `memo` |
|---|---|---|
| Stages | Intake, issue mapping | Intake, issue mapping, evidence retrieval, evidence check, memo |
| Execution | Main context | One subagent per stage |
| Duration | 2 to 4 minutes | 10 minutes or more |
| Output | Issue map, related Q&A, clarifying questions | Memo file |

The path is determined by the source of the facts. It is independent of the mode and follows from the input.

| | Contract path | Case path |
|---|---|---|
| Input | Contract file or pasted contract text | Description of a transaction or event |
| Fact reference | Clause number (`제7조 제2항`) | Statement number (`진술 S3`) |
| Additional item to fix | None | Separate or consolidated financial statements, because the same transaction can be accounted for differently in each |
| Stage guide | `references/intake.md` | `references/case-intake.md` |

- The path is chosen by whether there is source text that can be cited by clause number, not by whether a file was attached. If a contract exists but its text is not available, the review follows the case path and the contract is not requested.
- On the case path, an accounting conclusion stated by the user is not accepted as a fact. A statement that the arrangement is a lease, that a gain on capital reduction arose, or that control was lost is tested as an issue and placed at the top of the issue list. Accepting it as a premise would make the review repeat the user's conclusion.

## Checklist modules

One contract usually involves several modules. Provisions, impairment, and presentation issues arise as often as revenue and lease issues, so the trigger clauses of the conditional modules are checked after the required modules are applied.

| Module | Standards | File |
|---|---|---|
| Revenue | K-IFRS 1115 (IFRS 15) | `1115-revenue.md` |
| Leases | K-IFRS 1116 (IFRS 16) | `1116-lease.md` |
| Provisions and contingencies | K-IFRS 1037 (IAS 37) | `1037-provisions.md` |
| Impairment | K-IFRS 1036 (IAS 36) | `1036-impairment.md` |
| Inventories | K-IFRS 1002 (IAS 2) | `1002-inventory.md` |
| Property, plant and equipment | K-IFRS 1016 (IAS 16) | `1016-ppe.md` |
| Intangible assets | K-IFRS 1038 (IAS 38) | `1038-intangibles.md` |
| Presentation and disclosure | K-IFRS 1115 paragraphs 한129.1 to 한129.5 (Korea-specific disclosures), 1118 (IFRS 18), 1001 (IAS 1) | `disclosure.md` |
| Financial instruments | K-IFRS 1109 (IFRS 9) | `1109-financial-instruments.md` |
| Business combinations | K-IFRS 1103 (IFRS 3) | `1103-business-combination.md` |
| Consolidation, joint arrangements, associates | K-IFRS 1110 (IFRS 10), 1111 (IFRS 11), 1028 (IAS 28) | `1110-consolidation.md` |
| Income taxes | K-IFRS 1012 (IAS 12) | `1012-income-tax.md` |
| Cross-cutting | K-IFRS 1008 (IAS 8), 1021 (IAS 21), 1020 (IAS 20), 1023 (IAS 23), 1105 (IFRS 5), 1102 (IFRS 2) | `cross-cutting.md` |

Routing is defined in `references/checklists/routing.md`.

- Ten contract types (`supply`, `construction`, `lease`, `license`, `development`, `platform`, `ma`, `guarantee`, `ppa`, `service`) and ten event types (`capital`, `equity-change`, `asset-event`, `impairment-event`, `financing`, `fx`, `grant`, `compensation`, `error-policy`, `restructuring`) each map to a set of required and conditional modules.
- When a contract and an event both apply, for example impairment of leased equipment, the union of the two sets is used.
- Areas without a checklist are listed in the same file. They include earnings per share (K-IFRS 1033), fair value measurement (1113), investment property (1040), insurance contracts (1117), and related party disclosures (1024). An issue is not dropped because a module is missing: the paragraphs are located by search, and the memo states the conclusion with the confidence the evidence supports.

## Installation

### Option 1: Claude Code plugin (recommended)

```
/plugin marketplace add taesueocpa/accounting-review
/plugin install accounting-review@accounting-review
```

The installer asks for an eocpa token once and registers both the mykifrs and myfss servers.

### Option 2: manual installation

```bash
git clone https://github.com/taesueocpa/accounting-review.git
cp -r accounting-review/skills/accounting-review ~/.claude/skills/
```

Register the two MCP servers:

```bash
claude mcp add mykifrs --transport http "https://mykifrs.eocpa.kr/mcp?key=<token>"
claude mcp add myfss   --transport http "https://myfss.eocpa.kr/mcp?key=<token>"
```

Tokens are issued at [eocpa.kr/token](https://eocpa.kr/token). One token works for MyDART, MyKIFRS, and MyFSS.

### Optional: contract converter

`.hwp`, `.hwpx`, `.pdf`, and `.docx` contracts are converted to Markdown with kordoc. Install it in the skill's `scripts` directory:

```bash
npm install kordoc
```

Without it, paste the contract text into the conversation.

## Usage

```
/accounting-review [scan|memo] <contract path or description of the transaction>
```

- Without a mode, the skill runs `scan` and then offers to continue with `memo`.
- If the perspective (which party to the contract the reporting entity is), the accounting framework, or the reporting period is undetermined, the skill asks before it starts. An error in any of the three invalidates the whole review. The case path adds a fourth item: separate or consolidated financial statements.
- The issue map lists Q&A that have already addressed an issue. Only Q&A whose full text was read are listed, each with one line stating whether it resolves the issue, only restates the criteria, or was issued under a former standard and serves as reference.
- On the case path, clarifying questions are limited to three and to facts that would change the conclusion. The contract is not requested. If the wording of a specific clause determines the conclusion, the skill asks for that clause only.

## Repository layout

```
accounting-review/
├── .claude-plugin/
│   ├── plugin.json           # plugin manifest: mykifrs and myfss servers, token setting
│   └── marketplace.json
├── .mcp.json                 # token-less server registration, for tool discovery only
└── skills/accounting-review/
    ├── SKILL.md              # orchestrator: modes, paths, pipeline, delivery rules
    ├── references/
    │   ├── intake.md             # stage 0, contract path: fact sheet keyed by clause
    │   ├── case-intake.md        # stage 0, case path: fact sheet keyed by statement
    │   ├── issue-mapping.md      # stage 1: issues and anchor keys
    │   ├── evidence-retrieval.md # stage 2: paragraphs, Q&A, supervisory material
    │   ├── evidence-check.md     # stage 3: strength, conflicts, gaps
    │   ├── memo-generation.md    # stage 4: memo structure and Korean style rules
    │   ├── scan-output.md        # issue map format for scan mode
    │   └── checklists/           # issue checklist per standard (Korean) and routing.md
    └── scripts/
        ├── to-markdown.mjs       # contract file to Markdown
        └── verify-citations.mjs  # citation check; exits 1 if a citation does not exist
```

## Data sources

| Server | Content |
|---|---|
| [mykifrs](https://github.com/taesueocpa/mykifrs-mcp) | Paragraph-level text of K-IFRS, K-GAAP, auditing standards, ICFR (내부회계관리제도) standards, and KSSB standards, and Q&A from KASB, the FSS, the expedited Q&A process (신속처리질의), and the IFRS Interpretations Committee |
| [myfss](https://github.com/taesueocpa/myfss-mcp) | Eleven boards of FSS and FSC accounting and disclosure material from 2010 onward, including supervisory guidance (감독지침), audit review findings (심사·감리 지적사례), and model note disclosures (주석공시 모범사례) |

## License

MIT. Copyright in the standards and the Q&A belongs to the Korea Accounting Standards Board, the IFRS Foundation, and the Financial Supervisory Service. This skill does not redistribute those texts. It quotes what the servers return at run time.
