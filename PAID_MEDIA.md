# Paid Media: investment, objectives and adaptive breakdown

The four paid routes (Facebook, Instagram, Meta and TikTok) share
`PaidMediaExplorer` and the pure calculations in `paidMediaHierarchy.js`.
Organic data is not required to display a paid period: each route receives the
dashboard's selected month explicitly.

## Sheet contract

The CSV reader uses headers rather than column positions. `tipo_campaña`,
`tipo_campana` and `Tipo Campaña` normalize to `tipo_campana`. Moving the column
within Proyección does not change its meaning. Current native order is:

`año, mes, fecha, Medio, tipo_campaña, objetivo, plaza, CPR, presupuesto,
Resultados, Alcance, Impresiones, RTR%`.

Keep the same period, platform, objective, campaign type and plaza in Campañas
and Proyección for each planned effort. Each row in Proyección contains that
combination's budget and goal, rather than another copy of the platform total.
Repeated rows represent additive planned allocations: do not paste a total and
its component rows together. Use distinct campaign types for distinct efforts
with the same platform and objective.

`Audiencia conjunta` is an explicit audience without plaza allocation. An empty
plaza remains `Sin plaza especificada`; it does not match every city or silently
become a joint audience. Neither audience is allocated to cities automatically.
Legacy projections without a campaign type retain the AON fallback in existing
report exports. New paid hierarchy identifies missing type separately.

## Display rules

1. Always show platform investment and budget for the selected month.
2. Show only active or planned objectives. Multiple objectives have a selector;
   one objective renders directly. Results from different objectives are never
   combined into a displayed performance metric.
3. Default to grouping by campaign type. Offer the inverse plaza view only when
   both dimensions contain multiple values.
4. Skip dimensions with one member at every branch. Move their labels into
   context instead of repeating the same totals. With a single objective, its
   investment and budget are already shown in the platform header and are not
   repeated in the objective metrics.
5. AON across several plazas opens directly to plaza tags. Several types with a
   single audience open directly to type tags. Tags show one selection in a
   single data panel rather than a vertical list of repeated cards. Campaign
   names remain available in a closed details element inside that panel.
6. Reset selection on grouping changes and grouping to type when changing
   objective or period. Keep source finding documents intact.

## Comparison navigation

Data and chart appear side by side when the actual content width permits it;
on narrow containers and phones they stack. The general view uses the objective
totals in the data panel without another copy above it. Platform investment
remains global.

- Campaign-first: general compares types; selecting AON compares its plazas.
  Selecting a plaza changes the data panel and highlights its bar while keeping
  the other plazas of AON in the comparison.
- Plaza-first: general compares plazas; selecting Nuevo León compares its types.
  Selecting Navidad changes the data panel and highlights it among the other
  types in Nuevo León.
- A leaf with no further split keeps its siblings in the chart. Unary levels
  remain skipped. No graph is forced when only one comparable element exists.
- Result bars pair actual with projection. Investment bars pair spend with
  budget. Fulfillment and cost use a single actual series with their own units.
  The metric selector remains beside the chart and persists when regrouping.
  Changing objective or period resets the metric to results.
- Charts never combine objectives. Missing data remains null; reported zeros
  remain zero. Up to nine categories fit a chart page (six or three in narrower containers); all pages use the same
  scale for the current comparison. Labels, tooltips, tags and breadcrumbs make
  the scope explicit. Clicking a bar selects its category, like the matching tag.
- Cost values retain cents and small unit-cost precision in both panels and
  chart tooltips.

Actual-only efforts and projection-only efforts are both retained. Missing
values display a dash; reported zero remains zero. Costs use aggregate spend /
results, rather than averaging campaign CPRs. The existing reach convention is
per thousand reached, explicitly labeled. A supplied projection CPR is weighted
by projected results and labeled `CPR objetivo · Sheet`; when all projection CPRs
are not supplied, the calculated target uses budget / projected results. A rate
or frequency is shown only with complete actual impression denominators.

## Metric presentation and comparisons

Each metric uses a large actual value, smaller goal beneath it, a soft target
variance badge to the right and optional text-only monthly/yearly comparisons.
Platform investment uses the same component. The redundant `Presupuesto exacto`
label is omitted. Count references and monetary budgets retain exact displayed
precision rather than rounded thousands/whole pesos.

Percentage changes are `(actual / reference - 1) * 100`, retaining the arithmetic
sign. Missing values and nonzero actuals against a zero baseline have no percent
badge. A reported zero against a positive reference is -100%.

- Results/rates: positive is green; deficits up to 5% orange, larger deficits red.
- Investment vs budget: exact is neutral; either underspend or overspend is
  yellow up to 5%, orange up to 15%, then red.
- Cost: higher is yellow up to 5%, orange up to 15%, then red; lower is yellow up
  to 5%, lime up to 15%, then green. Frequency comparisons remain neutral.
- Historical investment changes remain neutral and explicitly say investment,
  rather than implying a comparison of monthly budgets. Other historical changes
  use subtle text/arrow color, without filled badges.

Historical detail is calculated from the previous objective's actual rows with
the same selected type/plaza constraints in either grouping order. No missing
previous month is replaced by a more distant month. Interaction rates are labeled
ETR; other available result/impression rates use RTR. Target rates use projected
impression weights, with identical-rate fallback only if denominators are absent.

## Automated checks

`npm test` includes reordered headers, all four platforms, month isolation,
projection-only and actual-only efforts, both grouping orders, unary levels,
mixed joint/territorial audiences, missing and zero values, weighted costs,
projection matching and server rendering of the production component.

Paid comparisons use grouped vertical columns, full multiline category labels at
13–14px, and a taller plotting region that grows with its panel. Pagination adapts
to the measured plot-container width; all pages preserve the same numeric scale.
