# Hướng dẫn trình bày project khi phỏng vấn QA/QC

**Project:** B2C Travel & Services QA Lab — dự án cá nhân, dữ liệu và API giả lập.

## Giới thiệu 60–90 giây

Em xây dựng một sandbox B2C du lịch để thực hành kiểm thử nghiệp vụ từ đầu đến cuối, gồm flight, hotel, eSIM, visa, tour, thanh toán và quản lý đơn hàng. Em thiết kế 96 test case dựa trên yêu cầu giả lập, sau đó viết API/domain test bằng Node.js và UI test bằng Playwright. Các luồng quan trọng gồm xác thực webhook HMAC, chống xử lý callback trùng, giữ và trả tồn kho, hoàn tiền, đổi vé, xác thực tài khoản và quyền truy cập đơn. GitHub Actions chạy regression trên ba browser, xuất báo cáo và đối chiếu test case ID. Em sử dụng AI hỗ trợ viết test và phân tích lỗi; expected result và bằng chứng thực thi vẫn phải được kiểm tra. Project không sử dụng hệ thống hoặc dữ liệu khách hàng.

## Câu hỏi kỹ thuật

| Câu hỏi | Nội dung trình bày |
| --- | --- |
| Kiến trúc? | Browser → REST API localhost → domain rules → Map hoặc SQLite snapshot cho travel. Mỗi test có server riêng. |
| Kỹ thuật viết test? | Equivalence partitioning, boundary value, decision table, state transition, negative path và concurrency. |
| Payment/IPN? | Kiểm tra HMAC raw body, amount, order ID, duplicate/replay/conflict, late callback và ledger hoàn tiền. |
| Flight reissue? | Quote có thời hạn, chênh lệch giá và phí giả lập; confirm kiểm tra khoản thu, ticket mới và history. |
| Hotel/eSIM/visa/tour? | Tồn kho theo đêm, activation/top-up/usage, hồ sơ và trạng thái duyệt, thay đổi reservation. |
| Database và performance? | SQLite restart test xác minh order, stock và replay; local smoke đo latency, không phải production SLA. |
| CI? | Native regression, traceability catalog, Chromium/Firefox/WebKit và Chromium repeat; tải artifact theo commit. |
| AI? | Cursor/Claude Code hỗ trợ coding, rules/skills chuẩn hóa workflow; MCP chỉ là cấu hình minh họa. |
| Báo cáo? | PASS, PARTIAL_PASS, UI_SEPARATE, BLOCKED_FEATURE, NOT_AUTOMATED; không cộng partial hoặc blocked vào full pass. |

**Khi phỏng vấn:** lấy số pass/fail thực tế từ [GitHub Actions](https://github.com/leapvn-huydq/quanghuy2k1/actions/workflows/qa-portfolio-ci.yml). Không nói cả 96 TC đã pass nếu artifact không chứng minh. Không mô tả sandbox là sản phẩm thực tế, không nhận công lao hoặc kinh nghiệm ngoài những gì đã thực hiện và review.
