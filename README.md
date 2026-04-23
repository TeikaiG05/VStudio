# VStudio - Live Production Software

VStudio la phan mem san xuat video truc tiep (live production), tuong tu vMix, xay dung tren Electron.
Ho tro tron video, chuyen canh, ghi hinh, phat truc tiep (streaming), va xuat ra man hinh ngoai (may chieu).

---

## Cai dat (Installation)

### Yeu cau he thong
- **Node.js** >= 18.x
- **npm** >= 9.x
- **Windows** 10/11 (ho tro macOS va Linux nhung chua test ky)

### Buoc 1: Cai dat dependencies

```bash
cd Vmix-dev
npm install
```

### Buoc 2: Chay ung dung

```bash
npm start
```

### Buoc 3 (tuy chon): Dong goi thanh file .exe

```bash
npm run build:win
```

File cai dat se xuat hien trong thu muc `dist/`.

---

## Huong dan su dung

### 1. Giao dien chinh

Giao dien gom cac phan chinh:

```
+------------------------------------------------------------------+
|  Toolbar (thanh cong cu)                                         |
+------------------------------------------------------------------+
|  PREVIEW (xem truoc)  |  Transition  |  PROGRAM (dang phat)     |
|                       |   CUT/AUTO   |                          |
|                       |   FTB        |                          |
+------------------------------------------------------------------+
|  Input Panel (danh sach nguon vao)                               |
+------------------------------------------------------------------+
|  Audio Mixer (tron am thanh)                                     |
+------------------------------------------------------------------+
|  Status Bar (thanh trang thai)                                   |
+------------------------------------------------------------------+
```

- **PREVIEW**: Man hinh xem truoc - hien thi nguon dang chon (vien xanh la)
- **PROGRAM**: Man hinh dang phat chinh thuc - day la noi dung xuat ra may chieu/stream (vien do)
- **Transition Panel**: Cac nut chuyen canh (CUT, AUTO, FTB)
- **Input Panel**: Danh sach tat ca nguon da them
- **Audio Mixer**: Dieu chinh am luong

### 2. Them nguon vao (Add Input)

Bam nut **"+ Add Input"** tren toolbar, chon loai nguon:

| Loai nguon | Mo ta |
|-----------|-------|
| **Camera** | Webcam / camera ket noi USB |
| **Video** | File video (mp4, avi, mov, mkv, webm...) |
| **Image** | File hinh anh (jpg, png, gif, webp...) |
| **Audio** | File am thanh (mp3, wav, aac...) |
| **Color** | Mau sac / gradient lam background |
| **Screen** | Chup man hinh may tinh |
| **Title** | Tieu de / chu chay |
| **Browser** | Trang web |
| **Microphone** | Micro rieng (khong co video) |
| **NDI** | Nguon NDI qua mang |

**Luu y**: Khi them Video/Image/Audio, cua so chon file se mo ra. Chon file tu may tinh cua ban.

### 3. Dieu khien nguon (Input Controls)

#### Chon nguon vao Preview / Program
- **Click** vao input = Gui vao **Preview** (xem truoc)
- **Double-click** vao input = Gui thang vao **Program** (phat chinh thuc)
- Hoac bam phim so **1-9** de chon input tuong ung vao Preview

#### Play / Pause video
- **Hover chuot** len input video => hien nut Play/Pause o giua thumbnail
- **Click** nut Play/Pause de dung/tiep tuc video
- **Chuot phai** (right-click) len input => menu hien ra voi cac tuy chon:
  - **Play / Pause** - Bat / dung video
  - **Restart** - Chay lai tu dau
  - **Send to Preview** - Gui vao man hinh xem truoc
  - **Send to Program** - Gui vao man hinh chinh
  - **Remove** - Xoa nguon

### 4. Chuyen canh (Transitions)

Chuyen canh la hanh dong chuyen tu PREVIEW sang PROGRAM:

| Nut | Chuc nang | Phim tat |
|-----|-----------|----------|
| **CUT** | Chuyen ngay lap tuc (khong hieu ung) | `Enter` |
| **AUTO** | Chuyen voi hieu ung (fade, wipe, slide...) | `Space` |
| **FTB** | Fade to Black - chuyen sang man hinh den | `Ctrl+F4` |

#### Chon loai hieu ung chuyen canh:
- Bam vao cac nut: **Fade**, **Wipe**, **Slide**, **Zoom**, **Fly**, **X-Zoom**
- Hoac dung phim tat: `F1` (Fade), `F2` (Wipe), `F3` (Slide), `F4` (Zoom)

#### Thay doi toc do chuyen canh:
- Thay doi gia tri **Duration** (don vi: millisecond, vi du 500 = 0.5 giay)

#### T-Bar:
- Keo thanh **T-Bar** de chuyen canh thu cong (keo tu tren xuong duoi)

### 5. Ghi hinh (Recording)

1. Bam nut **Record** tren toolbar
2. App se bat dau ghi noi dung tu man hinh PROGRAM
3. Bam lai **Record** de dung ghi
4. Chon noi luu file => file WebM duoc tao

**Luu y**: Khi dang ghi, nut Record se nhap nhay do va thoi gian ghi hien tren status bar.

### 6. Phat truc tiep (Streaming)

1. Bam nut **Stream** tren toolbar
2. Nhap thong tin stream:
   - **Service**: YouTube, Facebook, Twitch, Custom RTMP
   - **Stream URL**: Dia chi RTMP server
   - **Stream Key**: Ma stream
3. Bam **Start** de bat dau phat
4. Bam lai **Stream** de dung

### 7. Xuat ra man hinh ngoai (External Output / May chieu)

1. Ket noi may chieu hoac man hinh phu vao may tinh
2. Bam nut **External** tren toolbar
3. Cua so moi se mo ra tren man hinh phu, hien thi noi dung PROGRAM
4. Bam `Escape` de dong cua so External

### 8. MultiView

1. Bam nut **MultiView** tren toolbar
2. Cua so MultiView hien thi nhieu nguon cung luc trong luoi (grid)
3. Chon layout: 2x2, 3x3, 4x4, 1+4

### 9. Audio Mixer (Tron am thanh)

- Moi nguon co audio se tu dong hien thanh tron rieng
- Keo **fader** (thanh truot doc) de thay doi am luong
- Bam **M** (Mute) de tat tieng
- **Master**: Dieu khien tong am luong dau ra
- **Bus A/B/C**: Kenh am thanh phu (cho monitor, headphones)

### 10. Overlays (Lop phu)

- 4 kenh overlay (OVL 1-4) de chong lop hinh anh/video len PROGRAM
- Bam vao nut OVL de bat/tat overlay
- Chuot phai de gan nguon cho overlay

### 11. Chup anh man hinh (Snapshot)

- Bam nut **Snapshot** tren toolbar de chup man hinh PROGRAM hien tai

### 12. Ngon ngu

- Bam nut **EN** / **VI** goc phai tren de chuyen doi ngon ngu

---

## Phim tat (Keyboard Shortcuts)

| Phim | Chuc nang |
|------|-----------|
| `1` - `9` | Chon Input 1-9 vao Preview |
| `Ctrl+1` - `Ctrl+9` | Gui Input 1-9 vao Program |
| `Enter` | Cut (chuyen ngay) |
| `Space` | Auto (chuyen voi hieu ung) |
| `F1` | Chon hieu ung Fade |
| `F2` | Chon hieu ung Wipe |
| `F3` | Chon hieu ung Slide |
| `F4` | Chon hieu ung Zoom |
| `Ctrl+F4` | Fade to Black (FTB) |
| `Ctrl+F5` - `Ctrl+F8` | Bat/tat Overlay 1-4 |
| `Ctrl+F9` | Bat/tat ghi hinh |
| `Ctrl+F10` | Bat/tat streaming |
| `F11` | Toan man hinh |
| `F12` | Mo DevTools (debug) |

---

## Quy trinh su dung co ban

### Kich ban 1: Trinh chieu video

1. Mo VStudio (`npm start`)
2. Bam **+ Add Input** > chon **Video** > chon file video
3. Them nhieu video khac neu can
4. Click vao video muon xem truoc => hien o PREVIEW
5. Bam **CUT** hoac **AUTO** de chuyen video do sang PROGRAM
6. Ket noi may chieu > bam **External** de xuat hinh ra man hinh phu

### Kich ban 2: Live stream

1. Them cac nguon (camera, video, hinh anh)
2. Cai dat stream: bam **Stream** > nhap URL va Key
3. Bat dau phat: bam **Start Streaming**
4. Dung cac phim tat de chuyen canh nhanh trong khi phat

### Kich ban 3: Ghi hinh buoi hoc/hoi thao

1. Them camera + slide (hinh anh hoac screen capture)
2. Bam **Record** de bat dau ghi
3. Chuyen giua camera va slide bang CUT/AUTO
4. Bam **Record** lan nua de dung > luu file

---

## Cau truc thu muc

```
Vmix-dev/
├── src/
│   ├── main/           # Electron main process
│   │   ├── main.js     # Cua so chinh, IPC, permissions
│   │   ├── preload.js  # Cau noi API giua main va renderer
│   │   └── modules/    # FFmpeg manager
│   ├── renderer/       # Giao dien nguoi dung
│   │   ├── index.html  # Trang HTML chinh
│   │   ├── app.js      # Logic ung dung
│   │   ├── core/       # Store, EventBus, Utils, i18n
│   │   ├── modules/    # Compositor, Audio, Inputs, Transitions, Overlays
│   │   ├── styles/     # CSS (main, layout, audio-mixer, dialogs)
│   │   ├── external.html    # Cua so xuat ngoai (may chieu)
│   │   └── multiview.html   # Cua so da man hinh
│   └── shared/         # IPC channel constants
├── tests/              # Unit tests
├── assets/             # Icons, hinh anh
├── package.json
└── README.md
```

---

## Xu ly su co

### Video khong phat duoc
- Dam bao file video la dinh dang ho tro: mp4 (H.264), webm, mov
- Thu chuyen sang dinh dang mp4 H.264 bang ffmpeg:
  ```bash
  ffmpeg -i input.mkv -c:v libx264 -c:a aac output.mp4
  ```

### Camera khong hien
- Cho phep quyen truy cap camera khi trinh duyet hoi
- Kiem tra camera co dang duoc ung dung khac su dung khong
- Thu khoi dong lai ung dung

### Man hinh ngoai khong hien
- Dam bao man hinh phu da duoc ket noi truoc khi bam External
- Thu chon dung man hinh trong cai dat External

### Am thanh khong nghe
- Click vao bat ky dau trong ung dung (AudioContext can tuong tac nguoi dung)
- Kiem tra nut Mute tren Audio Mixer
- Kiem tra am luong Master

---

## Yeu cau ky thuat

- **Electron**: 33.x
- **FFmpeg**: Tich hop san (ffmpeg-static)
- **Audio**: Web Audio API (48kHz)
- **Video**: Canvas 2D rendering
- **Output**: 1920x1080 @ 60fps

---

## License

MIT License
