# Scan output: issue map

Given the results of stage 0 (Intake) and stage 1 (Issue mapping) in `scan` mode, present them in the format the user sees. Both paths use this format. Only the source of the facts and the header lines differ. This stage reaches no accounting conclusion. Its purpose is to let the user decide within two minutes whether to proceed to `memo` mode and what to provide first.

> **Show only paragraphs that were actually fetched, and state no conclusion.** A direction appears only as the factor that determines the conclusion. Conclusions are reached in `memo` mode, after the evidence has been read.

## Step 1: Check whether Intake requires clarification

| `clarification_needed.required` | Action |
|---|---|
| `true` | Output Format A and stop. Do not fetch paragraphs or run searches |
| `false` | Continue with Step 2 |

## Step 2: Confirm the anchor paragraphs

Fetch `issue.anchors` from Issue mapping with `get_paragraph(context=0)`, in parallel.

| Rule | Detail |
|---|---|
| Purpose | The call confirms that the paragraph exists, so `context=0` is enough. Quoting the text belongs to `memo` mode |
| Limit | Confirm three paragraphs per issue at most. The map shows which paragraphs an issue rests on. It is not where evidence is gathered, and `memo` mode fetches the rest. A scan must not exceed 2 to 4 minutes |
| `similar` candidates | A paragraph key sometimes carries a `-N` suffix. If the response returns `similar` candidates, retry once with the candidate key. On success use that key. On failure leave the paragraph as unconfirmed. Do not substitute another paragraph |
| `anchor_gap: true` | Nothing to fetch. Put `-` in the paragraph cell and list the issue under Unconfirmed paragraphs |

## Step 3: Arrange the map

| Result of Step 2 | Action |
|---|---|
| All keys fetched | Use the issues as they are |
| Some keys failed | Remove only the failed keys from the table and note the issue under Unconfirmed paragraphs |
| Every paragraph of an issue failed | Keep the issue with "확인되지 않음" in the paragraph cell. Do not delete it |

## Step 4: Select the Q&A

Collect candidates from three sources only:

1. `related_qnas` in the `get_paragraph` responses, which costs no additional call
2. A Q&A that a checklist names as directly addressing the issue
3. One `search_qnas` call, for the single highest-priority issue. Take only results with `kind: "qna"`. Results with `kind` `tf` or `qc` are meeting summaries, not Q&A

Do not search more widely. A scan is not where evidence is gathered. Read the full text of each selected candidate with `get_qna`. A Q&A that was not read is not listed. If there are no candidates, skip this step.

## Step 5: Output Format B

## Style

Use the same register as the memo: the noun-ending style (개조식) with the vocabulary of KASB Q&A, as defined under Style in `memo-generation.md`. The two outputs of this skill are filed side by side in working papers and must read alike.

- The polite form (존댓말) is used only for the questions and the closing line, because those sentences address the user directly. The header, the scope, the issue table, and the related Q&A end in noun forms.
- Do not use figurative or personifying verbs (`걸린다`, `기운다`, `닫힌다`, `갈린다`) or softened guesses (`~로 보임`).
- Do not state a conclusion. The evidence has not been read at this point, so a conclusion given here is unsupported. Write `~인지에 따라 결정됨`, not `~에 해당함`.

  | Do not write | Write |
  |---|---|
  | 지급청구권이 있느냐에서 갈립니다 | 지급청구권의 존재 여부에 따라 결정됨 |
  | 반품 조항이 없습니다 | 반품 조항이 없음 |
  | 대리인 쪽으로 기웁니다 | 대리인에 해당함을 나타냄 |
  | 그 잣대가 정리되어 있습니다 | 그 판단기준이 제시되어 있음 |

- Do not expose internal process vocabulary. The user is an accountant, not an operator of this pipeline.

  | Internal term | Shown to the user |
  |---|---|
  | Anchor paragraph (앵커 문단) | 적용 문단 |
  | A module was applied | 제1115호를 검토함 |
  | Lookup failure, `anchor_miss` | 확인되지 않음 |
  | Checklist, Intake, JSON, issue id | Not shown |
  | `related_qnas`, `qna_key`, `source` | Not shown. A Q&A is identified by issuing body, document number, and title |

- Relay the questions written by Intake unchanged. They are already complete sentences in the polite form. Write any other closing question as a specific sentence in the polite form that names the clause or statement concerned.

## Format A: clarification required

If `clarification_needed.required` is `true`, do not build the issue map. With the wrong perspective or framework, the issues themselves would be wrong.

```
- **계약 요약:** <contract_summary>
- **확정 사항:** <those of the perspective, the framework, and the reporting period that are fixed>
- **미확정 사항:** <clarification_needed.reason as written>

**검토 착수 전 확인이 필요한 사항**
1. <questions[0]>
2. <questions[1]>
```

On the case path the first line is `- **거래 요약:** <case_summary>`.

When the user answers, combine the answer with the original input and rerun from stage 0. The second round proceeds without further questions.

## Format B: issue map

### Header

Contract path:

```
- **계약 요약:** <contract_summary, one or two sentences>
- **관점:** 귀사 = <our_role> (<clause given in perspective.basis>)
- **회계기준:** <framework.value>
- **보고기간:** <reporting_period.value>
- **전제:** <assumptions; omit this line if there are none>
```

Case path, with one more line for the financial statements:

```
- **거래 요약:** <case_summary, one or two sentences>
- **관점:** 귀사 = <our_role> (<perspective.basis>)
- **재무제표:** <statement_scope.value: 별도·개별, 연결, or 별도 및 연결>
- **회계기준:** <framework.value>
- **보고기간:** <reporting_period.value> (거래일 <event_date>)
- **전제:** <assumptions; omit this line if there are none>
```

The header carries as much weight as the table. If the perspective or the framework is wrong, every row of the table is wrong. On the case path, a table that does not state separate or consolidated statements is read differently by each reader. The header must let the user say that a premise is wrong.

### Scope

```
- **검토한 기준서:** 제1115호 수익 · 제1037호 충당부채 · 제1116호 리스
```

- List only the modules that were applied. Do not output the modules that were not applied (`modules_skipped`). That record stays with Issue mapping and is available to `memo` mode.
- For an area listed under 「체크리스트 미수록 영역」 in `routing.md` (earnings per share, fair value measurement, and others), include the standard among the standards reviewed and leave the paragraph cell empty. The area was reviewed. Only the paragraph was not identified.
- Under K-GAAP (일반기업회계기준), show chapters (제16장 수익, 제13장 리스).
- Convert module names with this table.

| Module | Shown as | Module | Shown as |
|---|---|---|---|
| `1115-revenue` | 제1115호 수익 | `1109-financial-instruments` | 제1109호 금융상품 |
| `1116-lease` | 제1116호 리스 | `1103-business-combination` | 제1103호 사업결합 |
| `1037-provisions` | 제1037호 충당부채·우발부채 | `1110-consolidation` | 제1110호 연결·공동약정 |
| `1036-impairment` | 제1036호 자산손상 | `1002-inventory` | 제1002호 재고자산 |
| `1016-ppe` | 제1016호 유형자산 | `1038-intangibles` | 제1038호 무형자산 |
| `1012-income-tax` | 제1012호 법인세 | `disclosure` | 표시·공시 |
| `cross-cutting` | 공통(회계정책·외화·정부보조금·차입원가 등) | | |

### Issue table

| # | 쟁점 | 근거 조항 | 적용 문단 | 결론 결정 요인 |
|---|---|---|---|---|

| Column | Rule |
|---|---|
| `#` | Renumber in the order of `priority` (high, mid, low). Do not show the issue id |
| `쟁점` | `issue.title`, in one line |
| `근거 조항` | The facts in `fact_refs`, written for a reader. On the contract path give clause numbers (F3 becomes 제7조 제2항). On the case path the column heading is `근거 진술` and the cell gives statement numbers (S2 becomes 진술 S2). Do not show internal ids such as `F3` or `S2` |
| `적용 문단` | Only the keys that were fetched, grouped by standard, as in `제1115호 35·37·B9`. If every key failed, "확인되지 않음" |
| `결론 결정 요인` | If `candidate_conclusions` exists, "A이면 ~, B이면 ~". Otherwise `why_it_matters` in one line. This column does not state a conclusion |

- If `depends_on` is set, append "(쟁점 N의 결론에 따라 달라짐)" to the last column.
- If there are more than eight issues, put the high and mid issues in the table and collect the low issues in one line below it.
- Case path: place the issues that come from the user's own accounting conclusions at the top of the table. The user regards those as settled facts, so that row must be read first.

### Unconfirmed paragraphs (only when present)

```
다음 쟁점은 적용 문단이 확인되지 않아 문단을 표기하지 않음. memo 모드에서 검색으로 근거를 확보하므로 검토 대상에서 제외되지 않음.
- <쟁점 제목>: 기준서가 문단을 특정하지 않는 영역임
- <쟁점 제목>: 기준서 개정으로 문단 번호가 변경된 것으로 파악됨
```

- If there is nothing to report, omit the section entirely. Do not leave an empty section.
- Do not list the key numbers that failed. The user has no action to take on them.

### Related Q&A (only when present)

A Q&A sometimes already addresses an issue that the paragraphs alone do not resolve. The user needs to know this to decide whether to proceed to `memo` mode. Place the Q&A in a block below the table, not in an added column, because most rows would have nothing to show.

```
**관련 회신**

- **<제목>** (<기관> <문서번호>, <연도>): 쟁점 <N>. <이 회신의 성격을 한 줄로>
```

| Rule | Detail |
|---|---|
| Read the full text first | Do not list a Q&A from its title. A title often names the issue directly while the body only restates the paragraphs of the standard |
| State what the Q&A does, in one line | One of three: it gives a conclusion on the issue (쟁점에 대한 결론을 제시함), it only restates the criteria (판단기준만 재확인함), or it was issued under a former standard and serves as reference (구 기준에 따른 회신으로 참고자료에 해당함). This line is the content of the section |
| Pre-2011 Q&A | They belong to the former Korean GAAP (기업회계기준), whose lineage continues in K-GAAP. The line depends on the framework in the header. Under K-IFRS, state that the Q&A rests on the transfer of risks and rewards and is reference material, not evidence. Under K-GAAP, add no such qualification |
| Different facts | A Q&A with different facts may be listed. State the difference first and then what can be drawn from it: "사실관계는 ~에 관한 것이므로 직접 적용되지 않으나, ~의 판단기준을 제시함" |
| Limit | Three at most. Name the issuing body (회계기준원, 금융감독원, 신속처리질의, IFRS 해석위원회) |
| No conclusions | Do not copy the conclusion of the Q&A. `memo` mode reads the source and writes it. This section says only that a Q&A on the issue exists |
| No candidates | Omit the section entirely. Do not bring in a Q&A that only looks similar |

### Closing: questions and next step

```
**추가 확인이 필요한 사항**
1. <specific question, with the clause number>
2. ...

memo 모드로 검토의견서를 작성할까요? 위 사항을 확인해 주시면 그 내용을 반영합니다.
```

- The questions are those in Intake's `questions`, if any, and the facts on which the `trigger` entries of `candidate_conclusions` depend.
- If there are no questions, omit that block and give only the offer of `memo` mode.
- Do not append a disclaimer or a general caution (see Step 5 of SKILL.md). The Unconfirmed paragraphs section and the questions state the limitations specifically.

## Example

> - **계약 요약:** 전용 생산라인에서 부품을 제조·공급하고 최소구매물량과 연동 단가를 정한 3년 공급계약임
> - **관점:** 귀사 = 공급자(제2조 제1항)
> - **회계기준:** K-IFRS
> - **보고기간:** 2026-12-31 종료
>
> - **검토한 기준서:** 제1115호 수익 · 제1037호 충당부채 · 제1116호 리스 · 제1036호 자산손상
>
> | # | 쟁점 | 근거 조항 | 적용 문단 | 결론 결정 요인 |
> |---|---|---|---|---|
> | 1 | 전용 라인의 리스 포함 여부 | 제4조·제9조·제12조 | 제1116호 9·B14·B24 | 대체권은 제한되나(자산 식별 ○) 생산 일정 결정권이 공급자에게 있음(사용 지시권 ✕) |
> | 2 | 수행의무의 이행 시기(기간에 걸쳐 이행 또는 한 시점에 이행) | 제6조·제15조 | 제1115호 35·37·B9 | 대체 용도는 없으며, 집행 가능한 지급청구권의 존재 여부에 따라 결정됨 |
> | 3 | 최소구매 미달 위약금의 변동대가 해당 여부 | 제8조 | 제1115호 50·56 | 유의적인 부분을 되돌리지 않을 가능성이 매우 높은 범위까지만 거래가격에 포함함 |
> | 4 | 라인 원상복구 의무 | 제19조 | 제1037호 14·66 | 현재의무의 발생 시점이 설치 시점인지 종료 통보 시점인지에 따라 결정됨(쟁점 1의 결론에 따라 달라짐) |
>
> **관련 회신**
> - **자체 분양공사에 대한 기업의 지급청구권 보유 여부** (회계기준원 2017-I-KAQ015, 2017): 쟁점 2. 사실관계가 자체분양공사에 관한 것이므로 이 계약에 직접 적용되지 않으나, 집행 가능한 지급청구권의 판단기준을 제시함
>
> **추가 확인이 필요한 사항**
> 1. 제9조의 생산 일정 및 방법에 대한 결정권은 실제 운영상 어느 당사자가 행사합니까? 쟁점 1의 결론이 이에 따라 결정됩니다.
> 2. 제15조의 중도해지 정산은 기수행분의 원가에 적정 이윤을 더한 금액을 보전합니까, 실비만 보전합니까?
> 3. 최소구매 미달 위약금이 과거 유사 계약에서 실제로 청구된 사례가 있습니까?
>
> memo 모드로 검토의견서를 작성할까요? 위 사항을 확인해 주시면 그 내용을 반영합니다.

The example fixes the perspective first, states which standards were reviewed, shows only paragraphs confirmed by a fetch, states what the Q&A does after reading its full text, and gives no conclusion in any cell.

## Checks before returning

- [ ] The header, the scope, the table, and the related Q&A end in noun forms. The polite form appears only in the questions and the closing line.
- [ ] The perspective, the framework, and the reporting period are in the header, in a form the user can correct.
- [ ] Case path: the header states separate or consolidated statements and the transaction date.
- [ ] Case path: the issues that come from the user's accounting conclusions are at the top of the table.
- [ ] Every paragraph number in the table was fetched. No unconfirmed key remains in the table.
- [ ] No failed paragraph was replaced with another paragraph.
- [ ] Every listed Q&A was read in full, not taken from its title.
- [ ] Each Q&A has one line stating what it does (gives a conclusion, restates the criteria, or serves as reference).
- [ ] The date of each older Q&A was checked, and the issuing body is given, not the collection generation.
- [ ] Clauses are shown by clause number, not as `F3`. Issue numbers are not issue ids.
- [ ] No cell states a conclusion. The last column gives the factors that determine the conclusion.
- [ ] No internal process vocabulary is exposed (anchor, module, checklist, lookup failure).
- [ ] The header and the scope are bullet lists, and the standards reviewed are stated.
- [ ] No general disclaimer or caution is appended.
