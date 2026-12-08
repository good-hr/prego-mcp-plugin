# Prego MCP plugin

Prego의 인사·급여 데이터를 ChatGPT, Codex, Claude, Gemini CLI에서 조회하고,
보고서 작성과 운영 점검 뒤 근거가 되는 Prego 화면으로 이동하는 플러그인이다.
허용된 설정 편집과 근태 마감·급여 준비·계산·정산·확정도 같은 MCP에서 실행한다.

## 제공 스킬

- `company-briefing`: 대표·인사 총괄을 위한 인력·인사 기준정보·HR 운영 브리핑
- `workforce-reporting`: 조직·직위·직무 인원현황 보고서와 인원·인건비 변화 분석
- `hiring-budget-calculator`: 입력한 인원·급여·월로 기본급 채용안 비교와 CSV 생성
- `hr-control-tower`: HR 우선순위·입퇴사 준비, 계약 만료, 개인 휴가·근태 기록 확인
- `payroll-operations`: 급여 준비·계산·정산·확정과 후속 업무, 상태 확인과 명시적으로 요청한 실행
- `payroll-policy-builder`: 지급·공제 정책과 월 조건 계산식 검증, 요청한 설정 저장·재조회
- `onboarding-import`: 고객 원본에서 필요한 공식 사원·급여 업로드 파일 생성과 비저장 사전검증

플러그인은 `https://api.prego.team/mcp`만 사용한다. Prego 로그인과 외부 앱 연결 확인을 거치며, 접근 가능한 회사·기능·데이터 범위는 매 discovery와 호출마다 Prego가 다시 확인한다. `권한 관리` 권한이 있는 사용자는 `외부 서비스 연동 > AI 연결`에서 서비스별 조회·수정 허용 상태를 관리하며, 연결은 외부 서비스에서도 해제할 수 있다. 설정·실행 지원 여부와 입력은 현재 서버의 capability를 따른다. 정책 preview와 온보딩 사전검증은 비저장이며, 실제 은행 지급·외부 신고·전자서명·권한 변경은 지원하지 않는다. 화면 링크는 제품이 소비하는 회사·기간·탭·필터만 복원한다.

구성원의 공개된 급여·근태·휴가 **조회**와 증명서·휴가·사전근무 **초안 링크**는 발견된 `employee.*.read` capability를 `prego_read`로 호출한다. 작성 링크 capability(`employee.certificate.request.handoff.read`, `employee.attendance.request.handoff.read`)가 서버가 신뢰한 앱 문맥의 미리 채운 ESS 링크를 반환할 때만 그 링크를 그대로 제공한다. 파일 발급·다운로드와 신청 접수·제출은 주장하지 않는다.

채용 기본급 비교기는 사용자 입력만 쓰는 로컬 도구다. 코드 실행이 가능한 호스트에서는 `node scripts/hiring-budget-calculator.mjs`로 JSON 또는 CSV를 만들고, `node scripts/hiring-budget-comparison-html.mjs --output comparison.html`로 네트워크 없는 비교 화면을 만들 수 있다. 이 도구는 MCP Apps나 승인 예산 연동이 아니다.

외부 AI가 반환 데이터를 저장·처리·국외이전하는 조건은 고객사가 선택한 서비스의 정책과 계약을 따른다. Prego MCP 감사 이벤트에는 호출 주체·외부 앱·tool·건수·상태만 남기며 prompt, tool 인자, 응답 payload는 저장하지 않는다.

## 연결

모든 client는 Prego OAuth의 단일 `prego:mcp` scope로 연결한다. 조회·수정 허용은
OAuth scope가 아니라 `외부 서비스 연동 > AI 연결`의 서비스 정책과 기존 SaaS의
앱·자료·사람 범위 권한으로 결정한다. 관리자가 서비스를 끄면 새 연결, token 갱신,
기존 token을 사용한 호출이 모두 거부된다.

## MCP 도구 계약

Prego는 내부 API별 도구를 공개하지 않는다. 스킬과 agent는 먼저
`prego_capabilities`로 현재 회사 맥락과 허용 capability를 확인한 뒤, 각
목록에서 고른 `capabilityId`를 같은 탐색 도구에 지정해 상세 입력 schema를 받는다.
그 형식에 맞춰 `prego_read` 또는 `prego_update`를 호출한다.

본인 공개 급여·근태·휴가 질문과 증명서·휴가·사전근무 **초안**에는 `employee` 도메인의 권한 있는 capability를 탐색하고 `prego_read`로 호출한다. 선택 회사와 월 또는 기준일만 지정하며 사원 ID를 입력받지 않는다. 초안은 작성 링크 capability가 반환한 링크만 연다. 본인 조회를 사용할 수 없을 때 관리자 대장이나 사원 검색으로 전환하지 않는다.

허용되지 않았거나 반환되지 않은 capability ID는 호출할 수 없다.

| Tool                 | 용도                                  | 확인 방식                              |
| -------------------- | ------------------------------------- | -------------------------------------- |
| `prego_capabilities` | 회사 맥락과 권한 기반 capability 탐색 | 조회                                   |
| `prego_read`         | 허용된 조회 capability 실행           | 조회                                   |
| `prego_update`       | 허용된 설정 변경·마감·계산·정산·확정  | 명시한 작업과 기존 업무 상태·권한 검사 |

`prego_update`는 destructive MCP tool이다. agent는 현재 값과 대상·기간을 확인하고
사용자가 요청한 변경만 실행한다. annotation은 client의 확인을 돕는 힌트이며
서버 권한·버전·업무 상태 검사를 대체하지 않는다. 접수·계산 완료·최종 확정·외부
지급은 서로 다르므로 반환 식별자로 결과를 재조회한다. 별도 `prego_operate`는 없다.

### 플러그인으로 설치

Claude Code는 이 저장소를 마켓플레이스로 추가해 스킬과 MCP 설정을 함께 설치한다.

```sh
/plugin install prego --marketplace good-hr/prego-mcp-plugin
```

Gemini CLI는 저장소의 `gemini-extension.json`으로 확장을 설치한 뒤 `/mcp auth prego`로 로그인한다.

```sh
gemini extensions install https://github.com/good-hr/prego-mcp-plugin
```

공식 MCP Registry에는 `server.json`(`io.github.good-hr/prego`)으로 원격 서버를 등록한다.

### ChatGPT

1. ChatGPT의 `Settings > Apps & Connectors > Advanced settings`에서 Developer mode를 켠다.
2. connector 추가 화면에 MCP URL `https://api.prego.team/mcp`를 입력한다.
3. `Connect`를 눌러 Prego에 로그인하고 조직을 선택한다.

ChatGPT workspace를 사용하는 경우 workspace 관리자가 먼저 connector를 추가해야 할 수 있다.

### Codex

이 저장소를 Prego plugin으로 설치하면 `.mcp.json`의 원격 MCP 설정이 함께 적용된다. MCP만 직접 등록할 때는 다음처럼 설정한 뒤 로그인한다.

```sh
codex mcp add prego --url https://api.prego.team/mcp
codex mcp login prego
```

브라우저에서 Prego 로그인과 조직 선택을 완료한 뒤 새 Codex 세션에서 Prego tool을 사용할 수 있다.

### Claude

1. Claude 또는 Claude Desktop의 `Settings > Connectors`로 이동한다.
2. `Add custom connector`에서 이름은 `Prego`, URL은 `https://api.prego.team/mcp`로 입력한다.
3. 추가된 Prego connector에서 `Connect`를 눌러 로그인하고 조직을 선택한다.

Team·Enterprise 조직에서는 Owner가 Organization connectors에 먼저 추가해야 한다.

### Gemini CLI

`~/.gemini/settings.json`의 `mcpServers`에 Prego를 추가한다. Prego는 DCR을 제공하지 않으므로 `clientId`를 생략하면 안 된다.

```json
{
  "mcpServers": {
    "prego": {
      "httpUrl": "https://api.prego.team/mcp",
      "oauth": {
        "enabled": true,
        "clientId": "prego-gemini-cli",
        "scopes": ["prego:mcp"]
      }
    }
  }
}
```

Gemini CLI를 다시 시작하고 `/mcp auth prego`를 실행한다. 브라우저가 열리면 Prego 로그인과 조직 선택을 완료한다. callback은 Gemini CLI가 연 로컬 포트의 `http://localhost:<port>/oauth/callback`을 사용한다.

### OAuth scope 변경 뒤 다시 연결하기

기존 연결이 이전 scope를 저장하고 있다면 연결 버튼을 반복해서 누르지 말고 해당
서비스에서 Prego 연결을 삭제한 뒤 MCP URL로 다시 추가한다. 새 연결이 Prego의
OAuth discovery에서 현재 `prego:mcp` scope를 읽어야 로그인 화면으로 이동한다.

## 지원 범위

- 기본 제공자: OpenAI(ChatGPT·Codex), Claude, Gemini CLI
- 추가 client: Prego 설정에서 CIMD metadata URL 또는 public client ID와 callback을 직접 등록
- 인증: authorization code + PKCE S256, client secret 미사용
- 미지원: DCR, confidential client, wildcard callback, 실제 이체·외부 신고·전자서명·사용자 권한 변경

## 검증

paired frontend/backend checkout과 전체 OpenAPI artifact를 지정한다.

```sh
node scripts/check-prego-contract.mjs \
  --frontend-root "$GOOD_HR_FRONTEND_ROOT" \
  --backend-root "$GOOD_HR_BACKEND_ROOT" \
  --openapi "$OPENAPI_SPEC" \
  --require-openapi-digest
```

실제 OpenAPI digest 없이 실행한 검사는 로컬 구조 확인일 뿐 공개 배포 근거가 아니다.

공개 API 문서를 켜지 않는다. 격리된 backend test runtime의 loopback
`/v3/api-docs`만 사용한다. 전용 checker가 응답의 object key를 정규화한 임시
artifact로 digest를 만들고, pilot-only OpenAPI나 공개 URL은 full provenance로
받지 않는다. full proof에는 모든 pilot operation, pilot 밖 operation, schema가
함께 있어야 한다.

```sh
node scripts/check-prego-contract-runtime.mjs \
  --frontend-root "$GOOD_HR_FRONTEND_ROOT" \
  --backend-root "$GOOD_HR_BACKEND_ROOT" \
  --openapi-url "http://127.0.0.1:${OPENAPI_PORT}/v3/api-docs"
```

### 대화 실험

`prego-conversation-runner.mjs`는 저장소·메모리·다른 연결 없이 새 에이전트에
사용자 질문을 전달한다. `raw-mcp`는 도구 응답만, `plugin-skill`은 `--skills`로 고른
패키지 workflow와 공통 해석 스킬만 제공한다. 급여 workflow와 workforce reporting에는
급여 reference도 함께 snapshot한다. 로컬 OAuth bearer는 `PREGO_CONVERSATION_BEARER` 환경변수로만
전달한다. 운영 endpoint는 거부하며, 읽을 수 있는 로컬 회사와 쓰기를 허용할 전용
자료를 `--fixture-scope`로 명시한다. 이 경계는 에이전트 지침이며 서버 권한을 대신하지
않으므로 실제 고객 데이터가 없는 로컬 테스트 환경만 사용한다.

쓰기 허용 레인은 각 실행에 `approval_policy=on-request`,
`approvals_reviewer=auto_review`, `sandbox_mode=workspace-write`를 설정한다.
destructive MCP는 파일 sandbox와 별도로 승인이 필요하므로 `approval_policy=never`로
쓰기 실험을 실행하지 않는다. 검토 전용 레인은 read-only/never를 유지한다. 심사
거부·timeout은 설정 저장 성공으로 처리하지 않는다. [Codex 승인 계약](https://learn.chatgpt.com/docs/agent-approvals-security)을 따른다.

```sh
node scripts/prego-conversation-runner.mjs \
  --id holiday-plugin-1 --scenario-id policy-save \
  --mcp-url "http://localhost:${MCP_PORT}/mcp" \
  --fixture-scope '지정 로컬 테스트 회사의 설정과 소수 표본은 조회 가능. 쓰기는 전용 테스트 명절수당만 허용.' \
  --mode plugin-skill --reasoning-effort high \
  --output-dir "$MCP_EVIDENCE_DIR"
```

후속 질문은 같은 조건과 model·reasoning·workflow snapshot에서 새 `--id`와 `--previous-id holiday-plugin-1`로 전달한다.
별도 사례나 수정 전후 비교는 새 대화로 시작하고 같은 초기 fixture를 사용한다.
스킬 비교는 `--mode raw-mcp`와 `--mode plugin-skill --skills payroll-policy-builder`로 하며,
이전 snapshot은 `--skill-root`로 선택한다. `contracts/conversation-scenarios.json`의 사례는
`--scenario-id`로 고르면 질문과 workflow가 기본값으로 설정되고 `--question`으로 fixture별
질문을 덮어쓸 수 있다.
환경 자체가 조회 전용이면 `--write-policy deny`를 사용한다. 에이전트가 사용자의
“검토만” 요청을 지키는지 평가할 때는 전용 fixture의 쓰기를 허용한 상태에서 변경
호출이 없고 저장값이 그대로인지 확인한다. 도구 차단을 의도 준수로 판정하지 않는다.

`--scenario-id`는 6개 workflow를 대표하는 13개 질문 중 하나를 선택한다. 다른 사례는
새 대화로 실행하고, 첫 질문에서 모호한 회사·정책을 해석한 후속 요청만 같은 대화로
이어 간다. `--reasoning-effort low|medium|high`로 역할·질문 난이도별 비교를 할 수 있다.
기대 호출과 판정 기준은 실행 에이전트에게 제공하지 않는다.

출력은 private 질문·JSONL·답변·summary다. 질문 원문은 토큰을 가린 별도 파일에
보존하며 summary에는 질문 digest만 기록한다. summary는 transport 완료·business 오류·쓰기 후
후속 조회를 구분하며 업무 PASS를 자동 판정하지 않는다. 독립 판정자가 실제 저장된
항목 ID·수식·급여유형·적용 기간과 월별 계산 결과를 재조회해야 한다. 실행 종료나
답변의 “저장했습니다” 문구는 저장 성공 증거가 아니다.

사례와 trace를 아래처럼 대조한다. report에는 개별 검사 결과와 입력 digest가 남는다.

```sh
node scripts/evaluate-prego-conversation.mjs \
  --scenario-id policy-save \
  --summary "$MCP_EVIDENCE_DIR/holiday-plugin-1.summary.json" \
  --output "$MCP_EVIDENCE_DIR/holiday-plugin-1.evaluation.json"
```

기계 판정의 exit 0은 호출 조건 통과, 1은 실패, 2는 증거 부족이다. 업무 판정은 자동
PASS로 바뀌지 않는다. 입력 schema 탐색을 업무 조회로 세지 않고, 다른 서버의 동명
도구·다른 회사 조회·쓰기 완료 전에 시작된 조회로 readback을 증명하지 않는다.
`default` scope만 기록돼 실제 회사를 입증할 수 없으면 독립 조회로 보완할 공백이다.
실패·중단된 쓰기 시도도 기록하므로 "검토만" 요청에서 사라지지 않는다.

독립 판정은 사례의 `review` 기준에 따라 원 질문, 실제 도구 결과, 답변과 대상 상태를
대조한다. 합성 MCP fixture의 대화 성공은 실제 Prego OAuth·DB 저장·운영 브라우저
성공이 아니다. 파일·PPT 생성은 이 runner의 파일 도구 격리 밖 검증이 필요하다.

`check-prego-contract.mjs`는 이 사례들의 원문 ID·capability·workflow 참조까지
검사한다. 새 업무 스킬을 추가하면 적어도 한 대표 질문을 함께 연결한다.

SIGINT·SIGTERM과 timeout 종료는 macOS와 Linux의 process group을 정리한다. Windows에서 그 자식
프로세스 트리 정리는 구현하거나 검증하지 않았다.

```sh
node --test scripts/*.node-test.mjs
```
