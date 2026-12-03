; Counterexample queries for three algebraic lemmas in NSL-theory.md.
; A correct solver returns unsat for each query over the exact reals.
(set-logic QF_NRA)
(declare-const u Real)
(declare-const v Real)
(declare-const y0 Real)
(declare-const y1 Real)
(declare-const level Real)
(declare-const epsilon Real)
(declare-const actual Real)
(declare-const approximate Real)

; A convex interpolation of values above a level cannot drop below it.
(push)
(assert (and (<= 0 u) (<= u 1) (>= y0 level) (>= y1 level)))
(assert (< (+ (* (- 1 u) y0) (* u y1)) level))
(check-sat)
(pop)

; A nonconstant segment that brackets the level has one crossing.
; u solves the explicit interpolation equation, without dividing in SMT.
(push)
(assert (or (and (< y0 y1) (<= y0 level) (<= level y1))
            (and (< y1 y0) (<= y1 level) (<= level y0))))
(assert (= (* u (- y1 y0)) (- level y0)))
(assert (or (< u 0) (> u 1)
            (distinct (+ (* (- 1 u) y0) (* u y1)) level)))
(check-sat)
(pop)

(push)
(assert (distinct y0 y1))
(assert (= (* u (- y1 y0)) (- level y0)))
(assert (= (* v (- y1 y0)) (- level y0)))
(assert (distinct u v))
(check-sat)
(pop)

; A certified error bound and an adequate margin imply the exact predicate.
(push)
(assert (>= epsilon 0))
(assert (and (<= (- approximate epsilon) actual)
             (<= actual (+ approximate epsilon))))
(assert (>= (- approximate epsilon) level))
(assert (< actual level))
(check-sat)
(pop)
(exit)
