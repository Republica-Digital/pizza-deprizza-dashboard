# Competition dashboard

Facebook, Instagram and TikTok share the fixed monthly panorama: two participation
cards plus four current-brand metrics against the previous-quarter benchmark.
The ranking selector only affects the horizontal ranking. Its initial metric is
interactions. Brand bars are orange; peer bars are neutral. Positions preserve
ties, missing values are excluded and actual zero values keep zero-width bars.
Negative community growth uses bars to the left of the zero baseline.

Participation calculations retain the brand-plus-peer monthly denominator. The
quarterly benchmark remains the arithmetic mean of available brand and competitor
records in the previous calendar quarter, with missing values excluded. Partial
quarters are labeled. Missing benchmarks show the current result without a fake
zero comparison. Historical evolution has its own controls and is mounted inside
a closed-by-default disclosure, only once at least two months are available.
The selected historical metric also needs at least two months with numeric data.
The all-profile table is a separate closed-by-default disclosure.

## Community growth source contract

The current Sheet's `crecimiento_pct` column contains **net new followers**, as
confirmed by the user. The parser preserves the count as `nuevos_seguidores_netos`
and derives the normalized growth ratio with:

`opening followers = closing followers - net new followers`

`growth ratio = net new followers / opening followers`

The UI formats this ratio as a percentage, including negative and >100% growth.
It does not rewrite the source Sheet. An explicit `nuevos_seguidores_netos` or
`nuevos_seguidores` column can be used in future. Explicit percent strings such as
`0.10%` remain accepted as already-calculated rates in legacy rows. Numeric values
in the existing source column follow the confirmed net-count contract.
Missing inputs and nonpositive opening communities have no calculated percentage.
Valid net zero with a positive opening community remains 0%.
