# Evidence retrieval

Given the issues from Issue mapping, with `framework` and `confidentiality_note` from Intake, retrieve for each issue the source text that the memo will quote. The output is the full text of paragraphs and documents, not summaries and not lists of search hits. The only purpose of this stage is to let the memo quote at paragraph level.

> **A snippet is not evidence.** `snippet` from `search_standards` and `search_qnas` and `summary` from `search_documents` only locate a source. Quote `content_text` from `get_paragraph`, `full_content` from `get_qna`, and `body` from `get_document`.

## Tools

mykifrs (standards and Q&A):

| Purpose | Tool | Parameters |
|---|---|---|
| Paragraph text with neighbouring paragraphs and related Q&A | `get_paragraph` | `unique_key`, `context` (default 2) |
| Paragraph search | `search_standards` | `query`, `category?`, `std_num?`, `limit?` |
| Q&A search | `search_qnas` | `query`, `limit?` |
| Full text of a Q&A | `get_qna` | `doc_number` or `qna_key` |
| Standards in the corpus | `list_standards` | `category?` |

myfss (supervisory material, optional):

| Purpose | Tool | Parameters |
|---|---|---|
| Document search | `search_documents` | `query`, `board?`, `topics?`, `date_from/to?` |
| Document body | `get_document` | `ntt_id`, `offset_chars?` |
| Filter vocabulary | `list_tags` | A value that is not in the vocabulary returns no results |

## Step 1: Fetch the anchor paragraphs

Call `get_paragraph` with `context=2` for every key in `issue.anchors`. A key can carry a `-N` suffix: if a miss returns `similar` candidates, retry once with the candidate whose `para_num` equals the paragraph number asked for. Record a key that still fails in `anchor_misses`. Never substitute another paragraph for it.

The anchors are the primary route because the keys in the checklists were confirmed to exist and point at the requirement paragraphs. A keyword search depends on the wording of the query and also returns Basis for Conclusions (BC) and Illustrative Examples (IE) paragraphs.

## Step 2: Fetch the related Q&A

Call `get_qna` for the `related_qnas` in each Step 1 response. This is the primary route to Q&A: each paragraph carries the list of Q&A that cite it, which is more precise than a keyword search and misses less.

## Step 3: Search for supplementary paragraphs

Run `search_standards` only when `anchor_gap` is true or the anchors are not sufficient. Use only hits with `kind: "paragraph"`: other kinds carry a `material_key`, not a `unique_key`, and are not paragraphs. Passing `std_num`, or `category` (`kgaap` for 일반기업회계기준), returns paragraphs only. Call `get_paragraph` again with the `unique_key` of each hit before using it.

## Step 4: Search for supplementary Q&A

Run `search_qnas` with `issue.search_terms.qnas`. Use only results with `kind: "qna"` and read each with `get_qna`. Results with `kind` `tf` or `qc` are meeting summaries keyed by `material_key`, not Q&A. Do not pass them to `get_qna` and do not cite them as Q&A.

## Step 5: Retrieve supervisory material

If myfss is not connected (stated in the inputs, or `search_documents` is not listed or fails with an authentication error), skip this step. Do not retry. Record one entry in `gaps`: "감독자료 미수행(myfss 미연결)". Do not record a per-issue supervision gap, and set `supervision` to 0 in `by_issue`.

Run `search_documents` with `issue.search_terms.supervision`, then `get_document`.

| Rule | Detail |
|---|---|
| `board` | The parameter takes an English key and the response shows a Korean label. Do not feed a response value back as a parameter. Useful keys: `sanction_case` (심사·감리 지적사례), `guidance` (감독지침), `modelnotes` (주석공시 모범사례), `icfr`, `extaudit` |
| `topics` | Exact match, so use a value from `list_tags` as written. Most accounting issues are grouped under the single topic `"회계기준·K-IFRS"`, so `query` is the more precise filter |
| Quotation | Quote `body` from `get_document`. `summary` and `snippet` are for locating a document |
| Unparsed attachments | An attachment with `parsed: false` is not in `body`. If `body` is "(본문 없음)", record that the document has no retrievable text and do not quote it. If `truncated` is true, continue with `offset_chars` before quoting |

## Step 6: Map the evidence to the issues

Map every item of evidence to an `issue_id`. Discard evidence that cannot be mapped.

Across all steps:

- Make independent calls (different issues, different tools) in parallel.
- If a search returns nothing, generalize the term by one level and retry once. If it still returns nothing, record it in `gaps` and proceed.

## Evidence hierarchy

| Rank | Source | Use |
|---|---|---|
| 1 | Standard paragraphs | Direct basis for a conclusion |
| 2 | Application Guidance (B paragraphs) | How the standard is applied. Quote together with the standard paragraph |
| 3 | Illustrative Examples (IE) and Basis for Conclusions (BC) | Never the sole basis for a conclusion. They are not part of the standard. Adopt them with `tier: "support"` only to reinforce a reading of the standard |
| 4 | Q&A | Weight by issuing body: KASB (회계기준원) ≥ FSS (금융감독원) > expedited Q&A (신속처리질의) > IFRS Interpretations Committee agenda decisions. Read the body from the `org` field |
| 5 | Supervisory material | Review findings and supervisory guidance. Evidence of what the regulator examines, not an interpretation of the standard |

## Q&A rules

| Rule | Detail |
|---|---|
| Issuing body | `org` is the issuing body. `source` ("v2" or "legacy") is the generation of the collection, not a body |
| Duplicate document numbers | A document number is not unique. If the same number exists in both generations, `get_qna` returns two rows. Do not answer from the first row only. Fix the row to be cited with `qna_key` ("{source}:{id}") |
| Q&A without a number | Summaries of earlier IFRS Interpretations Committee discussions have no number and are retrieved by `qna_key` only |
| Pre-2011 Q&A | Their status depends on the framework. See the table below |

Q&A issued from 2000 to 2011 belong to the former Korean GAAP (기업회계기준), whose lineage continues in K-GAAP (일반기업회계기준). The same Q&A therefore has a different status under each framework.

| Framework fixed at Intake | Status of pre-2011 Q&A |
|---|---|
| K-IFRS | `tier: "background"`. Its reasoning rests on the transfer of risks and rewards, so it is not direct evidence under the control model. Record this in `caveat`. (제1115호 is effective from 2018-01-01 and 제1116호 from 2019-01-01.) |
| K-GAAP | `tier: "primary"`. It is current interpretation under that framework. Do not downgrade it |

Do not downgrade pre-2011 Q&A before the framework is fixed. Doing so discards primary evidence in a K-GAAP review.

## K-GAAP reviews

If `framework` is 일반기업회계기준, the chapter number takes the place of the standard number (`16-16.10`). Do not mix in K-IFRS paragraphs as evidence, because the requirements differ.

On this route the pre-2011 Q&A are primary evidence. The chapter paragraphs carry them in `related_qnas`. For example, `16-실16.19` (principal or agent) carries many Q&A of the GKQA series, and `16-16.10` (sale of goods) carries GKQA01-037 and others. Start from the `related_qnas` of the chapter paragraphs returned by `get_paragraph`, which is more precise than a separate search.

## Output

Return JSON only.

```json
{
  "summary": {
    "by_issue": { "issue-1": { "standards": 3, "qnas": 2, "supervision": 1, "status": "충분|보충필요|공백" } },
    "anchor_misses": [{ "key": "1115-999", "issue_id": "issue-1", "note": "조회 실패, 다른 문단으로 대체하지 않음" }],
    "gaps": ["issue-2 감독자료 0건(용어 일반화 후 재검색에서도 없음)"],
    "excluded": ["<search result not adopted, with the reason>"]
  },
  "evidence": [
    {
      "id": "std-1115-35",
      "type": "standard | qna | supervision",
      "tier": "primary | support | background",
      "issue_ids": ["issue-1"],
      "citation": "K-IFRS 1115 문단 35",
      "unique_key": "1115-35",
      "qna_key": null,
      "org": null,
      "date": null,
      "why_relevant": "<why this issue needs this evidence, in one sentence>",
      "text": "<content_text from get_paragraph, or an excerpt of full_content from get_qna or of body from get_document>",
      "context_note": "<conditions or exceptions found in the neighbouring paragraphs, if any>",
      "caveat": "<points of caution, such as a difference in facts or a Q&A from the era of a former standard>"
    }
  ]
}
```

| Field | Rule |
|---|---|
| `text` | Source text taken from an actual retrieval result. Do not summarize or rewrite it |
| `tier` | Standard paragraphs, Application Guidance, and current Q&A are `primary`. IE and BC are `support`. Under K-IFRS, legacy Q&A that predates the effective date of the applicable standard is `background` |
| `issue_ids` | At least one per item of evidence. Do not return evidence that cannot be mapped |
| `citation` | The string that goes into the memo as written. For Q&A give `org` and the number together ("회계기준원 2020-I-KQA014"). For supervisory material give the title and `ntt_id` |
| `anchor_misses` | Keep the field even when it is empty |

## Checks before returning

- [ ] Every anchor key was fetched. No failed key was replaced with another paragraph.
- [ ] Every `text` is a retrieved source text. No snippet is quoted.
- [ ] `related_qnas` was read before any Q&A search.
- [ ] No IE or BC paragraph is marked `primary`.
- [ ] The status of pre-2011 Q&A follows the applicable framework. They are `background` only on the K-IFRS route.
- [ ] K-GAAP route: the `related_qnas` of the chapter paragraphs were read first.
- [ ] No search term contains a proper noun or an amount from the contract.
- [ ] Nothing is output outside the JSON.
