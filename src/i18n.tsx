import React, { createContext, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

export type Locale = 'en' | 'vi'
type LocaleContextValue = { locale: Locale; setLocale: (locale: Locale) => void; t: (value: string) => string }

const translations: Record<string, string> = {
  'TOURNAMENT': 'GIẢI ĐẤU', 'INFORMATION': 'THÔNG TIN', 'MANAGEMENT': 'QUẢN LÝ', 'PROJECT': 'DỰ ÁN', 'ACCOUNT': 'TÀI KHOẢN',
  'Overview': 'Tổng quan', 'Results': 'Kết quả', 'Unit Roster': 'Danh sách Unit', 'Experiment': 'Thí nghiệm', 'Elo Ratings': 'Điểm Elo', 'Titles': 'Danh hiệu', 'Imports': 'Nhập dữ liệu', 'About Us': 'Về chúng tôi', 'Resources': 'Tài liệu', 'Profile': 'Tài khoản', 'Sign in / Register': 'Đăng nhập / Đăng ký',
  'Live database': 'Cơ sở dữ liệu trực tuyến', 'Synced from Supabase': 'Đồng bộ từ Supabase', 'SEASON': 'SEASON', 'TARGET SEASON': 'SEASON ĐÍCH', 'ALL SEASONS': 'TẤT CẢ SEASON', 'GLOBAL RECORDS': 'HỒ SƠ TOÀN CỤC',
  'TABS · TOURNAMENT TRACKER': 'TABS · THEO DÕI GIẢI ĐẤU', 'SUPABASE DATA': 'DỮ LIỆU SUPABASE', 'Season-specific data': 'Dữ liệu theo Season', 'All-time ratings and history across every Season': 'Điểm Elo và lịch sử tích lũy qua tất cả Season', 'Current official Titles and achievements across all Seasons': 'Danh hiệu và thành tích chính thức qua tất cả Season', 'The people behind this project': 'Những người thực hiện dự án', 'Manage your access to the workspace': 'Quản lý quyền truy cập của bạn', 'A long-running solo battle experiment in TABS': 'Thí nghiệm chiến đấu solo dài hạn trong TABS',
  'MATCHES': 'SỐ MATCH', 'ROUNDS COMPLETED': 'ROUND ĐÃ HOÀN THÀNH', 'SEASON UNITS': 'UNIT TRONG SEASON', 'ALL-TIME RATED MATCHES': 'MATCH ĐƯỢC TÍNH ELO', 'Official records in this season': 'Bản ghi chính thức trong Season này', 'Season progress': 'Tiến độ Season', 'units in global roster': 'Unit trong danh sách toàn cục', 'Continuous Elo across Seasons': 'Elo tích lũy xuyên Season',
  'SEASON STRUCTURE': 'CẤU TRÚC SEASON', 'Round breakdown': 'Tổng quan Round', 'official match records': 'Match chính thức', 'matches': 'Match', 'Chọn một Round để mở danh sách Match đã lọc.': 'Select a Round to view its filtered Match list.', 'LEADERBOARD': 'BẢNG XẾP HẠNG', 'Top Elo units': 'Top Unit theo Elo', 'View leaderboard →': 'Xem bảng xếp hạng →', 'RANK': 'HẠNG', 'UNIT': 'UNIT', 'RATING': 'ĐIỂM', 'MATCHES': 'MATCH', 'W-D-L': 'THẮNG-HÒA-THUA', 'RECENT ACTIVITY': 'HOẠT ĐỘNG GẦN ĐÂY', 'Match records preview': 'Xem trước kết quả Match', 'All matches →': 'Tất cả Match →',
  'OFFICIAL TOURNAMENT DATA': 'DỮ LIỆU GIẢI ĐẤU CHÍNH THỨC', 'All match records': 'Tất cả kết quả Match', 'All rounds': 'Tất cả Round', 'UNIT PROFILE': 'HỒ SƠ UNIT', 'Close profile ×': 'Đóng hồ sơ ×', 'CURRENT ELO': 'ELO HIỆN TẠI', 'Provisional': 'Tạm tính', 'All-time rating': 'Điểm Elo toàn thời gian', 'Rated Matches': 'Match được tính Elo', 'All-time record': 'Thành tích toàn thời gian', 'PEAK ELO': 'ELO CAO NHẤT', 'Highest recorded rating': 'Điểm cao nhất từng đạt',
  'ELO PROGRESSION': 'DIỄN BIẾN ELO', 'History across Seasons': 'Lịch sử qua các Season', 'Round updates': 'lần cập nhật Round', 'Trục X: Season / Round': 'X-axis: Season / Round', 'Chọn điểm để mở Round': 'Select a point to open its Round', 'Trục Y: ': 'Y-axis: ', 'Chưa có dữ liệu Elo history cho Unit này.': 'No Elo history is available for this Unit.', 'MATCH HISTORY': 'LỊCH SỬ MATCH', 'Opponents across Seasons': 'Đối thủ qua các Season', 'Search opponent…': 'Tìm đối thủ…', 'Đang tải lịch sử Match…': 'Loading Match history…', 'No opponents match your search.': 'No opponents match your search.', 'Chưa có Match History cho Unit này.': 'No Match History is available for this Unit.', 'Not rated': 'Không tính Elo', 'Showing ': 'Đang hiển thị ',
  'GLOBAL ROSTER': 'DANH SÁCH UNIT TOÀN CỤC', 'All units': 'Tất cả Unit', 'SEASON STATUS': 'TRẠNG THÁI SEASON', 'ALL-TIME RATING': 'ĐIỂM ELO TOÀN THỜI GIAN', 'Official Elo leaderboard': 'Bảng xếp hạng Elo chính thức', 'Search units…': 'Tìm Unit…', 'All-time Elo tiếp tục tích lũy xuyên suốt các Season.': 'All-time Elo continues to accumulate across Seasons.', 'PEAK': 'CAO NHẤT', 'STATUS': 'TRẠNG THÁI', 'Chọn Unit để mở hồ sơ và Elo history xuyên Season.': 'Select a Unit to open its profile and Elo history across Seasons.',
  'MATCH DETAIL': 'CHI TIẾT MATCH', 'ROUND': 'ROUND', 'Unknown Unit': 'Unit không xác định', 'No advancement': 'Không có Unit đi tiếp', 'Draw': 'Hòa', 'wins': 'thắng', 'No Match nào trong bộ lọc này.': 'No Matches match this filter.',
  'THE EXPERIMENT': 'THÍ NGHIỆM', 'Finding the strongest solo Unit in TABS': 'Tìm Unit solo mạnh nhất trong TABS', 'ABOUT THE PROJECT': 'VỀ DỰ ÁN', 'Managed by Team Cats': 'Được quản lý bởi Team Cats', 'CSV import history': 'Lịch sử nhập CSV', 'SOURCE FILES & AUDIT LOG': 'TỆP NGUỒN & NHẬT KÝ KIỂM TOÁN', 'IMPORT DETAIL': 'CHI TIẾT IMPORT', 'Official data · Supabase workspace': 'Dữ liệu chính thức · Supabase workspace',
  'FILE': 'TỆP', 'TOTAL': 'TỔNG', 'VALID': 'HỢP LỆ', 'UNRESOLVED': 'CHƯA XỬ LÝ', 'IMPORTED AT': 'THỜI ĐIỂM IMPORT', 'ACTIONS': 'THAO TÁC', 'Chỉ Admin mới có quyền import CSV. Tài khoản hiện tại là Viewer.': 'Only Admins can import CSV. The current account is a Viewer.', 'Chưa có lịch sử import cho Season này.': 'No import history for this Season.', 'Chỉ nhận .csv · tối đa 5 MB': 'CSV files only · 5 MB maximum', 'Nhấn để thay file': 'Click to replace file', 'Import và tạo Season mới': 'Import and create a new Season', 'Đang import…': 'Importing…', 'Đang đồng bộ dữ liệu từ Supabase…': 'Syncing data from Supabase…', 'Đang tải dữ liệu…': 'Loading data…', 'Chưa có Season nào trong database.': 'No Seasons are available in the database.',
  'TITLES & ACHIEVEMENTS': 'DANH HIỆU & THÀNH TÍCH', 'Titles & Achievements': 'Danh hiệu & Thành tích', 'Đang tải danh hiệu và thành tích…': 'Loading titles and achievements…', 'CURRENT TITLE · HIGHEST EVER': 'DANH HIỆU HIỆN TẠI · CAO NHẤT TỪNG ĐẠT', 'No confirmed awards yet.': 'Chưa có danh hiệu hoặc thành tích được xác nhận.', 'Title history': 'Lịch sử danh hiệu', 'Tournament achievements': 'Thành tích giải đấu', 'TOURNAMENT HONOURS': 'VINH DANH GIẢI ĐẤU', 'Title & Achievement System': 'Hệ thống Danh hiệu & Thành tích', 'Officially confirmed': 'Đã xác nhận chính thức', 'Awaiting confirmation': 'Chờ xác nhận', 'Title chỉ đến từ Tournament, không đến từ Elo. Mỗi Unit giữ một Title cao nhất từng đạt; Title chỉ nâng cấp theo CM → UM → FM → TM. Achievements được lưu riêng theo từng Season.': 'Titles are awarded by Tournament results, not Elo. Each Unit retains its highest Title; upgrades follow CM → UM → FM → TM. Achievements are recorded separately for each Season.',
  'ADMIN WORKFLOW': 'QUY TRÌNH ADMIN', 'Review Season Final List': 'Duyệt Final List của Season', 'Correct Awards': 'Sửa danh hiệu', 'Đang tải Final List…': 'Loading Final List…', 'Season này đã được xác nhận ngày ': 'This Season was confirmed on ', '. Mọi thay đổi sau xác nhận sẽ được lưu vào audit history.': '. Any changes after confirmation are recorded in the audit history.', 'Review Season': 'Season cần duyệt', 'Add Unit to Final List': 'Thêm Unit vào Final List', 'Choose a Season Unit…': 'Chọn Unit trong Season…', 'Add Unit': 'Thêm Unit', 'R4 POINTS': 'ĐIỂM ROUND 4', 'PLACEMENT': 'THỨ HẠNG', 'AWARD': 'DANH HIỆU', 'Pending': 'Chờ xử lý', 'Remove': 'Xóa', 'Admin notes': 'Ghi chú Admin', 'Correction reason (required)': 'Lý do chỉnh sửa (bắt buộc)', 'Explain why this confirmed Final List needs correction…': 'Giải thích lý do cần chỉnh sửa Final List đã xác nhận…', 'Before / After preview': 'So sánh trước / sau', 'BEFORE': 'TRƯỚC', 'AFTER': 'SAU', 'Not in Final List': 'Không có trong Final List', 'No changes yet.': 'Chưa có thay đổi.', 'Cancel correction': 'Hủy chỉnh sửa', 'Saving correction…': 'Đang lưu chỉnh sửa…', 'Confirm correction': 'Xác nhận chỉnh sửa', 'Save draft': 'Lưu bản nháp', 'Confirming…': 'Đang xác nhận…', 'Confirm Final List & Award Titles': 'Xác nhận Final List & Trao danh hiệu', 'Viewer có thể xem danh hiệu và kết quả đã xác nhận, nhưng không thể sửa hoặc xác nhận Final List.': 'Viewers can see confirmed titles and results, but cannot edit or confirm the Final List.', 'Chỉ Season có trạng thái completed mới được xác nhận danh hiệu.': 'Only completed Seasons can have their awards confirmed.', 'AUDIT TRAIL': 'NHẬT KÝ KIỂM TOÁN', 'Correction History': 'Lịch sử chỉnh sửa', 'GLOBAL TITLE HOLDERS': 'CÁC DANH HIỆU TOÀN CỤC', 'Current Titles': 'Danh hiệu hiện tại', 'PERMANENT RECORDS': 'HỒ SƠ LƯU TRỮ', 'Tournament Achievements': 'Thành tích giải đấu', 'Achievements sẽ xuất hiện tại đây sau khi Admin xác nhận một Season.': 'Achievements will appear here after an Admin confirms a Season.',
  'Đăng nhập thành công.': 'Signed in successfully.', 'Tạo tài khoản thành công. Nếu cần xác nhận email, hãy kiểm tra hộp thư nhé.': 'Account created. If email confirmation is required, please check your inbox.', 'Đã có lỗi xảy ra. Vui lòng thử lại.': 'Something went wrong. Please try again.', 'Đang kiểm tra tài khoản…': 'Checking account…', 'Chưa kết nối Supabase': 'Supabase is not connected', 'Hãy kiểm tra Supabase URL và publishable key trong biến môi trường của website.': 'Check the Supabase URL and publishable key in the website environment variables.', 'SIGNED IN': 'ĐÃ ĐĂNG NHẬP', 'Your account': 'Tài khoản của bạn', 'Đăng xuất': 'Sign out', 'OPTIONAL ACCOUNT': 'TÀI KHOẢN TÙY CHỌN', 'Chào mừng trở lại': 'Welcome back', 'Tạo tài khoản': 'Create account', 'Không cần tài khoản để xem dữ liệu Tournament và Elo. Đăng nhập nếu bạn có quyền quản lý hoặc muốn sử dụng các tiện ích dành cho tài khoản.': 'You do not need an account to view Tournament and Elo data. Sign in if you manage the project or want account features.', 'Email': 'Email', 'Mật khẩu': 'Password', 'Đang xử lý…': 'Processing…', 'Đăng nhập': 'Sign in', 'Chưa có tài khoản? Đăng ký': 'No account yet? Register', 'Đã có tài khoản? Đăng nhập': 'Already have an account? Sign in',
  'Đã lưu bản nháp Final List và thứ hạng.': 'Final List and placements saved as a draft.', 'Final List chưa có Unit nào.': 'The Final List has no Units.', 'Hãy nhập thứ hạng hợp lệ (số nguyên từ 1 trở lên) cho tất cả Unit trong Final List.': 'Enter a valid placement (positive integer) for every Unit in the Final List.', 'Correction reason is required.': 'Correction reason is required.', 'There are no changes to save.': 'There are no changes to save.', 'Every Unit needs a valid positive integer placement.': 'Every Unit needs a valid positive integer placement.', 'Không tìm thấy Match Round 4 để gợi ý Final List. Bạn có thể thêm Unit thủ công.': 'No Round 4 Matches were found to suggest a Final List. You can add Units manually.', 'Correction History': 'Lịch sử chỉnh sửa',
  'Tài khoản hiện tại là Viewer.': 'The current account is a Viewer.', 'ADMIN': 'ADMIN', 'VIEWER': 'VIEWER', 'Season': 'Season', 'Round': 'Round', 'Match': 'Match', 'Unit': 'Unit', 'Champion': 'Quán quân', 'Runner-up': 'Á quân',
}

const reverseTranslations = Object.fromEntries(Object.entries(translations).map(([en, vi]) => [vi, en]))
function detectLocale(): Locale {
  if (typeof window === 'undefined') return 'en'
  const stored = window.localStorage.getItem('tabs-locale')
  if (stored === 'en' || stored === 'vi') return stored
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language]
  return languages.some((language) => language.toLowerCase().startsWith('vi')) ? 'vi' : 'en'
}
const LocaleContext = createContext<LocaleContextValue | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(detectLocale)
  const setLocale = (next: Locale) => {
    window.localStorage.setItem('tabs-locale', next)
    setLocaleState(next)
  }
  const value = useMemo<LocaleContextValue>(() => ({
    locale, setLocale,
    t: (input: string) => locale === 'en' ? (reverseTranslations[input] ?? input) : (translations[input] ?? input),
  }), [locale])
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale() {
  const value = useContext(LocaleContext)
  if (!value) throw new Error('useLocale must be used inside I18nProvider')
  return value
}

/** Translates rendered text and common accessibility/form attributes without changing data values. */
export function LocalizedTree({ children }: { children: ReactNode }) {
  const { t } = useLocale()
  const visit = (node: ReactNode): ReactNode => {
    if (typeof node === 'string') return t(node)
    if (Array.isArray(node)) return node.map((child, index) => <React.Fragment key={index}>{visit(child)}</React.Fragment>)
    if (React.isValidElement(node)) {
      const props = node.props as Record<string, unknown>
      const nextProps: Record<string, unknown> = {}
      for (const key of ['placeholder', 'aria-label', 'title']) {
        if (typeof props[key] === 'string') nextProps[key] = t(props[key] as string)
      }
      if (props.children !== undefined) nextProps.children = visit(props.children as ReactNode)
      return React.cloneElement(node, nextProps)
    }
    return node
  }
  return <>{visit(children)}</>
}
