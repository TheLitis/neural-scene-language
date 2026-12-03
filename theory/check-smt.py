from pathlib import Path

from z3 import Context, Z3_eval_smtlib2_string, get_version_string

obligations = Path(__file__).with_name("interval-kernel.smt2").read_text(encoding="utf-8")
context = Context()
result = Z3_eval_smtlib2_string(context.ref(), obligations)
if result.splitlines() != ["unsat"] * 4:
    raise SystemExit(f"Unexpected SMT result:\n{result}")
print(f"Z3 {get_version_string()}")
print(result, end="")
