# Mockup baseline / UI-01–UI-07

The user-provided screenshots are registered in assets/mockups/ as visual source of truth. Layouts, labels, and action order are implementation requirements.

| Reference | Registered file | Prototype view | Layout and visual requirements |
| --- | --- | --- | --- |
| 1 | 00_title.png | title-screen | Riverside shop scene; oversized game logo; character and burger lead on the left; stacked New Game / Continue / Settings / Exit buttons on the right; checker footer. |
| 2 | 01_burger_development.png | view-recipe | Dark brown global navigation; ingredient catalogue left, large burger stage and layer strip center, product information and score right, action bar along bottom. |
| 3 | 02_product_development.png | view-product | Product category tabs, template list, large food preview, recipe controls, result and customer-fit panels, bottom actions. |
| 4 | 03_store_operation.png | view-operation | Store environment dominates; operational HUD at top; orders and alerts at right; manager advice lower left; management navigation along bottom. |
| 5 | 04_city_map.png | view-map | Illustrated city map dominates; district filter left; district detail and opening action right; pins and district labels; owner advice and legend at bottom. |
| 6 | 05_taste_result.png | view-tasting | Large tasting rank and food image; character reaction left; eight scoring axes and total score right; edit, save, and register actions below. |

## Fidelity rules

- Treat panel placement, hierarchy, key colors, labels, and action order in the images as implementation requirements.
- Do not rasterize text or controls into the art assets. Render all text and interaction in HTML so the mockup labels remain clear and editable.
- Characters may differ from the mockups. The prototype uses a Koharu Rikka staff design generated in ComfyUI with Anima-Base-v1.0, Koharu character LoRA strength 0.8, and anima-style LoRA strength 1.2. The source render and background-removed cutout are retained in prototype/assets/character/.
- Non-character game illustrations (title environment, burger, side-and-drink food, store interior, and city map) are ChatGPT ImageGen outputs.
- The prototype demonstrates eleven screens (title, burger and side development, in-store operations, store dashboard, daily report, map, inventory, staff, research/events, and tasting result) with their principal navigation/editing actions. Full simulation and economy remain outside this UI prototype.


## Burger editor variants

The selected implementation baseline is the dark brown reference in 01_burger_development.png. The other submitted burger editor concepts are retained as comparison references: 01_burger_development_v1.png, 01_burger_development_reference_cream_detail.png, 01_burger_development_variant_a.png, and 01_burger_development_variant_b.png.

## Additional screens

| Reference | Registered file | Prototype view |
| --- | --- | --- |
| Store management | 06_store_dashboard.png | view-dashboard |
| Daily close | 07_daily_report.png | view-report |
| City / opening map | 04_city_map.png | view-map |
| Inventory / purchasing | 08_inventory.png | view-inventory |
| Staff / shifts | 09_staff_management.png | view-staff |
| Research / events | 10_research_events.png | view-research |

The earlier city map concept is retained as 04_city_map_reference_v1.png. The in-store service view and taste result remain covered by 03_store_operation.png and 05_taste_result.png.
