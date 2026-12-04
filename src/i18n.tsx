import React, { createContext, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

export type Locale = 'en' | 'vi'
type LocaleContextValue = { locale: Locale; setLocale: (locale: Locale) => void; t: (value: string) => string }

const translations: Record<string, string> = {

}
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

}) = Object.fromEntries(Object.entries(translations).map(([en, vi]) => [vi, en]))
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
