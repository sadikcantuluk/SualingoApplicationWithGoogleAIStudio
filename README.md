<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# 🎯 Sualingo - AI-Powered Language Learning App

**Sualingo**, Google Gemini AI teknolojisi ile güçlendirilmiş, telaffuz pratiği ve gerçek zamanlı geri bildirim sunan modern bir dil öğrenme uygulamasıdır.

**Sualingo** is a modern language learning application powered by Google Gemini AI technology, offering pronunciation practice and real-time feedback.

---

## ✨ Özellikler / Features

### 🎤 Telaffuz Analizi / Pronunciation Analysis
- Gerçek zamanlı ses kaydı ve analiz
- AI destekli telaffuz değerlendirmesi (0-100 puan)
- Detaylı geri bildirim ve iyileştirme önerileri
- Hata tespiti ve örnek çözümler

### 🔊 Metin-Sese Dönüştürme (TTS) / Text-to-Speech
- Google Gemini 2.5 Flash TTS ile akış tabanlı ses üretimi
- Düşük gecikme süresi ile anlık ses çalma
- Erkek ve kadın ses seçenekleri (Puck, Charon, Fenrir, Kore, Aoede)
- Çoklu dil desteği

### 🌍 Çoklu Dil Desteği / Multi-Language Support
- **Desteklenen Diller**: İngilizce, İspanyolca, Fransızca, Türkçe
- Otomatik çeviri özelliği
- Anadil ve öğrenilen dil seçimi
- Dil bazlı cümle pratikleri

### 👤 Özelleştirilebilir Avatar / Customizable Avatar
- Erkek ve kadın avatar seçenekleri
- Konuşma sırasında animasyonlu avatar videoları
- Gemini 3.0 Pro ile özel avatar oluşturma (isteğe bağlı)
- Modern ve kullanıcı dostu arayüz

### 🎨 Kullanıcı Deneyimi / User Experience
- Açık/Koyu tema desteği
- Responsive tasarım (mobil uyumlu)
- Akıcı animasyonlar ve geçişler
- Sezgisel kullanıcı arayüzü

### 📊 Detaylı Geri Bildirim / Detailed Feedback
- Puan bazlı değerlendirme sistemi
- Telaffuz sorunlarının etiketlenmesi
- Pratik önerileri ve ipuçları
- Görsel geri bildirim kartları

---

## 🛠️ Teknoloji Stack / Tech Stack

- **Frontend Framework**: React 19.2.0
- **Language**: TypeScript 5.8.2
- **Build Tool**: Vite 6.2.0
- **AI Services**: 
  - Google Gemini 2.5 Flash (TTS & Translation)
  - Google Gemini 3.0 Pro (Avatar Generation)
- **Styling**: Tailwind CSS
- **Audio Processing**: Web Audio API
- **Icons**: Material Symbols

---

## 📋 Gereksinimler / Prerequisites

- **Node.js** (v16 veya üzeri önerilir)
- **npm** veya **yarn**
- **Google Gemini API Key** ([AI Studio](https://ai.studio) üzerinden alınabilir)

---

## 🚀 Kurulum / Installation

### 1. Bağımlılıkları Yükleyin / Install Dependencies

```bash
npm install
```

### 2. Ortam Değişkenlerini Ayarlayın / Configure Environment Variables

Proje kök dizininde `.env.local` dosyası oluşturun ve Gemini API anahtarınızı ekleyin:

```bash
# .env.local
GEMINI_API_KEY=your_gemini_api_key_here
```

**Not**: `.env.local` dosyası git'e commit edilmemelidir. API anahtarınızı güvende tutun.

### 3. Uygulamayı Çalıştırın / Run the Application

```bash
npm run dev
```

Uygulama varsayılan olarak `http://localhost:3000` adresinde çalışacaktır.

---

## 📁 Proje Yapısı / Project Structure

```
sualingo/
├── public/                 # Statik dosyalar (avatar görselleri, videolar)
│   ├── man.jpeg
│   ├── woman.jpeg
│   ├── manVideo.mp4
│   └── womanVideo.mp4
├── services/              # Servis katmanı
│   ├── audioUtils.ts      # Ses işleme yardımcı fonksiyonları
│   └── geminiService.ts   # Gemini API entegrasyonu
├── App.tsx                # Ana uygulama bileşeni
├── SetupPage.tsx          # Kullanıcı kurulum sayfası
├── types.ts               # TypeScript tip tanımlamaları
├── index.tsx              # Uygulama giriş noktası
├── index.html             # HTML şablonu
├── vite.config.ts         # Vite yapılandırması
├── package.json           # Proje bağımlılıkları
└── README.md              # Bu dosya
```

---

## 🎮 Kullanım / Usage

### İlk Kurulum / Initial Setup

1. Uygulamayı başlattığınızda **Setup Page** görünecektir
2. **Anadil** ve **Öğrenmek istediğiniz dil** seçin
3. **Avatar cinsiyeti** seçin (Erkek/Kadın)
4. **Ses seçeneği** seçin ve önizleme yapın
5. **"Start Learning"** butonuna tıklayın

### Telaffuz Pratiği / Pronunciation Practice

1. Ekranda görünen cümleyi okuyun
2. **🎤 Mikrofon** butonuna tıklayarak kayıt başlatın
3. Cümleyi net bir şekilde söyleyin
4. Kaydı durdurun (tekrar **⏹️ Stop** butonuna tıklayın)
5. AI analiz sonuçlarını bekleyin
6. Puan ve geri bildirimleri inceleyin

### Ses Dinleme / Listen to Pronunciation

1. **🔊 Ses** butonuna tıklayın
2. Avatar animasyonu ile birlikte cümlenin telaffuzunu dinleyin
3. Doğru telaffuzu öğrenin ve tekrar edin

### Çeviri Görüntüleme / View Translation

- Herhangi bir cümle üzerinde **"Show Translation"** butonuna tıklayarak çeviriyi görüntüleyebilirsiniz
- Çeviri, anadilinize göre otomatik olarak yapılır

---

## 🔧 Geliştirme / Development

### Build / Production Build

```bash
npm run build
```

Build çıktısı `dist/` klasörüne oluşturulacaktır.

### Preview / Production Preview

```bash
npm run preview
```

Production build'i yerel olarak önizleyin.

---

## 🔑 API Gereksinimleri / API Requirements

### Google Gemini API

Bu uygulama aşağıdaki Gemini modellerini kullanır:

1. **gemini-2.5-flash-preview-tts**: Metin-sese dönüştürme için
2. **gemini-2.5-flash**: Çeviri ve telaffuz analizi için
3. **gemini-3-pro-image-preview**: Avatar oluşturma için (isteğe bağlı)

### API Limitleri / API Limits

- **Günlük TTS Quota**: 100 istek/gün (ücretsiz plan)
- **Günlük Analiz Quota**: Değişken (API planınıza bağlı)
- Quota aşıldığında kullanıcıya bilgilendirme mesajı gösterilir

**Çözümler**:
- Ertesi günü bekleyin (quota sıfırlanır)
- Billing planınızı yükseltin
- [AI Studio Usage](https://ai.dev/usage?tab=rate-limit) sayfasından limitlerinizi kontrol edin

---

## 🎯 Özellikler ve Özelleştirmeler / Features & Customizations

### Desteklenen Diller / Supported Languages

- 🇬🇧 English
- 🇪🇸 Spanish
- 🇫🇷 French
- 🇹🇷 Turkish

### Ses Seçenekleri / Voice Options

**Erkek Sesler / Male Voices**:
- Puck
- Charon
- Fenrir

**Kadın Sesler / Female Voices**:
- Kore
- Aoede
- Puck

### Varsayılan Cümleler / Default Sentences

Her dil için önceden tanımlanmış pratik cümleleri bulunur. Bu cümleler `types.ts` dosyasındaki `DEFAULT_SENTENCES` objesinde tanımlıdır.

---

## 🐛 Sorun Giderme / Troubleshooting

### Mikrofon Erişimi / Microphone Access

- Tarayıcınızın mikrofon izinlerini kontrol edin
- HTTPS bağlantısı kullanın (localhost hariç)
- Tarayıcı konsolunda hata mesajlarını kontrol edin

### Ses Çalma Sorunları / Audio Playback Issues

- Tarayıcı ses ayarlarını kontrol edin
- Ses seviyesinin açık olduğundan emin olun
- Farklı bir tarayıcı deneyin (Chrome önerilir)

### API Hataları / API Errors

- API anahtarınızın geçerli olduğundan emin olun
- Quota limitlerinizi kontrol edin
- Network bağlantınızı kontrol edin
- Tarayıcı konsolunda detaylı hata mesajlarını inceleyin

---

## 📝 Lisans / License

Bu proje özel bir projedir. Kullanım için lütfen proje sahibi ile iletişime geçin.

This is a private project. For usage, please contact the project owner.

---

## 🙏 Teşekkürler / Acknowledgments

- **Google Gemini AI** - AI servisleri için
- **React Team** - Harika framework için
- **Vite Team** - Hızlı build tool için
- **Tailwind CSS** - Modern styling için

---

## 📞 İletişim / Contact

Sorularınız veya önerileriniz için lütfen issue açın veya proje sahibi ile iletişime geçin.

For questions or suggestions, please open an issue or contact the project owner.

sadikcantuluk@gmail.com

---

<div align="center">
<p>Made with ❤️ using Google Gemini AI</p>
<p>Powered by Google Gemini 2.5 & 3.0</p>
</div>
