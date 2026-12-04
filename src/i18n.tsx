import React, { createContext, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

export type Locale = 'en' | 'vi'
type LocaleContextValue = { locale: Locale; setLocale: (locale: Locale) => void; t: (value: string) => string }

const translations: Record<string, string> = {
  TOURNAMENT:'GIẢI ĐẤU', INFORMATION:'THÔNG TIN', MANAGEMENT:'QUẢN LÝ', PROJECT:'DỰ ÁN', ACCOUNT:'TÀI KHOẢN',
  Overview:'Tổng quan', Results:'Kết quả', 'Unit Roster':'Danh sách Unit', Experiment:'Thí nghiệm', 'Elo Ratings':'Điểm Elo', Titles:'Danh hiệu', Imports:'Nhập dữ liệu', 'About Us':'Về chúng tôi', Resources:'Tài liệu', Profile:'Tài khoản', 'Sign in / Register':'Đăng nhập / Đăng ký',
  'Live database':'Cơ sở dữ liệu trực tuyến','Synced from Supabase':'Đồng bộ từ Supabase','TARGET SEASON':'SEASON ĐÍCH','ALL SEASONS':'TẤT CẢ SEASON','GLOBAL RECORDS':'HỒ SƠ TOÀN CỤC',
  'TABS · TOURNAMENT TRACKER':'TABS · THEO DÕI GIẢI ĐẤU','SUPABASE DATA':'DỮ LIỆU SUPABASE','Season-specific data':'Dữ liệu theo Season','All-time ratings and history across every Season':'Điểm Elo và lịch sử qua tất cả Season','Current official Titles and achievements across all Seasons':'Danh hiệu và thành tích chính thức qua tất cả Season','The people behind this project':'Những người thực hiện dự án','Manage your access to the workspace':'Quản lý quyền truy cập','A long-running solo battle experiment in TABS':'Thí nghiệm chiến đấu solo dài hạn trong TABS',
  MATCHES:'SỐ MATCH','ROUNDS COMPLETED':'ROUND ĐÃ HOÀN THÀNH','SEASON UNITS':'UNIT TRONG SEASON','ALL-TIME RATED MATCHES':'MATCH ĐƯỢC TÍNH ELO','Official records in this season':'Bản ghi chính thức trong Season này','Season progress':'Tiến độ Season','units in global roster':'Unit trong danh sách toàn cục','Continuous Elo across Seasons':'Elo tích lũy xuyên Season',
  'SEASON STRUCTURE':'CẤU TRÚC SEASON','Round breakdown':'Tổng quan Round','official match records':'Match chính thức','matches':'Match','Chọn một Round để mở danh sách Match đã lọc.':'Select a Round to view its filtered Match list.','LEADERBOARD':'BẢNG XẾP HẠNG','Top Elo units':'Top Unit theo Elo','View leaderboard →':'Xem bảng xếp hạng →',RANK:'HẠNG',UNIT:'UNIT',RATING:'ĐIỂM', 'W-D-L':'THẮNG-HÒA-THUA','RECENT ACTIVITY':'HOẠT ĐỘNG GẦN ĐÂY','Match records preview':'Xem trước kết quả Match','All matches →':'Tất cả Match →',
  'OFFICIAL TOURNAMENT DATA':'DỮ LIỆU GIẢI ĐẤU CHÍNH THỨC','All match records':'Tất cả kết quả Match','All rounds':'Tất cả Round','Close profile ×':'Đóng hồ sơ ×','CURRENT ELO':'ELO HIỆN TẠI','Provisional':'Tạm tính','All-time rating':'Điểm Elo toàn thời gian','Rated Matches':'Match được tính Elo','All-time record':'Thành tích toàn thời gian','PEAK ELO':'ELO CAO NHẤT','Highest recorded rating':'Điểm cao nhất từng đạt',
  'ELO PROGRESSION':'DIỄN BIẾN ELO','History across Seasons':'Lịch sử qua các Season','Round updates':'lần cập nhật Round','Trục X: Season / Round':'X-axis: Season / Round','Chọn điểm để mở Round':'Select a point to open its Round','Chưa có dữ liệu Elo history cho Unit này.':'No Elo history is available for this Unit.','MATCH HISTORY':'LỊCH SỬ MATCH','Opponents across Seasons':'Đối thủ qua các Season','Search opponent…':'Tìm đối thủ…','Đang tải lịch sử Match…':'Loading Match history…','No opponents match your search.':'No opponents match your search.','Chưa có Match History cho Unit này.':'No Match History is available for this Unit.','Not rated':'Không tính Elo',
  'GLOBAL ROSTER':'DANH SÁCH UNIT TOÀN CỤC','All units':'Tất cả Unit','SEASON STATUS':'TRẠNG THÁI SEASON','ALL-TIME RATING':'ĐIỂM ELO TOÀN THỜI GIAN','Official Elo leaderboard':'Bảng xếp hạng Elo chính thức','Search units…':'Tìm Unit…','All-time Elo tiếp tục tích lũy xuyên suốt các Season.':'All-time Elo continues to accumulate across Seasons.',PEAK:'CAO NHẤT',STATUS:'TRẠNG THÁI','Chọn Unit để mở hồ sơ và Elo history xuyên Season.':'Select a Unit to open its profile and Elo history across Seasons.',
  'MATCH DETAIL':'CHI TIẾT MATCH',ROUND:'ROUND','Unknown Unit':'Unit không xác định','No advancement':'Không có Unit đi tiếp',Draw:'Hòa','No Match nào trong bộ lọc này.':'No Matches match this filter.',
  'THE EXPERIMENT':'THÍ NGHIỆM','Finding the strongest solo Unit in TABS':'Tìm Unit solo mạnh nhất trong TABS','ABOUT THE PROJECT':'VỀ DỰ ÁN','Managed by Team Cats':'Được quản lý bởi Team Cats','CSV import history':'Lịch sử nhập CSV','SOURCE FILES & AUDIT LOG':'TỆP NGUỒN & NHẬT KÝ KIỂM TOÁN','IMPORT DETAIL':'CHI TIẾT IMPORT',FILE:'TỆP',TOTAL:'TỔNG',VALID:'HỢP LỆ',UNRESOLVED:'CHƯA XỬ LÝ','IMPORTED AT':'THỜI ĐIỂM IMPORT',ACTIONS:'THAO TÁC','Chỉ Admin mới có quyền import CSV. Tài khoản hiện tại là Viewer.':'Only Admins can import CSV. The current account is a Viewer.','Chưa có lịch sử import cho Season này.':'No import history for this Season.','Chỉ nhận .csv · tối đa 5 MB':'CSV files only · 5 MB maximum','Nhấn để thay file':'Click to replace file','Import và tạo Season mới':'Import and create a new Season','Đang import…':'Importing…','Đang đồng bộ dữ liệu từ Supabase…':'Syncing data from Supabase…','Chưa có Season nào trong database.':'No Seasons are available in the database.',
  'TITLES & ACHIEVEMENTS':'DANH HIỆU & THÀNH TÍCH','Titles & Achievements':'Danh hiệu & Thành tích','Đang tải danh hiệu và thành tích…':'Loading titles and achievements…','CURRENT TITLE · HIGHEST EVER':'DANH HIỆU HIỆN TẠI · CAO NHẤT TỪNG ĐẠT','No confirmed awards yet.':'Chưa có danh hiệu hoặc thành tích được xác nhận.','Title history':'Lịch sử danh hiệu','Tournament achievements':'Thành tích giải đấu','TOURNAMENT HONOURS':'VINH DANH GIẢI ĐẤU','Title & Achievement System':'Hệ thống Danh hiệu & Thành tích','Officially confirmed':'Đã xác nhận chính thức','Awaiting confirmation':'Chờ xác nhận',
  'Title chỉ đến từ Tournament, không đến từ Elo. Mỗi Unit giữ một Title cao nhất từng đạt; Title chỉ nâng cấp theo CM → UM → FM → TM. Achievements được lưu riêng theo từng Season.':'Titles are awarded by Tournament results, not Elo. Each Unit retains its highest Title; upgrades follow CM → UM → FM → TM. Achievements are recorded separately for each Season.',
  'ADMIN WORKFLOW':'QUY TRÌNH ADMIN','Review Season Final List':'Duyệt Final List của Season','Correct Awards':'Sửa danh hiệu','Đang tải Final List…':'Loading Final List…','Review Season':'Season cần duyệt','Add Unit to Final List':'Thêm Unit vào Final List','Choose a Season Unit…':'Chọn Unit trong Season…','Add Unit':'Thêm Unit','R4 POINTS':'ĐIỂM ROUND 4',PLACEMENT:'THỨ HẠNG',AWARD:'DANH HIỆU',Pending:'Chờ xử lý',Remove:'Xóa','Admin notes':'Ghi chú Admin','Correction reason (required)':'Lý do chỉnh sửa (bắt buộc)','Explain why this confirmed Final List needs correction…':'Giải thích lý do cần chỉnh sửa Final List đã xác nhận…','Before / After preview':'So sánh trước / sau',BEFORE:'TRƯỚC',AFTER:'SAU','Not in Final List':'Không có trong Final List','No changes yet.':'Chưa có thay đổi.','Cancel correction':'Hủy chỉnh sửa','Saving correction…':'Đang lưu chỉnh sửa…','Confirm correction':'Xác nhận chỉnh sửa','Save draft':'Lưu bản nháp','Confirming…':'Đang xác nhận…','Confirm Final List & Award Titles':'Xác nhận Final List & Trao danh hiệu',
  'Viewer có thể xem danh hiệu và kết quả đã xác nhận, nhưng không thể sửa hoặc xác nhận Final List.':'Viewers can see confirmed titles and results, but cannot edit or confirm the Final List.','Chỉ Season có trạng thái completed mới được xác nhận danh hiệu.':'Only completed Seasons can have their awards confirmed.','AUDIT TRAIL':'NHẬT KÝ KIỂM TOÁN','Correction History':'Lịch sử chỉnh sửa','GLOBAL TITLE HOLDERS':'CÁC DANH HIỆU TOÀN CỤC','Current Titles':'Danh hiệu hiện tại','PERMANENT RECORDS':'HỒ SƠ LƯU TRỮ','Tournament Achievements':'Thành tích giải đấu','Achievements sẽ xuất hiện tại đây sau khi Admin xác nhận một Season.':'Achievements will appear here after an Admin confirms a Season.',
  'Đăng nhập thành công.':'Signed in successfully.','Tạo tài khoản thành công. Nếu cần xác nhận email, hãy kiểm tra hộp thư nhé.':'Account created. If email confirmation is required, please check your inbox.','Đã có lỗi xảy ra. Vui lòng thử lại.':'Something went wrong. Please try again.','Đang kiểm tra tài khoản…':'Checking account…','Chưa kết nối Supabase':'Supabase is not connected','Hãy kiểm tra Supabase URL và publishable key trong biến môi trường của website.':'Check the Supabase URL and publishable key in the website environment variables.','SIGNED IN':'ĐÃ ĐĂNG NHẬP','Your account':'Tài khoản của bạn','Đăng xuất':'Sign out','OPTIONAL ACCOUNT':'TÀI KHOẢN TÙY CHỌN','Chào mừng trở lại':'Welcome back','Tạo tài khoản':'Create account','Không cần tài khoản để xem dữ liệu Tournament và Elo. Đăng nhập nếu bạn có quyền quản lý hoặc muốn sử dụng các tiện ích dành cho tài khoản.':'You do not need an account to view Tournament and Elo data. Sign in if you manage the project or want account features.',Email:'Email','Mật khẩu':'Password','Đang xử lý…':'Processing…','Đăng nhập':'Sign in','Chưa có tài khoản? Đăng ký':'No account yet? Register','Đã có tài khoản? Đăng nhập':'Already have an account? Sign in',
  'Đã lưu bản nháp Final List và thứ hạng.':'Final List and placements saved as a draft.','Final List chưa có Unit nào.':'The Final List has no Units.','Hãy nhập thứ hạng hợp lệ (số nguyên từ 1 trở lên) cho tất cả Unit trong Final List.':'Enter a valid placement (positive integer) for every Unit in the Final List.','Correction reason is required.':'Correction reason is required.','There are no changes to save.':'There are no changes to save.','Every Unit needs a valid positive integer placement.':'Every Unit needs a valid positive integer placement.','Không tìm thấy Match Round 4 để gợi ý Final List. Bạn có thể thêm Unit thủ công.':'No Round 4 Matches were found to suggest a Final List. You can add Units manually.',
  'Tài khoản hiện tại là Viewer.':'The current account is a Viewer.',ADMIN:'ADMIN',VIEWER:'VIEWER',Season:'Season',Round:'Round',Match:'Match',Unit:'Unit',Champion:'Quán quân','Runner-up':'Á quân',
  'No confirmed awards yet':'Chưa có danh hiệu được xác nhận','No Season selected':'Chưa chọn Season','Top 1':'Top 1','Top 2':'Top 2','Top 3':'Top 3','Other Final List Units':'Các Unit còn lại trong Final List','Final List được gợi ý từ các Unit xuất hiện trong Round 4. Placement ban đầu được tính theo tổng điểm Battle (Win = 1, Draw = 0,5, Loss = 0); các Unit đồng điểm tự động có shared placement. Admin vẫn cần rà soát danh sách, bổ sung Unit nhận Bye nếu thiếu và kiểm tra thứ hạng trước khi xác nhận.':'The Final List is suggested from Units appearing in Round 4. Initial placements use total Battle points (Win = 1, Draw = 0.5, Loss = 0); tied Units share a placement. Admin should review the list, add any missing Bye Units, and verify placements before confirmation.',
  'Correction reason is required.':'Correction reason is required.','There are no changes yet.':'There are no changes yet.','No changes yet.':'Chưa có thay đổi.','No confirmed awards yet.':'Chưa có danh hiệu hoặc thành tích được xác nhận.',
}

Object.assign(translations, {
  'SEASON':'SEASON','TABS · SOLO UNIT':'TABS · UNIT ĐƠN','View ': 'Xem ',
  'Showing ':'Đang hiển thị ',' of ':' trên tổng số ',' units.':' Unit.',' matches':' Match',
  'Trục Y: ':'Y-axis: ','Rank among ':'Hạng trong số ',' Units':' Unit','View leaderboard →':'Xem bảng xếp hạng →',
  'View ':'Xem ',' wins':' thắng','Draws: ':'Số lượt hòa: ','Status: ':'Trạng thái: ','Notes: ':'Ghi chú: ','Units: ':'Số Unit: ','Budget: ':'Ngân sách: ',
  'The experiment is ongoing. Results are updated as new Seasons are completed.':'Thí nghiệm vẫn đang diễn ra. Kết quả được cập nhật khi các Season mới hoàn thành.',
  'Each Season runs a structured tournament to determine which Units advance and reach the Final List.':'Mỗi Season tổ chức một giải đấu có cấu trúc để xác định các Unit đi tiếp và góp mặt trong Final List.',
  'All-time Elo tracks competitive strength across Seasons without resetting ratings.':'Elo toàn thời gian theo dõi sức mạnh cạnh tranh qua các Season mà không đặt lại điểm.',
  'Official honours are awarded from confirmed Tournament placements, separately from Elo.':'Danh hiệu chính thức được trao dựa trên thứ hạng Tournament đã xác nhận, độc lập với Elo.',
  'TABS Experiments is a long-running project that compares units in Totally Accurate Battle Simulator through controlled solo battles.':'TABS Experiments là dự án dài hạn so sánh các Unit trong Totally Accurate Battle Simulator thông qua những trận solo có kiểm soát.',
  'TABS Experiments tracks and records battle experiment results in Totally Accurate Battle Simulator (TABS), including Tournament, Unit Rankings and Elo Ratings.':'TABS Experiments theo dõi và lưu trữ kết quả thí nghiệm chiến đấu trong Totally Accurate Battle Simulator (TABS), bao gồm Tournament, xếp hạng Unit và điểm Elo.',
  'An independent project built around curiosity, competition and careful record-keeping.':'Một dự án độc lập được xây dựng từ sự tò mò, tinh thần cạnh tranh và việc lưu trữ kết quả cẩn thận.',
  'Admin chọn CSV theo mẫu TABS. Hệ thống kiểm tra dữ liệu, lưu nguyên file gốc vào bucket riêng tư, sau đó tạo Season và cập nhật Elo trong transaction. Lịch sử import cho phép tải lại file và xem từng unresolved row.':'Admin selects a CSV that follows the TABS template. The system validates the data, stores the original file in a private bucket, then creates a Season and updates Elo in a transaction. Import history allows the original file to be downloaded and unresolved rows to be reviewed.',
  'Chọn tệp CSV Season':'Select a Season CSV file','Tệp CSV không được vượt quá 5 MB.':'CSV files must not exceed 5 MB.','Đã nhập ':'Imported ','Đã lưu file CSV gốc cho ':'Saved the original CSV for ','Không thể lưu file CSV gốc.':'Could not save the original CSV file.','Không thể tải file CSV gốc.':'Could not download the original CSV file.',
  'Không thể tải Season: ':'Could not load Season: ','Không thể tải dữ liệu Season: ':'Could not load Season data: ','Không thể tải Match: ':'Could not load Matches: ','Không thể tải Match History: ':'Could not load Match History: ','Supabase chưa được cấu hình. Hãy kiểm tra biến môi trường của website.':'Supabase is not configured. Check the website environment variables.','Không xác định được tài khoản Admin.':'Could not identify the Admin account.',
  'Chỉ Admin mới có quyền import CSV.':'Only Admins can import CSV.','Chỉ Admin mới có quyền import CSV. Tài khoản hiện tại là Viewer.':'Only Admins can import CSV. The current account is a Viewer.','Chưa có Season nào trong database.':'No Seasons are available in the database.',
  'Đã xác nhận thành tích cho ':'Confirmed awards for ',' Unit; ':' Units; ',' Title được cấp hoặc nâng cấp.':' Titles awarded or upgraded.','Đã cập nhật Final List và tính lại Title cho ':'Updated the Final List and recalculated Titles for ',' Unit. Audit history đã được lưu.':' Units. The audit history has been saved.',
  'Season này đã được xác nhận ngày ':'This Season was confirmed on ','. Mọi thay đổi sau xác nhận sẽ được lưu vào audit history.':'. Any changes after confirmation are recorded in the audit history.',
  'Final List được gợi ý từ các Unit xuất hiện trong Round 4. Placement ban đầu được tính theo tổng điểm Battle (Win = 1, Draw = 0,5, Loss = 0); các Unit đồng điểm tự động có shared placement. Admin vẫn cần rà soát danh sách, bổ sung Unit nhận Bye nếu thiếu và kiểm tra thứ hạng trước khi xác nhận.':'The Final List is suggested from Units appearing in Round 4. Initial placements use total Battle points (Win = 1, Draw = 0.5, Loss = 0); tied Units share a placement. Admin should review the list, add any missing Bye Units, and verify placements before confirmation.',
  'Ghi chú xác nhận, shared placements hoặc trường hợp Bye…':'Notes about confirmation, shared placements or Bye cases…','Đã lưu bản nháp Final List và thứ hạng.':'Final List and placements saved as a draft.','Final List chưa có Unit nào.':'The Final List has no Units.','Hãy nhập thứ hạng hợp lệ (số nguyên từ 1 trở lên) cho tất cả Unit trong Final List.':'Enter a valid placement (positive integer) for every Unit in the Final List.','Không tìm thấy Match Round 4 để gợi ý Final List. Bạn có thể thêm Unit thủ công.':'No Round 4 Matches were found to suggest a Final List. You can add Units manually.',
  'Đang tải Final List…':'Loading Final List…','Đang tải danh hiệu và thành tích…':'Loading titles and achievements…','Đang đồng bộ dữ liệu từ Supabase…':'Syncing data from Supabase…','Đang tải lịch sử Match…':'Loading Match history…',
  'Chưa có Unit nào được phong Title chính thức.':'No Units have received an official Title yet.','Achievements sẽ xuất hiện tại đây sau khi Admin xác nhận một Season.':'Achievements will appear here after an Admin confirms a Season.',
  'Chưa có Match nào trong bộ lọc này.':'No Matches match this filter.','Chưa có lịch sử import cho Season này.':'No import history is available for this Season.','Import này không có unresolved records.':'This import has no unresolved records.',
  'Không thể import — cần sửa ':'Import blocked — fix ',' lỗi:':' errors:',' cảnh báo:':' warnings:','Kiểm tra cấu trúc và dữ liệu cơ bản thành công. Có thể import.':'Structure and basic data checks passed. Ready to import.','…và ':'…and ',' lỗi khác':' other errors',
  'Download CSV':'Tải CSV','Attach CSV':'Đính kèm CSV','Hide details':'Ẩn chi tiết','Details':'Chi tiết','Archived':'Đã lưu trữ','Not archived':'Chưa lưu trữ','Original CSV archived in private Storage.':'CSV gốc đã được lưu trong Storage riêng tư.','Original CSV has not been archived yet.':'CSV gốc chưa được lưu trữ.',
  'No Season selected':'Chưa chọn Season','No confirmed awards yet':'Chưa có danh hiệu được xác nhận','Choose a target Season for imports':'Chọn Season đích để import','Import destination · ':'Đích import · ',
  'No opponents match your search.':'Không có đối thủ phù hợp với tìm kiếm.','Search unit name or ID…':'Tìm tên Unit hoặc ID…','Search opponent…':'Tìm đối thủ…','Search opponents in Match History':'Tìm đối thủ trong lịch sử Match',
  'Established':'Đã xác lập','Not selected':'Chưa tham gia','UNDECIDED':'CHƯA PHÂN ĐỊNH','WIN':'THẮNG','LOSS':'THUA','DRAW':'HÒA',
  'Before':'Trước','After':'Sau','Other Final List Units':'Các Unit còn lại trong Final List','Candidate Master':'Candidate Master','Unit Master':'Unit Master','Faction Master':'Faction Master','TABS Master':'TABS Master',
  'No confirmed awards yet.':'Chưa có danh hiệu hoặc thành tích được xác nhận.','No changes yet.':'Chưa có thay đổi.','Cancel correction':'Hủy chỉnh sửa','Confirm correction':'Xác nhận chỉnh sửa','Correction reason is required.':'Correction reason is required.','There are no changes to save.':'There are no changes to save.','Every Unit needs a valid positive integer placement.':'Every Unit needs a valid positive integer placement.',
})

Object.assign(translations, {
  LANGUAGE:'NGÔN NGỮ', Rounds:'Round', Matches:'Match', Units:'Unit', Unresolved:'Chưa xử lý', 'Load 10 more':'Tải thêm 10',
  '01 · Tournament':'01 · Giải đấu','02 · Elo Ratings':'02 · Điểm Elo','03 · Titles & Achievements':'03 · Danh hiệu & Thành tích',
  'CSV ROW':'DÒNG CSV',REASON:'LÝ DO',IDA:'ID A',IDB:'ID B','UNIT A':'UNIT A','UNIT B':'UNIT B',
  'Close ×':'Đóng ×','Experiments · TABS project':'Experiments · Dự án TABS','Official data · Supabase workspace':'Dữ liệu chính thức · Supabase workspace',
  'All matches →':'Tất cả Match →','All rounds':'Tất cả Round','View leaderboard →':'Xem bảng xếp hạng →',
  'Search unit name or ID…':'Tìm tên Unit hoặc ID…','Search opponent…':'Tìm đối thủ…','Search opponents in Match History':'Tìm đối thủ trong lịch sử Match',
  'Units: ':'Số Unit: ','Budget: ':'Ngân sách: ','Draws: ':'Số lượt hòa: ','Status: ':'Trạng thái: ','Notes: ':'Ghi chú: ',
  'Season data':'Dữ liệu Season','Import destination · ':'Đích import · ','Choose a target Season for imports':'Chọn Season đích để import',
  'View ':'Xem ',' wins':' thắng','Showing ':'Đang hiển thị ',' of ':' trên tổng số ',' matches':' Match',
  'WIN':'THẮNG','LOSS':'THUA','DRAW':'HÒA','UNDECIDED':'CHƯA PHÂN ĐỊNH',
  'Not selected':'Chưa tham gia','Established':'Đã xác lập','Adjudicated':'Được phân xử','Pending':'Chờ xử lý',
  'Select a Round to view its filtered Match list.':'Chọn Round để xem danh sách Match đã lọc.',
  'No Matches match this filter.':'Không có Match phù hợp với bộ lọc này.',
  'TABS · SOLO UNIT':'TABS · UNIT ĐƠN','TABS · TOURNAMENT TRACKER':'TABS · THEO DÕI GIẢI ĐẤU',
})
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
  const setLocale = (next: Locale) => { window.localStorage.setItem('tabs-locale', next); setLocaleState(next) }
  const value = useMemo<LocaleContextValue>(() => ({ locale, setLocale, t: (input) => locale === 'en' ? (reverseTranslations[input] ?? input) : (translations[input] ?? input) }), [locale])
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}
export function useLocale() {
  const value = useContext(LocaleContext)
  if (!value) throw new Error('useLocale must be used inside I18nProvider')
  return value
}
export function LocalizedTree({ children }: { children: ReactNode }) {
  const { t } = useLocale()
  const visit = (node: ReactNode): ReactNode => {
    if (typeof node === 'string') return t(node)
    if (Array.isArray(node)) return node.map((child, index) => <React.Fragment key={index}>{visit(child)}</React.Fragment>)
    if (React.isValidElement(node)) {
      const props = node.props as Record<string, unknown>
      const nextProps: Record<string, unknown> = {}
      for (const key of ['placeholder', 'aria-label', 'title']) if (typeof props[key] === 'string') nextProps[key] = t(props[key] as string)
      if (props.children !== undefined) nextProps.children = visit(props.children as ReactNode)
      return React.cloneElement(node, nextProps)
    }
    return node
  }
  return <>{visit(children)}</>
}
