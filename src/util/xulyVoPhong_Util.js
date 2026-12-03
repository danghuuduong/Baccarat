"use strict";
const { showThongBao, cancelThongBao } = require("../UI/UI_ThongBao");
const setting = require("../State/setting");
const { TimAnhDuaTrenListPop_Util } = require("./TimAnhDuaTrenListPop_Util");
const { DocKetQuaVang } = require("./DocKetQuaVang");
const { typeRoom, TaoDoChip_Room, ToaDoTab, TOA_DO_THOAT_PHONG, TRAO_BAI_IMG, SoTienThep } = require("../config/RoomConfig");
const { LayTinHieu } = require("./Laytinhieu_Util");
const { showLuoiBi, hideLuoiBi, showStats } = require("../UI/UI_InGame");
const { randomSleep, sleep } = require("./Sleep_Util");
const { DocKetQuaXanh } = require("./DocKetQuaXanh");
const { syncKetQuaBatch } = require("./syncStats");
const { CheckXanh3 } = require("./CheckChay2Ngam");
const { Bot } = require("./BotThep_Engine");

const round2 = (n) => Math.round(n * 100) / 100;

// ═══════════════════════════════════════════════════════════════════════════
//  DANH SÁCH BOT - muốn thêm bot 7 8 9 thì chỉ cần thêm 1 dòng ở đây.
//   ten            : tên gửi syncKetQuaBatch (đổi nếu server cần tên khác)
//   datThat        : true = đặt chip thật trên màn hình (CHỈ 1 bot nên bật)
//   capsonhan      : có cấp số nhân 1-5
//   ao             : đánh ảo trước, cấp ảo >= dieukienIsThat mới vào thật
//   thuan          : true = thuận tín hiệu, false = đánh ngược
//   isTheoDuong    : false = thép âm (thua lên thép), true = thép dương (thắng lên thép)
//  Tất cả bot dùng chung tín hiệu mỗi ván, state mỗi bot riêng.
//  Chỉ kết quả THẬT mới gửi server (ảo chỉ tính nội bộ).
// ═══════════════════════════════════════════════════════════════════════════
const DANH_SACH_BOT = [
    // ── Thép âm ──
    { ten: "Thuận", datThat: true, capsonhan: false, ao: false, thuan: true, isTheoDuong: false },
    { ten: "0-X", capsonhan: true, ao: false, thuan: true, isTheoDuong: false },
    { ten: "1-X", capsonhan: true, ao: true, dieukienIsThat: 2, thuan: true, isTheoDuong: false },
    { ten: "2-X", capsonhan: true, ao: true, dieukienIsThat: 3, thuan: true, isTheoDuong: false },
    { ten: "3-X", capsonhan: true, ao: true, dieukienIsThat: 4, thuan: true, isTheoDuong: false },
    { ten: "4-X", capsonhan: true, ao: true, dieukienIsThat: 5, thuan: true, isTheoDuong: false },
    { ten: "Ngược", datThat: true, capsonhan: false, ao: false, thuan: false, isTheoDuong: false },
    { ten: "0-x", capsonhan: true, ao: false, thuan: false, isTheoDuong: false },
    { ten: "1-x", capsonhan: true, ao: true, dieukienIsThat: 2, thuan: false, isTheoDuong: false },
    { ten: "2-x", capsonhan: true, ao: true, dieukienIsThat: 3, thuan: false, isTheoDuong: false },
    { ten: "3-x", capsonhan: true, ao: true, dieukienIsThat: 4, thuan: false, isTheoDuong: false },
    { ten: "4-x", capsonhan: true, ao: true, dieukienIsThat: 5, thuan: false, isTheoDuong: false },

    // ── Thép dương (tên có dấu *) ──
    { ten: "Thuận*", datThat: false, capsonhan: false, ao: false, thuan: true, isTheoDuong: true },
    { ten: "0-X*", capsonhan: true, ao: false, thuan: true, isTheoDuong: true },
    { ten: "1-X*", capsonhan: true, ao: true, dieukienIsThat: 2, thuan: true, isTheoDuong: true },
    { ten: "2-X*", capsonhan: true, ao: true, dieukienIsThat: 3, thuan: true, isTheoDuong: true },
    { ten: "3-X*", capsonhan: true, ao: true, dieukienIsThat: 4, thuan: true, isTheoDuong: true },
    { ten: "4-X*", capsonhan: true, ao: true, dieukienIsThat: 5, thuan: true, isTheoDuong: true },
    { ten: "Ngược*", datThat: false, capsonhan: false, ao: false, thuan: false, isTheoDuong: true },
    { ten: "0-x*", capsonhan: true, ao: false, thuan: false, isTheoDuong: true },
    { ten: "1-x*", capsonhan: true, ao: true, dieukienIsThat: 2, thuan: false, isTheoDuong: true },
    { ten: "2-x*", capsonhan: true, ao: true, dieukienIsThat: 3, thuan: false, isTheoDuong: true },
    { ten: "3-x*", capsonhan: true, ao: true, dieukienIsThat: 4, thuan: false, isTheoDuong: true },
    { ten: "4-x*", capsonhan: true, ao: true, dieukienIsThat: 5, thuan: false, isTheoDuong: true },
];

const bots = DANH_SACH_BOT.map((cfg) => new Bot(cfg));
const botManHinh = bots.find((b) => b.cfg.datThat);   // bot đặt chip thật (có thể không có)

function buildStats() {
    return {
        soVonBanDau: setting.get("soVonBanDau"),
        SoTienLonNhatTungSoHuu: setting.get("SoTienLonNhatTungSoHuu"),
        profit: setting.get("profit"),
        solenhwin: setting.get("solenhwin"),
        solenhthua: setting.get("solenhthua"),
        solenhwin_Red: setting.get("solenhwin_Red"),
        solenhthua_Red: setting.get("solenhthua_Red"),
        solenhWin_Xanh: setting.get("solenhWin_Xanh"),
        solenhthua_Xanh: setting.get("solenhthua_Xanh"),

        thongkesolieuthep: setting.get("thongkesolieuthep"),

        soChuoiDat: setting.get("soChuoiDat"),
        TonThat_Max: setting.get("TonThat_Max"),
    };
}

// Đổi kết quả THẬT của 1 bot sang item để gửi batch
const toItem = (bot, r) => ({
    toolName: bot.cfg.ten,
    result: r.thang ? "win" : "thua",
    profitDelta: r.delta,
    khoiLuong: r.amount,
    phi: r.phi,
    tut: r.tut,
});

// Cập nhật setting hiển thị cho bot đặt chip thật
function apDungSettingManHinh(r, laDo) {
    if (r.thang) {
        setting.set("solenhwin", setting.get("solenhwin") + 1);
        if (laDo) setting.set("solenhwin_Red", setting.get("solenhwin_Red") + 1);
        else setting.set("solenhWin_Xanh", setting.get("solenhWin_Xanh") + 1);
        setting.set("soVonBanDau", round2(setting.get("soVonBanDau") + r.amount * 2 - r.phi));
    } else {
        setting.set("solenhthua", setting.get("solenhthua") + 1);
        if (laDo) setting.set("solenhthua_Red", setting.get("solenhthua_Red") + 1);
        else setting.set("solenhthua_Xanh", setting.get("solenhthua_Xanh") + 1);
    }
    setting.set("profit", round2(setting.get("profit") + r.delta));
}

// Mảng bi đang dùng để lấy tín hiệu
let arraySuDungChinhList = [];

// Kiểm tra xem người dùng đã bấm Dừng Lại chưa
const isDung = () => !setting.get("isRunButon");

// Sleep có thể ngắt ngay lập tức khi người dùng bấm Dừng Lại
async function sleepKiemTra(ms, step = 100) {
    const start = Date.now();
    while (Date.now() - start < ms) {
        if (isDung()) return false;
        const sleepTime = Math.min(step, ms - (Date.now() - start));
        await sleep(sleepTime);
    }
    return true;
}

async function outPhong(page, lyDo, cl = "#d7f706ff") {
    cancelThongBao(page);
    hideLuoiBi(page);
    arraySuDungChinhList = [];
    setting.set({
        isDatCuocXong: false,
        sotienuocHienTai: 0,
        bendat: null,
        danhSachTimKiemRa: [],
        phongRoomS: [],
        tabHienTai: 1,
    });
    showThongBao(page, `${lyDo}`, 6000, cl);
    await randomSleep(1500, 2000);
    const tab1 = ToaDoTab.find(t => t.tab === 1);
    await page.mouse.click(TOA_DO_THOAT_PHONG.x, TOA_DO_THOAT_PHONG.y);
    await randomSleep(70, 150);
    if (tab1) await page.mouse.click(Math.round(tab1.x), Math.round(tab1.y));
    setting.set("tabHienTai", 1);
    await randomSleep(333, 444);

    const isTypeHotUI = await TimAnhDuaTrenListPop_Util(page, ["HotUi"], 2000);
    if (isTypeHotUI) {
        for (let i = 1; i <= 3; i++) {
            await page.mouse.move(51, 370);
            await page.mouse.click(51, 370, { delay: 100 });
            await randomSleep(200, 333);

            // Kiểm tra nếu đã mất HotUi thì dừng click sớm
            const stillHot = await TimAnhDuaTrenListPop_Util(page, ["HotUi"], 700);
            if (!stillHot) {
                break;
            }
        }
    }

    // Chỉ tiếp tục chạy vòng lặp chụp màn hình nếu nút Bắt Đầu vẫn đang bật
    if (setting.get("isRunButon")) {
        setting.set("isStart", true);
        setTimeout(() => {
            const { vongLapChupManHinh } = require("./VongLapChupManHinh");
            vongLapChupManHinh(page);
        }, 444);
    } else {
        setting.set("isStart", false);
        setting.set("dangChay", false);
        showThongBao(page, "Đã dừng và out phòng an toàn", 5000, "#ff9900ff");
    }
}

async function xulyVoPhong_Util(page, danhSach) {
    if (isDung()) return;
    if (!danhSach || danhSach.length === 0) return;

    // Chọn phòng: random trong nhóm ưu tiên cao nhất
    const uuTienMax = Math.max(...danhSach.map(p => p.uutien));
    const nhomTot = danhSach.filter(p => p.uutien === uuTienMax);
    const phongTotNhat = nhomTot[Math.floor(Math.random() * nhomTot.length)];

    // ── Lần 1: Click vào phòng được chọn ──────────────────────────────────
    await page.mouse.click(
        Math.round(phongTotNhat.x),
        Math.round(phongTotNhat.y)
    );

    // Check loại phòng
    let roomType = await TimAnhDuaTrenListPop_Util(page, [typeRoom.room_a, typeRoom.room_b], 3000);

    if (isDung()) {
        await outPhong(page, "Đã bấm Dừng - Hủy vào phòng");
        return;
    }

    if (!roomType) {
        // ── Lần 2: Click lại + tìm thêm 2 giây ──────────────────────────────
        await page.mouse.click(
            Math.round(phongTotNhat.x),
            Math.round(phongTotNhat.y)
        );
        roomType = await TimAnhDuaTrenListPop_Util(page, [typeRoom.room_a, typeRoom.room_b], 2000);
    }

    if (isDung()) {
        await outPhong(page, "Đã bấm Dừng - Hủy vào phòng");
        return;
    }

    if (!roomType) {
        await outPhong(page, "Out Phòng- Không tìm được type Phòng");
        return;
    }

    // Lấy thẳng arr của phòng đã chọn
    arraySuDungChinhList = [...(phongTotNhat.arr || [])];

    // ── Phần đặt cược ─────────────────────────────────────────────────────
    const thongBao = `Phòng: ${phongTotNhat.phong} => 
     ${roomType === typeRoom.room_a ? "Sảnh Sexy" : "Sảnh Bacarat"}`;

    showThongBao(page, thongBao, 5000);

    // Hiển thị lưới bi + thống kê ban đầu
    showLuoiBi(page, arraySuDungChinhList);
    showStats(page, buildStats());

    await vongLapDatCuoc(page, roomType);

    return roomType;
}

// ─── Vòng lặp đặt cược chính ─────────────────────────────────────────────────
// ─── Vòng lặp đặt cược chính ─────────────────────────────────────────────────
async function vongLapDatCuoc(page, roomType) {
    const coords = TaoDoChip_Room[roomType];

    const click = async (coord) => {
        const x = Math.round(coord.x), y = Math.round(coord.y);
        await page.mouse.move(x, y, { steps: 3 });
        await randomSleep(100, 150);
        await page.mouse.click(x, y);
    };

    const CHIP_THU_TU = [
        ["chip1000", 1000],
        ["chip500", 500],
        ["chip100", 100],
        ["chip50", 50],
        ["chip20", 20],
        ["chip10", 10],
    ];

    async function datTien(tien, coordBen) {
        let con = tien;
        for (const [ten, gia] of CHIP_THU_TU) {
            while (con >= gia) {
                if (isDung()) return;
                // await click(coords[ten]); đang test xem hiểu quả không , nên comment 
                await randomSleep(222, 333);
                if (isDung()) return;
                // await click(coordBen); đang test xem hiểu quả không , nên comment 
                await randomSleep(222, 333);
                con -= gia;
            }
        }
    }

    async function choKetQuaVang(timeoutMs) {
        const start = Date.now();
        while (Date.now() - start < timeoutMs) {
            if (isDung()) return null;
            const r = await DocKetQuaVang(page, roomType);
            if (r) return r;
            await sleep(133);
        }
        return null;
    }

    async function choVanMoi(timeoutMs) {
        const start = Date.now();
        while (Date.now() - start < timeoutMs) {
            if (isDung()) return false;
            if (await DocKetQuaXanh(page, roomType)) return true;
            const anh = await TimAnhDuaTrenListPop_Util(page, ["Status_BatDauVandau"], 200);
            if (anh) return true;
            await sleep(100);
        }
        return false;
    }

    const capNhatStats = () => {
        const tt = setting.get("SoTienLonNhatTungSoHuu") - setting.get("soVonBanDau");
        if (tt > setting.get("TonThat_Max")) setting.set("TonThat_Max", tt);
        showStats(page, buildStats());
    };

    while (setting.get("isRunButon")) {
        if (isDung()) {
            await outPhong(page, "Đã bấm Dừng - Thoát phòng");
            return;
        }

        // ── 1. Lấy tín hiệu ────────────────────────────────────────────────
        const vanMoi = await choVanMoi(8 * 60000);
        if (isDung()) { await outPhong(page, "Đã bấm Dừng khi chờ ván mới"); return; }
        if (!vanMoi) { await outPhong(page, "OutPhong -> Không tìm Bắt đầu ván mới - Hoặc Tráo Bài"); return; }

        const sach = arraySuDungChinhList.filter(x => x === "B" || x === "P");
        const tinHieu = LayTinHieu(sach);
        const kq = CheckXanh3(sach);
        const abc = tinHieu && kq.isOk;

        if (isDung()) {
            await outPhong(page, "Đã bấm Dừng - Hủy cược");
            return;
        }
        if (!abc) {
            await outPhong(page, "Không có tín hiệu - Out phòng");
            return;
        }

        // ── 2. Mỗi bot ra lệnh riêng, gom tiền THẬT theo từng bên ──────────
        const dsLenh = bots.map((bot) => ({ bot, lenh: bot.layLenh(tinHieu) }));
        const thatList = dsLenh.filter((x) => x.lenh.laThat);

        const tongDo = round2(thatList.filter((x) => x.lenh.ben === "B").reduce((s, x) => s + x.lenh.amount, 0));
        const tongXanh = round2(thatList.filter((x) => x.lenh.ben === "P").reduce((s, x) => s + x.lenh.amount, 0));
        const rong = round2(tongDo - tongXanh);                 // >0 đặt Đỏ, <0 đặt Xanh, 0 không đặt
        const benRong = rong > 0 ? "B" : rong < 0 ? "P" : null;
        const tienChip = Math.abs(rong);

        await randomSleep(50, 100);
        if (isDung()) { await outPhong(page, "Đã bấm Dừng - Hủy cược"); return; }

        if (benRong) {
            const laDo = benRong === "B";
            await datTien(tienChip, laDo ? coords.datCuoc_Red : coords.datCuoc_Blue);

            if (isDung()) { await outPhong(page, "Đã bấm Dừng - Hủy xác nhận cược"); return; }
            await randomSleep(200, 300);
            await click(coords.buttonXacNhan);

            setting.set({
                isDatCuocXong: true,
                sotienuocHienTai: tienChip,
                bendat: laDo ? "red" : "blue",
                soVonBanDau: round2(setting.get("soVonBanDau") - tienChip),
            });
            capNhatStats();
        }

        // Thông báo cả 2 bên: tổng + từng bot
        const dongBen = (ten, ben, tong) => {
            const ds = thatList
                .filter((x) => x.lenh.ben === ben)
                .map((x) => `${x.bot.cfg.ten} ${x.lenh.amount}K`)
                .join("| ");
            return `${ten}: ${tong}K${ds ? " => " + ds : ""}`;
        };
        const nenThongBao = benRong === "B" ? "#fb2424ff" : benRong === "P" ? "#247afbff" : "#d7f706ff";

        showThongBao(page, dongBen("XANH", "P", tongXanh), 7000, "#247afbff");
        showThongBao(page, dongBen(" ĐỎ ", "B", tongDo), 7000, "#fb2424ff");
        showThongBao(
            page,
            `=> ${benRong ? `Đặt chip ${benRong === "B" ? "ĐỎ" : "XANH"} ${tienChip}K` : "Bằng nhau - không đặt chip"}`,
            999999,
            nenThongBao
        );

        // ── 3. Chờ rồi tìm kết quả bằng LED vàng ───────────────────────────
        await sleepKiemTra(10000);
        const ketQua = await choKetQuaVang(7 * 60000);

        cancelThongBao(page);
        setting.set("isDatCuocXong", false);

        // ── 4. Không ra kết quả: coi như bên đã đặt chip thua, out ─────────
        if (!ketQua) {
            if (isDung()) {
                await outPhong(page, "Đã bấm Dừng - Thoát phòng");
                return;
            }

            showThongBao(page, "Lỗi khi check kết quả", 5000, "#fb2424ff");
            // Ép kết quả = bên đối diện bên đã đặt chip (nếu không đặt chip thì ép đối diện bên Đỏ)
            const ketQuaEp = (benRong || "B") === "B" ? "P" : "B";
            const items = [];
            let rongThat = 0;
            for (const { bot, lenh } of dsLenh) {
                if (!lenh.laThat) continue;     // bot ảo giữ nguyên state
                const r = bot.xuLy(lenh, ketQuaEp);
                items.push(toItem(bot, r));
                rongThat = round2(rongThat + r.delta);
            }
            syncKetQuaBatch(items).catch(() => { });
            if (benRong) setting.set("profit", round2(setting.get("profit") - tienChip));
            capNhatStats();
            await outPhong(page, "OutPhong -> Không đọc được kết quả - coi như thua");
            return;
        }

        // ── 5. Xử lý kết quả: B / P / T ────────────────────────────────────
        setting.set({ bendat: null, sotienuocHienTai: 0 });

        arraySuDungChinhList.push(ketQua);
        showLuoiBi(page, arraySuDungChinhList);

        // Hòa: hoàn tiền chip, mọi bot giữ nguyên state, out
        if (ketQua === "T") {
            if (benRong) setting.set("soVonBanDau", round2(setting.get("soVonBanDau") + tienChip));
            capNhatStats();
            await outPhong(page, "Hoà cút");
            return;
        }

        showThongBao(page, `${ketQua === "B" ? "Kết Quả -> ĐỎ" : "Kết Quả -> XANH "}`, 8000, ketQua === "B" ? "#fb2424ff" : "#018cffff");

        // Mọi bot xử lý kết quả, bot THẬT gom vào 1 batch
        const items = [];
        for (const { bot, lenh } of dsLenh) {
            const r = bot.xuLy(lenh, ketQua);
            if (lenh.laThat) items.push(toItem(bot, r));
            // console.log(bot.tomTat(), r.laThat ? (r.thang ? "WIN" : "LOSE") : (r.thang ? "ảo win" : "ảo lose"));
        }
        syncKetQuaBatch(items).catch(() => { });

        const capNhat = {};

        let lai = 0;
        if (benRong) {
            const thang = ketQua === benRong;
            const phi = thang && benRong === "B" ? round2(tienChip * 0.05) : 0;
            lai = thang ? round2(tienChip - phi) : -tienChip;
            capNhat.profit = round2(setting.get("profit") + lai);
            if (thang) capNhat.soVonBanDau = round2(setting.get("soVonBanDau") + tienChip * 2 - phi);
        }

        const botThuan = dsLenh.find((x) => x.lenh.laThat && x.bot.cfg.thuan !== false);
        if (botThuan) {
            const benThuan = botThuan.lenh.ben;
            const thangThuan = ketQua === benThuan;
            const keyTong = thangThuan ? "solenhwin" : "solenhthua";
            const keyBen = thangThuan
                ? (benThuan === "B" ? "solenhwin_Red" : "solenhWin_Xanh")
                : (benThuan === "B" ? "solenhthua_Red" : "solenhthua_Xanh");
            capNhat[keyTong] = setting.get(keyTong) + 1;
            capNhat[keyBen] = setting.get(keyBen) + 1;
        }

        if (Object.keys(capNhat).length) setting.set(capNhat);
        capNhatStats();

        // ── 6. Out phòng theo tiền ròng thật ───────────────────────────────
        if (!benRong) {
            await outPhong(page, "Hòa vốn - hai bên bằng nhau");
        } else if (lai > 0) {
            await outPhong(page, `✅ Chuồn thôi- Ăn +${lai}K`, "#00fd59ff");
        } else {
            await outPhong(page, `❌ Thua ${lai}K`, "#fb2424ff");
        }
        return;
    }

    if (isDung()) {
        await outPhong(page, "Đã bấm Dừng - Thoát phòng");
    }
}

// ─── Khôi phục thép từ dữ liệu API (chỉ bot không ảo, vì bot ảo bắt đầu từ ảo) ───
// Lưu ý: DB không lưu `thep` nữa nên hàm này thực tế không khôi phục được gì.
// Giữ lại để không vỡ import ở file khác.
async function restoreBotState(taiKhoan) {
    const { getToolStats } = require("./mongoDB");
    for (const bot of bots) {
        if (bot.cfg.ao) continue;
        try {
            const tool = await getToolStats(taiKhoan, bot.cfg.ten);
            if (tool && typeof tool.thep === "number" && tool.thep >= 0 && tool.thep < SoTienThep.length) {
                bot.that.thepIdx = tool.thep;
            }
        } catch (e) {
            // console.error(`[BotRestore] Lỗi khi khôi phục ${bot.cfg.ten}:`, e.message);
        }
    }
}

module.exports = { xulyVoPhong_Util, restoreBotState };
