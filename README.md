# Kehadiran PPU

Portal kehadiran dan markah pelajar, Program Teknologi Penyejukan dan Penyamanan Udara, Kolej Vokasional Alor Setar.

Aplikasi berada di GitHub Pages dan boleh dipasang pada telefon atau komputer. Data disimpan dalam Google Sheet, dan surat pelajar dalam Google Drive milik admin. Tiada nama pelajar, No. K/P atau kod akses dalam repositori ini.

## Pasang pelayan (sekali sahaja)

1. Buka <https://script.google.com>, tekan **New project**, dan tampal `apps-script/Code.gs`.
2. Pilih fungsi `persediaan`, tekan **Run** dan benarkan akses. Google Sheet dan folder surat dicipta sendiri. Kod admin dan kod cikgu dipaparkan dalam **Execution log**.
3. **Deploy > New deployment > Web app**. Execute as: **Me**. Who has access: **Anyone**.
4. Salin alamat yang berakhir dengan `/exec` ke dalam `config.js`.

## Pasang aplikasi

- **Android:** buka alamat portal dalam Chrome, menu ⋮, **Tambah pada Skrin utama** atau **Pasang aplikasi**.
- **iPhone:** buka dalam Safari, **Kongsi**, **Tambah ke Skrin Utama**.
- **Komputer:** buka dalam Chrome atau Edge, tekan ikon pasang di bar alamat.

## Kemas kini

Selepas mengubah `Code.gs`: **Deploy > Manage deployments > Edit > Version: New version > Deploy**. Alamat `/exec` kekal sama.

## Ambil data sebagai Excel

Buka Google Sheet **Data Kehadiran PPU**, kemudian **File > Download > Microsoft Excel (.xlsx)**.
