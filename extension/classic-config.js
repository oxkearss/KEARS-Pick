const CLASSIC_SCRIPTS = [
  {
    "id": "pick-classic-0",
    "matches": [
      "https://x.com/*",
      "https://pro.x.com/*"
    ],
    "js": [
      "monitor/src/build-channel.js",
      "monitor/lib/bookmark-timeline-storage.js",
      "monitor/bridge.js",
      "monitor/src/premium/license/tier-logic.js",
      "monitor/src/premium/license/entitlement.js",
      "monitor/src/premium/license/isolated.js"
    ],
    "runAt": "document_start",
    "world": "ISOLATED",
    "persistAcrossSessions": true
  },
  {
    "id": "pick-classic-1",
    "matches": [
      "https://x.com/*",
      "https://pro.x.com/*"
    ],
    "js": [
      "monitor/src/build-channel.js",
      "monitor/lib/x-net-hook.js",
      "monitor/lib/x-client-transaction.js",
      "monitor/lib/grok-reply.js",
      "monitor/lib/long-image-viewer.js",
      "monitor/lib/image-viewer.js",
      "monitor/lib/bookmark-timeline-inject.js",
      "monitor/lib/timeline-ad-prune.js",
      "monitor/src/premium/license/gate.js",
      "monitor/src/premium/content-filter/rules.js",
      "monitor/src/premium/content-filter/filter.js",
      "monitor/src/premium/rate-filter/filter.js",
      "monitor/content.js",
      "monitor/starchart.js",
      "monitor/bookmark-menu.js"
    ],
    "runAt": "document_start",
    "world": "MAIN",
    "persistAcrossSessions": true,
    "css": [
      "monitor/styles.css"
    ]
  }
];
