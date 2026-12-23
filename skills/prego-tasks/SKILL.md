---
name: prego-tasks
description: "Report everything waiting for the user in Prego (notifications, approvals, work requests, to-dos) in one numbered list and act on the items they pick; keep the user's own to-dos, send to-dos to colleagues and follow up, and submit, decide, or handle work requests (업무요청). Use for '업무 보고해 줘', '오늘 할 일', '승인할 거 있어?', '적어 둬', '팀원들한테 할 일 보내줘', '누가 아직 안 했어', '비품 신청해줘', '품의 올려줘'."
---

# Prego tasks and work requests

The workflow and interpretation rules for this work are maintained on the Prego
server. Before the first Prego tool call for this work, call `prego_work_guide`
and follow the guide it returns for the rest of the conversation:

- `topic: "task"` for work reports, to-dos, and to-dos sent to colleagues
- `topic: "work-request"` for submitting, deciding, handling, or designing work
  requests that follow a company form and approval

It matches the tools connected right now, so do not work from memory of an
earlier guide.
