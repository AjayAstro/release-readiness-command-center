import { Repeat2 } from "lucide-react";
import type { TestCaseRow } from "@/db/schema";
import type { TestPriority, TestStatus, TestType } from "@/lib/domain";
import { TEST_TYPE_LABELS } from "@/lib/domain";
import { PriorityTag } from "@/components/ui/status";
import { TestStatusControl } from "./test-status-control";

const STATUS_ORDER: Record<TestStatus, number> = {
  failed: 0,
  blocked: 1,
  not_run: 2,
  passed: 3,
};
const PRIORITY_ORDER: Record<TestPriority, number> = { P0: 0, P1: 1, P2: 2, P3: 3 };

export function TestTable({ tests }: { tests: TestCaseRow[] }) {
  const sorted = [...tests].sort((a, b) => {
    const s =
      STATUS_ORDER[a.status as TestStatus] - STATUS_ORDER[b.status as TestStatus];
    if (s !== 0) return s;
    return (
      PRIORITY_ORDER[a.priority as TestPriority] -
      PRIORITY_ORDER[b.priority as TestPriority]
    );
  });

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-foreground-subtle">
            <th scope="col" className="px-3 py-2 font-medium">
              Priority
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Test case
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Area
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Type
            </th>
            <th scope="col" className="px-3 py-2 text-right font-medium">
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((test) => (
            <tr
              key={test.id}
              className="border-b border-border/60 align-top transition-colors hover:bg-white/[0.02]"
            >
              <td className="px-3 py-3">
                <PriorityTag priority={test.priority as TestPriority} />
              </td>
              <td className="px-3 py-3">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-foreground">{test.title}</span>
                  {test.isRegression && (
                    <span
                      className="inline-flex items-center gap-1 rounded-md bg-info-surface px-1.5 py-0.5 text-[0.65rem] font-medium text-info-soft"
                      title="Regression test"
                    >
                      <Repeat2 className="h-3 w-3" aria-hidden />
                      Reg
                    </span>
                  )}
                </div>
                {test.notes && (
                  <p className="mt-0.5 max-w-md text-xs text-foreground-muted">{test.notes}</p>
                )}
              </td>
              <td className="px-3 py-3 text-foreground-muted">{test.area}</td>
              <td className="px-3 py-3 text-foreground-muted">
                {TEST_TYPE_LABELS[test.type as TestType]}
              </td>
              <td className="px-3 py-3 text-right">
                <TestStatusControl id={test.id} status={test.status as TestStatus} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
