"use strict";
const { showThongBao, cancelThongBao } = require("../UI/UI_ThongBao");
const setting = require("../State/setting");
const { TimAnhDuaTrenListPop_Util } = require("./TimAnhDuaTrenListPop_Util");
const { DocKetQuaVang } = require("./DocKetQuaVang");
const { typeRoom, /* typeKetQua, */ TaoDoChip_Room, ToaDoTab, TOA_DO_THOAT_PHONG } = require("../config/RoomConfig");
const { LayTinHieu } = require("./Laytinhieu_Util");
const { showLuoiBi, hideLuoiBi, showStats } = require("../UI/UI_InGame");
const { randomSleep, sleep } = require("./Sleep_Util");
const { DocKetQuaXanh } = require("./DocKetQuaXanh");
const { syncKetQua } = require("./syncStats");

const SO_TIEN_UOC_LIST = [20, 60, 180];
const MOC = SO_TIEN_UOC_LIST.reduce((a, b) => a + b, 0); // 180

// ── Chế độ chạy ngầm / Target ────────────────────────────────────────────────
let isKichHoatThat = false; // true = tính tiền thật & gọi syncKetQua | false = chạy ngầm (chỉ tính local)
let laiLoNgamLocal = 0;     // Tổng lãi/lỗ tích lũy khi đang chạy ngầm (để so với soTienNgam)
let laiLoThatLocal = 0;     // Tổng lãi/lỗ tích lũy từ lúc bật true (để so với target)

function capNhatNgamKhiKetQua(delta) {
    const soTienNgam = Number(setting.get("soTienNgam")) || 0;
    const target = Number(setting.get("target")) || 0;

    if (!isKichHoatThat) {
        laiLoNgamLocal = Math.round((laiLoNgamLocal + delta) * 100) / 100;
        if (laiLoNgamLocal >= soTienNgam) {
            isKichHoatThat = true;
            laiLoNgamLocal = 0;
            laiLoThatLocal = 0;
            console.log(`[Ngầm -> Thật] Đủ ngưỡng >= ${soTienNgam}K, kích hoạt tính thật từ lệnh sau!`);
        }
        return false; // Ván này chạy ngầm
    }

    laiLoThatLocal = Math.round((laiLoThatLocal + delta) * 100) / 100;
    if (target > 0 && laiLoThatLocal >= target) {
        isKichHoatThat = false;
        laiLoNgamLocal = 0;
        laiLoThatLocal = 0;
    }
    return true; // Ván này tính thật
}

function capNhatMoc(delta) {
    if (typeof delta !== "number" || isNaN(delta)) return;

    let du = (setting.get("soDuMoc") || 0) + delta;
    let duong = setting.get("tiSoDuong") || 0;
    let am = setting.get("tiSoAm") || 0;
    let vs = setting.get("VSTISO") || 0;

    while (du >= MOC) { du -= MOC; duong++; vs++; }
    while (du <= -MOC) { du += MOC; am++; vs--; }

    setting.set({
        soDuMoc: Math.round(du * 100) / 100,
        tiSoDuong: duong,
        tiSoAm: am,
        VSTISO: vs,
    });
    if (vs > setting.get("VSTISO_Duong_Max")) setting.set("VSTISO_Duong_Max", vs);
    if (vs < setting.get("VSTISO_Am_Max")) setting.set("VSTISO_Am_Max", vs);
}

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

        thep1_win: setting.get("thep1_win"),
        thep1_thua: setting.get("thep1_thua"),
        thep2_win: setting.get("thep2_win"),
        thep2_thua: setting.get("thep2_thua"),
        thep3_win: setting.get("thep3_win"),
        thep3_thua: setting.get("thep3_thua"),



        soChuoiDat: setting.get("soChuoiDat"),
        TonThat_Max: setting.get("TonThat_Max"),
        tiSoDuong: setting.get("tiSoDuong"),
        tiSoAm: setting.get("tiSoAm"),
        VSTISO: setting.get("VSTISO"),
        VSTISO_Duong_Max: setting.get("VSTISO_Duong_Max"),
        VSTISO_Am_Max: setting.get("VSTISO_Am_Max"),
    };
}

// Mảng bi đang dùng để lấy tín hiệu
let arraySuDungChinhList = [];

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
        isStart: true,
    });
    showThongBao(page, `${lyDo}`, 8000, cl);
    await randomSleep(2500, 3500);
    // click tab 1 để thoát phòng
    const tab1 = ToaDoTab.find(t => t.tab === 1);
    await page.mouse.click(TOA_DO_THOAT_PHONG.x, TOA_DO_THOAT_PHONG.y);
    await randomSleep(70, 150);
    if (tab1) await page.mouse.click(Math.round(tab1.x), Math.round(tab1.y));
    setting.set("tabHienTai", 1);
    await randomSleep(200, 333);

    const isTypeHotUI = await TimAnhDuaTrenListPop_Util(page, ["HotIUi"], 2000);
    if (isTypeHotUI) {
        for (let i = 1; i <= 3; i++) {
            await page.mouse.move(51, 370);
            await page.mouse.click(51, 370, { delay: 100 });
            await randomSleep(200, 333);

            // Kiểm tra nếu đã mất HotUi thì dừng click sớm
            const stillHot = await TimAnhDuaTrenListPop_Util(page, ["HotIUi"], 700);
            if (!stillHot) {
                break;
            }
        }
    }

    setTimeout(() => {
        const { vongLapChupManHinh } = require("./VongLapChupManHinh");
        vongLapChupManHinh(page);
    }, 444);
}

async function xulyVoPhong_Util(page, danhSach) {

    if (!danhSach || danhSach.length === 0) return;

    // Chọn phòng có ngam lớn nhất; bằng nhau thì chọn phòng có thép lớn nhất

    const phongTotNhat = danhSach.reduce((max, phong) => {
        if (phong.ngam !== max.ngam) return phong.ngam > max.ngam ? phong : max;
        return phong.infoTinHieu.thep > max.infoTinHieu.thep ? phong : max;
    });


    // let ungVien = [];
    // for (const phong of danhSach) {
    //     if (ungVien.length === 0) { ungVien = [phong]; continue; }
    //     const best = ungVien[0];
    //     if (phong.ngam > best.ngam ||
    //         (phong.ngam === best.ngam && phong.infoTinHieu.thep > best.infoTinHieu.thep)) {
    //         ungVien = [phong];          // có thằng mạnh hơn, reset
    //     } else if (phong.ngam === best.ngam &&
    //         phong.infoTinHieu.thep === best.infoTinHieu.thep) {
    //         ungVien.push(phong);        // hòa hoàn toàn, thêm vào
    //     }
    // }

    // let ungVien = [];
    // for (const phong of danhSach) {
    //     phong.tongChay = DemTongChay(phong.arr); // arr: sửa đúng tên field mảng của phòng
    //     if (ungVien.length === 0) { ungVien = [phong]; continue; }
    //     const best = ungVien[0];

    //     const hon =
    //         phong.ngam !== best.ngam
    //             ? phong.ngam > best.ngam
    //             : phong.infoTinHieu.thep !== best.infoTinHieu.thep
    //                 ? phong.infoTinHieu.thep > best.infoTinHieu.thep
    //                 : phong.tongChay > best.tongChay;

    //     const hoa =
    //         phong.ngam === best.ngam &&
    //         phong.infoTinHieu.thep === best.infoTinHieu.thep &&
    //         phong.tongChay === best.tongChay;

    //     if (hon) ungVien = [phong];     // mạnh hơn, reset
    //     else if (hoa) ungVien.push(phong); // hòa hoàn toàn, thêm vào
    // }

    // const phongTotNhat = ungVien[Math.floor(Math.random() * ungVien.length)];

    // ── Lần 1: Click vào phòng được chọn ──────────────────────────────────
    await page.mouse.click(
        Math.round(phongTotNhat.x),
        Math.round(phongTotNhat.y)
    );

    // Check loại phòng
    let roomType = await TimAnhDuaTrenListPop_Util(page, [typeRoom.room_a, typeRoom.room_b], 3000);

    if (!roomType) {
        // ── Lần 2: Click lại + tìm thêm 2 giây ──────────────────────────────
        await page.mouse.click(
            Math.round(phongTotNhat.x),
            Math.round(phongTotNhat.y)
        );
        roomType = await TimAnhDuaTrenListPop_Util(page, [typeRoom.room_a, typeRoom.room_b], 2000);
    }

    if (!roomType) {
        await outPhong(page, "Out Phòng- Không tìm được type Phòng");
        return;
    }

    // Không so khớp lưới nữa: lấy thẳng arr của phòng đã chọn
    arraySuDungChinhList = [...(phongTotNhat.arr || [])];

    // ── Phần đặt cược ─────────────────────────────────────────────────────
    const thongBao = `Phòng: ${phongTotNhat.phong} =>  ${roomType === typeRoom.room_a ? "Sảnh Sexy" : "Sảnh Bacarat"}`;
    showThongBao(page, thongBao, 5000);

    const tab = phongTotNhat.tab || setting.get("tabHienTai") || 1;

    // Hiển thị lưới bi + thống kê ban đầu
    showLuoiBi(page, arraySuDungChinhList);
    showStats(page, buildStats());

    await vongLapDatCuoc(page, roomType, tab);

    return roomType;
}

// ─── Vòng lặp đặt cược chính ─────────────────────────────────────────────────
async function vongLapDatCuoc(page, roomType, tab = setting.get("tabHienTai") || 1) {
    const coords = TaoDoChip_Room[roomType];
    // const kq = typeKetQua[roomType];

    // Di chuột tới điểm rồi mới click (để game nhận hover)
    const click = async (coord) => {
        const x = Math.round(coord.x), y = Math.round(coord.y);
        await page.mouse.move(x, y, { steps: 3 });
        await randomSleep(100, 150);
        await page.mouse.click(x, y);
    };

    // Chip ưu tiên số to trước
    const CHIP_THU_TU = [
        ["chip1000", 1000],
        ["chip500", 500],
        ["chip100", 100],
        ["chip50", 50],
        ["chip20", 20],
        ["chip10", 10],
    ];

    // Mỗi chip: chọn chip -> click bên cược
    async function datTien(tien, coordBen) {
        let con = tien;
        for (const [ten, gia] of CHIP_THU_TU) {
            while (con >= gia) {
                // await click(coords[ten]);
                await randomSleep(222, 333);
                // await click(coordBen);
                await randomSleep(222, 333);
                con -= gia;
            }
        }
    }

    // Poll LED vàng đến khi ra B/P/T hoặc hết timeout
    async function choKetQuaVang(timeoutMs) {
        const start = Date.now();
        while (Date.now() - start < timeoutMs) {
            const r = await DocKetQuaVang(page, roomType);
            if (r) return r;
            await sleep(133);
        }
        return null;
    }

    // Chờ ván mới: thấy ảnh Status_BatDauVandau HOẶC điểm xanh lá là qua
    async function choVanMoi(timeoutMs) {
        const start = Date.now();
        while (Date.now() - start < timeoutMs) {
            if (await DocKetQuaXanh(page, roomType)) {
                // console.log(`[choVanMoi] 🟢 XANH LÁ tìm thấy (sau ${Date.now() - start}ms)`);
                return true;
            }
            const anh = await TimAnhDuaTrenListPop_Util(page, ["Status_BatDauVandau"], 200);
            if (anh) {
                // console.log(`[choVanMoi] 🖼️ ẢNH tìm thấy (sau ${Date.now() - start}ms)`);
                return true;
            }
            await sleep(100);
        }
        // console.log(`[choVanMoi] ❌ Hết giờ ${timeoutMs}ms, không ai tìm thấy`);
        return false;
    }

    const capNhatStats = () => {
        const tt = setting.get("SoTienLonNhatTungSoHuu") - setting.get("soVonBanDau");
        if (tt > setting.get("TonThat_Max")) setting.set("TonThat_Max", tt);
        showStats(page, buildStats());
    };

    while (true) {
        // ── 1. Lấy tín hiệu ────────────────────────────────────────────────
        const tinHieu = LayTinHieu([...arraySuDungChinhList]);

        if (!tinHieu) {
            await outPhong(page, "OutPhong- Không có tín hiệu");
            return;
        }

        // ── 2. Tính mức cược và tên bên ────────────────────────────────────
        const sotienuoc = SO_TIEN_UOC_LIST[tinHieu.thep - 1];
        const tenBen = tinHieu.tinhieu === "red" ? "Đỏ" : "Xanh";
        const coordBen = tinHieu.tinhieu === "red" ? coords.datCuoc_Red : coords.datCuoc_Blue;

        // ── 3. Chờ bảng chip ổn định rồi chọn chip + đặt bên ───────────────
        await randomSleep(111, 155);
        await datTien(sotienuoc, coordBen);
        // ── 4. Xác nhận ─────────────────────────────────────────────────────
        await randomSleep(222, 333);

        await click(coords.buttonXacNhan);

        // ── 5. Lưu trạng thái + showThongBao (giữ tới khi có kết quả) ──────
        const soTienNgam = Number(setting.get("soTienNgam")) || 0;
        if (!isKichHoatThat && soTienNgam <= 0) {
            isKichHoatThat = true;
        }
        const patchDat = {
            isDatCuocXong: true,
            sotienuocHienTai: sotienuoc,
            bendat: tinHieu.tinhieu,
        };
        if (isKichHoatThat) {
            patchDat.soVonBanDau = setting.get("soVonBanDau") - sotienuoc;
        }
        setting.set(patchDat);
        capNhatStats();
        if (!isKichHoatThat) {
            showThongBao(page, `Đang ngầm tiền | ${laiLoNgamLocal}`, 5000, "#f59e0b");
        }

        showThongBao(page, `Đặt ${tenBen} ${sotienuoc}K - Thếp ${tinHieu.thep}`, 999999, tenBen === "Xanh" ? "#247afbff" : "#e42727ff");

        // ── 6. Chờ 15s rồi tìm kết quả bằng LED vàng (30s) ─────────────────
        await sleep(12000);
        const ketQua = await choKetQuaVang(70000);

        // (tạm comment) cách cũ: tìm ảnh kq_*
        // const anhKetQua = await TimAnhDuaTrenListPop_Util(page, [kq.red, kq.blue, kq.green], 30000);
        // let ketQua = null;
        // if (anhKetQua === kq.red) ketQua = "B";
        // else if (anhKetQua === kq.blue) ketQua = "P";
        // else if (anhKetQua === kq.green) ketQua = "T";

        cancelThongBao(page);
        setting.set("isDatCuocXong", false);

        // ── 7. Không ra kết quả → coi như thua, thoát phòng ────────────────
        if (!ketQua) {
            showThongBao(page, "Lỗi khi check kết quả", 5000, "#fb2424ff");
            if (isKichHoatThat) {
                setting.set("solenhthua", setting.get("solenhthua") + 1);
                if (tab === 1) {
                    setting.set("solenhthua_Red", setting.get("solenhthua_Red") + 1);
                } else if (tab === 2) {
                    setting.set("solenhthua_Xanh", setting.get("solenhthua_Xanh") + 1);
                }
                setting.set("profit", setting.get("profit") - sotienuoc);
                syncKetQua("thua", -sotienuoc);
                capNhatMoc(-sotienuoc);
                capNhatStats();
            }
            capNhatNgamKhiKetQua(-sotienuoc);
            await outPhong(page, "OutPhong -> Không đọc được kết quả - coi như thua");
            return;
        }

        // ── 8. Xử lý kết quả: B / P / T ────────────────────────────────────
        const bendat = setting.get("bendat");
        setting.set({ bendat: null, sotienuocHienTai: 0 });

        arraySuDungChinhList.push(ketQua);
        showLuoiBi(page, arraySuDungChinhList);


        if (ketQua === "T") {
            // Hòa → hoàn lại tiền (không tính mốc)
            if (isKichHoatThat) {
                setting.set("soVonBanDau", setting.get("soVonBanDau") + sotienuoc);
                capNhatStats();
            }
            showThongBao(page, `🤝 HÒA | Vốn: ${setting.get("soVonBanDau")}K`, 8000, "#36ca0dff");

            if (tinHieu.thep === 3) {
                await outPhong(page, `🤝Lượn thôi  HÒA`, "#36ca0dff");
                return;
            }

            // Hòa thép 1, 2 → chờ ván mới rồi tiếp tục
            const found = await choVanMoi(80000);
            if (!found) { await outPhong(page, "Dính Hoà rồi - chạy"); return; }
            continue;
        }

        const ketQuaMau = ketQua === "B" ? "red" : "blue";
        showThongBao(page, `${ketQua === "B" ? "Kết Quả -> ĐỎ" : "Kết Quả -> XANH "}`, 8000, ketQua === "B" ? "#fb2424ff" : "#018cffff");

        if (ketQuaMau === bendat) {
            // ── Thắng ──────────────────────────────────────────────────────
            // Đỏ thắng chịu phí 5%, xanh ăn đủ
            const lai = bendat === "red"
                ? Math.round(sotienuoc * 0.95 * 100) / 100
                : sotienuoc;

            if (isKichHoatThat) {
                if (bendat === "red") {
                    setting.set("solenhwin_Red", setting.get("solenhwin_Red") + 1);
                } else {
                    setting.set("solenhWin_Xanh", setting.get("solenhWin_Xanh") + 1);
                }

                if ([1, 2, 3].includes(tinHieu.thep)) {
                    const keyThep = `thep${tinHieu.thep}_win`;
                    setting.set(keyThep, setting.get(keyThep) + 1);
                }

                const vonSau = Math.round((setting.get("soVonBanDau") + sotienuoc + lai) * 100) / 100;
                setting.set("soVonBanDau", vonSau);
                setting.set("profit", Math.round((setting.get("profit") + lai) * 100) / 100);
                setting.set("solenhwin", setting.get("solenhwin") + 1);
                syncKetQua("win", lai);

                capNhatMoc(lai);
                capNhatStats();
            }
            capNhatNgamKhiKetQua(lai);
            await outPhong(page, `✅ Chuồn thôi- Ăn +${lai}K`, "#00fd59ff");
            return;

        } else {
            // ── Thua ───────────────────────────────────────────────────────
            if (isKichHoatThat) {
                setting.set("solenhthua", setting.get("solenhthua") + 1);

                if (bendat === "red") {
                    setting.set("solenhthua_Red", setting.get("solenhthua_Red") + 1);
                } else {
                    setting.set("solenhthua_Xanh", setting.get("solenhthua_Xanh") + 1);
                }
                if ([1, 2, 3].includes(tinHieu.thep)) {
                    const keyThep = `thep${tinHieu.thep}_thua`;
                    setting.set(keyThep, setting.get(keyThep) + 1);
                }

                setting.set("profit", setting.get("profit") - sotienuoc);
                syncKetQua("thua", -sotienuoc);
                capNhatMoc(-sotienuoc);
                capNhatStats();
            }
            capNhatNgamKhiKetQua(-sotienuoc);

            if (tinHieu.thep === 3) {
                await outPhong(page, `❌Biến thôi -> THUA -${sotienuoc}K - Thếp 3 - Nhà cái bóp Dí rồi `, "#fb2424ff");
                return;
            } else {
                showThongBao(page, `❌ THUA -${sotienuoc}K `, 8000, "#fb2424ff");
            }
            // Thép 1 hoặc 2 → chờ ván mới rồi tiếp tục
            const found = await choVanMoi(80000);
            if (!found) { await outPhong(page, "OutPhong -> Không tìm được Status Start"); return; }
            continue;
        }
    }
}

module.exports = { xulyVoPhong_Util };