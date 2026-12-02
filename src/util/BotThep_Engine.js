"use strict";
// ═══════════════════════════════════════════════════════════════════════════
//  ENGINE BOT THÉP - chỉ chứa logic, KHÔNG click/đọc màn hình.
//  Mỗi Bot có state riêng, không dùng chung gì với bot khác.
//
//  Cấu hình 1 bot (xem DANH_SACH_BOT ở file xulyVoPhong_Util.js):
//    ten            : tên gửi 
//    datThat        : true = bot này đặt chip thật trên màn hình (chỉ nên 1 bot)
//    capsonhan      : true = có cấp số nhân 1-5
//    ao             : true = đánh ảo trước, đủ điều kiện mới vào thật
//    dieukienIsThat : cấp ảo đạt tới thì bật đánh thật (chỉ dùng khi ao = true)
//    thuan          : true = thuận tín hiệu, false = đánh ngược
// ═══════════════════════════════════════════════════════════════════════════
const { SoTienThep } = require("../config/RoomConfig");

const round2 = (n) => Math.round(n * 100) / 100;
const PHI_DO = 0.05;                 // phí khi đỏ (B) thắng
const MAX_CAP = 5;
const SO_THEP = SoTienThep.length;
const TONG_THEP = round2(SoTienThep.reduce((a, b) => a + b, 0)); // [10,25,50] = 85
const doiMau = (m) => (m === "B" ? "P" : "B");

const taoAray = () =>
    Array.from({ length: MAX_CAP }, (_, i) => ({ capsonhan: i + 1, profit: 0, isHienTai: i === 0 }));

// ─── Một "sổ" thép + cấp số nhân (bot dùng 2 sổ: thật và ảo) ────────────────
class SoThep {
    constructor(coCap) {
        this.coCap = coCap;
        this.reset();
    }

    reset() {
        this.thepIdx = 0;
        this.aray = taoAray();
    }

    get cap() {
        return this.coCap ? this.aray.find((x) => x.isHienTai).capsonhan : 1;
    }

    get amount() {
        return round2(SoTienThep[this.thepIdx] * this.cap);
    }

    datCap(cap) {
        this.aray.forEach((x) => { x.isHienTai = x.capsonhan === cap; });
    }

    // Ghi 1 lệnh thắng/thua. delta = lãi/lỗ của lệnh (đã trừ phí)
    ghi(thang, delta) {
        const thepDaDanh = this.thepIdx;
        const capCu = this.cap;
        const o = this.aray[capCu - 1];
        const chay = !thang && thepDaDanh + 1 >= SO_THEP;   // thua thép cuối

        // Profit cấp: cấp 1 thắng thì reset 0, còn lại cộng dồn
        if (this.coCap) o.profit = capCu === 1 && thang ? 0 : round2(o.profit + delta);

        // Thép: thắng hoặc cháy thì về thép 1, thua thường thì +1
        if (thang || chay) this.thepIdx = 0;
        else this.thepIdx++;

        if (this.coCap) {
            if (chay && capCu < MAX_CAP && o.profit <= -TONG_THEP * capCu) {
                // Lên cấp: lỗ cấp hiện tại đủ 85 x cấp
                this.datCap(capCu + 1);
            } else if (thang && capCu >= 2) {
                // Hạ cấp: gỡ đủ số lỗ của cấp dưới -> reset 2 cấp, về cấp dưới
                const duoi = this.aray[capCu - 2];
                if (o.profit >= -duoi.profit) {
                    o.profit = 0;
                    duoi.profit = 0;
                    this.datCap(capCu - 1);
                }
            }
        }
        return { thepDaDanh, capsonhan: capCu, capMoi: this.cap, chay };
    }
}

// ─── Bot ─────────────────────────────────────────────────────────────────────
class Bot {
    constructor(cfg) {
        this.cfg = cfg;
        this.that = new SoThep(!!cfg.capsonhan);                 // ArayBot (thật)
        this.ao = cfg.ao ? new SoThep(!!cfg.capsonhan) : null;   // ArayBot_Ao (ảo)
        this.obj = {                                             // object_Bot
            dieukienIsThat: cfg.dieukienIsThat || 0,
            isThat: !cfg.ao,                                     // bot không ảo thì luôn thật
            isThuanTinHieu: cfg.thuan !== false,
            profitStop: TONG_THEP,                               // 85
            ProfitThat: 0,
        };
        this.thongKe = { profit: 0, dinh: 0 };                   // để tính tut
    }

    get so() {
        return this.obj.isThat ? this.that : this.ao;
    }

    // Tạo lệnh cho ván này từ tín hiệu "B" | "P"
    layLenh(tinHieu) {
        const so = this.so;
        return {
            ben: this.obj.isThuanTinHieu ? tinHieu : doiMau(tinHieu),
            amount: so.amount,
            thep: so.thepIdx,
            capsonhan: so.cap,
            laThat: this.obj.isThat,
        };
    }

    // Xử lý kết quả "B" | "P" (không gọi với "T")
    xuLy(lenh, ketQua) {
        const thang = ketQua === lenh.ben;
        const phi = thang && lenh.ben === "B" ? round2(lenh.amount * PHI_DO) : 0;
        const delta = thang ? round2(lenh.amount - phi) : -lenh.amount;

        const so = lenh.laThat ? this.that : this.ao;
        const r = so.ghi(thang, delta);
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

    // Lãi/lỗ thật cộng dồn, trả về tut = đỉnh - hiện tại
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
        return `[${this.cfg.ten}] ${o.isThat ? "THẬT" : "ẢO"} cấp ${so.cap} thép ${so.thepIdx + 1}`
            + ` | ProfitThat ${o.ProfitThat}`;
    }
}

module.exports = { Bot, SoThep, TONG_THEP, MAX_CAP };
