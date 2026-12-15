"""Review selected people's two sanitized payroll.run.ledger.read responses on stdin."""

import json
import sys
from decimal import Decimal


def money(value):
    if isinstance(value, bool) or not isinstance(value, (int, Decimal)):
        raise ValueError("지급·공제 금액의 원천을 확인해야 합니다.")
    return Decimal(value)


def selection(snapshot):
    call = snapshot["arguments"]
    source = snapshot["structuredContent"]
    companies = source["companies"]
    if (source["capabilityId"] != "payroll.run.ledger.read"
            or source["dataPolicy"]["truncated"] or len(companies) != 1
            or companies[0]["status"] != "success"):
        raise ValueError("완전하게 조회된 한 회사의 급여대장이 필요합니다.")
    selected = frozenset(call["personIds"])
    data = companies[0]["data"]
    rows = {row["personId"]: row for row in data["rows"]}
    if not selected or not rows.keys() <= selected or len(rows) != len(data["rows"]):
        raise ValueError("선택 사원과 원장 행을 확인해야 합니다.")
    if rows and not data["settlementMetadata"]:
        raise ValueError("급여 원장의 정산 기간을 확인해야 합니다.")
    for settlement in data["settlementMetadata"]:
        if (settlement["yyyymm"], settlement["payTypeId"], settlement["paySeq"],
                settlement["retroactiveSeq"]) != (call["yyyymm"], call["payTypeId"],
                                                  call["paySeq"], call.get("retroSeq", 0)):
            raise ValueError("정산 원천과 조회 조건이 다릅니다.")
    key = (companies[0]["companyId"], call["payTypeId"], call["paySeq"],
           call.get("retroSeq", 0), selected)
    return key, call["yyyymm"], rows, data["hasUnconfirmedResults"]


def review(previous, current):
    first, before_month, before, previous_unconfirmed = selection(previous)
    second, after_month, after, current_unconfirmed = selection(current)
    if first != second or before_month >= after_month:
        raise ValueError("같은 회사·정산 유형·차수·선택 사원의 이전 월과 이후 월을 지정하세요.")
    changes = []
    for person in sorted(first[-1]):
        if person not in before or person not in after:
            changes.append({"personId": person, "status": "원천 확인",
                            "previousRow": person in before, "currentRow": person in after})
            continue
        movements = []
        for group in ("earning", "deduction"):
            old = before[person][group]
            new = after[person][group]
            for item in sorted(old.keys() | new.keys()):
                # 빈 칸의 의미를 0으로 바꾸지 않는다.
                if old.get(item) is None and new.get(item) is None:
                    continue
                if old.get(item) is None or new.get(item) is None:
                    present = "currentAmount" if new.get(item) is not None else "previousAmount"
                    source = new if present == "currentAmount" else old
                    movements.append({"group": group, "itemKey": item, "status": "한쪽 원천만 있음",
                                      present: str(money(source[item]))})
                else:
                    delta = money(new[item]) - money(old[item])
                    if delta:
                        movements.append({"group": group, "itemKey": item, "delta": str(delta)})
        net_change = money(after[person]["fixed"]["netAmount"]) - money(before[person]["fixed"]["netAmount"])
        if movements or net_change:
            changes.append({"personId": person, "netChange": str(net_change), "items": movements})
    return {"companyId": first[0], "previousMonth": before_month, "currentMonth": after_month,
            "selectedCount": len(first[-1]), "previousHasUnconfirmed": previous_unconfirmed,
            "currentHasUnconfirmed": current_unconfirmed, "changes": changes}


if __name__ == "__main__":
    try:
        payload = json.load(sys.stdin, parse_float=Decimal)
        print(json.dumps(review(payload["previous"], payload["current"]), ensure_ascii=False))
    except (ValueError, KeyError, TypeError, ArithmeticError):
        sys.exit("검토할 수 없는 입력입니다. 두 원장의 정산·선택 범위와 지급 근거를 확인하세요.")
