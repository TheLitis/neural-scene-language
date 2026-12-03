# Mathematical Foundations of NSL

Two precise results follow from the motion model and the way scenes store parameters. With access to the dependency graph, the compiler can certify a geometric condition in continuous time. A checker that only samples frames at finitely many times can miss a violation between unknown motion keys. A shared input parameter also lets a single edit change a family of trajectories whose explicit, independent keys would require a linear number of edits.

The proofs use exact arithmetic. The default profile stores numbers as JavaScript `Number`. The [exact profile](NSL-exact.md) uses rational numbers for the supported fragment. Section 5 gives two reproducible differences between these semantics.

## 1. Scene Model

A scene spans $[0,T]$. Each track has finitely many keys with strictly increasing times. It interpolates linearly between keys and holds the nearest key value before the first and after the last key. Once static expressions resolve, tracks and bindings form a directed acyclic dependency graph.

In the verified fragment, dynamic coordinates combine tracks through addition, subtraction, multiplication by a constant, and division by a nonzero constant. Here a constant is a value that does not vary in time within the compiled revision. The bounds of a circle or rectangle are computed in the same fragment, for example $r_A(t)=x_A(t)+w_A(t)$ for a rectangle.

The guarantee covers declared conditions and continuous geometry before clipping and rasterization. For `gap(A,B)`, the checker uses the horizontal difference $l_B-r_A$, where $l$ and $r$ are the left and right bounds. For `covered(A,B)`, the checker requires the four bounds of $A$ to be contained in an opaque rectangle $B$ drawn later. With positive dimensions, this is equivalent to full geometric coverage of a supported circle or rectangle $A$ by $B$.

## 2. Continuous-Time Certificate

**Theorem 1.** Fix a constraint $g(t)\ge d$ on $[a,b]\subseteq[0,T]$, where $g=l_B-r_A$ and $d$ is constant. Let $P$ contain $a,b$ and every key time within $[a,b]$ of every track in the transitive dependencies of $g$. Then the constraint holds throughout the interval if and only if it holds at every point in $P$.

**Proof.** Each source track is affine between consecutive points of $P$. The allowed operations preserve affinity, so $g$ is affine on each segment by induction over the graph. For a segment with endpoints $s<u$ and any $t\in[s,u]$, set $\lambda=(t-s)/(u-s)\in[0,1]$. Then

$$
g(t)-d = (1-\lambda)(g(s)-d)+\lambda(g(u)-d).
$$

If the endpoint values are nonnegative, the right-hand side is nonnegative. Checking all segments proves sufficiency. Necessity follows from $P\subseteq[a,b]$. The case $a=b$ reduces to one point.

For coverage, apply the same argument to the clearance at each of the left, right, top, and bottom bounds. Each difference can depend on different keys. Take their union for a common set of check times. Check the static drawing order separately.

### Limits of Frame Sampling

**Theorem 2.** Suppose a checker knows a partition with $m$ nodes, including its endpoints, and learns the exact values of an arbitrary continuous piecewise-linear function $g$ only by point queries. Among deterministic algorithms that must always decide whether $g(t)\ge d$, the optimal worst-case number of queries is $m$.

**Proof.** Theorem 1 proves sufficiency. For the lower bound, subtract $d$ and run the algorithm on a safe positive constant $c$. The values at the $m$ nodes form an arbitrary vector $x\in\mathbb R^m$. Each point query is a linear form in $x$ because the function interpolates linearly between nodes. If the algorithm terminates on this input after $k<m$ queries, the corresponding linear forms define a matrix $A$ with a nontrivial null space. Choose a nonzero vector $h$ in that null space. Choose its sign so that some $h_i<0$, and choose a scale $\lambda$ large enough that $c+\lambda h_i<0$. The interpolant whose nodal values are $c\mathbf 1+\lambda h$ gives the same answer to every query because $Ah=0$. By induction, the adaptive algorithm makes the same queries and returns the same verdict. One function violates the threshold, contradicting correctness.

If the partition is unknown, finitely many queries on a safe constant input leave an unsampled open interval. Choose three points $r<s<u$ inside it and add a triangular perturbation that vanishes outside $[r,u]$ and puts the value below the threshold at $s$. All observed values and the entire adaptive query sequence are identical on the two inputs. Increasing the frame rate therefore cannot certify the class of functions with unknown nodes. For rational inputs, the null-space argument applies when the nodes and query times are rational.

This model counts only queries to one geometric predicate. Access to equations or keys changes the comparison. Actual NSL runtime also includes building the graph, collecting check times, and evaluating dependent shapes.

### Exact First-Reach Events

On a nonconstant track segment with keys $(t_0,y_0)$ and $(t_1,y_1)$, an intermediate level $c$ is reached exactly once. Substituting into the linear interpolation formula gives

$$
t_*=t_0+(t_1-t_0)\frac{c-y_0}{y_1-y_0}.
$$

Before the first key the value is constant. If it already equals $c$, the first reach is at time $0$. Otherwise, scan the segments from left to right. A touch at a key is detected at that key, and a plateau at the requested level starts at its left endpoint. A level that is neither reached between keys nor attained at a key has no event. These rules operate in continuous time, independent of the export frame times.

## 3. Edit Cost for Independent Keys

**Theorem 3.** For any $n\ge2$, there is a family of $n$ moving shapes for which changing one input cell in NSL changes all $2n$ trajectory values in a flat representation that stores two independent numeric keys per shape.

**Proof.** Take rectangles of unit width and trajectories

$$
x_i(t;p)=4i+v_i t+i p,\qquad t\in[0,1],\quad i=1,\ldots,n,
\quad v_i\in\{1,2\},\quad p\in\{0,1\}.
$$

In NSL, both keys of every track refer to the same cell $p$, for example `anchor.x`. Changing $p$ from 0 to 1 takes one cell edit. In the flat representation, each track stores independent values $x_i(0;p)$ and $x_i(1;p)$. Both change by $i\ne0$ for every shape. This requires exactly $2n$ trajectory cell edits. If the flat representation also stores the `anchor` shape, count any change to its geometry separately.

The family satisfies a continuous minimum-gap constraint of one unit. The gap between neighbors is $3+(v_{i+1}-v_i)t+p\ge2$ for $p\in\{0,1\}$. An edit to $p=-3$ produces a gap of zero at $t=0$. The compiler can reject the edit before rendering.

The unit of cost here is an edit to an addressed storage cell. For the fixed transition, `set anchor.x = 1` has constant length and changes one source cell. This count establishes a result about storage edits. Claims about tokens, runtime, or compressed size require a separate measurement model. Updating all materialized trajectories still requires work in NSL. A different storage model applies to representations with references, shared formulas, CSS variables, or batch-update programs.

## 4. Invariant Across Accepted Edits

Let $p$ be the source values of the current revision, $G$ its dependency graph, and $C$ its set of constraints. Assume that verification is sound, so every accepted candidate satisfies all conditions in $C$. If the initial revision passes verification and an edit changes state only after validation, every observable accepted revision satisfies $C$.

The proof is by induction over the sequence of edits. When a candidate $(G,p')$ is accepted, soundness ensures that it satisfies the constraints. When it is rejected, the observable state stays at the last accepted revision. In NSL, `set` replaces literals, builds and checks the candidate graph, then publishes it and increments the revision number on success. Verification concerns the submitted edit and its declared constraints. Other valid revisions of the scene may exist.

## 5. Exact Model and Floating-Point Implementation

The exact certificate applies to the ideal real-number semantics. In the default profile, arithmetic, computed times, and comparisons use binary64, and the geometric tolerance is $10^{-6}$. The tolerance sets the comparison threshold for computed values. A bound on numerical error requires a separate analysis.

The following reproducible example uses ordinary visible coordinates.

```nsl
nsl 0.1
scene 50 20 duration 1 fps 20 bg #FFFFFF
rect left x=10 y=2 w=10 h=10 fill=#333333
rect right y=2 w=10 h=10 fill=#666666
let base = 10000000000000000
bind right.x = 22 - ((base + 1) - base)
require gap(left,right) >= 2 from 0 to 1
```

In exact arithmetic, `right.x = 21`, the gap is 1, and the condition fails. In binary64, representable values near $10^{16}$ are spaced two units apart. The expression `base + 1` rounds to `base`, so the compiler obtains `right.x = 22` and accepts the scene. In a separate scene, the computed gap at $t=0.059$ seconds fails even with the current tolerance, despite being 2 at both ends of the checked segment. The exact trajectory is constant. Here rounding during interpolation is amplified by a multiplier in the binding. The [witness script](theory/witnesses.mjs) verifies both examples.

The exact profile stores decimal literals as rational numbers and verifies the supported rational fragment, including `crossing` times. The renderer receives rounded coordinates. Guarantees about rasterized images require a separate error model. A possible future extension would instead compute certified error bounds. If $|g(t_i)-\widehat g_i|\le\varepsilon_i$ holds at the true node $t_i$, the inequality $\widehat g_i-\varepsilon_i\ge d$ certifies the exact constraint at that node. If the bound leaves the sign ambiguous, higher precision or a refusal to certify is required. The total error must account for the computation of the node times as well.

## 6. Scope of the Comparison

The theorems characterize finite frame sampling without access to the motion structure and flat storage of independent keys. JavaScript with the same formulas, keys, and verification graph can attain the same guarantees and the same edit cost in source cells. A program can evaluate NSL frame semantics and emit the same frozen geometry as SVG. The comparison concerns continuous verification and source edits under the stated assumptions. Renderable frames, a model's success rate, and artistic preference are separate questions.

The same argument bounds relative program size when the baseline has general-purpose JavaScript. Write an interpreter once for a fixed version of NSL. For each program $s$, pass it as a string to that fixed interpreter call. With a linear string encoding, the combined program uses $O(|s|)$ bytes, even when the interpreter is included as a constant-size part. The shortest valid JavaScript solution therefore has a linear-size upper bound for any such NSL program. Training and program generation costs for a particular model can still differ.

The practical hypothesis is that exposing formally verified operations through a small language allows a model to complete more difficult edit sequences under the same budget. Test that hypothesis separately against comparable programmatic systems, with matched rules, assets, and access to feedback.

## Reproduction

The written proofs cover all family sizes and valid partitions. The [SMT check](theory/interval-kernel.smt2) examines algebraic steps for interpolation, crossing, and error margins over exact reals. It poses four searches for counterexamples. [QF_NRA logic](https://smt-lib.org/logics-all.shtml#QF_NRA) · [Z3 solver](https://microsoft.github.io/z3guide/docs/strategies/summary/#tactic-qfnra-nlsat)

```sh
z3 -smt2 theory/interval-kernel.smt2
node theory/witnesses.mjs
```

A separate `uv` environment was used for Z3 on Windows.

```sh
uv run --python 3.12 --with z3-solver==4.16.0.0 python theory/check-smt.py
```

Expect four `unsat` results and examples with 2, 16, and 128 shapes that verify the number of changed keys. The numerical witnesses exercise the current compiler implementation. The SMT queries check the algebra of the stated model.
