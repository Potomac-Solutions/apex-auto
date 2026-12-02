# Vendored code

Copied in, not edited. A fix goes upstream and is re-copied; this file records what was copied and from where.

| What | Where from | Commit |
| --- | --- | --- |
| `src/web/components/{text-field,select-field,action-button,status-badge,alert-banner,empty-state,stat-card}.zb` | github.com/zubra-js/zubra-ui, `components/` | `ba5737ea04d6079914283f94582172b1bdc2447d` |
| `public/zubra-ui-theme.css` | github.com/zubra-js/zubra-ui, `themes/default.css` | `ba5737ea04d6079914283f94582172b1bdc2447d` |

Why copies: Zubra UI has no tagged release.

The Potomac kit is not copied here. It is a dependency (`@potomac-solutions/kit` in package.json, pinned to a commit), so there is one source for it: `store`, `notice`, `reports`, `staff` and `staff/pages` come from the package.

Not taken from the kit, on purpose: `stages` (its steps are a straight line; a call parks and resumes, so its lifecycle is `src/domain/call.js`), `customers` (accounts for shoppers who sign themselves up; ours are records staff keep), `catalog`, `cart`, `checkout`, `reserve`, `tenancy`.

Zubra itself (`@zubra/server`, `@zubra/compiler`, `@zubra/runtime`) comes from npm at an exact version.
