/* UI strings (VI default, EN) and category display names. */
import {LANG,fmt} from './core.js';

var MON_EN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var I18N={
 vi:{sumTitle:'Chi theo loại',sumInTitle:'Thu theo loại',listTitle:'Thu chi trong tháng',total:'Tổng',
  notePh:'Ghi chú (tuỳ chọn)',newCatPh:'Tên loại mới',add:'Thêm',cancel:'Hủy',del:'Xóa',delConfirm:'Bấm lần nữa để xóa',
  save:'Thêm khoản chi',saveIn:'Thêm khoản thu',saveEdit:'Lưu thay đổi',formAdd:'Thêm giao dịch',formEdit:'Sửa giao dịch',editCats:'Sửa loại',doneCats:'Xong',
  typeOut:'Chi',typeIn:'Thu',balance:'Còn lại',export:function(m,y){return 'Xuất tháng '+m+'/'+y},qhTitle:'Chạm để chèn vào ô nhập nhanh',qhNew:'+ Thêm từ tắt',qhEdit:'Tùy chỉnh',qhDone:'Xong',qhHint:'Cách gõ: từ tắt + số tiền (35 = 35k, 1,5tr). Thêm + ở đầu để tính khoản thu, hqua / 5/11 để chọn ngày. Nhiều khoản cách nhau bằng dấu phẩy.',qhReset:'Khôi phục từ tắt có sẵn',qfKey:'Từ tắt (không dấu cách)',qfNote:'Ghi chú',qfAmt:'Số tiền mặc định',qfSave:'Lưu',qfDel:'Xóa',qfHide:'Ẩn',qfCancel:'Hủy',qfBad:'Nhập từ tắt (1 từ, không dấu cách)',qfSaved:function(k){return 'Đã lưu "'+k+'"'},qfGone:'Đã xóa',
  aliasDef:function(k){return 'Lưu từ tắt "'+k+'" → '},aliasSaved:function(k){return 'Đã lưu từ tắt "'+k+'"'},aliasFull:'Tối đa 40 từ tắt',addedN:function(n,s){return 'Đã thêm '+n+' khoản · '+s},qCount:function(n,s){return n+' khoản · chi '+s},aliasLabel:'Từ tắt của tôi',qAdd:'Thêm',
  exHelp:['<b>Xuất khoảng ngày</b>: file Excel các giao dịch trong khoảng đã chọn.','<b>Xuất tháng này / Xuất tất cả</b>: Excel theo tháng hiện tại hoặc toàn bộ.','<b>Nhập Excel</b>: thêm giao dịch từ file Excel/CSV (gộp, không xóa dữ liệu cũ).','<b>Sao lưu (.json)</b>: bản đầy đủ gồm cả loại, mẫu, từ tắt, ngân sách.','<b>Khôi phục</b>: nạp lại file .json đã sao lưu (gộp vào dữ liệu hiện tại).','Trên iPhone: chọn "Lưu vào Tệp" → OneDrive để giữ bản sao.'],
  exToggleOpen:'Xuất / Nhập / Sao lưu ▾',exToggleShut:'Xuất / Nhập / Sao lưu ▸',bkBtn:'Sao lưu (.json)',rsBtn:'Khôi phục',bkNote:'Sao lưu gồm cả loại, mẫu, từ tắt và ngân sách. Excel chỉ chứa giao dịch.',bkDone:'Đã tạo file sao lưu',rsDone:function(n){return 'Đã khôi phục '+n+' khoản'},rsBad:'File sao lưu không hợp lệ',bkRemind:function(n){return n>=999?'Chưa sao lưu lần nào':'Đã '+n+' ngày chưa sao lưu'},bkGo:'Sao lưu ngay',
  dzTitle:'Vùng nguy hiểm: xóa / reset dữ liệu',dzWarn:'Dữ liệu chỉ nằm trên máy này. Xóa xong chỉ có thể Hoàn tác trong vài giây đầu. Nên xuất Excel trước.',dzExport:'Xuất tất cả (.xlsx) trước khi xóa',dzTx:'Xóa tất cả giao dịch (giữ loại, mẫu, từ tắt, ngân sách)',dzAll:'Reset toàn bộ về mặc định (xóa cả loại, mẫu, từ tắt, ngân sách)',dzWord:'XOA',dzType:function(w){return 'Gõ '+w+' để xác nhận'},dzGoTx:'Xóa giao dịch',dzGoAll:'Reset toàn bộ',dzDone:'Đã xóa dữ liệu',dzUndone:'Đã khôi phục dữ liệu',
  budTotal:'Tổng ngân sách',budTitle:'Ngân sách tháng',budSet:'Đặt ngân sách',budDone:'Xong',budNone:'Chưa đặt ngân sách. Bấm "Đặt ngân sách" để thêm hạn mức theo loại.',budPh:'Không giới hạn',
  budLeft:function(x){return 'còn '+fmt(x)+'/ngày'},budOver:function(x){return 'vượt '+fmt(x)},bud80:function(c){return 'Đã dùng 80% ngân sách '+c},bud100:function(c){return 'Vượt ngân sách '+c},budUsed:'đã dùng',
  trendTitle:'Xu hướng',tVsPrev:'So với tháng trước',tAvg:'Trung bình mỗi ngày',tForecast:'Dự báo chi cuối tháng',tTop:'5 khoản chi lớn nhất',tNone:'Chưa có khoản chi',tSame:'không đổi',tNoPrev:'chưa có dữ liệu',
  fToggle:'Tìm / lọc',fClose:'Đóng',fq:'Tìm theo ghi chú hoặc loại',fAll:'Tất cả loại',fClear:'Xóa lọc',fCount:function(n,s){return n+' kết quả · '+s},fEmpty:'Không có kết quả',listFiltered:'Kết quả lọc',
  viewPhone:'Phone',viewTitle:'Đổi giao diện điện thoại / web',viewNarrow:'Cửa sổ quá hẹp (dưới 720px) nên chưa hiện 2 cột. Hãy phóng to cửa sổ.',quickPh:'Nhập nhanh: cf 35, xăng 50k, +lương 15tr (cách nhau bằng ,)',tplLabel:'Mẫu một chạm',tplEdit:'Sửa mẫu',tplDone:'Xong',saveTpl:'★ Lưu mẫu',tplSaved:'Đã lưu mẫu',tplDup:'Mẫu này đã có',tplFull:'Tối đa 12 mẫu',undo:'Hoàn tác',undone:'Đã hoàn tác',qNoAmt:'Thêm số tiền, ví dụ: cf 35',exportAll:'Xuất tất cả',importBtn:'Nhập từ Excel',impDone:function(n,d){return 'Đã nhập '+n+' khoản'+(d?', bỏ qua '+d+' khoản trùng':'')},impNone:'Không tìm thấy giao dịch hợp lệ trong file',impFail:'Không đọc được file',allPeriod:'Tất cả',rangeTitle:'Xuất theo khoảng thời gian',rangeGo:'Xuất khoảng đã chọn',rangePick:'Chọn ngày bắt đầu và kết thúc',rangeBad:'Ngày bắt đầu phải trước ngày kết thúc',rangeEmpty:'Không có giao dịch trong khoảng này',remind:function(m,y){return 'Tháng '+m+'/'+y+' chưa xuất Excel'},remindGo:'Xuất ngay',
  noItems:'Chưa có giao dịch',nItems:function(n){return n+' giao dịch'},
  syncLocal:'Dữ liệu lưu trên thiết bị này · nhớ Xuất Excel định kỳ',syncFail:'Không lưu được trên thiết bị, hãy Xuất Excel ngay',
  emptyMonth:'Tháng này chưa có khoản chi.',emptyList:'Nhập số tiền và chọn loại ở trên để bắt đầu.',
  enterAmount:'Nhập số tiền',pickCat:'Chọn loại',added:'Đã thêm ',saved:'Đã lưu thay đổi',deleted:'Đã xóa',catExists:'Loại này đã có',
  exDone:'Đã xuất file',exFail:'Không xuất được file',
  exNote:'Trên iPhone: chọn "Lưu vào Tệp" rồi chọn OneDrive để lưu bản sao vào OneDrive của bạn.',
  hintShort:' (nhập tắt: dưới 1.000 tính theo nghìn đồng)',prevM:'Tháng trước',nextM:'Tháng sau',amount:'Số tiền',date:'Ngày',rmCat:'Xóa loại',
  langTitle:'Đổi sang English',themeAuto:'Giao diện: theo hệ thống',themeLight:'Giao diện: sáng',themeDark:'Giao diện: tối',
  tip:'Dùng như app: bấm Chia sẻ → Thêm vào Màn hình chính.',
  wd:['Chủ nhật','Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7'],
  month:function(m,y){return 'Tháng '+m+'/'+y},day:function(wd,d,m){return wd+', '+d+'/'+m},
  xh:['Ngày','Tháng','Thu/Chi','Loại','Số tiền (VND)','Ghi chú'],xs1:'Giao dịch',xs2:'Tổng theo loại',xperiod:'Kỳ xuất',xamt:'Tổng (VND)'},
 en:{sumTitle:'Expenses by category',sumInTitle:'Income by category',listTitle:'This month\'s transactions',total:'Total',
  notePh:'Note (optional)',newCatPh:'New category name',add:'Add',cancel:'Cancel',del:'Delete',delConfirm:'Tap again to delete',
  save:'Add expense',saveIn:'Add income',saveEdit:'Save changes',formAdd:'Add transaction',formEdit:'Edit transaction',editCats:'Edit categories',doneCats:'Done',
  typeOut:'Expense',typeIn:'Income',balance:'Balance',export:function(m,y){return 'Export '+MON_EN[+m-1]+' '+y},qhTitle:'Tap to insert into quick entry',qhNew:'+ Add shortcut',qhEdit:'Customize',qhDone:'Done',qhHint:'How to type: shortcut + amount (35 = 35k, 1.5m). Start with + for income, hqua / 5/11 for a date. Separate entries with a comma.',qhReset:'Restore built-in shortcuts',qfKey:'Shortcut (no spaces)',qfNote:'Note',qfAmt:'Default amount',qfSave:'Save',qfDel:'Delete',qfHide:'Hide',qfCancel:'Cancel',qfBad:'Enter a one-word shortcut',qfSaved:function(k){return '"'+k+'" saved'},qfGone:'Removed',
  aliasDef:function(k){return 'Save shortcut "'+k+'" → '},aliasSaved:function(k){return 'Shortcut "'+k+'" saved'},aliasFull:'Up to 40 shortcuts',addedN:function(n,s){return 'Added '+n+' entries · '+s},qCount:function(n,s){return n+' entries · expense '+s},aliasLabel:'My shortcuts',qAdd:'Add',
  exHelp:['<b>Export range</b>: Excel of transactions in the chosen dates.','<b>Export month / all</b>: Excel for the current month or everything.','<b>Import Excel</b>: add transactions from an Excel/CSV file (merged, nothing deleted).','<b>Backup (.json)</b>: full copy incl. categories, templates, shortcuts, budgets.','<b>Restore</b>: load a .json backup (merged into current data).','On iPhone: choose "Save to Files" → OneDrive to keep a copy.'],
  exToggleOpen:'Export / Import / Backup ▾',exToggleShut:'Export / Import / Backup ▸',bkBtn:'Backup (.json)',rsBtn:'Restore',bkNote:'A backup includes categories, templates, shortcuts and budgets. Excel only holds transactions.',bkDone:'Backup file created',rsDone:function(n){return 'Restored '+n+(n===1?' entry':' entries')},rsBad:'Invalid backup file',bkRemind:function(n){return n>=999?'No backup yet':n+' days since last backup'},bkGo:'Back up now',
  dzTitle:'Danger zone: delete / reset data',dzWarn:'Data only lives on this device. After deleting you can only Undo for a few seconds. Export to Excel first.',dzExport:'Export all (.xlsx) before deleting',dzTx:'Delete all transactions (keep categories, templates, shortcuts, budgets)',dzAll:'Reset everything to defaults (also categories, templates, shortcuts, budgets)',dzWord:'DELETE',dzType:function(w){return 'Type '+w+' to confirm'},dzGoTx:'Delete transactions',dzGoAll:'Reset everything',dzDone:'Data deleted',dzUndone:'Data restored',
  budTotal:'Total budget',budTitle:'Monthly budget',budSet:'Set budgets',budDone:'Done',budNone:'No budgets yet. Tap "Set budgets" to add limits per category.',budPh:'No limit',
  budLeft:function(x){return fmt(x)+'/day left'},budOver:function(x){return 'over by '+fmt(x)},bud80:function(c){return '80% of '+c+' budget used'},bud100:function(c){return c+' budget exceeded'},budUsed:'used',
  trendTitle:'Trends',tVsPrev:'vs previous month',tAvg:'Average per day',tForecast:'Forecast month-end spend',tTop:'Top 5 expenses',tNone:'No expenses yet',tSame:'no change',tNoPrev:'no data',
  fToggle:'Search / filter',fClose:'Close',fq:'Search note or category',fAll:'All categories',fClear:'Clear filters',fCount:function(n,s){return n+(n===1?' result':' results')+' · '+s},fEmpty:'No results',listFiltered:'Filtered results',
  viewPhone:'Phone',viewTitle:'Switch phone / web layout',viewNarrow:'Window is too narrow (under 720px) for two columns. Make it wider.',quickPh:'Quick add: cf 35, fuel 50k, +salary 15m (separate with ,)',tplLabel:'One-tap templates',tplEdit:'Edit',tplDone:'Done',saveTpl:'★ Save template',tplSaved:'Template saved',tplDup:'Template already exists',tplFull:'Up to 12 templates',undo:'Undo',undone:'Undone',qNoAmt:'Add an amount, e.g. cf 35',exportAll:'Export all',importBtn:'Import Excel',impDone:function(n,d){return 'Imported '+n+(n===1?' entry':' entries')+(d?', skipped '+d+' duplicates':'')},impNone:'No valid transactions found in the file',impFail:'Couldn\'t read the file',allPeriod:'All',rangeTitle:'Export a date range',rangeGo:'Export selected range',rangePick:'Pick a start and end date',rangeBad:'Start date must be before end date',rangeEmpty:'No transactions in this range',remind:function(m,y){return MON_EN[+m-1]+' '+y+' hasn\'t been exported yet'},remindGo:'Export now',
  noItems:'No transactions yet',nItems:function(n){return n+(n===1?' transaction':' transactions')},
  syncLocal:'Data is stored on this device · export Excel regularly',syncFail:'Can\'t save on this device, please export Excel now',
  emptyMonth:'No expenses this month.',emptyList:'Enter an amount and pick a category above to start.',
  enterAmount:'Enter an amount',pickCat:'Pick a category',added:'Added ',saved:'Changes saved',deleted:'Deleted',catExists:'Category already exists',
  exDone:'File exported',exFail:'Couldn\'t export the file',
  exNote:'On iPhone: choose "Save to Files", then pick OneDrive to keep a copy in your OneDrive.',
  hintShort:' (shorthand: under 1,000 counts as thousands)',prevM:'Previous month',nextM:'Next month',amount:'Amount',date:'Date',rmCat:'Remove category',
  langTitle:'Chuyển sang Tiếng Việt',themeAuto:'Theme: system',themeLight:'Theme: light',themeDark:'Theme: dark',
  tip:'Use it like an app: tap Share → Add to Home Screen.',
  wd:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],
  month:function(m,y){return MON_EN[+m-1]+' '+y},
  day:function(wd,d,m){return wd+', '+MON_EN[+m-1]+' '+(+d)},
  xh:['Date','Month','Type','Category','Amount (VND)','Note'],xs1:'Transactions',xs2:'Totals by category',xperiod:'Period',xamt:'Total (VND)'}
};
function t(k){var v=I18N[LANG][k];return v===undefined?I18N.vi[k]:v}
var CAT_EN={'Ăn uống':'Food & drink','Đi lại':'Transport','Mua sắm':'Shopping','Hóa đơn & nhà ở':'Bills & housing','Khác':'Other','Lương':'Salary','Thưởng':'Bonus','Kinh doanh':'Business'};
function dc(n){return LANG==='en'&&CAT_EN[n]?CAT_EN[n]:n}

export {MON_EN,I18N,CAT_EN,t,dc};
