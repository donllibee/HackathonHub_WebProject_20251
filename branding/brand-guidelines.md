# HackathonHub Brand Guidelines

Version 1.0 · 2026-12-20 · **MODULAR HUB**

[PDF edition](brand-guidelines.pdf) · [Identity board](showcase/brand-identity-board.png) · [Asset guide](README.md)

![HackathonHub identity](applications/github-readme-banner.png)

## 1. Brand Introduction

HackathonHub hỗ trợ sinh viên và cộng đồng lập trình khám phá hackathon, lưu và theo dõi hạn đăng ký, quản lý đội, công việc và tiến độ. Nền tảng kết nối hành trình tham gia; việc đăng ký thật với ban tổ chức vẫn diễn ra trên website chính thức.

**Brand name:** HackathonHub. **Tagline:** Connect. Build. Achieve.

## 2. Brand Strategy

**Positioning:** A collaborative platform that connects hackathon participants, teams, opportunities and workflows.

Đối tượng: students, developers, designers, hackathon participants và team leaders. Brand values: connection, creativity, collaboration, productivity, achievement. Personality: innovative, collaborative, ambitious, modern, energetic, reliable và developer-friendly.

Voice: rõ ràng, hữu ích, khích lệ. Ưu tiên động từ cụ thể như Discover, Connect, Build. Tránh hứa hẹn chiến thắng, bịa số liệu, đối tác hoặc lời chứng thực.

## 3. Creative Concept

**MODULAR HUB** dùng hai module ghép thành chữ H. Hai trụ thể hiện các thành viên độc lập; cầu nối và đường ghép chéo thể hiện sự kết hợp để xây dựng. Hình học đủ đơn giản để giữ silhouette ở kích thước nhỏ, đủ linh hoạt để phát triển thành grid, connection lines và progress motifs.

![Module construction](showcase/guideline-pages/03.svg)

Giữ Indigo hiện có để tiếp nối nhận diện sản phẩm. Thay ô chữ “HH” bằng mark gốc khi có task tích hợp được yêu cầu. Bổ sung key visual, không thay toàn bộ UI hiện tại. Không dùng robot, rocket, generic code brackets, gradient, glassmorphism hoặc trang trí circuit board.

## 4. Logo System

![Logo variants](showcase/guideline-pages/04.svg)

| Asset | Vai trò |
| --- | --- |
| `logo-primary.svg` | Horizontal mặc định: Indigo mark + Slate 900 wordmark, nền sáng |
| `logo-light.svg` | Nền sáng: Indigo mark + Deep Indigo wordmark |
| `logo-dark.svg` | Nền Slate 900: Light Indigo #A5B4FC mark + White wordmark |
| `logo-stacked.svg` | Bố cục đứng, nền sáng |
| `logo-monochrome-black.svg` | In một màu đen, nền sáng |
| `logo-monochrome-white.svg` | Một màu trắng, nền tối |
| `brand-mark.svg` / `brand-mark-white.svg` | Mark riêng, navigation, avatar |
| `wordmark.svg` / `wordmark-white.svg` | Wordmark riêng khi mark đã hiện diện trong cùng composition |

Tất cả variant dùng đúng hai path master trong generator. Wordmark dùng Plus Jakarta Sans 700, không biến dạng chữ. SVG có `viewBox`, vector paths, title và không nhúng raster. Chữ đã outline để không phụ thuộc font trên máy nhận. PNG logo có alpha trong suốt; ảnh trắng trên nền trắng của viewer có thể trông rỗng, cần đặt lên nền tối.

## 5. Logo Usage

![Construction and spacing](showcase/guideline-pages/05.svg)

Master mark 64×64, grid 8 units, trụ rộng 24 units, bridge band y=24–40, góc ngoài radius 8 units. Hai module có đường ghép chéo giữ nguyên theo path gốc. Không vẽ lại seam bằng stroke.

Clear space tối thiểu = 16 units, tức 1/4 chiều cao mark. Khoảng cách mark–wordmark = 0.30× chiều cao mark. Canvas SVG đã có khoảng trống bảo vệ; khi layout nhiều thành phần phải giữ thêm vùng trống bên ngoài nếu cần. Horizontal dùng canvas 480×112, stacked 360×200, mark 96×96. Luôn giữ tỷ lệ.

Minimum digital: horizontal canvas width 160px; mark thông thường từ 24px; favicon được phép 16px. Minimum print: lockup rộng 40mm; mark cao 6mm. Hình học H vẫn rõ ở 16px, seam giảm chi tiết do anti-alias; 32px trở lên seam rõ hơn. Đánh giá optical tại [favicon-scale-review.png](showcase/favicon-scale-review.png).

Primary/light/black dùng trên White, Slate 50 hoặc Light Indigo. Dark/white dùng trên Slate 900, Slate 950 hoặc Deep Indigo. Logo chính dùng mark một màu; cặp Indigo/Violet chỉ dành cho decorative key visual. Không đặt logo trên ảnh/pattern bận rộn, không xoay, kéo giãn, recolor tùy ý, thêm gradient hoặc shadow.

## 6. Color System

![Full palette](tokens/color-palette.png)

| Role | Color |
| --- | --- |
| Brand Indigo | `#4F46E5` |
| Deep Indigo | `#3730A3` |
| Light Indigo | `#EEF2FF` |
| Secondary Violet | `#7C3AED` |
| Secondary Cyan | `#06B6D4` |
| Slate 950 / 900 / 700 / 500 | `#020617` / `#0F172A` / `#334155` / `#64748B` |
| Slate 200 / 100 / 50 / White | `#E2E8F0` / `#F1F5F9` / `#F8FAFC` / `#FFFFFF` |
| Success foreground / background | `#047857` / `#D1FAE5` |
| Warning foreground / background | `#92400E` / `#FEF3C7` |
| Error foreground / background | `#B91C1C` / `#FEE2E2` |
| Information foreground / background | `#1D4ED8` / `#DBEAFE` |

Tỷ lệ gợi ý: 70% neutral, 20% Indigo, 10% secondary accents. Dùng Cyan để nối module và điểm nhấn hình học, không dùng cho body text nhỏ trên White. Light Indigo là nền, không là màu chữ trên White. Không chuyển meaning nghiệp vụ sang brand colors.

| Foreground / background | Contrast | Normal text AA |
| --- | --- | --- |
| White / Brand Indigo | 6.29:1 | Đạt |
| White / Deep Indigo | 9.93:1 | Đạt |
| Slate 900 / White | 17.85:1 | Đạt |
| Slate 500 / White | 4.76:1 | Đạt |
| Deep Indigo / Light Indigo | 8.88:1 | Đạt |

13 cặp màu kiểm tra, gồm semantic pairs và focus, được ghi bằng giá trị thực tế trong [quality-review.json](quality-review.json). Tỷ lệ làm tròn; khi đổi màu hoặc nền phải tính lại. Đây là kiểm tra contrast, không phải chứng nhận accessibility toàn ứng dụng. Border Slate 200 là separator trang trí; ranh giới control quan trọng cần đủ rõ, kết hợp label và focus.

## 7. Typography

**Plus Jakarta Sans** cho Brand Headings. **Inter** cho Product UI/Body. Cả hai có font gốc và license SIL OFL 1.1 kèm trong `fonts/`; không thêm dependency ứng dụng. Body sản phẩm hiện là system sans từ Tailwind, được giữ nguyên. Đây là font pairing cho brand kit và hướng tích hợp sau.

| Level | Family / weight | Size / line-height | Letter-spacing | Usage |
| --- | --- | --- | --- | --- |
| Display | Plus Jakarta Sans 700 | 64px / 1.08 | -0.03em | Campaign headline |
| H1 | Plus Jakarta Sans 700 | 48px / 1.15 | -0.025em | Page hero |
| H2 | Plus Jakarta Sans 700 | 36px / 1.20 | -0.02em | Section title |
| H3 | Plus Jakarta Sans 700 | 28px / 1.30 | -0.015em | Subsection |
| H4 | Plus Jakarta Sans 600 | 22px / 1.35 | -0.01em | Card title |
| Body Large | Inter 400 | 18px / 1.60 | 0 | Lead paragraph |
| Body | Inter 400 | 16px / 1.50 | 0 | Product body |
| Body Small | Inter 400 | 14px / 1.50 | 0 | Supporting text |
| Caption | Inter 400 | 12px / 1.50 | 0 | Metadata |
| Label | Inter 600 | 14px / 1.40 | 0 | Control label |

Campaign typography được tăng tỷ lệ theo canvas. Không giảm body dưới 14px để nhét nội dung. Bảng token cho layout web; artwork export dùng kích thước theo canvas, chưa tự áp tracking token lên toàn app.

Kiểm tra cmap với mẫu “Khám phá. Kết nối. Cùng xây dựng.”, Ă/Â/Đ/Ê/Ô/Ơ/Ư và toàn bộ U+1EA0–U+1EF9 ở cả hai font. Board/PDF có mẫu tiếng Việt để kiểm tra render trực quan. Với nội dung được sửa, kiểm tra lại dấu và xuống dòng.

## 8. Key Visual System

![Light hero](key-visual/hero-light.png)

![Dark hero](key-visual/hero-dark.png)

Hero 1600×900 (16:9), portrait 1080×1350 (4:5), square 1080×1080 (1:1), abstract 1600×900. Mỗi loại có `-light` và `-dark`, cả SVG và PNG. Hero để trống ít nhất nửa trái cho headline. Các KV gốc không có text; applications bổ sung nội dung. Abstract thêm module phụ ở trái dưới, dùng cho auth/banner.

Tái tổ hợp theo grid 8 units: một H lớn làm focal point, 1–2 module nhỏ và một đường nối góc vuông. Cyan nodes làm điểm kết nối. Giữ vùng đọc thoáng. Được crop module trang trí ở rìa viewport; không crop logo hay headline. Không thêm hiệu ứng 3D/blur/gradient.

## 9. Graphic Elements

![Graphic elements](showcase/guideline-pages/09.svg)

`modular-blocks`, `connected-nodes`, `geometric-pattern`, `brand-pattern`, `progress-motif`, `geometric-frame`: mỗi loại có SVG/PNG nền trong suốt và bản `-white` cho nền tối. Canvas 640×320. Motif tiến độ chỉ minh họa hướng tiến lên, không đại diện số liệu sản phẩm.

Tối đa một motif chủ đạo/composition. Pattern opacity thấp, không đặt sau body text. Dùng White trên nền tối; sửa fill/stroke trong SVG để tạo phối màu hợp lệ. Nếu đổi sang `currentColor`, chỉ dùng trên SVG inline; CSS của thẻ `img` không truyền màu vào SVG ngoài. Không làm méo tỷ lệ H.

## 10. Iconography

![Icons](icons/iconography.png)

Không có icon library dependency trong frontend. Reuse sáu icon từ `Navbar.jsx`: Discovery (`hackathons`), Saved, Teams, Tasks, Calendar (`schedule`), Administration (`admin`). Profile và Settings là hai specimen bổ sung cùng kiểu nét; không thay icon sản phẩm hiện tại. Profile dùng hình người; Settings dùng sliders.

Quy chuẩn: viewBox 24×24, display 20/24px, stroke 1.8, round caps/joins, không shadow. Inactive Slate 700, active Deep Indigo trên Light Indigo và có cue chọn ngoài màu. `icons/product/*.svg` dùng `currentColor` cho bản inline; khi dùng `img`, sửa màu trong file nếu cần. Hit area ít nhất 44px. Icon decorative dùng `aria-hidden`, control icon-only phải có accessible name. Semantic feedback luôn kèm label.

## 11. Product UI Guidelines

![UI tokens](showcase/guideline-pages/11.svg)

Brand tokens = màu nhận diện và font families. Semantic tokens = text, surfaces, feedback, focus. Component tokens = chiều cao, radius và padding control. JSON là dữ liệu tham chiếu cùng CSS scoped `.hh-brand`, không imported vào ứng dụng.

Spacing: 0/4/8/12/16/20/24/32/40/48/64/80/96px. Radius: 8/12/16px và pill. Shadows nhẹ: 1–3px, raised 8–24px. Control min-height 44px. Focus Deep Indigo, 2px, offset 2px; chỉ là reference cho future integration, không override input focus rule hiện có. Motion 150/200ms, reduced motion 0ms.

**Giữ nguyên hợp đồng UI hiện tại:** Registration `saved`/`registered` và legacy normalization; Task `todo`/`in_progress`/`in_review`/`done`; Calendar Indigo Hackathon accent, Amber Task accent và nền neutral/green/red theo rule hiện có trong `Schedule.jsx`. Không import semantic colors để tự remap các trạng thái này. Bộ semantic palette chỉ định nghĩa hướng dẫn, không tự thay thế từng module.

Tailwind 4 reference dùng namespace `hh-*` qua `@theme inline`, không đổi config hoặc token mặc định. File đó cần scope `.hh-brand` và CSS variables tham chiếu; xem README trước khi tích hợp. Không có dark-mode override tự động toàn ứng dụng.

## 12. Brand Applications

![Website placements](applications/website-placements.png)

| Group | Actual assets |
| --- | --- |
| Website | Website banner; sidebar/rail/auth/empty/loading placement board; standalone static loading mark |
| GitHub | README banner 1600×500; social preview 1280×640; project header 1600×360 |
| Presentation | Cover, section divider, content layout, closing, 1600×900 |
| Academic report | Cover 1240×1754; header/footer and divider specimen 1200×720 |
| Social | Introduction poster 1080×1350; social template 1080×1080; landscape banner 1600×600 |

Application artwork có SVG source và PNG. Có thể dùng hình làm cover hoặc tham chiếu layout; đây không phải PPTX/DOCX editable deck/report. Copy và bố cục chỉnh qua source generator, không phải text layer trong SVG đã outline. Các tên “project report”, section/divider là nhãn template, không mô tả kết quả nghiệm thu. Không có fake statistics/testimonials/partners hoặc logo trường đại học.

Loading mark bàn giao dạng tĩnh; nếu thêm animation trong task sau, phải có `prefers-reduced-motion` và `role=status`/accessible text. Empty-state artwork là decorative, giữ message và CTA thật ở DOM.

## 13. Do & Don't

![Usage examples](showcase/guideline-pages/13.svg)

Giữ tỷ lệ, clear space, contrast và các approved variants. Ưu tiên đọc rõ ở kích thước thật. Dùng solid Indigo/black/white mark trong logo. Được dùng Indigo/Violet modules trong KV.

Không kéo giãn, xoay, vẽ lại seam, thêm glow/shadow/gradient, bọc logo bằng shape tùy ý, dùng Cyan nhỏ trên White hoặc đặt logo trên nền quá nhiều chi tiết. Không bịa dữ liệu marketing và không trình bày template như ảnh chụp sản phẩm đã tích hợp.

## 14. Asset Usage Guide

![Brand identity board](showcase/brand-identity-board.png)

Ưu tiên SVG cho logo/UI; PNG đúng kích thước cho nền tảng cần raster. Icon 16/32/48/180/192/512px đã xuất. `apple-touch-icon.png` là 180×180; app 192/512 opaque edge-to-edge để nền tảng áp mask; `app-icon.svg` và avatar có góc bo sẵn cho presentation/web. Không dùng SVG góc bo làm maskable PWA icon mà chưa test safe area. Chưa có manifest/ICO vì chưa tích hợp frontend.

Thư mục: `logo/`, `icons/`, `key-visual/`, `graphic-elements/`, `tokens/`, `applications/`, `showcase/`, `fonts/`, `tools/`. Tên `-dark` mô tả nền sử dụng, `-white` mô tả màu artwork. Manifest ghi kích thước, byte size và SHA-256 cho các visual assets; font hashes/sources nằm trong `fonts/README.md`.

Hướng tích hợp sau: thay HH bằng SVG mark; gắn logo horizontal trong rail mở; thêm favicon links; chèn banner/README bằng path; review typography riêng; chỉ import token khi được yêu cầu. Giữ routes, auth, API, DB, responsive behavior và trạng thái nghiệp vụ. Mọi gate cũ giữ nguyên.

RGB screen assets, chưa có CMYK/bleed/printer proof. SVG/PDF outline chữ để ổn định render; bản Markdown này cung cấp văn bản selectable. Logo là hình học tạo riêng cho task; chưa làm tra cứu nhãn hiệu. Kiểm tra glyph và contrast không thay thế nghiệm thu font/browser/accessibility trong lần tích hợp.

Font sources và license: [Plus Jakarta Sans OFL](https://github.com/google/fonts/blob/main/ofl/plusjakartasans/OFL.txt), [Inter OFL](https://github.com/google/fonts/blob/main/ofl/inter/OFL.txt). License gốc đi kèm font. Không dùng font độc quyền hoặc raster generator cho logo.
