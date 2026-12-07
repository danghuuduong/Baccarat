"use strict";
const { showThongBao, cancelThongBao } = require("../UI/UI_ThongBao");
const setting = require("../State/setting");
const { TimAnhDuaTrenListPop_Util } = require("./TimAnhDuaTrenListPop_Util");
const { DocKetQuaVang } = require("./DocKetQuaVang");
const { typeRoom, TaoDoChip_Room, ToaDoTab, TOA_DO_THOAT_PHONG, SoTienThep } = require("../config/RoomConfig");
const { showLuoiBi, hideLuoiBi, showStats } = require("../UI/UI_InGame");
const { randomSleep, sleep } = require("./Sleep_Util");
const { DocKetQuaXanh } = require("./DocKetQuaXanh");
const { syncKetQuaBatch } = require("./syncStats");
const { Bot, inBangThongKeCap } = require("./BotThep_Engine");
const { LayTinHieu, DemBetHienTai } = require("./Laytinhieu_Util");

const round2 = (n) => Math.round(n * 100) / 100;

// ═══════════════════════════════════════════════════════════════════════════
//  DANH SÁCH BOT
//  Thép lấy từ LayTinHieu (bệt 4/5/6 => thép 1/2/3), bot chỉ giữ cấp số nhân.
// ═══════════════════════════════════════════════════════════════════════════
const DANH_SACH_BOT = [
    // ── Thép âm ──
    { ten: "Thuận", datThat: true, capsonhan: false, ao: false, thuan: true, isTheoDuong: false },
    { ten: "0", capsonhan: true, ao: false, thuan: true, isTheoDuong: false },
    { ten: "1", capsonhan: true, ao: true, dieukienIsThat: 2, thuan: true, isTheoDuong: false },
    { ten: "2", capsonhan: true, ao: true, dieukienIsThat: 3, thuan: true, isTheoDuong: false },
    { ten: "3", capsonhan: true, ao: true, dieukienIsThat: 4, thuan: true, isTheoDuong: false },
    { ten: "4", capsonhan: true, ao: true, dieukienIsThat: 5, thuan: true, isTheoDuong: false },
    { ten: "5", capsonhan: true, ao: true, dieukienIsThat: 6, thuan: true, isTheoDuong: false },

    { ten: "0|3", capsonhan: true, ao: false, thuan: true, isTheoDuong: false, max_Cap: 3 },
    { ten: "1|3", capsonhan: true, ao: true, dieukienIsThat: 2, thuan: true, isTheoDuong: false, max_Cap: 3 },
    { ten: "2|3", capsonhan: true, ao: true, dieukienIsThat: 3, thuan: true, isTheoDuong: false, max_Cap: 3 },
    { ten: "3|3", capsonhan: true, ao: true, dieukienIsThat: 4, thuan: true, isTheoDuong: false, max_Cap: 3 },
    { ten: "4|3", capsonhan: true, ao: true, dieukienIsThat: 5, thuan: true, isTheoDuong: false, max_Cap: 3 },
    { ten: "5|3", capsonhan: true, ao: true, dieukienIsThat: 6, thuan: true, isTheoDuong: false, max_Cap: 3 },


    // ── Thép dương ──
    { ten: "Ngược DCA+", datThat: false, capsonhan: false, ao: false, thuan: false, isTheoDuong: true },

    { ten: "0-DCA+", capsonhan: true, ao: false, thuan: false, isTheoDuong: true },
    { ten: "1-DCA+", capsonhan: true, ao: true, dieukienIsThat: 2, thuan: false, isTheoDuong: true },
    { ten: "2-DCA+", capsonhan: true, ao: true, dieukienIsThat: 3, thuan: false, isTheoDuong: true },
    { ten: "3-DCA+", capsonhan: true, ao: true, dieukienIsThat: 4, thuan: false, isTheoDuong: true },
    { ten: "4-DCA+", capsonhan: true, ao: true, dieukienIsThat: 5, thuan: false, isTheoDuong: true },
    { ten: "5-DCA+", capsonhan: true, ao: true, dieukienIsThat: 6, thuan: false, isTheoDuong: true },


    { ten: "0-DCA+|3", capsonhan: true, ao: false, thuan: false, isTheoDuong: true, max_Cap: 3 },
    { ten: "1-DCA+|3", capsonhan: true, ao: true, dieukienIsThat: 2, thuan: false, isTheoDuong: true, max_Cap: 3 },
    { ten: "2-DCA+|3", capsonhan: true, ao: true, dieukienIsThat: 3, thuan: false, isTheoDuong: true, max_Cap: 3 },
    { ten: "3-DCA+|3", capsonhan: true, ao: true, dieukienIsThat: 4, thuan: false, isTheoDuong: true, max_Cap: 3 },
    { ten: "4-DCA+|3", capsonhan: true, ao: true, dieukienIsThat: 5, thuan: false, isTheoDuong: true, max_Cap: 3 },
    { ten: "5-DCA+|3", capsonhan: true, ao: true, dieukienIsThat: 6, thuan: false, isTheoDuong: true, max_Cap: 3 },
];

const bots = DANH_SACH_BOT.map((cfg) => new Bot(cfg));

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

// Mảng bi đang dùng để lấy tín hiệu
let arraySuDungChinhList = [];

const isDung = () => !setting.get("isRunButon");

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

            const stillHot = await TimAnhDuaTrenListPop_Util(page, ["HotUi"], 700);
            if (!stillHot) break;
        }
    }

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

    // Lần 1: click vào phòng
    await page.mouse.click(
        Math.round(phongTotNhat.x),
        Math.round(phongTotNhat.y)
    );

    let roomType = await TimAnhDuaTrenListPop_Util(page, [typeRoom.room_a, typeRoom.room_b], 3000);

    if (isDung()) {
        await outPhong(page, "Đã bấm Dừng - Hủy vào phòng");
        return;
    }

    if (!roomType) {
        // Lần 2: click lại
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

    arraySuDungChinhList = [...(phongTotNhat.arr || [])];

    const thongBao = `Phòng: ${phongTotNhat.phong} => 
     ${roomType === typeRoom.room_a ? "Sảnh Sexy" : "Sảnh Bacarat"}`;

    showThongBao(page, thongBao, 5000);

    showLuoiBi(page, arraySuDungChinhList);
    showStats(page, buildStats());

    await vongLapDatCuoc(page, roomType);

    return roomType;
}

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
        const tin = LayTinHieu(sach);          // { con, thep } | null
        const soBet = DemBetHienTai(sach);

        if (isDung()) { await outPhong(page, "Đã bấm Dừng - Hủy cược"); return; }
        if (!tin) { await outPhong(page, "Không có tín hiệu - Out phòng"); return; }

        // ── 2. Mỗi bot ra lệnh riêng, gom tiền THẬT theo từng bên ──────────
        const dsLenh = bots.map((bot) => ({ bot, lenh: bot.layLenh(tin.con, tin.thep) }));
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

        const dongBen = (ten, ben, tong) => {
            const ds = thatList
                .filter((x) => x.lenh.ben === ben)
                .map((x) => `${x.bot.cfg.ten} ${x.lenh.amount}K`)
                .join("| ");
            return `${ten}: ${tong}K${ds ? " => " + ds : ""}`;
        };
        const nenThongBao = benRong === "B" ? "#fb2424ff" : benRong === "P" ? "#247afbff" : "#d7f706ff";

        showThongBao(page, `Bệt ${soBet} | Thép ${tin.thep}`, 7000, "#d7f706ff");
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
            const ketQuaEp = (benRong || "B") === "B" ? "P" : "B";
            const items = [];
            for (const { bot, lenh } of dsLenh) {
                if (!lenh.laThat) continue;
                const r = bot.xuLy(lenh, ketQuaEp);
                items.push(toItem(bot, r));
            }
            inBangThongKeCap();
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
        // if (ketQua === "T") {
        //     if (benRong) setting.set("soVonBanDau", round2(setting.get("soVonBanDau") + tienChip));
        //     capNhatStats();
        //     await outPhong(page, "Hoà cút");
        //     return;
        // }
        // Hòa: hoàn tiền chip, mọi bot giữ nguyên state, ở lại phòng đánh tiếp
        if (ketQua === "T") {
            if (benRong) setting.set("soVonBanDau", round2(setting.get("soVonBanDau") + tienChip));
            capNhatStats();
            showThongBao(page, "Hoà - ở lại ván sau", 4000, "#00c853ff");
            continue;
        }

        showThongBao(page, `${ketQua === "B" ? "Kết Quả -> ĐỎ" : "Kết Quả -> XANH "}`, 8000, ketQua === "B" ? "#fb2424ff" : "#018cffff");

        // Mọi bot xử lý kết quả, bot THẬT gom vào 1 batch
        const items = [];
        for (const { bot, lenh } of dsLenh) {
            const r = bot.xuLy(lenh, ketQua);
            if (lenh.laThat) items.push(toItem(bot, r));
        }
        inBangThongKeCap();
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

        // ── 6. Thắng / hòa vốn thì out, thua thì ở lại đánh tiếp ───────────
        // if (!benRong) {
        //     await outPhong(page, "Hòa vốn - hai bên bằng nhau");
        //     return;
        // }
        // if (lai > 0) {
        //     await outPhong(page, `✅ Chuồn thôi- Ăn +${lai}K`, "#00fd59ff");
        //     return;
        // }

        // // Thua: ở lại, vòng sau LayTinHieu lại; hết tín hiệu thì out ở bước 1
        // showThongBao(page, `❌ Thua ${lai}K - ở lại đánh tiếp`, 4000, "#fb2424ff");
        // continue;
        // continue;

        const sachMoi = arraySuDungChinhList.filter(x => x === "B" || x === "P");
        if (!LayTinHieu(sachMoi)) {
            await outPhong(page, "Hết tín hiệu - Out ngay");
            return;
        }
        continue;

    }

    if (isDung()) {
        await outPhong(page, "Đã bấm Dừng - Thoát phòng");
    }
}

// Giữ lại để không vỡ import ở file khác. Thép không còn lưu trong bot nên không khôi phục gì.
async function restoreBotState(taiKhoan) {
    return;
}

module.exports = { xulyVoPhong_Util, restoreBotState };