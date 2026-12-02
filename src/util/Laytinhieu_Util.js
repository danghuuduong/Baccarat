"use strict";

const BET_TOI_THIEU = 4; // bệt tối thiểu
const KHOI_CHAN_MIN = 2; // khối >= 2 con tính là khối chẵn

// Tách các khối cùng màu
function tachKhoi(a) {
    const b = [];
    for (const c of a) {
        if (b.length && b[b.length - 1].c === c) b[b.length - 1].n++;
        else b.push({ c, n: 1 });
    }
    return b;
}

// Khối chẵn: 2 khối liền trước bệt (A, B) đều >= 2 con
function laKhoiChan(A, B) {
    return !!A && !!B && A.n >= KHOI_CHAN_MIN && B.n >= KHOI_CHAN_MIN;
}

// Trả về "B" | "P" (màu bệt) | null (không có tín hiệu)
function LayTinHieu(arr) {
    if (!Array.isArray(arr)) return null;
    const a = arr.filter(x => x === "B" || x === "P");

    const khoi = tachKhoi(a);
    const n = khoi.length;
    if (n < 2) return null;

    const gay = khoi[n - 1]; // cây gãy
    const bet = khoi[n - 2]; // bệt
    const A = khoi[n - 3];   // khối ngay trước bệt
    const B = khoi[n - 4];   // khối trước A

    // 1. Cây gãy đúng 1 con, bệt >= 4 con
    if (gay.n !== 1 || bet.n < BET_TOI_THIEU) return null;

    // 2. Không dính khối chẵn
    if (laKhoiChan(A, B)) return null;

    return bet.c; // màu bệt
}

module.exports = { LayTinHieu };