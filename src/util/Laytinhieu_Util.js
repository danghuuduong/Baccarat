"use strict";

const BET_MIN = 4;
const BET_MAX = 6;

// Tách các khối cùng màu
function tachKhoi(a) {
    const b = [];
    for (const c of a) {
        if (b.length && b[b.length - 1].c === c) b[b.length - 1].n++;
        else b.push({ c, n: 1 });
    }
    return b;
}

// Trả { con, thep } | null
// con: "B" | "P" (màu bệt), thep: 4 con -> 1, 5 con -> 2, 6 con -> 3
function LayTinHieu(arr) {
    if (!Array.isArray(arr)) return null;
    const a = arr.filter((x) => x === "B" || x === "P");

    const khoi = tachKhoi(a);
    if (!khoi.length) return null;

    const cuoi = khoi[khoi.length - 1];
    if (cuoi.n < BET_MIN || cuoi.n > BET_MAX) return null;

    // return { con: cuoi.c, thep: cuoi.n - 3 };
    return { con: cuoi.c === "B" ? "P" : "B", thep: cuoi.n - 3 };
}

// Trả số con bệt hiện tại (dùng cho thống kê)
function DemBetHienTai(arr) {
    if (!Array.isArray(arr)) return 0;
    const a = arr.filter((x) => x === "B" || x === "P");
    const khoi = tachKhoi(a);
    return khoi.length ? khoi[khoi.length - 1].n : 0;
}

module.exports = { LayTinHieu, DemBetHienTai };