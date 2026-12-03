"use strict";
// ═══════════════════════════════════════════════════════════════════════════
//  ENGINE BOT - thép lấy từ LayTinHieu (truyền vào mỗi ván), bot chỉ giữ cấp số nhân.
//    ten, datThat, capsonhan, ao, dieukienIsThat, thuan, isTheoDuong
// ═══════════════════════════════════════════════════════════════════════════
const { SoTienThep } = require("../config/RoomConfig");

const round2 = (n) => Math.round(n * 100) / 100;
const PHI_DO = 0.05;
const MAX_CAP = 4;
const SO_THEP = SoTienThep.length;
const TONG_THEP = round2(SoTienThep.reduce((a, b) => a + b, 0));
const doiMau = (m) => (m === "B" ? "P" : "B");
const heSo = (cap) => 2 ** (cap - 1);


const DANH_SACH_THONG_KE = [];


const taoAray = () =>
    Array.from({ length: MAX_CAP }, (_, i) => ({ capsonhan: i + 1, profit: 0, isHienTai: i === 0 }));

class SoThep {
    constructor(coCap, isTheoDuong = false) {
        this.coCap = coCap;
        this.isTheoDuong = isTheoDuong;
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
        this.aray.forEach((x) => { x.isHienTai = x.capsonhan === cap; });
    }

    // Ghi 1 lệnh thắng/thua. thepDaDanh do tín hiệu quyết định.
    ghi(thang, delta, thepDaDanh) {
        const capCu = this.cap;
        const o = this.aray[capCu - 1];
        const laThepCuoi = thepDaDanh + 1 >= SO_THEP;
        const chay = !this.isTheoDuong && !thang && laThepCuoi;

        if (this.coCap) {
            o.profit = round2(o.profit + delta);
            const resetCap1 = this.isTheoDuong ? o.profit >= 0 : thang;
            if (capCu === 1 && resetCap1) o.profit = 0;
        }

        if (this.coCap) {
            const duocXetLenCap = this.isTheoDuong ? !thang : chay;
            const nguong = round2(TONG_THEP * heSo(capCu));

            if (duocXetLenCap && o.profit <= -nguong) {
                if (capCu < MAX_CAP) this.datCap(capCu + 1);
                else this.aray = taoAray();
            } else if (thang && capCu >= 2 && o.profit >= nguong) {
                this.aray = taoAray();
            }
        }
        return { thepDaDanh, capsonhan: capCu, capMoi: this.cap, chay };
    }
}

class Bot {
    constructor(cfg) {
        this.cfg = cfg;
        const coCap = !!cfg.capsonhan;
        const theoDuong = !!cfg.isTheoDuong;
        this.that = new SoThep(coCap, theoDuong);
        this.ao = cfg.ao ? new SoThep(coCap, theoDuong) : null;
        this.obj = {
            dieukienIsThat: cfg.dieukienIsThat || 0,
            isThat: !cfg.ao,
            isThuanTinHieu: cfg.thuan !== false,
            profitStop: TONG_THEP,
            ProfitThat: 0,
        };
        this.thongKe = { profit: 0, dinh: 0 };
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

module.exports = { Bot, SoThep, TONG_THEP, MAX_CAP };