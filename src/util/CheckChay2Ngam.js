"use strict";

const BET_MIN = 4;
const BET_MAX = 6;

function layChuoi(arr) {
    return arr.filter((x) => x === "B" || x === "P");
}

function tachKhoi(s) {
    const b = [];
    for (const c of s) {
        if (b.length && b[b.length - 1].c === c) b[b.length - 1].n++;
        else b.push({ c, n: 1 });
    }
    return b;
}

// Bệt 4-6 xanh hoặc đỏ ở cuối chuỗi thì vào phòng
function CheckBet(arr) {
    const no = { isOk: false, uutien: 0 };
    if (!Array.isArray(arr)) return no;

    const khoi = tachKhoi(layChuoi(arr));
    if (!khoi.length) return no;

    const n = khoi[khoi.length - 1].n;
    if (n < BET_MIN || n > BET_MAX) return no;

    return { isOk: true, uutien: n };
}

module.exports = { CheckBet };