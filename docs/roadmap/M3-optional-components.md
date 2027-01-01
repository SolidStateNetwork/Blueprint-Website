# M3 optional component assessment

The four-route pilot covers the starter, not every configuration of the template. Keep the starter email-only. Do not enable an endpoint, external provider or media request to demonstrate a migration.

| Component | Existing behavior under test | Required before replacing the renderer |
| --- | --- | --- |
| Contact | Empty or whitespace-only settings leave email available without a form or map. A configured form uses POST, a honeypot, required privacy acknowledgement and a privacy link. | Exercise both address registers, labels, required fields and action escaping against the pilot. The static server is not a form processor. Use a local test endpoint, not a customer service. |
| Media | The existing renderer defines local image dimensions, priority, alternative text, decorative overlays and video poster behavior; the pilot does not exercise these views. | Add renderer parity tests and compare layout plus reduced-motion behavior before cutover. A poster or hidden video is not a network consent mechanism. Do not use third-party URLs for automatically fetched media. |
| Map | The disclosure starts closed. Only the activation link contains the provider URL. The named frame starts at `about:blank`. | Trace requests before disclosure, after disclosure and after activation with a loopback provider on a separate origin. Check keyboard activation and the actual navigation target: `noopener noreferrer` can open a new context instead of navigating a named frame. Do not infer browser behavior from markup or the abstract state model. |

`src/site_tests.blood` exercises the existing renderer. The CI semantic comparison rejects unexpected optional components and executable scripts on both default outputs. It compares the JSON-LD scripts exactly; other scripts must not appear. Neither check proves that configured components have been ported. Keep the production renderer until those checks and delivery requirements are met.
