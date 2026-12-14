// Email nhận hồ sơ. Đây là chỗ duy nhất cần sửa: thay "[email sắp có]" bằng địa chỉ thật,
// ví dụ "tenhop@gmail.com". Khi giá trị chưa phải email, các nút liên hệ hiện dòng
// "Sắp mở đăng ký" thay vì một liên kết mailto hỏng.
const CONTACT_EMAIL = "[email sắp có]";

(function () {
  if (!/^[^\s@\[\]]+@[^\s@\[\]]+\.[a-z]{2,}$/i.test(CONTACT_EMAIL)) return;
  document.querySelectorAll("[data-contact]").forEach(function (box) {
    var subject = box.getAttribute("data-subject") || "Pelagram";
    var href = "mailto:" + CONTACT_EMAIL + "?subject=" + encodeURIComponent(subject);
    var link = document.createElement("a");
    link.className = "btn";
    link.href = href;
    link.textContent = box.getAttribute("data-label") || "Gửi email cho chúng tôi";
    var note = document.createElement("p");
    note.className = "cta-note";
    note.append("hoặc gửi thẳng tới ");
    var plain = document.createElement("a");
    plain.href = href;
    plain.textContent = CONTACT_EMAIL;
    note.append(plain);
    box.replaceChildren(link, note);
  });
})();
