"use strict";
// ═══════════════════════════════════════════════════════════════════════════
//  ENGINE BOT - thép lấy từ LayTinHieu (truyền vào mỗi ván), bot chỉ giữ cấp số nhân.
//    ten, datThat, capsonhan, ao, dieukienIsThat, thuan, isTheoDuong, max_Cap
//  - Sổ ẢO: leo cấp không giới hạn, không gãy, không thống kê.
//  - Sổ THẬT: giới hạn bởi max_Cap (mặc định MAX_CAP = 4), có gãy, có thống kê.
// ═══════════════════════════════════════════════════════════════════════════
const { SoTienThep } = require("../config/RoomConfig");

const round2 = (n) => Math.round(n * 100) / 100;
const PHI_DO = 0.05;
const MAX_CAP = 4; // mặc định cho sổ thật nếu bot không khai báo max_Cap
const SO_THEP = SoTienThep.length;
const TONG_THEP = round2(SoTienThep.reduce((a, b) => a + b, 0));
const doiMau = (m) => (m === "B" ? "P" : "B");
const heSo = (cap) => 2 ** (cap - 1);

const DANH_SACH_THONG_KE = [];

const taoAray = () => [{ capsonhan: 1, profit: 0, isHienTai: true }];

class SoThep {
    constructor(coCap, isTheoDuong = false, maxCap = MAX_CAP) {
        this.coCap = coCap;
        this.isTheoDuong = isTheoDuong;
        this.maxCap = maxCap; // ảo: Infinity
        this.reset();
    }

    reset() {
        this.aray = taoAray();
    }

    get cap() {
        return this.coCap ? this.aray.find((x) => x.isHienTai).capsonhan : 1;
    }

    // thepIdx: 0..SO_THEP-1
    amount(thepIdx) {
        return round2(SoTienThep[thepIdx] * heSo(this.cap));
    }

    datCap(cap) {
        while (this.aray.length < cap) {
            this.aray.push({ capsonhan: this.aray.length + 1, profit: 0, isHienTai: false });
        }
        this.aray.forEach((x) => { x.isHienTai = x.capsonhan === cap; });
    }

    // Ghi 1 lệnh thắng/thua. thepDaDanh do tín hiệu quyết định.
    ghi(thang, delta, thepDaDanh) {
        const capCu = this.cap;
        const o = this.aray[capCu - 1];
        const laThepCuoi = thepDaDanh + 1 >= SO_THEP;
        const chay = !this.isTheoDuong && !thang && laThepCuoi;
        let gay = false;

        if (this.coCap) {
            o.profit = round2(o.profit + delta);
            const resetCap1 = this.isTheoDuong ? o.profit >= 0 : thang;
            if (capCu === 1 && resetCap1) o.profit = 0;
        }

        if (this.coCap) {
            const duocXetLenCap = this.isTheoDuong ? !thang : chay;
            const nguong = round2(TONG_THEP * heSo(capCu));

            if (duocXetLenCap && o.profit <= -nguong) {
                if (capCu < this.maxCap) this.datCap(capCu + 1);
                else {
                    this.aray = taoAray();
                    gay = true;
                }
            } else if (thang && capCu >= 2 && o.profit >= nguong) {
                this.aray = taoAray();
            }
        }
        return { thepDaDanh, capsonhan: capCu, capMoi: this.cap, chay, gay };
    }
}

class Bot {
    constructor(cfg) {
        this.cfg = cfg;
        const coCap = !!cfg.capsonhan;
        const theoDuong = !!cfg.isTheoDuong;
        this.maxCap = cfg.max_Cap || MAX_CAP;
        this.that = new SoThep(coCap, theoDuong, this.maxCap);
        this.ao = cfg.ao ? new SoThep(coCap, theoDuong, Infinity) : null;
        this.obj = {
            dieukienIsThat: cfg.dieukienIsThat || 0,
            isThat: !cfg.ao,
            isThuanTinHieu: cfg.thuan !== false,
            profitStop: TONG_THEP,
            ProfitThat: 0,
        };
        this.thongKe = { profit: 0, dinh: 0 };
        // Chỉ đếm khi chạy THẬT: số lần leo lên từng cấp + số lần gãy
        this.thongKeCap = { cap: {}, gay: 0 };
        DANH_SACH_THONG_KE.push(this);
    }

    get so() {
        return this.obj.isThat ? this.that : this.ao;
    }

    // con: "B" | "P" (màu bệt), thep: 1..3 từ LayTinHieu
    layLenh(con, thep) {
        const so = this.so;
        const idx = Math.min(Math.max(thep - 1, 0), SO_THEP - 1);
        return {
            ben: this.obj.isThuanTinHieu ? con : doiMau(con),
            amount: so.amount(idx),
            thep: idx,
            capsonhan: so.cap,
            laThat: this.obj.isThat,
        };
    }

    xuLy(lenh, ketQua) {
        const thang = ketQua === lenh.ben;
        const phi = thang && lenh.ben === "B" ? round2(lenh.amount * PHI_DO) : 0;
        const delta = thang ? round2(lenh.amount - phi) : -lenh.amount;

        const so = lenh.laThat ? this.that : this.ao;
        const r = so.ghi(thang, delta, lenh.thep);

        // Thống kê chỉ khi THẬT
        if (lenh.laThat) {
            if (r.capMoi > r.capsonhan) {
                const k = this.thongKeCap.cap;
                k[r.capMoi] = (k[r.capMoi] || 0) + 1;
            }
            if (r.gay) this.thongKeCap.gay++;
        }

        const kq = {
            thang, delta, phi,
            amount: lenh.amount,
            laThat: lenh.laThat,
            thep: r.thepDaDanh,
            capsonhan: r.capsonhan,
            capMoi: r.capMoi,
            chay: r.chay,
            tut: 0,
        };

        if (lenh.laThat) {
            kq.tut = this.ghiThat(delta);
            this.obj.ProfitThat = round2(this.obj.ProfitThat + delta);
            if (this.cfg.ao && this.obj.ProfitThat >= this.obj.profitStop) this.veAo();
        } else if (this.ao.cap >= this.obj.dieukienIsThat) {
            this.vaoThat();
        }
        return kq;
    }

    ghiThat(delta) {
        const t = this.thongKe;
        t.profit = round2(t.profit + delta);
        if (t.profit > t.dinh) t.dinh = t.profit;
        return round2(t.dinh - t.profit);
    }

    vaoThat() {
        this.obj.isThat = true;
        this.obj.ProfitThat = 0;
        this.that.reset();
    }

    veAo() {
        this.obj.isThat = false;
        this.obj.ProfitThat = 0;
        this.that.reset();
        this.ao.reset();
    }

    tomTat() {
        const o = this.obj;
        const so = this.so;
        return `[${this.cfg.ten}] ${o.isThat ? "THẬT" : "ẢO"} cấp ${so.cap}`
            + ` | ProfitThat ${o.ProfitThat}`;
    }
}

function inBangThongKeCap() {
    const rows = {};
    const capCaoNhat = Math.max(MAX_CAP, ...DANH_SACH_THONG_KE.map((b) => b.maxCap));

    DANH_SACH_THONG_KE.forEach((bot) => {
        const row = {};
        for (let c = 2; c <= capCaoNhat; c++) {
            // Quá max_Cap của bot thì để khoảng trắng
            row[`Cấp ${c}`] = c > bot.maxCap ? " " : (bot.thongKeCap.cap[c] || 0);
        }
        row["Gãy"] = bot.thongKeCap.gay;
        rows[bot.cfg.ten] = row;
    });

    console.clear();
    console.table(rows);
}

module.exports = { Bot, SoThep, TONG_THEP, MAX_CAP, inBangThongKeCap };