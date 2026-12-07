# V8.1 — Media enrichment (candidate)
 
Reviewed live catalog data (34 SKUs, 160 images) and original Jiahua supplier quote/catalog pages. No supplier pricing, personal contacts, or PDFs included in repo. Existing images visually inspected for BC1045, BC1047, BC1057, 9006E, 9502E, NO.16106.
 
- BC1047: Yeshin photo visual match to body and remote/9CH box; commercial permission not established, raw download unavailable in local environment.
- BC1045, BC1057: Yeshin exact codes, 7 and 1 gallery candidates respectively; raw media blocked in local tool. Need per-image comparison and permission.
- 9502E: ENOZE source code, 1:16 dual motor; supplier/current photo purple, manufacturer also orange; speed/size discrepancies. Only approve matching variant, no spec edits. 
- NO.16106: official Suchiyu brushed 38 km/h, red/dark grey; original current red, explicitly exclude PRO brushless 70 km/h. Watermarked chassis photo left out. 
- 9006E: ENOZE brushed code, 1:14, red/black external vs supplier sheet red/green and existing blue photo; inspect variant before adding anything. Do not substitute 006E.
- BC1043: YouTube Sharky's Garage exact code and 11 channels, source title/description checked; external reference link candidate, not inspected in full playback, not proof of package/specs. Additional PREPOP video https://www.youtube.com/watch?v=oYcIQXwGmWA (variant pending). 
- BC1045: https://www.youtube.com/watch?v=fDu9DS8sNSk exact code but reviewer reports damaged light, hold; https://manuals.plus/kidmarkt/kidmarkt-bc1045-metal-rc-bulldozer-user-manual includes demo but scale discrepancy, hold.
- BC1047: https://www.youtube.com/watch?v=2n-Fko_-gGo claims 10CH, reject against Remotoys 9CH. https://manuals.plus/beweai/beweai-bc1047-rc-dump-truck-toy-user-manual 9CH candidate, not played.
- 9502E: https://www.youtube.com/watch?v=OJEyKPCf6Y8 exact model but speed mismatch, hold.
- BC1057: https://yigongrc.com/products/yigong-yg258g-rc-wheel-loader exact code, 9CH but battery variation; no verified video.
- Photo candidate manifest: 28 exact-source image URLs across 5 SKUs; none automatically approved. Dedicated CI downloads only allowed manufacturer URLs, limits payload, checks decode and compares dHash against existing images, creates contact sheets, report and WebP review artifact. No external assets loaded by public website and no database changes. Manual visual/rights approval required, then use normal CMS/gallery publication and preserve the 12-image cap. Not a claim of new published files.
- Video feature: one source link for BC1043, no iframe/autoplay/tracking until clicked; no direct video download or hosting. Regression fixture added. UI candidate pending CI and production promotion.
