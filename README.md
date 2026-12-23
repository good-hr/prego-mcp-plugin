# Prego MCP plugin

Prego의 인사·급여 데이터를 ChatGPT, Codex, Claude, Gemini CLI에서 조회하고,
보고서 작성과 운영 점검 뒤 근거가 되는 Prego 화면으로 이동하는 플러그인이다.
허용된 설정 편집과 근태 마감·급여 준비·계산·정산·확정도 같은 MCP에서 실행한다.

## 제공 스킬

스킬은 어떤 요청에 쓰는지와 따를 업무 가이드 주제만 담는다. 업무 순서와 해석 기준은 Prego 서버의 `prego_work_guide`가 원본이며, 스킬은 그 주제를 먼저 읽게 한다. 플러그인 없이 커넥터로 연결한 client도 같은 가이드를 받으므로, 업무 흐름을 고칠 때는 서버 가이드만 고친다. 스킬에는 서버가 대신할 수 없는 로컬 스크립트 사용법만 더한다.

- `prego-reports`: 대표·인사 총괄 브리핑, 조직·직위·직무 인원현황 보고서, 인원·인건비 변화 설명, 입력한 인원·급여·월로 기본급 채용안 비교
- `prego-payroll`: 급여 진행·남은 일, 확정 전 대상 검토, 지급·공제 정책 검증과 저장, 중도정산·퇴직금 사례
- `prego-attendance`: 근무제 설정·배정·월 집계·급여 반영, 쉬는 날 추가와 연차 부여
- `prego-appointments`: 조직개편과 여러 사원의 이동·승진·직책 변경을 발령일 하나의 발령안으로 저장·검증하고 시행은 Prego 화면으로 인계
- `prego-onboarding`: 도입 순서와 기초 설정·설정 가져오기, 공식 사원·급여 업로드 파일 생성과 비저장 사전검증
- `prego-tasks`: 알림·승인·업무요청·할 일을 한 번에 업무 보고하고 고른 것을 처리, 내 할 일 기록, 동료에게 할 일 보내기와 확인, 업무요청 내기·결정·처리
- `prego-year-end-tax`: 연말정산 진행 현황과 미제출자, 조건에 맞는 대상자, 사람별 사유를 쓴 보완 요청

플러그인은 Prego MCP(`https://api.prego.team/mcp`)만 사용한다. Prego 로그인과 외부 앱 연결 확인을 거치며, 접근 가능한 회사·기능·데이터 범위는 매 discovery와 호출마다 Prego가 다시 확인한다. `권한 관리` 권한이 있는 사용자는 `외부 서비스 연동 > AI 연결`에서 서비스별 조회·수정 허용 상태를 관리하며, 연결은 외부 서비스에서도 해제할 수 있다. 설정·실행 지원 여부와 입력은 현재 서버의 capability를 따른다. 정책 preview와 온보딩 사전검증은 비저장이며, 실제 은행 지급·외부 신고·전자서명·권한 변경은 지원하지 않는다. 화면 링크는 제품이 소비하는 회사·기간·탭·필터만 복원한다.

구성원의 공개된 급여·근태·휴가 **조회**와 증명서·휴가·사전근무 **초안 링크**는 `employee.*.read` 기능 도구(예: `prego_employee_payslip_read`)로 호출한다. 작성 링크 capability(`employee.certificate-request.link.read`, `employee.attendance-request.link.read`)가 서버가 신뢰한 앱 문맥의 미리 채운 ESS 링크를 반환할 때만 그 링크를 그대로 제공한다. 파일 발급·다운로드와 신청 접수·제출은 주장하지 않는다.

채용 기본급 비교기는 사용자 입력만 쓰는 로컬 도구다. 코드 실행이 가능한 호스트에서는 `node skills/prego-reports/scripts/hiring-budget-calculator.mjs`로 JSON 또는 CSV를 만들고, `node skills/prego-reports/scripts/hiring-budget-comparison-html.mjs --output comparison.html`로 네트워크 없는 비교 화면을 만들 수 있다. 이 도구는 MCP Apps나 승인 예산 연동이 아니다.

외부 AI가 반환 데이터를 저장·처리·국외이전하는 조건은 고객사가 선택한 서비스의 정책과 계약을 따른다. Prego MCP 감사 이벤트에는 호출 주체·외부 앱·tool·건수·상태만 남기며 prompt, tool 인자, 응답 payload는 저장하지 않는다.

## 연결

모든 client는 Prego OAuth의 단일 `prego:mcp` scope로 연결한다. 조회·수정 허용은
OAuth scope가 아니라 `외부 서비스 연동 > AI 연결`의 서비스 정책과 기존 SaaS의
앱·자료·사람 범위 권한으로 결정한다. 관리자가 서비스를 끄면 새 연결, token 갱신,
기존 token을 사용한 호출이 모두 거부된다.

### 쓸 영역만 연결하기

도구 정의는 대화마다 컨텍스트를 차지한다. `https://api.prego.team/mcp`는 모든 영역(약 100개)을
싣고, 주소 끝에 영역을 붙이면 그 영역과 공통 도구만 싣는다. 여러 영역은 쉼표로 잇는다.

| 주소                                       | 싣는 도구                                   |
| ------------------------------------------ | ------------------------------------------- |
| `https://api.prego.team/mcp`               | 전체                                        |
| `https://api.prego.team/mcp/payroll`       | 급여·연말정산                               |
| `https://api.prego.team/mcp/attendance`    | 근태·휴가                                   |
| `https://api.prego.team/mcp/hr`            | 인사(사람·조직·직무·발령·이관·회사 설정)    |
| `https://api.prego.team/mcp/employee`      | 구성원 본인 조회                            |
| `https://api.prego.team/mcp/payroll,attendance` | 급여와 근태                            |

어느 영역이든 가이드·업무 순서 도구, 승인함, 회사·사람·인원 조회는 함께 실린다. 할 일·업무요청·알림 도구는
전체 주소에서만 싣는다. 로그인과 권한은
주소와 상관없이 같다. 아래 client별 설정의 URL을 이 주소로 바꿔 쓰면 된다.

## MCP 도구 계약

Prego는 기능(capability)마다 MCP 도구 하나를 공개한다. 도구 이름은 capability ID 앞에
`prego_`를 붙이고 `.`·`-`를 `_`로 바꾼 것이다(예: `payroll.run.ledger.read` →
`prego_payroll_run_ledger_read`). 도구 목록은 현재 사용자 권한과 AI 연결 정책에 맞춰
걸러지며, 각 도구의 입력 schema에 회사 범위(`scope`)와 기능별 입력이 함께 있다.
회사를 말하지 않은 조회와 변경은 `scope: {"mode": "default"}`로 바로 하고, 다른 회사나 여러 회사를
다룰 때만 `prego_company_context_read`로 회사를 확인한다.

본인 공개 급여·근태·휴가 질문과 증명서·휴가·사전근무 **초안**에는 `prego_employee_`로 시작하는 본인 조회 도구를 호출한다. 선택 회사와 월 또는 기준일만 지정하며 사원 ID를 입력받지 않는다. 초안은 작성 링크 capability가 반환한 링크만 연다. 본인 조회를 사용할 수 없을 때 관리자 대장이나 사원 검색으로 전환하지 않는다.

목록에 없는 도구는 호출할 수 없다.

| 도구                         | 용도                                   | annotation                |
| ---------------------------- | -------------------------------------- | ------------------------- |
| `prego_company_context_read` | 연결 회사와 기본 회사 확인             | readOnly                  |
| `prego_..._read`             | 기능별 조회                            | readOnly                  |
| 그 밖의 `prego_...`          | 기능별 설정 변경·마감·계산·정산 실행   | destructive(생성은 non-destructive) |
| `prego_guide`                | Prego 공식 가이드 읽기                 | readOnly                  |
| `prego_work_guide`           | 도구로 업무를 진행하는 순서 읽기       | readOnly                  |

급여·고용 관련 변경 도구는 Prego 기록만 바꾸며 실제 송금·입출금은 일어나지 않는다.
급여 확정·발령 시행 같은 최종 단계는 MCP에서 실행하지 않고 Prego 화면으로 넘긴다.
변경 도구는 실행 전에 client 확인을 받는 MCP tool이다. agent는 현재 값과 대상·기간을 확인하고
사용자가 요청한 변경만 실행한다. annotation은 client의 확인을 돕는 힌트이며
서버 권한·버전·업무 상태 검사를 대체하지 않는다. 접수·계산 완료·최종 확정·외부
지급은 서로 다르므로 반환 식별자로 결과를 재조회한다. 별도 `prego_operate`는 없다.

### 공식 MCP Registry

`server.json`은 공식 MCP Registry에 원격 서버(`io.github.good-hr/prego`)를 등록하는 파일이다. GitHub Actions의 `Publish to MCP Registry` 워크플로를 수동 실행해 GitHub OIDC로 올린다. `mcp-publisher login github`의 브라우저 인증은 조직 namespace 권한을 읽지 못해 쓰지 않는다. 같은 `version`은 다시 올릴 수 없으므로 바꿀 때마다 올린다.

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

커넥터에는 스킬이 실리지 않는다. 업무 순서는 서버의 `prego_work_guide`가 모든 client에 내려주고, 스킬은 다음 방법으로 따로 설치한다.

- Claude Code: 이 저장소가 플러그인 마켓플레이스다. 아래 명령은 스킬과 MCP 설정을 함께 설치한다.

  ```sh
  /plugin install prego --marketplace good-hr/prego-mcp-plugin
  ```

- Claude·Claude Desktop: [Releases](https://github.com/good-hr/prego-mcp-plugin/releases)의 스킬 ZIP을 `Settings > Capabilities`에서 필요한 것만 올린다.

### 스킬 배포

스킬 원본은 `skills/` 한 곳이다. Codex(`.codex-plugin`)와 Claude Code(`.claude-plugin`)는 같은 폴더를 읽고, 스킬이 쓰는 스크립트는 그 스킬의 `scripts/`에 둔다. 버전은 `.codex-plugin/plugin.json`에만 적는다. Claude Code는 버전 없이 커밋 단위로 갱신한다.

Claude.ai용 ZIP은 버전을 올린 뒤 main에서 `tools/release-skills.sh`로 만들어 GitHub Release에 올린다. `--dry-run`은 `dist/`에 ZIP만 만든다.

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

로컬 도구 테스트:

```sh
node --test skills/*/scripts/*.node-test.mjs
```
