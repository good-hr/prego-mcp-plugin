import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";
import assert from "node:assert/strict";
const script = fileURLToPath(new URL("payroll-ledger-review.py", import.meta.url));
const snapshot = (month, amount) => ({
  arguments:{personIds:["one","two"],yyyymm:month,payTypeId:"regular",paySeq:1},
  structuredContent:{capabilityId:"payroll.run.ledger.read",dataPolicy:{truncated:false},companies:[
    {companyId:"co",status:"success",data:{hasUnconfirmedResults:false,settlementMetadata:[{yyyymm:month,payTypeId:"regular",paySeq:1,retroactiveSeq:0}],
      rows:[{personId:"one",fixed:{netAmount:amount},earning:{base:amount},deduction:{}}]}}
  ]}
});
function run(previous,current) {
  return JSON.parse(execFileSync("python3",[script],{input:JSON.stringify({previous,current}),stdio:["pipe","pipe","pipe"]}));
}
test("selected ledger review keeps exact decimals, absent rows and settlement basis",()=>{
  const result=run(snapshot("202610",100.1),snapshot("202611",100.3));
  assert.equal(result.changes[0].netChange,"0.2");
  assert.equal(result.changes[0].items[0].delta,"0.2");
  assert.equal(result.changes[1].previousRow,false);
});
test("incomplete or mixed-scope responses cannot produce a comparison",()=>{
  const before=snapshot("202609",100),after=snapshot("202610",105);
  after.structuredContent.dataPolicy.truncated=true;
  assert.throws(()=>run(before,after));
  after.structuredContent.dataPolicy.truncated=false;
  after.structuredContent.companies[0].companyId="other";
  assert.throws(()=>run(before,after));
});
