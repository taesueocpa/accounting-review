---
name: accounting-review
description: Review a contract or a described transaction under K-IFRS or K-GAAP (일반기업회계기준), identify the accounting issues, and write a review memo (회계검토의견서) in Korean that cites standard paragraphs and official Q&A from the mykifrs MCP server and, if connected, supervisory material from myfss. Works from clause numbers with a contract and from the stated facts without one. Use for any transaction-level accounting judgment, such as revenue recognition, leases, licensing and outsourced development, provisions and guarantees, business combinations, capital transactions, changes in ownership and control, asset disposal and impairment, borrowings and convertible bonds, foreign currency, government grants, share-based payment, and error corrections or policy changes. Trigger on "이 계약 회계처리 어떻게 해?", "수익인식 시점 언제야?", "리스로 봐야 하나?", "이 거래 회계처리 어떻게 하지?", "자본으로 봐야 하나 부채로 봐야 하나?", "지배력을 잃은 건가?", "손상징후로 볼 수 있나?", "이거 오류수정이야 추정변경이야?". Not for financial statement analysis, ratio calculation, audit procedure design, or tax filing.
argument-hint: "[scan|memo] <contract path or description of the transaction>"
---

# Accounting review

Given a contract or a description of a transaction or event, identify the accounting issues under K-IFRS or K-GAAP (일반기업회계기준) and produce an issue map (`scan`) or an accounting review memo, 회계검토의견서 (`memo`). Evidence is retrieved from **mykifrs** (paragraph-level K-IFRS and K-GAAP text and official Q&A, required) and **myfss** (FSS and FSC supervisory guidance and audit review findings, optional).

The input is the user's request: the arguments given when the skill is invoked as a command, otherwise the message that triggered the skill.

> **The contract text or the user's statements are the facts under review.** The paragraphs and Q&A retrieved from mykifrs are the source of truth. Do not supply an accounting judgment, a paragraph number, or a Q&A number from memory.

> **Contract content is confidential.** Party names, amounts, and clause text never go into a search query, because the servers log queries. Build queries from accounting terms only and keep contract content in the local context.

`references/` holds one guide per stage. `references/checklists/` holds the issue checklist for each standard (in Korean) and the routing table. Everything shown to the user is written in Korean.

How the files of this skill are read depends on how the skill was delivered.

| Delivery | `references/...` | `scripts/...` |
|---|---|---|
| Installed locally (plugin or skill folder) | Resolve the path to an absolute path under this skill's folder before using it, in particular when passing it to a subagent | Run with `node`, using the absolute path under this skill's folder. `verify-citations.mjs` needs no install. `to-markdown.mjs` needs kordoc (`npm install kordoc` once in `scripts/`) |
| Delivered by an MCP server (Skills over MCP) | Read the resource `skill://accounting-review/references/...` from the server that listed the skill | Not run. Use the fallback named in the step concerned |

## Step 1: Check the MCP servers

Confirm each server with a real call, not by the presence of its tools. A server can be registered without a token (the plugin's `.mcp.json` does this for discovery), so a tool can be listed and still return 401. Use the listing calls below, which carry no contract content, and send them in parallel. Run the check once per review. Do not repeat it after a clarification round.

| Server | Call (default tool name) | If no registration of the server answers |
|---|---|---|
| mykifrs | `list_standards` (`mcp__mykifrs__list_standards`) | Stop. Show the error message as received, point to the token setup (https://eocpa.kr/token; the plugin README, Installation, for a local install), and end. No accounting judgment is formed without the text of the standards. |
| myfss (optional) | `list_tags` (`mcp__myfss__list_tags`) | Continue. This includes the case where no myfss tool is listed at all. Write the supervisory section of the memo (「감독 관점」) as "미수행(감독자료 조회 미연결)". Do not fill it from memory. |

A server can be registered more than once, and the tool prefix differs when it is registered through the plugin or as a connector. If the default call fails, look for the same tool under another prefix and call it once. A registration whose call succeeds satisfies the check, and that registration is used for the rest of the review.

## Step 2: Select the mode and the path

The mode sets the depth of the review.

| Mode | When | What it does |
|---|---|---|
| `scan` (default) | A contract or transaction seen for the first time, where the issue map is needed first | Fact sheet, issue map, confirmation of anchor paragraphs and related Q&A, clarifying questions. Output format in `references/scan-output.md`. 2 to 4 minutes |
| `memo` | The issues are settled, or the user asks for a memo | The full five-stage pipeline. 10 minutes or more |

- If the first word of the input is `scan` or `memo`, use that mode and treat the rest as the input.
- Otherwise, if the request asks for a memo in words (검토의견서, 의견서, memo), use `memo`.
- Otherwise run `scan` and close with the offer "memo 모드로 검토의견서를 작성할까요?".

The path is the source of the facts. It is independent of the mode and follows from the input.

| Input | Path | Stage 0 guide |
|---|---|---|
| Contract file (`.hwp`, `.hwpx`, `.pdf`, `.docx`, `.md`, `.txt`) | contract | `references/intake.md` |
| Contract text pasted into the conversation | contract | `references/intake.md` |
| A contract, transaction, or event described in words | case | `references/case-intake.md` |
| Nothing to review (a general question) | none | Ask what is to be reviewed |

- The test is whether there is source text that can be cited by clause number, not whether a file exists.
- Do not decline a review because there is no contract. If a contract exists but its text is unavailable, use the case path. The user's statements then serve as the fact references. If the wording of one clause decides an issue, ask for that clause only, not the whole contract.
- Convert `.hwp`, `.hwpx`, `.pdf`, and `.docx` files with `scripts/to-markdown.mjs` before reading them. If the script cannot be run (the skill was delivered by an MCP server, or there is no local shell), read the file with the file tools the environment provides. If the text still cannot be obtained, take the "contract cannot be parsed" route under Failure handling.

## Step 3: Run the pipeline

| Stage | Guide | What it does | Returns |
|---|---|---|---|
| 0 Intake | `intake.md` (contract path) or `case-intake.md` (case path) | Fixes the perspective, the framework, and the reporting period (on the case path also separate or consolidated statements). Extracts facts with clause or statement references | Fact sheet (JSON) |
| 1 Issue mapping | `issue-mapping.md` | Classifies contract and event types, applies the checklists, selects issues and anchor keys | Issues (JSON) |
| 2 Evidence retrieval | `evidence-retrieval.md` | `get_paragraph` on the anchors, then `related_qnas`, `get_qna`, and myfss if connected | Evidence (JSON) |
| 3 Evidence check | `evidence-check.md` | Rates strength, conflicts, and gaps. Names the supplementary searches | Check result (JSON) |
| 4 Memo | `memo-generation.md` | Writes the memo | Memo text |

Rules:

1. The orchestrator makes no accounting judgment. It passes each stage's output to the next stage unchanged.
2. If Intake returns `clarification_needed.required = true`, relay the questions as written and stop. Do not start any retrieval. When the user answers, combine the answer with the original input and rerun from stage 0. The second round proceeds to the review without further questions.
3. A supplementary search covers only the items in `supplement_search` from the Evidence check, and runs once at most.
4. `scan` runs stages 0 and 1 only, in the main context and without subagents. After stage 1, fetch the anchor paragraphs with `get_paragraph` to confirm that they exist, read the full text of the related Q&A with `get_qna`, and present the issue map as `references/scan-output.md` specifies. That guide sets how many paragraphs and Q&A to confirm. Leave out keys that do not exist and say so.

In `memo` mode, run each stage in a general-purpose subagent with this prompt:

> Read `<guide location>` and follow it exactly. <task> Return only <output>.
> <inputs>

`<guide location>` is the absolute path of the guide for a local install. When the skill was delivered by an MCP server it is the resource URI `skill://accounting-review/references/<guide>`. Guides and checklists name other files by bare file name. Resolve them as follows and read them the same way: the stage guides (`intake.md`, `case-intake.md`, `issue-mapping.md`, `evidence-retrieval.md`, `evidence-check.md`, `memo-generation.md`, `scan-output.md`) are `references/<name>`. `routing.md` and every checklist module (for example `1115-revenue.md`, `disclosure.md`, `cross-cutting.md`) are `references/checklists/<name>`. `SKILL.md` is at the skill root (`skill://accounting-review/SKILL.md`). If a subagent cannot read the resource, read the guide and the files it refers to in the main context and paste their full text into the prompt in place of the first sentence. If the environment has no subagents, run the stages one after another in the main context and keep each stage's output as its own JSON.

| Stage | Guide | Task | Return only | Inputs |
|---|---|---|---|---|
| 0 Intake, contract path | `intake.md` | Build the fact sheet from the contract below. | the JSON defined under Output | Contract path, or the path of the converted Markdown. If there is no file the subagent can open (pasted text, or a file read in the main context), the contract text in full and verbatim, not summarized |
| 0 Intake, case path | `case-intake.md` | Build the fact sheet from the description below. | the JSON defined under Output | The user's description in full and verbatim, not summarized |
| 1 Issue mapping | `issue-mapping.md` | Derive the issues. | the JSON defined under Output | Intake JSON in full |
| 2 Evidence retrieval | `evidence-retrieval.md` | Retrieve the evidence from mykifrs and, if connected, myfss. | the JSON defined under Output | Issue mapping JSON in full, with `framework` and `confidentiality_note` from the Intake JSON, and the Step 1 result ("myfss: connected" or "myfss: not connected", and the tool prefix that answered for each server) |
| 3 Evidence check | `evidence-check.md` | Assess the evidence. | the JSON defined under Output | Intake JSON, Issue mapping JSON, and Evidence JSON |
| 4 Memo | `memo-generation.md` | Write the review memo. | the memo text to be shown to the user | Intake, Issue mapping, Evidence, and Evidence check JSON (or "생략됨(사유)" for a skipped check), and whether myfss was connected in Step 1 |

## Step 4: Verify citations (memo mode)

Once the Memo stage returns the memo and before delivering it, verify that every citation exists. Where files can be written, save the memo first (file name in Step 5), because the script reads a file. A paragraph number written from memory must not reach the working papers.

Local install with a shell:

```bash
EOCPA_TOKEN=<token> node <skill folder>/scripts/verify-citations.mjs <memo.md>
```

| Exit code | Meaning | Action |
|---|---|---|
| 0 | Every citation exists | Deliver |
| 1 | A cited paragraph or Q&A does not exist, or no citation was found | Do not deliver. Return the failed citations to the Memo stage and have the affected issue rewritten as "근거 미확보". Do not swap in another paragraph |
| 2 | No token, so the script verified nothing | Verify with the mykifrs tools as described below |

If `EOCPA_TOKEN` is not set in the environment, do not ask the user for it. Take the exit code 2 route. The token must not appear in the conversation.

If the script cannot be run (the skill was delivered by an MCP server, or there is no local shell) or it exits with code 2, verify with the connected mykifrs tools instead. Call `get_paragraph` (`unique_key` as in the Evidence JSON, for example `1115-35` or `16-16.10`, `context` 0) for each cited paragraph and `get_qna` (`doc_number`) for each cited Q&A, once per distinct citation. A memo without any citation fails the check, as exit code 1. A call that returns the item counts as exit code 0 for that citation. A paragraph key sometimes carries a `-N` suffix: if `get_paragraph` misses and returns `similar` candidates, retry once with the candidate whose `para_num` equals the cited paragraph number, and count a hit as exit code 0. Any other not-found result, including a `get_qna` miss, counts as exit code 1. Do not swap in a different paragraph or Q&A from `similar`. Supervisory citations (`ntt_id`) are not checked, as in the script. If a call fails for another reason, retry once. If it still fails, deliver and state "인용 검증 미수행" for that citation.

## Step 5: Deliver

Deliver the output of the pipeline (or of `scan`) as produced.

- Do not summarize it, polish it, add a conclusion, or supplement it with accounting knowledge of your own.
- If the result looks wrong or thinly supported, do not correct it. Tell the user.
- Save the `memo` output to a file and report the path, because the memo is a document that will be reopened. If the environment cannot write files, deliver the memo in full in the conversation. Use `<contract name>-회계검토.md` in the contract's folder, or `<short name of the transaction>-회계검토.md` in the working folder on the case path.
- Do not append a disclaimer or a general caution such as "AI가 작성한 참고 자료이며 감사인의 검토를 대체하지 않습니다" or "담당 회계사와 상담하세요". The reader is an accounting professional and the output goes into working papers as written.
- State limitations where they apply. An issue with weak evidence is not stated as settled, a fact that needs an answer goes under 「추가 확인이 필요한 사항」, and an area that could not be retrieved is noted in one line at the end of the issue concerned.

## Review principles

| Principle | Rule |
|---|---|
| Fix the perspective first | The same contract falls under different standards for the supplier and the customer, or the lessee and the lessor. Do not start until the perspective is fixed. |
| Fix one framework | K-IFRS and K-GAAP rest on different requirements (revenue: 제1115호 and 제16장; leases: 제1116호 and 제13장). |
| Case path: fix separate or consolidated statements | The same transaction is often a gain or loss on disposal in the separate statements and an equity transaction in the consolidated statements. Do not start until this is fixed. |
| A conclusion stated by the user is not a fact | "리스라서", "감자차익이 생겨서", and "지배력을 잃어서" are claims to be tested. Accepting them as premises makes the review repeat the user's conclusion. |
| Evidence hierarchy | Standard paragraphs > Application Guidance (B) > Illustrative Examples (IE) > Basis for Conclusions (BC) > Q&A > supervisory material. IE and BC are not part of the standard and never support a conclusion alone. |
| Pre-2011 Q&A | Q&A from the former Korean GAAP (기업회계기준) era is background material in a K-IFRS review and current interpretation in a K-GAAP review. Decide its status only after the framework is fixed. |
| No snippets | Quote only `content_text` returned by `get_paragraph`. Search snippets are not quoted. |
| Cite every accounting judgment | `[K-IFRS 1115 문단 35]`, `[회계기준원 2020-I-KQA014]`, `[금감원 지적사례 ntt_id 12345]` |
| Conditional conclusion with a direction | Do not end with "확인 필요". Give the direction on the current facts and name the clause or fact that would change it. |
| Opposing interpretation | Where one exists, present it alongside. |

## Failure handling

| Symptom | Action |
|---|---|
| mykifrs is not connected | Stop the review and point to the MCP registration (server `https://mykifrs.eocpa.kr/mcp`, token at https://eocpa.kr/token; the plugin README for a local install). Do not answer from memory |
| mykifrs tools are listed but calls fail on every registration (401 or 403, authentication error) | 401: the server is registered without a token. 403: the token was rejected (rotated, revoked, or the validation server was unreachable). Stop, show the error as received, and point to the token setup. Listed tools are not a reason to start |
| myfss is not connected, or its calls fail | Continue and state 「감독 관점」 as "미수행" |
| The contract cannot be parsed | Report the conversion failure and ask for the text to be pasted. Do not guess |
| Case path with insufficient facts | Ask up to three questions under the criteria in `case-intake.md` (Step 4). Do not ask for the contract |
| Case path in an area without a checklist (earnings per share, fair value measurement, and others) | Keep the issue and route it to search with `anchor_gap`. A missing module is not a reason to drop an issue |
| An anchor paragraph cannot be fetched | Mark the issue "근거 미확보". Do not substitute another paragraph |
| A search returns nothing | Generalize the accounting term by one level and retry once. If it still returns nothing, report a gap |

Do not cover a failure with knowledge from memory. Report it as a failure.
