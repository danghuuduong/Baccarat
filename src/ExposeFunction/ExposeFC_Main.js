"use strict";

const setting = require("../State/setting");
const { updateBatDau } = require("../UI/UI_Btn_BatDau");
const { vongLapChupManHinh } = require("../Util/VongLapChupManHinh");
const { saveSettingTXT } = require("../TXT/settingState");
const { getDB } = require("../Util/mongoDB");
const { restoreBotState } = require("../Util/xulyVoPhong_Util");

/**
 * Đăng ký tất cả exposeFunction vào page.
 * @param {import('playwright').Page} page
 */
async function ExposeFC_Main(page) {

    await page.exposeFunction("FC_BatDau", async () => {
        setting.set("danhSachTimKiemRa", []);
        setting.set("tabHienTai", 1);
        setting.set("isRunButon", !setting.get("isRunButon"));

        // Xanh
        setting.set("isStart", setting.get("isRunButon")); // kích hoạt vòng lặp

        const isRunButon = setting.get("isRunButon");
        const isStart = setting.get("isStart");

        await updateBatDau(page, {
            text: isRunButon ? "Dừng Lại" : "Bắt đầu",
            isActive: isRunButon
        });

        if (isStart) vongLapChupManHinh(page);
    });

    await page.exposeFunction("FC_CapNhatSotienchoi", async (val) => {
        const num = parseFloat(val);
        if (!isNaN(num) && num > 0) {
            if (setting.get("Sotienchoi") !== num) {
                setting.set("Sotienchoi", num);
                console.log(`[Config] Cập nhật Sotienchoi = ${num}`);
            }
        }
    });

    await page.exposeFunction("FC_CapNhatVon", async (val) => {
        const num = parseFloat(val);
        if (!isNaN(num) && num >= 0) {
            if (setting.get("soVonBanDau") !== num) {
                setting.set("soVonBanDau", num);
                console.log(`[Config] Cập nhật soVonBanDau = ${num}`);
            }
        }
    });

    await page.exposeFunction("FC_CapNhatMax", async (val) => {
        const num = parseFloat(val);
        if (!isNaN(num) && num >= 0) {
            if (setting.get("SoTienLonNhatTungSoHuu") !== num) {
                setting.set("SoTienLonNhatTungSoHuu", num);
                console.log(`[Config] Cập nhật SoTienLonNhatTungSoHuu = ${num}`);
            }
        }
    });
    const xuLyReloadThongKe = async () => {
        try {
            const currentAccount = setting.get("currentAccount");
            const taiKhoan = currentAccount?.taiKhoan;

            const patch = {
                TonThat_Max: 0,
            };

            // Gọi CSDL để lấy và fill thông số Lãi, Win, Thua mới nhất của toàn bộ tài khoản vào UI
            if (taiKhoan) {
                const db = await getDB();
                if (db) {
                    const acc = await db.collection("accounts").findOne({ taiKhoan });
                    if (acc && Array.isArray(acc.tools)) {
                        let tongProfit = 0;
                        let tongWin = 0;
                        let tongThua = 0;
                        for (const t of acc.tools) {
                            tongProfit = Math.round((tongProfit + (Number(t.profit) || 0)) * 100) / 100;
                            tongWin += Number(t.win) || 0;
                            tongThua += Number(t.Thua) || 0;
                        }
                        patch.profit = tongProfit;
                        patch.solenhwin = tongWin;
                        patch.solenhthua = tongThua;
                    }
                }

                // Khôi phục trạng thái nội tại tất cả bot (tiSo, khungB, khungA, botN)
                // từ API — đồng bộ lại khi bấm Reload hoặc khởi động lại sau mất mạng
                await restoreBotState(taiKhoan);
            }

            setting.set(patch);
            saveSettingTXT();
            // console.log("[Config] Reload dữ liệu từ MongoDB thành công & reset tỉ số");
        } catch (err) {
            console.error("❌ Reload dữ liệu lỗi:", err.message);
        }
    };

    await page.exposeFunction("FC_ReloadThongKe", xuLyReloadThongKe);
    await page.exposeFunction("FC_ResetThongKe", xuLyReloadThongKe);

}

module.exports = { ExposeFC_Main };