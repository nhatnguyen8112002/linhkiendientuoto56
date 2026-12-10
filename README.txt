HUONG DAN CAI DAT - QUAN LY KHO LINH KIEN DUNG FIREBASE

1. Giai nen goi nay. Cac file can nam cung mot thu muc:
   index.html, app.js, firebase-config.js.

2. Firebase Console:
   - Authentication > Sign-in method: bat Email/Password.
   - Authentication > Users: tao tai khoan email va mat khau.
   - Firestore Database > Rules: dan noi dung file firestore.rules roi bam Publish.
   LUU Y: ung dung nay su dung collection "parts", khong phai "linhkien".
   Du lieu mau trong collection "linhkien" se khong tu dong hien trong ung dung.

3. GitHub Pages:
   - Tai ca 3 file index.html, app.js, firebase-config.js len cung mot thu muc
     trong repository dang dung cho GitHub Pages.
   - Neu da co app.js thi ghi de bang app.js trong goi nay.
   - Cho GitHub Pages cap nhat.

4. Mo website bang HTTPS va dang nhap bang email/mat khau da tao trong Firebase.
   Them thu mot linh kien. Firestore se tu tao collection "parts".
   Dang nhap cung tai khoan tren may tinh va dien thoai de dong bo.

5. Neu muon dua du lieu LocalStorage cu len kho chung:
   dang nhap tren may tinh dang chua du lieu cu, bam nut
   "Dua du lieu tren may nay len kho chung" mot lan.

BAO MAT:
- Khong dua mat khau tai khoan vao firebase-config.js.
- Khong dat Security Rules cho phep tat ca moi nguoi doc/ghi.
- Nen gioi han Firebase API key theo website cua minh trong Google Cloud Console.
