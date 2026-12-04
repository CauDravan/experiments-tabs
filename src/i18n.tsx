import React, { createContext, useContext, useMemo, useState, useEffect } from 'react'
import type { ReactNode } from 'react'

export type Locale = 'en' | 'vi'
type LocaleContextValue = { locale: Locale; setLocale: (locale: Locale) => void; t: (key: string, values?: Record<string, string | number>) => string }

const messages: Record<string, Record<Locale, string>> = {
  "ui.tournament": {
    "en": "TOURNAMENT",
    "vi": "GIẢI ĐẤU"
  },
  "ui.information": {
    "en": "INFORMATION",
    "vi": "THÔNG TIN"
  },
  "ui.management": {
    "en": "MANAGEMENT",
    "vi": "QUẢN LÝ"
  },
  "ui.project": {
    "en": "PROJECT",
    "vi": "DỰ ÁN"
  },
  "ui.account": {
    "en": "ACCOUNT",
    "vi": "TÀI KHOẢN"
  },
  "ui.overview": {
    "en": "Overview",
    "vi": "Tổng quan"
  },
  "ui.results": {
    "en": "Results",
    "vi": "Kết quả"
  },
  "ui.unit.roster": {
    "en": "Unit Roster",
    "vi": "Danh sách Unit"
  },
  "ui.experiment": {
    "en": "Experiment",
    "vi": "Thí nghiệm"
  },
  "ui.elo.ratings": {
    "en": "Elo Ratings",
    "vi": "Điểm Elo"
  },
  "ui.titles": {
    "en": "Titles",
    "vi": "Danh hiệu"
  },
  "ui.imports": {
    "en": "Imports",
    "vi": "Nhập dữ liệu"
  },
  "ui.about.us": {
    "en": "About Us",
    "vi": "Về chúng tôi"
  },
  "ui.resources": {
    "en": "Resources",
    "vi": "Tài liệu"
  },
  "ui.profile": {
    "en": "Profile",
    "vi": "Tài khoản"
  },
  "ui.sign.in.register": {
    "en": "Sign in / Register",
    "vi": "Đăng nhập / Đăng ký"
  },
  "ui.live.database": {
    "en": "Live database",
    "vi": "Cơ sở dữ liệu trực tuyến"
  },
  "ui.synced.from.supabase": {
    "en": "Synced from Supabase",
    "vi": "Đồng bộ từ Supabase"
  },
  "ui.target.season": {
    "en": "TARGET SEASON",
    "vi": "SEASON ĐÍCH"
  },
  "ui.all.seasons": {
    "en": "ALL SEASONS",
    "vi": "TẤT CẢ SEASON"
  },
  "ui.global.records": {
    "en": "GLOBAL RECORDS",
    "vi": "HỒ SƠ TOÀN CỤC"
  },
  "ui.tabs.tournament.tracker": {
    "en": "TABS · TOURNAMENT TRACKER",
    "vi": "TABS · THEO DÕI GIẢI ĐẤU"
  },
  "ui.supabase.data": {
    "en": "SUPABASE DATA",
    "vi": "DỮ LIỆU SUPABASE"
  },
  "ui.season.specific.data": {
    "en": "Season-specific data",
    "vi": "Dữ liệu theo Season"
  },
  "ui.all.time.ratings.and.history.across.every.season": {
    "en": "All-time ratings and history across every Season",
    "vi": "Điểm Elo và lịch sử qua tất cả Season"
  },
  "ui.current.official.titles.and.achievements.across.all.seasons": {
    "en": "Current official Titles and achievements across all Seasons",
    "vi": "Danh hiệu và thành tích chính thức qua tất cả Season"
  },
  "ui.the.people.behind.this.project": {
    "en": "The people behind this project",
    "vi": "Những người thực hiện dự án"
  },
  "ui.manage.your.access.to.the.workspace": {
    "en": "Manage your access to the workspace",
    "vi": "Quản lý quyền truy cập"
  },
  "ui.a.long.running.solo.battle.experiment.in.tabs": {
    "en": "A long-running solo battle experiment in TABS",
    "vi": "Thí nghiệm chiến đấu solo dài hạn trong TABS"
  },
  "ui.matches": {
    "en": "MATCHES",
    "vi": "SỐ MATCH"
  },
  "ui.rounds.completed": {
    "en": "ROUNDS COMPLETED",
    "vi": "ROUND ĐÃ HOÀN THÀNH"
  },
  "ui.season.units": {
    "en": "SEASON UNITS",
    "vi": "UNIT TRONG SEASON"
  },
  "ui.all.time.rated.matches": {
    "en": "ALL-TIME RATED MATCHES",
    "vi": "MATCH ĐƯỢC TÍNH ELO"
  },
  "ui.official.records.in.this.season": {
    "en": "Official records in this season",
    "vi": "Bản ghi chính thức trong Season này"
  },
  "ui.season.progress": {
    "en": "Season progress",
    "vi": "Tiến độ Season"
  },
  "ui.units.in.global.roster": {
    "en": "units in global roster",
    "vi": "Unit trong danh sách toàn cục"
  },
  "ui.continuous.elo.across.seasons": {
    "en": "Continuous Elo across Seasons",
    "vi": "Elo tích lũy xuyên Season"
  },
  "ui.season.structure": {
    "en": "SEASON STRUCTURE",
    "vi": "CẤU TRÚC SEASON"
  },
  "ui.round.breakdown": {
    "en": "Round breakdown",
    "vi": "Tổng quan Round"
  },
  "ui.official.match.records": {
    "en": "official match records",
    "vi": "Match chính thức"
  },
  "ui.matches.1": {
    "en": "matches",
    "vi": "Match"
  },
  "ui.select.a.round.to.view.its.filtered.match.list": {
    "en": "Select a Round to view its filtered Match list.",
    "vi": "Chọn một Round để xem danh sách Match đã lọc."
  },
  "ui.leaderboard": {
    "en": "LEADERBOARD",
    "vi": "BẢNG XẾP HẠNG"
  },
  "ui.top.elo.units": {
    "en": "Top Elo units",
    "vi": "Top Unit theo Elo"
  },
  "ui.view.leaderboard": {
    "en": "View leaderboard →",
    "vi": "Xem bảng xếp hạng →"
  },
  "ui.rank": {
    "en": "RANK",
    "vi": "HẠNG"
  },
  "ui.rating": {
    "en": "RATING",
    "vi": "ĐIỂM"
  },
  "ui.w.d.l": {
    "en": "W-D-L",
    "vi": "THẮNG-HÒA-THUA"
  },
  "ui.recent.activity": {
    "en": "RECENT ACTIVITY",
    "vi": "HOẠT ĐỘNG GẦN ĐÂY"
  },
  "ui.match.records.preview": {
    "en": "Match records preview",
    "vi": "Xem trước kết quả Match"
  },
  "ui.all.matches": {
    "en": "All matches →",
    "vi": "Tất cả Match →"
  },
  "ui.official.tournament.data": {
    "en": "OFFICIAL TOURNAMENT DATA",
    "vi": "DỮ LIỆU GIẢI ĐẤU CHÍNH THỨC"
  },
  "ui.all.match.records": {
    "en": "All match records",
    "vi": "Tất cả kết quả Match"
  },
  "ui.all.rounds": {
    "en": "All rounds",
    "vi": "Tất cả Round"
  },
  "ui.close.profile": {
    "en": "Close profile ×",
    "vi": "Đóng hồ sơ ×"
  },
  "ui.current.elo": {
    "en": "CURRENT ELO",
    "vi": "ELO HIỆN TẠI"
  },
  "ui.provisional": {
    "en": "Provisional",
    "vi": "Tạm tính"
  },
  "ui.all.time.rating": {
    "en": "All-time rating",
    "vi": "Điểm Elo toàn thời gian"
  },
  "ui.rated.matches": {
    "en": "Rated Matches",
    "vi": "Match được tính Elo"
  },
  "ui.all.time.record": {
    "en": "All-time record",
    "vi": "Thành tích toàn thời gian"
  },
  "ui.peak.elo": {
    "en": "PEAK ELO",
    "vi": "ELO CAO NHẤT"
  },
  "ui.highest.recorded.rating": {
    "en": "Highest recorded rating",
    "vi": "Điểm cao nhất từng đạt"
  },
  "ui.elo.progression": {
    "en": "ELO PROGRESSION",
    "vi": "DIỄN BIẾN ELO"
  },
  "ui.history.across.seasons": {
    "en": "History across Seasons",
    "vi": "Lịch sử qua các Season"
  },
  "ui.round.updates": {
    "en": "Round updates",
    "vi": "lần cập nhật Round"
  },
  "ui.x.axis.season.round": {
    "en": "X-axis: Season / Round",
    "vi": "Trục X: Season / Round"
  },
  "ui.select.a.point.to.open.its.round": {
    "en": "Select a point to open its Round",
    "vi": "Chọn điểm để mở Round"
  },
  "ui.no.elo.history.is.available.for.this.unit": {
    "en": "No Elo history is available for this Unit.",
    "vi": "Chưa có dữ liệu Elo history cho Unit này."
  },
  "ui.match.history": {
    "en": "MATCH HISTORY",
    "vi": "LỊCH SỬ MATCH"
  },
  "ui.opponents.across.seasons": {
    "en": "Opponents across Seasons",
    "vi": "Đối thủ qua các Season"
  },
  "ui.search.opponent": {
    "en": "Search opponent…",
    "vi": "Tìm đối thủ…"
  },
  "ui.loading.match.history": {
    "en": "Loading Match history…",
    "vi": "Đang tải lịch sử Match…"
  },
  "ui.no.match.history.is.available.for.this.unit": {
    "en": "No Match History is available for this Unit.",
    "vi": "Chưa có Match History cho Unit này."
  },
  "ui.not.rated": {
    "en": "Not rated",
    "vi": "Không tính Elo"
  },
  "ui.global.roster": {
    "en": "GLOBAL ROSTER",
    "vi": "DANH SÁCH UNIT TOÀN CỤC"
  },
  "ui.all.units": {
    "en": "All units",
    "vi": "Tất cả Unit"
  },
  "ui.season.status": {
    "en": "SEASON STATUS",
    "vi": "TRẠNG THÁI SEASON"
  },
  "ui.all.time.rating.2": {
    "en": "ALL-TIME RATING",
    "vi": "ĐIỂM ELO TOÀN THỜI GIAN"
  },
  "ui.official.elo.leaderboard": {
    "en": "Official Elo leaderboard",
    "vi": "Bảng xếp hạng Elo chính thức"
  },
  "ui.search.units": {
    "en": "Search units…",
    "vi": "Tìm Unit…"
  },
  "ui.all.time.elo.continues.to.accumulate.across.seasons": {
    "en": "All-time Elo continues to accumulate across Seasons.",
    "vi": "All-time Elo tiếp tục tích lũy xuyên suốt các Season."
  },
  "ui.peak": {
    "en": "PEAK",
    "vi": "CAO NHẤT"
  },
  "ui.status": {
    "en": "STATUS",
    "vi": "TRẠNG THÁI"
  },
  "ui.select.a.unit.to.open.its.profile.and.elo.history.across.seasons": {
    "en": "Select a Unit to open its profile and Elo history across Seasons.",
    "vi": "Chọn Unit để mở hồ sơ và Elo history xuyên Season."
  },
  "ui.match.detail": {
    "en": "MATCH DETAIL",
    "vi": "CHI TIẾT MATCH"
  },
  "ui.unknown.unit": {
    "en": "Unknown Unit",
    "vi": "Unit không xác định"
  },
  "ui.no.advancement": {
    "en": "No advancement",
    "vi": "Không có Unit đi tiếp"
  },
  "ui.draw": {
    "en": "Draw",
    "vi": "Hòa"
  },
  "ui.no.matches.match.this.filter": {
    "en": "No Matches match this filter.",
    "vi": "Chưa có Match nào trong bộ lọc này."
  },
  "ui.the.experiment": {
    "en": "THE EXPERIMENT",
    "vi": "THÍ NGHIỆM"
  },
  "ui.finding.the.strongest.solo.unit.in.tabs": {
    "en": "Finding the strongest solo Unit in TABS",
    "vi": "Tìm Unit solo mạnh nhất trong TABS"
  },
  "ui.about.the.project": {
    "en": "ABOUT THE PROJECT",
    "vi": "VỀ DỰ ÁN"
  },
  "ui.managed.by.team.cats": {
    "en": "Managed by Team Cats",
    "vi": "Được quản lý bởi Team Cats"
  },
  "ui.csv.import.history": {
    "en": "CSV import history",
    "vi": "Lịch sử nhập CSV"
  },
  "ui.source.files.audit.log": {
    "en": "SOURCE FILES & AUDIT LOG",
    "vi": "TỆP NGUỒN & NHẬT KÝ KIỂM TOÁN"
  },
  "ui.import.detail": {
    "en": "IMPORT DETAIL",
    "vi": "CHI TIẾT IMPORT"
  },
  "ui.file": {
    "en": "FILE",
    "vi": "TỆP"
  },
  "ui.total": {
    "en": "TOTAL",
    "vi": "TỔNG"
  },
  "ui.valid": {
    "en": "VALID",
    "vi": "HỢP LỆ"
  },
  "ui.unresolved": {
    "en": "UNRESOLVED",
    "vi": "CHƯA XỬ LÝ"
  },
  "ui.imported.at": {
    "en": "IMPORTED AT",
    "vi": "THỜI ĐIỂM IMPORT"
  },
  "ui.actions": {
    "en": "ACTIONS",
    "vi": "THAO TÁC"
  },
  "ui.only.admins.can.import.csv.the.current.account.is.a.viewer": {
    "en": "Only Admins can import CSV. The current account is a Viewer.",
    "vi": "Chỉ Admin mới có quyền import CSV. Tài khoản hiện tại là Viewer."
  },
  "ui.no.import.history.for.this.season": {
    "en": "No import history for this Season.",
    "vi": "Chưa có lịch sử import cho Season này."
  },
  "ui.csv.files.only.5.mb.maximum": {
    "en": "CSV files only · 5 MB maximum",
    "vi": "Chỉ nhận .csv · tối đa 5 MB"
  },
  "ui.click.to.replace.file": {
    "en": "Click to replace file",
    "vi": "Nhấn để thay file"
  },
  "ui.import.and.create.a.new.season": {
    "en": "Import and create a new Season",
    "vi": "Import và tạo Season mới"
  },
  "ui.importing": {
    "en": "Importing…",
    "vi": "Đang import…"
  },
  "ui.syncing.data.from.supabase": {
    "en": "Syncing data from Supabase…",
    "vi": "Đang đồng bộ dữ liệu từ Supabase…"
  },
  "ui.no.seasons.are.available.in.the.database": {
    "en": "No Seasons are available in the database.",
    "vi": "Chưa có Season nào trong database."
  },
  "ui.titles.achievements": {
    "en": "TITLES & ACHIEVEMENTS",
    "vi": "DANH HIỆU & THÀNH TÍCH"
  },
  "ui.titles.achievements.3": {
    "en": "Titles & Achievements",
    "vi": "Danh hiệu & Thành tích"
  },
  "ui.loading.titles.and.achievements": {
    "en": "Loading titles and achievements…",
    "vi": "Đang tải danh hiệu và thành tích…"
  },
  "ui.current.title.highest.ever": {
    "en": "CURRENT TITLE · HIGHEST EVER",
    "vi": "DANH HIỆU HIỆN TẠI · CAO NHẤT TỪNG ĐẠT"
  },
  "ui.no.confirmed.awards.yet": {
    "en": "No confirmed awards yet.",
    "vi": "Chưa có danh hiệu hoặc thành tích được xác nhận."
  },
  "ui.title.history": {
    "en": "Title history",
    "vi": "Lịch sử danh hiệu"
  },
  "ui.tournament.achievements": {
    "en": "Tournament achievements",
    "vi": "Thành tích giải đấu"
  },
  "ui.tournament.honours": {
    "en": "TOURNAMENT HONOURS",
    "vi": "VINH DANH GIẢI ĐẤU"
  },
  "ui.title.achievement.system": {
    "en": "Title & Achievement System",
    "vi": "Hệ thống Danh hiệu & Thành tích"
  },
  "ui.officially.confirmed": {
    "en": "Officially confirmed",
    "vi": "Đã xác nhận chính thức"
  },
  "ui.awaiting.confirmation": {
    "en": "Awaiting confirmation",
    "vi": "Chờ xác nhận"
  },
  "ui.titles.are.awarded.by.tournament.results.not.elo.each.unit.retains.its": {
    "en": "Titles are awarded by Tournament results, not Elo. Each Unit retains its highest Title; upgrades follow CM → UM → FM → TM. Achievements are recorded separately for each Season.",
    "vi": "Title chỉ đến từ Tournament, không đến từ Elo. Mỗi Unit giữ một Title cao nhất từng đạt; Title chỉ nâng cấp theo CM → UM → FM → TM. Achievements được lưu riêng theo từng Season."
  },
  "ui.admin.workflow": {
    "en": "ADMIN WORKFLOW",
    "vi": "QUY TRÌNH ADMIN"
  },
  "ui.review.season.final.list": {
    "en": "Review Season Final List",
    "vi": "Duyệt Final List của Season"
  },
  "ui.correct.awards": {
    "en": "Correct Awards",
    "vi": "Sửa danh hiệu"
  },
  "ui.loading.final.list": {
    "en": "Loading Final List…",
    "vi": "Đang tải Final List…"
  },
  "ui.review.season": {
    "en": "Review Season",
    "vi": "Season cần duyệt"
  },
  "ui.add.unit.to.final.list": {
    "en": "Add Unit to Final List",
    "vi": "Thêm Unit vào Final List"
  },
  "ui.choose.a.season.unit": {
    "en": "Choose a Season Unit…",
    "vi": "Chọn Unit trong Season…"
  },
  "ui.add.unit": {
    "en": "Add Unit",
    "vi": "Thêm Unit"
  },
  "ui.r4.points": {
    "en": "R4 POINTS",
    "vi": "ĐIỂM ROUND 4"
  },
  "ui.placement": {
    "en": "PLACEMENT",
    "vi": "THỨ HẠNG"
  },
  "ui.award": {
    "en": "AWARD",
    "vi": "DANH HIỆU"
  },
  "ui.pending": {
    "en": "Pending",
    "vi": "Chờ xử lý"
  },
  "ui.remove": {
    "en": "Remove",
    "vi": "Xóa"
  },
  "ui.admin.notes": {
    "en": "Admin notes",
    "vi": "Ghi chú Admin"
  },
  "ui.correction.reason.required": {
    "en": "Correction reason (required)",
    "vi": "Lý do chỉnh sửa (bắt buộc)"
  },
  "ui.explain.why.this.confirmed.final.list.needs.correction": {
    "en": "Explain why this confirmed Final List needs correction…",
    "vi": "Giải thích lý do cần chỉnh sửa Final List đã xác nhận…"
  },
  "ui.before.after.preview": {
    "en": "Before / After preview",
    "vi": "So sánh trước / sau"
  },
  "ui.before": {
    "en": "BEFORE",
    "vi": "TRƯỚC"
  },
  "ui.after": {
    "en": "AFTER",
    "vi": "SAU"
  },
  "ui.not.in.final.list": {
    "en": "Not in Final List",
    "vi": "Không có trong Final List"
  },
  "ui.no.changes.yet": {
    "en": "No changes yet.",
    "vi": "Chưa có thay đổi."
  },
  "ui.cancel.correction": {
    "en": "Cancel correction",
    "vi": "Hủy chỉnh sửa"
  },
  "ui.saving.correction": {
    "en": "Saving correction…",
    "vi": "Đang lưu chỉnh sửa…"
  },
  "ui.confirm.correction": {
    "en": "Confirm correction",
    "vi": "Xác nhận chỉnh sửa"
  },
  "ui.save.draft": {
    "en": "Save draft",
    "vi": "Lưu bản nháp"
  },
  "ui.confirming": {
    "en": "Confirming…",
    "vi": "Đang xác nhận…"
  },
  "ui.confirm.final.list.award.titles": {
    "en": "Confirm Final List & Award Titles",
    "vi": "Xác nhận Final List & Trao danh hiệu"
  },
  "ui.viewers.can.see.confirmed.titles.and.results.but.cannot.edit.or.confir": {
    "en": "Viewers can see confirmed titles and results, but cannot edit or confirm the Final List.",
    "vi": "Viewer có thể xem danh hiệu và kết quả đã xác nhận, nhưng không thể sửa hoặc xác nhận Final List."
  },
  "ui.only.completed.seasons.can.have.their.awards.confirmed": {
    "en": "Only completed Seasons can have their awards confirmed.",
    "vi": "Chỉ Season có trạng thái completed mới được xác nhận danh hiệu."
  },
  "ui.audit.trail": {
    "en": "AUDIT TRAIL",
    "vi": "NHẬT KÝ KIỂM TOÁN"
  },
  "ui.correction.history": {
    "en": "Correction History",
    "vi": "Lịch sử chỉnh sửa"
  },
  "ui.global.title.holders": {
    "en": "GLOBAL TITLE HOLDERS",
    "vi": "CÁC DANH HIỆU TOÀN CỤC"
  },
  "ui.current.titles": {
    "en": "Current Titles",
    "vi": "Danh hiệu hiện tại"
  },
  "ui.permanent.records": {
    "en": "PERMANENT RECORDS",
    "vi": "HỒ SƠ LƯU TRỮ"
  },
  "ui.tournament.achievements.4": {
    "en": "Tournament Achievements",
    "vi": "Thành tích giải đấu"
  },
  "ui.achievements.will.appear.here.after.an.admin.confirms.a.season": {
    "en": "Achievements will appear here after an Admin confirms a Season.",
    "vi": "Achievements sẽ xuất hiện tại đây sau khi Admin xác nhận một Season."
  },
  "ui.signed.in.successfully": {
    "en": "Signed in successfully.",
    "vi": "Đăng nhập thành công."
  },
  "ui.account.created.if.email.confirmation.is.required.please.check.your.in": {
    "en": "Account created. If email confirmation is required, please check your inbox.",
    "vi": "Tạo tài khoản thành công. Nếu cần xác nhận email, hãy kiểm tra hộp thư nhé."
  },
  "ui.something.went.wrong.please.try.again": {
    "en": "Something went wrong. Please try again.",
    "vi": "Đã có lỗi xảy ra. Vui lòng thử lại."
  },
  "ui.checking.account": {
    "en": "Checking account…",
    "vi": "Đang kiểm tra tài khoản…"
  },
  "ui.supabase.is.not.connected": {
    "en": "Supabase is not connected",
    "vi": "Chưa kết nối Supabase"
  },
  "ui.check.the.supabase.url.and.publishable.key.in.the.website.environment.": {
    "en": "Check the Supabase URL and publishable key in the website environment variables.",
    "vi": "Hãy kiểm tra Supabase URL và publishable key trong biến môi trường của website."
  },
  "ui.signed.in": {
    "en": "SIGNED IN",
    "vi": "ĐÃ ĐĂNG NHẬP"
  },
  "ui.your.account": {
    "en": "Your account",
    "vi": "Tài khoản của bạn"
  },
  "ui.sign.out": {
    "en": "Sign out",
    "vi": "Đăng xuất"
  },
  "ui.optional.account": {
    "en": "OPTIONAL ACCOUNT",
    "vi": "TÀI KHOẢN TÙY CHỌN"
  },
  "ui.welcome.back": {
    "en": "Welcome back",
    "vi": "Chào mừng trở lại"
  },
  "ui.create.account": {
    "en": "Create account",
    "vi": "Tạo tài khoản"
  },
  "ui.you.do.not.need.an.account.to.view.tournament.and.elo.data.sign.in.if.": {
    "en": "You do not need an account to view Tournament and Elo data. Sign in if you manage the project or want account features.",
    "vi": "Không cần tài khoản để xem dữ liệu Tournament và Elo. Đăng nhập nếu bạn có quyền quản lý hoặc muốn sử dụng các tiện ích dành cho tài khoản."
  },
  "ui.password": {
    "en": "Password",
    "vi": "Mật khẩu"
  },
  "ui.processing": {
    "en": "Processing…",
    "vi": "Đang xử lý…"
  },
  "ui.sign.in": {
    "en": "Sign in",
    "vi": "Đăng nhập"
  },
  "ui.no.account.yet.register": {
    "en": "No account yet? Register",
    "vi": "Chưa có tài khoản? Đăng ký"
  },
  "ui.already.have.an.account.sign.in": {
    "en": "Already have an account? Sign in",
    "vi": "Đã có tài khoản? Đăng nhập"
  },
  "ui.final.list.and.placements.saved.as.a.draft": {
    "en": "Final List and placements saved as a draft.",
    "vi": "Đã lưu bản nháp Final List và thứ hạng."
  },
  "ui.the.final.list.has.no.units": {
    "en": "The Final List has no Units.",
    "vi": "Final List chưa có Unit nào."
  },
  "ui.enter.a.valid.placement.positive.integer.for.every.unit.in.the.final.l": {
    "en": "Enter a valid placement (positive integer) for every Unit in the Final List.",
    "vi": "Hãy nhập thứ hạng hợp lệ (số nguyên từ 1 trở lên) cho tất cả Unit trong Final List."
  },
  "ui.no.round.4.matches.were.found.to.suggest.a.final.list.you.can.add.unit": {
    "en": "No Round 4 Matches were found to suggest a Final List. You can add Units manually.",
    "vi": "Không tìm thấy Match Round 4 để gợi ý Final List. Bạn có thể thêm Unit thủ công."
  },
  "ui.the.current.account.is.a.viewer": {
    "en": "The current account is a Viewer.",
    "vi": "Tài khoản hiện tại là Viewer."
  },
  "ui.champion": {
    "en": "Champion",
    "vi": "Quán quân"
  },
  "ui.runner.up": {
    "en": "Runner-up",
    "vi": "Á quân"
  },
  "ui.no.confirmed.awards.yet.5": {
    "en": "No confirmed awards yet",
    "vi": "Chưa có danh hiệu được xác nhận"
  },
  "ui.no.season.selected": {
    "en": "No Season selected",
    "vi": "Chưa chọn Season"
  },
  "ui.other.final.list.units": {
    "en": "Other Final List Units",
    "vi": "Các Unit còn lại trong Final List"
  },
  "ui.the.final.list.is.suggested.from.units.appearing.in.round.4.initial.pl": {
    "en": "The Final List is suggested from Units appearing in Round 4. Initial placements use total Battle points (Win = 1, Draw = 0.5, Loss = 0); tied Units share a placement. Admin should review the list, add any missing Bye Units, and verify placements before confirmation.",
    "vi": "Final List được gợi ý từ các Unit xuất hiện trong Round 4. Placement ban đầu được tính theo tổng điểm Battle (Win = 1, Draw = 0,5, Loss = 0); các Unit đồng điểm tự động có shared placement. Admin vẫn cần rà soát danh sách, bổ sung Unit nhận Bye nếu thiếu và kiểm tra thứ hạng trước khi xác nhận."
  },
  "ui.tabs.solo.unit": {
    "en": "TABS · SOLO UNIT",
    "vi": "TABS · UNIT ĐƠN"
  },
  "ui.view": {
    "en": "View ",
    "vi": "Xem "
  },
  "ui.showing": {
    "en": "Showing ",
    "vi": "Đang hiển thị "
  },
  "ui.of": {
    "en": " of ",
    "vi": " trên tổng số "
  },
  "ui.units": {
    "en": " units.",
    "vi": " Unit."
  },
  "ui.matches.6": {
    "en": " matches",
    "vi": " Match"
  },
  "ui.y.axis": {
    "en": "Y-axis: ",
    "vi": "Trục Y: "
  },
  "ui.rank.among": {
    "en": "Rank among ",
    "vi": "Hạng trong số "
  },
  "ui.units.7": {
    "en": " Units",
    "vi": " Unit"
  },
  "ui.wins": {
    "en": " wins",
    "vi": " thắng"
  },
  "ui.draws": {
    "en": "Draws: ",
    "vi": "Số lượt hòa: "
  },
  "ui.status.8": {
    "en": "Status: ",
    "vi": "Trạng thái: "
  },
  "ui.notes": {
    "en": "Notes: ",
    "vi": "Ghi chú: "
  },
  "ui.units.9": {
    "en": "Units: ",
    "vi": "Số Unit: "
  },
  "ui.budget": {
    "en": "Budget: ",
    "vi": "Ngân sách: "
  },
  "ui.the.experiment.is.ongoing.results.are.updated.as.new.seasons.are.compl": {
    "en": "The experiment is ongoing. Results are updated as new Seasons are completed.",
    "vi": "Thí nghiệm vẫn đang diễn ra. Kết quả được cập nhật khi các Season mới hoàn thành."
  },
  "ui.each.season.runs.a.structured.tournament.to.determine.which.units.adva": {
    "en": "Each Season runs a structured tournament to determine which Units advance and reach the Final List.",
    "vi": "Mỗi Season tổ chức một giải đấu có cấu trúc để xác định các Unit đi tiếp và góp mặt trong Final List."
  },
  "ui.all.time.elo.tracks.competitive.strength.across.seasons.without.resett": {
    "en": "All-time Elo tracks competitive strength across Seasons without resetting ratings.",
    "vi": "Elo toàn thời gian theo dõi sức mạnh cạnh tranh qua các Season mà không đặt lại điểm."
  },
  "ui.official.honours.are.awarded.from.confirmed.tournament.placements.sepa": {
    "en": "Official honours are awarded from confirmed Tournament placements, separately from Elo.",
    "vi": "Danh hiệu chính thức được trao dựa trên thứ hạng Tournament đã xác nhận, độc lập với Elo."
  },
  "ui.tabs.experiments.is.a.long.running.project.that.compares.units.in.tota": {
    "en": "TABS Experiments is a long-running project that compares units in Totally Accurate Battle Simulator through controlled solo battles.",
    "vi": "TABS Experiments là dự án dài hạn so sánh các Unit trong Totally Accurate Battle Simulator thông qua những trận solo có kiểm soát."
  },
  "ui.tabs.experiments.tracks.and.records.battle.experiment.results.in.total": {
    "en": "TABS Experiments tracks and records battle experiment results in Totally Accurate Battle Simulator (TABS), including Tournament, Unit Rankings and Elo Ratings.",
    "vi": "TABS Experiments theo dõi và lưu trữ kết quả thí nghiệm chiến đấu trong Totally Accurate Battle Simulator (TABS), bao gồm Tournament, xếp hạng Unit và điểm Elo."
  },
  "ui.an.independent.project.built.around.curiosity.competition.and.careful.": {
    "en": "An independent project built around curiosity, competition and careful record-keeping.",
    "vi": "Một dự án độc lập được xây dựng từ sự tò mò, tinh thần cạnh tranh và việc lưu trữ kết quả cẩn thận."
  },
  "ui.admin.selects.a.csv.that.follows.the.tabs.template.the.system.validate": {
    "en": "Admin selects a CSV that follows the TABS template. The system validates the data, stores the original file in a private bucket, then creates a Season and updates Elo in a transaction. Import history allows the original file to be downloaded and unresolved rows to be reviewed.",
    "vi": "Admin chọn CSV theo mẫu TABS. Hệ thống kiểm tra dữ liệu, lưu nguyên file gốc vào bucket riêng tư, sau đó tạo Season và cập nhật Elo trong transaction. Lịch sử import cho phép tải lại file và xem từng unresolved row."
  },
  "ui.select.a.season.csv.file": {
    "en": "Select a Season CSV file",
    "vi": "Chọn tệp CSV Season"
  },
  "ui.csv.files.must.not.exceed.5.mb": {
    "en": "CSV files must not exceed 5 MB.",
    "vi": "Tệp CSV không được vượt quá 5 MB."
  },
  "ui.imported": {
    "en": "Imported ",
    "vi": "Đã nhập "
  },
  "ui.saved.the.original.csv.for": {
    "en": "Saved the original CSV for ",
    "vi": "Đã lưu file CSV gốc cho "
  },
  "ui.could.not.save.the.original.csv.file": {
    "en": "Could not save the original CSV file.",
    "vi": "Không thể lưu file CSV gốc."
  },
  "ui.could.not.download.the.original.csv.file": {
    "en": "Could not download the original CSV file.",
    "vi": "Không thể tải file CSV gốc."
  },
  "ui.could.not.load.season": {
    "en": "Could not load Season: ",
    "vi": "Không thể tải Season: "
  },
  "ui.could.not.load.season.data": {
    "en": "Could not load Season data: ",
    "vi": "Không thể tải dữ liệu Season: "
  },
  "ui.could.not.load.matches": {
    "en": "Could not load Matches: ",
    "vi": "Không thể tải Match: "
  },
  "ui.could.not.load.match.history": {
    "en": "Could not load Match History: ",
    "vi": "Không thể tải Match History: "
  },
  "ui.supabase.is.not.configured.check.the.website.environment.variables": {
    "en": "Supabase is not configured. Check the website environment variables.",
    "vi": "Supabase chưa được cấu hình. Hãy kiểm tra biến môi trường của website."
  },
  "ui.could.not.identify.the.admin.account": {
    "en": "Could not identify the Admin account.",
    "vi": "Không xác định được tài khoản Admin."
  },
  "ui.only.admins.can.import.csv": {
    "en": "Only Admins can import CSV.",
    "vi": "Chỉ Admin mới có quyền import CSV."
  },
  "ui.confirmed.awards.for": {
    "en": "Confirmed awards for ",
    "vi": "Đã xác nhận thành tích cho "
  },
  "ui.unit": {
    "en": " Unit; ",
    "vi": " Units; "
  },
  "ui.titles.awarded.or.upgraded": {
    "en": " Titles awarded or upgraded.",
    "vi": " Title được cấp hoặc nâng cấp."
  },
  "ui.updated.the.final.list.and.recalculated.titles.for": {
    "en": "Updated the Final List and recalculated Titles for ",
    "vi": "Đã cập nhật Final List và tính lại Title cho "
  },
  "ui.units.the.audit.history.has.been.saved": {
    "en": " Units. The audit history has been saved.",
    "vi": " Unit. Audit history đã được lưu."
  },
  "ui.this.season.was.confirmed.on": {
    "en": "This Season was confirmed on ",
    "vi": "Season này đã được xác nhận ngày "
  },
  "ui.any.changes.after.confirmation.are.recorded.in.the.audit.history": {
    "en": ". Any changes after confirmation are recorded in the audit history.",
    "vi": ". Mọi thay đổi sau xác nhận sẽ được lưu vào audit history."
  },
  "ui.notes.about.confirmation.shared.placements.or.bye.cases": {
    "en": "Notes about confirmation, shared placements or Bye cases…",
    "vi": "Ghi chú xác nhận, shared placements hoặc trường hợp Bye…"
  },
  "ui.no.units.have.received.an.official.title.yet": {
    "en": "No Units have received an official Title yet.",
    "vi": "Chưa có Unit nào được phong Title chính thức."
  },
  "ui.no.import.history.is.available.for.this.season": {
    "en": "No import history is available for this Season.",
    "vi": "Chưa có lịch sử import cho Season này."
  },
  "ui.this.import.has.no.unresolved.records": {
    "en": "This import has no unresolved records.",
    "vi": "Import này không có unresolved records."
  },
  "ui.import.blocked.fix": {
    "en": "Import blocked — fix ",
    "vi": "Không thể import — cần sửa "
  },
  "ui.errors": {
    "en": " errors:",
    "vi": " lỗi:"
  },
  "ui.warnings": {
    "en": " warnings:",
    "vi": " cảnh báo:"
  },
  "ui.structure.and.basic.data.checks.passed.ready.to.import": {
    "en": "Structure and basic data checks passed. Ready to import.",
    "vi": "Kiểm tra cấu trúc và dữ liệu cơ bản thành công. Có thể import."
  },
  "ui.and": {
    "en": "…and ",
    "vi": "…và "
  },
  "ui.other.errors": {
    "en": " other errors",
    "vi": " lỗi khác"
  },
  "ui.download.csv": {
    "en": "Download CSV",
    "vi": "Tải CSV"
  },
  "ui.attach.csv": {
    "en": "Attach CSV",
    "vi": "Đính kèm CSV"
  },
  "ui.hide.details": {
    "en": "Hide details",
    "vi": "Ẩn chi tiết"
  },
  "ui.details": {
    "en": "Details",
    "vi": "Chi tiết"
  },
  "ui.archived": {
    "en": "Archived",
    "vi": "Đã lưu trữ"
  },
  "ui.not.archived": {
    "en": "Not archived",
    "vi": "Chưa lưu trữ"
  },
  "ui.original.csv.archived.in.private.storage": {
    "en": "Original CSV archived in private Storage.",
    "vi": "CSV gốc đã được lưu trong Storage riêng tư."
  },
  "ui.original.csv.has.not.been.archived.yet": {
    "en": "Original CSV has not been archived yet.",
    "vi": "CSV gốc chưa được lưu trữ."
  },
  "ui.choose.a.target.season.for.imports": {
    "en": "Choose a target Season for imports",
    "vi": "Chọn Season đích để import"
  },
  "ui.import.destination": {
    "en": "Import destination · ",
    "vi": "Đích import · "
  },
  "ui.no.opponents.match.your.search": {
    "en": "No opponents match your search.",
    "vi": "Không có đối thủ phù hợp với tìm kiếm."
  },
  "ui.search.unit.name.or.id": {
    "en": "Search unit name or ID…",
    "vi": "Tìm tên Unit hoặc ID…"
  },
  "ui.search.opponents.in.match.history": {
    "en": "Search opponents in Match History",
    "vi": "Tìm đối thủ trong lịch sử Match"
  },
  "ui.established": {
    "en": "Established",
    "vi": "Đã xác lập"
  },
  "ui.not.selected": {
    "en": "Not selected",
    "vi": "Chưa tham gia"
  },
  "ui.undecided": {
    "en": "UNDECIDED",
    "vi": "CHƯA PHÂN ĐỊNH"
  },
  "ui.win": {
    "en": "WIN",
    "vi": "THẮNG"
  },
  "ui.loss": {
    "en": "LOSS",
    "vi": "THUA"
  },
  "ui.draw.10": {
    "en": "DRAW",
    "vi": "HÒA"
  },
  "ui.before.11": {
    "en": "Before",
    "vi": "Trước"
  },
  "ui.after.12": {
    "en": "After",
    "vi": "Sau"
  },
  "ui.chua.co.season.nao.trong.database": {
    "en": "Chưa có Season nào trong database.",
    "vi": "No Seasons are available in the database."
  },
  "ui.ang.ong.bo.du.lieu.tu.supabase": {
    "en": "Đang đồng bộ dữ liệu từ Supabase…",
    "vi": "Syncing data from Supabase…"
  },
  "ui.supabase.chua.uoc.cau.hinh.hay.kiem.tra.bien.moi.truong.cua.website": {
    "en": "Supabase chưa được cấu hình. Hãy kiểm tra biến môi trường của website.",
    "vi": "Supabase is not configured. Check the website environment variables."
  },
  "ui.khong.the.tai.season": {
    "en": "Không thể tải Season: ",
    "vi": "Could not load Season: "
  },
  "ui.khong.the.tai.du.lieu.season": {
    "en": "Không thể tải dữ liệu Season: ",
    "vi": "Could not load Season data: "
  },
  "ui.khong.the.tai.match": {
    "en": "Không thể tải Match: ",
    "vi": "Could not load Matches: "
  },
  "ui.khong.the.tai.match.history": {
    "en": "Không thể tải Match History: ",
    "vi": "Could not load Match History: "
  },
  "ui.khong.xac.inh.uoc.tai.khoan.admin": {
    "en": "Không xác định được tài khoản Admin.",
    "vi": "Could not identify the Admin account."
  },
  "ui.chi.nhan.csv.toi.a.5.mb": {
    "en": "Chỉ nhận .csv · tối đa 5 MB",
    "vi": "CSV files only · 5 MB maximum"
  },
  "ui.chi.chap.nhan.tep.csv": {
    "en": "Chỉ chấp nhận tệp .csv.",
    "vi": "Only .csv files are accepted."
  },
  "ui.tep.csv.khong.uoc.vuot.qua.5.mb": {
    "en": "Tệp CSV không được vượt quá 5 MB.",
    "vi": "CSV files must not exceed 5 MB."
  },
  "ui.import.that.bai": {
    "en": "Import thất bại.",
    "vi": "Import failed."
  },
  "ui.khong.the.luu.file.csv.goc": {
    "en": "Không thể lưu file CSV gốc.",
    "vi": "Could not save the original CSV file."
  },
  "ui.khong.the.tai.file.csv.goc": {
    "en": "Không thể tải file CSV gốc.",
    "vi": "Could not download the original CSV file."
  },
  "ui.a.ang.nhap.thanh.cong": {
    "en": "Đã đăng nhập thành công.",
    "vi": "Signed in successfully."
  },
  "ui.ang.nhap.thanh.cong": {
    "en": "Đăng nhập thành công.",
    "vi": "Signed in successfully."
  },
  "ui.tao.tai.khoan.thanh.cong.neu.can.xac.nhan.email.hay.kiem.tra.hop.thu.n": {
    "en": "Tạo tài khoản thành công. Nếu cần xác nhận email, hãy kiểm tra hộp thư nhé.",
    "vi": "Account created. If email confirmation is required, please check your inbox."
  },
  "ui.a.co.loi.xay.ra.vui.long.thu.lai": {
    "en": "Đã có lỗi xảy ra. Vui lòng thử lại.",
    "vi": "Something went wrong. Please try again."
  },
  "ui.khong.the.ang.xuat": {
    "en": "Không thể đăng xuất.",
    "vi": "Could not sign out."
  },
  "ui.chua.ket.noi.supabase": {
    "en": "Chưa kết nối Supabase",
    "vi": "Supabase is not connected"
  },
  "ui.hay.kiem.tra.supabase.url.va.publishable.key.trong.bien.moi.truong.cua": {
    "en": "Hãy kiểm tra Supabase URL và publishable key trong biến môi trường của website.",
    "vi": "Check the Supabase URL and publishable key in the website environment variables."
  },
  "ui.ang.kiem.tra.tai.khoan": {
    "en": "Đang kiểm tra tài khoản…",
    "vi": "Checking account…"
  },
  "ui.chao.mung.tro.lai": {
    "en": "Chào mừng trở lại",
    "vi": "Welcome back"
  },
  "ui.tao.tai.khoan": {
    "en": "Tạo tài khoản",
    "vi": "Create account"
  },
  "ui.khong.can.tai.khoan.e.xem.du.lieu.tournament.va.elo.ang.nhap.neu.ban.c": {
    "en": "Không cần tài khoản để xem dữ liệu Tournament và Elo. Đăng nhập nếu bạn có quyền quản lý hoặc muốn sử dụng các tiện ích dành cho tài khoản.",
    "vi": "You do not need an account to view Tournament and Elo data. Sign in if you manage the project or want account features."
  },
  "ui.mat.khau": {
    "en": "Mật khẩu",
    "vi": "Password"
  },
  "ui.ang.xu.ly": {
    "en": "Đang xử lý…",
    "vi": "Processing…"
  },
  "ui.ang.nhap": {
    "en": "Đăng nhập",
    "vi": "Sign in"
  },
  "ui.chua.co.tai.khoan.ang.ky": {
    "en": "Chưa có tài khoản? Đăng ký",
    "vi": "No account yet? Register"
  },
  "ui.a.co.tai.khoan.ang.nhap": {
    "en": "Đã có tài khoản? Đăng nhập",
    "vi": "Already have an account? Sign in"
  },
  "ui.khong.the.tai.lich.su.match": {
    "en": "Không thể tải lịch sử Match: ",
    "vi": "Could not load Match History: "
  },
  "ui.a.nhap": {
    "en": "Đã nhập ",
    "vi": "Imported "
  },
  "ui.match": {
    "en": " Match, ",
    "vi": " Match, "
  },
  "ui.unit.13": {
    "en": " Unit, ",
    "vi": " Unit, "
  },
  "ui.unresolved.record.csv.goc.a.uoc.luu.vao.storage.va.elo.a.cap.nhat": {
    "en": " Unresolved record. CSV gốc đã được lưu vào Storage và Elo đã cập nhật.",
    "vi": " Unresolved records. The original CSV has been saved to Storage and Elo has been updated."
  },
  "ui.a.luu.file.csv.goc.cho": {
    "en": "Đã lưu file CSV gốc cho ",
    "vi": "Saved the original CSV for "
  },
  "ui.ang.tai.lich.su.match": {
    "en": "Đang tải lịch sử Match…",
    "vi": "Loading Match history…"
  },
  "ui.ang.tai.final.list": {
    "en": "Đang tải Final List…",
    "vi": "Loading Final List…"
  },
  "ui.ang.tai.danh.hieu.va.thanh.tich": {
    "en": "Đang tải danh hiệu và thành tích…",
    "vi": "Loading titles and achievements…"
  },
  "ui.khong.co.match.nao.trong.bo.loc.nay": {
    "en": "Không có Match nào trong bộ lọc này.",
    "vi": "No Matches match this filter."
  },
  "ui.chua.co.lich.su.import.cho.season.nay": {
    "en": "Chưa có lịch sử import cho Season này.",
    "vi": "No import history is available for this Season."
  },
  "ui.import.nay.khong.co.unresolved.records": {
    "en": "Import này không có unresolved records.",
    "vi": "This import has no unresolved records."
  },
  "ui.khong.tim.thay.match.round.4.e.goi.y.final.list.ban.co.the.them.unit.t": {
    "en": "Không tìm thấy Match Round 4 để gợi ý Final List. Bạn có thể thêm Unit thủ công.",
    "vi": "No Round 4 Matches were found to suggest a Final List. You can add Units manually."
  },
  "ui.final.list.chua.co.unit.nao": {
    "en": "Final List chưa có Unit nào.",
    "vi": "The Final List has no Units."
  },
  "ui.hay.nhap.thu.hang.hop.le.so.nguyen.tu.1.tro.len.cho.tat.ca.unit.trong.": {
    "en": "Hãy nhập thứ hạng hợp lệ (số nguyên từ 1 trở lên) cho tất cả Unit trong Final List.",
    "vi": "Enter a valid placement (positive integer) for every Unit in the Final List."
  },
  "ui.a.luu.ban.nhap.final.list.va.thu.hang": {
    "en": "Đã lưu bản nháp Final List và thứ hạng.",
    "vi": "Final List and placements saved as a draft."
  },
  "ui.a.xac.nhan.thanh.tich.cho": {
    "en": "Đã xác nhận thành tích cho ",
    "vi": "Confirmed awards for "
  },
  "ui.title.uoc.cap.hoac.nang.cap": {
    "en": " Title được cấp hoặc nâng cấp.",
    "vi": " Titles awarded or upgraded."
  },
  "ui.a.cap.nhat.final.list.va.tinh.lai.title.cho": {
    "en": "Đã cập nhật Final List và tính lại Title cho ",
    "vi": "Updated the Final List and recalculated Titles for "
  },
  "ui.unit.audit.history.a.uoc.luu": {
    "en": " Unit. Audit history đã được lưu.",
    "vi": " Units. The audit history has been saved."
  },
  "ui.correction.reason.is.required": {
    "en": "Correction reason is required.",
    "vi": "Vui lòng nhập lý do chỉnh sửa."
  },
  "ui.there.are.no.changes.to.save": {
    "en": "There are no changes to save.",
    "vi": "Không có thay đổi nào để lưu."
  },
  "ui.every.unit.needs.a.valid.positive.integer.placement": {
    "en": "Every Unit needs a valid positive integer placement.",
    "vi": "Mỗi Unit phải có thứ hạng là số nguyên dương hợp lệ."
  },
  "ui.season.nay.a.uoc.xac.nhan.ngay": {
    "en": "Season này đã được xác nhận ngày ",
    "vi": "This Season was confirmed on "
  },
  "ui.moi.thay.oi.sau.xac.nhan.se.uoc.luu.vao.audit.history": {
    "en": ". Mọi thay đổi sau xác nhận sẽ được lưu vào audit history.",
    "vi": ". Any changes after confirmation are recorded in the audit history."
  },
  "ui.final.list.uoc.goi.y.tu.cac.unit.xuat.hien.trong.round.4.placement.ban": {
    "en": "Final List được gợi ý từ các Unit xuất hiện trong Round 4. Placement ban đầu được tính theo tổng điểm Battle (Win = 1, Draw = 0,5, Loss = 0); các Unit đồng điểm tự động có shared placement. Admin vẫn cần rà soát danh sách, bổ sung Unit nhận Bye nếu thiếu và kiểm tra thứ hạng trước khi xác nhận.",
    "vi": "The Final List is suggested from Units appearing in Round 4. Initial placements use total Battle points (Win = 1, Draw = 0.5, Loss = 0); tied Units share a placement. Admin should review the list, add any missing Bye Units, and verify placements before confirmation."
  },
  "ui.viewer.co.the.xem.danh.hieu.va.ket.qua.a.xac.nhan.nhung.khong.the.sua.": {
    "en": "Viewer có thể xem danh hiệu và kết quả đã xác nhận, nhưng không thể sửa hoặc xác nhận Final List.",
    "vi": "Viewers can see confirmed Titles and results, but cannot edit or confirm the Final List."
  },
  "ui.chi.season.co.trang.thai.completed.moi.uoc.xac.nhan.danh.hieu": {
    "en": "Chỉ Season có trạng thái completed mới được xác nhận danh hiệu.",
    "vi": "Only completed Seasons can have awards confirmed."
  },
  "ui.chua.co.unit.nao.uoc.phong.title.chinh.thuc": {
    "en": "Chưa có Unit nào được phong Title chính thức.",
    "vi": "No Units have received an official Title yet."
  },
  "ui.achievements.se.xuat.hien.tai.ay.sau.khi.admin.xac.nhan.mot.season": {
    "en": "Achievements sẽ xuất hiện tại đây sau khi Admin xác nhận một Season.",
    "vi": "Achievements will appear here after an Admin confirms a Season."
  },
  "ui.chua.co.match.history.cho.unit.nay": {
    "en": "Chưa có Match History cho Unit này.",
    "vi": "No Match History is available for this Unit."
  },
  "ui.chua.co.du.lieu.elo.history.cho.unit.nay": {
    "en": "Chưa có dữ liệu Elo history cho Unit này.",
    "vi": "No Elo history is available for this Unit."
  },
  "ui.units.14": {
    "en": " Units.",
    "vi": " Unit."
  },
  "ui.removed": {
    "en": "Removed",
    "vi": "Đã xóa"
  },
  "ui.language": {
    "en": "LANGUAGE",
    "vi": "NGÔN NGỮ"
  },
  "ui.load.10.more": {
    "en": "Load 10 more",
    "vi": "Tải thêm 10"
  },
  "ui.about.us.15": {
    "en": "ABOUT US",
    "vi": "VỀ CHÚNG TÔI"
  },
  "ui.download.original.csv": {
    "en": "Download original CSV",
    "vi": "Tải CSV gốc"
  },
  "ui.import.detail.16": {
    "en": "Import detail",
    "vi": "Chi tiết Import"
  },
  "ui.official": {
    "en": "OFFICIAL",
    "vi": "CHÍNH THỨC"
  },
  "ui.top.1": {
    "en": "Top 1",
    "vi": "Top 1"
  },
  "ui.top.2": {
    "en": "Top 2",
    "vi": "Top 2"
  },
  "ui.top.3": {
    "en": "Top 3",
    "vi": "Top 3"
  },
  "ui.candidate.master": {
    "en": "Candidate Master",
    "vi": "Candidate Master"
  },
  "ui.unit.master": {
    "en": "Unit Master",
    "vi": "Unit Master"
  },
  "ui.faction.master": {
    "en": "Faction Master",
    "vi": "Faction Master"
  },
  "ui.tabs.master": {
    "en": "TABS Master",
    "vi": "TABS Master"
  },
  "ui.current.title.highest.ever.17": {
    "en": "Current Title · Highest Ever",
    "vi": "Danh hiệu hiện tại · Cao nhất từng đạt"
  },
  "ui.close": {
    "en": "Close ×",
    "vi": "Đóng ×"
  },
  "ui.close.18": {
    "en": "Close",
    "vi": "Đóng"
  },
  "ui.rank.19": {
    "en": "Rank",
    "vi": "Hạng"
  },
  "ui.rating.20": {
    "en": "Rating",
    "vi": "Điểm Elo"
  },
  "ui.match.21": {
    "en": "Match",
    "vi": "Match"
  },
  "ui.round": {
    "en": "Round",
    "vi": "Round"
  },
  "ui.season": {
    "en": "Season",
    "vi": "Season"
  },
  "ui.unit.22": {
    "en": "Unit",
    "vi": "Unit"
  },
  "ui.loading": {
    "en": "Loading…",
    "vi": "Đang tải…"
  },
  "ui.loading.23": {
    "en": "Loading...",
    "vi": "Đang tải..."
  },
  "ui.loading.24": {
    "en": "Loading",
    "vi": "Đang tải"
  },
  "ui.error": {
    "en": "Error",
    "vi": "Lỗi"
  },
  "ui.success": {
    "en": "Success",
    "vi": "Thành công"
  },
  "ui.select.a.file": {
    "en": "Select a file",
    "vi": "Chọn tệp"
  },
  "ui.select.season": {
    "en": "Select Season",
    "vi": "Chọn Season"
  },
  "ui.season.25": {
    "en": "SEASON",
    "vi": "SEASON"
  },
  "ui.labels.rounds": {
    "en": "Rounds",
    "vi": "Round"
  },
  "ui.labels.matches": {
    "en": "Matches",
    "vi": "Match"
  },
  "ui.labels.units": {
    "en": "Units",
    "vi": "Unit"
  },
  "ui.labels.unresolved": {
    "en": "Unresolved",
    "vi": "Chưa xử lý"
  },
  "ui.overview.round.selectHint": {
    "en": "Select a Round to open its filtered Match list.",
    "vi": "Chọn một Round để mở danh sách Match đã lọc."
  },
  "ui.subtitle.seasonData": {
    "en": "Season-specific data",
    "vi": "Dữ liệu theo Season"
  },
  "ui.subtitle.importDestination": {
    "en": "Import destination · {{season}}",
    "vi": "Đích Import · {{season}}"
  },
  "ui.matchHistory.pagination": {
    "en": "Showing {{shown}} of {{total}} matches",
    "vi": "Đang hiển thị {{shown}} trên tổng số {{total}} Match"
  },
  "ui.unitRoster.pagination": {
    "en": "Showing {{shown}} of {{total}} units.",
    "vi": "Đang hiển thị {{shown}} trên tổng số {{total}} Unit."
  },
  "ui.elo.rankAmong": {
    "en": "Rank among {{total}} Units",
    "vi": "Thứ hạng trong {{total}} Unit"
  },
  "ui.import.completed": {
    "en": "Imported {{season}}: {{matches}} Match, {{units}} Unit, {{unresolved}} unresolved records. The original CSV has been saved to Storage and Elo has been updated.",
    "vi": "Đã nhập {{season}}: {{matches}} Match, {{units}} Unit, {{unresolved}} bản ghi chưa xử lý. CSV gốc đã được lưu vào Storage và Elo đã cập nhật."
  },
  "ui.import.archived": {
    "en": "Saved the original CSV for {{file}}.",
    "vi": "Đã lưu CSV gốc cho {{file}}."
  },
  "ui.awards.confirmed": {
    "en": "Confirmed awards for {{units}} Unit; {{titles}} Titles awarded or upgraded.",
    "vi": "Đã xác nhận thành tích cho {{units}} Unit; {{titles}} Title được cấp hoặc nâng cấp."
  },
  "ui.awards.corrected": {
    "en": "Updated the Final List and recalculated Titles for {{units}} Unit. Audit history has been saved.",
    "vi": "Đã cập nhật Final List và tính lại Title cho {{units}} Unit. Audit history đã được lưu."
  },
  "ui.errors.loadSeason": {
    "en": "Could not load Season: {{message}}",
    "vi": "Không thể tải Season: {{message}}"
  },
  "ui.errors.loadSeasonData": {
    "en": "Could not load Season data: {{message}}",
    "vi": "Không thể tải dữ liệu Season: {{message}}"
  },
  "ui.errors.loadMatches": {
    "en": "Could not load Matches: {{message}}",
    "vi": "Không thể tải Match: {{message}}"
  },
  "ui.errors.loadMatchHistory": {
    "en": "Could not load Match History: {{message}}",
    "vi": "Không thể tải Match History: {{message}}"
  },
  "ui.errors.supabaseNotConfigured": {
    "en": "Supabase is not configured. Check the website environment variables.",
    "vi": "Supabase chưa được cấu hình. Hãy kiểm tra biến môi trường của website."
  },
  "ui.import.chooseTargetSeason": {
    "en": "Choose a target Season for imports",
    "vi": "Chọn Season đích để Import"
  },
  "ui.labels.newSeason": {
    "en": "New Season",
    "vi": "Season mới"
  },
  "ui.awards.confirmedOn": {
    "en": "This Season was confirmed on {{date}}. Any changes after confirmation are recorded in the audit history.",
    "vi": "Season này đã được xác nhận vào {{date}}. Mọi thay đổi sau xác nhận sẽ được lưu trong nhật ký kiểm toán."
  },
  "ui.awards.finalListSuggestion": {
    "en": "The Final List is suggested from Units appearing in Round 4. Initial placements use total Battle points (Win = 1, Draw = 0.5, Loss = 0); tied Units share a placement. Admin should review the list, add any missing Bye Units, and verify placements before confirmation.",
    "vi": "Final List được gợi ý từ các Unit xuất hiện trong Round 4. Thứ hạng ban đầu dựa trên tổng điểm Battle (Win = 1, Draw = 0,5, Loss = 0); các Unit đồng điểm sẽ dùng chung thứ hạng. Admin cần rà soát danh sách, bổ sung Unit nhận Bye nếu thiếu và kiểm tra thứ hạng trước khi xác nhận."
  },
  "ui.awards.confirmedCount": {
    "en": "Confirmed awards for {{units}} Unit; {{titles}} Titles awarded or upgraded.",
    "vi": "Đã xác nhận thành tích cho {{units}} Unit; {{titles}} Title được cấp hoặc nâng cấp."
  },
  "ui.awards.correctedCount": {
    "en": "Updated the Final List and recalculated Titles for {{units}} Unit. Audit history has been saved.",
    "vi": "Đã cập nhật Final List và tính lại Title cho {{units}} Unit. Nhật ký kiểm toán đã được lưu."
  },
  "ui.awards.confirmedNotice": {
    "en": "This Season was confirmed on {{date}}. Any changes after confirmation are recorded in the audit history.",
    "vi": "Season này đã được xác nhận vào {{date}}. Mọi thay đổi sau xác nhận sẽ được lưu trong nhật ký kiểm toán."
  },
  "ui.awards.noRoundFourMatches": {
    "en": "No Round 4 Matches were found to suggest a Final List. You can add Units manually.",
    "vi": "Không tìm thấy Match Round 4 để gợi ý Final List. Bạn có thể thêm Unit thủ công."
  },
  "ui.awards.invalidPlacements": {
    "en": "Enter a valid placement (a positive integer) for every Unit in the Final List.",
    "vi": "Hãy nhập thứ hạng hợp lệ (số nguyên dương) cho tất cả Unit trong Final List."
  },
  "ui.awards.emptyFinalList": {
    "en": "The Final List has no Units.",
    "vi": "Final List chưa có Unit nào."
  },
  "ui.awards.reasonRequired": {
    "en": "A correction reason is required.",
    "vi": "Cần nhập lý do chỉnh sửa."
  },
  "ui.awards.noChanges": {
    "en": "There are no changes to save.",
    "vi": "Không có thay đổi nào để lưu."
  },
  "ui.awards.invalidPlacement": {
    "en": "Every Unit needs a valid positive integer placement.",
    "vi": "Mỗi Unit phải có thứ hạng là số nguyên dương hợp lệ."
  },
  "ui.awards.viewerReadOnly": {
    "en": "Viewers can see confirmed Titles and results, but cannot edit or confirm the Final List.",
    "vi": "Viewer có thể xem danh hiệu và kết quả đã xác nhận, nhưng không thể chỉnh sửa hoặc xác nhận Final List."
  },
  "ui.awards.seasonMustBeComplete": {
    "en": "Only completed Seasons can have awards confirmed.",
    "vi": "Chỉ Season có trạng thái completed mới được xác nhận danh hiệu."
  },
  "ui.awards.noRoundFour": {
    "en": "No Round 4 Matches were found to suggest a Final List. You can add Units manually.",
    "vi": "Không tìm thấy Match Round 4 để gợi ý Final List. Bạn có thể thêm Unit thủ công."
  },
  "ui.awards.noOfficialTitles": {
    "en": "No Units have received an official Title yet.",
    "vi": "Chưa có Unit nào được trao Title chính thức."
  },
  "ui.awards.achievementsEmpty": {
    "en": "Achievements will appear here after an Admin confirms a Season.",
    "vi": "Achievements sẽ xuất hiện tại đây sau khi Admin xác nhận một Season."
  }
}
const sourceTextKeys: Record<string, string> = {
  "TOURNAMENT": "ui.tournament",
  "GIẢI ĐẤU": "ui.tournament",
  "INFORMATION": "ui.information",
  "THÔNG TIN": "ui.information",
  "MANAGEMENT": "ui.management",
  "QUẢN LÝ": "ui.management",
  "PROJECT": "ui.project",
  "DỰ ÁN": "ui.project",
  "ACCOUNT": "ui.account",
  "TÀI KHOẢN": "ui.account",
  "Overview": "ui.overview",
  "Tổng quan": "ui.overview",
  "Results": "ui.results",
  "Kết quả": "ui.results",
  "Unit Roster": "ui.unit.roster",
  "Danh sách Unit": "ui.unit.roster",
  "Experiment": "ui.experiment",
  "Thí nghiệm": "ui.experiment",
  "Elo Ratings": "ui.elo.ratings",
  "Điểm Elo": "ui.elo.ratings",
  "Titles": "ui.titles",
  "Danh hiệu": "ui.titles",
  "Imports": "ui.imports",
  "Nhập dữ liệu": "ui.imports",
  "About Us": "ui.about.us",
  "Về chúng tôi": "ui.about.us",
  "Resources": "ui.resources",
  "Tài liệu": "ui.resources",
  "Profile": "ui.profile",
  "Tài khoản": "ui.profile",
  "Sign in / Register": "ui.sign.in.register",
  "Đăng nhập / Đăng ký": "ui.sign.in.register",
  "Live database": "ui.live.database",
  "Cơ sở dữ liệu trực tuyến": "ui.live.database",
  "Synced from Supabase": "ui.synced.from.supabase",
  "Đồng bộ từ Supabase": "ui.synced.from.supabase",
  "TARGET SEASON": "ui.target.season",
  "SEASON ĐÍCH": "ui.target.season",
  "ALL SEASONS": "ui.all.seasons",
  "TẤT CẢ SEASON": "ui.all.seasons",
  "GLOBAL RECORDS": "ui.global.records",
  "HỒ SƠ TOÀN CỤC": "ui.global.records",
  "TABS · TOURNAMENT TRACKER": "ui.tabs.tournament.tracker",
  "TABS · THEO DÕI GIẢI ĐẤU": "ui.tabs.tournament.tracker",
  "SUPABASE DATA": "ui.supabase.data",
  "DỮ LIỆU SUPABASE": "ui.supabase.data",
  "Season-specific data": "ui.season.specific.data",
  "Dữ liệu theo Season": "ui.season.specific.data",
  "All-time ratings and history across every Season": "ui.all.time.ratings.and.history.across.every.season",
  "Điểm Elo và lịch sử qua tất cả Season": "ui.all.time.ratings.and.history.across.every.season",
  "Current official Titles and achievements across all Seasons": "ui.current.official.titles.and.achievements.across.all.seasons",
  "Danh hiệu và thành tích chính thức qua tất cả Season": "ui.current.official.titles.and.achievements.across.all.seasons",
  "The people behind this project": "ui.the.people.behind.this.project",
  "Những người thực hiện dự án": "ui.the.people.behind.this.project",
  "Manage your access to the workspace": "ui.manage.your.access.to.the.workspace",
  "Quản lý quyền truy cập": "ui.manage.your.access.to.the.workspace",
  "A long-running solo battle experiment in TABS": "ui.a.long.running.solo.battle.experiment.in.tabs",
  "Thí nghiệm chiến đấu solo dài hạn trong TABS": "ui.a.long.running.solo.battle.experiment.in.tabs",
  "MATCHES": "ui.matches",
  "SỐ MATCH": "ui.matches",
  "ROUNDS COMPLETED": "ui.rounds.completed",
  "ROUND ĐÃ HOÀN THÀNH": "ui.rounds.completed",
  "SEASON UNITS": "ui.season.units",
  "UNIT TRONG SEASON": "ui.season.units",
  "ALL-TIME RATED MATCHES": "ui.all.time.rated.matches",
  "MATCH ĐƯỢC TÍNH ELO": "ui.all.time.rated.matches",
  "Official records in this season": "ui.official.records.in.this.season",
  "Bản ghi chính thức trong Season này": "ui.official.records.in.this.season",
  "Season progress": "ui.season.progress",
  "Tiến độ Season": "ui.season.progress",
  "units in global roster": "ui.units.in.global.roster",
  "Unit trong danh sách toàn cục": "ui.units.in.global.roster",
  "Continuous Elo across Seasons": "ui.continuous.elo.across.seasons",
  "Elo tích lũy xuyên Season": "ui.continuous.elo.across.seasons",
  "SEASON STRUCTURE": "ui.season.structure",
  "CẤU TRÚC SEASON": "ui.season.structure",
  "Round breakdown": "ui.round.breakdown",
  "Tổng quan Round": "ui.round.breakdown",
  "official match records": "ui.official.match.records",
  "Match chính thức": "ui.official.match.records",
  "matches": "ui.matches.1",
  "Match": "ui.matches.1",
  "Select a Round to view its filtered Match list.": "ui.select.a.round.to.view.its.filtered.match.list",
  "Chọn một Round để xem danh sách Match đã lọc.": "ui.select.a.round.to.view.its.filtered.match.list",
  "LEADERBOARD": "ui.leaderboard",
  "BẢNG XẾP HẠNG": "ui.leaderboard",
  "Top Elo units": "ui.top.elo.units",
  "Top Unit theo Elo": "ui.top.elo.units",
  "View leaderboard →": "ui.view.leaderboard",
  "Xem bảng xếp hạng →": "ui.view.leaderboard",
  "RANK": "ui.rank",
  "HẠNG": "ui.rank",
  "RATING": "ui.rating",
  "ĐIỂM": "ui.rating",
  "W-D-L": "ui.w.d.l",
  "THẮNG-HÒA-THUA": "ui.w.d.l",
  "RECENT ACTIVITY": "ui.recent.activity",
  "HOẠT ĐỘNG GẦN ĐÂY": "ui.recent.activity",
  "Match records preview": "ui.match.records.preview",
  "Xem trước kết quả Match": "ui.match.records.preview",
  "All matches →": "ui.all.matches",
  "Tất cả Match →": "ui.all.matches",
  "OFFICIAL TOURNAMENT DATA": "ui.official.tournament.data",
  "DỮ LIỆU GIẢI ĐẤU CHÍNH THỨC": "ui.official.tournament.data",
  "All match records": "ui.all.match.records",
  "Tất cả kết quả Match": "ui.all.match.records",
  "All rounds": "ui.all.rounds",
  "Tất cả Round": "ui.all.rounds",
  "Close profile ×": "ui.close.profile",
  "Đóng hồ sơ ×": "ui.close.profile",
  "CURRENT ELO": "ui.current.elo",
  "ELO HIỆN TẠI": "ui.current.elo",
  "Provisional": "ui.provisional",
  "Tạm tính": "ui.provisional",
  "All-time rating": "ui.all.time.rating",
  "Điểm Elo toàn thời gian": "ui.all.time.rating",
  "Rated Matches": "ui.rated.matches",
  "Match được tính Elo": "ui.rated.matches",
  "All-time record": "ui.all.time.record",
  "Thành tích toàn thời gian": "ui.all.time.record",
  "PEAK ELO": "ui.peak.elo",
  "ELO CAO NHẤT": "ui.peak.elo",
  "Highest recorded rating": "ui.highest.recorded.rating",
  "Điểm cao nhất từng đạt": "ui.highest.recorded.rating",
  "ELO PROGRESSION": "ui.elo.progression",
  "DIỄN BIẾN ELO": "ui.elo.progression",
  "History across Seasons": "ui.history.across.seasons",
  "Lịch sử qua các Season": "ui.history.across.seasons",
  "Round updates": "ui.round.updates",
  "lần cập nhật Round": "ui.round.updates",
  "X-axis: Season / Round": "ui.x.axis.season.round",
  "Trục X: Season / Round": "ui.x.axis.season.round",
  "Select a point to open its Round": "ui.select.a.point.to.open.its.round",
  "Chọn điểm để mở Round": "ui.select.a.point.to.open.its.round",
  "No Elo history is available for this Unit.": "ui.no.elo.history.is.available.for.this.unit",
  "Chưa có dữ liệu Elo history cho Unit này.": "ui.no.elo.history.is.available.for.this.unit",
  "MATCH HISTORY": "ui.match.history",
  "LỊCH SỬ MATCH": "ui.match.history",
  "Opponents across Seasons": "ui.opponents.across.seasons",
  "Đối thủ qua các Season": "ui.opponents.across.seasons",
  "Search opponent…": "ui.search.opponent",
  "Tìm đối thủ…": "ui.search.opponent",
  "Loading Match history…": "ui.loading.match.history",
  "Đang tải lịch sử Match…": "ui.loading.match.history",
  "No Match History is available for this Unit.": "ui.no.match.history.is.available.for.this.unit",
  "Chưa có Match History cho Unit này.": "ui.no.match.history.is.available.for.this.unit",
  "Not rated": "ui.not.rated",
  "Không tính Elo": "ui.not.rated",
  "GLOBAL ROSTER": "ui.global.roster",
  "DANH SÁCH UNIT TOÀN CỤC": "ui.global.roster",
  "All units": "ui.all.units",
  "Tất cả Unit": "ui.all.units",
  "SEASON STATUS": "ui.season.status",
  "TRẠNG THÁI SEASON": "ui.season.status",
  "ALL-TIME RATING": "ui.all.time.rating.2",
  "ĐIỂM ELO TOÀN THỜI GIAN": "ui.all.time.rating.2",
  "Official Elo leaderboard": "ui.official.elo.leaderboard",
  "Bảng xếp hạng Elo chính thức": "ui.official.elo.leaderboard",
  "Search units…": "ui.search.units",
  "Tìm Unit…": "ui.search.units",
  "All-time Elo continues to accumulate across Seasons.": "ui.all.time.elo.continues.to.accumulate.across.seasons",
  "All-time Elo tiếp tục tích lũy xuyên suốt các Season.": "ui.all.time.elo.continues.to.accumulate.across.seasons",
  "PEAK": "ui.peak",
  "CAO NHẤT": "ui.peak",
  "STATUS": "ui.status",
  "TRẠNG THÁI": "ui.status",
  "Select a Unit to open its profile and Elo history across Seasons.": "ui.select.a.unit.to.open.its.profile.and.elo.history.across.seasons",
  "Chọn Unit để mở hồ sơ và Elo history xuyên Season.": "ui.select.a.unit.to.open.its.profile.and.elo.history.across.seasons",
  "MATCH DETAIL": "ui.match.detail",
  "CHI TIẾT MATCH": "ui.match.detail",
  "Unknown Unit": "ui.unknown.unit",
  "Unit không xác định": "ui.unknown.unit",
  "No advancement": "ui.no.advancement",
  "Không có Unit đi tiếp": "ui.no.advancement",
  "Draw": "ui.draw",
  "Hòa": "ui.draw",
  "No Matches match this filter.": "ui.no.matches.match.this.filter",
  "Chưa có Match nào trong bộ lọc này.": "ui.no.matches.match.this.filter",
  "THE EXPERIMENT": "ui.the.experiment",
  "THÍ NGHIỆM": "ui.the.experiment",
  "Finding the strongest solo Unit in TABS": "ui.finding.the.strongest.solo.unit.in.tabs",
  "Tìm Unit solo mạnh nhất trong TABS": "ui.finding.the.strongest.solo.unit.in.tabs",
  "ABOUT THE PROJECT": "ui.about.the.project",
  "VỀ DỰ ÁN": "ui.about.the.project",
  "Managed by Team Cats": "ui.managed.by.team.cats",
  "Được quản lý bởi Team Cats": "ui.managed.by.team.cats",
  "CSV import history": "ui.csv.import.history",
  "Lịch sử nhập CSV": "ui.csv.import.history",
  "SOURCE FILES & AUDIT LOG": "ui.source.files.audit.log",
  "TỆP NGUỒN & NHẬT KÝ KIỂM TOÁN": "ui.source.files.audit.log",
  "IMPORT DETAIL": "ui.import.detail",
  "CHI TIẾT IMPORT": "ui.import.detail",
  "FILE": "ui.file",
  "TỆP": "ui.file",
  "TOTAL": "ui.total",
  "TỔNG": "ui.total",
  "VALID": "ui.valid",
  "HỢP LỆ": "ui.valid",
  "UNRESOLVED": "ui.unresolved",
  "CHƯA XỬ LÝ": "ui.unresolved",
  "IMPORTED AT": "ui.imported.at",
  "THỜI ĐIỂM IMPORT": "ui.imported.at",
  "ACTIONS": "ui.actions",
  "THAO TÁC": "ui.actions",
  "Only Admins can import CSV. The current account is a Viewer.": "ui.only.admins.can.import.csv.the.current.account.is.a.viewer",
  "Chỉ Admin mới có quyền import CSV. Tài khoản hiện tại là Viewer.": "ui.only.admins.can.import.csv.the.current.account.is.a.viewer",
  "No import history for this Season.": "ui.no.import.history.for.this.season",
  "Chưa có lịch sử import cho Season này.": "ui.no.import.history.for.this.season",
  "CSV files only · 5 MB maximum": "ui.csv.files.only.5.mb.maximum",
  "Chỉ nhận .csv · tối đa 5 MB": "ui.csv.files.only.5.mb.maximum",
  "Click to replace file": "ui.click.to.replace.file",
  "Nhấn để thay file": "ui.click.to.replace.file",
  "Import and create a new Season": "ui.import.and.create.a.new.season",
  "Import và tạo Season mới": "ui.import.and.create.a.new.season",
  "Importing…": "ui.importing",
  "Đang import…": "ui.importing",
  "Syncing data from Supabase…": "ui.syncing.data.from.supabase",
  "Đang đồng bộ dữ liệu từ Supabase…": "ui.syncing.data.from.supabase",
  "No Seasons are available in the database.": "ui.no.seasons.are.available.in.the.database",
  "Chưa có Season nào trong database.": "ui.no.seasons.are.available.in.the.database",
  "TITLES & ACHIEVEMENTS": "ui.titles.achievements",
  "DANH HIỆU & THÀNH TÍCH": "ui.titles.achievements",
  "Titles & Achievements": "ui.titles.achievements.3",
  "Danh hiệu & Thành tích": "ui.titles.achievements.3",
  "Loading titles and achievements…": "ui.loading.titles.and.achievements",
  "Đang tải danh hiệu và thành tích…": "ui.loading.titles.and.achievements",
  "CURRENT TITLE · HIGHEST EVER": "ui.current.title.highest.ever",
  "DANH HIỆU HIỆN TẠI · CAO NHẤT TỪNG ĐẠT": "ui.current.title.highest.ever",
  "No confirmed awards yet.": "ui.no.confirmed.awards.yet",
  "Chưa có danh hiệu hoặc thành tích được xác nhận.": "ui.no.confirmed.awards.yet",
  "Title history": "ui.title.history",
  "Lịch sử danh hiệu": "ui.title.history",
  "Tournament achievements": "ui.tournament.achievements",
  "Thành tích giải đấu": "ui.tournament.achievements",
  "TOURNAMENT HONOURS": "ui.tournament.honours",
  "VINH DANH GIẢI ĐẤU": "ui.tournament.honours",
  "Title & Achievement System": "ui.title.achievement.system",
  "Hệ thống Danh hiệu & Thành tích": "ui.title.achievement.system",
  "Officially confirmed": "ui.officially.confirmed",
  "Đã xác nhận chính thức": "ui.officially.confirmed",
  "Awaiting confirmation": "ui.awaiting.confirmation",
  "Chờ xác nhận": "ui.awaiting.confirmation",
  "Titles are awarded by Tournament results, not Elo. Each Unit retains its highest Title; upgrades follow CM → UM → FM → TM. Achievements are recorded separately for each Season.": "ui.titles.are.awarded.by.tournament.results.not.elo.each.unit.retains.its",
  "Title chỉ đến từ Tournament, không đến từ Elo. Mỗi Unit giữ một Title cao nhất từng đạt; Title chỉ nâng cấp theo CM → UM → FM → TM. Achievements được lưu riêng theo từng Season.": "ui.titles.are.awarded.by.tournament.results.not.elo.each.unit.retains.its",
  "ADMIN WORKFLOW": "ui.admin.workflow",
  "QUY TRÌNH ADMIN": "ui.admin.workflow",
  "Review Season Final List": "ui.review.season.final.list",
  "Duyệt Final List của Season": "ui.review.season.final.list",
  "Correct Awards": "ui.correct.awards",
  "Sửa danh hiệu": "ui.correct.awards",
  "Loading Final List…": "ui.loading.final.list",
  "Đang tải Final List…": "ui.loading.final.list",
  "Review Season": "ui.review.season",
  "Season cần duyệt": "ui.review.season",
  "Add Unit to Final List": "ui.add.unit.to.final.list",
  "Thêm Unit vào Final List": "ui.add.unit.to.final.list",
  "Choose a Season Unit…": "ui.choose.a.season.unit",
  "Chọn Unit trong Season…": "ui.choose.a.season.unit",
  "Add Unit": "ui.add.unit",
  "Thêm Unit": "ui.add.unit",
  "R4 POINTS": "ui.r4.points",
  "ĐIỂM ROUND 4": "ui.r4.points",
  "PLACEMENT": "ui.placement",
  "THỨ HẠNG": "ui.placement",
  "AWARD": "ui.award",
  "DANH HIỆU": "ui.award",
  "Pending": "ui.pending",
  "Chờ xử lý": "ui.pending",
  "Remove": "ui.remove",
  "Xóa": "ui.remove",
  "Admin notes": "ui.admin.notes",
  "Ghi chú Admin": "ui.admin.notes",
  "Correction reason (required)": "ui.correction.reason.required",
  "Lý do chỉnh sửa (bắt buộc)": "ui.correction.reason.required",
  "Explain why this confirmed Final List needs correction…": "ui.explain.why.this.confirmed.final.list.needs.correction",
  "Giải thích lý do cần chỉnh sửa Final List đã xác nhận…": "ui.explain.why.this.confirmed.final.list.needs.correction",
  "Before / After preview": "ui.before.after.preview",
  "So sánh trước / sau": "ui.before.after.preview",
  "BEFORE": "ui.before",
  "TRƯỚC": "ui.before",
  "AFTER": "ui.after",
  "SAU": "ui.after",
  "Not in Final List": "ui.not.in.final.list",
  "Không có trong Final List": "ui.not.in.final.list",
  "No changes yet.": "ui.no.changes.yet",
  "Chưa có thay đổi.": "ui.no.changes.yet",
  "Cancel correction": "ui.cancel.correction",
  "Hủy chỉnh sửa": "ui.cancel.correction",
  "Saving correction…": "ui.saving.correction",
  "Đang lưu chỉnh sửa…": "ui.saving.correction",
  "Confirm correction": "ui.confirm.correction",
  "Xác nhận chỉnh sửa": "ui.confirm.correction",
  "Save draft": "ui.save.draft",
  "Lưu bản nháp": "ui.save.draft",
  "Confirming…": "ui.confirming",
  "Đang xác nhận…": "ui.confirming",
  "Confirm Final List & Award Titles": "ui.confirm.final.list.award.titles",
  "Xác nhận Final List & Trao danh hiệu": "ui.confirm.final.list.award.titles",
  "Viewers can see confirmed titles and results, but cannot edit or confirm the Final List.": "ui.viewers.can.see.confirmed.titles.and.results.but.cannot.edit.or.confir",
  "Viewer có thể xem danh hiệu và kết quả đã xác nhận, nhưng không thể sửa hoặc xác nhận Final List.": "ui.viewers.can.see.confirmed.titles.and.results.but.cannot.edit.or.confir",
  "Only completed Seasons can have their awards confirmed.": "ui.only.completed.seasons.can.have.their.awards.confirmed",
  "Chỉ Season có trạng thái completed mới được xác nhận danh hiệu.": "ui.only.completed.seasons.can.have.their.awards.confirmed",
  "AUDIT TRAIL": "ui.audit.trail",
  "NHẬT KÝ KIỂM TOÁN": "ui.audit.trail",
  "Correction History": "ui.correction.history",
  "Lịch sử chỉnh sửa": "ui.correction.history",
  "GLOBAL TITLE HOLDERS": "ui.global.title.holders",
  "CÁC DANH HIỆU TOÀN CỤC": "ui.global.title.holders",
  "Current Titles": "ui.current.titles",
  "Danh hiệu hiện tại": "ui.current.titles",
  "PERMANENT RECORDS": "ui.permanent.records",
  "HỒ SƠ LƯU TRỮ": "ui.permanent.records",
  "Tournament Achievements": "ui.tournament.achievements.4",
  "Achievements will appear here after an Admin confirms a Season.": "ui.achievements.will.appear.here.after.an.admin.confirms.a.season",
  "Achievements sẽ xuất hiện tại đây sau khi Admin xác nhận một Season.": "ui.achievements.will.appear.here.after.an.admin.confirms.a.season",
  "Signed in successfully.": "ui.signed.in.successfully",
  "Đăng nhập thành công.": "ui.signed.in.successfully",
  "Account created. If email confirmation is required, please check your inbox.": "ui.account.created.if.email.confirmation.is.required.please.check.your.in",
  "Tạo tài khoản thành công. Nếu cần xác nhận email, hãy kiểm tra hộp thư nhé.": "ui.account.created.if.email.confirmation.is.required.please.check.your.in",
  "Something went wrong. Please try again.": "ui.something.went.wrong.please.try.again",
  "Đã có lỗi xảy ra. Vui lòng thử lại.": "ui.something.went.wrong.please.try.again",
  "Checking account…": "ui.checking.account",
  "Đang kiểm tra tài khoản…": "ui.checking.account",
  "Supabase is not connected": "ui.supabase.is.not.connected",
  "Chưa kết nối Supabase": "ui.supabase.is.not.connected",
  "Check the Supabase URL and publishable key in the website environment variables.": "ui.check.the.supabase.url.and.publishable.key.in.the.website.environment.",
  "Hãy kiểm tra Supabase URL và publishable key trong biến môi trường của website.": "ui.check.the.supabase.url.and.publishable.key.in.the.website.environment.",
  "SIGNED IN": "ui.signed.in",
  "ĐÃ ĐĂNG NHẬP": "ui.signed.in",
  "Your account": "ui.your.account",
  "Tài khoản của bạn": "ui.your.account",
  "Sign out": "ui.sign.out",
  "Đăng xuất": "ui.sign.out",
  "OPTIONAL ACCOUNT": "ui.optional.account",
  "TÀI KHOẢN TÙY CHỌN": "ui.optional.account",
  "Welcome back": "ui.welcome.back",
  "Chào mừng trở lại": "ui.welcome.back",
  "Create account": "ui.create.account",
  "Tạo tài khoản": "ui.create.account",
  "You do not need an account to view Tournament and Elo data. Sign in if you manage the project or want account features.": "ui.you.do.not.need.an.account.to.view.tournament.and.elo.data.sign.in.if.",
  "Không cần tài khoản để xem dữ liệu Tournament và Elo. Đăng nhập nếu bạn có quyền quản lý hoặc muốn sử dụng các tiện ích dành cho tài khoản.": "ui.you.do.not.need.an.account.to.view.tournament.and.elo.data.sign.in.if.",
  "Password": "ui.password",
  "Mật khẩu": "ui.password",
  "Processing…": "ui.processing",
  "Đang xử lý…": "ui.processing",
  "Sign in": "ui.sign.in",
  "Đăng nhập": "ui.sign.in",
  "No account yet? Register": "ui.no.account.yet.register",
  "Chưa có tài khoản? Đăng ký": "ui.no.account.yet.register",
  "Already have an account? Sign in": "ui.already.have.an.account.sign.in",
  "Đã có tài khoản? Đăng nhập": "ui.already.have.an.account.sign.in",
  "Final List and placements saved as a draft.": "ui.final.list.and.placements.saved.as.a.draft",
  "Đã lưu bản nháp Final List và thứ hạng.": "ui.final.list.and.placements.saved.as.a.draft",
  "The Final List has no Units.": "ui.the.final.list.has.no.units",
  "Final List chưa có Unit nào.": "ui.the.final.list.has.no.units",
  "Enter a valid placement (positive integer) for every Unit in the Final List.": "ui.enter.a.valid.placement.positive.integer.for.every.unit.in.the.final.l",
  "Hãy nhập thứ hạng hợp lệ (số nguyên từ 1 trở lên) cho tất cả Unit trong Final List.": "ui.enter.a.valid.placement.positive.integer.for.every.unit.in.the.final.l",
  "No Round 4 Matches were found to suggest a Final List. You can add Units manually.": "ui.no.round.4.matches.were.found.to.suggest.a.final.list.you.can.add.unit",
  "Không tìm thấy Match Round 4 để gợi ý Final List. Bạn có thể thêm Unit thủ công.": "ui.no.round.4.matches.were.found.to.suggest.a.final.list.you.can.add.unit",
  "The current account is a Viewer.": "ui.the.current.account.is.a.viewer",
  "Tài khoản hiện tại là Viewer.": "ui.the.current.account.is.a.viewer",
  "Champion": "ui.champion",
  "Quán quân": "ui.champion",
  "Runner-up": "ui.runner.up",
  "Á quân": "ui.runner.up",
  "No confirmed awards yet": "ui.no.confirmed.awards.yet.5",
  "Chưa có danh hiệu được xác nhận": "ui.no.confirmed.awards.yet.5",
  "No Season selected": "ui.no.season.selected",
  "Chưa chọn Season": "ui.no.season.selected",
  "Other Final List Units": "ui.other.final.list.units",
  "Các Unit còn lại trong Final List": "ui.other.final.list.units",
  "The Final List is suggested from Units appearing in Round 4. Initial placements use total Battle points (Win = 1, Draw = 0.5, Loss = 0); tied Units share a placement. Admin should review the list, add any missing Bye Units, and verify placements before confirmation.": "ui.the.final.list.is.suggested.from.units.appearing.in.round.4.initial.pl",
  "Final List được gợi ý từ các Unit xuất hiện trong Round 4. Placement ban đầu được tính theo tổng điểm Battle (Win = 1, Draw = 0,5, Loss = 0); các Unit đồng điểm tự động có shared placement. Admin vẫn cần rà soát danh sách, bổ sung Unit nhận Bye nếu thiếu và kiểm tra thứ hạng trước khi xác nhận.": "ui.the.final.list.is.suggested.from.units.appearing.in.round.4.initial.pl",
  "TABS · SOLO UNIT": "ui.tabs.solo.unit",
  "TABS · UNIT ĐƠN": "ui.tabs.solo.unit",
  "Xem ": "ui.view",
  "Showing ": "ui.showing",
  "Đang hiển thị ": "ui.showing",
  " of ": "ui.of",
  " trên tổng số ": "ui.of",
  " Match": "ui.matches.6",
  "Y-axis: ": "ui.y.axis",
  "Trục Y: ": "ui.y.axis",
  "Rank among ": "ui.rank.among",
  "Hạng trong số ": "ui.rank.among",
  " Unit": "ui.units.7",
  " wins": "ui.wins",
  " thắng": "ui.wins",
  "Draws: ": "ui.draws",
  "Số lượt hòa: ": "ui.draws",
  "Status: ": "ui.status.8",
  "Trạng thái: ": "ui.status.8",
  "Notes: ": "ui.notes",
  "Ghi chú: ": "ui.notes",
  "Units: ": "ui.units.9",
  "Số Unit: ": "ui.units.9",
  "Budget: ": "ui.budget",
  "Ngân sách: ": "ui.budget",
  "The experiment is ongoing. Results are updated as new Seasons are completed.": "ui.the.experiment.is.ongoing.results.are.updated.as.new.seasons.are.compl",
  "Thí nghiệm vẫn đang diễn ra. Kết quả được cập nhật khi các Season mới hoàn thành.": "ui.the.experiment.is.ongoing.results.are.updated.as.new.seasons.are.compl",
  "Each Season runs a structured tournament to determine which Units advance and reach the Final List.": "ui.each.season.runs.a.structured.tournament.to.determine.which.units.adva",
  "Mỗi Season tổ chức một giải đấu có cấu trúc để xác định các Unit đi tiếp và góp mặt trong Final List.": "ui.each.season.runs.a.structured.tournament.to.determine.which.units.adva",
  "All-time Elo tracks competitive strength across Seasons without resetting ratings.": "ui.all.time.elo.tracks.competitive.strength.across.seasons.without.resett",
  "Elo toàn thời gian theo dõi sức mạnh cạnh tranh qua các Season mà không đặt lại điểm.": "ui.all.time.elo.tracks.competitive.strength.across.seasons.without.resett",
  "Official honours are awarded from confirmed Tournament placements, separately from Elo.": "ui.official.honours.are.awarded.from.confirmed.tournament.placements.sepa",
  "Danh hiệu chính thức được trao dựa trên thứ hạng Tournament đã xác nhận, độc lập với Elo.": "ui.official.honours.are.awarded.from.confirmed.tournament.placements.sepa",
  "TABS Experiments is a long-running project that compares units in Totally Accurate Battle Simulator through controlled solo battles.": "ui.tabs.experiments.is.a.long.running.project.that.compares.units.in.tota",
  "TABS Experiments là dự án dài hạn so sánh các Unit trong Totally Accurate Battle Simulator thông qua những trận solo có kiểm soát.": "ui.tabs.experiments.is.a.long.running.project.that.compares.units.in.tota",
  "TABS Experiments tracks and records battle experiment results in Totally Accurate Battle Simulator (TABS), including Tournament, Unit Rankings and Elo Ratings.": "ui.tabs.experiments.tracks.and.records.battle.experiment.results.in.total",
  "TABS Experiments theo dõi và lưu trữ kết quả thí nghiệm chiến đấu trong Totally Accurate Battle Simulator (TABS), bao gồm Tournament, xếp hạng Unit và điểm Elo.": "ui.tabs.experiments.tracks.and.records.battle.experiment.results.in.total",
  "An independent project built around curiosity, competition and careful record-keeping.": "ui.an.independent.project.built.around.curiosity.competition.and.careful.",
  "Một dự án độc lập được xây dựng từ sự tò mò, tinh thần cạnh tranh và việc lưu trữ kết quả cẩn thận.": "ui.an.independent.project.built.around.curiosity.competition.and.careful.",
  "Admin selects a CSV that follows the TABS template. The system validates the data, stores the original file in a private bucket, then creates a Season and updates Elo in a transaction. Import history allows the original file to be downloaded and unresolved rows to be reviewed.": "ui.admin.selects.a.csv.that.follows.the.tabs.template.the.system.validate",
  "Admin chọn CSV theo mẫu TABS. Hệ thống kiểm tra dữ liệu, lưu nguyên file gốc vào bucket riêng tư, sau đó tạo Season và cập nhật Elo trong transaction. Lịch sử import cho phép tải lại file và xem từng unresolved row.": "ui.admin.selects.a.csv.that.follows.the.tabs.template.the.system.validate",
  "Select a Season CSV file": "ui.select.a.season.csv.file",
  "Chọn tệp CSV Season": "ui.select.a.season.csv.file",
  "CSV files must not exceed 5 MB.": "ui.csv.files.must.not.exceed.5.mb",
  "Tệp CSV không được vượt quá 5 MB.": "ui.csv.files.must.not.exceed.5.mb",
  "Imported ": "ui.imported",
  "Đã nhập ": "ui.imported",
  "Saved the original CSV for ": "ui.saved.the.original.csv.for",
  "Đã lưu file CSV gốc cho ": "ui.saved.the.original.csv.for",
  "Could not save the original CSV file.": "ui.could.not.save.the.original.csv.file",
  "Không thể lưu file CSV gốc.": "ui.could.not.save.the.original.csv.file",
  "Could not download the original CSV file.": "ui.could.not.download.the.original.csv.file",
  "Không thể tải file CSV gốc.": "ui.could.not.download.the.original.csv.file",
  "Could not load Season: ": "ui.could.not.load.season",
  "Không thể tải Season: ": "ui.could.not.load.season",
  "Could not load Season data: ": "ui.could.not.load.season.data",
  "Không thể tải dữ liệu Season: ": "ui.could.not.load.season.data",
  "Could not load Matches: ": "ui.could.not.load.matches",
  "Không thể tải Match: ": "ui.could.not.load.matches",
  "Could not load Match History: ": "ui.could.not.load.match.history",
  "Không thể tải Match History: ": "ui.could.not.load.match.history",
  "Supabase is not configured. Check the website environment variables.": "ui.supabase.is.not.configured.check.the.website.environment.variables",
  "Supabase chưa được cấu hình. Hãy kiểm tra biến môi trường của website.": "ui.supabase.is.not.configured.check.the.website.environment.variables",
  "Could not identify the Admin account.": "ui.could.not.identify.the.admin.account",
  "Không xác định được tài khoản Admin.": "ui.could.not.identify.the.admin.account",
  "Only Admins can import CSV.": "ui.only.admins.can.import.csv",
  "Chỉ Admin mới có quyền import CSV.": "ui.only.admins.can.import.csv",
  "Confirmed awards for ": "ui.confirmed.awards.for",
  "Đã xác nhận thành tích cho ": "ui.confirmed.awards.for",
  " Units; ": "ui.unit",
  " Titles awarded or upgraded.": "ui.titles.awarded.or.upgraded",
  " Title được cấp hoặc nâng cấp.": "ui.titles.awarded.or.upgraded",
  "Updated the Final List and recalculated Titles for ": "ui.updated.the.final.list.and.recalculated.titles.for",
  "Đã cập nhật Final List và tính lại Title cho ": "ui.updated.the.final.list.and.recalculated.titles.for",
  " Units. The audit history has been saved.": "ui.units.the.audit.history.has.been.saved",
  " Unit. Audit history đã được lưu.": "ui.units.the.audit.history.has.been.saved",
  "This Season was confirmed on ": "ui.this.season.was.confirmed.on",
  "Season này đã được xác nhận ngày ": "ui.this.season.was.confirmed.on",
  ". Any changes after confirmation are recorded in the audit history.": "ui.any.changes.after.confirmation.are.recorded.in.the.audit.history",
  ". Mọi thay đổi sau xác nhận sẽ được lưu vào audit history.": "ui.any.changes.after.confirmation.are.recorded.in.the.audit.history",
  "Notes about confirmation, shared placements or Bye cases…": "ui.notes.about.confirmation.shared.placements.or.bye.cases",
  "Ghi chú xác nhận, shared placements hoặc trường hợp Bye…": "ui.notes.about.confirmation.shared.placements.or.bye.cases",
  "No Units have received an official Title yet.": "ui.no.units.have.received.an.official.title.yet",
  "Chưa có Unit nào được phong Title chính thức.": "ui.no.units.have.received.an.official.title.yet",
  "No import history is available for this Season.": "ui.no.import.history.is.available.for.this.season",
  "This import has no unresolved records.": "ui.this.import.has.no.unresolved.records",
  "Import này không có unresolved records.": "ui.this.import.has.no.unresolved.records",
  "Import blocked — fix ": "ui.import.blocked.fix",
  "Không thể import — cần sửa ": "ui.import.blocked.fix",
  " errors:": "ui.errors",
  " lỗi:": "ui.errors",
  " warnings:": "ui.warnings",
  " cảnh báo:": "ui.warnings",
  "Structure and basic data checks passed. Ready to import.": "ui.structure.and.basic.data.checks.passed.ready.to.import",
  "Kiểm tra cấu trúc và dữ liệu cơ bản thành công. Có thể import.": "ui.structure.and.basic.data.checks.passed.ready.to.import",
  "…and ": "ui.and",
  "…và ": "ui.and",
  " other errors": "ui.other.errors",
  " lỗi khác": "ui.other.errors",
  "Download CSV": "ui.download.csv",
  "Tải CSV": "ui.download.csv",
  "Attach CSV": "ui.attach.csv",
  "Đính kèm CSV": "ui.attach.csv",
  "Hide details": "ui.hide.details",
  "Ẩn chi tiết": "ui.hide.details",
  "Details": "ui.details",
  "Chi tiết": "ui.details",
  "Archived": "ui.archived",
  "Đã lưu trữ": "ui.archived",
  "Not archived": "ui.not.archived",
  "Chưa lưu trữ": "ui.not.archived",
  "Original CSV archived in private Storage.": "ui.original.csv.archived.in.private.storage",
  "CSV gốc đã được lưu trong Storage riêng tư.": "ui.original.csv.archived.in.private.storage",
  "Original CSV has not been archived yet.": "ui.original.csv.has.not.been.archived.yet",
  "CSV gốc chưa được lưu trữ.": "ui.original.csv.has.not.been.archived.yet",
  "Choose a target Season for imports": "ui.choose.a.target.season.for.imports",
  "Chọn Season đích để import": "ui.choose.a.target.season.for.imports",
  "Đích import · ": "ui.import.destination",
  "No opponents match your search.": "ui.no.opponents.match.your.search",
  "Không có đối thủ phù hợp với tìm kiếm.": "ui.no.opponents.match.your.search",
  "Search unit name or ID…": "ui.search.unit.name.or.id",
  "Tìm tên Unit hoặc ID…": "ui.search.unit.name.or.id",
  "Search opponents in Match History": "ui.search.opponents.in.match.history",
  "Tìm đối thủ trong lịch sử Match": "ui.search.opponents.in.match.history",
  "Established": "ui.established",
  "Đã xác lập": "ui.established",
  "Not selected": "ui.not.selected",
  "Chưa tham gia": "ui.not.selected",
  "UNDECIDED": "ui.undecided",
  "CHƯA PHÂN ĐỊNH": "ui.undecided",
  "WIN": "ui.win",
  "THẮNG": "ui.win",
  "LOSS": "ui.loss",
  "THUA": "ui.loss",
  "DRAW": "ui.draw.10",
  "HÒA": "ui.draw.10",
  "Before": "ui.before.11",
  "Trước": "ui.before.11",
  "After": "ui.after.12",
  "Sau": "ui.after.12",
  "Chỉ chấp nhận tệp .csv.": "ui.chi.chap.nhan.tep.csv",
  "Only .csv files are accepted.": "ui.chi.chap.nhan.tep.csv",
  "Import thất bại.": "ui.import.that.bai",
  "Import failed.": "ui.import.that.bai",
  "Đã đăng nhập thành công.": "ui.a.ang.nhap.thanh.cong",
  "Không thể đăng xuất.": "ui.khong.the.ang.xuat",
  "Could not sign out.": "ui.khong.the.ang.xuat",
  "Không thể tải lịch sử Match: ": "ui.khong.the.tai.lich.su.match",
  " Match, ": "ui.match",
  " Unit, ": "ui.unit.13",
  " Unresolved record. CSV gốc đã được lưu vào Storage và Elo đã cập nhật.": "ui.unresolved.record.csv.goc.a.uoc.luu.vao.storage.va.elo.a.cap.nhat",
  " Unresolved records. The original CSV has been saved to Storage and Elo has been updated.": "ui.unresolved.record.csv.goc.a.uoc.luu.vao.storage.va.elo.a.cap.nhat",
  "Không có Match nào trong bộ lọc này.": "ui.khong.co.match.nao.trong.bo.loc.nay",
  "Correction reason is required.": "ui.correction.reason.is.required",
  "Vui lòng nhập lý do chỉnh sửa.": "ui.correction.reason.is.required",
  "There are no changes to save.": "ui.there.are.no.changes.to.save",
  "Không có thay đổi nào để lưu.": "ui.there.are.no.changes.to.save",
  "Every Unit needs a valid positive integer placement.": "ui.every.unit.needs.a.valid.positive.integer.placement",
  "Mỗi Unit phải có thứ hạng là số nguyên dương hợp lệ.": "ui.every.unit.needs.a.valid.positive.integer.placement",
  "Viewers can see confirmed Titles and results, but cannot edit or confirm the Final List.": "ui.viewer.co.the.xem.danh.hieu.va.ket.qua.a.xac.nhan.nhung.khong.the.sua.",
  "Only completed Seasons can have awards confirmed.": "ui.chi.season.co.trang.thai.completed.moi.uoc.xac.nhan.danh.hieu",
  " Units.": "ui.units.14",
  "Removed": "ui.removed",
  "Đã xóa": "ui.removed",
  "LANGUAGE": "ui.language",
  "NGÔN NGỮ": "ui.language",
  "Load 10 more": "ui.load.10.more",
  "Tải thêm 10": "ui.load.10.more",
  "ABOUT US": "ui.about.us.15",
  "VỀ CHÚNG TÔI": "ui.about.us.15",
  "Download original CSV": "ui.download.original.csv",
  "Tải CSV gốc": "ui.download.original.csv",
  "Import detail": "ui.import.detail.16",
  "Chi tiết Import": "ui.import.detail.16",
  "OFFICIAL": "ui.official",
  "CHÍNH THỨC": "ui.official",
  "Top 1": "ui.top.1",
  "Top 2": "ui.top.2",
  "Top 3": "ui.top.3",
  "Candidate Master": "ui.candidate.master",
  "Unit Master": "ui.unit.master",
  "Faction Master": "ui.faction.master",
  "TABS Master": "ui.tabs.master",
  "Current Title · Highest Ever": "ui.current.title.highest.ever.17",
  "Danh hiệu hiện tại · Cao nhất từng đạt": "ui.current.title.highest.ever.17",
  "Close ×": "ui.close",
  "Đóng ×": "ui.close",
  "Close": "ui.close.18",
  "Đóng": "ui.close.18",
  "Rank": "ui.rank.19",
  "Hạng": "ui.rank.19",
  "Rating": "ui.rating.20",
  "Round": "ui.round",
  "Season": "ui.season",
  "Unit": "ui.unit.22",
  "Loading…": "ui.loading",
  "Đang tải…": "ui.loading",
  "Loading...": "ui.loading.23",
  "Đang tải...": "ui.loading.23",
  "Loading": "ui.loading.24",
  "Đang tải": "ui.loading.24",
  "Error": "ui.error",
  "Lỗi": "ui.error",
  "Success": "ui.success",
  "Thành công": "ui.success",
  "Select a file": "ui.select.a.file",
  "Chọn tệp": "ui.select.a.file",
  "Select Season": "ui.select.season",
  "Chọn Season": "ui.select.season",
  "SEASON": "ui.season.25",
  "Chọn một Round để mở danh sách Match đã lọc.": "ui.overview.round.selectHint",
  "Rounds": "ui.labels.rounds",
  "Matches": "ui.labels.matches",
  "Units": "ui.labels.units",
  "Unresolved": "ui.labels.unresolved"
}: Record<string, string> = {
  "TOURNAMENT": "ui.tournament",
  "GIẢI ĐẤU": "ui.tournament",
  "INFORMATION": "ui.information",
  "THÔNG TIN": "ui.information",
  "MANAGEMENT": "ui.management",
  "QUẢN LÝ": "ui.management",
  "PROJECT": "ui.project",
  "DỰ ÁN": "ui.project",
  "ACCOUNT": "ui.account",
  "TÀI KHOẢN": "ui.account",
  "Overview": "ui.overview",
  "Tổng quan": "ui.overview",
  "Results": "ui.results",
  "Kết quả": "ui.results",
  "Unit Roster": "ui.unit.roster",
  "Danh sách Unit": "ui.unit.roster",
  "Experiment": "ui.experiment",
  "Thí nghiệm": "ui.experiment",
  "Elo Ratings": "ui.elo.ratings",
  "Điểm Elo": "ui.elo.ratings",
  "Titles": "ui.titles",
  "Danh hiệu": "ui.titles",
  "Imports": "ui.imports",
  "Nhập dữ liệu": "ui.imports",
  "About Us": "ui.about.us",
  "Về chúng tôi": "ui.about.us",
  "Resources": "ui.resources",
  "Tài liệu": "ui.resources",
  "Profile": "ui.profile",
  "Tài khoản": "ui.profile",
  "Sign in / Register": "ui.sign.in.register",
  "Đăng nhập / Đăng ký": "ui.sign.in.register",
  "Live database": "ui.live.database",
  "Cơ sở dữ liệu trực tuyến": "ui.live.database",
  "Synced from Supabase": "ui.synced.from.supabase",
  "Đồng bộ từ Supabase": "ui.synced.from.supabase",
  "TARGET SEASON": "ui.target.season",
  "SEASON ĐÍCH": "ui.target.season",
  "ALL SEASONS": "ui.all.seasons",
  "TẤT CẢ SEASON": "ui.all.seasons",
  "GLOBAL RECORDS": "ui.global.records",
  "HỒ SƠ TOÀN CỤC": "ui.global.records",
  "TABS · TOURNAMENT TRACKER": "ui.tabs.tournament.tracker",
  "TABS · THEO DÕI GIẢI ĐẤU": "ui.tabs.tournament.tracker",
  "SUPABASE DATA": "ui.supabase.data",
  "DỮ LIỆU SUPABASE": "ui.supabase.data",
  "Season-specific data": "ui.season.specific.data",
  "Dữ liệu theo Season": "ui.season.specific.data",
  "All-time ratings and history across every Season": "ui.all.time.ratings.and.history.across.every.season",
  "Điểm Elo và lịch sử qua tất cả Season": "ui.all.time.ratings.and.history.across.every.season",
  "Current official Titles and achievements across all Seasons": "ui.current.official.titles.and.achievements.across.all.seasons",
  "Danh hiệu và thành tích chính thức qua tất cả Season": "ui.current.official.titles.and.achievements.across.all.seasons",
  "The people behind this project": "ui.the.people.behind.this.project",
  "Những người thực hiện dự án": "ui.the.people.behind.this.project",
  "Manage your access to the workspace": "ui.manage.your.access.to.the.workspace",
  "Quản lý quyền truy cập": "ui.manage.your.access.to.the.workspace",
  "A long-running solo battle experiment in TABS": "ui.a.long.running.solo.battle.experiment.in.tabs",
  "Thí nghiệm chiến đấu solo dài hạn trong TABS": "ui.a.long.running.solo.battle.experiment.in.tabs",
  "MATCHES": "ui.matches",
  "SỐ MATCH": "ui.matches",
  "ROUNDS COMPLETED": "ui.rounds.completed",
  "ROUND ĐÃ HOÀN THÀNH": "ui.rounds.completed",
  "SEASON UNITS": "ui.season.units",
  "UNIT TRONG SEASON": "ui.season.units",
  "ALL-TIME RATED MATCHES": "ui.all.time.rated.matches",
  "MATCH ĐƯỢC TÍNH ELO": "ui.all.time.rated.matches",
  "Official records in this season": "ui.official.records.in.this.season",
  "Bản ghi chính thức trong Season này": "ui.official.records.in.this.season",
  "Season progress": "ui.season.progress",
  "Tiến độ Season": "ui.season.progress",
  "units in global roster": "ui.units.in.global.roster",
  "Unit trong danh sách toàn cục": "ui.units.in.global.roster",
  "Continuous Elo across Seasons": "ui.continuous.elo.across.seasons",
  "Elo tích lũy xuyên Season": "ui.continuous.elo.across.seasons",
  "SEASON STRUCTURE": "ui.season.structure",
  "CẤU TRÚC SEASON": "ui.season.structure",
  "Round breakdown": "ui.round.breakdown",
  "Tổng quan Round": "ui.round.breakdown",
  "official match records": "ui.official.match.records",
  "Match chính thức": "ui.official.match.records",
  "matches": "ui.matches.1",
  "Match": "ui.matches.1",
  "Select a Round to view its filtered Match list.": "ui.select.a.round.to.view.its.filtered.match.list",
  "Chọn một Round để xem danh sách Match đã lọc.": "ui.select.a.round.to.view.its.filtered.match.list",
  "LEADERBOARD": "ui.leaderboard",
  "BẢNG XẾP HẠNG": "ui.leaderboard",
  "Top Elo units": "ui.top.elo.units",
  "Top Unit theo Elo": "ui.top.elo.units",
  "View leaderboard →": "ui.view.leaderboard",
  "Xem bảng xếp hạng →": "ui.view.leaderboard",
  "RANK": "ui.rank",
  "HẠNG": "ui.rank",
  "RATING": "ui.rating",
  "ĐIỂM": "ui.rating",
  "W-D-L": "ui.w.d.l",
  "THẮNG-HÒA-THUA": "ui.w.d.l",
  "RECENT ACTIVITY": "ui.recent.activity",
  "HOẠT ĐỘNG GẦN ĐÂY": "ui.recent.activity",
  "Match records preview": "ui.match.records.preview",
  "Xem trước kết quả Match": "ui.match.records.preview",
  "All matches →": "ui.all.matches",
  "Tất cả Match →": "ui.all.matches",
  "OFFICIAL TOURNAMENT DATA": "ui.official.tournament.data",
  "DỮ LIỆU GIẢI ĐẤU CHÍNH THỨC": "ui.official.tournament.data",
  "All match records": "ui.all.match.records",
  "Tất cả kết quả Match": "ui.all.match.records",
  "All rounds": "ui.all.rounds",
  "Tất cả Round": "ui.all.rounds",
  "Close profile ×": "ui.close.profile",
  "Đóng hồ sơ ×": "ui.close.profile",
  "CURRENT ELO": "ui.current.elo",
  "ELO HIỆN TẠI": "ui.current.elo",
  "Provisional": "ui.provisional",
  "Tạm tính": "ui.provisional",
  "All-time rating": "ui.all.time.rating",
  "Điểm Elo toàn thời gian": "ui.all.time.rating",
  "Rated Matches": "ui.rated.matches",
  "Match được tính Elo": "ui.rated.matches",
  "All-time record": "ui.all.time.record",
  "Thành tích toàn thời gian": "ui.all.time.record",
  "PEAK ELO": "ui.peak.elo",
  "ELO CAO NHẤT": "ui.peak.elo",
  "Highest recorded rating": "ui.highest.recorded.rating",
  "Điểm cao nhất từng đạt": "ui.highest.recorded.rating",
  "ELO PROGRESSION": "ui.elo.progression",
  "DIỄN BIẾN ELO": "ui.elo.progression",
  "History across Seasons": "ui.history.across.seasons",
  "Lịch sử qua các Season": "ui.history.across.seasons",
  "Round updates": "ui.round.updates",
  "lần cập nhật Round": "ui.round.updates",
  "X-axis: Season / Round": "ui.x.axis.season.round",
  "Trục X: Season / Round": "ui.x.axis.season.round",
  "Select a point to open its Round": "ui.select.a.point.to.open.its.round",
  "Chọn điểm để mở Round": "ui.select.a.point.to.open.its.round",
  "No Elo history is available for this Unit.": "ui.no.elo.history.is.available.for.this.unit",
  "Chưa có dữ liệu Elo history cho Unit này.": "ui.no.elo.history.is.available.for.this.unit",
  "MATCH HISTORY": "ui.match.history",
  "LỊCH SỬ MATCH": "ui.match.history",
  "Opponents across Seasons": "ui.opponents.across.seasons",
  "Đối thủ qua các Season": "ui.opponents.across.seasons",
  "Search opponent…": "ui.search.opponent",
  "Tìm đối thủ…": "ui.search.opponent",
  "Loading Match history…": "ui.loading.match.history",
  "Đang tải lịch sử Match…": "ui.loading.match.history",
  "No Match History is available for this Unit.": "ui.no.match.history.is.available.for.this.unit",
  "Chưa có Match History cho Unit này.": "ui.no.match.history.is.available.for.this.unit",
  "Not rated": "ui.not.rated",
  "Không tính Elo": "ui.not.rated",
  "GLOBAL ROSTER": "ui.global.roster",
  "DANH SÁCH UNIT TOÀN CỤC": "ui.global.roster",
  "All units": "ui.all.units",
  "Tất cả Unit": "ui.all.units",
  "SEASON STATUS": "ui.season.status",
  "TRẠNG THÁI SEASON": "ui.season.status",
  "ALL-TIME RATING": "ui.all.time.rating.2",
  "ĐIỂM ELO TOÀN THỜI GIAN": "ui.all.time.rating.2",
  "Official Elo leaderboard": "ui.official.elo.leaderboard",
  "Bảng xếp hạng Elo chính thức": "ui.official.elo.leaderboard",
  "Search units…": "ui.search.units",
  "Tìm Unit…": "ui.search.units",
  "All-time Elo continues to accumulate across Seasons.": "ui.all.time.elo.continues.to.accumulate.across.seasons",
  "All-time Elo tiếp tục tích lũy xuyên suốt các Season.": "ui.all.time.elo.continues.to.accumulate.across.seasons",
  "PEAK": "ui.peak",
  "CAO NHẤT": "ui.peak",
  "STATUS": "ui.status",
  "TRẠNG THÁI": "ui.status",
  "Select a Unit to open its profile and Elo history across Seasons.": "ui.select.a.unit.to.open.its.profile.and.elo.history.across.seasons",
  "Chọn Unit để mở hồ sơ và Elo history xuyên Season.": "ui.select.a.unit.to.open.its.profile.and.elo.history.across.seasons",
  "MATCH DETAIL": "ui.match.detail",
  "CHI TIẾT MATCH": "ui.match.detail",
  "Unknown Unit": "ui.unknown.unit",
  "Unit không xác định": "ui.unknown.unit",
  "No advancement": "ui.no.advancement",
  "Không có Unit đi tiếp": "ui.no.advancement",
  "Draw": "ui.draw",
  "Hòa": "ui.draw",
  "No Matches match this filter.": "ui.no.matches.match.this.filter",
  "Chưa có Match nào trong bộ lọc này.": "ui.no.matches.match.this.filter",
  "THE EXPERIMENT": "ui.the.experiment",
  "THÍ NGHIỆM": "ui.the.experiment",
  "Finding the strongest solo Unit in TABS": "ui.finding.the.strongest.solo.unit.in.tabs",
  "Tìm Unit solo mạnh nhất trong TABS": "ui.finding.the.strongest.solo.unit.in.tabs",
  "ABOUT THE PROJECT": "ui.about.the.project",
  "VỀ DỰ ÁN": "ui.about.the.project",
  "Managed by Team Cats": "ui.managed.by.team.cats",
  "Được quản lý bởi Team Cats": "ui.managed.by.team.cats",
  "CSV import history": "ui.csv.import.history",
  "Lịch sử nhập CSV": "ui.csv.import.history",
  "SOURCE FILES & AUDIT LOG": "ui.source.files.audit.log",
  "TỆP NGUỒN & NHẬT KÝ KIỂM TOÁN": "ui.source.files.audit.log",
  "IMPORT DETAIL": "ui.import.detail",
  "CHI TIẾT IMPORT": "ui.import.detail",
  "FILE": "ui.file",
  "TỆP": "ui.file",
  "TOTAL": "ui.total",
  "TỔNG": "ui.total",
  "VALID": "ui.valid",
  "HỢP LỆ": "ui.valid",
  "UNRESOLVED": "ui.unresolved",
  "CHƯA XỬ LÝ": "ui.unresolved",
  "IMPORTED AT": "ui.imported.at",
  "THỜI ĐIỂM IMPORT": "ui.imported.at",
  "ACTIONS": "ui.actions",
  "THAO TÁC": "ui.actions",
  "Only Admins can import CSV. The current account is a Viewer.": "ui.only.admins.can.import.csv.the.current.account.is.a.viewer",
  "Chỉ Admin mới có quyền import CSV. Tài khoản hiện tại là Viewer.": "ui.only.admins.can.import.csv.the.current.account.is.a.viewer",
  "No import history for this Season.": "ui.no.import.history.for.this.season",
  "Chưa có lịch sử import cho Season này.": "ui.no.import.history.for.this.season",
  "CSV files only · 5 MB maximum": "ui.csv.files.only.5.mb.maximum",
  "Chỉ nhận .csv · tối đa 5 MB": "ui.csv.files.only.5.mb.maximum",
  "Click to replace file": "ui.click.to.replace.file",
  "Nhấn để thay file": "ui.click.to.replace.file",
  "Import and create a new Season": "ui.import.and.create.a.new.season",
  "Import và tạo Season mới": "ui.import.and.create.a.new.season",
  "Importing…": "ui.importing",
  "Đang import…": "ui.importing",
  "Syncing data from Supabase…": "ui.syncing.data.from.supabase",
  "Đang đồng bộ dữ liệu từ Supabase…": "ui.syncing.data.from.supabase",
  "No Seasons are available in the database.": "ui.no.seasons.are.available.in.the.database",
  "Chưa có Season nào trong database.": "ui.no.seasons.are.available.in.the.database",
  "TITLES & ACHIEVEMENTS": "ui.titles.achievements",
  "DANH HIỆU & THÀNH TÍCH": "ui.titles.achievements",
  "Titles & Achievements": "ui.titles.achievements.3",
  "Danh hiệu & Thành tích": "ui.titles.achievements.3",
  "Loading titles and achievements…": "ui.loading.titles.and.achievements",
  "Đang tải danh hiệu và thành tích…": "ui.loading.titles.and.achievements",
  "CURRENT TITLE · HIGHEST EVER": "ui.current.title.highest.ever",
  "DANH HIỆU HIỆN TẠI · CAO NHẤT TỪNG ĐẠT": "ui.current.title.highest.ever",
  "No confirmed awards yet.": "ui.no.confirmed.awards.yet",
  "Chưa có danh hiệu hoặc thành tích được xác nhận.": "ui.no.confirmed.awards.yet",
  "Title history": "ui.title.history",
  "Lịch sử danh hiệu": "ui.title.history",
  "Tournament achievements": "ui.tournament.achievements",
  "Thành tích giải đấu": "ui.tournament.achievements",
  "TOURNAMENT HONOURS": "ui.tournament.honours",
  "VINH DANH GIẢI ĐẤU": "ui.tournament.honours",
  "Title & Achievement System": "ui.title.achievement.system",
  "Hệ thống Danh hiệu & Thành tích": "ui.title.achievement.system",
  "Officially confirmed": "ui.officially.confirmed",
  "Đã xác nhận chính thức": "ui.officially.confirmed",
  "Awaiting confirmation": "ui.awaiting.confirmation",
  "Chờ xác nhận": "ui.awaiting.confirmation",
  "Titles are awarded by Tournament results, not Elo. Each Unit retains its highest Title; upgrades follow CM → UM → FM → TM. Achievements are recorded separately for each Season.": "ui.titles.are.awarded.by.tournament.results.not.elo.each.unit.retains.its",
  "Title chỉ đến từ Tournament, không đến từ Elo. Mỗi Unit giữ một Title cao nhất từng đạt; Title chỉ nâng cấp theo CM → UM → FM → TM. Achievements được lưu riêng theo từng Season.": "ui.titles.are.awarded.by.tournament.results.not.elo.each.unit.retains.its",
  "ADMIN WORKFLOW": "ui.admin.workflow",
  "QUY TRÌNH ADMIN": "ui.admin.workflow",
  "Review Season Final List": "ui.review.season.final.list",
  "Duyệt Final List của Season": "ui.review.season.final.list",
  "Correct Awards": "ui.correct.awards",
  "Sửa danh hiệu": "ui.correct.awards",
  "Loading Final List…": "ui.loading.final.list",
  "Đang tải Final List…": "ui.loading.final.list",
  "Review Season": "ui.review.season",
  "Season cần duyệt": "ui.review.season",
  "Add Unit to Final List": "ui.add.unit.to.final.list",
  "Thêm Unit vào Final List": "ui.add.unit.to.final.list",
  "Choose a Season Unit…": "ui.choose.a.season.unit",
  "Chọn Unit trong Season…": "ui.choose.a.season.unit",
  "Add Unit": "ui.add.unit",
  "Thêm Unit": "ui.add.unit",
  "R4 POINTS": "ui.r4.points",
  "ĐIỂM ROUND 4": "ui.r4.points",
  "PLACEMENT": "ui.placement",
  "THỨ HẠNG": "ui.placement",
  "AWARD": "ui.award",
  "DANH HIỆU": "ui.award",
  "Pending": "ui.pending",
  "Chờ xử lý": "ui.pending",
  "Remove": "ui.remove",
  "Xóa": "ui.remove",
  "Admin notes": "ui.admin.notes",
  "Ghi chú Admin": "ui.admin.notes",
  "Correction reason (required)": "ui.correction.reason.required",
  "Lý do chỉnh sửa (bắt buộc)": "ui.correction.reason.required",
  "Explain why this confirmed Final List needs correction…": "ui.explain.why.this.confirmed.final.list.needs.correction",
  "Giải thích lý do cần chỉnh sửa Final List đã xác nhận…": "ui.explain.why.this.confirmed.final.list.needs.correction",
  "Before / After preview": "ui.before.after.preview",
  "So sánh trước / sau": "ui.before.after.preview",
  "BEFORE": "ui.before",
  "TRƯỚC": "ui.before",
  "AFTER": "ui.after",
  "SAU": "ui.after",
  "Not in Final List": "ui.not.in.final.list",
  "Không có trong Final List": "ui.not.in.final.list",
  "No changes yet.": "ui.no.changes.yet",
  "Chưa có thay đổi.": "ui.no.changes.yet",
  "Cancel correction": "ui.cancel.correction",
  "Hủy chỉnh sửa": "ui.cancel.correction",
  "Saving correction…": "ui.saving.correction",
  "Đang lưu chỉnh sửa…": "ui.saving.correction",
  "Confirm correction": "ui.confirm.correction",
  "Xác nhận chỉnh sửa": "ui.confirm.correction",
  "Save draft": "ui.save.draft",
  "Lưu bản nháp": "ui.save.draft",
  "Confirming…": "ui.confirming",
  "Đang xác nhận…": "ui.confirming",
  "Confirm Final List & Award Titles": "ui.confirm.final.list.award.titles",
  "Xác nhận Final List & Trao danh hiệu": "ui.confirm.final.list.award.titles",
  "Viewers can see confirmed titles and results, but cannot edit or confirm the Final List.": "ui.viewers.can.see.confirmed.titles.and.results.but.cannot.edit.or.confir",
  "Viewer có thể xem danh hiệu và kết quả đã xác nhận, nhưng không thể sửa hoặc xác nhận Final List.": "ui.viewers.can.see.confirmed.titles.and.results.but.cannot.edit.or.confir",
  "Only completed Seasons can have their awards confirmed.": "ui.only.completed.seasons.can.have.their.awards.confirmed",
  "Chỉ Season có trạng thái completed mới được xác nhận danh hiệu.": "ui.only.completed.seasons.can.have.their.awards.confirmed",
  "AUDIT TRAIL": "ui.audit.trail",
  "NHẬT KÝ KIỂM TOÁN": "ui.audit.trail",
  "Correction History": "ui.correction.history",
  "Lịch sử chỉnh sửa": "ui.correction.history",
  "GLOBAL TITLE HOLDERS": "ui.global.title.holders",
  "CÁC DANH HIỆU TOÀN CỤC": "ui.global.title.holders",
  "Current Titles": "ui.current.titles",
  "Danh hiệu hiện tại": "ui.current.titles",
  "PERMANENT RECORDS": "ui.permanent.records",
  "HỒ SƠ LƯU TRỮ": "ui.permanent.records",
  "Tournament Achievements": "ui.tournament.achievements.4",
  "Achievements will appear here after an Admin confirms a Season.": "ui.achievements.will.appear.here.after.an.admin.confirms.a.season",
  "Achievements sẽ xuất hiện tại đây sau khi Admin xác nhận một Season.": "ui.achievements.will.appear.here.after.an.admin.confirms.a.season",
  "Signed in successfully.": "ui.signed.in.successfully",
  "Đăng nhập thành công.": "ui.signed.in.successfully",
  "Account created. If email confirmation is required, please check your inbox.": "ui.account.created.if.email.confirmation.is.required.please.check.your.in",
  "Tạo tài khoản thành công. Nếu cần xác nhận email, hãy kiểm tra hộp thư nhé.": "ui.account.created.if.email.confirmation.is.required.please.check.your.in",
  "Something went wrong. Please try again.": "ui.something.went.wrong.please.try.again",
  "Đã có lỗi xảy ra. Vui lòng thử lại.": "ui.something.went.wrong.please.try.again",
  "Checking account…": "ui.checking.account",
  "Đang kiểm tra tài khoản…": "ui.checking.account",
  "Supabase is not connected": "ui.supabase.is.not.connected",
  "Chưa kết nối Supabase": "ui.supabase.is.not.connected",
  "Check the Supabase URL and publishable key in the website environment variables.": "ui.check.the.supabase.url.and.publishable.key.in.the.website.environment.",
  "Hãy kiểm tra Supabase URL và publishable key trong biến môi trường của website.": "ui.check.the.supabase.url.and.publishable.key.in.the.website.environment.",
  "SIGNED IN": "ui.signed.in",
  "ĐÃ ĐĂNG NHẬP": "ui.signed.in",
  "Your account": "ui.your.account",
  "Tài khoản của bạn": "ui.your.account",
  "Sign out": "ui.sign.out",
  "Đăng xuất": "ui.sign.out",
  "OPTIONAL ACCOUNT": "ui.optional.account",
  "TÀI KHOẢN TÙY CHỌN": "ui.optional.account",
  "Welcome back": "ui.welcome.back",
  "Chào mừng trở lại": "ui.welcome.back",
  "Create account": "ui.create.account",
  "Tạo tài khoản": "ui.create.account",
  "You do not need an account to view Tournament and Elo data. Sign in if you manage the project or want account features.": "ui.you.do.not.need.an.account.to.view.tournament.and.elo.data.sign.in.if.",
  "Không cần tài khoản để xem dữ liệu Tournament và Elo. Đăng nhập nếu bạn có quyền quản lý hoặc muốn sử dụng các tiện ích dành cho tài khoản.": "ui.you.do.not.need.an.account.to.view.tournament.and.elo.data.sign.in.if.",
  "Password": "ui.password",
  "Mật khẩu": "ui.password",
  "Processing…": "ui.processing",
  "Đang xử lý…": "ui.processing",
  "Sign in": "ui.sign.in",
  "Đăng nhập": "ui.sign.in",
  "No account yet? Register": "ui.no.account.yet.register",
  "Chưa có tài khoản? Đăng ký": "ui.no.account.yet.register",
  "Already have an account? Sign in": "ui.already.have.an.account.sign.in",
  "Đã có tài khoản? Đăng nhập": "ui.already.have.an.account.sign.in",
  "Final List and placements saved as a draft.": "ui.final.list.and.placements.saved.as.a.draft",
  "Đã lưu bản nháp Final List và thứ hạng.": "ui.final.list.and.placements.saved.as.a.draft",
  "The Final List has no Units.": "ui.the.final.list.has.no.units",
  "Final List chưa có Unit nào.": "ui.the.final.list.has.no.units",
  "Enter a valid placement (positive integer) for every Unit in the Final List.": "ui.enter.a.valid.placement.positive.integer.for.every.unit.in.the.final.l",
  "Hãy nhập thứ hạng hợp lệ (số nguyên từ 1 trở lên) cho tất cả Unit trong Final List.": "ui.enter.a.valid.placement.positive.integer.for.every.unit.in.the.final.l",
  "No Round 4 Matches were found to suggest a Final List. You can add Units manually.": "ui.no.round.4.matches.were.found.to.suggest.a.final.list.you.can.add.unit",
  "Không tìm thấy Match Round 4 để gợi ý Final List. Bạn có thể thêm Unit thủ công.": "ui.no.round.4.matches.were.found.to.suggest.a.final.list.you.can.add.unit",
  "The current account is a Viewer.": "ui.the.current.account.is.a.viewer",
  "Tài khoản hiện tại là Viewer.": "ui.the.current.account.is.a.viewer",
  "Champion": "ui.champion",
  "Quán quân": "ui.champion",
  "Runner-up": "ui.runner.up",
  "Á quân": "ui.runner.up",
  "No confirmed awards yet": "ui.no.confirmed.awards.yet.5",
  "Chưa có danh hiệu được xác nhận": "ui.no.confirmed.awards.yet.5",
  "No Season selected": "ui.no.season.selected",
  "Chưa chọn Season": "ui.no.season.selected",
  "Other Final List Units": "ui.other.final.list.units",
  "Các Unit còn lại trong Final List": "ui.other.final.list.units",
  "The Final List is suggested from Units appearing in Round 4. Initial placements use total Battle points (Win = 1, Draw = 0.5, Loss = 0); tied Units share a placement. Admin should review the list, add any missing Bye Units, and verify placements before confirmation.": "ui.the.final.list.is.suggested.from.units.appearing.in.round.4.initial.pl",
  "Final List được gợi ý từ các Unit xuất hiện trong Round 4. Placement ban đầu được tính theo tổng điểm Battle (Win = 1, Draw = 0,5, Loss = 0); các Unit đồng điểm tự động có shared placement. Admin vẫn cần rà soát danh sách, bổ sung Unit nhận Bye nếu thiếu và kiểm tra thứ hạng trước khi xác nhận.": "ui.the.final.list.is.suggested.from.units.appearing.in.round.4.initial.pl",
  "TABS · SOLO UNIT": "ui.tabs.solo.unit",
  "TABS · UNIT ĐƠN": "ui.tabs.solo.unit",
  "View ": "ui.view",
  "Xem ": "ui.view",
  "Showing ": "ui.showing",
  "Đang hiển thị ": "ui.showing",
  " of ": "ui.of",
  " trên tổng số ": "ui.of",
  " units.": "ui.units",
  " Unit.": "ui.units",
  " matches": "ui.matches.6",
  " Match": "ui.matches.6",
  "Y-axis: ": "ui.y.axis",
  "Trục Y: ": "ui.y.axis",
  "Rank among ": "ui.rank.among",
  "Hạng trong số ": "ui.rank.among",
  " Units": "ui.units.7",
  " Unit": "ui.units.7",
  " wins": "ui.wins",
  " thắng": "ui.wins",
  "Draws: ": "ui.draws",
  "Số lượt hòa: ": "ui.draws",
  "Status: ": "ui.status.8",
  "Trạng thái: ": "ui.status.8",
  "Notes: ": "ui.notes",
  "Ghi chú: ": "ui.notes",
  "Units: ": "ui.units.9",
  "Số Unit: ": "ui.units.9",
  "Budget: ": "ui.budget",
  "Ngân sách: ": "ui.budget",
  "The experiment is ongoing. Results are updated as new Seasons are completed.": "ui.the.experiment.is.ongoing.results.are.updated.as.new.seasons.are.compl",
  "Thí nghiệm vẫn đang diễn ra. Kết quả được cập nhật khi các Season mới hoàn thành.": "ui.the.experiment.is.ongoing.results.are.updated.as.new.seasons.are.compl",
  "Each Season runs a structured tournament to determine which Units advance and reach the Final List.": "ui.each.season.runs.a.structured.tournament.to.determine.which.units.adva",
  "Mỗi Season tổ chức một giải đấu có cấu trúc để xác định các Unit đi tiếp và góp mặt trong Final List.": "ui.each.season.runs.a.structured.tournament.to.determine.which.units.adva",
  "All-time Elo tracks competitive strength across Seasons without resetting ratings.": "ui.all.time.elo.tracks.competitive.strength.across.seasons.without.resett",
  "Elo toàn thời gian theo dõi sức mạnh cạnh tranh qua các Season mà không đặt lại điểm.": "ui.all.time.elo.tracks.competitive.strength.across.seasons.without.resett",
  "Official honours are awarded from confirmed Tournament placements, separately from Elo.": "ui.official.honours.are.awarded.from.confirmed.tournament.placements.sepa",
  "Danh hiệu chính thức được trao dựa trên thứ hạng Tournament đã xác nhận, độc lập với Elo.": "ui.official.honours.are.awarded.from.confirmed.tournament.placements.sepa",
  "TABS Experiments is a long-running project that compares units in Totally Accurate Battle Simulator through controlled solo battles.": "ui.tabs.experiments.is.a.long.running.project.that.compares.units.in.tota",
  "TABS Experiments là dự án dài hạn so sánh các Unit trong Totally Accurate Battle Simulator thông qua những trận solo có kiểm soát.": "ui.tabs.experiments.is.a.long.running.project.that.compares.units.in.tota",
  "TABS Experiments tracks and records battle experiment results in Totally Accurate Battle Simulator (TABS), including Tournament, Unit Rankings and Elo Ratings.": "ui.tabs.experiments.tracks.and.records.battle.experiment.results.in.total",
  "TABS Experiments theo dõi và lưu trữ kết quả thí nghiệm chiến đấu trong Totally Accurate Battle Simulator (TABS), bao gồm Tournament, xếp hạng Unit và điểm Elo.": "ui.tabs.experiments.tracks.and.records.battle.experiment.results.in.total",
  "An independent project built around curiosity, competition and careful record-keeping.": "ui.an.independent.project.built.around.curiosity.competition.and.careful.",
  "Một dự án độc lập được xây dựng từ sự tò mò, tinh thần cạnh tranh và việc lưu trữ kết quả cẩn thận.": "ui.an.independent.project.built.around.curiosity.competition.and.careful.",
  "Admin selects a CSV that follows the TABS template. The system validates the data, stores the original file in a private bucket, then creates a Season and updates Elo in a transaction. Import history allows the original file to be downloaded and unresolved rows to be reviewed.": "ui.admin.selects.a.csv.that.follows.the.tabs.template.the.system.validate",
  "Admin chọn CSV theo mẫu TABS. Hệ thống kiểm tra dữ liệu, lưu nguyên file gốc vào bucket riêng tư, sau đó tạo Season và cập nhật Elo trong transaction. Lịch sử import cho phép tải lại file và xem từng unresolved row.": "ui.admin.selects.a.csv.that.follows.the.tabs.template.the.system.validate",
  "Select a Season CSV file": "ui.select.a.season.csv.file",
  "Chọn tệp CSV Season": "ui.select.a.season.csv.file",
  "CSV files must not exceed 5 MB.": "ui.csv.files.must.not.exceed.5.mb",
  "Tệp CSV không được vượt quá 5 MB.": "ui.csv.files.must.not.exceed.5.mb",
  "Imported ": "ui.imported",
  "Đã nhập ": "ui.imported",
  "Saved the original CSV for ": "ui.saved.the.original.csv.for",
  "Đã lưu file CSV gốc cho ": "ui.saved.the.original.csv.for",
  "Could not save the original CSV file.": "ui.could.not.save.the.original.csv.file",
  "Không thể lưu file CSV gốc.": "ui.could.not.save.the.original.csv.file",
  "Could not download the original CSV file.": "ui.could.not.download.the.original.csv.file",
  "Không thể tải file CSV gốc.": "ui.could.not.download.the.original.csv.file",
  "Could not load Season: ": "ui.could.not.load.season",
  "Không thể tải Season: ": "ui.could.not.load.season",
  "Could not load Season data: ": "ui.could.not.load.season.data",
  "Không thể tải dữ liệu Season: ": "ui.could.not.load.season.data",
  "Could not load Matches: ": "ui.could.not.load.matches",
  "Không thể tải Match: ": "ui.could.not.load.matches",
  "Could not load Match History: ": "ui.could.not.load.match.history",
  "Không thể tải Match History: ": "ui.could.not.load.match.history",
  "Supabase is not configured. Check the website environment variables.": "ui.supabase.is.not.configured.check.the.website.environment.variables",
  "Supabase chưa được cấu hình. Hãy kiểm tra biến môi trường của website.": "ui.supabase.is.not.configured.check.the.website.environment.variables",
  "Could not identify the Admin account.": "ui.could.not.identify.the.admin.account",
  "Không xác định được tài khoản Admin.": "ui.could.not.identify.the.admin.account",
  "Only Admins can import CSV.": "ui.only.admins.can.import.csv",
  "Chỉ Admin mới có quyền import CSV.": "ui.only.admins.can.import.csv",
  "Confirmed awards for ": "ui.confirmed.awards.for",
  "Đã xác nhận thành tích cho ": "ui.confirmed.awards.for",
  " Unit; ": "ui.unit",
  " Units; ": "ui.unit",
  " Titles awarded or upgraded.": "ui.titles.awarded.or.upgraded",
  " Title được cấp hoặc nâng cấp.": "ui.titles.awarded.or.upgraded",
  "Updated the Final List and recalculated Titles for ": "ui.updated.the.final.list.and.recalculated.titles.for",
  "Đã cập nhật Final List và tính lại Title cho ": "ui.updated.the.final.list.and.recalculated.titles.for",
  " Units. The audit history has been saved.": "ui.units.the.audit.history.has.been.saved",
  " Unit. Audit history đã được lưu.": "ui.units.the.audit.history.has.been.saved",
  "This Season was confirmed on ": "ui.this.season.was.confirmed.on",
  "Season này đã được xác nhận ngày ": "ui.this.season.was.confirmed.on",
  ". Any changes after confirmation are recorded in the audit history.": "ui.any.changes.after.confirmation.are.recorded.in.the.audit.history",
  ". Mọi thay đổi sau xác nhận sẽ được lưu vào audit history.": "ui.any.changes.after.confirmation.are.recorded.in.the.audit.history",
  "Notes about confirmation, shared placements or Bye cases…": "ui.notes.about.confirmation.shared.placements.or.bye.cases",
  "Ghi chú xác nhận, shared placements hoặc trường hợp Bye…": "ui.notes.about.confirmation.shared.placements.or.bye.cases",
  "No Units have received an official Title yet.": "ui.no.units.have.received.an.official.title.yet",
  "Chưa có Unit nào được phong Title chính thức.": "ui.no.units.have.received.an.official.title.yet",
  "No import history is available for this Season.": "ui.no.import.history.is.available.for.this.season",
  "This import has no unresolved records.": "ui.this.import.has.no.unresolved.records",
  "Import này không có unresolved records.": "ui.this.import.has.no.unresolved.records",
  "Import blocked — fix ": "ui.import.blocked.fix",
  "Không thể import — cần sửa ": "ui.import.blocked.fix",
  " errors:": "ui.errors",
  " lỗi:": "ui.errors",
  " warnings:": "ui.warnings",
  " cảnh báo:": "ui.warnings",
  "Structure and basic data checks passed. Ready to import.": "ui.structure.and.basic.data.checks.passed.ready.to.import",
  "Kiểm tra cấu trúc và dữ liệu cơ bản thành công. Có thể import.": "ui.structure.and.basic.data.checks.passed.ready.to.import",
  "…and ": "ui.and",
  "…và ": "ui.and",
  " other errors": "ui.other.errors",
  " lỗi khác": "ui.other.errors",
  "Download CSV": "ui.download.csv",
  "Tải CSV": "ui.download.csv",
  "Attach CSV": "ui.attach.csv",
  "Đính kèm CSV": "ui.attach.csv",
  "Hide details": "ui.hide.details",
  "Ẩn chi tiết": "ui.hide.details",
  "Details": "ui.details",
  "Chi tiết": "ui.details",
  "Archived": "ui.archived",
  "Đã lưu trữ": "ui.archived",
  "Not archived": "ui.not.archived",
  "Chưa lưu trữ": "ui.not.archived",
  "Original CSV archived in private Storage.": "ui.original.csv.archived.in.private.storage",
  "CSV gốc đã được lưu trong Storage riêng tư.": "ui.original.csv.archived.in.private.storage",
  "Original CSV has not been archived yet.": "ui.original.csv.has.not.been.archived.yet",
  "CSV gốc chưa được lưu trữ.": "ui.original.csv.has.not.been.archived.yet",
  "Choose a target Season for imports": "ui.choose.a.target.season.for.imports",
  "Chọn Season đích để import": "ui.choose.a.target.season.for.imports",
  "Import destination · ": "ui.import.destination",
  "Đích import · ": "ui.import.destination",
  "No opponents match your search.": "ui.no.opponents.match.your.search",
  "Không có đối thủ phù hợp với tìm kiếm.": "ui.no.opponents.match.your.search",
  "Search unit name or ID…": "ui.search.unit.name.or.id",
  "Tìm tên Unit hoặc ID…": "ui.search.unit.name.or.id",
  "Search opponents in Match History": "ui.search.opponents.in.match.history",
  "Tìm đối thủ trong lịch sử Match": "ui.search.opponents.in.match.history",
  "Established": "ui.established",
  "Đã xác lập": "ui.established",
  "Not selected": "ui.not.selected",
  "Chưa tham gia": "ui.not.selected",
  "UNDECIDED": "ui.undecided",
  "CHƯA PHÂN ĐỊNH": "ui.undecided",
  "WIN": "ui.win",
  "THẮNG": "ui.win",
  "LOSS": "ui.loss",
  "THUA": "ui.loss",
  "DRAW": "ui.draw.10",
  "HÒA": "ui.draw.10",
  "Before": "ui.before.11",
  "Trước": "ui.before.11",
  "After": "ui.after.12",
  "Sau": "ui.after.12",
  "Chỉ chấp nhận tệp .csv.": "ui.chi.chap.nhan.tep.csv",
  "Only .csv files are accepted.": "ui.chi.chap.nhan.tep.csv",
  "Import thất bại.": "ui.import.that.bai",
  "Import failed.": "ui.import.that.bai",
  "Đã đăng nhập thành công.": "ui.a.ang.nhap.thanh.cong",
  "Không thể đăng xuất.": "ui.khong.the.ang.xuat",
  "Could not sign out.": "ui.khong.the.ang.xuat",
  "Không thể tải lịch sử Match: ": "ui.khong.the.tai.lich.su.match",
  " Match, ": "ui.match",
  " Unit, ": "ui.unit.13",
  " Unresolved record. CSV gốc đã được lưu vào Storage và Elo đã cập nhật.": "ui.unresolved.record.csv.goc.a.uoc.luu.vao.storage.va.elo.a.cap.nhat",
  " Unresolved records. The original CSV has been saved to Storage and Elo has been updated.": "ui.unresolved.record.csv.goc.a.uoc.luu.vao.storage.va.elo.a.cap.nhat",
  "Không có Match nào trong bộ lọc này.": "ui.khong.co.match.nao.trong.bo.loc.nay",
  "Correction reason is required.": "ui.correction.reason.is.required",
  "Vui lòng nhập lý do chỉnh sửa.": "ui.correction.reason.is.required",
  "There are no changes to save.": "ui.there.are.no.changes.to.save",
  "Không có thay đổi nào để lưu.": "ui.there.are.no.changes.to.save",
  "Every Unit needs a valid positive integer placement.": "ui.every.unit.needs.a.valid.positive.integer.placement",
  "Mỗi Unit phải có thứ hạng là số nguyên dương hợp lệ.": "ui.every.unit.needs.a.valid.positive.integer.placement",
  "Viewers can see confirmed Titles and results, but cannot edit or confirm the Final List.": "ui.viewer.co.the.xem.danh.hieu.va.ket.qua.a.xac.nhan.nhung.khong.the.sua.",
  "Only completed Seasons can have awards confirmed.": "ui.chi.season.co.trang.thai.completed.moi.uoc.xac.nhan.danh.hieu",
  " Units.": "ui.units.14",
  "Removed": "ui.removed",
  "Đã xóa": "ui.removed",
  "LANGUAGE": "ui.language",
  "NGÔN NGỮ": "ui.language",
  "Load 10 more": "ui.load.10.more",
  "Tải thêm 10": "ui.load.10.more",
  "ABOUT US": "ui.about.us.15",
  "VỀ CHÚNG TÔI": "ui.about.us.15",
  "Download original CSV": "ui.download.original.csv",
  "Tải CSV gốc": "ui.download.original.csv",
  "Import detail": "ui.import.detail.16",
  "Chi tiết Import": "ui.import.detail.16",
  "OFFICIAL": "ui.official",
  "CHÍNH THỨC": "ui.official",
  "Top 1": "ui.top.1",
  "Top 2": "ui.top.2",
  "Top 3": "ui.top.3",
  "Candidate Master": "ui.candidate.master",
  "Unit Master": "ui.unit.master",
  "Faction Master": "ui.faction.master",
  "TABS Master": "ui.tabs.master",
  "Current Title · Highest Ever": "ui.current.title.highest.ever.17",
  "Danh hiệu hiện tại · Cao nhất từng đạt": "ui.current.title.highest.ever.17",
  "Close ×": "ui.close",
  "Đóng ×": "ui.close",
  "Close": "ui.close.18",
  "Đóng": "ui.close.18",
  "Rank": "ui.rank.19",
  "Hạng": "ui.rank.19",
  "Rating": "ui.rating.20",
  "Round": "ui.round",
  "Season": "ui.season",
  "Unit": "ui.unit.22",
  "Loading…": "ui.loading",
  "Đang tải…": "ui.loading",
  "Loading...": "ui.loading.23",
  "Đang tải...": "ui.loading.23",
  "Loading": "ui.loading.24",
  "Đang tải": "ui.loading.24",
  "Error": "ui.error",
  "Lỗi": "ui.error",
  "Success": "ui.success",
  "Thành công": "ui.success",
  "Select a file": "ui.select.a.file",
  "Chọn tệp": "ui.select.a.file",
  "Select Season": "ui.select.season",
  "Chọn Season": "ui.select.season",
  "SEASON": "ui.season.25"
}

function detectLocale(): Locale {
  if (typeof window === 'undefined') return 'en'
  let stored: string | null = null
  try { stored = window.localStorage.getItem('tabs-locale') } catch { /* Storage may be unavailable; use browser language. */ }
  if (stored === 'en' || stored === 'vi') return stored
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language]
  return languages.some((language) => language.toLowerCase().startsWith('vi')) ? 'vi' : 'en'
}

const LocaleContext = createContext<LocaleContextValue | null>(null)
export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(detectLocale)
  useEffect(() => { document.documentElement.lang = locale }, [locale])
  const setLocale = (next: Locale) => {
    try { window.localStorage.setItem('tabs-locale', next) } catch { /* The selected locale still applies for this session. */ }
    setLocaleState(next)
  }
  const value = useMemo<LocaleContextValue>(() => ({
    locale,
    setLocale,
    t: (key, values) => { const template = messages[key]?.[locale] ?? key; return values ? template.replace(/\\{\\{(\\w+)\\}\\}/g, (_, name: string) => String(values[name] ?? '')) : template },
  }), [locale])
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}

export function useLocale() {
  const value = useContext(LocaleContext)
  if (!value) throw new Error('useLocale must be used inside I18nProvider')
  return value
}

/**
 * Transitional adapter for existing JSX. It performs exact, whole-message
 * lookup only; it never replaces substrings inside names or user data.
 * New UI should call t('ui.some.stable.key') directly.
 */
export function LocalizedTree({ children }: { children: ReactNode }) {
  const { locale } = useLocale()
  const visit = (node: ReactNode): ReactNode => {
    if (typeof node === 'string') {
      const key = sourceTextKeys[node]
      return key ? messages[key][locale] : node
    }
    if (Array.isArray(node)) return node.map((child, index) => <React.Fragment key={index}>{visit(child)}</React.Fragment>)
    if (React.isValidElement(node)) {
      const props = node.props as Record<string, unknown>
      const nextProps: Record<string, unknown> = {}
      for (const key of ['placeholder', 'aria-label', 'title']) {
        if (typeof props[key] === 'string') {
          const translationKey = sourceTextKeys[props[key] as string]
          nextProps[key] = translationKey ? messages[translationKey][locale] : props[key]
        }
      }
      if (props.children !== undefined) nextProps.children = visit(props.children as ReactNode)
      return React.cloneElement(node, nextProps)
    }
    return node
  }
  return <>{visit(children)}</>
}
