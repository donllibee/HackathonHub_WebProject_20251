# HackathonHub Brand Kit

**HACKATHONHUB COMPLETE BRAND IDENTITY KIT — COMPLETED — PRODUCT INTEGRATION PENDING.**

2026-12-20 · BI1 → BI2 → BI3 → BI Final · Branch `feature/brand-identity`.

[Identity board PNG](showcase/brand-identity-board.png) · [Board PDF](showcase/brand-identity-board.pdf) · [Guidelines PDF, 14 pages](brand-guidelines.pdf) · [Guidelines Markdown](brand-guidelines.md)

![Brand identity board](showcase/brand-identity-board.png)

## Concept and decisions

**MODULAR HUB**: hai module ghép thành chữ H, biểu đạt cá nhân kết nối thành đội và cùng xây dựng. Hai path master được tái sử dụng xuyên suốt logo và key visual. Seam chéo tạo dấu hiệu riêng; mark một màu hoạt động độc lập với hiệu ứng. Wordmark dùng Plus Jakarta Sans 700, chuyển outline.

Giữ `#4F46E5` làm Brand Indigo và nền Slate/White từ UI hiện tại. Deep Indigo cho emphasis, Light Indigo làm surface, Violet/Cyan làm accent có kiểm soát. Màu semantic độc lập với brand và không remap Task/Registration/Calendar.

Plus Jakarta Sans dành cho brand headings; Inter dành cho body/UI đề xuất. Hai font gốc có SIL OFL 1.1 đi kèm. Nguồn: [Plus Jakarta Sans license](https://github.com/google/fonts/blob/main/ofl/plusjakartasans/OFL.txt), [Inter license](https://github.com/google/fonts/blob/main/ofl/inter/OFL.txt). Chưa đổi system font của ứng dụng.

Context đã đối chiếu: AGENTS, checkpoint PROGRESS, IMPLEMENTATION_PLAN, HANDOVER, README, PROJECT_SPEC, ARCHITECTURE; frontend `Navbar`, `MainLayout`, `AuthForm`, shared Button/Loading/EmptyState, `styles.css`, `index.html`, package manifest và state palette liên quan. Hiện có HH tile, Indigo/Slate, inline navigation icons; không có logo vector/favicon/public assets hay brand guideline riêng trong vùng kiểm tra. Hướng tích hợp là thay HH tile và bổ sung assets sau khi được yêu cầu.

## Deliverables thực tế

**133 visual files: 74 SVG, 57 PNG, 2 PDF**, gồm các trang guideline SVG và ảnh kiểm tra. Thêm 5 JSON (3 token JSON + manifest + quality review), CSS references, font originals/licenses, tài liệu và generator. Inventory chính xác từng visual ở [asset-manifest.json](asset-manifest.json); count/checks tại [quality-review.json](quality-review.json).

```text
branding/
  README.md                    Asset guide và kết quả BI Final
  brand-guidelines.md          14 mục, có vector/PNG minh họa
  brand-guidelines.pdf         14 trang landscape, vector
  asset-manifest.json          File, dimensions, bytes, SHA-256
  quality-review.json          Integrity, glyph, contrast evidence
  logo/                        Horizontal, stacked, mark, wordmark; SVG + alpha PNG
  icons/                       App/avatar/square/favicon và 8 product icon SVG
  key-visual/                  16:9, 4:5, 1:1, abstract; light/dark SVG + PNG
  graphic-elements/            6 motifs × Indigo/White × SVG/PNG
  tokens/                      Colors, typography, complete JSON; scoped CSS; Tailwind 4 reference
  applications/                Website, GitHub, presentation, report, social; SVG + PNG
  showcase/                    Board SVG/PNG/PDF, PDF contact sheet, favicon review, 14 page SVGs
  fonts/                       Plus Jakarta Sans, Inter, licenses và provenance
  tools/build_brand.py         Rebuild và kiểm tra kit
```

Primary logo 480×112; mark 96×96; stacked 360×200; wordmark 400×80. App PNG 192/512; favicon PNG 16/32/48; Apple touch 180. Hero 1600×900; portrait 1080×1350; square 1080×1080. Board 1600×2350, PDF một trang. Các bản White PNG trong suốt cần xem trên nền tối.

Applications: website banner + sidebar/rail/auth/empty/loading specimens; README banner 1600×500; GitHub social 1280×640; project header 1600×360; presentation cover/divider/content/closing 1600×900; report cover 1240×1754 + header/footer/divider; promotional poster 1080×1350, social 1080×1080, landscape banner 1600×600. Specimens là thiết kế tham chiếu, chưa phải UI production hay PPTX/DOCX.

## Cách dùng

1. Dùng `logo/logo-primary.svg` trên nền sáng; `logo/logo-dark.svg` trên nền tối. In một màu dùng các file monochrome. Giữ tỷ lệ và clear space tối thiểu 1/4 chiều cao mark.
2. Navigation nhỏ dùng `logo/brand-mark.svg`; không nhét wordmark vào favicon. Minimum lockup 160px; mark routine ≥24px; favicon đặc biệt 16px.
3. Hero không có text để đặt headline trong nửa trái. Application SVG/PNG đã có copy; sửa copy trong generator rồi export lại vì text SVG đã outline.
4. Token là reference, không được ứng dụng import. `brand-tokens.css` chỉ khai báo trong `.hh-brand`; `tailwind-reference.css` dùng namespace `hh-*`, `@theme inline` cho Tailwind 4. Không thay file cấu hình Tailwind hiện tại.
5. Muốn dùng token trong preview sau này, import CSS scoped rồi đặt `.hh-brand` trên container, dùng biến `var(--hh-brand-indigo)` hoặc utility `bg-hh-brand`. Khai báo font-face riêng từ font licensed khi được phép; kit không tự load font lên ứng dụng.
6. Product SVG icons dùng `currentColor` khi inline; ảnh ngoài không kế thừa màu CSS từ `<img>`. Graphic elements có fill/stroke explicit và bản White riêng để render nhất quán.

PNG app 192/512 và Apple icon không bo góc sẵn; nền tảng áp mask. SVG app và avatar có góc bo phục vụ artwork. Chưa tạo manifest/ICO hay khai báo favicon links trong frontend. Loading mark là SVG tĩnh; animation sau này cần reduced-motion và status text.

## Quality review thực tế

- Generator chạy thành công; toàn bộ 74 SVG parse/viewBox hợp lệ, không raster/script; tất cả render được. Text có kiểm tra biên canvas khi xuất. Có 57 PNG decode được; 10 logo PNG có alpha trong suốt. Hai PDF mở được, đúng 14/1 trang.
- 13 foreground/background pairs đạt WCAG normal text AA ≥4.5:1. White/Indigo 6.29:1, Slate 500/White 4.76:1; xem các giá trị thực tế trong JSON. Cyan/White và Light Indigo/White không được chỉ định cho chữ nhỏ.
- Hai font đủ cmap cho mẫu tiếng Việt, Ă/Â/Đ/Ê/Ô/Ơ/Ư và toàn dải U+1EA0–U+1EF9. Mẫu tiếng Việt đã xem trong board/PDF.
- Đã xem trực quan các PNG ứng dụng/logo/KV/motifs qua contact sheets, board, contact sheet của cả 14 trang PDF; kiểm tra full-size trang construction, typography, applications và asset usage. Đã sửa vị trí/minimum spacing và trường hợp render module vượt canvas khi nhúng.
- Favicon xem ở native 16/32/48px và phóng nearest-neighbor: silhouette H giữ được; seam giảm chi tiết ở 16px, rõ hơn từ 32px. PNG 180/192/512 đã kiểm tra kích thước và decode.
- Không có visual files trùng byte, file rỗng, raster giả SVG hoặc PDF giả. Tên variant được giải thích trong guidelines; checksum ghi trong manifest. `git diff --check` được chạy cho working tree và kiểm tra whitespace riêng các text file tạo mới; license upstream giữ nguyên nội dung gốc, gồm whitespace.

Không chạy frontend build/test/browser/DB vì thay đổi chỉ có assets/tài liệu, không sửa hay import vào ứng dụng. Không dùng các kiểm tra trên để xác nhận runtime/accessibility sản phẩm hoặc các gate nghiệm thu cũ.

## Rebuild

Python tooling nằm ngoài dependencies ứng dụng. Môi trường đã dùng Python 3.13, fonttools 4.69.1, Pillow 13.0.0, PyMuPDF 2.3. Có thể dùng môi trường Python riêng:

```powershell
python -m pip install --target C:/path/to/brand-tools -r branding/tools/requirements.txt
$env:PYTHONPATH = 'C:/path/to/brand-tools'
python branding/tools/build_brand.py
```

Chạy từ repository root; generator chỉ ghi `branding/`, đọc sáu existing navigation icon paths từ `frontend/src/components/Navbar.jsx`. Font gốc đã kèm, rebuild không cần tải lại font. Generator kiểm tra integrity; bước visual review vẫn phải thực hiện sau sửa layout/copy. Rebuild sẽ thay artwork xuất; giữ bản tùy chỉnh trước khi chạy.

## Integration tiếp theo và giới hạn

Không có blocker tạo kit. Bước tiếp theo cần một yêu cầu tích hợp riêng: logo/sidebar/favicon trước, banner/README sau, font/token adoption theo từng component với smoke test và review responsive. Gate T01–T08 và các Final pending trước đó không thay đổi. Chưa commit, push, merge hoặc deploy.

Assets RGB, chưa có CMYK, bleed hoặc proof nhà in. SVG/PDF outline chữ, không phải tài liệu text selectable/tagged; dùng Markdown để đọc/copy nội dung. Không có editable slide deck/report file. Glyph coverage không bảo đảm mọi font-shaping/browser scenario. Hình học được tạo riêng cho task, chưa tra cứu bảo hộ nhãn hiệu.
