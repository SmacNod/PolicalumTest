# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ux-accessibility.spec.ts >> desktop >> dia: no critical serious accessibility violations
- Location: e2e\ux-accessibility.spec.ts:23:7

# Error details

```
Error: /catalogo/mock-alv-06 dia desktop

expect(received).toEqual(expected) // deep equality

- Expected  -   1
+ Received  + 163

- Array []
+ Array [
+   Object {
+     "description": "Ensure the contrast between foreground and background colors meets WCAG 2 AA minimum contrast ratio thresholds",
+     "help": "Elements must meet minimum color contrast ratio thresholds",
+     "helpUrl": "https://dequeuniversity.com/rules/axe/4.14/color-contrast?application=playwright",
+     "id": "color-contrast",
+     "impact": "serious",
+     "nodes": Array [
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f2f5f5",
+               "contrastRatio": 4.28,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#607785",
+               "fontSize": "8.3pt (11px)",
+               "fontWeight": "normal",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.28 (foreground color: #607785, background color: #f2f5f5, font size: 8.3pt (11px), font weight: normal). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<body>",
+                 "target": Array [
+                   "body",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.28 (foreground color: #607785, background color: #f2f5f5, font size: 8.3pt (11px), font weight: normal). Expected contrast ratio of 4.5:1",
+         "html": "<dt _ngcontent-ng-c1127506686=\"\">Categoría</dt>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "div:nth-child(1) > dt",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f2f5f5",
+               "contrastRatio": 4.28,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#607785",
+               "fontSize": "8.3pt (11px)",
+               "fontWeight": "normal",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.28 (foreground color: #607785, background color: #f2f5f5, font size: 8.3pt (11px), font weight: normal). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<body>",
+                 "target": Array [
+                   "body",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.28 (foreground color: #607785, background color: #f2f5f5, font size: 8.3pt (11px), font weight: normal). Expected contrast ratio of 4.5:1",
+         "html": "<dt _ngcontent-ng-c1127506686=\"\">Código SKU</dt>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "div:nth-child(2) > dt",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f2f5f5",
+               "contrastRatio": 4.28,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#607785",
+               "fontSize": "8.3pt (11px)",
+               "fontWeight": "normal",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.28 (foreground color: #607785, background color: #f2f5f5, font size: 8.3pt (11px), font weight: normal). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<body>",
+                 "target": Array [
+                   "body",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.28 (foreground color: #607785, background color: #f2f5f5, font size: 8.3pt (11px), font weight: normal). Expected contrast ratio of 4.5:1",
+         "html": "<dt _ngcontent-ng-c1127506686=\"\">Unidad</dt>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "div:nth-child(3) > dt",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f2f5f5",
+               "contrastRatio": 4.28,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#607785",
+               "fontSize": "8.3pt (11px)",
+               "fontWeight": "normal",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.28 (foreground color: #607785, background color: #f2f5f5, font size: 8.3pt (11px), font weight: normal). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<body>",
+                 "target": Array [
+                   "body",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.28 (foreground color: #607785, background color: #f2f5f5, font size: 8.3pt (11px), font weight: normal). Expected contrast ratio of 4.5:1",
+         "html": "<dt _ngcontent-ng-c1127506686=\"\">Cortes</dt>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "div:nth-child(4) > dt",
+         ],
+       },
+     ],
+     "tags": Array [
+       "cat.color",
+       "wcag2aa",
+       "wcag143",
+       "TTv5",
+       "TT13.c",
+       "EN-301-549",
+       "EN-9.1.4.3",
+       "ACT",
+       "RGAAv4",
+       "RGAA-3.2.1",
+     ],
+   },
+ ]
```

```
Error: /privacidad dia desktop

expect(received).toEqual(expected) // deep equality

- Expected  -   1
+ Received  + 443

- Array []
+ Array [
+   Object {
+     "description": "Ensure the contrast between foreground and background colors meets WCAG 2 AA minimum contrast ratio thresholds",
+     "help": "Elements must meet minimum color contrast ratio thresholds",
+     "helpUrl": "https://dequeuniversity.com/rules/axe/4.14/color-contrast?application=playwright",
+     "id": "color-contrast",
+     "impact": "serious",
+     "nodes": Array [
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "6.8pt (9px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">01</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "nav[aria-label=\"Secciones del documento\"] > button:nth-child(1) > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "6.8pt (9px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">02</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "nav[aria-label=\"Secciones del documento\"] > button:nth-child(2) > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "6.8pt (9px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">03</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "button:nth-child(3) > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "6.8pt (9px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">04</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "button:nth-child(4) > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "6.8pt (9px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">05</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "button:nth-child(5) > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.34,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#607885",
+               "fontSize": "8.3pt (11px)",
+               "fontWeight": "normal",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.34 (foreground color: #607885, background color: #f4f8fa, font size: 8.3pt (11px), font weight: normal). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.34 (foreground color: #607885, background color: #f4f8fa, font size: 8.3pt (11px), font weight: normal). Expected contrast ratio of 4.5:1",
+         "html": "<p _ngcontent-ng-c520655763=\"\">Este contenido se publica desde el CMS del ERP. Si está vacío, se muestra un borrador orientativo.</p>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "aside > p",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.4,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#5f7785",
+               "fontSize": "6.8pt (9px)",
+               "fontWeight": "normal",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.4 (foreground color: #5f7785, background color: #f4f8fa, font size: 6.8pt (9px), font weight: normal). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.4 (foreground color: #5f7785, background color: #f4f8fa, font size: 6.8pt (9px), font weight: normal). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">Borrador provisional</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           ".legal-status > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "7.5pt (10px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">01</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "#legal-section-0 > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "7.5pt (10px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">02</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "#legal-section-1 > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "7.5pt (10px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">03</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "#legal-section-2 > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "7.5pt (10px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">04</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "#legal-section-3 > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "7.5pt (10px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">05</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "#legal-section-4 > span",
+         ],
+       },
+     ],
+     "tags": Array [
+       "cat.color",
+       "wcag2aa",
+       "wcag143",
+       "TTv5",
+       "TT13.c",
+       "EN-301-549",
+       "EN-9.1.4.3",
+       "ACT",
+       "RGAAv4",
+       "RGAA-3.2.1",
+     ],
+   },
+ ]
```

```
Error: /terminos dia desktop

expect(received).toEqual(expected) // deep equality

- Expected  -   1
+ Received  + 443

- Array []
+ Array [
+   Object {
+     "description": "Ensure the contrast between foreground and background colors meets WCAG 2 AA minimum contrast ratio thresholds",
+     "help": "Elements must meet minimum color contrast ratio thresholds",
+     "helpUrl": "https://dequeuniversity.com/rules/axe/4.14/color-contrast?application=playwright",
+     "id": "color-contrast",
+     "impact": "serious",
+     "nodes": Array [
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "6.8pt (9px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">01</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "nav[aria-label=\"Secciones del documento\"] > button:nth-child(1) > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "6.8pt (9px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">02</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "nav[aria-label=\"Secciones del documento\"] > button:nth-child(2) > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "6.8pt (9px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">03</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "button:nth-child(3) > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "6.8pt (9px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">04</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "button:nth-child(4) > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "6.8pt (9px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 6.8pt (9px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">05</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "button:nth-child(5) > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.34,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#607885",
+               "fontSize": "8.3pt (11px)",
+               "fontWeight": "normal",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.34 (foreground color: #607885, background color: #f4f8fa, font size: 8.3pt (11px), font weight: normal). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.34 (foreground color: #607885, background color: #f4f8fa, font size: 8.3pt (11px), font weight: normal). Expected contrast ratio of 4.5:1",
+         "html": "<p _ngcontent-ng-c520655763=\"\">Este contenido se publica desde el CMS del ERP. Si está vacío, se muestra un borrador orientativo.</p>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "aside > p",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.4,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#5f7785",
+               "fontSize": "6.8pt (9px)",
+               "fontWeight": "normal",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.4 (foreground color: #5f7785, background color: #f4f8fa, font size: 6.8pt (9px), font weight: normal). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.4 (foreground color: #5f7785, background color: #f4f8fa, font size: 6.8pt (9px), font weight: normal). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">Borrador provisional</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           ".legal-status > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "7.5pt (10px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">01</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "#legal-section-0 > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "7.5pt (10px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">02</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "#legal-section-1 > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "7.5pt (10px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">03</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "#legal-section-2 > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "7.5pt (10px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">04</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "#legal-section-3 > span",
+         ],
+       },
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f4f8fa",
+               "contrastRatio": 4.44,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#087d9c",
+               "fontSize": "7.5pt (10px)",
+               "fontWeight": "bold",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<section _ngcontent-ng-c520655763=\"\" class=\"legal-document section\">",
+                 "target": Array [
+                   ".legal-document",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 4.44 (foreground color: #087d9c, background color: #f4f8fa, font size: 7.5pt (10px), font weight: bold). Expected contrast ratio of 4.5:1",
+         "html": "<span _ngcontent-ng-c520655763=\"\">05</span>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "#legal-section-4 > span",
+         ],
+       },
+     ],
+     "tags": Array [
+       "cat.color",
+       "wcag2aa",
+       "wcag143",
+       "TTv5",
+       "TT13.c",
+       "EN-301-549",
+       "EN-9.1.4.3",
+       "ACT",
+       "RGAAv4",
+       "RGAA-3.2.1",
+     ],
+   },
+ ]
```

```
Error: /blog dia desktop

expect(received).toEqual(expected) // deep equality

- Expected  -  1
+ Received  + 58

- Array []
+ Array [
+   Object {
+     "description": "Ensure the contrast between foreground and background colors meets WCAG 2 AA minimum contrast ratio thresholds",
+     "help": "Elements must meet minimum color contrast ratio thresholds",
+     "helpUrl": "https://dequeuniversity.com/rules/axe/4.14/color-contrast?application=playwright",
+     "id": "color-contrast",
+     "impact": "serious",
+     "nodes": Array [
+       Object {
+         "all": Array [],
+         "any": Array [
+           Object {
+             "data": Object {
+               "bgColor": "#f2f5f5",
+               "contrastRatio": 1.5,
+               "expectedContrastRatio": "4.5:1",
+               "fgColor": "#7fd6e8",
+               "fontSize": "11.3pt (15px)",
+               "fontWeight": "normal",
+               "messageKey": null,
+             },
+             "id": "color-contrast",
+             "impact": "serious",
+             "message": "Element has insufficient color contrast of 1.5 (foreground color: #7fd6e8, background color: #f2f5f5, font size: 11.3pt (15px), font weight: normal). Expected contrast ratio of 4.5:1",
+             "relatedNodes": Array [
+               Object {
+                 "html": "<body>",
+                 "target": Array [
+                   "body",
+                 ],
+               },
+             ],
+           },
+         ],
+         "failureSummary": "Fix any of the following:
+   Element has insufficient color contrast of 1.5 (foreground color: #7fd6e8, background color: #f2f5f5, font size: 11.3pt (15px), font weight: normal). Expected contrast ratio of 4.5:1",
+         "html": "<a routerlink=\"/portafolio\" href=\"/portafolio\">Ver proyectos</a>",
+         "impact": "serious",
+         "none": Array [],
+         "target": Array [
+           "p:nth-child(4) > a[routerlink=\"/portafolio\"][href$=\"portafolio\"]",
+         ],
+       },
+     ],
+     "tags": Array [
+       "cat.color",
+       "wcag2aa",
+       "wcag143",
+       "TTv5",
+       "TT13.c",
+       "EN-301-549",
+       "EN-9.1.4.3",
+       "ACT",
+       "RGAAv4",
+       "RGAA-3.2.1",
+     ],
+   },
+ ]
```

# Page snapshot

```yaml
- generic [ref=f33e2]:
  - link "Saltar al contenido" [ref=f33e3] [cursor=pointer]:
    - /url: "#contenido"
  - generic [ref=f33e4]:
    - text: SOLUCIONES EN POLICARBONATO Y ALUMINIO
    - generic [ref=f33e5]: ·
    - text: ATENCIÓN COMERCIAL DESDE TRUJILLO, PERÚ
  - banner [ref=f33e6]:
    - generic [ref=f33e7]:
      - link [ref=f33e8] [cursor=pointer]:
        - /url: ""
        - img "POLICALUM" [ref=f33e9]
      - navigation "Navegación principal" [ref=f33e10]:
        - link "Inicio" [ref=f33e11] [cursor=pointer]:
          - /url: ""
        - link "Materiales" [ref=f33e12] [cursor=pointer]:
          - /url: materiales
        - link "Calculadora" [ref=f33e13] [cursor=pointer]:
          - /url: calculadora
        - link "Servicios" [ref=f33e14] [cursor=pointer]:
          - /url: servicios
        - link "Contacto" [ref=f33e15] [cursor=pointer]:
          - /url: contacto
        - button "Más secciones" [ref=f33e17] [cursor=pointer]: Más ⌄
      - generic [ref=f33e18]:
        - button "Buscar materiales" [ref=f33e19] [cursor=pointer]
        - link "Abrir mi selección" [ref=f33e23] [cursor=pointer]:
          - /url: carrito
        - link "Iniciar sesión" [ref=f33e26] [cursor=pointer]:
          - /url: cuenta
        - link "Cotizar mi proyecto ↗" [ref=f33e31] [cursor=pointer]:
          - /url: cotizar
          - text: Cotizar mi proyecto
          - generic [ref=f33e32]: ↗
        - button "Activar tema oscuro" [ref=f33e33] [cursor=pointer]
  - status [ref=f33e36]:
    - generic [ref=f33e37]: Activa avisos comerciales de POLICALUM. Puedes desactivarlos desde tu navegador.
    - button "Activar avisos" [ref=f33e38] [cursor=pointer]
  - main [active] [ref=f33e39]:
    - article [ref=f33e41]:
      - paragraph [ref=f33e42]: Error 404
      - heading "Esta medida no encaja con la ruta." [level=1] [ref=f33e43]
      - paragraph [ref=f33e44]: La página que buscas no existe o cambió de dirección.
      - link "Volver al inicio" [ref=f33e45] [cursor=pointer]:
        - /url: ""
  - contentinfo [ref=f33e46]:
    - generic [ref=f33e47]:
      - generic [ref=f33e48]:
        - generic [ref=f33e49]:
          - link [ref=f33e50] [cursor=pointer]:
            - /url: ""
            - img "POLICALUM" [ref=f33e51]
          - paragraph [ref=f33e52]: Soluciones modernas en policarbonato y aluminio para transformar espacios y proyectos. Atención comercial desde Trujillo, Perú.
          - link "Conversemos tu proyecto ↗" [ref=f33e53] [cursor=pointer]:
            - /url: cotizar
        - generic [ref=f33e54]:
          - strong [ref=f33e55]: Materiales
          - link "Policarbonato alveolar" [ref=f33e56] [cursor=pointer]:
            - /url: materiales?q=alveolar
          - link "Policarbonato sólido" [ref=f33e57] [cursor=pointer]:
            - /url: materiales?q=s%C3%B3lido
          - link "Perfiles de aluminio" [ref=f33e58] [cursor=pointer]:
            - /url: materiales?q=perfil
          - link "Accesorios y fijaciones" [ref=f33e59] [cursor=pointer]:
            - /url: materiales?q=accesorio
          - link "Calculadora de cobertura" [ref=f33e60] [cursor=pointer]:
            - /url: calculadora
        - generic [ref=f33e61]:
          - strong [ref=f33e62]: Soluciones
          - link "Cómo se construye" [ref=f33e63] [cursor=pointer]:
            - /url: proceso
          - link "Aplicaciones" [ref=f33e64] [cursor=pointer]:
            - /url: aplicaciones
          - link "Corte y fraccionamiento" [ref=f33e65] [cursor=pointer]:
            - /url: servicios
          - link "Despacho y distribución" [ref=f33e66] [cursor=pointer]:
            - /url: servicios
          - link "Calculadora y cotización" [ref=f33e67] [cursor=pointer]:
            - /url: cotizar
        - generic [ref=f33e68]:
          - strong [ref=f33e69]: Empresa
          - link "Sedes y atención" [ref=f33e70] [cursor=pointer]:
            - /url: contacto
          - link "Cotizaciones" [ref=f33e71] [cursor=pointer]:
            - /url: cotizar
          - link "Preguntas frecuentes" [ref=f33e72] [cursor=pointer]:
            - /url: faq
          - link "Contacto y reclamos" [ref=f33e73] [cursor=pointer]:
            - /url: reclamaciones
          - link "Política de privacidad" [ref=f33e74] [cursor=pointer]:
            - /url: privacidad
          - link "Términos y condiciones" [ref=f33e75] [cursor=pointer]:
            - /url: terminos
          - link "policalum@hotmail.com" [ref=f33e76] [cursor=pointer]:
            - /url: mailto:policalum@hotmail.com
        - generic [ref=f33e77]:
          - strong [ref=f33e78]: Comunidad
          - paragraph [ref=f33e79]: Información y canales publicados desde el ERP.
          - link "Correo policalum@hotmail.com" [ref=f33e81] [cursor=pointer]:
            - /url: mailto:policalum@hotmail.com
            - generic [aria-hidden] [ref=f33e82]: "@"
            - generic [ref=f33e83]:
              - text: Correo
              - generic [ref=f33e84]: policalum@hotmail.com
      - generic [ref=f33e85]:
        - generic [ref=f33e86]: © 2026 POLICALUM · TRUJILLO, PERÚ
        - generic [ref=f33e87]:
          - text: CATÁLOGO CONECTADO AL ERP ·
          - link "Solicitar cotización ↗" [ref=f33e88] [cursor=pointer]:
            - /url: cotizar
  - generic [ref=f33e89]:
    - generic [ref=f33e90]:
      - button "Abrir asistente de ventas POLICALUM" [ref=f33e91] [cursor=pointer]
      - button "Ocultar el asistente" [ref=f33e92] [cursor=pointer]:
        - generic [aria-hidden] [ref=f33e93]: ×
    - generic [ref=f33e94]:
      - link "WhatsApp 954668279" [ref=f33e95] [cursor=pointer]:
        - /url: https://wa.me/51954668279
      - button "Ocultar WhatsApp" [ref=f33e98] [cursor=pointer]: ×
```

# Test source

```ts
  1   | import AxeBuilder from '@axe-core/playwright';
  2   | import { expect, test } from '@playwright/test';
  3   | 
  4   | const rutas = [
  5   |   '/', '/proceso', '/materiales', '/calculadora', '/aplicaciones',
  6   |   '/aplicaciones/cubiertas', '/aplicaciones/cierres', '/aplicaciones/iluminacion', '/aplicaciones/industrial',
  7   |   '/catalogo', '/catalogo/mock-alv-06', '/carrito', '/checkout', '/cotizar',
  8   |   '/servicios', '/portafolio', '/contacto', '/privacidad', '/terminos', '/envios',
  9   |   '/reclamaciones', '/nosotros', '/blog', '/garantia', '/faq', '/cookies',
  10  |   '/seguridad', '/cambios', '/seguimiento', '/cuenta', '/500', '/no-existe',
  11  | ];
  12  | 
  13  | for (const viewport of [
  14  |   { name: 'mobile', width: 320, height: 760 },
  15  |   { name: 'desktop', width: 1440, height: 1000 },
  16  | ]) {
  17  |   test.describe(viewport.name, () => {
  18  |     test.beforeEach(async ({ page }) => {
  19  |       await page.setViewportSize({ width: viewport.width, height: viewport.height });
  20  |     });
  21  | 
  22  |     for (const tema of ['dia', 'noche']) {
  23  |       test(`${tema}: no critical serious accessibility violations`, async ({ page }) => {
  24  |         test.setTimeout(120_000);
  25  |         await page.addInitScript((modo) => {
  26  |           localStorage.setItem('policalum-tema', modo);
  27  |         }, tema);
  28  |         for (const ruta of rutas) {
  29  |           await page.goto(ruta);
  30  |           await page.locator('h1').waitFor();
  31  |           await page.waitForTimeout(600);
  32  |           const resultados = await new AxeBuilder({ page }).analyze();
  33  |           const bloqueantes = resultados.violations.filter(
  34  |             (violacion) => violacion.impact === 'critical' || violacion.impact === 'serious',
  35  |           );
> 36  |           expect.soft(bloqueantes, `${ruta} ${tema} ${viewport.name}`).toEqual([]);
      |                                                                        ^ Error: /blog dia desktop
  37  |         }
  38  |       });
  39  |     }
  40  | 
  41  |     test('header controls keep visible icon and text contrast', async ({ page }) => {
  42  |       await page.goto('/');
  43  |       const contraste = await page.locator('.head-actions .icon-btn, .head-actions .account-link').evaluateAll((elementos) => {
  44  |         const luminance = (color: string) => {
  45  |           const values = color.match(/\d+(\.\d+)?/g)?.slice(0, 3).map(Number) ?? [0, 0, 0];
  46  |           const channels = values.map((value) => {
  47  |             const channel = value / 255;
  48  |             return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
  49  |           });
  50  |           return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
  51  |         };
  52  |         return elementos.map((elemento) => {
  53  |           const style = getComputedStyle(elemento);
  54  |           const foreground = luminance(style.color);
  55  |           const background = luminance(style.backgroundColor);
  56  |           return (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05);
  57  |         });
  58  |       });
  59  |       expect(Math.min(...contraste)).toBeGreaterThanOrEqual(4.5);
  60  |     });
  61  | 
  62  |     test('catalog uses square cards with readable light and dark contrast', async ({ page }) => {
  63  |       for (const tema of ['dia', 'noche']) {
  64  |         await page.addInitScript((modo) => localStorage.setItem('policalum-tema', modo), tema);
  65  |         await page.goto('/materiales');
  66  |         const tile = page.locator('.tile').first();
  67  |         await expect(tile).toBeVisible();
  68  |         await expect(tile).toHaveCSS('border-radius', '0px');
  69  |         const photo = tile.locator('.catalogo-tarjeta-foto');
  70  |         await expect(photo).toHaveCSS('border-radius', '0px');
  71  |         await expect(page.locator('.filtros')).toHaveCSS('border-radius', '0px');
  72  |       }
  73  |     });
  74  | 
  75  |     for (const ancho of [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920, 2560]) {
  76  |       test(`responsive matrix ${ancho}px has no horizontal overflow`, async ({ page }) => {
  77  |         await page.setViewportSize({ width: ancho, height: 900 });
  78  |         for (const ruta of ['/cuenta', '/calculadora', '/proceso']) {
  79  |           await page.goto(ruta);
  80  |           await page.locator('h1').waitFor();
  81  |           const overflow = await page.evaluate(() =>
  82  |             document.documentElement.scrollWidth - document.documentElement.clientWidth);
  83  |           if (overflow > 1) {
  84  |             const offenders = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('body *')]
  85  |               .filter((element) => {
  86  |                 const rect = element.getBoundingClientRect();
  87  |                 return rect.right > document.documentElement.clientWidth + 1 || rect.left < -1;
  88  |               }).slice(0, 8).map((element) => ({
  89  |                 tag: element.tagName, className: String(element.className),
  90  |                 right: Math.round(element.getBoundingClientRect().right),
  91  |                 left: Math.round(element.getBoundingClientRect().left),
  92  |               })));
  93  |             console.log(`Overflow ${ruta} ${ancho}px`, offenders);
  94  |           }
  95  | 
  96  |           expect(overflow, `${ruta} at ${ancho}px`).toBeLessThanOrEqual(1);
  97  |         }
  98  | 
  99  |       });
  100 |     }
  101 | 
  102 |     test('reduced motion keeps public navigation visible and functional', async ({ page }) => {
  103 |       await page.emulateMedia({ reducedMotion: 'reduce' });
  104 |       await page.goto('/');
  105 |       await expect(page.locator('.hero h1')).toBeVisible();
  106 |       await expect(page.locator('.family-card').first()).toHaveCSS('opacity', '1');
  107 |       await expect(page.locator('.capability-marquee-track')).toHaveCSS('animation-name', 'none');
  108 |       const translation = await page.locator('.family-card').first().evaluate((element) => {
  109 |         const matrix = new DOMMatrix(getComputedStyle(element).transform);
  110 |         return [matrix.m41, matrix.m42];
  111 |       });
  112 | 
  113 |       expect(translation).toEqual([0, 0]);
  114 |       await page.getByRole('link', { name: /Explorar materiales/ }).first().click();
  115 |       await expect(page).toHaveURL(/\/materiales/);
  116 |       await expect(page.locator('h1')).toBeVisible();
  117 |     });
  118 | 
  119 |     test('home capability marquee runs continuously after the hero', async ({ page }) => {
  120 |       await page.goto('/');
  121 |       const marquee = page.locator('.capability-marquee');
  122 |       await expect(marquee).toBeVisible();
  123 |       await expect(page.locator('.capability-marquee-track')).toHaveCSS('animation-name', 'capability-loop');
  124 |       await expect(page.locator('.capability-marquee-track')).toHaveCSS('animation-timing-function', 'linear');
  125 |       await expect(marquee.locator('.capability-marquee-group')).toHaveCount(2);
  126 |       await expect(marquee.locator('.capability-marquee-group').nth(1)).toHaveAttribute('aria-hidden', 'true');
  127 |     });
  128 | 
  129 |     test('material library is centered within its section', async ({ page }) => {
  130 |       await page.setViewportSize({ width: 1440, height: 900 });
  131 |       await page.goto('/');
  132 |       const section = page.locator('.home-materials > .wrap');
  133 |       const grid = page.locator('.premium-family-grid');
  134 |       const [sectionBox, gridBox] = await Promise.all([section.boundingBox(), grid.boundingBox()]);
  135 |       expect(sectionBox).not.toBeNull();
  136 |       expect(gridBox).not.toBeNull();
```